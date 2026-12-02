import content from "@/content/phases/phase-2-competitors.json";
import { scoreChecks, sourcedShare } from "@/lib/engine";
import { definePhase } from "./definition";

export const phase2 = definePhase(content, (state) => {
  const c = state.competitors;
  const direct = c.cards.filter((x) => x.kind === "direct").length;
  const share = sourcedShare(c.cards);
  const battlecard = state.deliverables.drafts["2"];
  return scoreChecks([
    {
      points: 20,
      passed: direct >= 5,
      pass: `You mapped ${direct} direct competitors.`,
      fail: `Only ${direct} direct competitors found. Five or more gives a truer picture.`,
    },
    {
      points: 20,
      passed: share >= 0.6,
      pass: `${Math.round(share * 100)} percent of competitor facts have a source.`,
      fail: `Only ${Math.round(share * 100)} percent of competitor facts have a source. Treat the rest with care.`,
    },
    {
      points: 15,
      passed: c.positioningMap !== null,
      pass: "You placed yourself on a positioning map.",
      fail: "Place yourself on the positioning map.",
    },
    {
      points: 25,
      passed: (c.gap?.trim().split(/\s+/).length ?? 0) >= 10,
      pass: "Your gap is specific enough to build a story around.",
      fail: "Describe the gap you will attack in at least a full sentence.",
    },
    {
      points: 20,
      passed: Boolean(battlecard?.approved),
      pass: "Your battlecard is approved.",
      fail: "Approve your battlecard.",
    },
  ]);
});
