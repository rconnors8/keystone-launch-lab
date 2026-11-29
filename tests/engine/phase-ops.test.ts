import { describe, expect, it } from "vitest";
import {
  answerClarifyingQuestions,
  approveDraft,
  bottomUpMarketCents,
  chooseRival,
  completeLearn,
  completePhase,
  confirmIndustry,
  DEFAULT_STARTING_CASH_CENTS,
  EngineError,
  enterPhase,
  recordClarifyingQuestions,
  recordCompetitorResearch,
  recordDraft,
  recordIndustryProposal,
  setBottomUp,
  sourcedShare,
  submitIntake,
} from "@/lib/engine";
import { phase0 } from "@/lib/phases/phase-0";
import { phase1 } from "@/lib/phases/phase-1";
import { phase2 } from "@/lib/phases/phase-2";
import { VentureStateSchema, type VentureState } from "@/lib/state/venture-state";
import { card, intake, proposal } from "../fixtures";
import { newVenture } from "../helpers";

const NOW = "2026-11-29T12:00:00.000Z";
const BRIEF = "A".repeat(10) + " ".concat("This brief is long enough to count. ".repeat(8));

function finish(s: VentureState, phase: 0 | 1 | 2, score: (s: VentureState) => { score: number; feedback: string[] }) {
  s = recordDraft(s, phase, BRIEF);
  s = approveDraft(s, phase);
  return completePhase(s, phase, score(s), NOW);
}

function throughPhase0(budget: number | null = intake.budgetCents) {
  let s = completeLearn(newVenture(), 0);
  s = submitIntake(s, { ...intake, budgetCents: budget });
  s = recordClarifyingQuestions(s, [{ id: "q1", question: "Subscription?", why: "Pricing model", answer: null }]);
  s = answerClarifyingQuestions(s, { q1: "Yes, weekly" });
  return finish(s, 0, phase0.score);
}

describe("phase 0 intake", () => {
  it("stores the idea, renames the venture and uses the budget as starting cash", () => {
    const s = submitIntake(completeLearn(newVenture(), 0), intake);
    expect(s.idea.oneLiner).toBe(intake.oneLiner);
    expect(s.meta.name).toBe("Sunrise Lemonade");
    expect(s.resources.cashCents).toBe(800_000);
    expect(s.progress.phases[0]!.step).toBe("build");
    expect(() => VentureStateSchema.parse(s)).not.toThrow();
  });

  it("keeps the default cash when no budget is given", () => {
    const s = submitIntake(completeLearn(newVenture(), 0), { ...intake, budgetCents: null });
    expect(s.resources.cashCents).toBe(DEFAULT_STARTING_CASH_CENTS);
  });

  it("caps clarifying questions at 5 and records answers", () => {
    const s = submitIntake(completeLearn(newVenture(), 0), intake);
    const six = Array.from({ length: 6 }, (_, i) => ({ id: `q${i}`, question: "?", why: "", answer: null }));
    expect(() => recordClarifyingQuestions(s, six)).toThrow(EngineError);
    expect(() => answerClarifyingQuestions(s, { q1: "x" })).toThrow(/No clarifying/);
  });

  it("scores a complete intake at 100", () => {
    const s = throughPhase0();
    expect(s.progress.phases[0]!.score).toBe(100);
    expect(s.progress.phases[1]!.status).toBe("active");
  });

  it("revising the intake resets clarifying questions", () => {
    let s = enterPhase(throughPhase0(), 0);
    s = submitIntake(s, { ...intake, oneLiner: "Something else entirely for offices" });
    expect(s.idea.clarifyingQuestions).toBeNull();
  });
});

describe("phase 1 industry", () => {
  const atDecide = () => completeLearn(throughPhase0(null), 1);

  it("requires research before confirming", () => {
    expect(() =>
      confirmIndustry(atDecide(), { archetype: "saas", beachhead: { segmentId: null, name: "x", description: "y" } }, 1),
    ).toThrow(/research/);
  });

  it("confirms the proposal, seeds bottom up sizing, and applies the archetype default cash", () => {
    let s = recordIndustryProposal(atDecide(), proposal);
    s = confirmIndustry(
      s,
      {
        archetype: "food_beverage",
        overrides: { subindustry: "Office drinks" },
        beachhead: { segmentId: "s1", name: "Tech offices", description: "Offices with 20 to 200 staff near Albany" },
      },
      1_000_000,
    );
    expect(s.industry.archetype).toBe("food_beverage");
    expect(s.industry.subindustry).toEqual({ status: "unverified", value: "Office drinks", note: "Set by the founder" });
    expect(s.industry.sector).toEqual(proposal.sector);
    expect(s.industry.bottomUp).toEqual({ priceCents: 4900, reachableCustomers: 400 });
    expect(bottomUpMarketCents(s)).toBe(4900 * 400);
    expect(s.resources.cashCents).toBe(1_000_000);
  });

  it("does not override a stated budget with the archetype default", () => {
    let s = completeLearn(throughPhase0(800_000), 1);
    s = recordIndustryProposal(s, proposal);
    s = confirmIndustry(s, { archetype: "saas", beachhead: { segmentId: null, name: "x", description: "y" } }, 1);
    expect(s.resources.cashCents).toBe(800_000);
  });

  it("rejects unknown segments and negative bottom up values", () => {
    const s = recordIndustryProposal(atDecide(), proposal);
    expect(() =>
      confirmIndustry(s, { archetype: "saas", beachhead: { segmentId: "nope", name: "", description: "" } }, 1),
    ).toThrow(/segment/);
    const confirmed = confirmIndustry(s, { archetype: "saas", beachhead: { segmentId: null, name: "x", description: "y" } }, 1);
    expect(() => setBottomUp(confirmed, { priceCents: -1, reachableCustomers: 1 })).toThrow();
    expect(setBottomUp(confirmed, { priceCents: 100, reachableCustomers: 10 }).industry.bottomUp).toEqual({
      priceCents: 100,
      reachableCustomers: 10,
    });
  });

  it("scores consistent, sourced sizing well", () => {
    let s = recordIndustryProposal(atDecide(), proposal);
    s = confirmIndustry(
      s,
      { archetype: "food_beverage", beachhead: { segmentId: "s1", name: "Tech offices", description: "Offices with twenty to two hundred staff in the Capital Region" } },
      1_000_000,
    );
    s = finish(s, 1, phase1.score);
    expect(s.progress.phases[1]!.score).toBe(100);
  });
});

describe("phase 2 competitors", () => {
  function atDecide() {
    let s = completeLearn(throughPhase0(), 1);
    s = recordIndustryProposal(s, proposal);
    s = confirmIndustry(s, { archetype: "food_beverage", beachhead: { segmentId: "s1", name: "a", description: "b" } }, 1);
    s = finish(s, 1, phase1.score);
    return completeLearn(s, 2);
  }
  const cards = [1, 2, 3, 4, 5].map((i) => card(i)).concat([card(6, "indirect", false)]);
  const map = { xAxis: "Price", yAxis: "Freshness", self: { x: 40, y: 90 }, competitors: { c1: { x: 80, y: 30 } } };

  it("stores research and computes the sourced share", () => {
    const s = recordCompetitorResearch(atDecide(), { cards, suggestedAxes: [], suggestedPositions: {}, researchedAt: NOW });
    expect(s.competitors.cards).toHaveLength(6);
    expect(sourcedShare(s.competitors.cards)).toBeCloseTo(15 / 18);
  });

  it("validates the rival and the gap", () => {
    const s = recordCompetitorResearch(atDecide(), { cards, suggestedAxes: [], suggestedPositions: {}, researchedAt: NOW });
    expect(() => chooseRival(atDecide(), { positioningMap: map, rivalId: "c1", gap: "x" })).toThrow(/research/);
    expect(() => chooseRival(s, { positioningMap: map, rivalId: "zz", gap: "x" })).toThrow(/Unknown/);
    expect(() => chooseRival(s, { positioningMap: map, rivalId: "c1", gap: "  " })).toThrow(/gap/);
  });

  it("records the decision and scores a sharp gap at 100", () => {
    let s = recordCompetitorResearch(atDecide(), { cards, suggestedAxes: [], suggestedPositions: {}, researchedAt: NOW });
    s = chooseRival(s, {
      positioningMap: map,
      rivalId: "c1",
      gap: "No one delivers fresh pressed lemonade to small offices on a weekly schedule with returnable bottles",
    });
    expect(s.competitors.chosenRivalId).toBe("c1");
    s = finish(s, 2, phase2.score);
    expect(s.progress.phases[2]!.score).toBe(100);
    expect(s.progress.phases[3]!.status).toBe("active");
  });

  it("changing the industry decision marks phase 2 stale", () => {
    let s = recordCompetitorResearch(atDecide(), { cards, suggestedAxes: [], suggestedPositions: {}, researchedAt: NOW });
    s = chooseRival(s, { positioningMap: map, rivalId: "c1", gap: "A real gap" });
    s = finish(s, 2, phase2.score);
    s = confirmIndustry(enterPhase(s, 1), { archetype: "saas", beachhead: { segmentId: null, name: "x", description: "y" } }, 1);
    expect(s.progress.phases[2]!.status).toBe("stale");
  });
});
