"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { JobKind } from "@/lib/jobs/kinds";
import type { PhaseId } from "@/lib/state/venture-state";
import type { DashboardApi } from "./dashboard";
import { useJob } from "./use-job";

/** Starts a research job and shows progress. Used before research results exist, and to rerun. */
export function ResearchButton({
  dashboard,
  phase,
  kind,
  label,
  variant = "default",
}: {
  dashboard: DashboardApi;
  phase: PhaseId;
  kind: JobKind;
  label: string;
  variant?: "default" | "outline";
}) {
  const { running, error, start } = useJob({
    ventureId: dashboard.view.id,
    phase,
    kind,
    initial: dashboard.activeJobs.find((j) => j.kind === kind) ?? null,
    onDone: dashboard.refresh,
  });
  return (
    <div className="flex flex-col gap-2">
      <Button variant={variant} onClick={start} disabled={running || dashboard.busy} className="w-fit">
        {running ? "Researching" : label}
      </Button>
      {running && (
        <p role="status" className="text-muted-foreground text-sm" data-testid="research-progress">
          Searching the web and reading sources. This usually takes one to three minutes.
        </p>
      )}
      {error && <p className="text-destructive text-sm">{error}</p>}
    </div>
  );
}

export function ResearchGate(props: {
  dashboard: DashboardApi;
  phase: PhaseId;
  kind: JobKind;
  title: string;
  description: string;
  label: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{props.title}</CardTitle>
        <CardDescription>{props.description}</CardDescription>
      </CardHeader>
      <CardContent className="text-muted-foreground text-sm">
        Every fact links to its source. Anything we could not source is marked Unverified.
      </CardContent>
      <CardFooter>
        <ResearchButton dashboard={props.dashboard} phase={props.phase} kind={props.kind} label={props.label} />
      </CardFooter>
    </Card>
  );
}
