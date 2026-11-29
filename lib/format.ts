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
