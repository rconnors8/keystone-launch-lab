import content from "@/content/phases/phase-1-industry.json";
import { bottomUpMarketCents, scoreChecks } from "@/lib/engine";
import { definePhase } from "./definition";

export const phase1 = definePhase(content, (state) => {
  const ind = state.industry;
  const size = ind.marketSize;
  const sizes = size ? [size.tam, size.sam, size.som] : [];
  const sourcedSizes = sizes.filter((f) => f.status === "sourced").length;
  const ordered = size ? size.tam.value >= size.sam.value && size.sam.value >= size.som.value : false;
  const bottomUp = bottomUpMarketCents(state);
  const summary = state.deliverables.drafts["1"];
  return scoreChecks([
    {
      points: 15,
      passed: ind.archetype !== null && ind.industry !== null,
      pass: "Your idea is placed in an industry and business type.",
      fail: "Confirm an industry and business type.",
    },
    {
      points: 20,
      passed: sourcedSizes >= 1,
      pass: `${sourcedSizes} of 3 market size figures have a source.`,
      fail: "None of your market size figures has a source yet. Treat them as guesses.",
    },
    {
      points: 15,
      passed: ordered,
      pass: "TAM, SAM and SOM shrink in the right order.",
      fail: "Your SOM should be smaller than SAM, and SAM smaller than TAM.",
    },
    {
      points: 20,
      passed: bottomUp !== null,
      pass: "You have a bottom up estimate you can defend number by number.",
      fail: "Set a price and a count of reachable customers for a bottom up estimate.",
    },
    {
      points: 15,
      passed: (ind.beachhead?.description.trim().split(/\s+/).length ?? 0) >= 8,
      pass: "Your beachhead is described specifically.",
      fail: "Describe your beachhead segment in more detail.",
    },
    {
      points: 15,
      passed: Boolean(summary?.approved),
      pass: "Your market sizing summary is approved.",
      fail: "Approve your market sizing summary.",
    },
  ]);
});
