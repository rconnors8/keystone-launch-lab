/**
 * Rule 6: no em dashes or hyphens in user facing copy. Prompts tell Claude this, and this
 * normalizer is a backstop applied to AI text before it is shown or saved.
 */
export const DASH_PATTERN = /[—–‒‐‑-]/;

export function stripDashes(text: string): string {
  return text
    .replace(/\s*[—–]\s*/g, ", ") // em and en dashes used as punctuation
    .replace(/(\w)[‐‑-](?=\w)/g, "$1 ") // hyphenated words: "first-time" -> "first time"
    .replace(/[‒‐‑-]/g, " ")
    .replace(/ {2,}/g, " ")
    .replace(/ ,/g, ",")
    .trim();
}
