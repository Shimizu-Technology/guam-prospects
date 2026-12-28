import type { AskToo, Found, Gone, Marked, OrderPart } from "./find";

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
/** On a row, when they asked for it live or fresh. */
export const FROZEN = "From our frozen list";
export const MORE = "More from the list";
export const items = (n: number) => `${n.toLocaleString("en-US")} ${n === 1 ? "item" : "items"}`;

/** Over the whole list, the way their own page puts it. */
export const WHOLE_LIST = (n: number) => `${items(n)} we may carry, in the order we print them.`;

/** A few of a buyer's words, to name a part of an order in a sentence. The heading has all of them. */
const short = (name: string) => (name.length > 40 ? `“${[...name].slice(0, 38).join("")}…”` : name);
const listed = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/** Halfway through a word there's nothing to say about it yet. */
export const KEEP_TYPING = "Keep typing, or ask us.";

/** What isn't on the list, over the nearest that is. */
export const missedSays = (missed: string[]) => `We don’t see ${missed.map(short).join(" or ")} on our list. These are the closest.`;
/** They want it without skin, and the list doesn't print which ones are. */
export const cantSays = (cant: "skin" | "bones") => `We can’t tell which ones come without ${cant}.`;
/** Under "no pork", when what's shown is plain meat of another kind. */
export const NO_PORK = "We left out pork by name. Ask us about anything else.";
/** What they said no to. It isn't something they're ordering, so it's a line under the heading and never one of its own. */
const BARE = /^(?:(?:no|not|without|minus|skip|hold|but|leave out|leave|any|the)\s+)+|\s+(?:out|off)$/gi;
const once = (out: string[]) => out.filter((text, i) => out.findIndex((other) => other.toLowerCase().replace(BARE, "") === text.toLowerCase().replace(BARE, "")) === i);
export const leftOutSays = (out: string[]) => `Left out: ${listed(once(out).map((all) => all.replace(/^leave (?:out )?(?:the )?(.+?)(?: out| off)?$/i, "$1")).map((text) => `“${[...text].length > 60 ? `${[...text].slice(0, 58).join("")}…` : text}”`))}.`;

/** The list has it, and all of it is what they said no to. */
export const goneSays = ({ name, brand }: Gone) => (brand ? `The ${short(name)} on our list ${/[^s]s$/.test(name) ? "are" : "is"} all ${brand}. Ask us about others.` : "Everything we list for that is what you left out. Ask us about others.");
/** One phrase that couldn't be told apart, said once over all of it and never again under each. */
export const unclearSays = (phrase: string, of: number) => `We couldn’t narrow down “${[...phrase].length > 60 ? `${[...phrase].slice(0, 58).join("")}…` : phrase}”. Ask us about ${of < 2 ? "it" : of === 2 ? "both items" : `all ${NUMBERS[of] ?? of} items`}.`;
/** They asked for it and said no to it in the same breath. */
export const tornSays = (torn: string[]) => `You asked for ${listed(torn.map((name) => `“${short(name)}”`))} and left ${torn.length < 2 ? "it" : "them"} out. Ask us about ${torn.length < 2 ? "that one" : "those"}.`;
const BY_THE_NAME = /(?:sauce|napkin|noodle|cracker|cookie|chip|bean|cup|plate|fork|spoon|glove|juice|drink|candy|vinegar|towel)s?$/i;
/** "12 soy sauces from other brands". */
export const othersSay = (n: number, name: string) => `${n} ${n === 1 ? `${oneOf(name)}${BY_THE_NAME.test(name) ? "" : " line"} from another brand` : BY_THE_NAME.test(name) ? `${oneOf(name).replace(/(?<=[^aeiou])y$/i, "ie")}s from other brands` : `${oneOf(name)} lines from other brands`}`;
/** Under rows that stop short on paper, where there's nothing to tap. */
export const paperSays = (shown: number, of: number) => `Showing ${shown.toLocaleString("en-US")} of ${of.toLocaleString("en-US")}. Call 646-7072 for the full list.`;
/** What's left when they've left out something they'd asked for. It's a question first, with a button that keeps just that. */
export const justSays = ({ said, number }: { said: string; number: boolean }) => (number ? `Did you mean ${said} only?` : `Just ${said}?`);
export const yesJust = ({ said, number }: { said: string; number: boolean }) => (number ? `Yes, ${said} only` : `Yes, just ${said}`);
const manyOf = (name: string) => (BY_THE_NAME.test(name) ? `${oneOf(name).replace(/(?<=[^aeiou])y$/i, "ie")}s` : `${oneOf(name)} lines`);
/** "1 soy sauce labeled gluten-free." Less sodium isn't low sodium, so that one's for a person. */
export const markedSays = (n: number, { name, mark, need }: Marked) =>
  need
    ? `We list ${n === 1 ? `one ${BY_THE_NAME.test(name) ? oneOf(name) : `${oneOf(name)} line`}` : manyOf(name)} marked “${mark}.” Ask us if ${n === 1 ? "it meets" : "any meet"} your ${need} requirement.`
    : `${n} ${n === 1 ? (BY_THE_NAME.test(name) ? oneOf(name) : `${oneOf(name)} line`) : manyOf(name)} labeled ${mark}.`;
export const EDIT_IT = "No, let me edit it";
/** It could be read either way, so they're asked once. */
export const eitherSays = (said: string) => `Do you want ${short(said)}, or no ${short(said)}?`;
/** The brand they don't want isn't one of ours. */
export const unlistedSays = (brands: string[]) => `We don’t see ${brands.length < 2 ? brands.join("") : `${brands.slice(0, -1).join(", ")} or ${brands.at(-1)}`} on our list.`;

/** What the rows can't settle. */
export const askToo = ({ from, word, state, price, cut }: AskToo) =>
  [cut ? `The list doesn’t say which come without ${short(cut)}. Ask us.` : "", price ? "The list doesn’t print prices. Ask us which costs less." : "", from ? "The list doesn’t print where these come from. Ask us." : "", word ? `The rest don’t print “${short(word)}”. Ask us to be sure.` : "", state ? `Ask us about “${short(state)}”.` : ""].filter(Boolean).join(" ");
const ended = (text: string) => (/[.?!]$/.test(text) ? text : `${text}.`);
/** What a part of an order that isn't just a count of lines says under its heading. */
export function partSays(part: OrderPart, said = false): string {
  // "We can't tell from here" is said once, over all of it.
  if (said && part.kind === "unsure" && part.lines.length === 0 && !part.cant && !part.gone && !part.missed) return "It goes with your question.";
  if (part.marked && part.lines.length > 0) return markedSays(part.lines.length, part.marked);
  const { ask } = part;
  return ask && part.lines.length > 0 && askToo(ask) ? `${ended(sayPart(part))} ${askToo(ask)}` : sayPart(part);
}
function sayPart({ kind, lines, missed, gone, cant, untold }: OrderPart): string {
  if (untold && lines.length > 0 && !missed && !gone && !cant) return `${kind === "closest" ? "These come closest." : `${items(lines.length)}.`} Our list doesn’t say “${untold}” for ${lines.length === 1 ? "it" : "them"}.`;
  if (cant) return `${cantSays(cant)} It goes with your question.`;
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
  const untold = asked.filter((p) => p.kind === "unsure" && p.lines.length === 0 && !p.gone);
  const missing = asked.filter((p) => p.lines.length === 0 && !p.gone && !untold.includes(p));
  const gone = asked.filter((p) => p.gone);
  if (got.length === 0 && asked.every((p) => p.kind === "produce")) return PRODUCE_TOO;
  const [only] = asked;
  if (only?.gone && asked.length === 1) return goneSays(only.gone);
  if (only && asked.length === 1) return only.kind === "closest" ? CLOSEST : only.lines.length > 0 ? items(only.lines.length) : only.kind === "produce" ? PRODUCE_TOO : CANT_MATCH;
  const both = asked.length === 2 ? "both" : `all ${NUMBERS[asked.length] ?? asked.length}`;
  if (untold.length > 0) {
    const also = missing.length > 0 ? ` Nothing here for ${listed(missing.map((p) => short(p.name)))}.` : "";
    return `Lines for ${got.length} of ${asked.length}. We can’t tell from here about ${listed(untold.map((p) => short(p.name)))}.${also} Ask about ${both}.`;
  }
  if (missing.length === 0 && gone[0]?.gone) return `Lines for ${got.length} of ${asked.length}. ${goneSays(gone[0].gone)}`;
  if (missing.length === 0) return `Lines for ${both}, in the order you typed them.`;
  const one = got.length === 1 && got[0]?.kind === "all" && !/\d/.test(got[0].name) && got[0].name.length < 30 ? got[0] : null;
  const have = one ? `${one.lines.length.toLocaleString("en-US")} ${oneOf(one.name)} ${one.lines.length === 1 ? "line" : "lines"}. ` : got.length > 0 ? `Lines for ${got.length} of ${asked.length}. ` : "";
  const none = missing.length > 4 ? `Nothing here for ${missing.length} of them, named below.` : `Nothing here for ${listed(missing.map((p) => short(p.name)))}.`;
  return `${have}${none} Ask about ${both}.`;
}

/** What the list says about the thing that was asked for. */
export function heading(found: Found): string {
  if (found.just) return justSays(found.just);
  if (found.marked && found.lines.length > 0) return markedSays(found.lines.length, found.marked);
  const { ask } = found;
  return ask && found.lines.length + found.parts.length > 0 && askToo(ask) ? `${ended(says(found))} ${askToo(ask)}` : says(found);
}
function says({ kind, lines, parts, produce, missed, browse, gone, cant, unclear, torn, others, ask }: Found): string {
  if (torn) {
    const got = parts.filter((p) => p.lines.length > 0).length;
    return `${lines.length > 0 ? `${items(lines.length)}. ` : got === 0 ? "" : got === 1 ? "Lines for one item. " : got === 2 ? "Lines for both of the others. " : "Lines for the others. "}${tornSays(torn)}`;
  }
  if (cant) return cantSays(cant);
  if (gone) return goneSays(gone);
  if (unclear) {
    const asked = parts.filter((p) => p.kind !== "note");
    const got = asked.filter((p) => p.lines.length > 0).length;
    if (asked.length === 0) return `${lines.length > 0 ? `${items(lines.length)}. ` : ""}${unclearSays(unclear, 1)}`;
    if (got === asked.length) return `Lines for ${got === 1 ? "one item" : got === 2 ? "both items" : `all ${NUMBERS[got] ?? got}`}. ${unclearSays(unclear, 1)}`;
    return `${got > 0 ? `Lines for ${got} of ${asked.length}. ` : ""}${unclearSays(unclear, asked.length)}`;
  }
  if (missed) return missedSays(missed);
  if (browse) return WHOLE_LIST(lines.length);
  if (kind === "order") return parts.some((p) => p.kind === "unsure") && parts.every((p) => p.lines.length === 0) ? CANT_TELL : order(parts);
  if (kind === "all") return others ? othersSay(lines.length, others) : items(lines.length);
  if (kind === "closest") return ask ? items(lines.length) : CLOSEST;
  if (kind === "none") return produce ? PRODUCE_TOO : CANT_MATCH;
  return CANT_TELL;
}
