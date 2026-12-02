import type { Effect, PhaseId } from "@/lib/state/venture-state";

/** A choice as the engine sees it: an id plus the rule based effects it causes. */
export type ChoiceRule = {
  id: string;
  effects: Effect[];
  /**
   * Optional random spread applied to cash and burn effects, as a fraction (0.1 = plus or
   * minus 10%). Drawn from the venture's seeded RNG so replays are exact.
   */
  variance?: number;
};

export type DecisionInput = {
  phase: PhaseId;
  choiceId: string;
  rationale?: string | null;
};

export type PhaseScoreResult = {
  score: number;
  feedback: string[];
};

export class EngineError extends Error {
  constructor(
    public readonly code:
      | "WRONG_STEP"
      | "PHASE_LOCKED"
      | "UNKNOWN_CHOICE"
      | "VENTURE_ENDED"
      | "NO_DRAFT"
      | "INVALID_SCORE",
    message: string,
  ) {
    super(message);
    this.name = "EngineError";
  }
}
