import { NextResponse } from "next/server";
import { z } from "zod";
import { streamMentorReply } from "@/lib/ai/mentor-stream";
import { withUser } from "@/lib/api/http";
import { insertMessage, listMessages } from "@/lib/db/queries";
import { PhaseIdSchema } from "@/lib/state/venture-state";
import { loadVenture } from "@/lib/ventures/service";

const PERSONA = "mentor";
const ChatRequest = z.object({ message: z.string().trim().min(1).max(2000), phase: PhaseIdSchema });

export const GET = withUser<RouteContext<"/api/ventures/[id]/chat">>(async (_req, user, ctx) => {
  const { id } = await ctx.params;
  await loadVenture(user.id, id); // ownership check
  const rows = await listMessages(id, PERSONA);
  return NextResponse.json({ messages: rows.map((m) => ({ id: m.id, role: m.role, content: m.content, phase: m.phase })) });
});

/** Streams the mentor's reply as plain text. Both turns are saved to the messages table. */
export const POST = withUser<RouteContext<"/api/ventures/[id]/chat">>(async (req, user, ctx) => {
  const { id } = await ctx.params;
  const { message, phase } = ChatRequest.parse(await req.json());
  const { state } = await loadVenture(user.id, id);

  const history = (await listMessages(id, PERSONA, 20)).map((m) => ({ role: m.role, content: m.content }));
  await insertMessage({ ventureId: id, persona: PERSONA, role: "user", content: message, phase });
  history.push({ role: "user", content: message });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of streamMentorReply({
          state,
          phase,
          history,
          onComplete: (text) => insertMessage({ ventureId: id, persona: PERSONA, role: "assistant", content: text, phase }),
        })) {
          controller.enqueue(encoder.encode(chunk));
        }
      } catch (e) {
        console.error("mentor stream failed", e);
        controller.enqueue(encoder.encode("\n\nThe mentor lost the thread. Try again."));
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
});

