import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { SourcedNumber, SourcedText } from "@/lib/state/venture-state";

const hostOf = (url: string) => {
  try {
    return new URL(url).host.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** Renders a real world fact with its source link, or an Unverified badge with the reason. */
export function Fact({
  fact,
  format,
}: {
  fact: SourcedText | SourcedNumber | null | undefined;
  format?: (v: string | number) => string;
}) {
  if (!fact) return <span className="text-muted-foreground">Not researched</span>;
  const value = format ? format(fact.value) : String(fact.value);
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span>{value}</span>
      {fact.status === "sourced" ? (
        <a
          href={fact.sourceUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="text-primary inline-flex items-center gap-1 text-xs hover:underline"
          title={fact.sourceTitle ?? fact.sourceUrl}
          data-testid="fact-source"
        >
          {hostOf(fact.sourceUrl)}
          <ExternalLink className="size-3" aria-hidden />
        </a>
      ) : (
        <Badge variant="warning" title={fact.note ?? "No source"} data-testid="fact-unverified">
          Unverified
        </Badge>
      )}
    </span>
  );
}
