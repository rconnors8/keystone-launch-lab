import type { VentureRow } from "@/lib/db/queries";
import { parseVentureState } from "@/lib/state/venture-state";

/** The shape the client receives for a venture. */
export function ventureView(row: VentureRow) {
  return { id: row.id, version: row.stateVersion, state: parseVentureState(row.state) };
}
export type VentureView = ReturnType<typeof ventureView>;
