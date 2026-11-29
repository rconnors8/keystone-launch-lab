import type {
  Archetype,
  ClarifyingQuestion,
  CompetitorCard,
  Idea,
  IndustryProposal,
  SourcedText,
  VentureState,
} from "@/lib/state/venture-state";
import { applyOpenDecision, assertAtStep } from "./flow";
import { computeRunwayMonths } from "./resources";
import { EngineError } from "./types";

/*
 * Phase specific state operations for phases 0 to 2. Still pure: data in, new state out.
 * AI produced data arrives here already validated; these functions only place it.
 */

const withInitialCash = (state: VentureState, cashCents: number): VentureState => ({
  ...state,
  meta: {
    ...state.meta,
    initialResources: {
      ...state.meta.initialResources,
      cashCents,
      runwayMonths: computeRunwayMonths(cashCents, state.meta.initialResources.monthlyBurnCents),
    },
  },
});

/* ---------- Phase 0: idea intake ---------- */

export type IntakeInput = Pick<
  Idea,
  | "productName"
  | "oneLiner"
  | "description"
  | "targetBuyer"
  | "roughPriceCents"
  | "salesModel"
  | "location"
  | "budgetCents"
  | "founderBackground"
  | "photoUrls"
>;

/** Decide step of phase 0. The founder's budget becomes starting cash when given. */
export function submitIntake(state: VentureState, intake: IntakeInput): VentureState {
  return applyOpenDecision(state, { phase: 0, choiceId: "intake" }, (s) => {
    let next: VentureState = {
      ...s,
      meta: { ...s.meta, name: intake.productName },
      // A new intake invalidates earlier clarifying questions.
      idea: { ...s.idea, ...intake, clarifyingQuestions: null },
    };
    if (intake.budgetCents !== null) next = withInitialCash(next, intake.budgetCents);
    return next;
  });
}

export function recordClarifyingQuestions(state: VentureState, questions: ClarifyingQuestion[]): VentureState {
  assertAtStep(state, 0, "build");
  if (questions.length > 5) throw new EngineError("WRONG_STEP", "At most 5 clarifying questions");
  return { ...state, idea: { ...state.idea, clarifyingQuestions: questions.map((q) => ({ ...q, answer: null })) } };
}

export function answerClarifyingQuestions(state: VentureState, answers: Record<string, string>): VentureState {
  assertAtStep(state, 0, "build");
  const qs = state.idea.clarifyingQuestions;
  if (!qs) throw new EngineError("WRONG_STEP", "No clarifying questions to answer yet");
  return {
    ...state,
    idea: {
      ...state.idea,
      clarifyingQuestions: qs.map((q) => (q.id in answers ? { ...q, answer: answers[q.id]!.trim() || null } : q)),
    },
  };
}

/* ---------- Phase 1: industry placement ---------- */

export function recordIndustryProposal(state: VentureState, proposal: IndustryProposal): VentureState {
  assertAtStep(state, 1, "decide");
  return { ...state, industry: { ...state.industry, proposal } };
}

export type ConfirmIndustryInput = {
  archetype: Archetype;
  /** Founder overrides of the proposed labels. Overrides are stored as unverified. */
  overrides?: Partial<Record<"sector" | "industry" | "subindustry", string>>;
  beachhead: { segmentId: string | null; name: string; description: string };
  rationale?: string | null;
};

const founderLabel = (value: string): SourcedText => ({ status: "unverified", value, note: "Set by the founder" });

/**
 * Decide step of phase 1. `defaultStartingCashCents` is the archetype default, used only
 * when the founder gave no budget at intake (passed in to keep the engine free of content).
 */
export function confirmIndustry(
  state: VentureState,
  input: ConfirmIndustryInput,
  defaultStartingCashCents: number,
): VentureState {
  const proposal = state.industry.proposal;
  if (!proposal) throw new EngineError("WRONG_STEP", "Run industry research before confirming");
  const segment = input.beachhead.segmentId
    ? proposal.segments.find((s) => s.id === input.beachhead.segmentId)
    : undefined;
  if (input.beachhead.segmentId && !segment) throw new EngineError("UNKNOWN_CHOICE", "Unknown segment");

  return applyOpenDecision(
    state,
    { phase: 1, choiceId: "industry_confirmed", rationale: input.rationale ?? null },
    (s) => {
      const o = input.overrides ?? {};
      let next: VentureState = {
        ...s,
        industry: {
          ...s.industry,
          sector: o.sector ? founderLabel(o.sector) : proposal.sector,
          industry: o.industry ? founderLabel(o.industry) : proposal.industry,
          subindustry: o.subindustry ? founderLabel(o.subindustry) : proposal.subindustry,
          naicsCode: proposal.naicsCode,
          archetype: input.archetype,
          marketSize: { tam: proposal.topDown.tamUsd, sam: proposal.topDown.samUsd, som: proposal.topDown.somUsd },
          beachhead: input.beachhead,
          bottomUp: {
            priceCents: s.idea.roughPriceCents ?? 0,
            reachableCustomers: Math.round(segment?.reachableCustomers.value ?? 0),
          },
        },
      };
      if (s.idea.budgetCents === null) next = withInitialCash(next, defaultStartingCashCents);
      return next;
    },
  );
}

export function setBottomUp(
  state: VentureState,
  input: { priceCents: number; reachableCustomers: number },
): VentureState {
  assertAtStep(state, 1, "build");
  if (input.priceCents < 0 || input.reachableCustomers < 0) throw new EngineError("WRONG_STEP", "Values must be positive");
  return {
    ...state,
    industry: {
      ...state.industry,
      bottomUp: { priceCents: Math.round(input.priceCents), reachableCustomers: Math.round(input.reachableCustomers) },
    },
  };
}

/** Bottom up market size in cents: price times reachable customers (per year for one purchase each). */
export function bottomUpMarketCents(state: VentureState): number | null {
  const b = state.industry.bottomUp;
  if (!b || b.priceCents <= 0 || b.reachableCustomers <= 0) return null;
  return b.priceCents * b.reachableCustomers;
}

/* ---------- Phase 2: competitor research ---------- */

export function recordCompetitorResearch(
  state: VentureState,
  research: {
    cards: CompetitorCard[];
    suggestedAxes: VentureState["competitors"]["suggestedAxes"];
    suggestedPositions: VentureState["competitors"]["suggestedPositions"];
    researchedAt: string;
  },
): VentureState {
  assertAtStep(state, 2, "decide");
  return { ...state, competitors: { ...state.competitors, ...research } };
}

export type ChooseRivalInput = {
  positioningMap: NonNullable<VentureState["competitors"]["positioningMap"]>;
  rivalId: string;
  gap: string;
  rationale?: string | null;
};

export function chooseRival(state: VentureState, input: ChooseRivalInput): VentureState {
  const cards = state.competitors.cards;
  if (cards.length === 0) throw new EngineError("WRONG_STEP", "Run competitor research before choosing a rival");
  if (!cards.some((c) => c.id === input.rivalId)) throw new EngineError("UNKNOWN_CHOICE", "Unknown competitor");
  if (input.gap.trim().length === 0) throw new EngineError("UNKNOWN_CHOICE", "Describe the gap to attack");
  return applyOpenDecision(
    state,
    { phase: 2, choiceId: "rival_chosen", rationale: input.rationale ?? null },
    (s) => ({
      ...s,
      competitors: {
        ...s.competitors,
        positioningMap: input.positioningMap,
        chosenRivalId: input.rivalId,
        gap: input.gap.trim(),
      },
    }),
  );
}

/** Share of a card set's facts that carry a source. Used by scoring and the UI. */
export function sourcedShare(cards: readonly CompetitorCard[]): number {
  const facts = cards.flatMap((c) => [c.website, ...Object.values(c.facts)]).filter((f) => f != null);
  if (facts.length === 0) return 0;
  return facts.filter((f) => f!.status === "sourced").length / facts.length;
}
