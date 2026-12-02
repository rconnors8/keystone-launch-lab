import { formatMoney } from "@/lib/format";
import type { Effect } from "@/lib/state/venture-state";

/** Plain language for an effect. User facing: no hyphens or em dashes. */
export function describeEffect(e: Effect): string {
  switch (e.kind) {
    case "cash":
      return e.deltaCents >= 0 ? `Cash up ${formatMoney(e.deltaCents)}` : `Cash down ${formatMoney(-e.deltaCents)}`;
    case "burn":
      return e.deltaCents >= 0
        ? `Burn up ${formatMoney(e.deltaCents)} a month`
        : `Burn down ${formatMoney(-e.deltaCents)} a month`;
    case "reputation":
      return e.delta >= 0 ? `Reputation up ${e.delta}` : `Reputation down ${-e.delta}`;
    case "morale":
      return e.delta >= 0 ? `Morale up ${e.delta}` : `Morale down ${-e.delta}`;
    case "simWeeks":
      return `${e.delta} ${e.delta === 1 ? "week" : "weeks"} pass`;
  }
}
