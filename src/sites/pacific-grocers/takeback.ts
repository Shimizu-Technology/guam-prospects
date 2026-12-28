/**
 * What they took back or ticked off as they went: "2 cs Treet scratch that 2 cs Premium", "Treet I mean Beef Stew", "punch y,
 * watermelon n". Rewritten letter for letter in the same places, and only for how it's read. What they typed is never changed.
 */
const blank = (words: string) => " ".repeat(words.length);

/** The items each piece of a line names, one list for each name. */
type Names = (words: string) => string[][];
export interface TakenBack {
  line: string;
  /** It can be heard two ways, so it's for a person: "Treet scratch that Beef Stew". */
  unclear: boolean;
}

const VERB = "(?:scratch|cancel|strike|skip|nix|forget|drop|delete|undo|remove|ignore|disregard)";
const TAKE = new RegExp(
  [
    String.raw`(?<it>\b(?:never\s?mind\s+it|${VERB}\s+(?:it|(?:that|this)\s+(?:one|item|order|line|part)))\b)`,
    String.raw`(?<that>\b(?:${VERB}|never\s?mind)\s+(?:that|this)\b)`,
    String.raw`(?<mind>\b(?:never\s?mind|nvm)\b)`,
    String.raw`(?<mean>\b(?:(?:no|sorry|oops|or|wait|actually|well)\b[\s,.]*)*\bi\s+mean(?:t)?\b(?:\s+to\s+(?:say|type|put|write))?)`,
    String.raw`(?<no>\b(?:actually|wait|oops|sorry|hold on|hmm+)\b[\s,.]*no\b(?!\s+(?:more|longer|need|thanks|thank|problem|rush|worries)\b))`,
  ].join("|"),
  "giu",
);
/** "Don't forget it", "I want to cancel it", "you know what I mean". */
const NOT_BACK = /(?:n['’]?t|\b(?:not|never|to|if|how|what|who|when|can i|can we|could i|could we))\s*$/i;
/** What makes "that" the end of it, and not the start of "that beef stew". */
const STARTS_OVER = /^(?:\s*[,;.:!\n–—-]|\s*\d|\s+(?:and|i|we|send|give|gimme|make|just|please|pls|need|want|get|add|do|change|let|instead|bring|order)\b)/i;
/** "Never mind the Treet" is about the Treet, and "nvm 2 cs Treet" may be. */
const ITS_OWN = /^\s+(?:the|any|my|our|about|those|these)\b/i;
const CONDITION = /^[\s,;.:!–—-]*(?:if|unless|when|until|till|by|before|after|only if)\b/i;
const AS_WELL = /\b(?:also|too|as well|both)\b/i;
const JOINED = /[,;\n+&]|\.\s|\b(?:and|or|plus|n|no|not|without|except)\b/i;
const HI = /^\W*(?:(?:hi|hey|hello|hafa adai|please|pls|plz|ok|so|good (?:morning|afternoon|evening))\b[\s,!.]*)+/i;

const behind = (kept: string, { line, unclear }: TakenBack): TakenBack => ({ line: kept + line.slice(kept.length), unclear });
function back(typed: string, names: Names): TakenBack {
  const as = { line: typed, unclear: false };
  const [take, ...more] = [...typed.matchAll(TAKE)];
  if (!take || more.length > 0) return as;
  const before = typed.slice(0, take.index);
  const after = typed.slice(take.index + take[0].length);
  if (NOT_BACK.test(before) || CONDITION.test(after) || AS_WELL.test(after)) return as;
  const first = before.replace(HI, blank).replace(/[\s,;.:!?–—-]+$/, "");
  const [was, then] = [names(first), names(after)];
  if (was.length === 0 || then.length === 0) return as;
  // "Mango, Treet, I mean Stew" is about the Treet. "Mango, Treet, scratch that, Stew" could be about both.
  const last = first.slice(0, first.length - (first.split(JOINED).pop() ?? "").length);
  if (was.length > 1 && take.groups?.mean && names(last).length === was.length - 1 && /[,;\n]\s*$/.test(last)) return behind(last, back(blank(last) + typed.slice(last.length), names));
  const gone = was.flat();
  const next = then.flat();
  // "Vienna, I mean Chicken Vienna", "2 cs Treet, scratch that, 3 cs Treet": the second says all of it.
  const same = next.every((id) => gone.includes(id));
  if (take.groups?.no && same) return as;
  if (take.groups?.mind && ITS_OWN.test(after)) return as;
  const clear = take.groups?.it || take.groups?.mean || (STARTS_OVER.test(after) && !(take.groups?.mind && /^\s*\d/.test(after)));
  if (!clear || was.length > 1 || JOINED.test(first) || (!same && next.some((id) => gone.includes(id)))) return { line: typed, unclear: true };
  const end = before.length + take[0].length;
  if (same) return { line: blank(typed.slice(0, end)) + after, unclear: false };
  const kept = typed.slice(0, before.length - before.replace(HI, "").length) + first.trimStart().padStart(first.length - (before.length - before.replace(HI, "").length));
  return { line: `${kept} no,`.padEnd(end) + after.replace(/^\s*[,;.:!–—-]+/, blank), unclear: false };
}

/** "Fruit punch y, watermelon n": every piece of it is a name and a tick. */
const TICK = /(?<=\s)(?:yes|yep|yup|ya|y|nope|nah|no|n)(?=[,;.\n]|\s|$)/giu;
const ONLY_POLITE = /^[\s,;.!]*(?:(?:please|pls|plz|thanks|thank you|thx|tnx|ty)\b[\s,!.]*)*$/i;
function ticked(typed: string, names: Names): string {
  const ticks = typed.length > 300 ? [] : [...typed.matchAll(TICK)];
  // "Fruit punch yes, watermelon no" is read as it stands.
  if (ticks.length < 2 || !ticks.some(([tick]) => tick.length === 1) || !ticks.some(([tick]) => /^y/i.test(tick)) || !ticks.some(([tick]) => /^n/i.test(tick))) return typed;
  let from = 0;
  let line = "";
  for (const { 0: tick, index } of ticks) {
    const name = typed.slice(from, index);
    // Two names before one tick, or none, is some other kind of line.
    if (names(name).length !== 1 || /[,;\n]/.test(name.replace(/^[\s,;.]+/, ""))) return typed;
    line += /^n/i.test(tick) ? blank(name + tick) : `${name.replace(/[:=–—-]\s*$/, blank)}${blank(tick).replace(/ $/, ",")}`;
    from = index + tick.length;
  }
  return ONLY_POLITE.test(typed.slice(from)) ? line + typed.slice(from) : typed;
}

/** How the order is to be filled, and nothing on it: "no substitutions please", like "no backorders". */
const NO_SUBS = /(?:\b(?:please|pls|and|but)\s+)*\b(?:(?:no|without|zero|w\/o)\s+(?:any\s+)?(?:substitut\w*|subs?|swaps?|alternatives?|replacements?)|(?:do ?n['’]?t|do not|never)\s+(?:sub|substitute|swap|replace)(?:\s+(?:anything|any|them|it|items?))?)(?:\s+(?:please|pls|plz|thanks|thank you|allowed|accepted|ok|okay))*(?=\s*(?:$|[,;.!)\n]|(?:and|but)\b))/giu;
/** "Armour, all except the Viennas" is all of the Armour. */
const ALL_BUT = /^([^;:.\n]{3,60}?)(\s*[,;:.–—-]+\s*)(?=(?:all|everything|any|every one|each)\b(?:\s+(?:of (?:them|it|those)|kinds?|flavou?rs?|ones?|items?))*\s+(?:except|but|minus|besides|other than|excluding|not|no)\b)/iu;

export function takenBack(typed: string, names: Names): TakenBack {
  let line = typed.replace(NO_SUBS, (words, at: number) => (names(typed.slice(0, at) + blank(words) + typed.slice(at + words.length)).length > 0 ? blank(words) : words));
  line = line.replace(ALL_BUT, (words, of: string, gap: string) => { const each = names(of); return each.length > 0 && each.every((ids) => ids.length > 1) ? of + blank(gap) : words; });
  return back(ticked(line, names), names);
}

/** "Luncheon meat other brand": of these, any but the one we show. "Or another brand" would take ours too. */
export const OTHER_BRAND = /(?<!\b(?:or|no|not|any|and|want|need|like)\s+(?:an?\s+|any\s+|the\s+)?)\b(?:(?:an|some)?other|different|non-?\s?armour)\s+(?:brands?|makes?)\b/i;
