import content from "@/content/phases/phase-0-idea-intake.json";
import { scoreChecks } from "@/lib/engine";
import { definePhase } from "./definition";

export const phase0 = definePhase(content, (state) => {
  const idea = state.idea;
  const qs = idea.clarifyingQuestions ?? [];
  const brief = state.deliverables.drafts["0"];
  return scoreChecks([
    {
      points: 20,
      passed: idea.oneLiner.trim().split(/\s+/).length >= 6,
      pass: "Your one sentence description says what the product does.",
      fail: "Your one sentence description is too short to say what the product does.",
    },
    {
      points: 20,
      passed: idea.targetBuyer.trim().split(/\s+/).length >= 4,
      pass: "You named a specific buyer.",
      fail: "Name a more specific buyer than a broad group.",
    },
    {
      points: 15,
      passed: idea.roughPriceCents !== null && idea.roughPriceCents > 0,
      pass: "You have a starting price to test.",
      fail: "Set a rough price, even a guess, so later phases can test it.",
    },
    {
      points: 15,
      passed: qs.every((q) => q.answer !== null && q.answer.length > 0),
      pass: "You answered every clarifying question.",
      fail: "Some clarifying questions are unanswered.",
    },
    {
      points: 30,
      passed: Boolean(brief?.approved) && (brief?.text.trim().length ?? 0) >= 200,
      pass: "Your brief is written and approved.",
      fail: "Your brief is missing or too short to guide the next phases.",
    },
  ]);
});
