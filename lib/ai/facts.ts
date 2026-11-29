import { z } from "zod";
import type { SourcedNumber, SourcedText } from "@/lib/state/venture-state";
import { normalizeUrl, type SeenSource } from "./generate";

/*
 * What the model is asked to return for a real world fact, and how it becomes a stored fact.
 * The model's citation is never trusted on its own: a fact is "sourced" only when its URL was
 * actually returned by web search or web fetch during the same call. Everything else is saved
 * as unverified, with the reason.
 */

export const AiFactSchema = z.object({
  value: z.string(),
  sourceUrl: z.string().nullable(),
  sourceTitle: z.string().nullable(),
});
export type AiFact = z.infer<typeof AiFactSchema>;

export const AiNumberFactSchema = z.object({
  value: z.number(),
  sourceUrl: z.string().nullable(),
  sourceTitle: z.string().nullable(),
  /** How the number was derived, especially when it is an estimate. */
  note: z.string(),
});
export type AiNumberFact = z.infer<typeof AiNumberFactSchema>;

export type SourceIndex = Map<string, SeenSource>;

export function indexSources(sources: readonly SeenSource[]): SourceIndex {
  return new Map(sources.map((s) => [normalizeUrl(s.url), s]));
}

function verify(sourceUrl: string | null, index: SourceIndex): SeenSource | null | "not_seen" {
  if (!sourceUrl) return null;
  return index.get(normalizeUrl(sourceUrl)) ?? "not_seen";
}

const NOTE_NO_SOURCE = "No source was found for this";
const NOTE_NOT_SEEN = "The cited link was not among the pages the research actually opened";

export function toSourcedText(f: AiFact, index: SourceIndex, nowIso: string): SourcedText {
  const v = verify(f.sourceUrl, index);
  if (v && v !== "not_seen") {
    return { status: "sourced", value: f.value, sourceUrl: v.url, sourceTitle: f.sourceTitle ?? v.title ?? undefined, retrievedAt: nowIso };
  }
  return { status: "unverified", value: f.value, note: v === "not_seen" ? NOTE_NOT_SEEN : NOTE_NO_SOURCE };
}

export function toSourcedNumber(f: AiNumberFact, index: SourceIndex, nowIso: string): SourcedNumber {
  const value = Math.max(0, f.value);
  const v = verify(f.sourceUrl, index);
  if (v && v !== "not_seen") {
    return { status: "sourced", value, sourceUrl: v.url, sourceTitle: f.sourceTitle ?? v.title ?? undefined, retrievedAt: nowIso };
  }
  const base = v === "not_seen" ? NOTE_NOT_SEEN : "Estimate";
  return { status: "unverified", value, note: f.note ? `${base}: ${f.note}` : base };
}

/** Shared instructions for every research prompt. User facing text: no dashes. */
export const RESEARCH_RULES = [
  "Use web search and web fetch to find real, current information. Prefer primary sources: company websites, filings, government statistics, reputable industry reports and press.",
  "For every fact, set sourceUrl to the exact URL of a page you actually opened or saw in search results that states it. If you could not find a source, set sourceUrl to null. Never guess a URL.",
  "Never invent companies, numbers or quotes. If something is unknown, say so in the value (for example \"Not disclosed\") and leave sourceUrl null.",
  "Write all text in plain language. Never use em dashes, en dashes or hyphens; write compound words as separate words.",
].join("\n");
