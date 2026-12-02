import { createVentureState } from "@/lib/engine";
import type { VentureState } from "@/lib/state/venture-state";

export function newVenture(overrides: Partial<Parameters<typeof createVentureState>[0]> = {}): VentureState {
  return createVentureState({ ventureId: "v1", name: "Test Co", mode: "guided", seed: 42, ...overrides });
}
