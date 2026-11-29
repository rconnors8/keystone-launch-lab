"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { PhaseContent } from "@/lib/phases/definition";
import { describeEffect } from "@/lib/phases/describe";
import type { PhaseId } from "@/lib/state/venture-state";
import { cn } from "@/lib/utils";
import type { DashboardApi } from "../dashboard";

/** Decide step for phases whose decision is one of 2 to 4 fixed choices. */
export function ChoiceDecide({
  phase,
  content,
  dashboard,
  revising,
  onDone,
}: {
  phase: PhaseId;
  content: PhaseContent;
  dashboard: DashboardApi;
  revising: boolean;
  onDone: () => void;
}) {
  const previous = dashboard.view.state.decisions.find((d) => d.phase === phase);
  const [choiceId, setChoiceId] = useState<string | null>(revising ? (previous?.choiceId ?? null) : null);
  const [rationale, setRationale] = useState("");

  async function submit() {
    if (!choiceId) return;
    if (await dashboard.decide(phase, choiceId, rationale.trim() || null)) onDone();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{content.decide.prompt}</CardTitle>
        {revising && <CardDescription>Changing this decision replays your numbers and marks later phases as out of date.</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div role="radiogroup" className="grid gap-3">
          {content.decide.choices.map((c) => (
            <label
              key={c.id}
              data-testid={`choice-${c.id}`}
              className={cn("cursor-pointer rounded-lg border p-4", choiceId === c.id ? "border-primary bg-accent" : "hover:bg-muted")}
            >
              <input type="radio" name="choice" value={c.id} checked={choiceId === c.id} onChange={() => setChoiceId(c.id)} className="sr-only" />
              <span className="block font-medium">{c.label}</span>
              <span className="text-muted-foreground block text-sm">{c.description}</span>
              <span className="mt-2 flex flex-wrap gap-1">
                {c.rule.effects.map((e, i) => (
                  <Badge key={i} variant="outline">
                    {describeEffect(e)}
                  </Badge>
                ))}
              </span>
            </label>
          ))}
        </div>
        <Textarea placeholder="Why this choice? (optional)" value={rationale} onChange={(e) => setRationale(e.target.value)} aria-label="Your reasoning" />
      </CardContent>
      <CardFooter className="gap-2">
        <Button disabled={!choiceId || dashboard.busy} onClick={submit}>
          Lock in decision
        </Button>
        {revising && (
          <Button variant="ghost" onClick={onDone}>
            Cancel
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
