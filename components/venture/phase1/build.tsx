"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { bottomUpMarketCents } from "@/lib/engine";
import { formatMoney, formatUsd } from "@/lib/format";
import { JOB_KINDS } from "@/lib/jobs/kinds";
import type { PhaseContent } from "@/lib/phases/definition";
import type { DashboardApi } from "../dashboard";
import { Fact } from "../fact";
import { DraftEditor } from "../steps/draft-editor";

/** Phase 1 Build step: the market sizing sheet, then the summary draft. */
export function Phase1Build({ content, dashboard }: { content: PhaseContent; dashboard: DashboardApi }) {
  const { state } = dashboard.view;
  const size = state.industry.marketSize;
  const bu = state.industry.bottomUp;
  const [price, setPrice] = useState(bu ? String(bu.priceCents / 100) : "");
  const [reach, setReach] = useState(bu ? String(bu.reachableCustomers) : "");
  const total = bottomUpMarketCents(state);
  const changed = bu ? Number(price) * 100 !== bu.priceCents || Number(reach) !== bu.reachableCustomers : true;
  const draft = state.deliverables.drafts["1"];

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Market sizing sheet</CardTitle>
          <CardDescription>
            Beachhead: <span className="text-foreground font-medium">{state.industry.beachhead?.name}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-medium">Top down</p>
            {size && (
              <dl className="grid grid-cols-[60px_1fr] gap-2 text-sm">
                <dt>TAM</dt>
                <dd><Fact fact={size.tam} format={(v) => formatUsd(Number(v))} /></dd>
                <dt>SAM</dt>
                <dd><Fact fact={size.sam} format={(v) => formatUsd(Number(v))} /></dd>
                <dt>SOM</dt>
                <dd><Fact fact={size.som} format={(v) => formatUsd(Number(v))} /></dd>
              </dl>
            )}
          </div>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <p className="text-sm font-medium">Bottom up</p>
              <Badge variant="outline">Your assumptions</Badge>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="bu-price">Price per customer per year (USD)</Label>
                <Input id="bu-price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ""))} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="bu-reach">Reachable customers</Label>
                <Input id="bu-reach" inputMode="numeric" value={reach} onChange={(e) => setReach(e.target.value.replace(/[^0-9]/g, ""))} />
              </div>
            </div>
            <p className="text-sm" data-testid="bottom-up-total">
              {total === null ? "Set both numbers to see your bottom up market." : <>Bottom up market: <strong>{formatMoney(total)}</strong> a year</>}
            </p>
          </div>
        </CardContent>
        <CardFooter>
          <Button
            variant="outline"
            disabled={!changed || price === "" || reach === "" || dashboard.busy}
            onClick={() => dashboard.act({ type: "set_bottom_up", priceDollars: Number(price), reachableCustomers: Number(reach) })}
          >
            Update bottom up
          </Button>
        </CardFooter>
      </Card>
      <DraftEditor
        key={draft?.version ?? 0}
        phase={1}
        dashboard={dashboard}
        jobKind={JOB_KINDS.sizingSummary}
        title="Market sizing summary"
        instructions={content.build.instructions}
        rows={8}
      />
    </div>
  );
}
