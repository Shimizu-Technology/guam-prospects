import type { Found } from "./find";

/**
 * Everything the search can say. The rows show what's printed, so nothing here says what an item is, isn't,
 * or doesn't say. searches.check.mjs fails if the page ever says anything else.
 */
export const CANT_MATCH = "We couldn’t match that wording. Ask us.";
export const CANT_TELL = "We can’t tell from here. Ask us.";
export const PRODUCE_TOO = "We carry chilled fruits and vegetables too, but the list doesn’t show them.";

export const matches = (n: number, typed: string) => `${n.toLocaleString("en-US")} ${n === 1 ? "match" : "matches"} for “${typed}”`;
export const closest = (typed: string) => `Closest matches for “${typed}”`;

export function heading({ kind, lines, facts }: Found, typed: string): string {
  if (kind === "match") return matches(lines.length, typed);
  if (kind === "closest") return closest(typed);
  if (kind === "service") return facts[0] ?? CANT_TELL;
  return kind === "unsure" ? CANT_TELL : CANT_MATCH;
}
