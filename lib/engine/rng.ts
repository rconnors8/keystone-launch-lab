/**
 * Seeded pseudo random numbers (mulberry32). The engine never calls Math.random();
 * it threads an explicit integer state through every call so runs are reproducible.
 */

export type RngDraw = { value: number; nextState: number };

/** Returns a float in [0, 1) and the next RNG state. */
export function nextFloat(state: number): RngDraw {
  const nextState = (state + 0x6d2b79f5) >>> 0;
  let t = nextState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

/** Returns a float in [-1, 1). */
export function nextSigned(state: number): RngDraw {
  const { value, nextState } = nextFloat(state);
  return { value: value * 2 - 1, nextState };
}

/** Normalizes any integer seed into a valid unsigned 32 bit RNG state. */
export function seedToState(seed: number): number {
  return Math.abs(Math.trunc(seed)) >>> 0;
}
