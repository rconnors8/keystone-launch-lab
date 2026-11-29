import type { PhaseId } from "@/lib/state/venture-state";
import type { PhaseDefinition } from "./definition";
import { placeholderPhase } from "./placeholder";

const DEFINITIONS: Partial<Record<PhaseId, PhaseDefinition>> = {
  0: placeholderPhase,
};

export function getPhaseDefinition(id: PhaseId): PhaseDefinition | null {
  return DEFINITIONS[id] ?? null;
}
