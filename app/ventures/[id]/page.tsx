import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import { notFound } from "next/navigation";
import { VentureDashboard } from "@/components/venture/dashboard";
import { listSnapshots } from "@/lib/db/queries";
import { PHASES } from "@/lib/phases/catalog";
import type { PhaseContent } from "@/lib/phases/definition";
import { getPhaseDefinition } from "@/lib/phases/registry";
import { requireUser } from "@/lib/supabase/server";
import { loadVenture, NotFoundError } from "@/lib/ventures/service";
import { ventureView } from "@/lib/ventures/view";

async function VenturePageContent(props: PageProps<"/ventures/[id]">) {
  const user = await requireUser();
  const { id } = await props.params;

  let loaded;
  try {
    loaded = await loadVenture(user.id, id);
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }

  const snapshots = await listSnapshots(user.id, id);
  // Only serializable content goes to the client; scoring stays on the server.
  const contents: Record<number, PhaseContent> = {};
  for (const p of PHASES) {
    const def = getPhaseDefinition(p.id);
    if (def) contents[p.id] = def.content;
  }

  return (
    <VentureDashboard
      initial={ventureView(loaded.row)}
      contents={contents}
      snapshots={snapshots.map((s) => ({ ...s, createdAt: s.createdAt.toISOString() }))}
    />
  );
}

export default function VenturePage(props: PageProps<"/ventures/[id]">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <VenturePageContent {...props} />
    </Suspense>
  );
}
