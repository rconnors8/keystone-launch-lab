import content from "@/content/phases/placeholder.json";
import { scoreChecks } from "@/lib/engine";
import { definePhase } from "./definition";

/**
 * Milestone 0 placeholder that occupies phase 0 to prove the loop end to end.
 * Replaced by the real idea intake in Milestone 1.
 */
export const placeholderPhase = definePhase(content, (state) => {
  const r = state.resources;
  const draft = state.deliverables.drafts["0"];
  return scoreChecks([
    {
      points: 40,
      passed: r.runwayMonths === null || r.runwayMonths >= 3,
      pass: "Your runway covers at least three months at this burn.",
      fail: "Your runway is under three months. Lower the burn or add cash before you build more.",
    },
    {
      points: 30,
      passed: r.cashCents > 0,
      pass: "You still have cash in the bank.",
      fail: "You are out of cash. In Hardcore mode this would end the venture.",
    },
    {
      points: 30,
      passed: Boolean(draft?.approved) && (draft?.text.trim().length ?? 0) >= 40,
      pass: "Your commitment note is written and approved.",
      fail: "Write a commitment note of at least a couple of sentences.",
    },
  ]);
});
