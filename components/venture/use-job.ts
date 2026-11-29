"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import type { JobKind } from "@/lib/jobs/kinds";
import type { PhaseId } from "@/lib/state/venture-state";

export type JobStatus = { id: string; kind: string; status: "queued" | "running" | "succeeded" | "failed"; error: string | null };

/**
 * Starts a background AI job for a phase and polls it until it finishes, then calls onDone
 * (which reloads the venture). Resumes polling a job that was already running on page load.
 */
export function useJob(opts: {
  ventureId: string;
  phase: PhaseId;
  kind: JobKind;
  initial?: JobStatus | null;
  onDone: () => Promise<void>;
}) {
  const { ventureId, phase, kind, onDone } = opts;
  const [job, setJob] = useState<JobStatus | null>(opts.initial ?? null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!job || job.status === "succeeded" || job.status === "failed") return;
    const t = setInterval(async () => {
      try {
        const next = await api<JobStatus>(`/api/jobs/${job.id}`);
        setJob(next);
        if (next.status === "succeeded") await onDone();
        if (next.status === "failed") setError(next.error ?? "The AI step failed. Try again.");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Lost track of the job.");
        setJob(null);
      }
    }, 1500);
    return () => clearInterval(t);
  }, [job, onDone]);

  const start = useCallback(async () => {
    setError(null);
    try {
      const res = await api<{ jobId: string; kind: string; status: JobStatus["status"] }>(
        `/api/ventures/${ventureId}/phases/${phase}/start`,
        { body: { kind } },
      );
      setJob({ id: res.jobId, kind: res.kind, status: res.status, error: null });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start.");
    }
  }, [ventureId, phase, kind]);

  const running = job !== null && (job.status === "queued" || job.status === "running");
  return { job, running, error, start };
}
