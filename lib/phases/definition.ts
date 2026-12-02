import { z } from "zod";
import { EffectSchema, PhaseIdSchema, type PhaseId, type VentureState } from "@/lib/state/venture-state";
import { scoreChecks, type ChoiceRule, type PhaseScoreResult, type ScoreCheck } from "@/lib/engine";

/** Phase content lives in /content as versioned JSON and is validated on load. */
export const PhaseContentSchema = z.object({
  version: z.number().int().positive(),
  phase: PhaseIdSchema,
  placeholder: z.boolean().default(false),
  learn: z.object({ title: z.string(), paragraphs: z.array(z.string()).min(1) }),
  decide: z.object({
    prompt: z.string(),
    /** "choices": pick one of 2 to 4 fixed options. "open": a phase specific form. */
    kind: z.enum(["choices", "open"]).default("choices"),
    choices: z
      .array(
        z.object({
          id: z.string(),
          label: z.string(),
          description: z.string(),
          rule: z.object({
            id: z.string(),
            variance: z.number().min(0).max(1).optional(),
            effects: z.array(EffectSchema),
          }),
        }),
      )
      .max(4)
      .default([]),
  }),
  build: z.object({ title: z.string(), instructions: z.string() }),
  react: z.object({ title: z.string(), intro: z.string() }).optional(),
}).refine((c) => c.decide.kind === "open" || c.decide.choices.length >= 2, {
  message: "A choices decision needs at least 2 choices",
});
export type PhaseContent = z.infer<typeof PhaseContentSchema>;

export type PhaseDefinition = {
  id: PhaseId;
  content: PhaseContent;
  /** Engine rules for each choice, derived from content. */
  choiceRules: ChoiceRule[];
  /** The rubric: code based checks for this phase, evaluated against a state. Pure. */
  checks: (state: VentureState) => ScoreCheck[];
  /** Code based score for the React step, derived from `checks`. Pure. */
  score: (state: VentureState) => PhaseScoreResult;
};

export function definePhase(
  raw: unknown,
  checks: PhaseDefinition["checks"],
): PhaseDefinition {
  const content = PhaseContentSchema.parse(raw);
  const choiceRules = content.decide.choices.map((c) => c.rule);
  for (const c of content.decide.choices) {
    if (c.rule.id !== c.id) throw new Error(`Choice ${c.id} has mismatched rule id ${c.rule.id}`);
  }
  return { id: content.phase, content, choiceRules, checks, score: (state) => scoreChecks(checks(state)) };
}
