import { describe, expect, it, vi } from "vitest";
import { costUsd } from "@/lib/ai/cost";
import { createGenerator, resolveProvider, type UsageSink } from "@/lib/ai/generate";
import { MODELS, ROUTES } from "@/lib/ai/models";
import { commitmentNoteRequest, CommitmentNoteSchema } from "@/lib/ai/phases/phase0-placeholder";
import { stableStringify } from "@/lib/ai/stable-json";
import { DASH_PATTERN, stripDashes } from "@/lib/copy/dashes";
import { applyDecision, completeLearn } from "@/lib/engine";
import { placeholderPhase } from "@/lib/phases/placeholder";
import { newVenture } from "../helpers";

describe("model config", () => {
  it("routes every operation to a configured model", () => {
    for (const route of Object.values(ROUTES)) expect(MODELS[route.tier].id).toMatch(/^claude-/);
  });
});

describe("costUsd", () => {
  it("prices input, output and cache tokens", () => {
    // Opus 5.5: $4 in, $20 out, $0.20 cache read, $5 cache write per MTok
    expect(
      costUsd("claude-opus-5-5", {
        inputTokens: 1_000_000,
        outputTokens: 100_000,
        cacheReadTokens: 1_000_000,
        cacheWriteTokens: 0,
      }),
    ).toBeCloseTo(4 + 2 + 0.2, 6);
  });
  it("refuses to price an unknown model instead of logging $0", () => {
    expect(() =>
      costUsd("mystery", { inputTokens: 1, outputTokens: 1, cacheReadTokens: 0, cacheWriteTokens: 0 }),
    ).toThrow(/No price/);
  });
});

describe("resolveProvider", () => {
  it("uses the fake provider without a key, anthropic with one, and honors overrides", () => {
    expect(resolveProvider({} as NodeJS.ProcessEnv)).toBe("fake");
    expect(resolveProvider({ ANTHROPIC_API_KEY: "k" } as unknown as NodeJS.ProcessEnv)).toBe("anthropic");
    expect(resolveProvider({ ANTHROPIC_API_KEY: "k", AI_PROVIDER: "fake" } as unknown as NodeJS.ProcessEnv)).toBe("fake");
  });
});

describe("fake generator", () => {
  const state = applyDecision(completeLearn(newVenture(), 0), { phase: 0, choiceId: "full_time" }, placeholderPhase.choiceRules);

  it("returns schema valid output and logs usage", async () => {
    const log = vi.fn<UsageSink>(async () => {});
    const gen = createGenerator(log, "fake");
    const result = await gen(commitmentNoteRequest(state));
    expect(CommitmentNoteSchema.safeParse(result.data).success).toBe(true);
    expect(result.data.note).toContain("Go full time on savings".toLowerCase());
    expect(log).toHaveBeenCalledWith(
      expect.objectContaining({ ventureId: "v1", provider: "fake", operation: "phase0.build.draft", costUsd: 0 }),
    );
  });

  it("rejects output that fails the schema", async () => {
    const gen = createGenerator(async () => {}, "fake");
    const req = { ...commitmentNoteRequest(state), fake: () => ({ note: "too short" }) };
    await expect(gen(req)).rejects.toThrow(/schema/);
  });

  it("fake note has no dashes", async () => {
    const gen = createGenerator(async () => {}, "fake");
    const { data } = await gen(commitmentNoteRequest(state));
    expect(DASH_PATTERN.test(data.note)).toBe(false);
  });
});

describe("prompt prefix stability", () => {
  it("serializes objects with sorted keys", () => {
    expect(stableStringify({ b: 1, a: { d: 1, c: 2 } })).toBe('{"a":{"c":2,"d":1},"b":1}');
  });
});

describe("stripDashes", () => {
  it("removes em dashes and hyphens from AI copy", () => {
    expect(stripDashes("A first-time founder — with a pre-seed plan.")).toBe("A first time founder, with a pre seed plan.");
    expect(DASH_PATTERN.test(stripDashes("x – y - z"))).toBe(false);
  });
});

describe("anthropic request shape", () => {
  it("builds a strict JSON schema from the Zod output schema", async () => {
    const { betaZodOutputFormat } = await import("@anthropic-ai/sdk/helpers/beta/zod");
    const format = betaZodOutputFormat(CommitmentNoteSchema);
    expect(format.type).toBe("json_schema");
    expect(JSON.stringify(format.schema)).toContain('"note"');
  });
});
