import "server-only";
import { randomInt, randomUUID } from "node:crypto";
import { MODELS, ROUTES } from "@/lib/ai/models";
import { HANDLERS } from "@/lib/jobs/handlers";
import { defaultJobKind, JOB_PHASE, JobKindSchema, type JobKind } from "@/lib/jobs/kinds";
import { archetypeInfo } from "@/lib/phases/archetypes";
import {
  activeJob,
  ConflictError,
  createJob,
  getJobInternal,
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

const toCents = (dollars: number | null) => (dollars === null ? null : Math.round(dollars * 100));

function decisionExtra(state: VentureState, phase: PhaseId): StateWriteExtras["decision"] {
  const record = state.decisions.find((d) => d.phase === phase)!;
  return { phase, choice: record.choiceId, rationale: record.rationale, effects: record.effects };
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
      extras.decision = decisionExtra(next, action.phase);
      break;
    }
    case "submit_intake": {
      requireDefinition(0);
      const i = action.intake;
      next = engine.submitIntake(state, {
        productName: i.productName,
        oneLiner: i.oneLiner,
        description: i.description,
        targetBuyer: i.targetBuyer,
        roughPriceCents: toCents(i.roughPriceDollars),
        salesModel: i.salesModel,
        location: i.location,
        budgetCents: toCents(i.budgetDollars),
        founderBackground: i.founderBackground,
        photoUrls: state.idea.photoUrls,
      });
      extras.decision = decisionExtra(next, 0);
      break;
    }
    case "answer_questions":
      next = engine.answerClarifyingQuestions(state, action.answers);
      break;
    case "confirm_industry": {
      requireDefinition(1);
      next = engine.confirmIndustry(
        state,
        { archetype: action.archetype, overrides: action.overrides, beachhead: action.beachhead, rationale: action.rationale },
        archetypeInfo(action.archetype).defaultStartingCashCents,
      );
      extras.decision = decisionExtra(next, 1);
      break;
    }
    case "set_bottom_up":
      next = engine.setBottomUp(state, {
        priceCents: Math.round(action.priceDollars * 100),
        reachableCustomers: action.reachableCustomers,
      });
      break;
    case "choose_rival": {
      requireDefinition(2);
      next = engine.chooseRival(state, {
        positioningMap: action.positioningMap,
        rivalId: action.rivalId,
        gap: action.gap,
        rationale: action.rationale,
      });
      extras.decision = decisionExtra(next, 2);
      break;
    }
    case "save_draft":
      requireDefinition(action.phase);
      // The founder's own words are saved as written.
      next = engine.recordDraft(state, action.phase, action.text);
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

/* ---------- Background AI jobs ---------- */

export type JobDispatcher = (jobId: string) => Promise<void>;

/**
 * Queues the AI work for a phase step (research, questions, drafts). Idempotent: if the same
 * job is already queued or running, that job is returned instead of starting another.
 */
export async function requestJob(
  userId: string,
  ventureId: string,
  phase: PhaseId,
  requestedKind: JobKind | null,
  dispatch: JobDispatcher,
) {
  const { state } = await loadVenture(userId, ventureId);
  requireDefinition(phase);
  const kind = requestedKind ?? defaultJobKind(state, phase);
  if (!kind || JOB_PHASE[kind] !== phase) {
    throw new engine.EngineError("WRONG_STEP", `No AI work to start for phase ${phase} at this step`);
  }
  const handler = HANDLERS[kind];
  const progress = state.progress.phases[phase];
  if (!progress || progress.step !== handler.step || progress.status === "locked") {
    throw new engine.EngineError("WRONG_STEP", `Phase ${phase} is not at the ${handler.step} step`);
  }

  const existing = await activeJob(ventureId, kind);
  if (existing) return existing;

  const route = ROUTES[kind];
  const job = await createJob({ ventureId, kind, provider: "anthropic", model: MODELS[route.tier].id, input: { phase } });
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
 * Runs a job. Called by Inngest (or inline in local test mode). Trusted context: loads the
 * venture by the job's venture id without a user filter.
 */
export async function runJob(jobId: string): Promise<void> {
  const job = await getJobInternal(jobId);
  if (!job) throw new NotFoundError("Job");
  if (job.status === "succeeded") return; // retried delivery after success
  const parsedKind = JobKindSchema.safeParse(job.kind);
  if (!parsedKind.success) throw new Error(`Unknown job kind ${job.kind}`);
  const kind = parsedKind.data as JobKind;

  await updateJob(jobId, { status: "running" });
  try {
    const row = await getVentureInternal(job.ventureId);
    if (!row) throw new NotFoundError();
    const outcome = await HANDLERS[kind].run(parseVentureState(row.state));

    // Apply to the freshest state; retry once if the founder saved something meanwhile.
    for (let attempt = 0; attempt < 2; attempt++) {
      const fresh = attempt === 0 ? row : await getVentureInternal(job.ventureId);
      if (!fresh) throw new NotFoundError();
      try {
        await saveVentureState(job.ventureId, fresh.stateVersion, outcome.apply(parseVentureState(fresh.state)));
        break;
      } catch (e) {
        if (!(e instanceof ConflictError) || attempt === 1) throw e;
      }
    }
    await outcome.afterSave?.();
    await updateJob(jobId, { status: "succeeded", provider: outcome.provider, model: outcome.model, costUsd: outcome.costUsd });
  } catch (e) {
    await updateJob(jobId, { status: "failed", error: e instanceof Error ? e.message : String(e) });
    throw e;
  }
}
