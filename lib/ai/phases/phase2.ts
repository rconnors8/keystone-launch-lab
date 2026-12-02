import { z } from "zod";
import { formatMoney } from "@/lib/format";
import {
  COMPETITOR_FACT_KEYS,
  type CompetitorCard,
  type CompetitorFactKey,
  type VentureState,
} from "@/lib/state/venture-state";
import { AiFactSchema, indexSources, RESEARCH_RULES, toSourcedText, type AiFact } from "../facts";
import type { SeenSource, StructuredRequest } from "../generate";
import { stableStringify } from "../stable-json";

const FactsSchema = z.object(
  Object.fromEntries(COMPETITOR_FACT_KEYS.map((k) => [k, AiFactSchema])) as Record<CompetitorFactKey, typeof AiFactSchema>,
);

const AiCompetitorSchema = z.object({
  name: z.string(),
  kind: z.enum(["direct", "indirect"]),
  website: AiFactSchema,
  facts: FactsSchema,
});

export const CompetitorResearchSchema = z.object({
  competitors: z.array(AiCompetitorSchema).min(1).max(13),
  substitute: z.object({ name: z.string(), description: AiFactSchema }),
  suggestedAxes: z.array(z.object({ x: z.string(), y: z.string(), why: z.string() })).min(1).max(3),
  /** Estimated positions (0 to 100) on the FIRST suggested axes, one per competitor name. */
  positions: z.array(z.object({ name: z.string(), x: z.number(), y: z.number() })),
});
export type CompetitorResearch = z.infer<typeof CompetitorResearchSchema>;

function researchContext(state: VentureState): string {
  const ind = state.industry;
  return `Venture:\n${stableStringify({
    brief: state.deliverables.drafts["0"]?.text ?? state.idea.description,
    industry: ind.industry?.value ?? null,
    subindustry: ind.subindustry?.value ?? null,
    beachhead: ind.beachhead,
    location: state.idea.location,
    price: state.idea.roughPriceCents === null ? null : formatMoney(state.idea.roughPriceCents),
  })}`;
}

export function competitorResearchRequest(state: VentureState): StructuredRequest<CompetitorResearch> {
  return {
    operation: "phase2.research",
    ventureId: state.meta.ventureId,
    research: { searchMaxUses: 15, fetchMaxUses: 8 },
    system: [
      "You are the research analyst in Keystone Launch Lab, an educational startup simulation.",
      "Find the real companies this venture would compete with for its beachhead customer.",
      "Return 5 to 8 direct competitors (similar product, same customer) and 3 to 5 indirect competitors (same problem, different solution), all real companies that exist today.",
      "Also return the main substitute: what customers do today instead of buying anything.",
      `For each competitor fill every fact: ${COMPETITOR_FACT_KEYS.join(", ")}.`,
      "founded is a year, hq a city, funding is public status or disclosed funding, pricePoints are real listed prices, channels are where they sell and market, adStyle is how their ads look and sound, reviewLove and reviewHate are themes from real customer reviews.",
      "Suggest 1 to 3 pairs of positioning axes that matter to this customer, and estimate positions from 0 to 100 on the first pair for every competitor, based on the facts you found.",
      RESEARCH_RULES,
    ].join("\n"),
    context: researchContext(state),
    prompt: "Research the competitors and return them.",
    schema: CompetitorResearchSchema,
    fake: () => fakeCompetitorResearch(),
  };
}

const FAKE = "Fake research data. Add an Anthropic API key to run real research.";

function fakeCompetitorResearch(): CompetitorResearch {
  const f = (value: string): AiFact => ({ value, sourceUrl: null, sourceTitle: null });
  const facts = () =>
    Object.fromEntries(COMPETITOR_FACT_KEYS.map((k) => [k, f(FAKE)])) as Record<CompetitorFactKey, AiFact>;
  const make = (letter: string, kind: "direct" | "indirect") => ({
    name: `Example Competitor ${letter} (fake)`,
    kind,
    website: f("Not researched"),
    facts: facts(),
  });
  const competitors = [
    ...["A", "B", "C", "D", "E"].map((l) => make(l, "direct")),
    ...["F", "G", "H"].map((l) => make(l, "indirect")),
  ];
  return {
    competitors,
    substitute: { name: "Doing it themselves (fake)", description: f(FAKE) },
    suggestedAxes: [{ x: "Price", y: "Convenience", why: FAKE }],
    positions: competitors.map((c, i) => ({ name: c.name, x: 15 + ((i * 37) % 70), y: 20 + ((i * 53) % 60) })),
  };
}

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40);

const clampPct = (n: number) => Math.min(100, Math.max(0, Math.round(n)));

/** Converts research into cards, verifying every cited URL against what was actually seen. */
export function toCompetitorState(r: CompetitorResearch, sources: SeenSource[], nowIso: string) {
  const idx = indexSources(sources);
  const used = new Set<string>();
  const idFor = (name: string) => {
    let id = slug(name) || "competitor";
    while (used.has(id)) id = `${id}_x`;
    used.add(id);
    return id;
  };

  const cards: CompetitorCard[] = r.competitors.map((c) => ({
    id: idFor(c.name),
    name: c.name,
    kind: c.kind,
    website: toSourcedText(c.website, idx, nowIso),
    facts: Object.fromEntries(
      COMPETITOR_FACT_KEYS.map((k) => [k, toSourcedText(c.facts[k], idx, nowIso)]),
    ) as CompetitorCard["facts"],
  }));
  cards.push({
    id: idFor(r.substitute.name),
    name: r.substitute.name,
    kind: "substitute",
    website: null,
    facts: { positioning: toSourcedText(r.substitute.description, idx, nowIso) },
  });

  const byName = new Map(cards.map((c) => [c.name, c.id]));
  const suggestedPositions = Object.fromEntries(
    r.positions
      .filter((p) => byName.has(p.name))
      .map((p) => [byName.get(p.name)!, { x: clampPct(p.x), y: clampPct(p.y) }]),
  );

  return { cards, suggestedAxes: r.suggestedAxes, suggestedPositions, researchedAt: nowIso };
}

/* ---------- Battlecard (mid model) ---------- */

export const BattlecardSchema = z.object({ battlecard: z.string().min(200) });

function battlecardContext(state: VentureState): string {
  const c = state.competitors;
  return `Competitive research:\n${stableStringify({
    product: state.idea.oneLiner,
    beachhead: state.industry.beachhead?.name ?? null,
    rival: c.cards.find((x) => x.id === c.chosenRivalId)?.name ?? null,
    gap: c.gap,
    map: c.positioningMap ? { xAxis: c.positioningMap.xAxis, yAxis: c.positioningMap.yAxis } : null,
    competitors: c.cards.map((card) => ({
      name: card.name,
      kind: card.kind,
      facts: Object.fromEntries(
        Object.entries(card.facts).map(([k, f]) => [k, { value: f!.value, sourced: f!.status === "sourced" }]),
      ),
    })),
  })}`;
}

export function battlecardRequest(state: VentureState): StructuredRequest<z.infer<typeof BattlecardSchema>> {
  return {
    operation: "phase2.battlecard",
    ventureId: state.meta.ventureId,
    system: [
      "You are the mentor in Keystone Launch Lab, an educational startup simulation.",
      "Write a competitor battlecard in plain text with labeled sections: The rival to beat, Our gap, then one short block per direct competitor (Strong at, Weak at, How we win), then The substitute.",
      "Use only facts given. When you rely on a fact marked sourced: false, add \"(unverified)\" after it.",
      "Never invent facts, prices or reviews. Never use em dashes, en dashes or hyphens.",
    ].join("\n"),
    context: battlecardContext(state),
    prompt: "Write the battlecard.",
    schema: BattlecardSchema,
    fake: () => {
      const c = state.competitors;
      const rival = c.cards.find((x) => x.id === c.chosenRivalId)?.name ?? "not chosen";
      const blocks = c.cards
        .filter((x) => x.kind === "direct")
        .map((x) => `${x.name}\nStrong at: unknown (unverified)\nWeak at: unknown (unverified)\nHow we win: ${c.gap ?? "to be decided"}`);
      return {
        battlecard: [`The rival to beat: ${rival}`, `Our gap: ${c.gap ?? "to be decided"}`, ...blocks, "The substitute: fake research data."].join("\n\n"),
      };
    },
  };
}
