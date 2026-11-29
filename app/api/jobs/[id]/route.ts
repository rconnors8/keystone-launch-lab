import { NextResponse } from "next/server";
import { withUser } from "@/lib/api/http";
import { getJob } from "@/lib/ventures/service";

export const GET = withUser<RouteContext<"/api/jobs/[id]">>(async (_req, user, ctx) => {
  const { id } = await ctx.params;
  const job = await getJob(user.id, id);
  return NextResponse.json({ id: job.id, status: job.status, error: job.error, kind: job.kind });
});
