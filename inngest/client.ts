import { Inngest } from "inngest";

export const inngest = new Inngest({ id: "keystone-launch-lab" });

export const EVENTS = {
  jobRequested: "venture/job.requested",
} as const;
