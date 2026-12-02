"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { JOB_KINDS } from "@/lib/jobs/kinds";
import type { PhaseContent } from "@/lib/phases/definition";
import type { DashboardApi } from "../dashboard";
import { DraftEditor } from "../steps/draft-editor";
import { useJob } from "../use-job";

/** Phase 0 Build step: clarifying questions, then the product brief. */
export function Phase0Build({ content, dashboard }: { content: PhaseContent; dashboard: DashboardApi }) {
  const questions = dashboard.view.state.idea.clarifyingQuestions;
  const answered = questions !== null && questions.every((q) => q.answer);
  const draft = dashboard.view.state.deliverables.drafts["0"];

  return (
    <div className="flex flex-col gap-4">
      {questions === null ? (
        <GetQuestions dashboard={dashboard} />
      ) : (
        <Questions key={questions.map((q) => q.answer ?? "").join("|")} dashboard={dashboard} />
      )}
      {answered && (
        <DraftEditor
          key={draft?.version ?? 0}
          phase={0}
          dashboard={dashboard}
          jobKind={JOB_KINDS.brief}
          title={content.build.title}
          instructions={content.build.instructions}
          rows={14}
        />
      )}
    </div>
  );
}

function GetQuestions({ dashboard }: { dashboard: DashboardApi }) {
  const { running, error, start } = useJob({
    ventureId: dashboard.view.id,
    phase: 0,
    kind: JOB_KINDS.clarify,
    initial: dashboard.activeJobs.find((j) => j.kind === JOB_KINDS.clarify) ?? null,
    onDone: dashboard.refresh,
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle>A few questions first</CardTitle>
        <CardDescription>The mentor only asks where your answer changes the simulation. At most five.</CardDescription>
      </CardHeader>
      <CardContent>
        {running && <p role="status" className="text-muted-foreground text-sm">Reading your idea</p>}
        {error && <p className="text-destructive text-sm">{error}</p>}
      </CardContent>
      <CardFooter>
        <Button onClick={start} disabled={running}>
          Get my questions
        </Button>
      </CardFooter>
    </Card>
  );
}

function Questions({ dashboard }: { dashboard: DashboardApi }) {
  const questions = dashboard.view.state.idea.clarifyingQuestions ?? [];
  const [answers, setAnswers] = useState<Record<string, string>>(
    Object.fromEntries(questions.map((q) => [q.id, q.answer ?? ""])),
  );
  const complete = questions.every((q) => answers[q.id]?.trim());
  const changed = questions.some((q) => (answers[q.id] ?? "") !== (q.answer ?? ""));

  if (questions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No questions needed</CardTitle>
          <CardDescription>Your intake was clear enough. On to the brief.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>The mentor asks</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {questions.map((q) => (
          <div key={q.id} className="flex flex-col gap-1.5">
            <label htmlFor={`answer-${q.id}`} className="text-sm font-medium">
              {q.question}
            </label>
            <p className="text-muted-foreground text-xs">{q.why}</p>
            <Textarea
              id={`answer-${q.id}`}
              data-testid={`answer-${q.id}`}
              rows={2}
              value={answers[q.id] ?? ""}
              onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
            />
          </div>
        ))}
      </CardContent>
      <CardFooter>
        <Button
          disabled={!complete || !changed || dashboard.busy}
          onClick={() => dashboard.act({ type: "answer_questions", answers })}
        >
          Save answers
        </Button>
      </CardFooter>
    </Card>
  );
}
