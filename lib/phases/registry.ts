import type { PhaseId } from "@/lib/state/venture-state";
import type { PhaseDefinition } from "./definition";
import { phase0 } from "./phase-0";
import { phase1 } from "./phase-1";
import { phase2 } from "./phase-2";

const DEFINITIONS: Partial<Record<PhaseId, PhaseDefinition>> = {
  0: phase0,
  1: phase1,
  2: phase2,
};

export function getPhaseDefinition(id: PhaseId): PhaseDefinition | null {
  return DEFINITIONS[id] ?? null;
}
