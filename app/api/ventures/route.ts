import { NextResponse } from "next/server";
import { withUser } from "@/lib/api/http";
import { listVentures } from "@/lib/db/queries";
import { CreateVentureInputSchema } from "@/lib/ventures/actions";
import { createVentureForUser } from "@/lib/ventures/service";
import { ventureView } from "@/lib/ventures/view";

export const GET = withUser(async (_req, user) => NextResponse.json({ ventures: await listVentures(user.id) }));

export const POST = withUser(async (req, user) => {
  const input = CreateVentureInputSchema.parse(await req.json());
  const row = await createVentureForUser(user.id, input);
  return NextResponse.json(ventureView(row), { status: 201 });
});
