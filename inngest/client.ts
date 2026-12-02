import { Inngest } from "inngest";

export const inngest = new Inngest({ id: "keystone-launch-lab" });

export const EVENTS = {
  buildDraftRequested: "venture/phase.build_draft.requested",
} as const;
