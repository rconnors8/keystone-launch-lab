"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { JobKind } from "@/lib/jobs/kinds";
import type { PhaseId } from "@/lib/state/venture-state";
import type { DashboardApi } from "../dashboard";
import { useJob } from "../use-job";

/**
 * Build step editor: the mentor drafts in a background job; the founder edits, saves and
 * approves. Nothing is final until approved. Remount (via key) when a new version arrives.
 */
export function DraftEditor({
  phase,
  dashboard,
  jobKind,
  title,
  instructions,
  rows = 10,
  children,
}: {
  phase: PhaseId;
  dashboard: DashboardApi;
  jobKind: JobKind;
  title: string;
  instructions: string;
  rows?: number;
  children?: React.ReactNode;
}) {
  const draft = dashboard.view.state.deliverables.drafts[String(phase)];
  const [text, setText] = useState(draft?.text ?? "");
  const { running, error, start } = useJob({
    ventureId: dashboard.view.id,
    phase,
    kind: jobKind,
    initial: dashboard.activeJobs.find((j) => j.kind === jobKind) ?? null,
    onDone: dashboard.refresh,
  });
  const dirty = draft ? text.trim() !== draft.text : text.trim().length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{instructions}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {children}
        {running && (
          <p role="status" className="text-muted-foreground text-sm" data-testid="draft-progress">
            The mentor is drafting
          </p>
        )}
        {error && <p className="text-destructive text-sm">{error}</p>}
        <Textarea
          data-testid="draft-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={rows}
          placeholder="Generate a draft, or write your own."
          disabled={running}
        />
        {draft && (
          <p className="text-muted-foreground text-xs">Version {draft.version}. Nothing is final until you approve it.</p>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <Button variant={draft ? "outline" : "default"} disabled={running || dashboard.busy} onClick={start}>
          {draft ? "Regenerate" : "Draft with the mentor"}
        </Button>
        <Button
          variant="outline"
          disabled={!dirty || running || dashboard.busy}
          onClick={() => dashboard.act({ type: "save_draft", phase, text })}
        >
          Save edits
        </Button>
        <Button
          disabled={!draft || dirty || running || dashboard.busy}
          onClick={() => dashboard.act({ type: "approve_draft", phase })}
        >
          Approve
        </Button>
      </CardFooter>
    </Card>
  );
}
