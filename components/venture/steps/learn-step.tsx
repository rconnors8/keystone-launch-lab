"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { PhaseContent } from "@/lib/phases/definition";
import type { PhaseId } from "@/lib/state/venture-state";
import type { DashboardApi } from "../dashboard";

export function LearnStep({ phase, content, dashboard }: { phase: PhaseId; content: PhaseContent; dashboard: DashboardApi }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{content.learn.title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 leading-relaxed">
        {content.learn.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </CardContent>
      <CardFooter>
        <Button disabled={dashboard.busy} onClick={() => dashboard.act({ type: "complete_learn", phase })}>
          Got it, continue
        </Button>
      </CardFooter>
    </Card>
  );
}
