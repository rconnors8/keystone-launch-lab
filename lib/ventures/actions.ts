import { z } from "zod";
import { ArchetypeSchema, MapPointSchema, ModeSchema, PhaseIdSchema, SalesModelSchema } from "@/lib/state/venture-state";

/** Inputs accepted by the API. Validated at the edge before anything touches the engine. */

export const CreateVentureInputSchema = z.object({
  name: z.string().trim().min(1, "Give your venture a name").max(80),
  mode: ModeSchema.default("guided"),
});

const dollars = z.number().min(0).max(100_000_000).nullable();

export const IntakeInputSchema = z.object({
  productName: z.string().trim().min(1, "Name your product, or write unnamed").max(80),
  oneLiner: z.string().trim().min(10, "Describe the product in one sentence").max(200),
  description: z.string().trim().max(4000),
  targetBuyer: z.string().trim().min(3, "Say who you think buys it").max(300),
  roughPriceDollars: dollars,
  salesModel: SalesModelSchema,
  location: z.string().trim().max(120),
  budgetDollars: dollars,
  founderBackground: z.string().trim().max(1000),
});
export type IntakeFormInput = z.infer<typeof IntakeInputSchema>;

export const VentureActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("enter"), phase: PhaseIdSchema }),
  z.object({ type: z.literal("complete_learn"), phase: PhaseIdSchema }),
  z.object({
    type: z.literal("decide"),
    phase: PhaseIdSchema,
    choiceId: z.string().min(1),
    rationale: z.string().max(2000).nullable().optional(),
  }),
  z.object({ type: z.literal("submit_intake"), intake: IntakeInputSchema }),
  z.object({ type: z.literal("answer_questions"), answers: z.record(z.string(), z.string().max(1000)) }),
  z.object({
    type: z.literal("confirm_industry"),
    archetype: ArchetypeSchema,
    overrides: z
      .object({
        sector: z.string().trim().max(120).optional(),
        industry: z.string().trim().max(120).optional(),
        subindustry: z.string().trim().max(120).optional(),
      })
      .optional(),
    beachhead: z.object({
      segmentId: z.string().nullable(),
      name: z.string().trim().min(2).max(120),
      description: z.string().trim().min(2).max(1000),
    }),
    rationale: z.string().max(2000).nullable().optional(),
  }),
  z.object({
    type: z.literal("set_bottom_up"),
    priceDollars: z.number().min(0).max(10_000_000),
    reachableCustomers: z.number().int().min(0).max(10_000_000_000),
  }),
  z.object({
    type: z.literal("choose_rival"),
    positioningMap: z.object({
      xAxis: z.string().trim().min(1).max(60),
      yAxis: z.string().trim().min(1).max(60),
      self: MapPointSchema,
      competitors: z.record(z.string(), MapPointSchema),
    }),
    rivalId: z.string().min(1),
    gap: z.string().trim().min(1).max(2000),
    rationale: z.string().max(2000).nullable().optional(),
  }),
  z.object({ type: z.literal("save_draft"), phase: PhaseIdSchema, text: z.string().trim().min(1).max(20000) }),
  z.object({ type: z.literal("approve_draft"), phase: PhaseIdSchema }),
  z.object({ type: z.literal("complete_phase"), phase: PhaseIdSchema }),
  z.object({ type: z.literal("rewind"), snapshotId: z.uuid() }),
]);
export type VentureAction = z.infer<typeof VentureActionSchema>;

export const ActionRequestSchema = z.object({
  /** The state_version the client last saw. Stale writes are rejected. */
  expectedVersion: z.number().int().positive(),
  action: VentureActionSchema,
});
