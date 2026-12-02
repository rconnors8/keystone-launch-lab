import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { fakeMentorReply, mentorContext, mentorSystem } from "@/lib/ai/mentor";
import { simulationGuide } from "@/lib/ai/sim-rules";
import { initialResources } from "@/lib/engine";
import { newVenture } from "../helpers";

describe("mentor knows the simulation rules", () => {
  it("guide states the real starting values from the engine", () => {
    const start = initialResources(null);
    const guide = simulationGuide();
    expect(guide).toContain(`starts at ${start.reputation}`);
    expect(guide).toContain(`starts at ${start.morale}`);
    expect(guide).toMatch(/reputation does not change yet/);
  });

  it("guide is byte stable for prompt caching", () => {
    expect(simulationGuide()).toBe(simulationGuide());
  });

  it("system prompt includes the guide and forbids calling rules a guess", () => {
    const sys = mentorSystem("guided");
    expect(sys).toContain("HOW THE SIMULATION WORKS");
    expect(sys).toContain("Never call the rules a guess");
  });

  it("context carries reputation, morale and the live scorecard", () => {
    const ctx = mentorContext(newVenture(), 0);
    expect(ctx).toContain("reputation");
    expect(ctx).toContain("morale");
    expect(ctx).toContain("phase 0 Idea intake");
  });

  it("free mentor answers rules questions with live numbers", () => {
    const state = newVenture();
    expect(fakeMentorReply("How is reputation scored?", state)).toContain("50");
    expect(fakeMentorReply("what is morale", state)).toContain("70");
    expect(fakeMentorReply("how is my score calculated", state)).toMatch(/phase 0 Idea intake: \d+ of 100/);
  });

  it("free mentor copy has no dashes", () => {
    const state = newVenture();
    for (const q of ["reputation", "morale", "runway", "score", "anything else"]) {
      expect(fakeMentorReply(q, state)).not.toMatch(/[–—]| - /);
    }
  });
});
