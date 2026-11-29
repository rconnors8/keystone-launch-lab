"use client";

import Link from "next/link";
import { JOB_KINDS } from "@/lib/jobs/kinds";
import type { PhaseContent } from "@/lib/phases/definition";
import type { DashboardApi } from "../dashboard";
import { DraftEditor } from "../steps/draft-editor";

/** Phase 2 Build step: the battlecard draft. */
export function Phase2Build({ content, dashboard }: { content: PhaseContent; dashboard: DashboardApi }) {
  const draft = dashboard.view.state.deliverables.drafts["2"];
  return (
    <DraftEditor
      key={draft?.version ?? 0}
      phase={2}
      dashboard={dashboard}
      jobKind={JOB_KINDS.battlecard}
      title={content.build.title}
      instructions={content.build.instructions}
      rows={18}
    >
      <p className="text-sm">
        <Link href={`/ventures/${dashboard.view.id}/battlecard`} className="text-primary hover:underline" target="_blank">
          Open the full battlecard page
        </Link>{" "}
        with every card, source and your map.
      </p>
    </DraftEditor>
  );
}
