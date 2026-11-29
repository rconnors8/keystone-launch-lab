import { NextResponse } from "next/server";
import { z } from "zod";
import { withUser } from "@/lib/api/http";
import { dispatchJob } from "@/lib/jobs/dispatch";
import { JobKindSchema, type JobKind } from "@/lib/jobs/kinds";
import { PhaseIdSchema } from "@/lib/state/venture-state";
import { requestJob } from "@/lib/ventures/service";

const Body = z.object({ kind: JobKindSchema.optional() }).default({});

/** Runs the phase's AI prep (research, questions, drafts) as a background job. */
export const POST = withUser<RouteContext<"/api/ventures/[id]/phases/[phase]/start">>(async (req, user, ctx) => {
  const { id, phase: rawPhase } = await ctx.params;
  const phase = PhaseIdSchema.parse(Number(rawPhase));
  const text = await req.text();
  const { kind } = Body.parse(text ? JSON.parse(text) : {});
  const job = await requestJob(user.id, id, phase, (kind as JobKind | undefined) ?? null, dispatchJob);
  return NextResponse.json({ jobId: job.id, kind: job.kind, status: job.status }, { status: 202 });
});
