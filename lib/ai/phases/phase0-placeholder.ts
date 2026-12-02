import { z } from "zod";
import type { VentureState } from "@/lib/state/venture-state";
import { placeholderPhase } from "@/lib/phases/placeholder";
import { formatMoney, formatRunway } from "@/lib/format";
import type { StructuredRequest } from "../generate";
import { stableStringify } from "../stable-json";

/** Build step output for the placeholder phase. Validated before it is saved. */
export const CommitmentNoteSchema = z.object({
  note: z.string().min(40).max(900),
});
export type CommitmentNote = z.infer<typeof CommitmentNoteSchema>;

const SYSTEM = [
  "You are the mentor in Keystone Launch Lab, an educational startup simulation.",
  "Write a short founder commitment note in the first person, as the founder, two to four sentences.",
  "Name the choice they made, what it does to their monthly burn and runway, and one risk to watch.",
  "Use only the numbers given in the venture context. Never invent facts, companies or statistics.",
  "Plain, warm, specific language. Never use em dashes, en dashes or hyphens; write compound words as separate words.",
].join("\n");

function chosen(state: VentureState) {
  const decision = state.decisions.find((d) => d.phase === 0);
  const choice = placeholderPhase.content.decide.choices.find((c) => c.id === decision?.choiceId);
  if (!decision || !choice) throw new Error("Phase 0 build requested before a decision was made");
  return choice;
}

function context(state: VentureState): string {
  const r = state.resources;
  return stableStringify({
    venture: state.meta.name,
    mode: state.meta.mode,
    choice: chosen(state).label,
    cash: formatMoney(r.cashCents),
    monthlyBurn: formatMoney(r.monthlyBurnCents),
    runway: formatRunway(r.runwayMonths),
  });
}

export function commitmentNoteRequest(state: VentureState): StructuredRequest<CommitmentNote> {
  return {
    operation: "phase0.build.draft",
    ventureId: state.meta.ventureId,
    system: SYSTEM,
    context: `Venture context:\n${context(state)}`,
    prompt: "Write the commitment note.",
    schema: CommitmentNoteSchema,
    fake: () => {
      const r = state.resources;
      return {
        note:
          `For ${state.meta.name}, my plan this month is: ${chosen(state).label.toLowerCase()}. ` +
          `That puts my burn at ${formatMoney(r.monthlyBurnCents)} a month with ${formatMoney(r.cashCents)} in the bank, ` +
          `which gives me ${formatRunway(r.runwayMonths)} of runway. ` +
          `The risk I will watch is spending before I have proof that customers want this.`,
      };
    },
  };
}
