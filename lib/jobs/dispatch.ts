import "server-only";
import { EVENTS, inngest } from "@/inngest/client";
import type { PhaseId } from "@/lib/state/venture-state";
import { runBuildDraftJob, type JobDispatcher } from "@/lib/ventures/service";

/**
 * JOBS_MODE=inngest (default): send an event; Inngest runs the job with retries.
 * JOBS_MODE=inline: run in this process without waiting. Local tests only, never production.
 */
export function buildDraftDispatcher(ventureId: string, phase: PhaseId): JobDispatcher {
  return async (jobId) => {
    if (process.env.JOBS_MODE === "inline") {
      if (process.env.NODE_ENV === "production") throw new Error("JOBS_MODE=inline is not allowed in production");
      void runBuildDraftJob(jobId, ventureId, phase).catch((e) => console.error("inline job failed", e));
      return;
    }
    await inngest.send({ name: EVENTS.buildDraftRequested, data: { jobId, ventureId, phase } });
  };
}
