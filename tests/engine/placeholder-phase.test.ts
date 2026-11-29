import { describe, expect, it } from "vitest";
import { applyDecision, approveDraft, completeLearn, recordDraft } from "@/lib/engine";
import { placeholderPhase } from "@/lib/phases/placeholder";
import { PHASES } from "@/lib/phases/catalog";
import content from "@/content/phases/placeholder.json";
import { newVenture } from "../helpers";

/** Rule 6: no em dashes, en dashes or hyphens in user facing copy. */
const DASHES = /[—–-]/;

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) if (k !== "id" && k !== "kind") collectStrings(v, out);
  }
  return out;
}

describe("placeholder phase content", () => {
  it("loads and validates", () => {
    expect(placeholderPhase.choiceRules).toHaveLength(3);
  });

  it("has no dashes or hyphens in user facing copy", () => {
    const strings = [...collectStrings(content), ...PHASES.map((p) => p.title)];
    const offenders = strings.filter((s) => DASHES.test(s));
    expect(offenders).toEqual([]);
  });

  it("scores by code: low runway and no draft lose points", () => {
    let s = completeLearn(newVenture({ budgetCents: 100_000 }), 0);
    s = applyDecision(s, { phase: 0, choiceId: "full_time" }, placeholderPhase.choiceRules);
    const result = placeholderPhase.score(s);
    expect(result.score).toBe(30); // only "still has cash"
    expect(result.feedback).toHaveLength(3);
  });

  it("scores 100 for a sustainable choice with an approved note", () => {
    let s = completeLearn(newVenture(), 0);
    s = applyDecision(s, { phase: 0, choiceId: "nights_weekends" }, placeholderPhase.choiceRules);
    s = approveDraft(recordDraft(s, 0, "I will keep my job and build at night until the idea proves itself."), 0);
    expect(placeholderPhase.score(s).score).toBe(100);
  });
});
