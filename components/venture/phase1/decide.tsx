"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatUsd } from "@/lib/format";
import { JOB_KINDS } from "@/lib/jobs/kinds";
import { ARCHETYPES } from "@/lib/phases/archetypes";
import type { Archetype } from "@/lib/state/venture-state";
import { cn } from "@/lib/utils";
import type { DashboardApi } from "../dashboard";
import { Fact } from "../fact";
import { ResearchButton, ResearchGate } from "../research-gate";

/** Phase 1 Decide step: research, then confirm or override the placement and pick a beachhead. */
function Phase1DecideBoard({ dashboard, revising, onDone }: { dashboard: DashboardApi; revising: boolean; onDone: () => void }) {
  const { state } = dashboard.view;
  // Only rendered once research exists (see Phase1Decide below).
  const proposal = state.industry.proposal!;
  const confirmed = state.industry;
  const [archetype, setArchetype] = useState<Archetype>(confirmed.archetype ?? proposal.archetype);
  const [overrides, setOverrides] = useState({ sector: "", industry: "", subindustry: "" });
  const [segmentId, setSegmentId] = useState<string | null>(confirmed.beachhead?.segmentId ?? proposal.segments[0]?.id ?? null);
  const [custom, setCustom] = useState({
    name: confirmed.beachhead && !confirmed.beachhead.segmentId ? confirmed.beachhead.name : "",
    description: confirmed.beachhead && !confirmed.beachhead.segmentId ? confirmed.beachhead.description : "",
  });
  const [rationale, setRationale] = useState("");


  const segment = proposal.segments.find((s) => s.id === segmentId);
  const beachhead = segment
    ? { segmentId: segment.id, name: segment.name, description: segment.description }
    : { segmentId: null, name: custom.name.trim(), description: custom.description.trim() };
  const canSubmit = beachhead.name.length >= 2 && beachhead.description.length >= 2;

  async function submit() {
    const o = Object.fromEntries(Object.entries(overrides).filter(([, v]) => v.trim())) as typeof overrides;
    const next = await dashboard.act({
      type: "confirm_industry",
      archetype,
      overrides: o,
      beachhead,
      rationale: rationale.trim() || null,
    });
    if (next) onDone();
  }

  const rows: [string, keyof typeof overrides | null, (typeof proposal)["sector"]][] = [
    ["Sector", "sector", proposal.sector],
    ["Industry", "industry", proposal.industry],
    ["Subindustry", "subindustry", proposal.subindustry],
    ["NAICS code", null, proposal.naicsCode],
  ];

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Where your idea fits</CardTitle>
          <CardDescription>Confirm the research or type your own label. Your labels are saved as your own, not as sourced facts.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm" data-testid="classification">
          {rows.map(([label, key, fact]) => (
            <div key={label} className="grid items-center gap-2 sm:grid-cols-[120px_1fr_200px]">
              <span className="text-muted-foreground">{label}</span>
              <Fact fact={fact} />
              {key && (
                <Input
                  aria-label={`Your own ${label.toLowerCase()}`}
                  placeholder="Override (optional)"
                  value={overrides[key]}
                  onChange={(e) => setOverrides((o) => ({ ...o, [key]: e.target.value }))}
                />
              )}
            </div>
          ))}
          <div className="grid items-center gap-2 sm:grid-cols-[120px_1fr]">
            <Label htmlFor="archetype" className="text-muted-foreground font-normal">
              Business type
            </Label>
            <select
              id="archetype"
              value={archetype}
              onChange={(e) => setArchetype(e.target.value as Archetype)}
              className="border-input h-9 w-fit rounded-md border bg-transparent px-3"
            >
              {ARCHETYPES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                  {a.id === proposal.archetype ? " (suggested)" : ""}
                </option>
              ))}
            </select>
          </div>
          <p className="text-muted-foreground text-xs">{proposal.archetypeRationale}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Market size, top down</CardTitle>
          <CardDescription>{proposal.topDown.method}</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-2 text-sm sm:grid-cols-[60px_1fr]" data-testid="top-down">
            <dt className="font-medium">TAM</dt>
            <dd><Fact fact={proposal.topDown.tamUsd} format={(v) => formatUsd(Number(v))} /></dd>
            <dt className="font-medium">SAM</dt>
            <dd><Fact fact={proposal.topDown.samUsd} format={(v) => formatUsd(Number(v))} /></dd>
            <dt className="font-medium">SOM</dt>
            <dd><Fact fact={proposal.topDown.somUsd} format={(v) => formatUsd(Number(v))} /></dd>
          </dl>
          {proposal.assumptions.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-medium">Assumptions</p>
              <ul className="text-muted-foreground list-disc pl-5 text-sm">
                {proposal.assumptions.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pick your beachhead</CardTitle>
          <CardDescription>The first segment you will win completely before expanding.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div role="radiogroup" className="grid gap-3">
            {proposal.segments.map((s) => (
              <label
                key={s.id}
                data-testid={`segment-${s.id}`}
                className={cn("cursor-pointer rounded-lg border p-4 text-sm", segmentId === s.id ? "border-primary bg-accent" : "hover:bg-muted")}
              >
                <input type="radio" name="segment" className="sr-only" checked={segmentId === s.id} onChange={() => setSegmentId(s.id)} />
                <span className="block font-medium">{s.name}</span>
                <span className="text-muted-foreground block">{s.description}</span>
                <span className="mt-1 block">
                  Reachable customers: <Fact fact={s.reachableCustomers} format={(v) => Number(v).toLocaleString("en-US")} />
                </span>
              </label>
            ))}
            <label className={cn("cursor-pointer rounded-lg border p-4 text-sm", segmentId === null ? "border-primary bg-accent" : "hover:bg-muted")}>
              <input type="radio" name="segment" className="sr-only" checked={segmentId === null} onChange={() => setSegmentId(null)} />
              <span className="block font-medium">My own segment</span>
              {segmentId === null && (
                <span className="mt-2 flex flex-col gap-2">
                  <Input placeholder="Segment name" value={custom.name} onChange={(e) => setCustom((c) => ({ ...c, name: e.target.value }))} />
                  <Textarea placeholder="Who exactly, and where" rows={2} value={custom.description} onChange={(e) => setCustom((c) => ({ ...c, description: e.target.value }))} />
                </span>
              )}
            </label>
          </div>
          <Textarea placeholder="Why this beachhead? (optional)" value={rationale} onChange={(e) => setRationale(e.target.value)} aria-label="Your reasoning" />
        </CardContent>
        <CardFooter className="flex flex-wrap gap-2">
          <Button onClick={submit} disabled={!canSubmit || dashboard.busy}>
            Confirm placement
          </Button>
          {revising ? (
            <Button variant="ghost" onClick={onDone}>
              Cancel
            </Button>
          ) : (
            <ResearchButton dashboard={dashboard} phase={1} kind={JOB_KINDS.industryResearch} label="Research again" variant="outline" />
          )}
          <Badge variant="outline" className="ml-auto">
            Researched {new Date(proposal.researchedAt).toLocaleDateString()}
          </Badge>
        </CardFooter>
      </Card>
    </div>
  );
}

/** Shows the research gate until results exist, then the form, remounted per research run. */
export function Phase1Decide(props: { dashboard: DashboardApi; revising: boolean; onDone: () => void }) {
  const { dashboard } = props;
  const proposal = dashboard.view.state.industry.proposal;
  if (!proposal) {
    return (
      <ResearchGate
        dashboard={dashboard}
        phase={1}
        kind={JOB_KINDS.industryResearch}
        title="Research your industry"
        description="We classify your idea and size its market from industry reports and public statistics."
        label="Research my industry"
      />
    );
  }
  return <Phase1DecideBoard key={proposal.researchedAt} {...props} />;
}
