import { NextResponse } from "next/server";
import { withUser } from "@/lib/api/http";
import { listSnapshots } from "@/lib/db/queries";
import { loadVenture } from "@/lib/ventures/service";
import { ventureView } from "@/lib/ventures/view";

export const GET = withUser<RouteContext<"/api/ventures/[id]">>(async (_req, user, ctx) => {
  const { id } = await ctx.params;
  const { row } = await loadVenture(user.id, id);
  return NextResponse.json({ ...ventureView(row), snapshots: await listSnapshots(user.id, id) });
});
