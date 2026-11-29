/**
 * Rule 6: no em dashes or hyphens in user facing copy. Prompts tell Claude this, and this
 * normalizer is a backstop applied to AI text before it is saved. URLs are left untouched.
 */
export const DASH_PATTERN = /[\u2014\u2013\u2012\u2010\u2011]|(?<=\p{L})-(?=\p{L})|\s-\s/u;

const URL = /https?:\/\/\S+/g;

function stripSegment(text: string): string {
  return text
    .replace(/\s*[\u2014\u2013]\s*/g, ", ") // em and en dashes used as punctuation
    .replace(/(\p{L})[\u2010\u2011-](?=\p{L})/gu, "$1 ") // hyphenated words: "first-time" -> "first time"
    .replace(/(\d)\s*[\u2012\u2013-]\s*(?=\d)/g, "$1 to ") // ranges: "20-200" -> "20 to 200"
    .replace(/\s[\u2012\u2010\u2011-]\s/g, ", ")
    .replace(/[\u2012\u2010\u2011]/g, " ")
    .replace(/ {2,}/g, " ")
    .replace(/ ,/g, ",");
}

export function stripDashes(text: string): string {
  let out = "";
  let last = 0;
  for (const m of text.matchAll(URL)) {
    out += stripSegment(text.slice(last, m.index)) + m[0];
    last = m.index! + m[0].length;
  }
  return (out + stripSegment(text.slice(last))).trim();
}
