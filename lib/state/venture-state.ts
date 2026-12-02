import { z } from "zod";

/**
 * Venture state: the single typed record every phase reads and writes.
 * Shared by the engine, the AI layer (output validation) and the DB (ventures.state JSON).
 *
 * Money is stored in integer cents to keep the engine's math exact.
 */

export const STATE_SCHEMA_VERSION = 1;

export const PHASE_IDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export const PhaseIdSchema = z.number().int().min(0).max(12);
export type PhaseId = z.infer<typeof PhaseIdSchema>;

export const ModeSchema = z.enum(["guided", "sprint", "hardcore"]);
export type Mode = z.infer<typeof ModeSchema>;

export const PhaseStepSchema = z.enum(["learn", "decide", "build", "react"]);
export type PhaseStep = z.infer<typeof PhaseStepSchema>;

export const PhaseStatusSchema = z.enum(["locked", "active", "done", "stale"]);
export type PhaseStatus = z.infer<typeof PhaseStatusSchema>;

export const VentureStatusSchema = z.enum(["active", "ended", "completed"]);

/* ---------- Building blocks that enforce the honesty rules ---------- */

/**
 * A fact about the real world (competitor, market). Either it carries a source URL,
 * or it is explicitly labeled unverified. There is no third option.
 */
export const sourcedFact = <T extends z.ZodType>(value: T) =>
  z.discriminatedUnion("status", [
    z.object({
      status: z.literal("sourced"),
      value,
      sourceUrl: z.url(),
      sourceTitle: z.string().optional(),
      retrievedAt: z.iso.datetime(),
    }),
    z.object({
      status: z.literal("unverified"),
      value,
      note: z.string().optional(),
    }),
  ]);

export const SourcedTextSchema = sourcedFact(z.string());
export type SourcedText = z.infer<typeof SourcedTextSchema>;

/** Anything produced by the simulation (traction, investor reactions, events). Always labeled. */
export const simulated = <T extends z.ZodType>(value: T) =>
  z.object({ simulated: z.literal(true), value });

/* ---------- Sections (most are shells in Milestone 0) ---------- */

export const SourcedNumberSchema = sourcedFact(z.number().nonnegative());
export type SourcedNumber = z.infer<typeof SourcedNumberSchema>;

export const ArchetypeSchema = z.enum([
  "dtc_consumer_product",
  "saas",
  "mobile_app",
  "local_service",
  "food_beverage",
  "other",
]);
export type Archetype = z.infer<typeof ArchetypeSchema>;

export const SalesModelSchema = z.enum(["one_time", "subscription", "usage", "marketplace_fee", "unsure"]);

export const ClarifyingQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  why: z.string(),
  answer: z.string().nullable(),
});
export type ClarifyingQuestion = z.infer<typeof ClarifyingQuestionSchema>;

export const IdeaSchema = z.object({
  productName: z.string().default("unnamed"),
  oneLiner: z.string().default(""),
  description: z.string().default(""),
  targetBuyer: z.string().default(""),
  roughPriceCents: z.number().int().nonnegative().nullable().default(null),
  salesModel: SalesModelSchema.default("unsure"),
  location: z.string().default(""),
  budgetCents: z.number().int().nonnegative().nullable().default(null),
  founderBackground: z.string().default(""),
  photoUrls: z.array(z.url()).default([]),
  /** Set by the clarify job (at most 5). null means not generated yet. */
  clarifyingQuestions: z.array(ClarifyingQuestionSchema).max(5).nullable().default(null),
});
export type Idea = z.infer<typeof IdeaSchema>;

export const SegmentSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  reachableCustomers: SourcedNumberSchema,
});
export type Segment = z.infer<typeof SegmentSchema>;

/** What industry research proposed. The founder confirms or overrides it in Decide. */
export const IndustryProposalSchema = z.object({
  sector: SourcedTextSchema,
  industry: SourcedTextSchema,
  subindustry: SourcedTextSchema,
  naicsCode: SourcedTextSchema,
  archetype: ArchetypeSchema,
  archetypeRationale: z.string(),
  topDown: z.object({
    tamUsd: SourcedNumberSchema,
    samUsd: SourcedNumberSchema,
    somUsd: SourcedNumberSchema,
    method: z.string(),
  }),
  segments: z.array(SegmentSchema).min(1).max(5),
  assumptions: z.array(z.string()),
  researchedAt: z.iso.datetime(),
});
export type IndustryProposal = z.infer<typeof IndustryProposalSchema>;

export const IndustrySchema = z.object({
  proposal: IndustryProposalSchema.nullable().default(null),
  /** Confirmed values (from the proposal or overridden by the founder). */
  sector: SourcedTextSchema.nullable().default(null),
  industry: SourcedTextSchema.nullable().default(null),
  subindustry: SourcedTextSchema.nullable().default(null),
  naicsCode: SourcedTextSchema.nullable().default(null),
  archetype: ArchetypeSchema.nullable().default(null),
  marketSize: z
    .object({
      tam: SourcedNumberSchema,
      sam: SourcedNumberSchema,
      som: SourcedNumberSchema,
    })
    .nullable()
    .default(null),
  beachhead: z
    .object({ segmentId: z.string().nullable(), name: z.string(), description: z.string() })
    .nullable()
    .default(null),
  /** Bottom up sizing: price times reachable customers. Founder editable assumptions. */
  bottomUp: z
    .object({ priceCents: z.number().int().nonnegative(), reachableCustomers: z.number().int().nonnegative() })
    .nullable()
    .default(null),
});

export const COMPETITOR_FACT_KEYS = [
  "founded",
  "hq",
  "funding",
  "pricePoints",
  "positioning",
  "channels",
  "adStyle",
  "reviewLove",
  "reviewHate",
  "strengths",
  "weaknesses",
] as const;
export type CompetitorFactKey = (typeof COMPETITOR_FACT_KEYS)[number];

export const CompetitorCardSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.enum(["direct", "indirect", "substitute"]),
  website: SourcedTextSchema.nullable(),
  facts: z.partialRecord(z.enum(COMPETITOR_FACT_KEYS), SourcedTextSchema),
});
export type CompetitorCard = z.infer<typeof CompetitorCardSchema>;

export const MapPointSchema = z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) });

export const CompetitorsSchema = z.object({
  cards: z.array(CompetitorCardSchema).default([]),
  researchedAt: z.iso.datetime().nullable().default(null),
  suggestedAxes: z.array(z.object({ x: z.string(), y: z.string(), why: z.string() })).default([]),
  /** AI estimated starting positions for the suggested axes. Labeled as estimates in the UI. */
  suggestedPositions: z.record(z.string(), MapPointSchema).default({}),
  positioningMap: z
    .object({
      xAxis: z.string(),
      yAxis: z.string(),
      self: MapPointSchema,
      competitors: z.record(z.string(), MapPointSchema),
    })
    .nullable()
    .default(null),
  chosenRivalId: z.string().nullable().default(null),
  gap: z.string().nullable().default(null),
});

const LooseSection = z.record(z.string(), z.unknown()).default({});

export const DraftSchema = z.object({
  phase: PhaseIdSchema,
  text: z.string(),
  version: z.number().int().positive(),
  approved: z.boolean(),
  /** True when an earlier decision changed after this draft was approved. */
  stale: z.boolean().default(false),
});
export type Draft = z.infer<typeof DraftSchema>;

export const DeliverablesSchema = z.object({
  /** Build step output per phase, keyed by phase id as a string. */
  drafts: z.record(z.string(), DraftSchema).default({}),
  planSections: LooseSection,
  deckSlides: z.array(z.unknown()).default([]),
});

export const ResourcesSchema = z.object({
  cashCents: z.number().int(),
  monthlyBurnCents: z.number().int().nonnegative(),
  /** Derived from cash and burn. null means no burn (infinite runway). */
  runwayMonths: z.number().nonnegative().nullable(),
  simWeek: z.number().int().nonnegative(),
  reputation: z.number().min(0).max(100),
  morale: z.number().min(0).max(100),
  /** Founder ownership in basis points (10000 = 100%). Changed only in fundraising. */
  founderEquityBps: z.number().int().min(0).max(10000),
});
export type Resources = z.infer<typeof ResourcesSchema>;

export const PhaseProgressSchema = z.object({
  status: PhaseStatusSchema,
  step: PhaseStepSchema,
  score: z.number().min(0).max(100).nullable(),
  completedAt: z.iso.datetime().nullable(),
});
export type PhaseProgress = z.infer<typeof PhaseProgressSchema>;

export const PhaseScoreSchema = z.object({
  phase: PhaseIdSchema,
  score: z.number().min(0).max(100),
  feedback: z.array(z.string()),
});

export const ScoresSchema = z.object({
  phases: z.array(PhaseScoreSchema).default([]),
  dimensions: z.record(z.string(), z.number()).default({}),
});

export const EffectSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("cash"), deltaCents: z.number().int() }),
  z.object({ kind: z.literal("burn"), deltaCents: z.number().int() }),
  z.object({ kind: z.literal("reputation"), delta: z.number() }),
  z.object({ kind: z.literal("morale"), delta: z.number() }),
  z.object({ kind: z.literal("simWeeks"), delta: z.number().int().nonnegative() }),
]);
export type Effect = z.infer<typeof EffectSchema>;

export const DecisionRecordSchema = z.object({
  phase: PhaseIdSchema,
  choiceId: z.string(),
  rationale: z.string().nullable(),
  effects: z.array(EffectSchema),
});


export const VentureStateSchema = z.object({
  meta: z.object({
    schemaVersion: z.literal(STATE_SCHEMA_VERSION),
    ventureId: z.string(),
    name: z.string(),
    mode: ModeSchema,
    status: VentureStatusSchema,
    /** Seeded RNG state. The engine advances it; nothing else touches it. */
    rngState: z.number().int().nonnegative(),
    endedReason: z.string().nullable(),
    /** Resources at creation. Decisions are replayed on top of these. */
    initialResources: ResourcesSchema,
  }),
  progress: z.object({
    currentPhase: PhaseIdSchema,
    phases: z.array(PhaseProgressSchema).length(13),
  }),
  decisions: z.array(DecisionRecordSchema).default([]),

  idea: IdeaSchema,
  industry: IndustrySchema,
  competitors: CompetitorsSchema,
  customers: LooseSection,
  product: LooseSection,
  financials: LooseSection,
  brand: LooseSection,
  ads: LooseSection,
  gtm: LooseSection,
  fundraising: LooseSection,
  deliverables: DeliverablesSchema,
  resources: ResourcesSchema,
  scores: ScoresSchema,
});

export type VentureState = z.infer<typeof VentureStateSchema>;
export type VentureStateInput = z.input<typeof VentureStateSchema>;

export function parseVentureState(raw: unknown): VentureState {
  return VentureStateSchema.parse(raw);
}
