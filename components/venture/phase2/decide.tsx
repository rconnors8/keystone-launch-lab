"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sourcedShare } from "@/lib/engine";
import { JOB_KINDS } from "@/lib/jobs/kinds";
import type { DashboardApi } from "../dashboard";
import { ResearchButton, ResearchGate } from "../research-gate";
import { CompetitorCardView } from "./competitor-card";
import { PositioningMap, type MapPoint } from "./positioning-map";

/** Phase 2 Decide step: research, the positioning map, then the rival and the gap. */
function Phase2DecideBoard({ dashboard, revising, onDone }: { dashboard: DashboardApi; revising: boolean; onDone: () => void }) {
  const c = dashboard.view.state.competitors;
  const saved = c.positioningMap;
  const firstAxes = c.suggestedAxes[0];
  const [xAxis, setXAxis] = useState(saved?.xAxis ?? firstAxes?.x ?? "Price");
  const [yAxis, setYAxis] = useState(saved?.yAxis ?? firstAxes?.y ?? "Quality");
  const [self, setSelf] = useState(saved?.self ?? { x: 50, y: 50 });
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>(() => {
    const base = saved?.competitors ?? c.suggestedPositions;
    return Object.fromEntries(c.cards.map((card) => [card.id, base[card.id] ?? { x: 50, y: 50 }]));
  });
  const [rivalId, setRivalId] = useState<string | null>(c.chosenRivalId);
  const [gap, setGap] = useState(c.gap ?? "");
  const [rationale, setRationale] = useState("");
  const [showAll, setShowAll] = useState(false);


  const usingSuggested = !saved && firstAxes && xAxis === firstAxes.x && yAxis === firstAxes.y;
  const points: MapPoint[] = [
    ...c.cards
      .filter((card) => card.kind !== "substitute")
      .map((card) => ({
        id: card.id,
        label: card.name,
        ...positions[card.id]!,
        role: card.id === rivalId ? ("rival" as const) : ("other" as const),
      })),
    { id: "__self", label: dashboard.view.state.meta.name, ...self, role: "self" as const },
  ];
  const move = (id: string, x: number, y: number) =>
    id === "__self" ? setSelf({ x, y }) : setPositions((p) => ({ ...p, [id]: { x, y } }));

  const cards = showAll ? c.cards : c.cards.slice(0, 6);
  const canSubmit = rivalId !== null && gap.trim().length > 0 && xAxis.trim() && yAxis.trim();

  async function submit() {
    if (!rivalId) return;
    const next = await dashboard.act({
      type: "choose_rival",
      positioningMap: { xAxis: xAxis.trim(), yAxis: yAxis.trim(), self, competitors: positions },
      rivalId,
      gap,
      rationale: rationale.trim() || null,
    });
    if (next) onDone();
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>The field</CardTitle>
          <CardDescription>
            {c.cards.length} competitors found. {Math.round(sourcedShare(c.cards) * 100)} percent of facts have a source.
            Hover an Unverified badge to see why.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 lg:grid-cols-2">
          {cards.map((card) => (
            <CompetitorCardView key={card.id} card={card} compact={!showAll} />
          ))}
        </CardContent>
        <CardFooter className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setShowAll((s) => !s)}>
            {showAll ? "Show fewer details" : `Show all ${c.cards.length} with full details`}
          </Button>
          {!revising && (
            <ResearchButton dashboard={dashboard} phase={2} kind={JOB_KINDS.competitorResearch} label="Research again" variant="outline" />
          )}
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Positioning map</CardTitle>
          <CardDescription>
            Choose two axes your customer cares about, then drag the dots. You are the large dot.
            {usingSuggested && " Competitor positions start from an AI estimate based on the research; adjust them."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 xl:flex-row">
          <PositioningMap xAxis={xAxis} yAxis={yAxis} points={points} onMove={move} />
          <div className="flex min-w-[240px] flex-1 flex-col gap-3">
            {c.suggestedAxes.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Suggested axes</span>
                {c.suggestedAxes.map((a, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setXAxis(a.x);
                      setYAxis(a.y);
                    }}
                    className="hover:bg-muted rounded-md border p-2 text-left text-sm"
                  >
                    <span className="font-medium">
                      {a.x} by {a.y}
                    </span>
                    <span className="text-muted-foreground block text-xs">{a.why}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="x-axis">Across</Label>
                <Input id="x-axis" value={xAxis} onChange={(e) => setXAxis(e.target.value)} maxLength={60} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="y-axis">Up</Label>
                <Input id="y-axis" value={yAxis} onChange={(e) => setYAxis(e.target.value)} maxLength={60} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Choose the competitor to beat first</CardTitle>
          <CardDescription>And name the gap you will attack.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Rival">
            {c.cards
              .filter((card) => card.kind !== "substitute")
              .map((card) => (
                <button
                  key={card.id}
                  type="button"
                  role="radio"
                  aria-checked={rivalId === card.id}
                  data-testid={`rival-${card.id}`}
                  onClick={() => setRivalId(card.id)}
                  className={rivalId === card.id ? "border-destructive bg-destructive/10 rounded-md border px-3 py-1.5 text-sm" : "hover:bg-muted rounded-md border px-3 py-1.5 text-sm"}
                >
                  {card.name}
                  {card.kind === "indirect" && <Badge variant="outline" className="ml-2">Indirect</Badge>}
                </button>
              ))}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="gap">The gap you will attack</Label>
            <Textarea
              id="gap"
              rows={3}
              value={gap}
              onChange={(e) => setGap(e.target.value)}
              placeholder="What do customers want that this rival does badly or not at all?"
            />
          </div>
          <Textarea placeholder="Why this rival? (optional)" value={rationale} onChange={(e) => setRationale(e.target.value)} aria-label="Your reasoning" />
        </CardContent>
        <CardFooter className="gap-2">
          <Button disabled={!canSubmit || dashboard.busy} onClick={submit}>
            Lock in rival and gap
          </Button>
          {revising && (
            <Button variant="ghost" onClick={onDone}>
              Cancel
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}

/** Shows the research gate until results exist, then the form, remounted per research run. */
export function Phase2Decide(props: { dashboard: DashboardApi; revising: boolean; onDone: () => void }) {
  const { dashboard } = props;
  const c = dashboard.view.state.competitors;
  if (c.cards.length === 0) {
    return (
      <ResearchGate
        dashboard={dashboard}
        phase={2}
        kind={JOB_KINDS.competitorResearch}
        title="Research your competitors"
        description="We search the web for the real companies your customer would compare you to, with prices, channels, ad style and review themes."
        label="Find my competitors"
      />
    );
  }
  return <Phase2DecideBoard key={c.researchedAt ?? "none"} {...props} />;
}
