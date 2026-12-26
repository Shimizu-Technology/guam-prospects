import type { Found } from "./find";

/**
 * Everything the search can say. The rows show what's printed, so nothing here says what an item is, isn't,
 * or doesn't say. searches.check.mjs fails if the page ever says anything else.
 */
export const CANT_MATCH = "We couldn’t match that wording. Ask us.";
export const CANT_TELL = "We can’t tell from here. Ask us.";
export const PRODUCE_TOO = "We carry chilled fruits and vegetables too, but the list doesn’t show them.";

export const CLOSEST = "These come closest. Your question goes as you typed it.";
export const MORE = "More from the list";
export const items = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "item" : "items"}`;

export function heading({ kind, lines, facts }: Found): string {
  if (kind === "all") return items(lines.length);
  if (kind === "closest") return CLOSEST;
  if (kind === "service") return facts[0] ?? CANT_TELL;
  return kind === "unsure" ? CANT_TELL : CANT_MATCH;
}
