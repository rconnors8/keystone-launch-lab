import { z } from "zod";
import type { PhaseId, VentureState } from "@/lib/state/venture-state";

/** Background job kinds. Safe to import from client code. */
export const JOB_KINDS = {
  clarify: "phase0.clarify",
  brief: "phase0.brief",
  industryResearch: "phase1.research",
  sizingSummary: "phase1.summary",
  competitorResearch: "phase2.research",
  battlecard: "phase2.battlecard",
} as const;

export const JobKindSchema = z.enum(Object.values(JOB_KINDS) as [string, ...string[]]);
export type JobKind = (typeof JOB_KINDS)[keyof typeof JOB_KINDS];

export const JOB_PHASE: Record<JobKind, PhaseId> = {
  "phase0.clarify": 0,
  "phase0.brief": 0,
  "phase1.research": 1,
  "phase1.summary": 1,
  "phase2.research": 2,
  "phase2.battlecard": 2,
};

/** The job a phase runs at its current step when the client does not name one. */
export function defaultJobKind(state: VentureState, phase: PhaseId): JobKind | null {
  const step = state.progress.phases[phase]?.step;
  if (phase === 0 && step === "build") {
    return state.idea.clarifyingQuestions === null ? JOB_KINDS.clarify : JOB_KINDS.brief;
  }
  if (phase === 1) return step === "decide" ? JOB_KINDS.industryResearch : step === "build" ? JOB_KINDS.sizingSummary : null;
  if (phase === 2) return step === "decide" ? JOB_KINDS.competitorResearch : step === "build" ? JOB_KINDS.battlecard : null;
  return null;
}
