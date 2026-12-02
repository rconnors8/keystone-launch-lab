"use client";

import Link from "next/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney } from "@/lib/format";
import { phaseMeta } from "@/lib/phases/catalog";
import type { PhaseContent } from "@/lib/phases/definition";
import type { PhaseId, PhaseStep } from "@/lib/state/venture-state";
import { cn } from "@/lib/utils";
import type { DashboardApi } from "./dashboard";
import { IntakeForm } from "./phase0/intake-form";
import { Phase0Build } from "./phase0/build";
import { Phase1Build } from "./phase1/build";
import { Phase1Decide } from "./phase1/decide";
import { Phase2Build } from "./phase2/build";
import { Phase2Decide } from "./phase2/decide";
import { ChoiceDecide } from "./steps/choice-decide";
import { LearnStep } from "./steps/learn-step";
import { ReactStep } from "./steps/react-step";

const STEPS: { id: PhaseStep; label: string }[] = [
  { id: "learn", label: "Learn" },
  { id: "decide", label: "Decide" },
  { id: "build", label: "Build" },
  { id: "react", label: "React" },
];

function Stepper({ current, done }: { current: PhaseStep; done: boolean }) {
  const idx = STEPS.findIndex((s) => s.id === current);
  return (
    <ol className="flex gap-2" aria-label="Phase steps">
      {STEPS.map((s, i) => {
        const active = !done && i === idx;
        return (
          <li
            key={s.id}
            data-testid={`step-${s.id}`}
            data-active={active}
            className={cn(
              "flex-1 rounded-md border px-3 py-2 text-center text-sm",
              active && "border-primary bg-accent text-accent-foreground font-medium",
              (done || i < idx) && "text-muted-foreground",
            )}
          >
            {i + 1}. {s.label}
          </li>
        );
      })}
    </ol>
  );
}

type StepProps = { phase: PhaseId; content: PhaseContent; dashboard: DashboardApi; revising: boolean; onDone: () => void };

function DecideFor(props: StepProps) {
  if (props.phase === 0) return <IntakeForm dashboard={props.dashboard} revising={props.revising} onDone={props.onDone} />;
  if (props.phase === 1) return <Phase1Decide dashboard={props.dashboard} revising={props.revising} onDone={props.onDone} />;
  if (props.phase === 2) return <Phase2Decide dashboard={props.dashboard} revising={props.revising} onDone={props.onDone} />;
  return <ChoiceDecide {...props} />;
}

function BuildFor({ phase, content, dashboard }: StepProps) {
  if (phase === 0) return <Phase0Build content={content} dashboard={dashboard} />;
  if (phase === 1) return <Phase1Build content={content} dashboard={dashboard} />;
  if (phase === 2) return <Phase2Build content={content} dashboard={dashboard} />;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{content.build.title}</CardTitle>
        <CardDescription>This build step arrives in a later milestone.</CardDescription>
      </CardHeader>
    </Card>
  );
}

export function PhaseWorkspace({
  phase,
  content,
  dashboard,
  onContinue,
}: {
  phase: PhaseId;
  content: PhaseContent | null;
  dashboard: DashboardApi;
  onContinue: (p: PhaseId) => void;
}) {
  const meta = phaseMeta(phase);
  const progress = dashboard.view.state.progress.phases[phase]!;
  const [revising, setRevising] = useState(false);

  if (!content) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>
            Phase {phase}: {meta.title}
          </CardTitle>
          <CardDescription>This phase is not built yet. It arrives in a later milestone.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const finished = progress.status === "done" || progress.status === "stale";
  const props: StepProps = { phase, content, dashboard, revising, onDone: () => setRevising(false) };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">
          Phase {phase}: {meta.title}
        </h2>
        {progress.status === "stale" && <Badge variant="warning">Out of date</Badge>}
      </div>
      <Stepper current={revising ? "decide" : progress.step} done={finished && !revising} />

      {finished && !revising ? (
        <PhaseSummary phase={phase} dashboard={dashboard} onRevise={() => setRevising(true)} onContinue={onContinue} />
      ) : revising || progress.step === "decide" ? (
        <DecideFor {...props} />
      ) : progress.step === "learn" ? (
        <LearnStep phase={phase} content={content} dashboard={dashboard} />
      ) : progress.step === "build" ? (
        <BuildFor {...props} />
      ) : (
        <ReactStep phase={phase} content={content} dashboard={dashboard} />
      )}
    </div>
  );
}

function PhaseDetails({ phase, dashboard }: { phase: PhaseId; dashboard: DashboardApi }) {
  const { state } = dashboard.view;
  if (phase === 0) {
    return (
      <p className="text-sm">
        <span className="text-muted-foreground">Your idea: </span>
        {state.idea.oneLiner}
      </p>
    );
  }
  if (phase === 1) {
    return (
      <div className="flex flex-col gap-1 text-sm">
        <p>
          <span className="text-muted-foreground">Industry: </span>
          {state.industry.industry?.value} ({state.industry.archetype?.replace(/_/g, " ")})
        </p>
        <p>
          <span className="text-muted-foreground">Beachhead: </span>
          {state.industry.beachhead?.name}
        </p>
      </div>
    );
  }
  if (phase === 2) {
    const rival = state.competitors.cards.find((c) => c.id === state.competitors.chosenRivalId);
    return (
      <div className="flex flex-col gap-1 text-sm">
        <p>
          <span className="text-muted-foreground">Rival to beat: </span>
          {rival?.name}
        </p>
        <p>
          <span className="text-muted-foreground">Gap: </span>
          {state.competitors.gap}
        </p>
        <Link href={`/ventures/${dashboard.view.id}/battlecard`} className="text-primary hover:underline" target="_blank">
          Open the battlecard
        </Link>
      </div>
    );
  }
  return null;
}

function PhaseSummary({
  phase,
  dashboard,
  onRevise,
  onContinue,
}: {
  phase: PhaseId;
  dashboard: DashboardApi;
  onRevise: () => void;
  onContinue: (p: PhaseId) => void;
}) {
  const { state } = dashboard.view;
  const score = state.scores.phases.find((s) => s.phase === phase);
  const draft = state.deliverables.drafts[String(phase)];
  const nextPhase = phase < 12 ? ((phase + 1) as PhaseId) : null;
  const stale = state.progress.phases[phase]!.status === "stale";

  return (
    <Card data-testid="phase-summary">
      <CardHeader>
        <CardTitle>
          Phase score: <span data-testid="phase-score">{score?.score ?? "none"}</span>
        </CardTitle>
        <CardDescription>
          {stale
            ? "An earlier decision changed. Review this phase and lock in your decision again to refresh it."
            : "Scored by rules on your work, not by AI."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {score && (
          <ul className="list-disc pl-5 text-sm" data-testid="phase-feedback">
            {score.feedback.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
        )}
        <PhaseDetails phase={phase} dashboard={dashboard} />
        {phase === 0 && state.resources.cashCents > 0 && (
          <p className="text-muted-foreground text-xs">Starting cash: {formatMoney(state.meta.initialResources.cashCents)}</p>
        )}
        {draft && <blockquote className="max-h-64 overflow-auto border-l-2 pl-3 text-sm whitespace-pre-wrap">{draft.text}</blockquote>}
      </CardContent>
      <CardFooter className="gap-2">
        {nextPhase !== null && state.progress.phases[nextPhase]!.status !== "locked" && (
          <Button onClick={() => onContinue(nextPhase)}>Continue to phase {nextPhase}</Button>
        )}
        <Button variant="outline" disabled={dashboard.busy || state.meta.status === "ended"} onClick={onRevise}>
          Change this decision
        </Button>
      </CardFooter>
    </Card>
  );
}
