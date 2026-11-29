import "server-only";
import { EVENTS, inngest } from "@/inngest/client";
import { runJob, type JobDispatcher } from "@/lib/ventures/service";

/**
 * JOBS_MODE=inngest (default): send an event; Inngest runs the job with retries.
 * JOBS_MODE=inline: run in this process without waiting. Local tests only, never production.
 */
export const dispatchJob: JobDispatcher = async (jobId) => {
  if (process.env.JOBS_MODE === "inline") {
    if (process.env.NODE_ENV === "production") throw new Error("JOBS_MODE=inline is not allowed in production");
    void runJob(jobId).catch((e: unknown) => console.error("inline job failed", e));
    return;
  }
  await inngest.send({ name: EVENTS.jobRequested, data: { jobId } });
};
