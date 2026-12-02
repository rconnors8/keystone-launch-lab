import { DEFAULT_STARTING_CASH_CENTS, initialResources } from "@/lib/engine";
import { formatMoney } from "@/lib/format";
import archetypes from "@/content/archetypes.json";
import { PHASES } from "@/lib/phases/catalog";
import { getPhaseDefinition } from "@/lib/phases/registry";
import type { Effect, PhaseId, VentureState } from "@/lib/state/venture-state";

/**
 * How the simulation works, written for the mentor. Built from the engine and phase code so it
 * stays true as the rules change: starting values, clamps and scoring come from the same
 * functions the engine uses. Byte stable (no timestamps) so it can sit in a cached prefix.
 */
export function simulationGuide(): string {
  const start = initialResources(null);
  const built = PHASES.filter((p) => p.implemented);
  const planned = PHASES.filter((p) => !p.implemented);

  // Which resources can any built phase's fixed choices move today?
  const kinds = new Set<Effect["kind"]>();
  for (const p of built) {
    for (const rule of getPhaseDefinition(p.id)?.choiceRules ?? []) {
      for (const e of rule.effects) kinds.add(e.kind);
    }
  }
  const moves = (k: Effect["kind"]) => kinds.has(k);

  return [
    "HOW THE SIMULATION WORKS (authoritative; answer rules questions from this, not from guesses)",
    "",
    "Structure: 13 phases (0 to 12) in 4 acts: Understand, Design, Launch, Raise. Each phase runs Learn, Decide, Build, React. Phases unlock in order the first time. A completed phase can be revisited; changing a decision marks later phases stale so their drafts can be refreshed. A snapshot is saved after every phase so the founder can rewind.",
    `Built so far: phases ${built.map((p) => p.id).join(", ")}. Shown as coming soon: phases ${planned.map((p) => p.id).join(", ")}.`,
    "",
    "Who decides what: rules and math in code decide every number and score. AI only writes text (questions, briefs, research summaries, battlecards, mentor replies). Research facts carry a source link from a live web search, or are labeled unverified.",
    "",
    "Resources (all simulated, never real results):",
    `Cash: starts at the founder's stated budget. With no budget it uses a default for the business type (${archetypes.archetypes.map((a) => `${a.label} ${formatMoney(a.defaultStartingCashCents)}`).join("; ")}), or ${formatMoney(DEFAULT_STARTING_CASH_CENTS)} if no type is set. These defaults are labeled assumptions.`,
    `Burn: monthly spending. Starts at ${formatMoney(start.monthlyBurnCents)}.`,
    "Runway: cash divided by monthly burn, in months, rounded to one decimal. With zero burn runway is unlimited. In Hardcore mode, cash at or below zero while burning ends the venture; other modes keep going with a warning.",
    `Reputation: a 0 to 100 gauge that starts at ${start.reputation}. Decisions can raise or lower it, and it is always kept between 0 and 100. In the full design it rises with good reviews and press, falls with stockouts or bad launches, and changes conversion rates in the launch simulation (phase 8).`,
    `Morale: a 0 to 100 gauge of founder and team energy that starts at ${start.morale}, also kept between 0 and 100. The spec does not yet define what moves it; it is planned for the later simulation phases.`,
    `Simulated week: starts at week ${start.simWeek}; some choices make time pass.`,
    "Equity: the founder owns 100 percent until the fundraising phase changes it.",
    `Today: ${["reputation", "morale", "cash", "burn", "simWeeks"]
      .map((k) => `${k === "simWeeks" ? "time" : k} ${moves(k as Effect["kind"]) ? "can change" : "does not change yet"}`)
      .join(", ")} in the built phases. So if reputation or morale have not moved, that is expected, not a bug; they start moving once the launch and fundraising phases ship.`,
    "How a decision changes resources: each fixed choice carries rule based effects (for example cash down, reputation up). Cash and burn effects can carry a seeded random spread, so two runs are similar but not identical; reputation and morale effects are exact. Resources are always recomputed by replaying every decision from the starting values.",
    "",
    "Phase score: each phase scores 0 to 100. The score is the points of the checks passed divided by the total points available. Checks are numeric or rule tests in code, never AI judgment.",
    `Phases with a rubric today: ${built.map((p) => `${p.id} ${p.title}`).join(", ")}. The mentor context lists each check for this founder, its points, and whether it passed.`,
    "Readiness scorecard (final phase, planned): phase scores roll up into 6 dimensions: customer clarity, competitive edge, unit economics, go to market, fundraising readiness, narrative.",
    "",
    "Modes: Guided (mentor coaches with questions and hints), Sprint (direct and brief), Hardcore (blunt, and zero runway ends the venture).",
  ].join("\n");
}

/** Live rubric results for the phases this founder has reached, for the mentor's context. */
export function scorecardFor(state: VentureState): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const p of PHASES) {
    if (!p.implemented || p.id > state.progress.currentPhase) continue;
    const def = getPhaseDefinition(p.id as PhaseId);
    if (!def) continue;
    const checks = def.checks(state);
    const total = checks.reduce((s, c) => s + c.points, 0);
    const earned = checks.reduce((s, c) => s + (c.passed ? c.points : 0), 0);
    out[`phase ${p.id} ${p.title}`] = {
      scoreSoFar: total ? Math.round((earned / total) * 100) : 0,
      savedScore: state.progress.phases[p.id]?.score ?? null,
      checks: checks.map((c) => `${c.passed ? "PASS" : "MISS"} (${c.points} pts): ${c.passed ? c.pass : c.fail}`),
    };
  }
  return out;
}
