import { describe, expect, it } from "vitest";
import {
  applyDecision,
  applyEffects,
  approveDraft,
  canEnterPhase,
  completeLearn,
  completePhase,
  computeRunwayMonths,
  DEFAULT_STARTING_CASH_CENTS,
  EngineError,
  enterPhase,
  nextFloat,
  realizeEffects,
  recordDraft,
  scoreChecks,
  type ChoiceRule,
} from "@/lib/engine";
import { VentureStateSchema, type PhaseId, type VentureState } from "@/lib/state/venture-state";
import { newVenture } from "../helpers";

const NOW = "2026-11-29T12:00:00.000Z";

const CHOICES: ChoiceRule[] = [
  { id: "spend", effects: [{ kind: "cash", deltaCents: -100_000 }, { kind: "burn", deltaCents: 50_000 }] },
  { id: "save", effects: [{ kind: "burn", deltaCents: 10_000 }, { kind: "morale", delta: -5 }] },
  { id: "noisy", variance: 0.2, effects: [{ kind: "burn", deltaCents: 100_000 }] },
];

/** Drives one phase through all four steps. */
function runPhase(state: VentureState, phase: PhaseId, choiceId = "save"): VentureState {
  let s = completeLearn(state, phase);
  s = applyDecision(s, { phase, choiceId }, CHOICES);
  s = recordDraft(s, phase, "A draft long enough to count as a real commitment note.");
  s = approveDraft(s, phase);
  return completePhase(s, phase, { score: 80, feedback: ["ok"] }, NOW);
}

describe("rng", () => {
  it("is deterministic for the same state", () => {
    expect(nextFloat(7)).toEqual(nextFloat(7));
  });
  it("produces values in [0, 1) and advances state", () => {
    let s = 1;
    for (let i = 0; i < 1000; i++) {
      const d = nextFloat(s);
      expect(d.value).toBeGreaterThanOrEqual(0);
      expect(d.value).toBeLessThan(1);
      expect(d.nextState).not.toBe(s);
      s = d.nextState;
    }
  });
});

describe("resources", () => {
  it("computes runway, with null for zero burn and 0 when broke", () => {
    expect(computeRunwayMonths(300_000, 100_000)).toBe(3);
    expect(computeRunwayMonths(100_000, 0)).toBeNull();
    expect(computeRunwayMonths(-5, 100)).toBe(0);
  });
  it("clamps reputation and morale and never lets burn go negative", () => {
    const base = newVenture().resources;
    const r = applyEffects(base, [
      { kind: "reputation", delta: 500 },
      { kind: "morale", delta: -500 },
      { kind: "burn", deltaCents: -1_000_000 },
    ]);
    expect(r.reputation).toBe(100);
    expect(r.morale).toBe(0);
    expect(r.monthlyBurnCents).toBe(0);
  });
});

describe("createVentureState", () => {
  it("creates a schema valid state with only phase 0 unlocked", () => {
    const s = newVenture();
    expect(() => VentureStateSchema.parse(s)).not.toThrow();
    expect(s.progress.phases[0]!.status).toBe("active");
    expect(s.progress.phases.slice(1).every((p) => p.status === "locked")).toBe(true);
    expect(s.resources.cashCents).toBe(DEFAULT_STARTING_CASH_CENTS);
    expect(s.resources.runwayMonths).toBeNull();
  });
  it("uses the founder budget when given", () => {
    expect(newVenture({ budgetCents: 1_234_00 }).resources.cashCents).toBe(1_234_00);
  });
});

describe("four step loop", () => {
  it("enforces step order", () => {
    const s = newVenture();
    expect(() => applyDecision(s, { phase: 0, choiceId: "save" }, CHOICES)).toThrow(EngineError);
    expect(() => recordDraft(s, 0, "x")).toThrow(/expected build/);
    expect(() => completeLearn(s, 1)).toThrow(/locked/);
  });

  it("applies decision effects and recomputes runway", () => {
    let s = completeLearn(newVenture(), 0);
    s = applyDecision(s, { phase: 0, choiceId: "spend" }, CHOICES);
    expect(s.resources.cashCents).toBe(DEFAULT_STARTING_CASH_CENTS - 100_000);
    expect(s.resources.monthlyBurnCents).toBe(50_000);
    expect(s.resources.runwayMonths).toBe(8);
    expect(s.progress.phases[0]!.step).toBe("build");
    expect(s.decisions).toHaveLength(1);
  });

  it("rejects unknown choices", () => {
    const s = completeLearn(newVenture(), 0);
    expect(() => applyDecision(s, { phase: 0, choiceId: "nope" }, CHOICES)).toThrow(/No choice/);
  });

  it("requires a draft before approval and versions drafts", () => {
    let s = applyDecision(completeLearn(newVenture(), 0), { phase: 0, choiceId: "save" }, CHOICES);
    expect(() => approveDraft(s, 0)).toThrow(/no draft/);
    s = recordDraft(s, 0, "first");
    s = recordDraft(s, 0, "second");
    expect(s.deliverables.drafts["0"]).toMatchObject({ text: "second", version: 2, approved: false });
    s = approveDraft(s, 0);
    expect(s.deliverables.drafts["0"]!.approved).toBe(true);
    expect(s.progress.phases[0]!.step).toBe("react");
  });

  it("completing a phase records the score and unlocks the next phase", () => {
    const s = runPhase(newVenture(), 0);
    expect(s.progress.phases[0]).toMatchObject({ status: "done", score: 80, completedAt: NOW });
    expect(s.progress.phases[1]).toMatchObject({ status: "active", step: "learn" });
    expect(s.progress.currentPhase).toBe(1);
    expect(s.scores.phases).toEqual([{ phase: 0, score: 80, feedback: ["ok"] }]);
    expect(canEnterPhase(s, 1)).toBe(true);
    expect(canEnterPhase(s, 2)).toBe(false);
    expect(() => enterPhase(s, 2)).toThrow(/locked/);
  });

  it("rejects out of range scores", () => {
    let s = applyDecision(completeLearn(newVenture(), 0), { phase: 0, choiceId: "save" }, CHOICES);
    s = approveDraft(recordDraft(s, 0, "x"), 0);
    expect(() => completePhase(s, 0, { score: 101, feedback: [] }, NOW)).toThrow(EngineError);
  });

  it("marks the venture completed after the last phase", () => {
    let s = newVenture();
    for (let p = 0; p <= 12; p++) s = runPhase(s, p as PhaseId);
    expect(s.meta.status).toBe("completed");
    expect(s.progress.phases.every((p) => p.status === "done")).toBe(true);
  });
});

describe("revisiting a decision", () => {
  it("replays resources from scratch and marks later phases stale", () => {
    let s = runPhase(newVenture(), 0, "save");
    s = runPhase(s, 1, "save");
    s = enterPhase(s, 0);
    s = applyDecision(s, { phase: 0, choiceId: "spend" }, CHOICES);

    // phase 0 decision replaced; phase 1 decision kept
    expect(s.decisions.map((d) => [d.phase, d.choiceId])).toEqual([[0, "spend"], [1, "save"]]);
    // cash: start - 100000; burn: 50000 (spend) + 10000 (save on phase 1)
    expect(s.resources.cashCents).toBe(DEFAULT_STARTING_CASH_CENTS - 100_000);
    expect(s.resources.monthlyBurnCents).toBe(60_000);
    expect(s.progress.phases[0]).toMatchObject({ status: "active", step: "build" });
    expect(s.progress.phases[1]!.status).toBe("stale");
    expect(s.deliverables.drafts["1"]!.stale).toBe(true);
    expect(s.deliverables.drafts["0"]!.stale).toBe(false);
  });
});

describe("variance and reproducibility", () => {
  it("same seed gives the same outcome, different seed can differ", () => {
    const run = (seed: number) =>
      applyDecision(completeLearn(newVenture({ seed }), 0), { phase: 0, choiceId: "noisy" }, CHOICES)
        .resources.monthlyBurnCents;
    expect(run(1)).toBe(run(1));
    const values = new Set([1, 2, 3, 4, 5].map(run));
    expect(values.size).toBeGreaterThan(1);
    for (const v of values) {
      expect(v).toBeGreaterThanOrEqual(80_000);
      expect(v).toBeLessThanOrEqual(120_000);
    }
  });
  it("records realized effects so replay is exact", () => {
    const { effects } = realizeEffects(CHOICES[2]!, 99);
    const s = applyDecision(completeLearn(newVenture({ seed: 99 }), 0), { phase: 0, choiceId: "noisy" }, CHOICES);
    expect(s.decisions[0]!.effects).toEqual(effects);
  });
});

describe("hardcore mode", () => {
  const broke: ChoiceRule[] = [
    { id: "blowout", effects: [{ kind: "cash", deltaCents: -10_000_000 }, { kind: "burn", deltaCents: 1 }] },
  ];
  it("ends the venture at zero runway", () => {
    const s = applyDecision(completeLearn(newVenture({ mode: "hardcore" }), 0), { phase: 0, choiceId: "blowout" }, broke);
    expect(s.meta.status).toBe("ended");
    expect(() => recordDraft(s, 0, "x")).toThrow(/Venture ended/);
  });
  it("does not end the venture in guided mode", () => {
    const s = applyDecision(completeLearn(newVenture(), 0), { phase: 0, choiceId: "blowout" }, broke);
    expect(s.meta.status).toBe("active");
  });
});

describe("purity", () => {
  it("never mutates its input", () => {
    const s = newVenture();
    const frozen = JSON.stringify(s);
    runPhase(s, 0);
    expect(JSON.stringify(s)).toBe(frozen);
  });
});

describe("scoreChecks", () => {
  it("normalizes to 0 to 100 and returns feedback per check", () => {
    const r = scoreChecks([
      { points: 1, passed: true, pass: "a", fail: "b" },
      { points: 3, passed: false, pass: "c", fail: "d" },
    ]);
    expect(r).toEqual({ score: 25, feedback: ["a", "d"] });
    expect(scoreChecks([]).score).toBe(0);
  });
});
