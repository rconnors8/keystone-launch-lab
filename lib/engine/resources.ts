import type { Effect, Resources } from "@/lib/state/venture-state";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Months of cash left at the current burn. null when burn is zero (runway is unlimited). */
export function computeRunwayMonths(cashCents: number, monthlyBurnCents: number): number | null {
  if (monthlyBurnCents <= 0) return null;
  if (cashCents <= 0) return 0;
  return Math.round((cashCents / monthlyBurnCents) * 10) / 10;
}

/** Applies one effect to resources. Pure; returns a new object. */
export function applyEffect(r: Resources, effect: Effect): Resources {
  switch (effect.kind) {
    case "cash":
      return { ...r, cashCents: r.cashCents + effect.deltaCents };
    case "burn":
      return { ...r, monthlyBurnCents: Math.max(0, r.monthlyBurnCents + effect.deltaCents) };
    case "reputation":
      return { ...r, reputation: clamp(r.reputation + effect.delta, 0, 100) };
    case "morale":
      return { ...r, morale: clamp(r.morale + effect.delta, 0, 100) };
    case "simWeeks":
      return { ...r, simWeek: r.simWeek + effect.delta };
  }
}

/** Applies effects in order and recomputes runway. */
export function applyEffects(r: Resources, effects: readonly Effect[]): Resources {
  const next = effects.reduce(applyEffect, r);
  return { ...next, runwayMonths: computeRunwayMonths(next.cashCents, next.monthlyBurnCents) };
}

export function isOutOfRunway(r: Resources): boolean {
  return r.cashCents <= 0 && r.monthlyBurnCents > 0;
}
