import {
  PHASE_IDS,
  STATE_SCHEMA_VERSION,
  VentureStateSchema,
  type Mode,
  type PhaseProgress,
  type Resources,
  type VentureState,
} from "@/lib/state/venture-state";
import { computeRunwayMonths } from "./resources";
import { seedToState } from "./rng";

/**
 * Starting cash when the founder gives no budget. Placeholder until archetype defaults
 * ship with the benchmark tables (Milestone 1). Labeled as an assumption in the UI.
 */
export const DEFAULT_STARTING_CASH_CENTS = 500_000; // $5,000

export type CreateVentureInput = {
  ventureId: string;
  name: string;
  mode: Mode;
  seed: number;
  budgetCents?: number | null;
};

export function initialResources(budgetCents?: number | null): Resources {
  const cashCents = budgetCents ?? DEFAULT_STARTING_CASH_CENTS;
  return {
    cashCents,
    monthlyBurnCents: 0,
    runwayMonths: computeRunwayMonths(cashCents, 0),
    simWeek: 0,
    reputation: 50,
    morale: 70,
    founderEquityBps: 10_000,
  };
}

export function createVentureState(input: CreateVentureInput): VentureState {
  const resources = initialResources(input.budgetCents);
  const phases: PhaseProgress[] = PHASE_IDS.map((id) => ({
    status: id === 0 ? "active" : "locked",
    step: "learn",
    score: null,
    completedAt: null,
  }));

  // Parse through the schema so defaults are filled and the result is guaranteed valid.
  return VentureStateSchema.parse({
    meta: {
      schemaVersion: STATE_SCHEMA_VERSION,
      ventureId: input.ventureId,
      name: input.name,
      mode: input.mode,
      status: "active",
      rngState: seedToState(input.seed),
      endedReason: null,
      initialResources: resources,
    },
    progress: { currentPhase: 0, phases },
    decisions: [],
    idea: { productName: input.name, budgetCents: input.budgetCents ?? null },
    industry: {},
    competitors: {},
    customers: {},
    product: {},
    financials: {},
    brand: {},
    ads: {},
    gtm: {},
    fundraising: {},
    deliverables: {},
    resources,
    scores: {},
  });
}
