import type {
  Effect,
  PhaseId,
  PhaseProgress,
  VentureState,
} from "@/lib/state/venture-state";
import { applyEffects, isOutOfRunway } from "./resources";
import { nextSigned } from "./rng";
import { EngineError, type ChoiceRule, type DecisionInput, type PhaseScoreResult } from "./types";

/*
 * The four step loop as pure state transitions:
 *   learn --completeLearn--> decide --applyDecision--> build
 *   build --recordDraft/approveDraft--> react --completePhase--> (done, next phase unlocked)
 *
 * Revisiting: applyDecision on a done or stale phase replaces that phase's decision,
 * replays every decision from the initial resources, and marks later done phases stale.
 */

const LAST_PHASE = 12;

function phaseOf(state: VentureState, phase: PhaseId): PhaseProgress {
  const p = state.progress.phases[phase];
  if (!p) throw new EngineError("PHASE_LOCKED", `Unknown phase ${phase}`);
  return p;
}

function withPhase(state: VentureState, phase: PhaseId, patch: Partial<PhaseProgress>): VentureState {
  const phases = state.progress.phases.map((p, i) => (i === phase ? { ...p, ...patch } : p));
  return { ...state, progress: { ...state.progress, phases } };
}

function assertActiveVenture(state: VentureState) {
  if (state.meta.status === "ended") {
    throw new EngineError("VENTURE_ENDED", `Venture ended: ${state.meta.endedReason ?? "unknown"}`);
  }
}

function assertStep(state: VentureState, phase: PhaseId, step: PhaseProgress["step"]) {
  const p = phaseOf(state, phase);
  if (p.status === "locked") throw new EngineError("PHASE_LOCKED", `Phase ${phase} is locked`);
  if (p.step !== step) {
    throw new EngineError("WRONG_STEP", `Phase ${phase} is at step ${p.step}, expected ${step}`);
  }
}

/** A phase can be opened when it is not locked. */
export function canEnterPhase(state: VentureState, phase: PhaseId): boolean {
  return phaseOf(state, phase).status !== "locked";
}

/** Jump to an unlocked phase (navigation only, no state change besides currentPhase). */
export function enterPhase(state: VentureState, phase: PhaseId): VentureState {
  if (!canEnterPhase(state, phase)) throw new EngineError("PHASE_LOCKED", `Phase ${phase} is locked`);
  return { ...state, progress: { ...state.progress, currentPhase: phase } };
}

export function completeLearn(state: VentureState, phase: PhaseId): VentureState {
  assertActiveVenture(state);
  assertStep(state, phase, "learn");
  return withPhase(state, phase, { step: "decide" });
}

/** Draws variance for cash and burn effects. Returns the realized effects and next RNG state. */
export function realizeEffects(
  rule: ChoiceRule,
  rngState: number,
): { effects: Effect[]; rngState: number } {
  if (!rule.variance) return { effects: rule.effects, rngState };
  let s = rngState;
  const effects = rule.effects.map((e): Effect => {
    if (e.kind !== "cash" && e.kind !== "burn") return e;
    const draw = nextSigned(s);
    s = draw.nextState;
    const factor = 1 + draw.value * rule.variance!;
    return { ...e, deltaCents: Math.round(e.deltaCents * factor) };
  });
  return { effects, rngState: s };
}

/** Recomputes resources from scratch by replaying every recorded decision in order. */
export function replayResources(state: VentureState): VentureState["resources"] {
  const all = state.decisions.flatMap((d) => d.effects);
  return applyEffects(state.meta.initialResources, all);
}

export function applyDecision(
  state: VentureState,
  input: DecisionInput,
  choices: readonly ChoiceRule[],
): VentureState {
  const rule = choices.find((c) => c.id === input.choiceId);
  if (!rule) throw new EngineError("UNKNOWN_CHOICE", `No choice ${input.choiceId} in phase ${input.phase}`);
  assertCanDecide(state, input.phase);
  const { effects, rngState } = realizeEffects(rule, state.meta.rngState);
  return commitDecision(
    { ...state, meta: { ...state.meta, rngState } },
    { phase: input.phase, choiceId: rule.id, rationale: input.rationale ?? null, effects },
  );
}

/**
 * A decision that is an open answer (a form, a pick from researched options) instead of a
 * fixed choice. `patch` writes the answer into the state; effects are optional.
 */
export function applyOpenDecision(
  state: VentureState,
  input: DecisionInput & { effects?: Effect[] },
  patch: (s: VentureState) => VentureState,
): VentureState {
  assertCanDecide(state, input.phase);
  return commitDecision(patch(state), {
    phase: input.phase,
    choiceId: input.choiceId,
    rationale: input.rationale ?? null,
    effects: input.effects ?? [],
  });
}

function assertCanDecide(state: VentureState, phase: PhaseId) {
  assertActiveVenture(state);
  const p = phaseOf(state, phase);
  const isRevision = p.status === "done" || p.status === "stale";
  if (!isRevision) assertStep(state, phase, "decide");
}

function commitDecision(state: VentureState, record: VentureState["decisions"][number]): VentureState {
  const p = phaseOf(state, record.phase);
  const isRevision = p.status === "done" || p.status === "stale";
  const decisions = [...state.decisions.filter((d) => d.phase !== record.phase), record].sort(
    (a, b) => a.phase - b.phase,
  );

  let next: VentureState = { ...state, decisions };
  next = { ...next, resources: replayResources(next) };
  next = withPhase(next, record.phase, { step: "build", status: "active" });
  next = { ...next, progress: { ...next.progress, currentPhase: record.phase } };

  if (isRevision) next = markDownstreamStale(next, record.phase);
  return checkRunway(next);
}

/** Guards for phase specific operations that write data at a given step. */
export function assertAtStep(state: VentureState, phase: PhaseId, step: PhaseProgress["step"]) {
  assertActiveVenture(state);
  assertStep(state, phase, step);
}

/** Later phases that were done become stale, and their approved drafts are flagged. */
export function markDownstreamStale(state: VentureState, fromPhase: PhaseId): VentureState {
  const phases = state.progress.phases.map((p, i) =>
    i > fromPhase && p.status === "done" ? { ...p, status: "stale" as const } : p,
  );
  const drafts = Object.fromEntries(
    Object.entries(state.deliverables.drafts).map(([k, d]) => [
      k,
      Number(k) > fromPhase ? { ...d, stale: true } : d,
    ]),
  );
  return {
    ...state,
    progress: { ...state.progress, phases },
    deliverables: { ...state.deliverables, drafts },
  };
}

/** Hardcore mode: zero runway ends the venture. Other modes keep going with a warning in the UI. */
export function checkRunway(state: VentureState): VentureState {
  if (state.meta.mode !== "hardcore" || !isOutOfRunway(state.resources)) return state;
  return { ...state, meta: { ...state.meta, status: "ended", endedReason: "Runway reached zero" } };
}

export function recordDraft(state: VentureState, phase: PhaseId, text: string): VentureState {
  assertActiveVenture(state);
  assertStep(state, phase, "build");
  const key = String(phase);
  const prev = state.deliverables.drafts[key];
  const draft = { phase, text, version: (prev?.version ?? 0) + 1, approved: false, stale: false };
  return {
    ...state,
    deliverables: { ...state.deliverables, drafts: { ...state.deliverables.drafts, [key]: draft } },
  };
}

/** Nothing is final until the user approves it. Approval moves the phase to React. */
export function approveDraft(state: VentureState, phase: PhaseId): VentureState {
  assertActiveVenture(state);
  assertStep(state, phase, "build");
  const key = String(phase);
  const draft = state.deliverables.drafts[key];
  if (!draft) throw new EngineError("NO_DRAFT", `Phase ${phase} has no draft to approve`);
  const next: VentureState = {
    ...state,
    deliverables: {
      ...state.deliverables,
      drafts: { ...state.deliverables.drafts, [key]: { ...draft, approved: true, stale: false } },
    },
  };
  return withPhase(next, phase, { step: "react" });
}

export function completePhase(
  state: VentureState,
  phase: PhaseId,
  result: PhaseScoreResult,
  nowIso: string,
): VentureState {
  assertActiveVenture(state);
  assertStep(state, phase, "react");
  if (!Number.isFinite(result.score) || result.score < 0 || result.score > 100) {
    throw new EngineError("INVALID_SCORE", `Score ${result.score} is outside 0 to 100`);
  }
  const score = Math.round(result.score);
  let next = withPhase(state, phase, { status: "done", score, completedAt: nowIso });

  const phaseScores = [
    ...next.scores.phases.filter((s) => s.phase !== phase),
    { phase, score, feedback: result.feedback },
  ].sort((a, b) => a.phase - b.phase);
  next = { ...next, scores: { ...next.scores, phases: phaseScores } };

  if (phase < LAST_PHASE) {
    const nextPhase = (phase + 1) as PhaseId;
    if (phaseOf(next, nextPhase).status === "locked") {
      next = withPhase(next, nextPhase, { status: "active", step: "learn" });
    }
    next = { ...next, progress: { ...next.progress, currentPhase: nextPhase } };
  } else {
    next = { ...next, meta: { ...next.meta, status: "completed" } };
  }
  return next;
}
