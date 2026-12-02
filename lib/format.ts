/** Shared display formatting. User facing strings: no hyphens or em dashes. */

export function formatMoney(cents: number): string {
  const dollars = cents / 100;
  const sign = dollars < 0 ? "minus " : "";
  return `${sign}$${Math.abs(dollars).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
}

export function formatRunway(months: number | null): string {
  if (months === null) return "unlimited";
  if (months === 1) return "1 month";
  return `${months} months`;
}

/** Whole US dollars with compact suffixes for big market sizes: $1.2B, $35M, $12,000. */
export function formatUsd(dollars: number): string {
  const abs = Math.abs(dollars);
  if (abs >= 1e9) return `$${(dollars / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
  if (abs >= 1e6) return `$${(dollars / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  return `$${Math.round(dollars).toLocaleString("en-US")}`;
}
