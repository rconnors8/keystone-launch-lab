import { z } from "zod";
import { bottomUpMarketCents } from "@/lib/engine";
import { formatMoney } from "@/lib/format";
import { ArchetypeSchema, type IndustryProposal, type VentureState } from "@/lib/state/venture-state";
import { AiFactSchema, AiNumberFactSchema, indexSources, RESEARCH_RULES, toSourcedNumber, toSourcedText } from "../facts";
import type { SeenSource, StructuredRequest } from "../generate";
import { stableStringify } from "../stable-json";

function briefContext(state: VentureState): string {
  const brief = state.deliverables.drafts["0"]?.text ?? state.idea.description;
  return `Product brief:\n${brief}\n\nLocation: ${state.idea.location || "not given"}\nRough price: ${
    state.idea.roughPriceCents === null ? "not given" : formatMoney(state.idea.roughPriceCents)
  }`;
}

/* ---------- Industry research (large model + web search) ---------- */

export const IndustryResearchSchema = z.object({
  sector: AiFactSchema,
  industry: AiFactSchema,
  subindustry: AiFactSchema,
  naicsCode: AiFactSchema,
  archetype: ArchetypeSchema,
  archetypeRationale: z.string(),
  topDown: z.object({
    tamUsd: AiNumberFactSchema,
    samUsd: AiNumberFactSchema,
    somUsd: AiNumberFactSchema,
    method: z.string(),
  }),
  segments: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        description: z.string(),
        reachableCustomers: AiNumberFactSchema,
      }),
    )
    .min(2)
    .max(4),
  assumptions: z.array(z.string()),
});
export type IndustryResearch = z.infer<typeof IndustryResearchSchema>;

export function industryResearchRequest(state: VentureState): StructuredRequest<IndustryResearch> {
  return {
    operation: "phase1.research",
    ventureId: state.meta.ventureId,
    research: { searchMaxUses: 8, fetchMaxUses: 4 },
    system: [
      "You are the research analyst in Keystone Launch Lab, an educational startup simulation.",
      "Place the founder's product in an industry and size its market.",
      "Classify: sector, industry, subindustry, and the 2022 NAICS code with its title (for example \"312111 Soft drink manufacturing\").",
      "Pick the business archetype that fits best: dtc_consumer_product, saas, mobile_app, local_service, food_beverage, or other.",
      "Size the market top down in US dollars per year: TAM from a cited industry report or statistic, then SAM narrowed to what this model and location can serve, then SOM as a realistic share in three years.",
      "SAM and SOM are usually derived: cite the source of the starting figure and explain the math in `note`.",
      "Propose 2 to 4 beachhead segments with ids s1, s2 and so on, each with an estimate of reachable customers and how you estimated it.",
      "List the key assumptions behind your numbers.",
      RESEARCH_RULES,
    ].join("\n"),
    context: briefContext(state),
    prompt: "Research and return the industry placement and market sizing.",
    schema: IndustryResearchSchema,
    fake: () => fakeIndustryResearch(),
  };
}

const FAKE_NOTE = "Fake research data. Add an Anthropic API key to run real research.";

function fakeIndustryResearch(): IndustryResearch {
  const f = (value: string) => ({ value, sourceUrl: null, sourceTitle: null });
  const n = (value: number) => ({ value, sourceUrl: null, sourceTitle: null, note: FAKE_NOTE });
  return {
    sector: f("Example sector (fake data)"),
    industry: f("Example industry (fake data)"),
    subindustry: f("Example subindustry (fake data)"),
    naicsCode: f("000000 Example code (fake data)"),
    archetype: "other",
    archetypeRationale: FAKE_NOTE,
    topDown: { tamUsd: n(1_000_000_000), samUsd: n(50_000_000), somUsd: n(500_000), method: FAKE_NOTE },
    segments: [
      { id: "s1", name: "Example segment one", description: "Fake segment for local testing.", reachableCustomers: n(500) },
      { id: "s2", name: "Example segment two", description: "Fake segment for local testing.", reachableCustomers: n(2000) },
    ],
    assumptions: [FAKE_NOTE],
  };
}

/** Converts research output into a proposal, verifying every cited URL against what was seen. */
export function toIndustryProposal(r: IndustryResearch, sources: SeenSource[], nowIso: string): IndustryProposal {
  const idx = indexSources(sources);
  return {
    sector: toSourcedText(r.sector, idx, nowIso),
    industry: toSourcedText(r.industry, idx, nowIso),
    subindustry: toSourcedText(r.subindustry, idx, nowIso),
    naicsCode: toSourcedText(r.naicsCode, idx, nowIso),
    archetype: r.archetype,
    archetypeRationale: r.archetypeRationale,
    topDown: {
      tamUsd: toSourcedNumber(r.topDown.tamUsd, idx, nowIso),
      samUsd: toSourcedNumber(r.topDown.samUsd, idx, nowIso),
      somUsd: toSourcedNumber(r.topDown.somUsd, idx, nowIso),
      method: r.topDown.method,
    },
    segments: r.segments.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      reachableCustomers: toSourcedNumber(s.reachableCustomers, idx, nowIso),
    })),
    assumptions: r.assumptions,
    researchedAt: nowIso,
  };
}

/* ---------- Market sizing summary (mid model) ---------- */

export const SizingSummarySchema = z.object({ summary: z.string().min(80) });

const usd = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

function sizingContext(state: VentureState): string {
  const ind = state.industry;
  const fact = (f: { value: number; status: string }) => ({ usd: usd(f.value), status: f.status });
  const bu = bottomUpMarketCents(state);
  return `Market sizing:\n${stableStringify({
    industry: ind.industry?.value,
    beachhead: ind.beachhead,
    topDown: ind.marketSize
      ? { tam: fact(ind.marketSize.tam), sam: fact(ind.marketSize.sam), som: fact(ind.marketSize.som) }
      : null,
    bottomUp: ind.bottomUp
      ? {
          price: formatMoney(ind.bottomUp.priceCents),
          reachableCustomers: ind.bottomUp.reachableCustomers,
          total: bu === null ? null : formatMoney(bu),
        }
      : null,
  })}`;
}

export function sizingSummaryRequest(state: VentureState): StructuredRequest<z.infer<typeof SizingSummarySchema>> {
  return {
    operation: "phase1.summary",
    ventureId: state.meta.ventureId,
    system: [
      "You are the mentor in Keystone Launch Lab, an educational startup simulation.",
      "Write a market sizing summary of one or two short paragraphs for the founder's plan.",
      "Use only the numbers given. Say which numbers are sourced and which are estimates.",
      "Compare top down and bottom up, explain any big gap, and end with the one assumption that carries the most risk.",
      "Plain language. Never use em dashes, en dashes or hyphens.",
    ].join("\n"),
    context: sizingContext(state),
    prompt: "Write the market sizing summary.",
    schema: SizingSummarySchema,
    fake: () => {
      const bu = bottomUpMarketCents(state);
      return {
        summary:
          `Our beachhead is ${state.industry.beachhead?.name ?? "not chosen yet"}. ` +
          `Bottom up, ${state.industry.bottomUp?.reachableCustomers ?? 0} reachable customers at ` +
          `${formatMoney(state.industry.bottomUp?.priceCents ?? 0)} gives ${bu === null ? "no estimate yet" : formatMoney(bu)}. ` +
          "The top down figures are fake test data until real research runs. The riskiest assumption is how many customers we can actually reach.",
      };
    },
  };
}
