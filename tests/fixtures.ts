import type { CompetitorCard, IndustryProposal } from "@/lib/state/venture-state";

const NOW = "2026-11-29T12:00:00.000Z";
const src = (value: string, url = "https://example.org/report") =>
  ({ status: "sourced", value, sourceUrl: url, retrievedAt: NOW }) as const;
const unv = (value: string) => ({ status: "unverified", value }) as const;

export const intake = {
  productName: "Sunrise Lemonade",
  oneLiner: "Cold pressed lemonade delivered to offices every Monday morning",
  description: "A weekly office delivery of fresh lemonade in returnable glass bottles.",
  targetBuyer: "Office managers at tech companies with 20 to 200 staff",
  roughPriceCents: 4900,
  salesModel: "subscription" as const,
  location: "Albany, NY",
  budgetCents: 800000,
  founderBackground: "Former barista",
  photoUrls: [],
};

export const proposal: IndustryProposal = {
  sector: src("Consumer staples"),
  industry: src("Beverages"),
  subindustry: unv("Office refreshment services"),
  naicsCode: src("312111 Soft drink manufacturing"),
  archetype: "food_beverage",
  archetypeRationale: "A packaged drink sold to businesses.",
  topDown: {
    tamUsd: { status: "sourced", value: 1_000_000_000, sourceUrl: "https://example.org/tam", retrievedAt: NOW },
    samUsd: { status: "unverified", value: 50_000_000, note: "Derived from TAM" },
    somUsd: { status: "unverified", value: 1_000_000, note: "Assumption" },
    method: "Industry report narrowed to the region",
  },
  segments: [
    {
      id: "s1",
      name: "Tech offices in the Capital Region",
      description: "Offices with 20 to 200 staff",
      reachableCustomers: { status: "unverified", value: 400, note: "Estimate" },
    },
  ],
  assumptions: ["One delivery per week"],
  researchedAt: NOW,
};

export function card(i: number, kind: CompetitorCard["kind"] = "direct", sourced = true): CompetitorCard {
  const fact = (v: string) => (sourced ? src(v, `https://competitor${i}.example.com`) : unv(v));
  return {
    id: `c${i}`,
    name: `Competitor ${i}`,
    kind,
    website: fact(`https://competitor${i}.example.com`),
    facts: { positioning: fact("Premium"), pricePoints: fact("$5 a bottle") },
  };
}
