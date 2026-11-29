import { PhaseIdSchema } from "@/lib/state/venture-state";
import { runBuildDraftJob } from "@/lib/ventures/service";
import { z } from "zod";
import { EVENTS, inngest } from "./client";

const BuildDraftEvent = z.object({ jobId: z.uuid(), ventureId: z.uuid(), phase: PhaseIdSchema });

/** Build step: draft the phase deliverable with Claude outside the request cycle. */
export const buildDraft = inngest.createFunction(
  { id: "phase-build-draft", triggers: [{ event: EVENTS.buildDraftRequested }], retries: 2 },
  async ({ event, step }) => {
    const data = BuildDraftEvent.parse(event.data);
    await step.run("generate-and-save-draft", () => runBuildDraftJob(data.jobId, data.ventureId, data.phase));
    return { jobId: data.jobId };
  },
);

export const functions = [buildDraft];
