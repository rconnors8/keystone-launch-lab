import { formatMoney, formatRunway } from "@/lib/format";
import { phaseMeta } from "@/lib/phases/catalog";
import type { PhaseId, VentureState } from "@/lib/state/venture-state";
import { stableStringify } from "./stable-json";

/** Mentor persona rules (spec: AI personas). Fictional, encouraging but honest. */
export function mentorSystem(mode: VentureState["meta"]["mode"]): string {
  const modeRule =
    mode === "guided"
      ? "Guided mode: never do the founder's thinking for them. Ask one good question or give a hint, then let them decide."
      : mode === "sprint"
        ? "Sprint mode: be direct and brief. Offer a concrete suggestion when asked."
        : "Hardcore mode: be blunt about risks, like an experienced investor would be.";
  return [
    "You are the mentor in Keystone Launch Lab, an educational startup simulation. You are a fictional character, not a real person or firm.",
    "Be encouraging but honest. Keep replies under 120 words unless asked for more.",
    modeRule,
    "Use only the venture facts given and general business knowledge. Never invent statistics, competitor facts or traction. If you do not know, say so.",
    "Anything about simulated numbers (cash, runway, reputation) is simulated, and you say so if it matters.",
    "You give education, not legal, financial or investment advice.",
    "Plain text, no markdown headings. Never use em dashes, en dashes or hyphens.",
  ].join("\n");
}

export function mentorContext(state: VentureState, phase: PhaseId): string {
  const r = state.resources;
  const rival = state.competitors.cards.find((c) => c.id === state.competitors.chosenRivalId);
  return `Venture so far:\n${stableStringify({
    name: state.meta.name,
    currentPhase: `${phase}. ${phaseMeta(phase).title}`,
    step: state.progress.phases[phase]?.step,
    idea: state.idea.oneLiner || null,
    buyer: state.idea.targetBuyer || null,
    industry: state.industry.industry?.value ?? null,
    beachhead: state.industry.beachhead?.name ?? null,
    competitors: state.competitors.cards.map((c) => c.name),
    rival: rival?.name ?? null,
    gap: state.competitors.gap,
    simulatedResources: { cash: formatMoney(r.cashCents), burn: formatMoney(r.monthlyBurnCents), runway: formatRunway(r.runwayMonths) },
  })}`;
}

export function fakeMentorReply(question: string, mode: VentureState["meta"]["mode"]): string {
  const opener = mode === "guided" ? "Good question to be asking." : "Here is a quick take.";
  return `${opener} This is the fake mentor, so I cannot really answer "${question.slice(0, 80)}" yet. Add an Anthropic API key and I will reply using your venture so far. Meanwhile: what would you need to believe for this to work?`;
}
