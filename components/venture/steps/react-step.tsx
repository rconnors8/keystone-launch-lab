"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { PhaseContent } from "@/lib/phases/definition";
import { describeEffect } from "@/lib/phases/describe";
import type { PhaseId } from "@/lib/state/venture-state";
import type { DashboardApi } from "../dashboard";

export function ReactStep({ phase, content, dashboard }: { phase: PhaseId; content: PhaseContent; dashboard: DashboardApi }) {
  const decision = dashboard.view.state.decisions.find((d) => d.phase === phase);
  const effects = decision?.effects ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>{content.react?.title ?? "What happened"}</CardTitle>
        <CardDescription>{content.react?.intro ?? "Score the phase to see how you did."}</CardDescription>
      </CardHeader>
      {effects.length > 0 && (
        <CardContent className="flex flex-col gap-2">
          <Badge variant="warning" className="w-fit">Simulated</Badge>
          <ul className="flex flex-wrap gap-2" data-testid="realized-effects">
            {effects.map((e, i) => (
              <li key={i}>
                <Badge variant="secondary">{describeEffect(e)}</Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      )}
      <CardFooter>
        <Button disabled={dashboard.busy} onClick={() => dashboard.act({ type: "complete_phase", phase })}>
          Score this phase
        </Button>
      </CardFooter>
    </Card>
  );
}
