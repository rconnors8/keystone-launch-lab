import { formatMoney, formatRunway } from "@/lib/format";
import { phaseMeta } from "@/lib/phases/catalog";
import type { PhaseId, VentureState } from "@/lib/state/venture-state";
import { scorecardFor, simulationGuide } from "./sim-rules";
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
    "Use only the venture facts given, the simulation rules below and general business knowledge. Never invent statistics, competitor facts or traction. If you do not know, say so.",
    "When asked how the simulation, a resource (cash, runway, reputation, morale, time) or a score works, answer confidently and precisely from the rules below and the founder's live numbers and checks. Never call the rules a guess. If a mechanic is planned but not built yet, say so plainly.",
    "Anything about simulated numbers (cash, runway, reputation) is simulated, and you say so if it matters.",
    "You give education, not legal, financial or investment advice.",
    "Plain text, no markdown headings. Never use em dashes, en dashes or hyphens.",
    "",
    simulationGuide(),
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
    mode: state.meta.mode,
    simulatedResources: {
      cash: formatMoney(r.cashCents),
      burn: formatMoney(r.monthlyBurnCents),
      runway: formatRunway(r.runwayMonths),
      reputation: `${Math.round(r.reputation)} of 100`,
      morale: `${Math.round(r.morale)} of 100`,
      simWeek: r.simWeek,
      founderEquity: `${r.founderEquityBps / 100} percent`,
    },
    decisionsSoFar: state.decisions.map((d) => ({ phase: d.phase, choice: d.choiceId, effects: d.effects })),
    scorecard: scorecardFor(state),
  })}`;
}

/**
 * The free mentor used without an API key. It answers rules questions (resources, scores) from
 * the same engine values the real mentor sees, so demos and tests cost nothing.
 */
export function fakeMentorReply(question: string, state: VentureState): string {
  const q = question.toLowerCase();
  const r = state.resources;
  const start = state.meta.initialResources;
  const has = (...w: string[]) => w.some((x) => q.includes(x));
  const notYet = "No decision in the phases built so far changes it, so it holds at its starting value for now.";

  if (has("reputation")) {
    return `Reputation is a simulated gauge from 0 to 100. Yours is ${Math.round(r.reputation)}, and every venture starts at ${start.reputation}. Decisions carry rule based effects that raise or lower it, always kept between 0 and 100. In the launch simulation it rises with good reviews and press, falls with stockouts or bad launches, and changes how well your ads convert. ${r.reputation === start.reputation ? notYet : ""}`.trim();
  }
  if (has("morale")) {
    return `Morale is a simulated gauge of founder and team energy from 0 to 100. Yours is ${Math.round(r.morale)}, starting from ${start.morale}. Decisions can raise or lower it, kept between 0 and 100. What moves it is planned for the later simulation phases. ${r.morale === start.morale ? notYet : ""}`.trim();
  }
  if (has("runway", "burn", "cash")) {
    return `Cash is ${formatMoney(r.cashCents)} and monthly burn is ${formatMoney(r.monthlyBurnCents)}, so runway is ${formatRunway(r.runwayMonths)}. Runway is cash divided by monthly burn; with zero burn it is unlimited. In Hardcore mode, running out of cash while burning ends the venture. All of these are simulated.`;
  }
  if (has("score", "points", "grade", "graded", "rubric")) {
    const card = scorecardFor(state);
    const lines = Object.entries(card)
      .map(([name, v]) => {
        const c = v as { scoreSoFar: number; checks: string[] };
        const misses = c.checks.filter((x) => x.startsWith("MISS"));
        return `${name}: ${c.scoreSoFar} of 100${misses.length ? `. To gain points: ${misses.map((m) => m.replace(/^MISS \((\d+) pts\): /, "($1 points) ")).join(" ")}` : ". Every check passed."}`;
      })
      .join("\n");
    return `Each phase scores 0 to 100: the points of the checks you pass over the total available. The checks are rules in code, not AI opinions.\n${lines}`;
  }
  const opener = state.meta.mode === "guided" ? "Good question to be asking." : "Here is a quick take.";
  return `${opener} I am the free demo mentor, so I can explain how the simulation works (try asking about reputation, morale, runway or your score), but I cannot coach on "${question.slice(0, 80)}" until an API key is set. Meanwhile: what would you need to believe for this to work?`;
}
