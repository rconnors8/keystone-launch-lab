import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { listVentures } from "@/lib/db/queries";
import { phaseMeta } from "@/lib/phases/catalog";
import type { PhaseId } from "@/lib/state/venture-state";
import { requireUser } from "@/lib/supabase/server";
import { NewVentureForm } from "./new-venture-form";

async function VenturesPageContent() {
  const user = await requireUser();
  const ventures = await listVentures(user.id);
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-8 px-4 py-10 md:grid-cols-[1fr_380px]">
      <section className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold">My ventures</h1>
        {ventures.length === 0 && <p className="text-muted-foreground">No ventures yet. Start one to begin the simulation.</p>}
        <ul className="flex flex-col gap-3">
          {ventures.map((v) => (
            <li key={v.id}>
              <Link href={`/ventures/${v.id}`} className="hover:bg-accent flex items-center justify-between rounded-lg border bg-card p-4">
                <div>
                  <p className="font-medium">{v.name}</p>
                  <p className="text-muted-foreground text-sm">
                    Phase {v.currentPhase}: {phaseMeta(v.currentPhase as PhaseId).title}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Badge variant="outline" className="capitalize">{v.mode}</Badge>
                  <Badge variant={v.status === "ended" ? "destructive" : "secondary"} className="capitalize">{v.status}</Badge>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Card>
        <CardHeader>
          <CardTitle>New venture</CardTitle>
          <CardDescription>Name it and pick a mode. You describe the idea in the first phase.</CardDescription>
        </CardHeader>
        <CardContent>
          <NewVentureForm />
        </CardContent>
      </Card>
    </div>
  );
}

export default function VenturesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <VenturesPageContent />
    </Suspense>
  );
}
