import { z } from "zod";
import data from "@/content/archetypes.json";
import { ArchetypeSchema, type Archetype } from "@/lib/state/venture-state";

const ArchetypesSchema = z.object({
  version: z.number(),
  note: z.string(),
  archetypes: z.array(
    z.object({ id: ArchetypeSchema, label: z.string(), defaultStartingCashCents: z.number().int().positive() }),
  ),
});

export const ARCHETYPES = ArchetypesSchema.parse(data).archetypes;

export function archetypeInfo(id: Archetype) {
  const a = ARCHETYPES.find((x) => x.id === id);
  if (!a) throw new Error(`Unknown archetype ${id}`);
  return a;
}
