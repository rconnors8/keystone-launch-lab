"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api/client";
import type { Mode } from "@/lib/state/venture-state";

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "guided", label: "Guided", hint: "Short lessons, mistakes explained" },
  { id: "sprint", label: "Sprint", hint: "Fast, the mentor drafts more" },
  { id: "hardcore", label: "Hardcore", hint: "Realistic odds, runway can hit zero" },
];

export function NewVentureForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [budget, setBudget] = useState("");
  const [mode, setMode] = useState<Mode>("guided");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const v = await api<{ id: string }>("/api/ventures", {
        body: { name, mode, budgetDollars: budget ? Math.round(Number(budget)) : null },
      });
      router.push(`/ventures/${v.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the venture");
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Product or venture name</Label>
        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Unnamed is fine for now" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="budget">Budget you could put in (USD, optional)</Label>
        <Input id="budget" inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^0-9]/g, ""))} placeholder="5000" />
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Mode</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {MODES.map((m) => (
            <label key={m.id} className={`cursor-pointer rounded-lg border p-3 text-sm ${mode === m.id ? "border-primary bg-accent" : ""}`}>
              <input type="radio" name="mode" value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} className="sr-only" />
              <span className="block font-medium">{m.label}</span>
              <span className="text-muted-foreground">{m.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p className="text-destructive text-sm">{error}</p>}
      <Button type="submit" disabled={pending || !name.trim()}>
        {pending ? "Creating" : "Create venture"}
      </Button>
    </form>
  );
}
