"use client";

import { Check, Circle, Lock, RefreshCw } from "lucide-react";
import { ACTS, PHASES } from "@/lib/phases/catalog";
import type { PhaseId, PhaseStatus, VentureState } from "@/lib/state/venture-state";
import { cn } from "@/lib/utils";

const STATUS_LABEL: Record<PhaseStatus, string> = {
  locked: "Locked",
  active: "In progress",
  done: "Done",
  stale: "Out of date",
};

function StatusIcon({ status }: { status: PhaseStatus }) {
  if (status === "done") return <Check className="text-success size-4" aria-hidden />;
  if (status === "stale") return <RefreshCw className="text-warning size-4" aria-hidden />;
  if (status === "locked") return <Lock className="text-muted-foreground size-4" aria-hidden />;
  return <Circle className="text-primary size-4 fill-current" aria-hidden />;
}

export function PhaseRail({
  state,
  selected,
  onSelect,
}: {
  state: VentureState;
  selected: PhaseId;
  onSelect: (p: PhaseId) => void;
}) {
  return (
    <nav aria-label="Phases" className="flex flex-col gap-4">
      {ACTS.map((act) => (
        <div key={act}>
          <p className="text-muted-foreground mb-1 text-xs font-semibold tracking-wide uppercase">{act}</p>
          <ul className="flex flex-col gap-0.5">
            {PHASES.filter((p) => p.act === act).map((p) => {
              const progress = state.progress.phases[p.id]!;
              const locked = progress.status === "locked";
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => onSelect(p.id)}
                    aria-current={selected === p.id ? "step" : undefined}
                    data-testid={`rail-phase-${p.id}`}
                    data-status={progress.status}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm",
                      selected === p.id ? "bg-accent text-accent-foreground font-medium" : "hover:bg-muted",
                      locked && "cursor-not-allowed opacity-60",
                    )}
                  >
                    <StatusIcon status={progress.status} />
                    <span className="flex-1 truncate">
                      {p.id}. {p.title}
                    </span>
                    {progress.score !== null && <span className="text-muted-foreground text-xs">{progress.score}</span>}
                    <span className="sr-only">{STATUS_LABEL[progress.status]}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
