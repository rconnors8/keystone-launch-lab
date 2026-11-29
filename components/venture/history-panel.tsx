"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export type SnapshotItem = { id: string; phase: number; reason: string; createdAt: string };

const REASON_LABEL: Record<string, string> = {
  created: "Venture created",
  phase_completed: "Finished phase",
  rewind: "Rewound to here",
};

export function HistoryPanel({
  snapshots,
  busy,
  onRewind,
}: {
  snapshots: SnapshotItem[];
  busy: boolean;
  onRewind: (id: string) => void;
}) {
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-sm">History</CardTitle>
        <CardDescription className="text-xs">Saved after every phase. Rewind to try another path.</CardDescription>
      </CardHeader>
      <CardContent className="px-4">
        <ul className="flex flex-col gap-2 text-sm" data-testid="history">
          {snapshots.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-2">
              <span>
                {REASON_LABEL[s.reason] ?? s.reason}
                {s.reason === "phase_completed" ? ` ${s.phase}` : ""}
                <span className="text-muted-foreground block text-xs">
                  {new Date(s.createdAt).toLocaleString()}
                </span>
              </span>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => onRewind(s.id)}>
                Rewind
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
