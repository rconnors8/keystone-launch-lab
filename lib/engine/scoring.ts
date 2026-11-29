import type { PhaseScoreResult } from "./types";

/** A numeric or rule check scored by code, never by AI. */
export type ScoreCheck = {
  points: number;
  passed: boolean;
  /** Feedback shown when the check passes. */
  pass: string;
  /** Feedback shown when the check fails. */
  fail: string;
};

/** Sums the points of passed checks, normalized to 0 to 100 by the total available points. */
export function scoreChecks(checks: readonly ScoreCheck[]): PhaseScoreResult {
  const total = checks.reduce((sum, c) => sum + c.points, 0);
  if (total <= 0) return { score: 0, feedback: [] };
  const earned = checks.reduce((sum, c) => sum + (c.passed ? c.points : 0), 0);
  return {
    score: Math.round((earned / total) * 100),
    feedback: checks.map((c) => (c.passed ? c.pass : c.fail)),
  };
}
