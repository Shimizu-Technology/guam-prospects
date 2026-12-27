import type { Found, Gone, OrderPart } from "./find";

/**
 * Everything the search can say. The rows show what's printed, so nothing here says what an item is, isn't,
 * or doesn't say. searches.check.mjs fails if the page ever says anything else.
 */
export const CANT_MATCH = "We couldn’t find that on our list.";
export const CANT_TELL = "We can’t tell from here.";
export const PRODUCE_TOO = "We carry chilled fruits and vegetables too, but the list doesn’t show them.";

export const CLOSEST = "These are the closest we found. We’ll get your question exactly as you typed it.";
/** The sentence has words in it that aren't plain searching or ordering, so nothing's shown until they ask for it. */
export const MISREAD = "We may have read that wrong, so we haven’t guessed.";
export const SHOW_IT = "Show what we matched";
export const MORE = "More from the list";
export const items = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "item" : "items"}`;

/** Over the whole list, the way their own page puts it. */
export const WHOLE_LIST = (n: number) => `${items(n)} we may carry, in the order we print them.`;

/** A few of a buyer's words, to name a part of an order in a sentence. The heading has all of them. */
const short = (name: string) => (name.length > 40 ? `“${[...name].slice(0, 38).join("")}…”` : name);
const listed = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** What the lines don't answer, when more than one thing was asked for and the search only found its way to some of it. */
export const missedSays = (missed: string[]) => `We matched only part of that. Not matched: ${listed(missed.map(short))}.`;
/** What they said no to. It isn't something they're ordering, so it's a line under the heading and never one of its own. */
export const leftOutSays = (out: string[]) => `Left out: ${listed(out.map((text) => `“${[...text].length > 60 ? `${[...text].slice(0, 58).join("")}…` : text}”`))}.`;

/** The list has it, and all of it is what they said no to. */
export const goneSays = ({ name, brand }: Gone) => (brand ? `The ${short(name)} on our list ${/[^s]s$/.test(name) ? "are" : "is"} all ${brand}. Ask us about others.` : "Everything we list for that is what you left out. Ask us about others.");
/** The brand they don't want isn't one of ours. */
export const unlistedSays = (brands: string[]) => `We don’t see ${brands.length < 2 ? brands.join("") : `${brands.slice(0, -1).join(", ")} or ${brands.at(-1)}`} on our list.`;

/** What a part of an order that isn't just a count of lines says under its heading. */
export function partSays({ kind, lines, missed, gone }: OrderPart): string {
  if (gone) return goneSays(gone);
  if (missed) return missedSays(missed);
  if (kind === "note") return "It goes with your question.";
  if (kind === "produce") return "Chilled produce isn’t on this list. It goes with your question.";
  if (kind === "unsure" && lines.length === 0) return "We can’t tell from here. It goes with your question.";
  if (lines.length === 0) return "Not on our list by that name. It goes with your question.";
  return kind === "closest" ? "These come closest." : items(lines.length);
}

const ALWAYS_MANY = /(?:ss|us|is)$|^(?:fries|greens|oats|grits|scissors|sweets|supplies|goods|molasses|brussels sprouts|hash browns|nachos|swiss|kiwis|tongs)$/i;
/** "Sardines" before "lines" is "sardine lines". Fries stay fries. */
export function oneOf(name: string): string {
  const [last = ""] = name.match(/[a-z]+$/i) ?? [];
  if (!/s$/i.test(last) || last.length < 4 && !/^(?:pea|egg|rib)s$/i.test(last) || ALWAYS_MANY.test(last) || ALWAYS_MANY.test(name)) return name;
  const one = /(?:^p|cook|brown|smooth|cal|hoag|vegg|bird)ies$/i.test(last) ? last.slice(0, -1) : /ies$/i.test(last) ? `${last.slice(0, -3)}y` : /(?:l[eo]a|ha|kni|cal|shel)ves$/i.test(last) ? last.replace(/ves$/i, last.toLowerCase() === "knives" ? "fe" : "f") : /(?:[sx]|ch|sh|tomato|potato|mango)es$/i.test(last) && !/(?:chees|geez|sauc|juic|spic|slic|purposes?|quiche|brioch|bas|cas|dos)es$/i.test(last) ? last.slice(0, -2) : last.slice(0, -1);
  return name.slice(0, -last.length) + one;
}
const NUMBERS = ["", "", "", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** Over a whole order: what there are lines for, and what there aren't. */
function order(parts: OrderPart[]): string {
  const asked = parts.filter((p) => p.kind !== "note");
  const got = asked.filter((p) => p.lines.length > 0);
  const missing = asked.filter((p) => p.lines.length === 0 && !p.gone);
  const gone = asked.filter((p) => p.gone);
  if (got.length === 0 && asked.every((p) => p.kind === "produce")) return PRODUCE_TOO;
  const [only] = asked;
  if (only?.gone && asked.length === 1) return goneSays(only.gone);
  if (only && asked.length === 1) return only.kind === "closest" ? CLOSEST : only.lines.length > 0 ? items(only.lines.length) : only.kind === "produce" ? PRODUCE_TOO : CANT_MATCH;
  const both = asked.length === 2 ? "both" : `all ${NUMBERS[asked.length] ?? asked.length}`;
  if (missing.length === 0 && gone[0]?.gone) return `Lines for ${got.length} of ${asked.length}. ${goneSays(gone[0].gone)}`;
  if (missing.length === 0) return `Lines for ${both}, in the order you typed them.`;
  const one = got.length === 1 && got[0]?.kind === "all" && !/\d/.test(got[0].name) && got[0].name.length < 30 ? got[0] : null;
  const have = one ? `${one.lines.length.toLocaleString("en-US")} ${oneOf(one.name)} ${one.lines.length === 1 ? "line" : "lines"}. ` : got.length > 0 ? `Lines for ${got.length} of ${asked.length}. ` : "";
  const none = missing.length > 4 ? `Nothing here for ${missing.length} of them, named below.` : `Nothing here for ${listed(missing.map((p) => short(p.name)))}.`;
  return `${have}${none} Ask about ${both}.`;
}

/** What the list says about the thing that was asked for. */
export function heading({ kind, lines, parts, produce, missed, browse, gone }: Found): string {
  if (gone) return goneSays(gone);
  if (missed) return missedSays(missed);
  if (browse) return WHOLE_LIST(lines.length);
  if (kind === "order") return parts.some((p) => p.kind === "unsure") ? CANT_TELL : order(parts);
  if (kind === "all") return items(lines.length);
  if (kind === "closest") return CLOSEST;
  if (kind === "none") return produce ? PRODUCE_TOO : CANT_MATCH;
  return CANT_TELL;
}
