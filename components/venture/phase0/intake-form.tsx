"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SalesModelSchema } from "@/lib/state/venture-state";
import type { z } from "zod";
import type { DashboardApi } from "../dashboard";

type SalesModel = z.infer<typeof SalesModelSchema>;

const SALES_MODELS: { id: SalesModel; label: string }[] = [
  { id: "one_time", label: "Sold once" },
  { id: "subscription", label: "Subscription" },
  { id: "usage", label: "Pay per use" },
  { id: "marketplace_fee", label: "A cut of each sale" },
  { id: "unsure", label: "Not sure yet" },
];

const toDollars = (cents: number | null) => (cents === null ? "" : String(cents / 100));
const parseDollars = (v: string) => (v.trim() === "" ? null : Number(v));

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
    </div>
  );
}

/** Phase 0 Decide step: the founder describes the idea. */
export function IntakeForm({ dashboard, revising, onDone }: { dashboard: DashboardApi; revising: boolean; onDone: () => void }) {
  const idea = dashboard.view.state.idea;
  const [f, setF] = useState({
    productName: idea.productName === "unnamed" ? "" : idea.productName,
    oneLiner: idea.oneLiner,
    description: idea.description,
    targetBuyer: idea.targetBuyer,
    roughPrice: toDollars(idea.roughPriceCents),
    salesModel: idea.salesModel,
    location: idea.location,
    budget: toDollars(idea.budgetCents),
    founderBackground: idea.founderBackground,
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value }));
  const money = (k: "roughPrice" | "budget") => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((prev) => ({ ...prev, [k]: e.target.value.replace(/[^0-9.]/g, "") }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = await dashboard.act({
      type: "submit_intake",
      intake: {
        productName: f.productName.trim() || "unnamed",
        oneLiner: f.oneLiner,
        description: f.description,
        targetBuyer: f.targetBuyer,
        roughPriceDollars: parseDollars(f.roughPrice),
        salesModel: f.salesModel,
        location: f.location,
        budgetDollars: parseDollars(f.budget),
        founderBackground: f.founderBackground,
      },
    });
    if (next) onDone();
  }

  return (
    <Card>
      <form onSubmit={submit} className="contents">
        <CardHeader>
          <CardTitle>Tell us about your idea</CardTitle>
          <CardDescription>
            {revising
              ? "Changing your intake marks later phases as out of date."
              : "Write what you believe today. You can change any of it later."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Field id="productName" label="Product name" hint="Unnamed is fine for now">
            <Input id="productName" value={f.productName} onChange={set("productName")} maxLength={80} />
          </Field>
          <Field id="salesModel" label="How is it sold?">
            <select
              id="salesModel"
              value={f.salesModel}
              onChange={set("salesModel")}
              className="border-input h-9 rounded-md border bg-transparent px-3 text-sm"
            >
              {SALES_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field id="oneLiner" label="One sentence description" hint="What it is and who it is for">
              <Input id="oneLiner" value={f.oneLiner} onChange={set("oneLiner")} required minLength={10} maxLength={200} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field id="description" label="Longer description" hint="The problem, how it works, why now">
              <Textarea id="description" value={f.description} onChange={set("description")} rows={4} maxLength={4000} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field id="targetBuyer" label="Who do you think buys it?">
              <Input id="targetBuyer" value={f.targetBuyer} onChange={set("targetBuyer")} required minLength={3} maxLength={300} />
            </Field>
          </div>
          <Field id="roughPrice" label="Rough price (USD)">
            <Input id="roughPrice" inputMode="decimal" value={f.roughPrice} onChange={money("roughPrice")} placeholder="49" />
          </Field>
          <Field id="location" label="Where are you based?">
            <Input id="location" value={f.location} onChange={set("location")} maxLength={120} />
          </Field>
          <Field id="budget" label="Budget you could put in (USD)" hint="Becomes your starting cash">
            <Input id="budget" inputMode="decimal" value={f.budget} onChange={money("budget")} placeholder="5000" />
          </Field>
          <Field id="founderBackground" label="Your background">
            <Input id="founderBackground" value={f.founderBackground} onChange={set("founderBackground")} maxLength={1000} />
          </Field>
        </CardContent>
        <CardFooter className="gap-2">
          <Button type="submit" disabled={dashboard.busy}>
            Save my idea
          </Button>
          {revising && (
            <Button type="button" variant="ghost" onClick={onDone}>
              Cancel
            </Button>
          )}
        </CardFooter>
      </form>
    </Card>
  );
}
