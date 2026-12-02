import { z } from "zod";
import { ModeSchema, PhaseIdSchema } from "@/lib/state/venture-state";

/** Inputs accepted by the API. Validated at the edge before anything touches the engine. */

export const CreateVentureInputSchema = z.object({
  name: z.string().trim().min(1, "Give your venture a name").max(80),
  mode: ModeSchema.default("guided"),
  budgetDollars: z.number().int().min(0).max(10_000_000).nullable().optional(),
});

export const VentureActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("enter"), phase: PhaseIdSchema }),
  z.object({ type: z.literal("complete_learn"), phase: PhaseIdSchema }),
  z.object({
    type: z.literal("decide"),
    phase: PhaseIdSchema,
    choiceId: z.string().min(1),
    rationale: z.string().max(2000).nullable().optional(),
  }),
  z.object({ type: z.literal("save_draft"), phase: PhaseIdSchema, text: z.string().trim().min(1).max(5000) }),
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
