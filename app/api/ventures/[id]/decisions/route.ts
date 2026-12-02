import { NextResponse } from "next/server";
import { z } from "zod";
import { withUser } from "@/lib/api/http";
import { PhaseIdSchema } from "@/lib/state/venture-state";
import { performAction } from "@/lib/ventures/service";
import { ventureView } from "@/lib/ventures/view";

const DecisionRequest = z.object({
  expectedVersion: z.number().int().positive(),
  phase: PhaseIdSchema,
  choiceId: z.string().min(1),
  rationale: z.string().max(2000).nullable().optional(),
});

/** Apply a decision; the engine updates the state. */
export const POST = withUser<RouteContext<"/api/ventures/[id]/decisions">>(async (req, user, ctx) => {
  const { id } = await ctx.params;
  const { expectedVersion, ...decision } = DecisionRequest.parse(await req.json());
  const row = await performAction(user.id, id, expectedVersion, { type: "decide", ...decision });
  return NextResponse.json(ventureView(row));
});
