import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageLoading } from "@/components/page-loading";
import { Badge } from "@/components/ui/badge";
import { CompetitorCardView } from "@/components/venture/phase2/competitor-card";
import { StaticMap } from "@/components/venture/phase2/static-map";
import { sourcedShare } from "@/lib/engine";
import { requireUser } from "@/lib/supabase/server";
import { loadVenture, NotFoundError } from "@/lib/ventures/service";

/** The competitor battlecard deliverable: cards, sources, map, gap and the approved write up. */
async function BattlecardContent(props: PageProps<"/ventures/[id]/battlecard">) {
  const user = await requireUser();
  const { id } = await props.params;
  let state;
  try {
    state = (await loadVenture(user.id, id)).state;
  } catch (e) {
    if (e instanceof NotFoundError) notFound();
    throw e;
  }
  const c = state.competitors;
  if (c.cards.length === 0) notFound();
  const rival = c.cards.find((x) => x.id === c.chosenRivalId);
  const draft = state.deliverables.drafts["2"];
  const map = c.positioningMap;

  return (
    <article className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 print:py-0">
      <header className="flex flex-col gap-2">
        <p className="text-muted-foreground text-sm">Competitor battlecard</p>
        <h1 className="text-3xl font-semibold">{state.meta.name}</h1>
        <p className="text-muted-foreground text-sm">
          Researched {c.researchedAt ? new Date(c.researchedAt).toLocaleDateString() : "not yet"}.{" "}
          {Math.round(sourcedShare(c.cards) * 100)} percent of facts link to a source; the rest are marked Unverified.
        </p>
        {draft && !draft.approved && <Badge variant="warning">Draft, not approved yet</Badge>}
      </header>

      {(rival || c.gap) && (
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border p-4">
            <p className="text-muted-foreground text-sm">Rival to beat first</p>
            <p className="text-lg font-semibold">{rival?.name ?? "Not chosen"}</p>
          </div>
          <div className="rounded-xl border p-4">
            <p className="text-muted-foreground text-sm">The gap we attack</p>
            <p>{c.gap ?? "Not chosen"}</p>
          </div>
        </section>
      )}

      {map && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">Positioning map</h2>
          <StaticMap
            xAxis={map.xAxis}
            yAxis={map.yAxis}
            points={[
              ...c.cards
                .filter((x) => x.kind !== "substitute" && map.competitors[x.id])
                .map((x) => ({ id: x.id, label: x.name, ...map.competitors[x.id]!, role: x.id === c.chosenRivalId ? ("rival" as const) : ("other" as const) })),
              { id: "__self", label: state.meta.name, ...map.self, role: "self" as const },
            ]}
          />
        </section>
      )}

      {draft && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">Battlecard</h2>
          <div className="rounded-xl border p-4 text-sm leading-relaxed whitespace-pre-wrap" data-testid="battlecard-text">
            {draft.text}
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold">Competitors</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {c.cards.map((card) => (
            <CompetitorCardView key={card.id} card={card} />
          ))}
        </div>
      </section>

      <footer className="text-muted-foreground border-t pt-4 text-xs">
        Competitor names appear here only as factual references for research. Keystone Launch Lab is an educational
        simulation, not legal, financial or investment advice.
      </footer>
    </article>
  );
}

export default function BattlecardPage(props: PageProps<"/ventures/[id]/battlecard">) {
  return (
    <Suspense fallback={<PageLoading />}>
      <BattlecardContent {...props} />
    </Suspense>
  );
}
