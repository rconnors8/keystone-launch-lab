import "server-only";
import { generateResearch, generateStructured } from "@/lib/ai";
import { briefRequest, clarifyRequest } from "@/lib/ai/phases/phase0";
import { industryResearchRequest, sizingSummaryRequest, toIndustryProposal } from "@/lib/ai/phases/phase1";
import { battlecardRequest, competitorResearchRequest, toCompetitorState } from "@/lib/ai/phases/phase2";
import { stripDashes } from "@/lib/copy/dashes";
import { replaceResearchRows } from "@/lib/db/queries";
import * as engine from "@/lib/engine";
import type { CompetitorCard, PhaseId, PhaseStep, SourcedNumber, SourcedText, VentureState } from "@/lib/state/venture-state";
import { JOB_KINDS, type JobKind } from "./kinds";

/*
 * Each job: call AI against a snapshot of the state, then return a pure `apply` that writes the
 * result into the freshest state at save time. `afterSave` writes normalized copies (sources,
 * competitors tables) once the state is saved.
 */

export type JobOutcome = {
  apply: (s: VentureState) => VentureState;
  provider: string;
  model: string;
  costUsd: number;
  afterSave?: () => Promise<void>;
};

type Handler = { phase: PhaseId; step: PhaseStep; run: (s: VentureState) => Promise<JobOutcome> };

const meta = (r: { provider: string; model: string; costUsd: number }) => ({
  provider: r.provider,
  model: r.model,
  costUsd: r.costUsd,
});

type AnyFact = SourcedText | SourcedNumber | null | undefined;

/** The sources a set of facts actually cites (only verified ones). */
function citedSources(facts: AnyFact[]) {
  const seen = new Map<string, { url: string; title: string | null; retrievedAt: Date }>();
  for (const f of facts) {
    if (f && f.status === "sourced" && !seen.has(f.sourceUrl)) {
      seen.set(f.sourceUrl, { url: f.sourceUrl, title: f.sourceTitle ?? null, retrievedAt: new Date(f.retrievedAt) });
    }
  }
  return [...seen.values()];
}

const cardFacts = (c: CompetitorCard): AnyFact[] => [c.website, ...Object.values(c.facts)];

function confidence(c: CompetitorCard): "high" | "medium" | "low" | "unverified" {
  const share = engine.sourcedShare([c]);
  if (share >= 0.8) return "high";
  if (share >= 0.5) return "medium";
  if (share > 0) return "low";
  return "unverified";
}

export const HANDLERS: Record<JobKind, Handler> = {
  [JOB_KINDS.clarify]: {
    phase: 0,
    step: "build",
    async run(state) {
      const r = await generateStructured(clarifyRequest(state));
      const questions = r.data.questions.slice(0, 5).map((q, i) => ({
        id: q.id || `q${i + 1}`,
        question: stripDashes(q.question),
        why: stripDashes(q.why),
        answer: null,
      }));
      return { ...meta(r), apply: (s) => engine.recordClarifyingQuestions(s, questions) };
    },
  },

  [JOB_KINDS.brief]: {
    phase: 0,
    step: "build",
    async run(state) {
      const r = await generateStructured(briefRequest(state));
      return { ...meta(r), apply: (s) => engine.recordDraft(s, 0, stripDashes(r.data.brief)) };
    },
  },

  [JOB_KINDS.industryResearch]: {
    phase: 1,
    step: "decide",
    async run(state) {
      const r = await generateResearch(industryResearchRequest(state));
      const proposal = toIndustryProposal(r.data, r.sources, new Date().toISOString());
      const facts: AnyFact[] = [
        proposal.sector,
        proposal.industry,
        proposal.subindustry,
        proposal.naicsCode,
        proposal.topDown.tamUsd,
        proposal.topDown.samUsd,
        proposal.topDown.somUsd,
        ...proposal.segments.map((x) => x.reachableCustomers),
      ];
      return {
        ...meta(r),
        apply: (s) => engine.recordIndustryProposal(s, proposal),
        afterSave: () => replaceResearchRows(state.meta.ventureId, "industry", { sources: citedSources(facts) }),
      };
    },
  },

  [JOB_KINDS.sizingSummary]: {
    phase: 1,
    step: "build",
    async run(state) {
      const r = await generateStructured(sizingSummaryRequest(state));
      return { ...meta(r), apply: (s) => engine.recordDraft(s, 1, stripDashes(r.data.summary)) };
    },
  },

  [JOB_KINDS.competitorResearch]: {
    phase: 2,
    step: "decide",
    async run(state) {
      const r = await generateResearch(competitorResearchRequest(state));
      const research = toCompetitorState(r.data, r.sources, new Date().toISOString());
      return {
        ...meta(r),
        apply: (s) => engine.recordCompetitorResearch(s, research),
        afterSave: () =>
          replaceResearchRows(state.meta.ventureId, "competitors", {
            sources: citedSources(research.cards.flatMap(cardFacts)),
            competitors: research.cards.map((c) => ({
              name: c.name,
              website: c.website?.status === "sourced" ? c.website.value : null,
              data: c,
              confidence: confidence(c),
            })),
          }),
      };
    },
  },

  [JOB_KINDS.battlecard]: {
    phase: 2,
    step: "build",
    async run(state) {
      const r = await generateStructured(battlecardRequest(state));
      return { ...meta(r), apply: (s) => engine.recordDraft(s, 2, stripDashes(r.data.battlecard)) };
    },
  },
};
