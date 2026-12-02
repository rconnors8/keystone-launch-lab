import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { generateStructured } from "@/lib/ai";
import { commitmentNoteRequest } from "@/lib/ai/phases/phase0-placeholder";
import { MODELS, ROUTES } from "@/lib/ai/models";
import { stripDashes } from "@/lib/copy/dashes";
import {
  ConflictError,
  createJob,
  createVenture,
  getJobForUser,
  getSnapshot,
  getVenture,
  getVentureInternal,
  saveVentureState,
  updateJob,
  type StateWriteExtras,
  type VentureRow,
} from "@/lib/db/queries";
import * as engine from "@/lib/engine";
import { getPhaseDefinition } from "@/lib/phases/registry";
import { parseVentureState, type PhaseId, type VentureState } from "@/lib/state/venture-state";
import type { z } from "zod";
import type { CreateVentureInputSchema, VentureAction } from "./actions";

/*
 * The only module that changes venture state. Each action:
 *   load (scoped to the user) -> pure engine transition -> schema validation -> versioned save.
 */

export class NotFoundError extends Error {
  constructor(what = "Venture") {
    super(`${what} not found`);
    this.name = "NotFoundError";
  }
}

export class NotImplementedPhaseError extends Error {
  constructor(phase: PhaseId) {
    super(`Phase ${phase} is not built yet`);
    this.name = "NotImplementedPhaseError";
  }
}

export const BUILD_JOB_KIND = (phase: PhaseId) => `phase_${phase}_build_draft`;

function requireDefinition(phase: PhaseId) {
  const def = getPhaseDefinition(phase);
  if (!def) throw new NotImplementedPhaseError(phase);
  return def;
}

export async function createVentureForUser(
  userId: string,
  input: z.infer<typeof CreateVentureInputSchema>,
): Promise<VentureRow> {
  const state = engine.createVentureState({
    ventureId: randomUUID(),
    name: input.name,
    mode: input.mode,
    seed: randomInt(0, 2 ** 31),
    budgetCents: input.budgetDollars == null ? null : input.budgetDollars * 100,
  });
  return createVenture(userId, state);
}

const isUuid = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

export async function loadVenture(userId: string, ventureId: string) {
  if (!isUuid(ventureId)) throw new NotFoundError();
  const row = await getVenture(userId, ventureId);
  if (!row) throw new NotFoundError();
  return { row, state: parseVentureState(row.state) };
}

/** Applies one step action through the engine and saves it. */
export async function performAction(
  userId: string,
  ventureId: string,
  expectedVersion: number,
  action: VentureAction,
): Promise<VentureRow> {
  const { row, state } = await loadVenture(userId, ventureId);
  if (row.stateVersion !== expectedVersion) throw new ConflictError();

  let next: VentureState;
  const extras: StateWriteExtras = {};

  switch (action.type) {
    case "enter":
      next = engine.enterPhase(state, action.phase);
      break;
    case "complete_learn":
      requireDefinition(action.phase);
      next = engine.completeLearn(state, action.phase);
      break;
    case "decide": {
      const def = requireDefinition(action.phase);
      next = engine.applyDecision(
        state,
        { phase: action.phase, choiceId: action.choiceId, rationale: action.rationale ?? null },
        def.choiceRules,
      );
      const record = next.decisions.find((d) => d.phase === action.phase)!;
      extras.decision = { phase: action.phase, choice: record.choiceId, rationale: record.rationale, effects: record.effects };
      break;
    }
    case "save_draft":
      requireDefinition(action.phase);
      next = engine.recordDraft(state, action.phase, stripDashes(action.text));
      break;
    case "approve_draft":
      requireDefinition(action.phase);
      next = engine.approveDraft(state, action.phase);
      break;
    case "complete_phase": {
      const def = requireDefinition(action.phase);
      // React step: score is computed by code from the state, never by AI.
      next = engine.completePhase(state, action.phase, def.score(state), new Date().toISOString());
      extras.snapshot = { phase: action.phase, reason: "phase_completed" };
      break;
    }
    case "rewind": {
      const snap = await getSnapshot(userId, ventureId, action.snapshotId);
      if (!snap) throw new NotFoundError("Snapshot");
      next = parseVentureState(snap.state);
      extras.snapshot = { phase: next.progress.currentPhase, reason: "rewind" };
      break;
    }
  }

  return saveVentureState(ventureId, row.stateVersion, next, extras);
}

/* ---------- Build step: AI draft as a background job ---------- */

export type JobDispatcher = (jobId: string) => Promise<void>;

/** Queues the Build step's AI draft. The phase must be at the build step. */
export async function requestBuildDraft(
  userId: string,
  ventureId: string,
  phase: PhaseId,
  dispatch: JobDispatcher,
) {
  const { state } = await loadVenture(userId, ventureId);
  requireDefinition(phase);
  const progress = state.progress.phases[phase];
  if (!progress || progress.step !== "build") {
    throw new engine.EngineError("WRONG_STEP", `Phase ${phase} is not at the build step`);
  }
  const route = ROUTES["phase0.build.draft"];
  const job = await createJob({
    ventureId,
    kind: BUILD_JOB_KIND(phase),
    provider: "anthropic",
    model: MODELS[route.tier].id,
    input: { phase },
  });
  await dispatch(job.id);
  return job;
}

export async function getJob(userId: string, jobId: string) {
  if (!isUuid(jobId)) throw new NotFoundError("Job");
  const job = await getJobForUser(userId, jobId);
  if (!job) throw new NotFoundError("Job");
  return job;
}

/**
 * Runs a build draft job. Called by Inngest (or inline in local test mode).
 * Trusted context: loads the venture without a user filter, by the job's venture id.
 */
export async function runBuildDraftJob(jobId: string, ventureId: string, phase: PhaseId): Promise<void> {
  await updateJob(jobId, { status: "running" });
  try {
    const row = await getVentureInternal(ventureId);
    if (!row) throw new NotFoundError();
    if (phase !== 0) throw new NotImplementedPhaseError(phase); // only the placeholder phase drafts in M0
    const state = parseVentureState(row.state);

    const result = await generateStructured(commitmentNoteRequest(state));
    const text = stripDashes(result.data.note);

    // Retry once on a concurrent write: reload and reapply.
    for (let attempt = 0; attempt < 2; attempt++) {
      const fresh = attempt === 0 ? row : await getVentureInternal(ventureId);
      if (!fresh) throw new NotFoundError();
      try {
        const next = engine.recordDraft(parseVentureState(fresh.state), phase, text);
        await saveVentureState(ventureId, fresh.stateVersion, next);
        break;
      } catch (e) {
        if (!(e instanceof ConflictError) || attempt === 1) throw e;
      }
    }

    await updateJob(jobId, {
      status: "succeeded",
      provider: result.provider,
      model: result.model,
      costUsd: result.costUsd,
    });
  } catch (e) {
    await updateJob(jobId, { status: "failed", error: e instanceof Error ? e.message : String(e) });
    throw e;
  }
}
