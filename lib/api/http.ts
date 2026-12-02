import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AiError } from "@/lib/ai";
import { ConflictError } from "@/lib/db/queries";
import { EngineError } from "@/lib/engine";
import { getUser, type AuthUser } from "@/lib/supabase/server";
import { NotFoundError, NotImplementedPhaseError } from "@/lib/ventures/service";

export type ApiError = { error: { code: string; message: string } };

const fail = (status: number, code: string, message: string) =>
  NextResponse.json<ApiError>({ error: { code, message } }, { status });

/** Maps domain errors to typed JSON responses. Unknown errors become a 500 without details. */
export function toErrorResponse(e: unknown) {
  if (e instanceof ZodError) return fail(400, "INVALID_INPUT", e.issues.map((i) => i.message).join("; "));
  if (e instanceof SyntaxError) return fail(400, "INVALID_JSON", "Request body is not valid JSON");
  if (e instanceof NotFoundError) return fail(404, "NOT_FOUND", e.message);
  if (e instanceof ConflictError) return fail(409, "CONFLICT", e.message);
  if (e instanceof EngineError) return fail(409, e.code, e.message);
  if (e instanceof NotImplementedPhaseError) return fail(422, "PHASE_NOT_BUILT", e.message);
  if (e instanceof AiError) return fail(502, `AI_${e.code}`, e.message);
  console.error(e);
  return fail(500, "INTERNAL", "Something went wrong");
}

/** Wraps a route handler: requires a signed in user and maps errors. */
export function withUser<Ctx>(handler: (req: Request, user: AuthUser, ctx: Ctx) => Promise<Response>) {
  return async (req: Request, ctx: Ctx) => {
    try {
      const user = await getUser();
      if (!user) return fail(401, "UNAUTHENTICATED", "Sign in first");
      return await handler(req, user, ctx);
    } catch (e) {
      return toErrorResponse(e);
    }
  };
}
