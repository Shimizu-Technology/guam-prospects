import type { Found, OrderPart } from "./find";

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

/** A few of a buyer's words, to name a part of an order in a sentence. The heading has all of them. */
const short = (name: string) => (name.length > 40 ? `“${[...name].slice(0, 38).join("")}…”` : name);
const listed = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** What a part of an order that isn't just a count of lines says under its heading. */
export function partSays({ kind, lines, carried }: OrderPart): string {
  if (carried) return "We read this as left out too. It goes with your question.";
  if (kind === "note") return "It goes with your question.";
  if (kind === "produce") return "Chilled produce isn’t on this list. It goes with your question.";
  if (kind === "unsure" && lines.length === 0) return "We can’t tell from here. It goes with your question.";
  if (lines.length === 0) return "Not found by that name. It goes with your question.";
  return kind === "closest" ? "These come closest." : items(lines.length);
}

/** Over a whole order: what there are lines for, and what there aren't. */
function order(parts: OrderPart[]): string {
  const asked = parts.filter((p) => p.kind !== "note");
  const got = asked.filter((p) => p.lines.length > 0);
  const missing = asked.filter((p) => p.lines.length === 0);
  if (got.length === 0 && asked.every((p) => p.kind === "produce")) return PRODUCE_TOO;
  const [only] = asked;
  if (only && asked.length === 1) return only.kind === "closest" ? CLOSEST : only.lines.length > 0 ? items(only.lines.length) : only.kind === "produce" ? PRODUCE_TOO : CANT_MATCH;
  const both = asked.length === 2 ? "both" : `all ${asked.length}`;
  if (missing.length === 0) return `Lines for ${both}, in the order you typed them.`;
  const one = got.length === 1 && got[0]?.kind === "all" && !/\d/.test(got[0].name) && got[0].name.length < 30 ? got[0] : null;
  const have = one ? `${one.lines.length.toLocaleString("en-US")} ${one.name} ${one.lines.length === 1 ? "line" : "lines"}. ` : got.length > 0 ? `Lines for ${got.length} of ${asked.length}. ` : "";
  const none = missing.length > 4 ? `Nothing here for ${missing.length} of them, named below.` : `Nothing here for ${listed(missing.map((p) => short(p.name)))}.`;
  return `${have}${none} Ask about ${both}.`;
}

/** What the list says about the thing that was asked for. */
export function heading({ kind, lines, parts, produce }: Found): string {
  if (kind === "order") return parts.some((p) => p.kind === "unsure") ? CANT_TELL : order(parts);
  if (kind === "all") return items(lines.length);
  if (kind === "closest") return CLOSEST;
  if (kind === "none") return produce ? PRODUCE_TOO : CANT_MATCH;
  return CANT_TELL;
}
