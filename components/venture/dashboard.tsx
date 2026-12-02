"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { api } from "@/lib/api/client";
import type { PhaseContent } from "@/lib/phases/definition";
import type { PhaseId } from "@/lib/state/venture-state";
import type { VentureAction } from "@/lib/ventures/actions";
import type { VentureView } from "@/lib/ventures/view";
import { HistoryPanel, type SnapshotItem } from "./history-panel";
import { PhaseRail } from "./phase-rail";
import { PhaseWorkspace } from "./phase-workspace";
import { MentorPanel } from "./mentor-panel";
import { ResourcePanel } from "./resource-panel";
import type { JobStatus } from "./use-job";

export type DashboardApi = {
  view: VentureView;
  /** Jobs that were queued or running when the page loaded, so polling resumes after reload. */
  activeJobs: JobStatus[];
  busy: boolean;
  error: string | null;
  act: (action: VentureAction) => Promise<VentureView | null>;
  decide: (phase: PhaseId, choiceId: string, rationale: string | null) => Promise<VentureView | null>;
  refresh: () => Promise<void>;
};

export function VentureDashboard({
  initial,
  contents,
  snapshots,
  activeJobs,
}: {
  initial: VentureView;
  activeJobs: JobStatus[];
  contents: Record<number, PhaseContent>;
  snapshots: SnapshotItem[];
}) {
  const router = useRouter();
  const [view, setView] = useState(initial);
  const [viewPhase, setViewPhase] = useState<PhaseId>(initial.state.progress.currentPhase);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (fn: () => Promise<VentureView>) => {
    setBusy(true);
    setError(null);
    try {
      const next = await fn();
      setView(next);
      router.refresh(); // keeps server rendered parts (history) in sync
      return next;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      return null;
    } finally {
      setBusy(false);
    }
  }, [router]);

  const act = useCallback(
    (action: VentureAction) =>
      run(() => api<VentureView>(`/api/ventures/${view.id}/actions`, { body: { expectedVersion: view.version, action } })),
    [run, view.id, view.version],
  );

  const decide = useCallback(
    (phase: PhaseId, choiceId: string, rationale: string | null) =>
      run(() =>
        api<VentureView>(`/api/ventures/${view.id}/decisions`, {
          body: { expectedVersion: view.version, phase, choiceId, rationale },
        }),
      ),
    [run, view.id, view.version],
  );

  const refresh = useCallback(async () => {
    const fresh = await api<VentureView>(`/api/ventures/${view.id}`);
    setView(fresh);
  }, [view.id]);

  const dashboard: DashboardApi = { view, activeJobs, busy, error, act, decide, refresh };

  async function rewind(snapshotId: string) {
    const next = await act({ type: "rewind", snapshotId });
    if (next) setViewPhase(next.state.progress.currentPhase);
  }

  return (
    <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[230px_1fr_320px]">
      <PhaseRail state={view.state} selected={viewPhase} onSelect={setViewPhase} />
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <p className="text-muted-foreground text-sm">Venture</p>
          <h1 className="text-2xl font-semibold" data-testid="venture-name">{view.state.meta.name}</h1>
        </div>
        {view.state.meta.status === "ended" && (
          <p role="alert" className="border-destructive text-destructive rounded-lg border p-3 text-sm">
            This venture has ended: {view.state.meta.endedReason}. Rewind to an earlier point to try another path.
          </p>
        )}
        {error && (
          <p role="alert" className="border-destructive text-destructive rounded-lg border p-3 text-sm">
            {error}
          </p>
        )}
        <PhaseWorkspace
          key={viewPhase}
          phase={viewPhase}
          content={contents[viewPhase] ?? null}
          dashboard={dashboard}
          onContinue={(p) => setViewPhase(p)}
        />
      </div>
      <aside className="flex flex-col gap-4">
        <ResourcePanel state={view.state} />
        <MentorPanel ventureId={view.id} phase={viewPhase} />
        <HistoryPanel snapshots={snapshots} busy={busy} onRewind={rewind} />
      </aside>
    </div>
  );
}
