import { z } from "zod";
import { runJob } from "@/lib/ventures/service";
import { EVENTS, inngest } from "./client";

const JobEvent = z.object({ jobId: z.uuid() });

/** Runs any background AI job (research, questions, drafts) outside the request cycle. */
export const ventureJob = inngest.createFunction(
  { id: "venture-job", triggers: [{ event: EVENTS.jobRequested }], retries: 2 },
  async ({ event, step }) => {
    const { jobId } = JobEvent.parse(event.data);
    await step.run("run-job", () => runJob(jobId));
    return { jobId };
  },
);

export const functions = [ventureJob];
