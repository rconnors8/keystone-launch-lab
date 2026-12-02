import { Badge } from "@/components/ui/badge";
import { sourcedShare } from "@/lib/engine";
import { COMPETITOR_FACT_KEYS, type CompetitorCard as Card, type CompetitorFactKey } from "@/lib/state/venture-state";
import { Fact } from "../fact";

export const FACT_LABELS: Record<CompetitorFactKey, string> = {
  founded: "Founded",
  hq: "Headquarters",
  funding: "Funding",
  pricePoints: "Prices",
  positioning: "Positioning",
  channels: "Channels",
  adStyle: "Ad style",
  reviewLove: "Customers love",
  reviewHate: "Customers dislike",
  strengths: "Strengths",
  weaknesses: "Weaknesses",
};

const KIND_LABEL = { direct: "Direct", indirect: "Indirect", substitute: "Substitute" } as const;

export function CompetitorCardView({ card, compact = false }: { card: Card; compact?: boolean }) {
  const share = Math.round(sourcedShare([card]) * 100);
  const keys = compact ? (["positioning", "pricePoints", "weaknesses"] as const) : COMPETITOR_FACT_KEYS;
  return (
    <article className="bg-card flex flex-col gap-3 rounded-xl border p-4 text-sm" data-testid="competitor-card">
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold">{card.name}</h3>
        <Badge variant="secondary">{KIND_LABEL[card.kind]}</Badge>
        <Badge variant="outline" title="Share of facts on this card with a source">
          {share} percent sourced
        </Badge>
      </header>
      {card.website && (
        <p>
          <span className="text-muted-foreground">Website: </span>
          <Fact fact={card.website} />
        </p>
      )}
      <dl className="grid gap-x-3 gap-y-2 sm:grid-cols-[130px_1fr]">
        {keys
          .filter((k) => card.facts[k])
          .map((k) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{FACT_LABELS[k]}</dt>
              <dd>
                <Fact fact={card.facts[k]} />
              </dd>
            </div>
          ))}
      </dl>
    </article>
  );
}
