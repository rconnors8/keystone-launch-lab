import { NextResponse } from "next/server";
import { withUser } from "@/lib/api/http";
import { buildDraftDispatcher } from "@/lib/jobs/dispatch";
import { PhaseIdSchema } from "@/lib/state/venture-state";
import { requestBuildDraft } from "@/lib/ventures/service";

/** Runs the phase's AI prep as a background job. Milestone 0: the Build step draft. */
export const POST = withUser<RouteContext<"/api/ventures/[id]/phases/[phase]/start">>(async (_req, user, ctx) => {
  const { id, phase: rawPhase } = await ctx.params;
  const phase = PhaseIdSchema.parse(Number(rawPhase));
  const job = await requestBuildDraft(user.id, id, phase, buildDraftDispatcher(id, phase));
  return NextResponse.json({ jobId: job.id, status: job.status }, { status: 202 });
});
