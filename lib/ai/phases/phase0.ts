import { z } from "zod";
import { formatMoney } from "@/lib/format";
import type { VentureState } from "@/lib/state/venture-state";
import type { StructuredRequest } from "../generate";
import { stableStringify } from "../stable-json";

const STYLE = "Plain, specific language. Never use em dashes, en dashes or hyphens; write compound words as separate words.";

function ideaContext(state: VentureState): string {
  const i = state.idea;
  return `Founder intake:\n${stableStringify({
    productName: i.productName,
    oneLiner: i.oneLiner,
    description: i.description,
    targetBuyer: i.targetBuyer,
    roughPrice: i.roughPriceCents === null ? "not given" : formatMoney(i.roughPriceCents),
    salesModel: i.salesModel,
    location: i.location,
    budget: i.budgetCents === null ? "not given" : formatMoney(i.budgetCents),
    founderBackground: i.founderBackground,
    clarifyingAnswers: (i.clarifyingQuestions ?? []).map((q) => ({ question: q.question, answer: q.answer })),
  })}`;
}

/* ---------- Clarifying questions (small model) ---------- */

export const ClarifySchema = z.object({
  questions: z
    .array(z.object({ id: z.string(), question: z.string(), why: z.string() }))
    .max(5),
});

export function clarifyRequest(state: VentureState): StructuredRequest<z.infer<typeof ClarifySchema>> {
  return {
    operation: "phase0.clarify",
    ventureId: state.meta.ventureId,
    system: [
      "You are the mentor in Keystone Launch Lab, an educational startup simulation.",
      "Ask at most 5 clarifying questions about the founder's idea, and only where the answer changes the simulation:",
      "how it is sold (once or by subscription), who pays versus who uses it, physical or digital, price level, and where it is sold.",
      "Skip anything the intake already answers clearly. Zero questions is fine. Use ids q1, q2 and so on.",
      "`why` says in one short sentence what the answer changes.",
      STYLE,
    ].join("\n"),
    context: ideaContext(state),
    prompt: "List the clarifying questions.",
    schema: ClarifySchema,
    fake: () => {
      const questions: { id: string; question: string; why: string }[] = [];
      if (state.idea.salesModel === "unsure") {
        questions.push({ id: "q1", question: "Is this sold once, or by subscription?", why: "It changes revenue, pricing and lifetime value." });
      }
      questions.push({
        id: `q${questions.length + 1}`,
        question: "Is the person who pays the same person who uses it?",
        why: "It changes who you interview and who your ads speak to.",
      });
      return { questions };
    },
  };
}

/* ---------- Product brief (mid model) ---------- */

export const BriefSchema = z.object({ brief: z.string().min(200) });

export function briefRequest(state: VentureState): StructuredRequest<z.infer<typeof BriefSchema>> {
  const i = state.idea;
  return {
    operation: "phase0.brief",
    ventureId: state.meta.ventureId,
    system: [
      "You are the mentor in Keystone Launch Lab, an educational startup simulation.",
      "Write a one page product brief from the founder's intake and answers, in plain text with these labeled sections:",
      "Product, Customer, Problem, Solution, Pricing, Founder. Two to four sentences each.",
      "Use only what the founder told you. Do not invent facts, competitors, statistics or traction.",
      "Where something is missing, write \"To be tested\" instead of filling it in.",
      STYLE,
    ].join("\n"),
    context: ideaContext(state),
    prompt: "Write the product brief.",
    schema: BriefSchema,
    fake: () => ({
      brief: [
        `Product: ${i.productName}. ${i.oneLiner}`,
        `Customer: ${i.targetBuyer || "To be tested"}.`,
        `Problem: ${i.description || "To be tested"}`,
        `Solution: ${i.oneLiner}`,
        `Pricing: ${i.roughPriceCents === null ? "To be tested" : `${formatMoney(i.roughPriceCents)}, sold as ${i.salesModel.replace("_", " ")}`}.`,
        `Founder: ${i.founderBackground || "To be tested"}.`,
      ].join("\n\n"),
    }),
  };
}
