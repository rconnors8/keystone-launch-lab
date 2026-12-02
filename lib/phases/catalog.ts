import type { PhaseId } from "@/lib/state/venture-state";

export type Act = "Understand" | "Design" | "Launch" | "Raise";

export type PhaseMeta = {
  id: PhaseId;
  act: Act;
  title: string;
  /** False until the phase ships. Unbuilt phases show as coming soon. */
  implemented: boolean;
};

/** The 13 phases from the spec. User facing titles: no hyphens or em dashes. */
export const PHASES: readonly PhaseMeta[] = [
  { id: 0, act: "Understand", title: "Idea intake", implemented: true },
  { id: 1, act: "Understand", title: "Industry placement", implemented: false },
  { id: 2, act: "Understand", title: "Competitor research", implemented: false },
  { id: 3, act: "Understand", title: "Customer discovery", implemented: false },
  { id: 4, act: "Design", title: "Product and pricing", implemented: false },
  { id: 5, act: "Design", title: "Financial model", implemented: false },
  { id: 6, act: "Design", title: "Brand identity", implemented: false },
  { id: 7, act: "Launch", title: "Ad studio", implemented: false },
  { id: 8, act: "Launch", title: "Go to market sim", implemented: false },
  { id: 9, act: "Launch", title: "Business plan", implemented: false },
  { id: 10, act: "Raise", title: "Fundraising plan", implemented: false },
  { id: 11, act: "Raise", title: "Pitch deck and rehearsal", implemented: false },
  { id: 12, act: "Raise", title: "Outcome report", implemented: false },
];

export const ACTS: readonly Act[] = ["Understand", "Design", "Launch", "Raise"];

export function phaseMeta(id: PhaseId): PhaseMeta {
  const meta = PHASES[id];
  if (!meta) throw new Error(`Unknown phase ${id}`);
  return meta;
}
