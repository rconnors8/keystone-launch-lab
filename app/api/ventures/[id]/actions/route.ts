import { NextResponse } from "next/server";
import { withUser } from "@/lib/api/http";
import { ActionRequestSchema } from "@/lib/ventures/actions";
import { performAction } from "@/lib/ventures/service";
import { ventureView } from "@/lib/ventures/view";

/** Step transitions: enter, complete_learn, save_draft, approve_draft, complete_phase, rewind. */
export const POST = withUser<RouteContext<"/api/ventures/[id]/actions">>(async (req, user, ctx) => {
  const { id } = await ctx.params;
  const { expectedVersion, action } = ActionRequestSchema.parse(await req.json());
  const row = await performAction(user.id, id, expectedVersion, action);
  return NextResponse.json(ventureView(row));
});
