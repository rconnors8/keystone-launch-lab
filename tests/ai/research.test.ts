import { describe, expect, it } from "vitest";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { indexSources, toSourcedNumber, toSourcedText } from "@/lib/ai/facts";
import { collectToolSources, createGenerator, extractJson, normalizeUrl } from "@/lib/ai/generate";
import { IndustryResearchSchema, industryResearchRequest, toIndustryProposal } from "@/lib/ai/phases/phase1";
import { CompetitorResearchSchema, competitorResearchRequest, toCompetitorState } from "@/lib/ai/phases/phase2";
import { DASH_PATTERN } from "@/lib/copy/dashes";
import { completeLearn } from "@/lib/engine";
import { PHASES } from "@/lib/phases/catalog";
import { IndustryProposalSchema, CompetitorCardSchema } from "@/lib/state/venture-state";
import phase0 from "@/content/phases/phase-0-idea-intake.json";
import phase1 from "@/content/phases/phase-1-industry.json";
import phase2 from "@/content/phases/phase-2-competitors.json";
import archetypes from "@/content/archetypes.json";
import { newVenture } from "../helpers";

const NOW = "2026-11-29T12:00:00.000Z";

describe("source verification (rule 3)", () => {
  const seen = indexSources([{ url: "https://Example.com/report/", title: "Report" }]);

  it("marks a fact sourced only when its URL was actually seen", () => {
    expect(toSourcedText({ value: "x", sourceUrl: "https://example.com/report", sourceTitle: null }, seen, NOW)).toMatchObject({
      status: "sourced",
      sourceUrl: "https://Example.com/report/",
      sourceTitle: "Report",
    });
    expect(toSourcedText({ value: "x", sourceUrl: "https://made-up.example/page", sourceTitle: "Fake" }, seen, NOW)).toMatchObject({
      status: "unverified",
      note: expect.stringMatching(/not among the pages/),
    });
    expect(toSourcedText({ value: "x", sourceUrl: null, sourceTitle: null }, seen, NOW)).toMatchObject({ status: "unverified" });
  });

  it("keeps estimate notes on unverified numbers and never stores negatives", () => {
    const n = toSourcedNumber({ value: -5, sourceUrl: null, sourceTitle: null, note: "10% of TAM" }, seen, NOW);
    expect(n).toEqual({ status: "unverified", value: 0, note: "Estimate: 10% of TAM" });
  });

  it("normalizes URLs for comparison", () => {
    expect(normalizeUrl("https://A.com/x/#top")).toBe(normalizeUrl("https://a.com/x"));
  });
});

describe("collectToolSources", () => {
  it("takes URLs from tool results only, never from model text", () => {
    const content = [
      { type: "text", text: "See https://hallucinated.example/page" },
      {
        type: "web_search_tool_result",
        content: [{ type: "web_search_result", url: "https://real.example/a", title: "A", encrypted_content: "" }],
      },
      { type: "web_fetch_tool_result", content: { type: "web_fetch_result", url: "https://real.example/b", content: { title: "B" } } },
      { type: "bash_code_execution_tool_result", content: { stdout: "found https://real.example/c in results" } },
    ];
    const urls = collectToolSources(content).map((s) => s.url).sort();
    expect(urls).toEqual(["https://real.example/a", "https://real.example/b", "https://real.example/c"]);
  });
});

describe("extractJson", () => {
  it("reads the JSON after the last tool block", () => {
    const content = [
      { type: "text", text: "Let me search." },
      { type: "web_search_tool_result" },
      { type: "text", text: '{"ok":true}' },
    ];
    expect(extractJson(content)).toEqual({ ok: true });
    expect(extractJson([{ type: "text", text: "not json" }])).toBeNull();
  });
});

describe("fake research", () => {
  const gen = createGenerator(async () => {}, "fake");
  const state = completeLearn(newVenture(), 0);

  it("industry: every fact is unverified and the proposal is schema valid", async () => {
    const { data, sources } = await gen(industryResearchRequest(state));
    const proposal = toIndustryProposal(data, sources, NOW);
    expect(() => IndustryProposalSchema.parse(proposal)).not.toThrow();
    expect(proposal.industry.status).toBe("unverified");
    expect(proposal.topDown.tamUsd.status).toBe("unverified");
  });

  it("competitors: unique ids, a substitute card, positions mapped to ids, nothing sourced", async () => {
    const { data, sources } = await gen(competitorResearchRequest(state));
    const out = toCompetitorState(data, sources, NOW);
    out.cards.forEach((c) => CompetitorCardSchema.parse(c));
    expect(new Set(out.cards.map((c) => c.id)).size).toBe(out.cards.length);
    expect(out.cards.filter((c) => c.kind === "direct")).toHaveLength(5);
    expect(out.cards.at(-1)!.kind).toBe("substitute");
    expect(Object.keys(out.suggestedPositions)).toHaveLength(8);
    expect(out.cards.every((c) => Object.values(c.facts).every((f) => f!.status === "unverified"))).toBe(true);
  });

  it("research requests turn on web search", () => {
    expect(industryResearchRequest(state).research).toBeDefined();
    expect(competitorResearchRequest(state).research!.searchMaxUses).toBeGreaterThan(0);
  });
});

describe("research schemas convert to API JSON schema", () => {
  it("industry and competitor schemas", () => {
    expect(betaZodOutputFormat(IndustryResearchSchema).type).toBe("json_schema");
    expect(JSON.stringify(betaZodOutputFormat(CompetitorResearchSchema).schema)).toContain("reviewHate");
  });
});

/** Rule 6: no em dashes, en dashes or hyphens in user facing copy. */
function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => collectStrings(v, out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) if (!["id", "kind"].includes(k)) collectStrings(v, out);
  }
  return out;
}

describe("content copy rules", () => {
  it("has no dashes in phase content, archetype labels or phase titles", () => {
    const strings = [
      ...collectStrings(phase0),
      ...collectStrings(phase1),
      ...collectStrings(phase2),
      ...archetypes.archetypes.map((a) => a.label),
      archetypes.note,
      ...PHASES.map((p) => p.title),
    ];
    expect(strings.filter((s) => DASH_PATTERN.test(s))).toEqual([]);
  });
});
