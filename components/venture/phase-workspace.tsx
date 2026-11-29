"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import { phaseMeta } from "@/lib/phases/catalog";
import type { PhaseContent } from "@/lib/phases/definition";
import { describeEffect } from "@/lib/phases/describe";
import type { PhaseId, PhaseStep } from "@/lib/state/venture-state";
import { cn } from "@/lib/utils";
import type { DashboardApi } from "./dashboard";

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
        const complete = done || i < idx;
        const active = !done && i === idx;
        return (
          <li
            key={s.id}
            data-testid={`step-${s.id}`}
            data-active={active}
            className={cn(
              "flex-1 rounded-md border px-3 py-2 text-center text-sm",
              active && "border-primary bg-accent text-accent-foreground font-medium",
              complete && "text-muted-foreground",
            )}
          >
            {i + 1}. {s.label}
          </li>
        );
      })}
    </ol>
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">
          Phase {phase}: {meta.title}
        </h2>
        {content.placeholder && <Badge variant="secondary">Placeholder</Badge>}
        {progress.status === "stale" && <Badge variant="warning">Out of date</Badge>}
      </div>
      <Stepper current={revising ? "decide" : progress.step} done={finished && !revising} />

      {finished && !revising ? (
        <PhaseSummary phase={phase} content={content} dashboard={dashboard} onRevise={() => setRevising(true)} onContinue={onContinue} />
      ) : revising || progress.step === "decide" ? (
        <DecideStep phase={phase} content={content} dashboard={dashboard} onDone={() => setRevising(false)} revising={revising} />
      ) : progress.step === "learn" ? (
        <LearnStep phase={phase} content={content} dashboard={dashboard} />
      ) : progress.step === "build" ? (
        <BuildStep
          // Remount when a new draft version arrives so the editor shows it.
          key={dashboard.view.state.deliverables.drafts[String(phase)]?.version ?? 0}
          phase={phase}
          content={content}
          dashboard={dashboard}
        />
      ) : (
        <ReactStep phase={phase} dashboard={dashboard} />
      )}
    </div>
  );
}

function LearnStep({ phase, content, dashboard }: { phase: PhaseId; content: PhaseContent; dashboard: DashboardApi }) {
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

function DecideStep({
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
    const next = await dashboard.decide(phase, choiceId, rationale.trim() || null);
    if (next) onDone();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{content.decide.prompt}</CardTitle>
        {revising && (
          <CardDescription>
            Changing this decision replays your numbers and marks later phases as out of date.
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div role="radiogroup" className="grid gap-3">
          {content.decide.choices.map((c) => (
            <label
              key={c.id}
              data-testid={`choice-${c.id}`}
              className={cn(
                "cursor-pointer rounded-lg border p-4",
                choiceId === c.id ? "border-primary bg-accent" : "hover:bg-muted",
              )}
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
                {c.rule.variance ? (
                  <Badge variant="outline" className="text-muted-foreground">
                    Results vary by up to {Math.round(c.rule.variance * 100)} percent
                  </Badge>
                ) : null}
              </span>
            </label>
          ))}
        </div>
        <Textarea
          placeholder="Why this choice? (optional)"
          value={rationale}
          onChange={(e) => setRationale(e.target.value)}
          aria-label="Your reasoning"
        />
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

type JobStatus = { id: string; status: "queued" | "running" | "succeeded" | "failed"; error: string | null };

function BuildStep({ phase, content, dashboard }: { phase: PhaseId; content: PhaseContent; dashboard: DashboardApi }) {
  const draft = dashboard.view.state.deliverables.drafts[String(phase)];
  const [text, setText] = useState(draft?.text ?? "");
  const [job, setJob] = useState<JobStatus | null>(null);
  const [jobError, setJobError] = useState<string | null>(null);
  const { refresh } = dashboard;

  // Poll the background job until it finishes, then reload the venture to pick up the draft.
  useEffect(() => {
    if (!job || job.status === "succeeded" || job.status === "failed") return;
    const t = setInterval(async () => {
      try {
        const next = await api<JobStatus>(`/api/jobs/${job.id}`);
        setJob(next);
        if (next.status === "succeeded") await refresh();
        if (next.status === "failed") setJobError(next.error ?? "The draft could not be generated.");
      } catch (e) {
        setJobError(e instanceof Error ? e.message : "Lost track of the draft job.");
        setJob(null);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [job, refresh]);

  async function generate() {
    setJobError(null);
    try {
      const res = await api<{ jobId: string; status: JobStatus["status"] }>(
        `/api/ventures/${dashboard.view.id}/phases/${phase}/start`,
        { body: {} },
      );
      setJob({ id: res.jobId, status: res.status, error: null });
    } catch (e) {
      setJobError(e instanceof Error ? e.message : "Could not start the draft.");
    }
  }

  const generating = job !== null && (job.status === "queued" || job.status === "running");
  const dirty = draft ? text.trim() !== draft.text : text.trim().length > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{content.build.title}</CardTitle>
        <CardDescription>{content.build.instructions}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {generating && (
          <p role="status" className="text-muted-foreground text-sm" data-testid="draft-progress">
            The mentor is drafting your note
          </p>
        )}
        {jobError && <p className="text-destructive text-sm">{jobError}</p>}
        <Textarea
          data-testid="draft-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder="Generate a draft, or write your own."
          disabled={generating}
        />
        {draft && (
          <p className="text-muted-foreground text-xs">
            Version {draft.version}. Nothing is final until you approve it.
          </p>
        )}
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <Button variant={draft ? "outline" : "default"} disabled={generating || dashboard.busy} onClick={generate}>
          {draft ? "Regenerate" : "Draft with the mentor"}
        </Button>
        <Button
          variant="outline"
          disabled={!dirty || generating || dashboard.busy}
          onClick={() => dashboard.act({ type: "save_draft", phase, text })}
        >
          Save edits
        </Button>
        <Button
          disabled={!draft || dirty || generating || dashboard.busy}
          onClick={() => dashboard.act({ type: "approve_draft", phase })}
        >
          Approve
        </Button>
      </CardFooter>
    </Card>
  );
}

function ReactStep({ phase, dashboard }: { phase: PhaseId; dashboard: DashboardApi }) {
  const decision = dashboard.view.state.decisions.find((d) => d.phase === phase);
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>What happened</CardTitle>
          <Badge variant="warning">Simulated</Badge>
        </div>
        <CardDescription>Your decision played out in the simulation. Score the phase to see how you did.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-wrap gap-2" data-testid="realized-effects">
          {decision?.effects.map((e, i) => (
            <li key={i}>
              <Badge variant="secondary">{describeEffect(e)}</Badge>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button disabled={dashboard.busy} onClick={() => dashboard.act({ type: "complete_phase", phase })}>
          Score this phase
        </Button>
      </CardFooter>
    </Card>
  );
}

function PhaseSummary({
  phase,
  content,
  dashboard,
  onRevise,
  onContinue,
}: {
  phase: PhaseId;
  content: PhaseContent;
  dashboard: DashboardApi;
  onRevise: () => void;
  onContinue: (p: PhaseId) => void;
}) {
  const { state } = dashboard.view;
  const score = state.scores.phases.find((s) => s.phase === phase);
  const decision = state.decisions.find((d) => d.phase === phase);
  const choice = content.decide.choices.find((c) => c.id === decision?.choiceId);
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
            ? "An earlier decision changed. Review this phase and lock in a decision again to refresh it."
            : "Scored by rules on your numbers, not by AI."}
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
        {choice && (
          <p className="text-sm">
            <span className="text-muted-foreground">Your decision: </span>
            {choice.label}
          </p>
        )}
        {draft && <blockquote className="border-l-2 pl-3 text-sm italic">{draft.text}</blockquote>}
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
