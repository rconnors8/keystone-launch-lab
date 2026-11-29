import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatMoney, formatRunway } from "@/lib/format";
import type { VentureState } from "@/lib/state/venture-state";

export function ResourcePanel({ state }: { state: VentureState }) {
  const r = state.resources;
  const lowRunway = r.runwayMonths !== null && r.runwayMonths < 3;
  const rows: [string, string, string][] = [
    ["Cash", formatMoney(r.cashCents), "cash"],
    ["Burn", `${formatMoney(r.monthlyBurnCents)} a month`, "burn"],
    ["Runway", formatRunway(r.runwayMonths), "runway"],
    ["Week", String(r.simWeek), "week"],
    ["Reputation", `${Math.round(r.reputation)} of 100`, "reputation"],
    ["Morale", `${Math.round(r.morale)} of 100`, "morale"],
  ];
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="flex items-center justify-between px-4">
        <CardTitle className="text-sm">Resources</CardTitle>
        <Badge variant="warning" title="These numbers come from the simulation, not the real world.">
          Simulated
        </Badge>
      </CardHeader>
      <CardContent className="px-4">
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
          {rows.map(([label, value, id]) => (
            <div key={id} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd
                data-testid={`resource-${id}`}
                className={id === "runway" && lowRunway ? "text-destructive text-right font-medium" : "text-right font-medium"}
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {state.decisions.length === 0 && r.cashCents === state.meta.initialResources.cashCents && (
          <p className="text-muted-foreground mt-3 text-xs">
            Starting cash is your stated budget, or an assumed default for your business type if you gave none.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
