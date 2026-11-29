import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { stripDashes } from "@/lib/copy/dashes";
import type { PhaseId, VentureState } from "@/lib/state/venture-state";
import { costUsd } from "./cost";
import { resolveProvider } from "./generate";
import { logUsageToDb } from "./index";
import { fakeMentorReply, mentorContext, mentorSystem } from "./mentor";
import { MODELS, ROUTES } from "./models";

export type ChatTurn = { role: "user" | "assistant"; content: string };

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

/**
 * Streams the mentor's reply as text chunks. Calls onComplete with the full (dash free) text
 * after the stream ends; usage and cost are logged either way.
 */
export async function* streamMentorReply(args: {
  state: VentureState;
  phase: PhaseId;
  history: ChatTurn[];
  onComplete: (fullText: string) => Promise<void>;
}): AsyncGenerator<string> {
  const { state, phase, history, onComplete } = args;
  const operation = "mentor.chat";

  if (resolveProvider() === "fake") {
    const last = history.at(-1)?.content ?? "";
    const text = fakeMentorReply(last, state.meta.mode);
    for (const word of text.split(/(\s+)/)) yield word;
    await logUsageToDb({
      ventureId: state.meta.ventureId,
      provider: "fake",
      model: "fake",
      operation,
      usage: { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 },
      costUsd: 0,
    });
    await onComplete(text);
    return;
  }

  const route = ROUTES[operation];
  const model = MODELS[route.tier];
  // Venture context goes first in a cached block; the chat history follows.
  const [first, ...rest] = history;
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: "user",
      content: [
        { type: "text", text: mentorContext(state, phase), cache_control: { type: "ephemeral" } },
        { type: "text", text: first?.content ?? "" },
      ],
    },
    ...rest.map((t) => ({ role: t.role, content: t.content })),
  ];

  const stream = anthropic().beta.messages.stream({
    model: model.id,
    max_tokens: route.maxTokens,
    ...(model.supportsServerFallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
    system: [{ type: "text", text: mentorSystem(state.meta.mode), cache_control: { type: "ephemeral" } }],
    output_config: { effort: route.effort },
    messages,
  });

  let full = "";
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      full += event.delta.text;
      yield event.delta.text;
    }
  }
  const final = await stream.finalMessage();
  const usage = {
    inputTokens: final.usage.input_tokens,
    outputTokens: final.usage.output_tokens,
    cacheReadTokens: final.usage.cache_read_input_tokens ?? 0,
    cacheWriteTokens: final.usage.cache_creation_input_tokens ?? 0,
  };
  const servedBy = final.model ?? model.id;
  await logUsageToDb({ ventureId: state.meta.ventureId, provider: "anthropic", model: servedBy, operation, usage, costUsd: costUsd(servedBy, usage) });
  if (final.stop_reason === "refusal") full = "I cannot help with that one. Try asking another way.";
  await onComplete(stripDashes(full));
}
