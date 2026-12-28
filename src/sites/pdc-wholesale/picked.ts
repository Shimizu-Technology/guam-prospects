import { basesIn, cutBase, kindOf } from "./cutting";
import { fullName, type Item } from "./data";
import * as find from "./find";
import { hasSize, readSizes } from "./sizes";

/** What the sheet is about: one row of the list, by its own number, or a cut on the form. Four rice rows share a name, so the name can't say which. */
export type Picked = { id: number } | { cut: string; pack?: string };

/** The rows it stands for. A cut picked on the form, and not from the list, is every row that can be cut that way. */
export const rowsOf = (items: Item[], picked: Picked): Item[] =>
  "id" in picked ? items.filter(({ id }) => id === picked.id)
  : picked.pack !== undefined ? items.filter((item) => fullName(item) === picked.cut && item.pack === picked.pack)
  : items.filter((item) => cutBase(item) === picked.cut || fullName(item) === picked.cut);

/** "Also send 2 cases of eggs" keeps what they picked, and so does "same for this one". "Make it brisket" doesn't. */
const ADDS = /^\W*(?:and|&|\+)|\b(?:also|plus|add|too|as well|both|along with)\b/i;
const THIS = /(?<!\b(?:make|change|switch) )\b(?:this|it|these)\b/i;

const TENS: Record<string, string> = { five: "5", ten: "10", twelve: "12", fifteen: "15", twenty: "20", thirty: "30", forty: "40", fifty: "50" };
const UNIT = "(?:lbs?|pounders?|pounds?|#|oz|ounces?|ct|counts?|kgs?|kilos?|g|grams?|ml|l|lit(?:er|re)s?|gal(?:lon)?s?|dozen)(?![a-z])";
const SIZE = new RegExp(`(?<![\\w.])\\d+(?:\\.\\d+)?(?:\\s?[x×/–-]\\s?\\d+(?:\\.\\d+)?)?\\s?-?${UNIT}|(?<![\\w.])\\d+\\s?[x×/]\\s?\\d+(?![\\w%])`, "gi");
const BOX = "(?:bags?|sacks?|cases?|box(?:es)?|packs?|bottles?|cartons?|tubs?|ones?|sizes?)";
const NO = "(?:no|not|without|skip|except|minus|instead of|rather than|other than|forget|cancel|drop|remove|take off|hold|(?:have|got|with) (?:still )?(?:plenty|lots|loads|tons|enough|a lot|too many|too much)(?: of)?|(?:do not|don['’]?t|dont|did not|didn['’]?t) (?:want|need|send|give|include|bring|get)(?: me| us)?|(?:swap|switch|change|replace|trade)(?: out)?(?: from)?)";
const HOW_MUCH = /^\s*(?:(?:a|per|each|every) (?:week|month|day|order)|weekly|monthly|daily|total|in total|altogether|of (?:this|it|these))\b/i;
const BEFORE_MUCH = /\b(?:about|around|roughly|up to|at least|total of)\s*$/i;
const TOO = new RegExp(`^\\s*${BOX}?\\s*(?:(?:is|are|was|'s)\\s+)?(?:way |much |just )?(?:too (?:big|large|heavy|much|small)|(?:won|don|doesn)['’]?t (?:work|last)|(?:is|are)(?: not|n['’]?t) enough|not enough|(?:is|are) out|not needed)\\b`, "i");

/** "Fifty pound bag" and "the 88s" are sizes like any other. */
const inFigures = (text: string, counted: boolean) => {
  const read = text.replace(new RegExp(`\\b(${Object.keys(TENS).join("|")})(?=[ -](?:${UNIT}))`, "gi"), (word) => TENS[word.toLowerCase()] ?? word).replace(new RegExp(`(\\d+)(?=\\s(?:or|and|nor)\\s\\d+\\s?(${UNIT}))`, "gi"), "$1 $2");
  return counted ? read.replace(/(?<=\b(?:the|no|not|size|just|only|in|some|want|need)\s)(\d{2,3})(?:['’]?s\b)?(?!\s?[\w%/.×-]*\w)(?=\s*(?:$|[,;.!?]|size|please|pls|instead|not|no|and|or)\b|\s*$|[,;.!?])/gi, "$1 ct") : read;
};

/** The sizes in their words, with the ones they don't want apart. "50 lb a week" is how much, not which. */
function packsSaid(text: string, item: Item) {
  const name = fullName(item).toLowerCase().match(/[a-z]+/g) ?? [];
  const between = `(?:\\s+(?:the|a|an|any|more|in|that|those|these|your|big|small|large|${BOX}(?: of)?|or|nor|${name.join("|")}|\\d+(?: ?${UNIT})?))*\\s*$`;
  const refused = new RegExp(`(?:^|[^\\w'’])${NO}${between}`, "i");
  const read = inFigures(text, /\bct\b/.test(item.pack));
  const [no, yes]: [string[], string[]] = [[], []];
  let much = 0;
  for (const found of read.matchAll(SIZE)) {
    const [before, after] = [read.slice(0, found.index), read.slice(found.index + found[0].length)];
    if (refused.test(before) || TOO.test(after)) no.push(found[0]);
    else if (HOW_MUCH.test(after) || BEFORE_MUCH.test(before)) much += 1;
    else yes.push(found[0]);
  }
  return { no, yes, much, rest: read.replace(SIZE, " ").replace(new RegExp(`\\b(?:the|a|any)?\\s*${BOX}\\b`, "gi"), " ") };
}
const comesIn = (item: Item, said: string, total = false) => readSizes(said.replace(/pounders?/i, "lb")).sizes.some((size) => (hasSize(item.pack, size) ?? "") === "each" || (total && hasSize(item.pack, size) === "total"));

/** How they want it cut, on the cutting form. "No bone" there isn't a no to the ribeye. */
const PREPARED = /\bskin (?:on|off)\b|\b(?:no|not|without|hold|skip|remove|take off|cut(?: off)?|trim)(?: the| any| too much)? (?:bones?|skin|fat|fat cap|tips?|ends?|core|stems?|leaves|peel|frozen|fresh|cubes?|slices?|steaks?|ground|thick|thin)\b/gi;
const TURNS = /\b(?:instead|changed? my mind|rather have|switch|swap)\b/i;

/** They picked the ribeye, and now they write "make that 2 cases brisket only", or "no ribeye". Or the 50 lb rice, and "just the 15 lb bag". */
export function asksForAnother(items: Item[], picked: Picked, text: string): boolean {
  const rows = rowsOf(items, picked);
  const [first] = rows;
  if (!first || !text.trim()) return false;
  const cut = "cut" in picked;
  // A no to it, or "make that 15 lb instead", is asked about whatever else they write: "we have plenty of the 50 lb" is why.
  const plainly = cut ? text.replace(PREPARED, " ") : text;
  if (rows.every((item) => find.turnsDown(plainly, item))) return true;
  let [said, own] = [text, false];
  if (rows.length === 1) {
    const { no, yes, much, rest } = packsSaid(text, first);
    if (no.some((size) => comesIn(first, size))) return true;
    own = yes.some((size) => comesIn(first, size, true));
    // The size of another row by this name, unless that's the one they turn down.
    const others = items.filter((item) => item !== first && fullName(item) === fullName(first) && !find.refusesRow(text, item));
    if (yes.some((size) => !comesIn(first, size, true) && others.some((item) => comesIn(item, size, true)))) return true;
    // "The 50 lb bag" by itself is about what they picked, and not every other thing that weighs 50 lb.
    if (no.length + yes.length + much > 0 && shownFor(items, rest).length === 0) said = rest;
  }
  if (cut) said = packsSaid(said, first).rest.replace(PREPARED, " ");
  const shown = shownFor(items, said);
  if (rows.some((item) => shown.includes(item))) return false;
  const { out } = find.outOf(items, said);
  if (rows.every((item) => (own ? find.refusesRow(said, item) : find.turnsDown(said, item)) || out.some(({ is }) => is(item)))) return true;
  if (ADDS.test(text)) return false;
  if (!cut) return shown.length > 0 && !THIS.test(text);
  // On the form their words are mostly how to cut it, so it takes the name of another cut, or an "instead".
  const [base] = [cutBase(first)];
  const cuts = /\b(?:blend|mix)/i.test(said) ? [] : basesIn(said).filter((name) => base && kindOf(name) === kindOf(base));
  return (cuts.length > 0 && base !== undefined && !cuts.includes(base)) || (shown.length > 0 && TURNS.test(said));
}
/** What their words list, but not everything on it, and not what goes in a dish they named. */
function shownFor(items: Item[], text: string): Item[] {
  const { list, near, lines = [] } = find.findItems(items, text);
  const shown = [{ list, near }, ...lines].flatMap((one) => [...one.list, ...one.near.filter(({ why }) => why !== "dish").flatMap((group) => group.list)]);
  return shown.length < items.length ? shown : [];
}
