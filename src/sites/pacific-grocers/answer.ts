import { dietRequest, saysNo, signature, withoutHarmless } from "../../kit/diet.ts";
import { splitOrder } from "../../kit/order.ts";
import { partsToShow, unsureWords } from "../../kit/plain.ts";
import { fold } from "../../kit/search.ts";
import { agrees, comesIn, plainly, takeAmounts, TAKEN, type Amount } from "./amounts.ts";
import { AS_TYPED, formatList, nameOf, PUBLISHED_ITEMS, type PublishedItem } from "./data.ts";
import { isGoods } from "./goods.ts";
import { placeIn } from "./places.ts";
import { ANOTHER, passedOver, type PassedOver } from "./swaps.ts";
import { asAsked, NO_JUST } from "./asked.ts";
import { plainOf, SIZE_ONLY, type Plain, type Which } from "./plainly.ts";
import { OTHER_BRAND, takenBack, type TakenBack } from "./takeback.ts";
import { eitherOne } from "./either.ts";
import { asksNoneInside, asOne, holds, refusesFruit } from "./inside.ts";
import { rightNow } from "./hours.ts";
import { turnedDown, turnsFrom } from "./last.ts";
import { asksClaim, asksContents, asksInside, FILLER, FILLER_PHRASES, isBusiness, isContext, isPlain, mayTurn, NEGATIONS, NEUTRAL, publishedFor, QUESTION, singlesOut, toConfirm, TOPIC_WORDS, DELIVERED, type Said } from "./words.ts";

/**
 * Reads a request the way a clerk would: each word belongs to an item we've featured, is an amount, is
 * filler, or is left over. It decides what stands on the shelf and what the tag says. It never writes the
 * message: that's `ask.ts`, and there their own words go as they typed them.
 */

/** What the shelf can honestly say to the words on the tag. */
export type Answer =
  /** Not enough to go on yet: a half-written word, or one that needs the next word ("toilet"). `likely` is what it could become. */
  | { kind: "writing"; likely: PublishedItem[] }
  | { kind: "found"; items: PublishedItem[] }
  /** Two or more, so no single item is the answer. */
  | { kind: "many"; items: PublishedItem[]; /** How many things they named. With more than one, there's nothing to pick. */ asks: number; also: string[] }
  /** There's more in the line than the words for these: another size, a price, a day, something we haven't shown. `said` is what we publish about it, and `also` the parts of an order we don't show. */
  | { kind: "closest"; items: PublishedItem[]; /** How many things they named that we show. */ asks: number; said: Said | null; also: string[]; /** Ours that they turned down, out of the ones we would have shown. */ out: PublishedItem[]; /** Lines of theirs we left out behind the button, as they wrote them. */ missed: string[]; /** What each thing they named goes by: "Vienna Sausage". */ called: string[]; /** It's what they named. Only the rest of the sentence (a day, a price, a place) isn't on the shelf. */ exact: boolean; /** What makes it only close, when it's the package: "in a 20 fl oz bottle, not a can". */ but: string; /** Our size and theirs, when they asked for one we haven't shown. */ size?: { ours: string; theirs: string }; /** Said after what we left out. */ note?: string; /** Two ways to read the end of the line, for them to pick from. */ which?: Which }
  /** Nothing we show, though we may have published the answer. `aside`: it's about hours, delivery or the like, not something to buy. */
  | { kind: "question"; said: Said; aside: boolean; /** What we'd have shown, had we been sure of the sentence. Only a tap brings it out. */ guess?: Answer; which?: Which };

// ---------- the words ----------

const BRANDS = ["armour", "arizona", "clorox"];
const VOCABULARY = (
  "armour arizona clorox treet luncheon lunch meat canned potted spread vienna sausage chicken original regular premium beef stew fruit punch watermelon mucho mango " +
  "tall boy juice cocktail drink beverage cold jack nicklaus golden bear lite light lemonade strawberry toilet bowl cleaner cleaning clean bleach gel rain household pork tea iced"
).split(" ");
const KNOWN = new Set(VOCABULARY);
/** Words worth forgiving a slip in. */
const NAMES = "armour arizona clorox treet luncheon potted vienna sausage chicken premium beef stew fruit punch watermelon mucho mango lemonade strawberry nicklaus golden toilet bowl cleaner cleaning bleach meat".split(" ");
/** One letter from a name, and something else entirely. */
const REAL_WORDS = new Set("posted posting carried chickens clean cleans beer beet bean beans been bear beard stem step slew stow steam steak tree trees street treats bunch munch pouch peach poach lunch ranch pinch bench fruity mangy macho pitted plotted bowel bowels boil bold gold brew cleaned clearer leaner chick chickpea sauce package golf goldfish mint vanilla premier meal melt broth bleachers beach beaches breach creating clearing steps potter manga beefy meaty punchy stewed goldens bowler toiletry chickeny wintermelon wintermelons".split(" "));
/** How many letters it takes before nothing else in a store starts the same way. */
const SURE: Record<string, number> = { armour: 4, arizona: 4, clorox: 4, vienna: 4, watermelon: 6, mucho: 4, lemonade: 6, sausage: 5, punch: 4, potted: 4, luncheon: 6, nicklaus: 5, beverage: 5 };
const PACKAGE_WORDS = ["pack", "packs", "cans", "can", "bottle", "bottles", "case", "cases", "gallon", "ounce", "count", "pound"];
/** Nobody stops here, so these wait for the next word. */
const HANGING = new Set(["fruit", "golden", "canned", "premium", "original", "regular", "tall", "jack", "rain", "household", "cold", "lite", "light", "clean", "cleaning", "bowl", "boy", "lunch"]);

function single(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(?:o|ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word;
}
/** Too short to guess from its letters. */
const SHORT = new Map([["az", "arizona"], ["armo", "armour"], ["bif", "beef"], ["bef", "beef"], ["chix", "chicken"], ["chkn", "chicken"], ["prem", "premium"], ["orig", "original"], ["reg", "regular"], ["viana", "vienna"], ["viena", "vienna"], ["veina", "vienna"], ["veinas", "vienna"], ["veena", "vienna"], ["vinena", "vienna"], ["vienn", "vienna"], ["vena", "vienna"], ["viennia", "vienna"], ["veana", "vienna"], ["viene", "vienna"], ["vianna", "vienna"], ["vianas", "vienna"], ["vienas", "vienna"], ["bienna", "vienna"], ["biena", "vienna"], ["byena", "vienna"], ["vyena", "vienna"], ["viyena", "vienna"], ["wienna", "vienna"], ["sosig", "sausage"], ["sosige", "sausage"], ["sosage", "sausage"], ["potet", "potted"], ["pottet", "potted"], ["poted", "potted"], ["clnr", "cleaner"], ["clnrs", "cleaner"], ["cleanr", "cleaner"], ["sosej", "sausage"], ["soseg", "sausage"], ["sausig", "sausage"], ["klorox", "clorox"], ["kloroks", "clorox"], ["tret", "treet"], ["stu", "stew"], ["stoo", "stew"], ["juce", "juice"], ["mangoe", "mango"], ["ice", "iced"], ["teas", "tea"]]);
const knownAs = (word: string) => [word, single(word), SHORT.get(word) ?? ""].find((w) => KNOWN.has(w));

/** Letters added, dropped, changed, or swapped with a neighbor. */
function slips(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  const at = (i: number, j: number) => rows[i]?.[j] ?? 99;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      let best = Math.min(at(i - 1, j) + 1, at(i, j - 1) + 1, at(i - 1, j - 1) + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, at(i - 2, j - 2) + 1);
      (rows[i] ?? [])[j] = best;
    }
  return at(a.length, b.length);
}
function misspelled(word: string): string | undefined {
  if (word.length < 4 || word.length > 20 || REAL_WORDS.has(word) || /\d/.test(word)) return undefined;
  const allowed = word.length >= 8 ? 2 : 1;
  const close = NAMES.filter((name) => name[0] === word[0] && !(word.startsWith(name) && word.length - name.length > 1) && !(name.startsWith(word) && name.length - word.length > 1))
    .map((name) => [name, Math.min(slips(word, name), slips(single(word), name))] as const)
    .filter(([, n]) => n <= allowed)
    .sort((x, y) => x[1] - y[1]);
  return close[0]?.[0];
}
/** "beefstew" and "tallboys": names run together. */
function pulledApart(word: string): string[] | undefined {
  if (word.length > 40) return undefined;
  for (let i = word.length - 3; i >= 3; i--) {
    const head = word.slice(0, i);
    const tail = knownAs(word.slice(i));
    if (tail && head.length > 3 && !KNOWN.has(head) && NAMING.has(tail) && misspelled(head)) return [misspelled(head) ?? head, tail];
    if (!KNOWN.has(head) || !tail || !KNOWN.has(tail)) {
      const more = KNOWN.has(head) ? pulledApart(word.slice(i)) : undefined;
      if (more) return [head, ...more];
      continue;
    }
    return [head, tail];
  }
  return undefined;
}

/** After the first digit: "0 oz", "-pack". A size, not so many cases. */
const A_SIZE = String.raw`[\d.]*[\s-]*(?:fl\b|oz|ounce|ml\b|packs?\b|pks?\b)`;
/** "leave out beef stew", "keep the treet out", "Armour-free": where in the line the thing they rule out stands, and all of what says so. */
function ruledOut(line: string): { thing: [from: number, to: number]; all: [from: number, to: number] }[] {
  const thing = String.raw`((?:(?!\s(?:and |but |then |we |i |please )*(?:send|need|want|just|only|give|get|bring|add|double|keep|order|but|instead)\b)[^,;.\n()])+)`;
  const ways = [
    // "hold the clorox, send treet", "86 treet", "already have clorox". Not "hold 5 cases til Monday" or "86 cases".
    new RegExp(String.raw`\b(?:hold(?:ing)?(?: off on)?|86(?:['’]?d)?|already (?:have|got|stock)|stop(?: sending)?)\s+(?:the |all |my |our |any |enough |plenty of )?(?!\d(?!${A_SIZE})|on\b|off\b|cases?\b|cans\b|bottles\b|packs?\b|the\b)(?![^,;.\n]*\b(?:un)?til(?:l)?\b|[^,;.\n]*\bfor\b)${thing}`, "dgi"),
    // "treet less the potted meat", "we're good on treet, need vienna"
    new RegExp(String.raw`\b(?:less(?! than| sugar| salt| sodium| fat)|(?:good|set|fine|stocked|ok|okay) on)\s+(?:the |all |any )?(?!\d(?!${A_SIZE})|the\b)${thing}`, "dgi"),
    /\b(?:leave|leaving|keep|keeping|take|taking|cut|cutting)\s+(?:out|off)\s+([^,;.\n]+)/dgi, /\b(?:leave|leaving|keep|keeping)\s+(?!out\b|off\b)([^,;.\n]{2,60}?)\s+(?:out|off)\b/dgi, /([\p{L}]+)-free\b/dgiu,
    // "Instead of Treet, Vienna"
    /\binstead of\s+(?:the |my |your )?([^,;.\n]+?)(?=\s*(?:[,;.\n]|$|\b(?:we|i|send|give|can|could|please|pls)\b))/dgi,
  ];
  return ways.flatMap((way) => [...line.matchAll(way)].flatMap((found) => (found.indices?.[1] ? [{ thing: found.indices[1] as [number, number], all: found.indices[0] as [number, number] }] : [])));
}
/** What they've swapped for something else, or have already. */
function passedIn(line: string, tokens: Token[]): PassedOver {
  const { shape, names } = shapeOf(line, tokens);
  return shape.length === line.length ? passedOver(shape, names) : { spans: [], unclear: false };
}
/** "Pork", "chicken": a food with none of our names beside it. */
const foodAlone = (tokens: Token[]) => tokens.some((t, i) => t.role === "known" && t.words.every((word) => INSIDE.has(word) || word === "pork") && ![tokens[i - 1], tokens[i + 1]].some((next) => next?.role === "known"));
/** The line with ◆ for each letter of our own names, and how many of them stand in it. */
function shapeOf(line: string, tokens: Token[]): { shape: string; names: number } {
  let shape = line.toLowerCase();
  let names = 0;
  for (const [i, t] of tokens.entries()) if (t.role === "known") {
    const end = t.start + t.typed.replace(/[.'’"”]+$/, "").length;
    shape = shape.slice(0, t.start) + "◆".repeat(end - t.start) + shape.slice(end);
    if (tokens[i - 1]?.role !== "known") names++;
  }
  // "Canned goods don't sell": the two words are the one name.
  if (/canned /i.test(line)) shape = shape.replace(/(?<=◆) (?:goods?|foods?|stuff)\b/g, (words) => "◆".repeat(words.length));
  return { shape, names };
}
/** Everything they turn down, swap or have already, wherever it's needed. */
const turnedAway = (line: string, tokens: Token[]) => [...ruledOut(line), ...passedIn(line, tokens).spans, ...outsideOf(line, tokens)];
const HI = String.raw`(?:(?:hi|hey|hello|please|pls|plz|thanks|thank you|thx|tnx|ty|ok|so)\b[\s,!.]*)*`;
/** "No AriZona; treet, clorox": what a list leaves out, said ahead of it. `heardAs` puts the ";" where they had a ":". */
const NOT_THESE = new RegExp(String.raw`^\s*${HI}(?:no|not|skip|minus|without|except)\s+(?:(?:any|more|the)\s+)*([\p{L}\s]{3,30}?)\s*;`, "iu");
/** A brand, a kind, or how it's packed. Not a food someone may have to avoid: "pork", "mango", "chicken". */
function rangeOf(said: string): PublishedItem[] {
  const words = fold(said).split(" ").map((word) => knownAs(word) ?? word);
  if (words.some((word) => /^(?:drinks?|beverages?|juices?)$/.test(word)) && words.every((word) => DRINKS.has(word) || word === "arizona")) return PUBLISHED_ITEMS.filter((item) => item.category === "Beverages");
  if (words.includes("canned") ? words.every((word) => /^(?:canned|meat|goods?|food|armour)$/.test(word)) : /^meat$/.test(words.join())) return PUBLISHED_ITEMS.filter((item) => item.category === "Canned Meats");
  const packed = words.length === 1 ? comesIn(words[0]) : undefined;
  return packed ? PUBLISHED_ITEMS.filter(packed) : itemsFor(new Set(words));
}
/** "Armour only: treet, mango": the "only" covers every line, so the mango isn't in it. */
function outsideOf(line: string, tokens: Token[]): PassedOver["spans"] {
  const not = NOT_THESE.exec(line);
  const [head, kind = ""] = not ?? new RegExp(String.raw`^\s*${HI}(?:just\s+)?([\p{L}\s]{3,30}?)\s+only\s*(?:${HI})(?:[:,–—-]|\n)`, "iu").exec(line) ?? new RegExp(String.raw`^\s*${HI}(?:only|just)\s+([\p{L}\s]{3,30}?)\s*:`, "iu").exec(line) ?? new RegExp(String.raw`\s[–—(-]\s*([\p{L}\s]{3,30}?)\s+only[)\s.!,]*${HI}$`, "iu").exec(line) ?? [];
  if (!head) return [];
  const [from, to] = line.startsWith(head) ? [head.length, line.length] : [0, line.length - head.length];
  const inside = rangeOf(kind);
  if (inside.length === 0 || (!not && inside.length < 2 && !/clorox/i.test(kind))) return [];
  const runs: Token[][] = [];
  for (const [i, token] of tokens.entries()) if (token.start >= from && token.end <= to && token.role === "known") (tokens[i - 1]?.role === "known" && runs.length > 0 ? runs[runs.length - 1] : (runs.push([]), runs[runs.length - 1]))?.push(token);
  const found = runs.map((run) => itemsFor(new Set(run.flatMap((token) => token.words))));
  // "Treet - AriZona only" is two things, not a list and its kind.
  if (from === 0 && !found.some((items) => items.some((item) => inside.includes(item)))) return [];
  return runs.flatMap((run, i) => {
    const items = found[i] ?? [];
    const span: [number, number] = [run[0]?.start ?? 0, run[run.length - 1]?.end ?? 0];
    return items.length > 0 && (not ? items.every((item) => inside.includes(item)) : !items.some((item) => inside.includes(item))) ? [{ thing: span, all: span }] : [];
  });
}
/** "No treet left", "we don't have any stew left": the shelf's empty, and they want it back. */
const RUN_OUT = /\b(?:no|not|don['’]?t|haven['’]?t|do not)\b(?![^,;.\n]*\b(?:room|space|use|need|interest|appetite|love)\b)(?=[^,;.\n]{1,40}\bleft\b(?! (?:off|out)\b))/gi;
/** "No Treet left, need 3 cases" is about the Treet. "No Treet left, send 4 rice" isn't asking for it. */
const isOut = (line: string, at: number) => {
  const after = /\bleft\b([^\n]*)/i.exec(line.slice(at))?.[1] ?? "";
  const thing = /\p{L}+$/u.exec(ANOTHER.exec(after)?.[0] ?? "")?.[0];
  return !thing || knownAs(fold(thing)) !== undefined;
};
const RESTOCK = String.raw`[,;.!]+\s*(?:(?:and|so|please|pls|can|could|may|i|we|you|u|just|gonna|gotta|would|id|i['’]d|we['’]d|like|to)\s+)*(?:need|want|send|bring|get|order|restock|reorder|give|another|more|looking for|\d)\b`;
/** Ways to say the shelf is empty. The words in the groups say only that, so they can't turn anything down: "Treet is out, need 3 cases", "no more treet on my shelf, need 5". */
const EMPTY_SHELF = [
  new RegExp(String.raw`^[^,;.\n]{2,40}?(\s+(?:is|are|['’]s|has|have|was|went)?\s*(?:all |completely |totally |already |now |sold |ran |run |running |almost |nearly )*(?:out|gone|empty|finished|low)(?: of stock| already| again| here| now)?)\s*(?=${RESTOCK})`, "dgi"),
  new RegExp(String.raw`(?<=^|[.;!\n]\s*|\b(?:hi|hey|hello)[, ]+)((?:(?:we|i)(?:['’]ve)?\s+(?:have|got|has|had)\s+)?(?:no more|no)|(?:we|i)\s+(?:don['’]?t|do not) have (?:any more|any|more))\s[^,;.\n]{2,40}?(\s+(?:(?:left )?(?:on|in|at) (?:my|our|the) (?:shelf|shelves|store|shop|stock|cooler|pantry|kitchen|warehouse|back)|left|in stock))\s*(?=${RESTOCK})`, "dgi"),
  new RegExp(String.raw`(?<=^|[.;!\n]\s*)((?:we|i)(?:['’]ve)?\s+(?:have|got)\s+no(?: more)?|(?:we|i)\s+(?:don['’]?t|do not) have (?:any more|any|more))\s[^,;.\n]{2,40}?\s*(?=${RESTOCK})`, "dgi"),
  /\b((?:i |we |you )?(?:can['’]?t|cannot|can not|couldn['’]?t)(?: seem to)? (?:find|get)(?: any| any more| enough)?)\s[^,;.\n]{2,40}?(\s+(?:anywhere|on island|at the store|in stores))?\s*(?=$|[,;.!?\n])/dgi,
];
/** What they took back as they typed, put plainly. The kit's check reads the same words. */
function backIn(typed: string): TakenBack {
  if (took?.typed === typed) return took.back;
  took = { typed, back: { line: typed, unclear: false } };
  const back = takenBack(typed, (words) => {
    const tokens = tokensOf(words);
    const runs = namedIn(tokens).map((run) => run.items.map((item) => item.id));
    // "Premium" by itself names one of ours, if not surely.
    return runs.length > 0 || !tokens.some((t) => t.role === "known") ? runs : [[words]];
  });
  took = { typed, back };
  return back;
}
let took: { typed: string; back: TakenBack } | undefined;
/**
 * The line as a clerk would hear it: what only says they've run out is blank, and every other word keeps its place. It holds
 * only when what follows asks for more of the same. "Treet is out, send vienna" could mean leave the Treet out.
 */
function heardAs(typed: string): string {
  let line = asAsked(plainly(backIn(typed).line));
  // "No drinks, just mango": of the drinks, that one. Two names for one thing are left as they are, and `requestIn` holds them.
  const picked = pickedOne(line);
  if (picked && picked.of.length > picked.one.length && picked.one.length > 0) line = " ".repeat(line.length - picked.said.length) + picked.said;
  // "Treet no lemonade 28 oz": no lemonade of ours is 28 oz, so it's the Treet they want that size.
  line = line.replace(SIZE_AFTER_NO, (words, before: string, no: string, thing: string, size: string) => {
    const [want, ...more] = tokensOf(size).flatMap(wantedAmount);
    const [theirs, not] = [before, thing].map((said) => namedIn(tokensOf(said)).flatMap((run) => run.items));
    if (!want || more.length > 0 || want.kind === "count" || theirs?.length === 0 || !not || not.length === 0 || not.some((item) => theirs?.includes(item) || agrees(item, want))) return words;
    return `${before} ${size},${(no + " " + thing).padStart(words.length - before.length - size.length - 2)}`;
  });
  // "2 cs stew -Joe": who's writing.
  const signed = signature(line);
  if (signed && signed.length < line.trim().length && !tokensOf(signed).some((t) => t.role === "known" || isGoods(t.words[0] ?? ""))) line = line.slice(0, line.length - signed.length) + " ".repeat(signed.length);
  // "Treet=no stew=yes"
  line = line.replace(/=(?=\s*(?:no|yes)\b)/gi, " ");
  // "Treet if you have it, if not Premium": they'd take either.
  if (MAY_BE_EITHER.test(line) && !REACTS.test(line) && !CANT_HAVE.test(line)) {
    const tokens = tokensOf(line);
    const { shape } = shapeOf(line, tokens);
    // "Treet if no pork": what's in it, and that's for a person.
    if (shape.length === line.length && !foodAlone(tokens)) line = eitherOne(line, shape);
  }
  // "Regulars won't touch the lemonade" is about people, and not the regular Vienna.
  line = line.replace(/\bregulars(?=\s+(?:(?:here|really|just|have)\s+)*(?:do|does|did|never|wo|will|love|like|want|buy|drink|eat|ask|quit|stopped|keep|go)(?:n?['’]?t|s|ed)?\b)/gi, "patrons ");
  // "Whatever canned goods you have, minus Premium"
  line = line.replace(/\b(?:whatever|whichever)(\s+[\p{L} ]{3,24}?\s+)((?:that )?(?:you|u|yall)(?: guys)?(?:['’]?ve| have| got| carry)(?: got)?)(?=\s*(?:$|[,;.!?\n]|(?:but|except|minus|no|not|without|and)\b))/giu, (words, kind: string, have: string) => (tokensOf(kind).every((t) => t.role === "known" || t.role === "filler" || /^(?:goods?|foods?|stuff)$/i.test(t.typed)) ? "all".padEnd(words.length - kind.length - have.length) + kind + blankly(have) : words));
  // "Besides mango we also need punch" is both.
  line = line.replace(BESIDES, blankly);
  // "Last time Treet, this time Treet and stew": what they had before turns nothing down that they want now.
  if (EARLIER.test(line)) {
    const tokens = tokensOf(line);
    const at = (t: Token, [from, to]: [number, number]) => t.start >= from && t.start < to;
    const itemsIn = (some: Token[]) => namedIn(some.map((t) => ({ ...t, refused: false }))).flatMap((run) => run.items);
    for (const { all } of passedIn(line, tokens).spans) if (EARLIER.test(line.slice(...all)) && itemsIn(tokens.filter((t) => at(t, all))).some((item) => itemsIn(tokens.filter((t) => !at(t, all))).includes(item))) line = line.slice(0, all[0]) + " ".repeat(all[1] - all[0]) + line.slice(all[1]);
  }
  // "3 cs drinks. Call Mike.", "Invoice to Joe's Diner"
  line = line.replace(NOTE, (words) => (tokensOf(words).some((t) => t.role === "known" || t.refused || NEGATIONS.has(t.words[0] ?? "")) ? words : blankly(words)));
  // "2 cs drinks, no substitutes"
  if (/\b(?:drinks|beverages|juices?|canned)\b/i.test(line)) line = line.replace(/\bno (?:substitut\w*|subs|alternatives?|replacements?)\b/gi, blankly);
  // "Treet and stew, no lids" is how to pack it.
  if (tokensOf(line.replace(PACK_IT, blankly)).some((t) => t.role === "known" && !t.refused)) line = line.replace(PACK_IT, blankly);
  // "Need drinks for the fiesta this weekend: mango, punch": what the list is for.
  line = line.replace(DRINKS_FOR, (words, at: number) => (at === 0 && !/\b(?:only|just)\b/i.test(words) && !tokensOf(words).some((t) => t.refused || NEGATIONS.has(t.words[0] ?? "") || BRANDS.includes(t.words[0] ?? "")) && tokensOf(line.slice(words.length)).some((t) => t.role === "known" && !t.refused) ? blankly(words) : words));
  // "Cancel the mango, keep the punch": keep is send. Not "keep the treet out", or "do you keep treet".
  line = line.replace(KEEPING, "send");
  // "AriZona, not the ones with mango" is "not mango".
  line = line.replace(/\b(not|no|skip|except)( (?:the )?(?:ones?|kinds?|flavou?rs?) (?:with|that (?:has|have))(?: the)?)(?=\s+(?:mango|watermelon|lemonade|fruit punch|punch)\b)/gi, (_, no: string, rest: string) => no + " ".repeat(rest.length));
  // "No AriZona: treet, clorox": the no is the brand's, and the list after it is what they want. "No pork: ..." and "no mango: ..." could be about the food.
  line = line.replace(new RegExp(String.raw`^(\s*${HI}(?:no|not|skip|minus|without|except)\s+(?:(?:any|more|the)\s+)*)([\p{L}\s]{3,30}?)((?:\s+(?:please|pls|plz|today|this (?:time|week|month)))?\s*):`, "iu"), (words, no: string, kind: string, gap: string) => {
    if (/^\s*(?:meats?|sausages?|fruit|beef|chicken)\s*$/i.test(kind) || (rangeOf(kind).length < 2 && !/clorox|cleaner/i.test(kind))) return words;
    return no + (/^canned/i.test(kind) ? "armour".padEnd(kind.length) : kind.replace(/\bjuice/i, "drink")) + blankly(gap) + ";";
  });
  // "No Clorox: treet, bleach": the bleach is theirs too.
  if (/clorox|cleaner/i.test(NOT_THESE.exec(line)?.[1] ?? "")) line = line.replace(/\bbleach\b/gi, "clorox");
  // "No rice: treet, stew": nothing we show.
  line = line.replace(new RegExp(String.raw`^(\s*${HI})(?:no|not|skip|minus|without|except)\s+(?:(?:any|more|the)\s+)*(?:${EXTRAS}|teas?)\s*:`, "i"), blankly);
  // "Canned goods, no Vienna": the shelf of cans is Armour's.
  line = line.replace(CANNED, (words, at: number) => {
    const after = line.slice(at + words.length);
    // "Canned goods: treet, stew" is a heading.
    if (/^\s*:(?!\s*(?:no|yes)\b)/i.test(after)) return blankly(words);
    // "For a camping trip": who and what it's for says nothing about which cans.
    const [toWhom] = /^\s+for\s[^,;.!?\n]*?(?=$|[,;.!?\n&+]|\s(?:and|plus|no|not|but|except|minus|without)\b)/i.exec(after) ?? [];
    const others = tokensOf(line.slice(0, at) + blankly(words) + (toWhom && !PETS.test(toWhom) && !tokensOf(toWhom).some((t) => t.role === "known" || t.refused || NEGATIONS.has(t.words[0] ?? "")) ? blankly(toWhom) + after.slice(toWhom.length) : after));
    if (others.some((t) => !t.refused && (t.role === "known" || (t.role === "unknown" && !isGoods(t.words[0] ?? "") && !FOR_WHOM.has(t.words[0] ?? "")))) || others.find((t) => t.start >= at)?.role === "unknown") return words;
    return (words.length < 6 ? "armo" : "armour").padEnd(words.length);
  });
  // "Hold the bleach, double the Vienna": the bottle, and not what's in it.
  if (!/clorox|toilet|bowl|cleaner/i.test(line)) line = line.replace(NO_BLEACH, "clorox");
  // "I'm good on tea, just the bleach": nothing we show.
  line = line.replace(GOOD_ON, (words, thing: string) => (tokensOf(thing).some((t) => t.role === "known" && !/^teas?$/i.test(t.typed)) ? words : blankly(words)));
  // "At the snack bar" is where, and not a snack.
  line = line.replace(/\bsnack(?= (?:bar|shop|stand)\b)/gi, blankly);
  // "Nix the lemonade, send watermelon instead": the first half says what it's instead of.
  line = line.replace(/(?<=\b(?:hold|drop|lose|nix|scratch|cancel)\s+[^,;.\n]{3,40}[,;.]?\s+(?:and\s+)?(?:send|add|double|just|give|get|bring)\b[^,;.\n]*)\s+instead(?=\W*(?:(?:please|pls|plz|thanks|thank you|thx|tnx|ty)\W*)*$)/i, blankly);
  line = pastExtras(line);
  for (const [i, way] of EMPTY_SHELF.entries())
    for (const found of typed.matchAll(way)) {
      const end = found.index + found[0].length;
      const [after = ""] = /^[^\n]*/.exec(typed.slice(end)) ?? [];
      if (i < 3 && tokensOf(after).some((t) => t.role === "known" || t.role === "unknown")) continue;
      for (const span of found.indices?.slice(1) ?? []) if (span) line = line.slice(0, span[0]) + " ".repeat(span[1] - span[0]) + line.slice(span[1]);
    }
  // "Armour other than Treet", "arizona aside from mango" are "except". Not "nothing other than", and not "besides mango I also need punch".
  line = line.replace(EXCEPTING, (words, thing: string, at: number) => {
    const [before = ""] = /[^,;.!?\n]*$/.exec(line.slice(0, at)) ?? [];
    const list = /(?:^|[.!?;\n])[^.!?;\n]*$/.exec(line.slice(0, at))?.[0] ?? "";
    const [after = ""] = /^[^.!?;\n]*/.exec(line.slice(at + words.length)) ?? [];
    const group = tokensOf(list).some((t) => t.role === "known") || /\b(?:any|all|every)(?:thing)?\b/i.test(list);
    if (!group || /\b(?:no|not|nothing|none|never|what|which|without)\b|n['’]?t\b/i.test(before) || /\b(?:also|too|as well)\b/i.test(after)) return words;
    return "except".padEnd(words.length - thing.length) + thing;
  });
  // "The tall mango the kids like" is the tall mango.
  line = line.replace(/(?<=\p{L}\s+)(?:that |which )?(?:the|my|our) (?:kids|customers|guys|staff|crew|regulars) (?:always |really |all )?(?:like|likes|love|loves|buy|ask for)(?=\s*(?:$|[,;.!?\n]))/giu, (words) => " ".repeat(words.length));
  // "Need Armour but only Treet" is "Armour, only Treet". Not "anything but just Treet".
  return line.replace(/(?<!\b(?:all|any\w*|every\w*|no\w*|last)\s+)\bbut(?=\s+(?:only|just|strictly)\s+(?!(?:if|when|not|no)\b))/gi, "   ");
}
const SIZE_AFTER_NO = /^(\W*(?:(?:hi|hey|hello|please|pls|plz|thanks|thank you|thx|tnx|ty)\b[\s,!.]*)*[^,;.!?\n]*?\p{L})\s*,?\s+(no|not|nix|minus)\s+(\p{L}[\p{L} ]*?)\s+(\d+(?:\.\d+)?\s*-?\s*(?:fl\.?\s*oz|oz|ounces?|packs?|pks?))(?=(?:\s*(?:please|pls|plz|thanks|thank you|thx|tnx|ty)\b)*\W*$)/iu;
/** "No mango or punch, just canned goods" is a list of what they won't take. */
const NONE_JUST = /\bno\s[^,;.\n]*\bor\s[^,;.\n]*\bjust\b/i;
/** "86 list: Treet, stew": the whole list is what they won't take, and where it ends is for a person to say. */
const LIST_OF_NO = /\b(?:86(?:['’]?e?d)?|no|do ?n['’]?t (?:send|order|want|need)|do not (?:send|order|want|need)|skip|cut|drop|banned|black|cancel(?:l?ed)?|discontinued|returned?|removed?|rejected|recalled|stopped|exclusion|exclude|out of stock) ?(?:list|items?|board|products?)\b\s*(?:for |this |today|week|month|:|-|is|are|\s)*[^.;!?\n]*(?:,|\band\b|&|\+|\n)/iu;
/** "Besides Armour, what do you have": anything but that. */
const WHAT_ELSE = /^\W*(?:besides|aside from|apart from|other than|except(?: for)?|not counting)\s[^.;!?\n]*\b(?:what|which|anything|do you|got)\b/i;
/** One of these is in every way of naming a second choice. */
const MAY_BE_EITHER = /\b(?:if|when|in case|unless|otherwise|else|back ?-?up|fall ?-?back|plan b|choice|option|pick|alternat\w+|prefer\w*|sub|substitute|replace|send)\b|\bno\b[^?]*\?/i;
const EARLIER = /\b(?:last|previous|other) (?:time|week|month|order|year|trip|round|shipment|delivery)\b|\byesterday\b/i;
const BESIDES = new RegExp(String.raw`(?<=^\s*${HI})(?:besides|along with|in addition to|on top of|aside from|other than)(?=\s[^.;!?\n]*?\b(?:(?:i|we)(?:['’]?ll| will)?\s+(?:also\s+|still\s+)?(?:need|want|take|get)|(?:also|please|pls)\s+(?:need|want|send|add|get|bring))\b)(?=[^.;!?\n]*\b(?:also|too|as well)\b)`, "iu");
/** "No drinks, just mango". `one` is what's left of the first when they've named the second. */
function pickedOne(line: string): { of: PublishedItem[]; one: PublishedItem[]; said: string } | undefined {
  const [, , first = "", , second = ""] = NO_JUST.exec(line) ?? [];
  if (!first || !second) return undefined;
  const named = (words: string) => {
    const tokens = tokensOf(words);
    if (!tokens.some((t) => t.role === "known") || tokens.some((t) => t.role === "unknown" && !/^(?:goods?|foods?|stuff)$/i.test(t.typed)) || foodAlone(tokens)) return [];
    const said = new Set(tokens.flatMap((t) => (t.role === "known" ? t.words : [])));
    return [...said].join() === "canned" ? PUBLISHED_ITEMS.filter((item) => item.category === "Canned Meats") : [...said].join() === "premium" ? itemsFor(new Set(["premium", "luncheon"])) : itemsFor(said);
  };
  const of = named(first);
  if (of.length === 0) return undefined;
  const alone = named(second);
  const kind = tokensOf(second).filter((t) => t.role === "known").flatMap((t) => t.words);
  const one = alone.length > 0 && alone.every((item) => of.includes(item)) ? alone : alone.length === 0 && kind.length > 0 ? of.filter((item) => kind.every((word) => findsBy(item, word))) : alone.filter((item) => of.includes(item));
  // "No Vienna, just original" is the original Vienna.
  const at = line.lastIndexOf(second);
  const from = alone.length === 0 && /^(?:the )?(?:original|regular|chicken)\b/i.test(second) && at >= 7 ? "vienna " : "";
  return { of, one, said: from + line.slice(at) };
}
/** "No Clorox, just toilet bowl cleaner": the no and the yes are put to one thing, and nobody but them can say which they mean. */
const sameThing = (typed: string) => {
  const picked = pickedOne(plainly(typed));
  return picked !== undefined && picked.one.length > 0 && picked.one.length >= picked.of.length;
};
const KEEPING = /(?<!\b(?:not|to|you|u|we|i|they|can|could|will|who|what|which|where)\s+|n['’]?t\s+)\bkeep\b(?=\s+(?:(?:the|my|our)\s+)?\p{L})(?!\s+(?:it|them|that|this|me|us|in|on|going|sending|your|a|an)\b)(?![^,;.!?\n]*\b(?:out|off|away|cold|frozen|fresh|from|separate|apart|back|aside|waiting|low|under|down|until|till|in|at(?!\s*\d)|on|your|clear)\b)/giu;
/** What an order can come without that we don't sell by itself. */
const PACK_IT = (() => {
  const thing = "(?:(?:plastic|paper|foam|extra|disposable|price|shipping) )?(?:lids?|straws?|utensils?|cutlery|napkins?|forks?|spoons?|knives|chopsticks|bags?|shopping bags?|(?:cup )?sleeves?|stirrers?|carriers?|trays?|boxes|labels?|stickers?|price ?tags?|plates|cups|ice|receipts?)";
  return new RegExp(String.raw`(?:(?<=[\s,;(–—-])(?:but|and|with)\s+)?(?<![\p{L}\p{N}])(?:no|without|w\/o|skip|hold|leave out|(?:i |we )?(?:do ?n['’]?t|do not) (?:need|want|send|include)|(?:i |we )?wo ?n['’]?t need)\s+(?:(?:the|any|more|extra)\s+)*${thing}(?:(?:\s*,\s*|\s+(?:and|or|&)\s+|\s*,\s*(?:and|or)\s+)(?:no\s+)?${thing})*(?:\s+(?:please|pls|plz|thanks?|needed))?(?=\s*(?:$|[,.;:!?)\n]|(?:just|only)\b))`, "giu");
})();
const NOTE = /(?<=[.,;!\n–—-]\s*)(?:(?:[Pp]lease|[Pp]ls)\s+)?(?:(?:[Ii]nvoice|[Bb]ill|[Rr]eceipt|[Cc]harge)(?:\s+(?:it|this|us))?\s+to\s+[^.;,!?\n]{2,40}|(?:[Cc]all|[Tt]ext|[Cc]ontact|[Mm]essage|[Aa]sk for)\s+\p{Lu}[\p{L}'’]+)(?=\s*(?:$|[.,;!\n]))/gu;
const DRINKS_FOR = /^\s*(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening))[ ,]+)?(?:(?:i|we)\s+)?(?:(?:need|want|looking for|ordering|order|get)\s+)?(?:(?:some|the|our|all)\s+)*(?:cold\s+)?(?:drinks|beverages|juices?|food|stuff|things|items|snacks|supplies|groceries)(?:\s+[\p{L}'’&-]+){0,8}\s*:/iu;
/** What's for them is another kind of food: "canned food for cats", "juice for a baby". */
const PETS = /\b(?:dogs?|cats?|pets?|pupp(?:y|ies)|kittens?|bab(?:y|ies)|infants?|toddlers?|newborns?|pigs?|chickens?|animals?)\b/i;
const CANNED = new RegExp(String.raw`(?<=^\s*${HI}(?:(?:all|any|what|which|the|your|our|just|only|need|want|send|get|give|bring|show|i|we|me|us|do|you|have|got|some|more|everything|in)\s+)*)(?:canned (?:goods?|foods?|items?|stuff)\b|cans\b(?=\s*(?:$|[,;:.!?\n(–—-]|(?:no|not|except|but|without|minus|only|please|pls|and|plus|for|do)\b)))`, "iu");
const NO_BLEACH = /(?<=\b(?:hold(?: off(?: on)?)?|drop|lose|nix|scratch|cancel|bin|ditch|cut|scrap|kill|(?:good|set|fine|stocked(?: up)?|loaded(?: up)?|done|covered) (?:on|with|for)|enough|plenty(?: of)?)\s+(?:(?:the|any|more|our|that)\s+)*)bleach\b/gi;
const GOOD_ON = /(?:\b(?:(?:i['’]?m|we['’]?re|i am|we are|am|are)\s+)?(?:(?:all|still|pretty|already)\s+)*)(?:good|set|fine|stocked(?: up)?|loaded(?: up)?|covered)\s+(?:on|with)\s+((?:(?:the|our)\s+)?(?!it\b|that\b|them\b|those\b|this\b)\p{L}+(?: (?:tea|rice|paper|towels|bags|sauce|water|milk|juice))?)\b(?=\s*(?:$|[,;.!\n]|\b(?:just|only|send|need|want|give|get|bring|keep|double|add|but|so)\b))/giu;
/** Things beside a can or a bottle on an order that nobody would look for inside one. */
const EXTRAS = String.raw`(?:(?:(?!(?:and|or|the|any|more|no|not|with|for|in|on|treet|vienna|stew|armour|arizona|clorox)\b)[a-z]+ )?(?:rolls|buns|tortillas|bagels|croissants|cookies|crackers|gloves|foil|fries|candy|batteries|diapers|charcoal)|spam|rice|corned beef|tuna|sardines|hot ?dogs?|(?:paper |hand )?towels?|toilet paper|tissues?|napkins|(?:trash|garbage) bags?|chips|noodles|ramen|coffee|bottled water|ice|coke|pepsi|sprite|sodas?|beer|(?:paper |foam )?(?:plates|cups)|wipes|detergent|dish soap|(?:(?:green|sweet|black|white|iced) )?teas?|arnold palmer)`;
/** "Treet, no rice": turned down, and nothing we show. */
const NO_EXTRA = new RegExp(String.raw`(?<=\S)(?:\s*[,;(–—-]+\s*|\s+)(?:but\s+)?(?:(?:no|not|skip|minus|hold)(?: the| any| more)?|(?:do(?:n['’]?t| not)) (?:need|want|send)(?: the| any| more)*)\s+${EXTRAS}(?:\s+(?:please|pls|thanks|today|this (?:time|week)))?\)?(?=\s*(?:$|[.!;\n]|,(?!\s*(?:and|or|&)\b)))`, "gi");
/** "Treet but not spicy": about one item, and more than its label tells. */
const NOT_LIKE = /(?:\s*[,;(–—-]+\s*|\s+)(?:but\s+)?not\s+(?:(?:the|too|so|very|a|any)\s+)*(?:spicy|smoked|smoky|carbonated|fizzy|sparkling|dented|damaged|crushed|expired|big|bigger|large|larger|small|smaller|huge|tiny|giant|jumbo|mini)(?:\s+(?:ones?|kinds?|cans?|bottles?|sizes?|packs?))?\)?(?=\s*[.!]*\s*$)/i;
/** "Clorox, not splashless", "Treet, not the turkey one": a kind we don't show. */
const NOT_THAT_ONE = /(?:\s*[,;(–—-]+\s*|\s+)(?:but\s+)?(?:no|not)\s+(?:(?:the|any|a)\s+)?((?!(?:the|any|a|for|to|in|on|at|sure|by|from|before|until|if|too|more|less|much|many|enough|rush|hurry|need|thanks?|thank|just|only|today|now|yet|here|there|it|that|this|these|those|them|both|all|same|me|us|mine|his|her|ours|out|left|good|bad|worry|problem|longer|way|deal|charge|fee|fresh|safe|strong|effective|real|full|available|great|bought|sold)\b|[\p{L}-]*(?:ing|ed)\b(?!\s+(?:ones?|kinds?|flavou?rs?|versions?)\b))[\p{L}-]+(?:\s(?!ones?\b|kinds?\b|flavou?rs?\b|versions?\b|please\b|pls\b)[\p{L}-]+)?)(\s+(?:ones?|kinds?|flavou?rs?|versions?))?(?:\s+(?:please|pls))?\)?(?=\s*(?:$|[.!;\n]|,(?!\s*(?:and|or|&)\b)))/giu;
const CLEANER = PUBLISHED_ITEMS.find((item) => item.brand === "Clorox") as PublishedItem;
const blankly = (words: string) => " ".repeat(words.length);
function pastExtras(line: string): string {
  if (REACTS.test(line) || CANT_HAVE.test(line)) return line;
  let past = line.replace(NO_EXTRA, blankly);
  past = past.replace(NOT_THAT_ONE, (words, thing: string, which: string | undefined, at: number) => {
    const said = fold(thing).split(" ");
    const strange = said.every((word) => !knownAs(word) && !misspelled(word) && !comesIn(word) && (!isContext(word) || word === "bbq") && !mayTurn(word) && !FILLER.has(word) && !NEUTRAL.has(word) && !/\d/.test(word)) && !/\b(?:scent(?:ed)?|fragrance|perfumed?|bleach|chlorine|ammonia|toxic|fumes?|chemicals?|acid|dye|latex|sugar|salt|sodium|soy|pork|\w*nuts?|dairy|milk|cheese|eggs?|gluten|wheat|sesame|fish|shellfish|shrimp|crab)\b|free$/i.test(thing) && !said.some((word) => INSIDE.has(word)) && (which !== undefined || dietRequest(`no ${thing}`, { names: PRINTED }) === null);
    // Of the cleaner, anything. Of a can or a bottle, only another kind of it: "not the turkey one".
    const cleaner = /\b(?:clorox|toilet|bowl|bleach)\b/i.test(line) && !tokensOf(line).some((t) => t.role === "known" && !findsBy(CLEANER, t.words[0] ?? ""));
    // "On the no list" isn't about a kind of it. "The big one" could be one of ours, when there's more than one.
    const beside = /^\s*[,;(–—-]/.test(words) || ["known", "amount"].includes(tokensOf(line.slice(0, at)).pop()?.role ?? "");
    const sized = /^(?:big|bigger|large|larger|small|smaller|tall|short|mini|jumbo|other|first|second|last)$/.test(said.join(" "));
    return beside && (cleaner ? strange || (sized && which && /\d/.test(line)) : strange && which && !sized) ? blankly(words) : words;
  });
  const like = past.replace(NOT_LIKE, blankly);
  if (like === past) return past;
  const runs = namedIn(tokensOf(like));
  return runs.length === 1 && runs[0]?.items.length === 1 ? like : past;
}
const EXCEPTING = new RegExp(String.raw`\b(?:other than|aside from|apart from|outside of|besides)(\s+(?:the |any |your |a )?(?=[\p{L}]))`, "giu");
/** Ways to pass on something that have no "no" in them. */
const PASSING = /\b(?:hold(?:ing)? off|off (?:limits|(?:the|our|my) (?:table|list|menu|order))|(?:steer|stay|keep)(?:ing)? (?:clear|away)|pass(?:ing)? on|(?:i['’]?m|we['’]?re|am|are) (?:so )?(?:over|done with|sick of|tired of)|had enough|(?:kill|axe|nix) (?:the|my|our)|a (?:rest|break|miss)\b|scratch|scrap|cancel|drop the|lose the|forget (?:about )?the|quit (?:the|sending)|stop (?:the|sending)|get rid of|can live without|too (?:big|small|large|heavy|sweet|salty|expensive|pricey))\b/i;
/**
 * "Armour, zero interest in stew": a group, then one of its own, with words between them we can't place. They may want
 * that one or be ruling it out, and no list of phrases covers every way to say so.
 */
function oneOfThose(tokens: Token[], named: Named[]): boolean {
  // Who they are, said ahead of the order, isn't about any of it, and neither is "almost out of".
  const first = tokens.findIndex((t) => t.role === "known");
  const from = tokens.reduce((last, t, i) => (i < first && t.role === "break" ? i : last), -1);
  const low = (i: number) => /^(?:almost|nearly|just|out|low|all|completely)$/i.test(tokens[i]?.typed ?? "") && tokens.slice(i, i + 3).some((t) => /^(?:of|on)$/i.test(t.typed));
  if (!tokens.some((t, i) => i > from && !low(i) && !JOINS.test(t.typed) && ((t.role === "unknown" && !isGoods(t.words[0] ?? "") && !/^teas?$/i.test(tokens[i + 1]?.typed ?? "")) || (t.role === "context" && !singlesOut(t.words[0], t.typed) && !ONLY.test(t.typed))))) return false;
  const loose = tokens.filter((t, i) => t.role === "known" && !named.some((run) => i >= run.from && i <= run.to));
  // "Canned meats, forget the treet". Not "does the watermelon have real juice".
  const kind = tokens.findIndex((t) => t === loose[0]) < Math.min(...named.map((run) => run.from)) ? itemsFor(new Set(loose.flatMap((t) => t.words))) : [];
  const groups = [...named.map((run) => run.items), kind].filter((items) => items.length > 1);
  // The words of the group itself aren't one of its own: "canned meats".
  const parts = [...named.map((run) => run.items), ...loose.filter((t) => kind.length === 0 || !["canned", "meat"].includes(t.words[0] ?? "")).map((t) => PUBLISHED_ITEMS.filter((item) => fold(item.name).split(" ").includes(t.words[0] ?? "")))];
  return groups.some((group) => parts.some((part) => part.length > 0 && part.length < group.length && part.every((item) => group.includes(item))));
}
/** "Treet 5, stew 0": none of those. */
const NONE = /(?:^|[\s=:(x])0(?=$|[\s,;)]|cs\b|cases?\b)/i;
/** "No 24/cs", "no 6 per case": we don't publish how many come in a case. */
const BY_THE_CASE = /\b(?:no|not)\s+(?:the\s+)?\d+\s*(?:\/|per\b|ea\b|each\b|x\s*\d)/i;
/** "Is delivery free" is about the price. */
const FREE_DELIVERY = /\b(deliver\w*(?:\s+\S+){0,2}?)\s+free\b(?!\s+(?:of|from)\b)/gi;
/**
 * True when they say "no" to something and we can't name every bit of it. Each "no" we did read, with one of our own words
 * after it and nothing strange, is taken out first. If the kit still hears a "no" in what's left, nothing goes on the shelf.
 */
function unreadNo(line: string, tokens: Token[]): boolean {
  const left = withoutRead(line, tokens).replace(/^((?:is|are|was|were|has|have|did)\b[^,;]*)\bdiscontinued\b/i, "$1");
  return PASSING.test(left) || NONE.test(left) || BY_THE_CASE.test(line) || saysNo(left.replace(FREE_DELIVERY, "$1").replace(RUN_OUT, (no, at: number, whole: string) => (isOut(whole, at) ? "" : no)), PRINTED);
}
/** Words we search by that aren't the name of anything. */
const DESCRIBES = new Set("original regular premium pack light lite gel canned iced rain clean spread lunch tall boy juice cocktail".split(" "));
/** Two kinds of one thing: "Chicken Vienna only, no original". */
const KINDS = [["armour-vienna-original", "armour-vienna-chicken"], ["armour-treet", "armour-premium-luncheon"]];
/** The line without each "no" we did read, and what it ruled out. */
function withoutRead(line: string, tokens: Token[]): string {
  let left = line;
  const drop = (from: number, to: number) => (left = left.slice(0, from) + " ".repeat(to - from) + left.slice(to));
  // It's read only when each word of it takes something of ours away.
  const takes = (t: Token) => t.words.some((word) => PUBLISHED_ITEMS.some((item) => findsBy(item, word)));
  // "Clorox, no original": a word that only describes has to take something from what they asked for, or it wasn't understood.
  const asked = runsIn(tokens.map((t) => (t.refused ? { ...t, role: "break" as const } : t))).flatMap((run) => run.items);
  const describes = (refused: Token[]) => {
    const words = refused.flatMap((t) => (t.role === "known" ? t.words : []));
    return words.length > 0 && asked.length > 0 && words.every((word) => DESCRIBES.has(word)) && !words.some((word) => PUBLISHED_ITEMS.some((item) => findsBy(item, word) && asked.some((one) => one === item || (item.brand === one.brand && KINDS.some((kinds) => kinds.includes(one.id) && kinds.includes(item.id))))));
  };
  const named = (refused: Token[], said = false) => refused.some((t) => t.role === "known" || refusedSize(t)) && !refused.some((t) => t.role === "unknown" || (t.role === "known" && !takes(t))) && (!describes(refused) || (said && refused.flatMap((t) => t.words).join() === "premium"));
  for (const { thing, all } of turnedAway(line, tokens)) if (named(tokens.filter((t) => t.start >= thing[0] && t.start < thing[1]), true)) drop(all[0] - (/\bbut\s+$/i.exec(line.slice(0, all[0]))?.[0].length ?? 0), all[1]);
  for (const [i, token] of tokens.entries()) {
    if (token.refused || !(NEGATIONS.has(token.words[0] ?? "") || token.words[0] === "but")) continue;
    const yes = token.words[0] === "but" ? 0 : harmlessTo(tokens, i);
    if (yes > 0) {
      drop(token.start, tokens[yes]?.end ?? token.end);
      continue;
    }
    let to = i + 1;
    while (tokens[to]?.refused || (tokens[to]?.role === "break" && tokens[to + 1]?.refused)) to++;
    // "Armour, but not the vienna": the "but" goes with what follows it.
    const from = tokens[i - 1]?.words[0] === "but" ? tokens[i - 1] : token;
    // "No Treet but Vienna please": this "but" turns to what they do want.
    const turn = tokens[to]?.words[0] === "but" && tokens[to + 1]?.role !== "context" ? tokens[to] : tokens[to - 1];
    if (named(tokens.slice(i + 1, to))) drop(from?.start ?? token.start, turn?.end ?? token.end);
  }
  return left;
}
/** Asking and ordering in Japanese, and marks. Any other writing beside an item could say anything. */
const PLAIN_JAPANESE = /ください|下さい|お願いします|おねがいします|ありますか|欲しい|ほしい|注文|値段|いくら|ケース|箱|本|個|缶|[のをはがと、。？！・\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}]|\u200D|\uFE0F/gu;
/**
 * The last check, the other way round. No list of ways to say no is ever finished, so a sentence with words that aren't
 * plain asking or ordering is one we may have misread. It gives the words we aren't sure of.
 */
function unsure(line: string, tokens: Token[]): string[] {
  const rest = PLAIN_ASKING.reduce((left, way) => left.replace(way, (_, ...parts) => (typeof parts[0] === "string" ? parts[0] : " ")), withoutRead(line, tokens)).replace(/\b(?:trash|garbage) (?=(?:bags?|liners?|cans?)\b)/gi, "").replace(/\b(?:hot dogs?|dish soap)\b/gi, "rice");
  const [foreign] = /(?!\p{Script=Latin})\p{L}+/u.exec(rest.replace(PLAIN_JAPANESE, "")) ?? [];
  if (foreign) return [foreign];
  // "Hii, this is Jun from the car wash, wanna get 2 cs arizona": what's said before the order names nothing of ours, so it can't turn it down.
  const pieces = rest.split(/(?<=[,.;!?\n])/);
  const first = pieces.findIndex((piece) => namedIn(tokensOf(piece)).length > 0);
  const order = first > 0 && ORDERS.test(pieces[first] ?? "") && !pieces.slice(0, first).some((piece) => fold(piece).split(" ").some(mayTurn)) ? pieces.slice(first).join("") : rest;
  // "For the tennis club", "for bingo night": who or what it's for, at the end of a piece, whatever they call it.
  const asked = order.replace(/\bfor ((?:[\p{L}'’-]+ ?){1,4})(?=\s*(?:$|[,.;?!\n]))/giu, (whole, who: string) => (fold(who).split(" ").some((word) => mayTurn(word) || NOWHERE.has(word) || knownAs(word)) ? whole : " "));
  // "Can the toilet bowl cleaner": with nothing asked after the name, "can" means throw it out.
  if (/^\s*(?:please\s+)?can the\b/i.test(line) && tokens.every((t) => t.role === "known" || /^(?:please|can|the)$/i.test(t.typed))) return ["can"];
  // "Besides Treet" by itself could be all but Treet, or Treet and more.
  const [besides] = /^\s*(?:besides|aside from|apart from|other than|outside of)\b(?=[^,;.!?\n]*$)(?![^\n]*\b(?:need|want|also|send|get|order|take)\b)/i.exec(line) ?? [];
  if (besides) return [besides.trim()];
  // "Treet, ugh" isn't a second item.
  const [groan] = /(?<=[,.;:!?…-]\s*)(?:u+gh+|ew+|yu+ck+|bleh|blah|meh|yikes|ha+|as if|good one)(?=\s*(?:[,.;!?…]|$))/i.exec(line) ?? [];
  if (groan) return [groan];
  const long = /\S{40,}/.exec(rest);
  if (long) return [long[0]];
  return unsureWords(asked, knowing(line, tokens), splitOrder(asked, { names: PRINTED }), (part) => namedIn(tokensOf(part)).length > 0);
}
/** The words we can place: our own, however they spelled them, what people buy, and who it's for. */
function knowing(line: string, tokens: Token[]): (word: string) => boolean {
  // Read as one of our names, run together or misspelled.
  const read = new Set(tokens.filter((t) => t.role === "known" || t.amount || (t.role === "neutral" && COUNTER.test(t.typed))).flatMap((t) => fold(t.typed).split(" ")));
  // "Does treet have a pull tab" is answered with "We can't tell", whatever it asks after.
  for (const word of insideOf(line) ?? []) read.add(word);
  return (word) => KNOWN.has(word) || read.has(word) || OURS.has(word) || FOR_WHOM.has(word) || isPlain(word) || (isGoods(word) && !/^(?:trash|dip|wrap|bucket)/.test(word));
}
/** What we publish about ourselves, how people ask what's in something, and two everyday kinds of rice. None of these can turn a sentence around. */
const OURS = new Set("pacific grocers export exports exporting freight cargo sea air contain contains containing til everything something yo jasmine calrose".split(" "));
/** The start of an order, or of a question about one. */
const ORDERS = /^\s*(?:(?:and|so|ok|okay|pls|please|just|i|we|u|you|can|could|would|may|hi|hey)\s+)*(?:\d|(?:a|half a|one|two|three|four|five|six|ten) (?:case|cases|cs|pallet|dozen)|need|want|wanna|get|got any|any|order|looking for|send|bring|add|have any|do (?:you|u)|does|price|how (?:much|many)|lemme get|gimme)\b/i;
/** "For the trash" and "for nobody" are no one's order. */
const NOWHERE = new Set("nobody somebody cares noone none now others other trash garbage bin dump birds dogs rats pigs landfill us me reasons reason rash heartburn allergy allergies good".split(" "));
/** Who it's for, what for, and how it gets there: the things a buyer on an island names beside an item. Things and places only, never a word for what they think of it. */
const FOR_WHOM = new Set(
  ("sumthin canoe canteen voicemail quarterly biweekly bimonthly typhoon typhoons hurricane storm supplies supply stocking kit kits emergency shipment shipments shipping expiration expiry program programs project sari station stations apartment apartments condo condos villa villas barracks dorm dorms golf course courses football soccer softball baseball basketball volleyball league camping camp camps hike hiking race marathon " +
    "airport airline airlines cruise tour tours bus buses van dive diving jobsite construction site sites worksite clubhouse pavilion park parks library museum temple mosque chapel convent parish nursing care center centers centre camper luau memorial retreat seminar training workshop orientation ceremony parade inauguration homecoming prom exam exams semester " +
    "household housekeeping driver cleaning crew shift night breakroom pantry shelf shelves aisle display dock forklift trailer reefer hospital ward caregiver senior seniors veterans troops soldiers sailors airmen students teachers nurses guard guards fishermen divers surfers players neighbors coworkers cousin cousins auntie uncle nana tata mama papa grandma grandpa mother father mom dad wife husband son daughter brother sister " +
    "commissary exchange px bx nex karaoke tenant tenants landlord renters rate rates box boxes lanai backyard garage office teachers lounge gate area loading hardware mall flyer flyers asked asks").split(" "),
);
/** Whole ways of asking with a word in them that means something else in other company. The first group, where there is one, stays. */
const PLAIN_ASKING = [
  // "Mango or punch, idc which": how they'd choose between the two.
  /(?<=\bor\b[^;.\n]{2,60}?)\b(?:idc|i don['’]?t care|don['’]?t (?:care|mind)|no preference|(?:not|isn['’]?t) picky)\b/gi,
  /\b(?:running low on|running low|low on|(?:ran|run|running|a bit|a little) short on|(?:ran|run|running|are|were|we['’]?re|is|i['’]?m|all|almost|nearly|just|totally|completely)(?: (?:all|almost|nearly|just|totally|completely|clean))* out of|^\s*out of)\b/gi,
  /\banything (?:from|by|in|with)\b/gi,
  /\bleft (?:(?:you|u|yall) )?(?:a )?(?:voicemail|voice mail|vm|message|msg)\b|\bany updates?\b/gi,
  /\bran thru\b|\bin a bit\b|\bwe can use\b|\bco-?op\b|\bhold on\b(?= (?:let|a sec|one sec))|\bleaving (?=(?:on |this |next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day\b|today|tomorrow|tonight)/gi,
  // "Do the Armour cans have pull tops", "does treet need refrigeration": a question about it, whatever it asks after.
  new RegExp(String.raw`^\s*(?:do|does|is|are|will|can)\s+(?:the |your |those |these )?(?:${VOCABULARY.join("|")})\b[^,;.\n]{0,40}?\s(?:have|need|come|require|include)\b(?! to\b| no\b|[^,;.\n]*\b(?:refunds?|returns?|exchange)\b)[^,;.\n]*\??\s*$`, "gi"),
  /\b(?:no|not|don['’]?t|haven['’]?t|do not)\b(?![^,;.\n]*\b(?:room|space|use|need|interest|appetite|love)\b)( [^,;.\n]{1,40}?) left\b(?! (?:off|out)\b)/gi,
  /\b(?:have|got)(?![^,;.\n]*\b(?:room|space|use|need|interest|appetite|love)\b)( [^,;.\n]{1,40}?) left\b(?=\s*(?:$|[?,;.\n]))/gi,
  /\bhold(?= \d+ (?:cases?|cs|cans|bottles|packs?|pallets?)\b)/gi,
  /^((?:is|are|was|were|has|have|did)\b[^,;]*)\bdiscontinued\b/gi,
  FREE_DELIVERY,
];
const insideOf = (typed: string) => asksInside(typed, (word) => knownAs(fold(word)) !== undefined && !BRANDS.includes(knownAs(fold(word)) ?? ""));

/** "treet, x clorox", "❌ mango": crossed out. Not "2 x treet" or "treet x 5". */
function crossed(tokens: Token[], i: number): boolean {
  const next = tokens[i + 1];
  return /^[x✗✘✖×❌🚫⛔]\uFE0F?$/iu.test(tokens[i]?.typed ?? "") && next?.role === "known" && !tokens[i - 1]?.amount && !/\d$/.test(tokens[i - 1]?.typed ?? "");
}
/** "no treet, vienna or clorox": the "no" runs through the commas to the end of a list that closes with "or" or "and". */
function listsOn(tokens: Token[], comma: number): boolean {
  if (tokens[comma]?.typed !== ",") return false;
  for (let i = comma + 1; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token || (token.role === "break" ? !JOINS.test(token.typed) && token.typed !== "," : token.role !== "known" && token.role !== "unknown" && token.role !== "neutral")) return false;
    if (JOINS.test(token.typed) && tokens[i - 1]?.typed !== ",") return ["known", "unknown"].includes(tokens[i + 1]?.role ?? "");
    if (JOINS.test(token.typed)) return true;
  }
  return false;
}

/** "no 6-pack", "not the 20 oz", "no cans": a package they don't want, not one to look for. */
const refusedSize = (token: Token) => token.refused === true && ((token.amount !== undefined && token.amount.kind !== "count") || comesIn(token.words[0]) !== undefined);
/** Whether a package they turned down is this item's. */
const packedAs = (item: PublishedItem, { amount, words }: Token) => (amount ? agrees(item, amount) : comesIn(words[0])?.(item) === true);

/** "Arizona cans", "20 oz bottle": the package they want. "Can" is mostly the other word, so by itself it has to follow a name and end the thought. */
function heldIn(tokens: Token[], i: number): "can" | "bottle" | undefined {
  const token = tokens[i];
  if (!token || token.refused) return undefined;
  if (token.amount) return token.amount.holder as "can" | "bottle" | undefined;
  const [word = ""] = token.words;
  // "Treet and bottled water", "2 bottles of soy sauce": how something else comes.
  let next = i + 1;
  while (tokens[next]?.typed.toLowerCase() === "of") next++;
  if (tokens[next]?.role === "unknown" && isGoods(tokens[next]?.words[0] ?? "")) return undefined;
  if (/^(?:bottles?|btls?|bottled)$/.test(word)) return "bottle";
  if (/^(?:cans|tins?|canned)$/.test(word)) return "can";
  const [before, after] = [tokens[i - 1], tokens[i + 1]];
  return word === "can" && before && before.role !== "break" && (!after || after.role === "break" || after.amount || /^(?:pl(?:ea)?[sz]e?|th?(?:an)?[kx]s?|for|by|prices?|pricing|in|and|or)$/i.test(after.typed)) ? "can" : undefined;
}

const JOINS = /^(?:and|n|nd|or|nor|plus|[&+/])$/i;

type Role = "filler" | "neutral" | "amount" | "break" | "known" | "context" | "unknown";
interface Token {
  role: Role;
  start: number;
  end: number;
  /** Folded, and corrected where it was one of our names misspelled. */
  words: string[];
  typed: string;
  amount?: Amount;
  /** Not finished: "toil", "24 pa". */
  half?: boolean;
  /** "no chicken" */
  refused?: boolean;
  /** Turned down, or the next thing on the list: "no treet and vienna". */
  either?: boolean;
  slipped?: boolean;
}

function bareSize(typed: string): Amount | undefined {
  const n = Number(/^(\d{1,2})(?:['’]?s)?$/.exec(typed)?.[1]);
  return ([{ kind: "size", n, unit: "oz" }, { kind: "pack", n }] satisfies Amount[]).find((amount) => PUBLISHED_ITEMS.some((item) => agrees(item, amount)));
}
/** "Fruit punch + 10 bags 50 lb rice": the size in a part of the line that names only something else is that thing's. */
function ourSizes(tokens: Token[]): Token[] {
  const part = (i: number) => {
    let [from, to] = [i, i];
    while (from > 0 && tokens[from - 1]?.role !== "break") from--;
    while (to < tokens.length - 1 && tokens[to + 1]?.role !== "break") to++;
    return tokens.slice(from, to + 1);
  };
  return tokens.filter((token, i) => !token.amount || token.amount.kind === "count" || !part(i).some((t) => t.role === "unknown") || part(i).some((t) => t.role === "known"));
}
const wantedAmount = (token: Token) => (token.amount && !token.refused ? [token.amount] : []);

const NATURE = /^\s*(?:(?:hi|hello|hey|ok|so)[,!]?\s+)?(?:is|are)\s+(?!(?:you|u|we|i|they|there|it)\b)[^,;.?!\n]+?\s[\p{L}-]+\s*\??\s*$/iu;
/** What "is Treet pork" asks after, when it's something a label would say. */
const natureOf = (line: string, tokens: Token[]) => {
  const last = tokens[tokens.length - 1];
  return NATURE.test(line) && last?.role === "context" && last.words[0] !== undefined && !isContext(last.words[0]) ? last.words : null;
};
/** A stop after one of these belongs to the word. */
const SHORTENED = /^(?:\p{L}|excl|exc|ex|incl|approx|fl|ozs?|lbs?|cs|ct|pcs?|pkgs?|pks?|doz|ctns?|btls?|st|dr|mrs?|ms|jr|sr|ave|blvd|rd|vs|etc|inc|co|corp|ltd|max|min|qty|orig|reg|prem|choc|tel|ph|ext|attn|(?:\p{L}\.)+\p{L}?)\.$/iu;
/** A no in a hurry. The kit hears these too, so one that isn't read here still brings nothing out. */
const SHORT_NO = new Map([...["cept", "xcept", "xcpt", "exept", "excpt", "excep", "excet", "xept", "excepting", "excl", "exc"].map((word) => [word, "except"] as const), ...["w o", "w out", "wo", "wout", "witout", "whitout", "withot", "sans"].map((word) => [word, "without"] as const)]);
const COUNTER = /^(?:[bcdfghjklmnpqrstvwxyz]{2,5}|ea|each|csa|csae|caes|caese|csse|cass|cae)$/i;
/** "Don't skip the Treet", "never leave out the stew": two that make a yes. */
const DOUBLE_NO = /^(?:dont|do not|never) (?:ever )?(?:skip|omit|miss|leave (?:out|off)|cancel|run out of|skimp on)\b/;
/**
 * "Don't forget", "without delay", "no-fee delivery": a "no" that turns nothing down, by the kit's reading of the words up to the
 * next thing they name. It gives the last of those words, or 0. What comes after them is still wanted.
 */
function harmlessTo(tokens: Token[], no: number): number {
  const apart = tokens[no]?.words[0] === "not" && tokens[no - 1]?.words[0] === "do";
  const first = apart ? "dont" : (tokens[no]?.words[0] ?? "");
  const [second = ""] = tokens[no + 1]?.words ?? [];
  // "Treet? Not today" and "no substitutes like Treet" may be harmless to a kitchen, and here they'd still turn the item down.
  if (!/^(?:dont|never|without|nothing)$/.test(first) && !(first === "no" && /^(?:fee|charge|cost|delays?|more|less)$/.test(second))) return 0;
  let to = no;
  while (to - no < 5 && tokens[to + 1] && !["break", "known", "amount"].includes(tokens[to + 1]?.role ?? "") && !/^\d/.test(tokens[to + 1]?.typed ?? "")) to++;
  const word = (t: Token | undefined) => fold(t?.typed ?? "").replace(/ /g, "");
  if (tokens.slice(no, to + 1).some((t) => /^(?:sub|swap|switch|like|such)/.test(word(t)))) return 0;
  // With something after it, the last word doesn't end the thought.
  const next = tokens[to + 1] && tokens[to + 1]?.role !== "break" ? " x" : "";
  for (let end = to; end > no; end--) {
    const said = [first, ...tokens.slice(no + 1, end + 1).map(word)].join(" ").replace(/(?<= )any (?=(?:further|more) )/, "");
    if (DOUBLE_NO.exec(said)?.[0] === said || /^\W*$/.test(withoutHarmless(` ${said}${end === to ? next : " x"} `).replace(/\bx\b/, ""))) return end;
  }
  return 0;
}
function tokensOf(line: string): Token[] {
  const { found, rest } = takeAmounts(line);
  const tokens: Token[] = found.map(({ amount, start, end }) => ({ role: "amount", start, end, words: [], typed: line.slice(start, end), amount }));
  const pieces = new RegExp(`w/(?:o(?:ut)?)?(?=\\s)|[,;&+/\\n]|[.?!:](?=\\s)|(?<=\\s)[–—-]{1,2}(?=\\s)|—|[^\\s${TAKEN},;&+/?!:()[\\]"“”–—-]+`, "gi");
  let before: Token | undefined;
  // "Treetx5" and "stew5" are a name and how many.
  const apart = [...rest.matchAll(pieces)].flatMap(({ 0: typed, index: start }) => {
    const [, name = ""] = /^(\p{L}{3,}?)(?:x?\d+(?:x|#)?|x)$/iu.exec(typed) ?? [];
    return name && knownAs(fold(name)) && !knownAs(fold(typed)) ? [{ 0: name, index: start }, { 0: typed.slice(name.length), index: start + name.length }] : [{ 0: typed, index: start }];
  });
  for (const { 0: typed, index: start } of apart) {
    const token: Token = { role: /^(?:[,;&+/\n.?!:]|[–—-]{1,2})$/.test(typed) ? "break" : "unknown", start, end: start + typed.length, typed, words: [] };
    // "I don't need. Watermelon please": the stop at the end of a word ends the thought. Not after "oz.", "St." or "no. 10".
    const stop = token.role === "unknown" && typed.endsWith(".") && /^\s/.test(line.slice(token.end)) && !SHORTENED.test(typed) && !(/^no\.$/i.test(typed) && /^\s*\d/.test(line.slice(token.end)));
    if (stop) Object.assign(token, { typed: typed.slice(0, -1), end: token.end - 1 });
    const typedAs = token.role === "unknown" ? fold(token.typed) : "";
    const word = SHORT_NO.get(typedAs) ?? typedAs;
    if (word) token.words = [word];
    // "water melon"
    const joined = single(`${before?.words[0] ?? ""}${word}`);
    if (word && before?.words[0] && /^[\s-]*$/.test(line.slice(before.end, start)) && KNOWN.has(joined) && !(KNOWN.has(before.words[0]) && KNOWN.has(word))) {
      Object.assign(before, { role: "known", words: [joined], end: token.end, typed: line.slice(before.start, token.end) });
      before = undefined;
    } else {
      tokens.push(token);
      before = token;
    }
    if (!stop) continue;
    tokens.push((before = { role: "break", start: token.end, end: token.end + 1, typed: ".", words: [] }));
  }
  tokens.sort((a, b) => a.start - b.start);
  for (const [i, token] of tokens.entries()) {
    // "Toilet bowel cleaner"
    if (/^bowels?$/.test(token.words[0] ?? "") && (tokens[i - 1]?.words[0] === "toilet" || /^clean/.test(tokens[i + 1]?.words[0] ?? ""))) Object.assign(token, { role: "known", words: ["bowl"] });
  }

  const open = (i: number) => (tokens[i]?.role === "unknown" ? tokens[i]?.words[0] : undefined);
  const unfinished = /[\p{L}\p{N}]$/u.test(line) ? tokens.length - 1 : -1;
  for (let i = 0; i < tokens.length; i++) {
    const phrase = FILLER_PHRASES.find((words) => words.every((word, n) => open(i + n) === word));
    if (phrase) {
      for (const token of tokens.slice(i, i + phrase.length)) token.role = "filler";
      continue;
    }
    const token = tokens[i];
    const word = open(i);
    // "Treet n vienna", but not "n beef stew", which may turn into a "no".
    if (word === "n" && (i === 0 || tokens[i - 1]?.role === "break")) continue;
    if (token && word) Object.assign(token, roleOf(word, i === unfinished));
    // A lone "%" or "@" has no word in it, so it doesn't change what they named.
    else if (token?.role === "unknown") token.role = "context";
  }
  // "4 csa treet", "2 pkgs beef stew": right after a number and before one of ours, letters nobody could say out loud are what they count it by.
  for (const [i, token] of tokens.entries()) if (token.role === "unknown" && COUNTER.test(token.typed) && !isGoods(token.words[0] ?? "") && tokens[i + 1]?.role === "known" && (tokens[i - 1]?.amount || /^(?:\d+|an?|half|another)$/i.test(tokens[i - 1]?.typed ?? ""))) token.role = "neutral";
  // "Arizona green tea" is one of theirs we haven't shown, as "arizona sweet tea" is.
  for (const [i, token] of tokens.entries()) if (token.role === "context" && /^(?:green|black|white|red)$/i.test(token.typed) && /^teas?$/i.test(tokens[i + 1]?.typed ?? "")) token.role = "unknown";
  // "All three tall boys", "the four arizonas": how many there are of what's named next.
  for (const [i, token] of tokens.entries()) if (/^(?:two|three|four|five|six|2|3|4|5|6)$/i.test(token.typed) && /^(?:all|the|your|both)$/i.test(tokens[i - 1]?.typed ?? "") && tokens[i + 1]?.role === "known") token.role = "neutral";
  // "Three Treet" is "3 Treet".
  for (const [i, token] of tokens.entries()) if (token.role === "unknown" && /^(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)$/i.test(token.typed) && (tokens[i + 1]?.role === "known" || (["known", "context"].includes(tokens[i - 1]?.role ?? "") && [undefined, "break", "filler"].includes(tokens[i + 1]?.role)))) token.role = "context";
  // "Not the chicken one", "not the premium one"
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token?.role !== "known" || !/^(?:ones?|kind|flavou?r|version)$/i.test(tokens[i + 1]?.typed ?? "") || tokens[i + 2]?.role === "unknown") continue;
    // Said right after the name, it's part of it: "vienna sausage chicken flavor".
    const chicken = token.words.join() === "chicken" && tokens[i - 1]?.role !== "known" && tokens.some((t) => t.words[0] === "vienna");
    if (chicken || token.words[0] !== "chicken") Object.assign(token, { words: chicken ? ["vienna", "chicken"] : token.words, end: tokens.splice(i + 1, 1)[0]?.end });
  }
  // "Is Treet pork?", "is the chicken vienna spicy": the last word is what they ask about it, not part of its name.
  const asked = tokens[tokens.length - 1];
  if (NATURE.test(line) && tokens.length > 2 && asked && (asked.role === "unknown" || (asked.role === "known" && ["pork", "beef", "chicken", "meat", "cold"].includes(asked.words[0] ?? ""))) && tokens.slice(0, -1).some((t) => t.role === "known" && !["meat", "canned"].includes(t.words[0] ?? ""))) asked.role = "context";
  // Four letters are too few to guess from alone.
  const sure = tokens.some((t) => t.role === "known" && !(t.slipped && t.typed.length === 4));
  for (const token of tokens) if (token.slipped && token.typed.length === 4 && !sure) Object.assign(token, { role: "unknown", words: [fold(token.typed)], slipped: false });
  // "no chicken, only original", "anything but treet": what they rule out isn't what they're looking for.
  // "not sure if you have treet" and "no. 10 can" rule nothing out.
  let refusing = false;
  // "Treet (not premium) and beef stew": a "no" said in brackets ends with them.
  let closes = Infinity;
  // "No: treet, mango"
  let listing = false;
  const out = turnedAway(line, tokens);
  // "Treet rather than mango": what says so isn't part of a name.
  for (const { all: [from, to] } of passedIn(line, tokens).spans) for (const token of tokens) if (token.role === "unknown" && token.start >= from && token.start < to) token.role = "context";
  const heard = (at: number) => out.some(({ thing, all }) => at >= all[0] && at < all[1] && (at < thing[0] || at >= thing[1]));
  const empty = new Set([...line.matchAll(RUN_OUT)].map((found) => found.index).filter((at) => isOut(line, at)));
  let yes = -1;
  for (const [i, token] of tokens.entries()) {
    if (token.typed === ":") listing = refusing;
    else if (/^[.;\n?!]$/.test(token.typed)) listing = false;
    if (token.start >= closes) [refusing, closes] = [false, Infinity];
    if (out.some(({ thing: [from, to] }) => token.start >= from && token.start < to)) token.refused = true;
    const [word = ""] = token.words;
    if (NEGATIONS.has(word) && i > yes) {
      yes = harmlessTo(tokens, i) || yes;
      for (const said of yes > i ? tokens.slice(i, yes + 1) : []) if (said.role === "unknown") said.role = "context";
      // "No-fee delivery" asks after free delivery.
      if (yes > i && /^(?:fee|charge|cost)$/.test(tokens[i + 1]?.words[0] ?? "")) token.role = "filler";
    }
    if (i <= yes) {
      refusing = false;
      continue;
    }
    const but = word === "but" && anyBut(tokens, i);
    if (but || (NEGATIONS.has(word) && !token.typed.endsWith(".") && !empty.has(token.start) && !heard(token.start))) {
      refusing = true;
      const end = line.lastIndexOf("(", token.start) > line.lastIndexOf(")", token.start) ? line.indexOf(")", token.start) : -1;
      closes = end < 0 ? Infinity : end;
    }
    else if (crossed(tokens, i)) refusing = true;
    // "Arizona, no 20s": the number on one of our packages, with the ounces left off.
    else if (refusing && !token.amount && bareSize(token.typed)) Object.assign(token, { role: "amount", words: [], refused: true, amount: bareSize(token.typed) });
    else if (token.role === "break" ? token.typed !== ":" && !(listing && token.typed === ",") && !JOINS.test(token.typed) && !listsOn(tokens, i) : token.role === "context" || word === "have" || word === "has" || word === "got") refusing = false;
    else if (refusing) token.refused = true;
  }
  either(tokens);
  // "No 6-pack Armour" turns down the 6-packs, not Armour, unless they name something else they do want.
  const wanting = tokens.some((t) => !t.refused && (t.role === "known" || t.role === "unknown"));
  for (let i = 0; !wanting && i < tokens.length; i++) {
    if (!refusedSize(tokens[i] as Token)) continue;
    let to = i + 1;
    while (tokens[to]?.refused && tokens[to]?.role !== "break") to++;
    const names = tokens.slice(i, to).filter((t) => t.role === "known");
    const all = itemsFor(new Set(names.flatMap((t) => t.words)));
    if (all.some((item) => packedAs(item, tokens[i] as Token)) && all.some((item) => !tokens.some((t) => refusedSize(t) && packedAs(item, t)))) for (const name of names) name.refused = false;
  }
  return tokens;
}

/** "Anything but Treet", "any flavor but watermelon", "all arizona but the mango": all of them, less one. */
function anyBut(tokens: Token[], but: number): boolean {
  let i = but - 1;
  if (/^(?:any|every)thing$/.test(tokens[i]?.words[0] ?? "")) return true;
  while (tokens[i] && (tokens[i]?.role === "known" || /^(?:the|your|our|of|them|it|ones?|flavou?rs?|kinds?|types?|items?|products?|cans?|bottles?|drinks?|brands?|varieties|variety|sizes?|other)$/.test(tokens[i]?.words[0] ?? ""))) i--;
  if (!/^(?:any|every|all)$/.test(tokens[i]?.words[0] ?? "")) return false;
  const next = tokens.slice(but + 1).find((t) => !/^(?:the|your|a|for)$/.test(t.words[0] ?? ""));
  return i === but - 1 || next?.role === "known";
}
const A_KIND = new Set("original regular premium chicken lite light gel".split(" "));
/**
 * "Treet not premium and beef stew": the "no" named only a kind, and what follows the "and" is a whole item, so that's more
 * of the order. "Beef stew, no treet and vienna" could go either way, and then nothing is guessed. In "arizona except mango
 * and punch" both are out of the ones just named.
 */
function either(tokens: Token[]): void {
  for (let i = 0; i < tokens.length; i++) {
    if (!tokens[i]?.refused || !/^(?:and|n|&|\+|plus)$/i.test(tokens[i]?.typed ?? "")) continue;
    let [from, to] = [i, i];
    while (tokens[from - 1]?.refused) from--;
    while (tokens[to + 1]?.refused && tokens[to + 1]?.role !== "break") to++;
    const words = (some: Token[]) => new Set(some.flatMap((t) => (t.role === "known" ? t.words : [])));
    const [turned, next] = [tokens.slice(from, i), tokens.slice(i + 1, to + 1)];
    const more = itemsFor(words(next));
    const before = runsIn(tokens.slice(0, from).filter((t) => !t.refused));
    if (more.length === 0 || words(turned).size + turned.filter(refusedSize).length === 0 || before.length === 0) continue;
    // Whole things they'd named, and both of these among them.
    if (before.some((run) => more.every((item) => run.items.includes(item)))) continue;
    // "2 cases arizona, no mango, and 2 cases treet": the no has no amount, and what follows the "and" has one of its own. Or the no took one of a group, and they go on to ask for something else.
    const off = itemsFor(words(turned));
    const oneOf = off.length > 0 && before.some((run) => run.items.length > 1 && off.every((item) => run.items.includes(item)));
    const fresh = (next[0]?.amount?.kind === "count" && !turned.some((t) => t.amount)) || (oneOf && /^(?:\d|(?:need|want|send|get|give|bring|order|add|also)$)/i.test(next[0]?.typed ?? ""));
    const kind = fresh || turned.every((t) => t.role !== "known" || t.words.every((word) => A_KIND.has(word)));
    if (kind) for (const t of tokens.slice(i, to + 1)) t.refused = false;
    else for (const t of next) t.either = true;
  }
}

function roleOf(word: string, last: boolean): Partial<Token> {
  // A price, a range, a date: kept as typed, and never part of a name.
  if (/^x?\d|^x$/.test(word)) return { role: "context" };
  if (FILLER.has(word)) return { role: "filler" };
  const plain = knownAs(word);
  if (plain) return { role: "known", words: [plain], slipped: SHORT.has(word) && !["ice", "teas", "tret", "armo"].includes(word) };
  if (word === "and" || word === "or" || word === "plus") return { role: "break" };
  if (NEUTRAL.has(word)) return { role: "neutral" };
  if (isContext(word)) return { role: "context" };
  const apart = pulledApart(word);
  if (apart) return { role: "known", words: apart };
  const longer = VOCABULARY.filter((name) => name.startsWith(word));
  const sure = longer.find((name) => word.length >= (SURE[name] ?? 99));
  if (last && sure) return { role: "known", words: [sure] };
  if (last && (longer.length > 0 || word.length < 3 || [...PACKAGE_WORDS, ...TOPIC_WORDS].some((known) => known.startsWith(word)))) return { half: true };
  const meant = misspelled(word);
  return meant ? { role: "known", words: [meant], slipped: true } : {};
}

// ---------- the items ----------

/** For each item, the words that may describe it, and what has to be among them. Any other word makes it a different thing. */
const LINES: Record<string, { may: string; is: (has: (word: string) => boolean) => boolean }> = {
  "armour-treet": { may: "armour treet original luncheon lunch meat canned", is: (has) => has("treet") || has("luncheon") || (has("lunch") && has("meat")) },
  "armour-premium-luncheon": { may: "armour premium luncheon lunch meat canned pork", is: (has) => has("luncheon") || (has("lunch") && has("meat")) || ((has("premium") || has("pork")) && has("armour")) },
  "armour-potted-meat": { may: "armour potted meat canned spread", is: (has) => has("potted") },
  "armour-vienna-original": { may: "armour vienna sausage original regular canned", is: (has) => has("vienna") || has("sausage") },
  "armour-vienna-chicken": { may: "armour vienna sausage chicken canned", is: (has) => has("vienna") || has("sausage") },
  "armour-beef-stew": { may: "armour beef stew canned", is: (has) => has("stew") },
  "arizona-fruit-punch": { may: "arizona fruit punch juice cocktail drink beverage tall boy", is: (has) => has("punch") },
  "arizona-watermelon": { may: "arizona watermelon fruit juice cocktail drink beverage tall boy", is: (has) => has("watermelon") },
  "arizona-mucho-mango": { may: "arizona mucho mango fruit juice cocktail drink beverage tall boy", is: (has) => has("mango") || has("mucho") },
  "arizona-golden-bear": {
    may: "arizona jack nicklaus golden bear lite light lemonade strawberry drink juice beverage",
    is: (has) => has("nicklaus") || (has("golden") && has("bear")) || has("lemonade") || has("strawberry") || (has("arizona") && (has("lite") || has("light"))),
  },
  "clorox-toilet-bowl-bleach": {
    may: "clorox toilet bowl cleaner cleaning clean bleach gel rain household",
    is: (has) =>
      (has("toilet") && ["bowl", "cleaner", "cleaning", "clean", "bleach", "gel", "clorox"].some(has)) ||
      (has("bowl") && ["cleaner", "cleaning", "bleach", "gel", "clorox"].some(has)) ||
      (has("rain") && has("clean")) ||
      (has("clorox") && ["cleaner", "cleaning", "gel"].some(has)),
  },
};
/** Bleach comes in jugs we don't show. The cleaner with bleach in it is only the closest thing here. */
const isBleach = (words: ReadonlySet<string>) => words.has("bleach") && [...words].every((word) => ["bleach", "clorox", "household", "cleaner", "cleaning"].includes(word));
/** "Armour chicken" and "Armour beef" could be other cans. The one with the word in its name is only the closest. */
/** "Cleaner", "cleaning supplies": the one we show comes closest. "Floor cleaner" is something else. */
const isCleaner = (words: ReadonlySet<string>) => words.size === 1 && words.has("cleaner");
const isMeat = (words: ReadonlySet<string>) => words.size === 2 && words.has("armour") && (words.has("chicken") || words.has("beef"));
const DRINKS = new Set("drink beverage juice fruit cocktail cold tall boy".split(" "));
/** Only the kind of thing: "beverages", "canned meats". Inside a longer request it doesn't name our four drinks. */
const isKind = (words: ReadonlySet<string>) => [...words].every((word) => DRINKS.has(word) || word === "canned" || word === "meat") && !(words.has("tall") && words.has("boy"));

const findsBy = (item: PublishedItem, word: string) => (LINES[item.id]?.may ?? "").split(" ").includes(word);

function itemsFor(words: ReadonlySet<string>): PublishedItem[] {
  if (words.size === 0) return [];
  const has = (word: string) => words.has(word);
  const matching = PUBLISHED_ITEMS.filter((item) => {
    const line = LINES[item.id];
    return line && [...words].every((w) => line.may.split(" ").includes(w)) && line.is(has);
  });
  if (matching.length > 0) return matching;
  // "Toilet" by itself: the one thing here for it. "Toilet paper" and "toilet brush" are something else.
  if (words.size === 1 && has("toilet")) return PUBLISHED_ITEMS.filter((item) => item.brand === "Clorox");
  if (isBleach(words) || isCleaner(words)) return PUBLISHED_ITEMS.filter((item) => item.brand === "Clorox");
  // A whole brand, or the kind of thing it makes: "Armour", "canned meats", "cold drinks".
  const brand = BRANDS.find(has);
  const others = [...words].filter((w) => w !== brand);
  const all = (name: string) => PUBLISHED_ITEMS.filter((item) => item.brand.toLowerCase() === name);
  if (others.length === 0) return brand ? all(brand) : [];
  if ((!brand || brand === "armour") && has("meat") && (has("canned") || brand) && others.every((w) => w === "meat" || w === "canned")) return all("armour");
  if (brand === "armour" && others.length === 1 && (has("chicken") || has("beef"))) return all("armour").filter((item) => fold(item.name).split(" ").includes(others[0] ?? ""));
  // Their own ad calls the bottles "AriZona Tea Tall Boy". What's in them is juice cocktail and lemonade, so it's only the closest.
  if (brand === "arizona" && has("tea")) return others.every((w) => DRINKS.has(w) || w === "tea" || w === "iced") ? all("arizona") : [];
  // "Canned arizona", "canned juice"
  if (has("canned") && (brand === "arizona" || others.some((w) => DRINKS.has(w)))) return itemsFor(new Set([...words].filter((w) => w !== "canned"))).filter((item) => item.category === "Beverages" && comesIn("can")?.(item));
  if ((!brand || brand === "arizona") && others.every((w) => DRINKS.has(w))) {
    if ((has("tall") && has("boy")) || has("juice") || (has("fruit") && has("drink")) || (brand && has("cocktail"))) return all("arizona").filter((item) => item.id !== "arizona-golden-bear");
    if (has("drink") || has("beverage")) return all("arizona");
  }
  return [];
}

/** What a half-written word could still turn into, for the list page. */
function likelyFor(tokens: Token[]): PublishedItem[] {
  const words = tokens.filter((t) => t.role === "known" || t.role === "unknown" || t.role === "context").flatMap((t) => t.words);
  if (words.length === 0) return [];
  const refused = refusedIn(tokens);
  return PUBLISHED_ITEMS.filter((item) => {
    if (refused.has(item)) return false;
    const own = (LINES[item.id]?.may ?? "").split(" ");
    return words.every((word, i) => own.some((w) => (i === words.length - 1 ? w.startsWith(word) : w === word)));
  });
}

/**
 * What they ruled out, before anything is matched. A brand by itself takes all of its items, an item's name takes that
 * item and no other, and anything looser takes every item with the word in its name.
 */
function refusedIn(tokens: Token[]): Set<PublishedItem> {
  const out = new Set<PublishedItem>();
  // "Arizona bottles, no cans and treet": the cans are AriZona's.
  const before: PublishedItem[] = [];
  /** What they want by a name only it has. */
  const own = new Set<PublishedItem>();
  for (let i = 0; i < tokens.length; i++) {
    let to = i;
    while (tokens[to]?.role === "known" && !tokens[to]?.refused) to++;
    const [item, ...others] = itemsFor(new Set(tokens.slice(i, to).flatMap((t) => t.words)));
    if (item && others.length === 0) own.add(item);
    i = to;
  }
  let naming = new Set<string>();
  let words = new Set<string>();
  let sizes: Token[] = [];
  const close = (next?: Token) => {
    const brand = PUBLISHED_ITEMS.filter((item) => words.has(item.brand.toLowerCase()));
    const rest = [...words].filter((word) => !BRANDS.includes(word));
    const exact = rest.join() === "meat" ? itemsFor(new Set(["armour", "meat"])) : itemsFor(words);
    // Whatever can find an item can turn it down: "regular" is the Original, and "light" is the Lite.
    const found = PUBLISHED_ITEMS.filter((item) => rest.some((word) => findsBy(item, word)));
    // "Chicken Vienna, no original, and Treet": the original is the other Vienna, and not every can with that word on it.
    const near = rest.every((word) => DESCRIBES.has(word)) ? found.filter((item) => before.some((one) => one === item || KINDS.some((kinds) => kinds.includes(one.id) && kinds.includes(item.id)))) : [];
    const loose = near.length > 0 ? near : found;
    const spoken = rest.length === 0 ? brand : exact.length > 0 ? exact : [...brand, ...loose];
    const packed = (words.size > 0 ? spoken : before.length > 0 && !(next?.role === "known" && !next.refused) ? before : PUBLISHED_ITEMS).filter((item) => sizes.some((size) => packedAs(item, size)));
    // "Vienna, treet, stew, no luncheon": the one they named by its own name stays, and the "no" is about the rest.
    const broad = rest.length > 0 && spoken.length > 1 && !rest.some((word) => INSIDE.has(word)) ? spoken.filter((item) => !own.has(item)) : [];
    const spared = broad.length > 0 ? broad : spoken;
    // "No 20 oz mango" is that one bottle. A size none of them comes in takes all of what they named.
    for (const item of packed.length > 0 ? packed : spared) out.add(item);
    words = new Set();
    sizes = [];
  };
  for (const [i, token] of tokens.entries()) {
    // "No canned goods" is the shelf of meats, and not a drink in a can.
    if (token.refused && token.words[0] === "canned" && /^(?:goods?|foods?|stuff)\W*$/i.test(tokens[i + 1]?.typed ?? "")) PUBLISHED_ITEMS.filter((item) => item.category === "Canned Meats").forEach((item) => out.add(item));
    else if (refusedSize(token)) sizes.push(token);
    else if (token.refused && token.role === "known") token.words.forEach((word) => words.add(word));
    else if (!token.refused || token.role === "break") {
      close(token);
      if (token.role === "break") naming = new Set();
      if (token.role === "known" && !token.refused) before.push(...itemsFor((naming = new Set([...naming, ...token.words]))));
    }
  }
  close();
  return out;
}

/** "Only", "just" and "strictly": what they're put to is all that's wanted of its kind, wherever in the request the kind is named. */
const ONLY = /^(?:only|olny|onyl|onli|onlly|just|jus|jst|strictly|solely|exclusively|purely)$/i;
/** Asked for by looks or price, which we can't check: "arizona, only the cheapest". */
const PICKY = new Set("small smaller large larger big bigger little tall short new newest old fresh cold cheap cheaper cheapest best good red green blue black white pink orange yellow".split(" "));
/** "Juice for 40 kids", "drinks for the office": all that follows is who it's for. */
function forWhom(tokens: Token[], run: { from: number; to: number }): boolean {
  const rest = tokens.slice(run.to + 1);
  return rest[0]?.words[0] === "for" && rest.length > 1 && !rest.some((t) => PETS.test(t.typed)) && !tokens.slice(0, run.from).some((t) => t.role === "unknown" || t.role === "known") && !rest.some((t) => t.refused || t.role === "known" || NEGATIONS.has(t.words[0] ?? "") || isGoods(t.words[0] ?? ""));
}
const wider = (a: Named, b: Named) => a.items.length > b.items.length && b.items.every((item) => a.items.includes(item));

/** The things they named, once "only" and a brand said ahead of its item have had their say. `unclear` when we can't tell what "only" is put to. */
function narrow(tokens: Token[], given: Named[]): { runs: Named[]; unclear: boolean; used: Set<Token> } {
  let runs = given;
  let unclear = false;
  const used = new Set<Token>();
  const drop = (out: Named[]) => {
    for (const run of out) for (const token of tokens.slice(run.from, run.to + 1)) used.add(token);
    runs = runs.filter((run) => !out.includes(run));
  };
  // "AriZona, Watermelon" is one thing: the brand, then which.
  drop(runs.filter((run) => {
    const next = given[given.indexOf(run) + 1];
    // "You got the arizona bottles? mango n punch"
    const stop = tokens.findIndex((t, i) => i > run.to && t.role !== "neutral");
    return next && wider(run, next) && /^(?:[,\n?]|[–—-]{1,2})$/.test(tokens[stop]?.typed ?? "") && tokens.slice(stop + 1, next.from).every((t) => t.role === "filler" || t.role === "amount");
  }));

  type Put = { run?: Named; packs: Token[]; lost?: boolean };
  const isPack = (t: Token) => (t.amount !== undefined && (t.amount.kind !== "count" || t.amount.holder !== undefined)) || (t.role === "neutral" && comesIn(t.words[0]) !== undefined);
  const look = (from: number, step: 1 | -1, word: string): Put => {
    const packs: Token[] = [];
    for (let i = from, crossed = false; tokens[i]; i += step) {
      const token = tokens[i] as Token;
      if (token.refused || (token.role === "context" && (token.typed.toLowerCase() === "not" || ONLY.test(token.typed)))) return { packs };
      if (token.role === "break") {
        // "Mango, only please": with nothing on its own side of the comma, it goes with what's before it.
        if (step < 0 && !crossed && packs.length === 0 && token.typed === "," && tokens.slice(i + 1, from + 1).every((t) => t.role === "filler")) { crossed = true; continue; }
        return { packs };
      }
      const run = given.find((each) => i >= each.from && i <= each.to);
      if (run) return { run, packs };
      if (isPack(token)) packs.push(token);
      else if (token.role === "unknown" || token.role === "known" || PICKY.has(token.words[0] ?? "")) {
        // "Just checking if you have AriZona" is only how people talk.
        const next = tokens[i + step];
        const talk = step > 0 && token.role === "unknown" && /^ju?s/i.test(word) && !isGoods(token.words[0] ?? "") && next !== undefined && next.role !== "break" && !/^(?:pl(?:ea)?[sz]e?|th?(?:an)?[kx]s?)$/i.test(next.typed);
        return packs.length > 0 || talk ? { packs } : { packs, lost: true };
      }
      else if (token.role === "context") return { packs };
    }
    return { packs };
  };
  for (const [i, word] of tokens.entries()) {
    if (!ONLY.test(word.typed) || word.refused || /^(?:not|isnt|arent)$/.test(tokens[i - 1]?.words[0] ?? "")) continue;
    const after = look(i + 1, 1, word.typed);
    const before = look(i - 1, -1, word.typed);
    const single = (put: Put) => (put.run && (put.run.items.length === 1 || given.some((run) => put.run && wider(run, put.run)))) || (!put.run && put.packs.length > 0);
    let put = after;
    // "Mango only for Friday", "watermelon only, thanks": what it's put to comes first.
    if (!after.run && after.packs.length === 0 && (!after.lost || single(before))) put = { ...before, lost: before.lost && !after.run && (/^(?:only|strictly)/i.test(word.typed) || ["filler", "break", undefined].includes(tokens[i + 1]?.role)) };
    else if (after.run && before.run && before.run !== after.run && !wider(before.run, after.run) && !wider(after.run, before.run) && !(before.run.items.length === 1 && before.run.items[0] === after.run.items[0])) { unclear = true; continue; }
    // "Bottles only, AriZona" and "20 oz only".
    const packs = put === after && !before.run ? [...after.packs, ...before.packs] : put.packs;
    if (put.lost) {
      if (runs.some((run) => run.items.length > 1)) unclear = true;
      continue;
    }
    const { run: kept } = put;
    if (kept || packs.length > 0) used.add(word);
    if (kept) {
      if (runs.some((run) => wider(kept, run))) drop([kept]);
      drop(runs.filter((run) => wider(run, kept)));
    }
    const sizes = packs.filter((t) => !(t.amount?.kind === "count" && !runs.some((run) => run.items.some((item) => t.amount && agrees(item, t.amount)))));
    if (sizes.length === 0) continue;
    const fits = (item: PublishedItem) => sizes.every((t) => packedAs(item, t));
    if (runs.some((run) => !run.items.some(fits))) unclear = true;
    else runs = runs.map((run) => ({ ...run, items: run.items.filter(fits) }));
  }
  return { runs, unclear, used };
}

/** One thing they named, where it stands in the line. */
export interface Named {
  from: number;
  to: number;
  words: Set<string>;
  items: PublishedItem[];
  /** The nearest thing we show to what they named, and not that thing: "bleach", "strawberries". */
  near?: boolean;
  /** They want the other kind of package, and none of these comes in it. */
  not?: "can" | "bottle";
}

/** Said twice, these are two things: "vienna sausage chicken vienna". */
const NAMING = new Set([...BRANDS, "vienna", "treet", "potted", "stew", "punch", "watermelon", "mango", "lemonade", "toilet"]);

/** Finds each thing they named, longest name first, so "treet vienna potted meat" is three. */
const namedIn = (tokens: Token[]): Named[] => narrow(tokens, runsIn(tokens)).runs;
function runsIn(tokens: Token[]): Named[] {
  const found: Named[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i]?.role !== "known" || tokens[i]?.refused) continue;
    const words = new Set<string>();
    let best: Named | undefined;
    for (let j = i; j < tokens.length; j++) {
      const token = tokens[j];
      if (!token || token.refused || ["break", "context", "unknown"].includes(token.role) || token.amount?.kind === "count") {
        if (token?.words[0] !== "with") break;
        continue;
      }
      if (token.role !== "known") continue;
      if (best && token.words.some((word) => words.has(word) && NAMING.has(word))) break;
      token.words.forEach((word) => words.add(word));
      const items = itemsFor(words);
      if (items.length > 0) best = { from: i, to: j, words: new Set(words), items };
    }
    if (!best) continue;
    found.push(best);
    i = best.to;
  }
  const taken = (i: number) => found.some((run) => i >= run.from && i <= run.to);
  // "vienna sausage original and chicken", "arizona mango and strawberry": the line is said once.
  const said = (run?: Named) => [...(run?.words ?? [])].filter((word) => word === "vienna" || BRANDS.includes(word));
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i]?.role !== "known" || tokens[i]?.refused || taken(i)) continue;
    let to = i;
    while (tokens[to + 1]?.role === "known") to++;
    const words = tokens.slice(i, to + 1).flatMap((t) => t.words);
    const before = found.filter((run) => run.to < i).pop();
    const after = found.find((run) => run.from > to);
    const [left, right] = [tokens[i - 1], tokens[to + 1]];
    const line = said(before).length > 0 ? said(before) : words.every((word) => word === "original" || word === "regular" || (word === "chicken" && (ONLY.test(right?.typed ?? "") || ONLY.test(left?.typed ?? "") || left?.words[0] === "half"))) ? said(after) : [];
    const apart = (token?: Token) => !token || !["known", "unknown"].includes(token.role);
    // "3 cs premium, 2 cs fruit punch": on its own between the commas of a list, it's the one we sell by that name.
    const listed = words.join() === "premium" && (!left || left.role === "break" || /^(?:of|need|want|send|bring|add|take)$/i.test(left.typed) || left.amount?.kind === "count") && (!right || right.role === "break" || /^(?:too|we|i|for)$/i.test(right.typed)) && (left || right) && found.length > 0;
    const items = listed ? itemsFor(new Set(["premium", "luncheon"]))
      : apart(left) && line.length > 0 ? itemsFor(new Set([...line, ...words]))
      // "Treet or premium", "premium not treet": beside another can from Armour, it's the luncheon meat.
      : words.join() === "premium" && apart(left) && (apart(right) || (JOINS.test(left?.typed ?? "") && !isGoods(right?.words[0] ?? ""))) && tokens.some((t) => t.role === "known" && t.words.some((word) => /^(?:treet|armour|vienna|potted|stew)$/.test(word))) ? itemsFor(new Set(["premium", "luncheon"]))
      // "Chicken 6 pack"
      : words.join() === "chicken" && [left, right].some((token) => token?.amount?.kind === "pack" && !token.refused && token.amount.n === 6) ? itemsFor(new Set(["vienna", "chicken"])) : [];
    if (items.length > 0) found.push({ from: i, to, words: new Set([...line, ...words]), items });
    i = to;
  }
  // A word we don't know right beside the name makes it something else: "beef stew mix", "Lysol toilet bowl cleaner".
  const strange = (i: number) => (tokens[i]?.role === "unknown" && !tokens[i]?.half) || (tokens[i]?.role === "known" && !taken(i));
  // "Can I preorder treet": straight after "I" or "you" it's something to do, not part of the name. `unsure` still has to know what.
  const doing = (i: number) => tokens[i]?.role === "unknown" && /^(?:i|we|you|u|yall)$/i.test(tokens[i - 1]?.typed ?? "");
  // "Mango or punch whichever": one of two they named. What follows is about the choice, unless it's a thing to buy.
  const choice = (run: Named) => /^(?:or|and|n|&|\/)$/i.test(tokens[run.from - 1]?.typed ?? "") && found.some((other) => other.to === run.from - 2) && !isGoods(tokens[run.to + 1]?.words[0] ?? "") && !/^teas?$/i.test(tokens[run.to + 2]?.typed ?? "") && tokens[run.to + 1]?.role === "unknown";
  // "Paper cups for fruit punch" is about the cups.
  const servedIn = (run: Named) => {
    let i = run.from - 1;
    while (/^(?:the|our|my|a|some)$/i.test(tokens[i]?.typed ?? "")) i--;
    return tokens[i]?.words[0] === "for" && !taken(i - 1) && isGoods(tokens[i - 1]?.words[0] ?? "");
  };
  const runs = found.filter((run) => !servedIn(run) && (!strange(run.from - 1) || doing(run.from - 1)) && (!strange(run.to + 1) || choice(run))).sort((a, b) => a.from - b.from);
  // In a list, only an amount right beside a name is about it.
  const beside = (run: Named) => (runs.length > 1 ? tokens.slice(Math.max(0, run.from - 1), run.to + 2) : ourSizes(tokens)).flatMap(wantedAmount);
  const refused = refusedIn(tokens);
  /** The package put to this one. In a list, only what stands right beside the name is. */
  const packed = (run: Named) => {
    const near = new Set<number>();
    for (let i = run.from; i <= run.to; i++) near.add(i);
    if (runs.length === 1) tokens.forEach((_, i) => near.add(i));
    else {
      let next = run.to + 1;
      while (/^(?:in|a|the|small|big|large)$/i.test(tokens[next]?.typed ?? "")) next++;
      if (!tokens[next]?.amount || tokens[next]?.amount?.kind === "size") near.add(next);
      let last = run.from - 1;
      while (/^(?:of|the|big|small|large)$/i.test(tokens[last]?.typed ?? "")) last--;
      near.add(last);
    }
    const held = new Set([...near].flatMap((i) => heldIn(tokens, i) ?? []));
    return held.size === 1 ? [...held][0] : undefined;
  };
  return runs.flatMap((run) => {
    const amounts = beside(run);
    // Ten pounds of mango is fruit, not juice.
    if (amounts.some((a) => a.unit === "lb") && run.items.every((item) => item.category === "Beverages")) return [];
    // "Clorox" could be a gallon of bleach, and "Clorox 2" is another product. Only its own size, or no size, brings out the toilet bowl cleaner.
    const jug = tokens.slice(Math.max(0, run.from - 2), run.to + 4).some((t) => !t.refused && /^(?:gallons?|gals?|jugs?|quarts?|lit(?:er|re)s?)$/i.test(t.typed));
    if (((run.words.size === 1 && run.words.has("clorox")) || isBleach(run.words)) && (jug || tokens[run.to + 1]?.typed === "2" || !run.items.every((item) => amounts.every((a) => agrees(item, a))))) return [];
    // "vienna, no chicken", and nothing at all for "toilet bowl cleaner without bleach".
    if (isKind(run.words) && !(run.words.has("canned") && run.words.has("meat")) && tokens.some((t, i) => (i < run.from || i > run.to) && !t.refused && !(NEGATIONS.has(t.words[0] ?? "") && tokens[i + 1]?.refused) && (t.role === "unknown" || (t.role === "context" && !ONLY.test(t.typed)) || t.role === "known")) && !forWhom(tokens, run)) return [];
    const kept = run.items.filter((item) => !refused.has(item));
    const fresh = run.words.size === 1 && tokens[run.from]?.typed.toLowerCase() === "strawberries";
    const held = packed(run);
    const fit = held ? kept.filter((item) => comesIn(held)?.(item)) : kept;
    return kept.length > 0 ? [{ ...run, items: fit.length > 0 ? fit : kept, not: fit.length > 0 ? undefined : held, near: fresh || (run.words.size === 1 && run.words.has("toilet")) || isBleach(run.words) || isCleaner(run.words) || isMeat(run.words) || run.words.has("tea") }] : [];
  });
}

// ---------- the request ----------

// ---------- a line made only of what we know ----------

/** What a word or a phrase does in an order. */
type Does = "no" | "yes" | "gone" | "stays" | "later" | "never-till" | "till" | "now" | "all" | "before" | "swap" | "with" | "or" | "stop" | "only" | "pass";
const WHEN = "(?:(?:next|the|this|end of|of|after|early|late|about|around|sometime|in|a|few|couple|\\d+) )*(?:weeks?|months?|times?|years?|orders?|shipments?|deliver(?:y|ies)|trips?|rounds?|quarter|summer|fall|winter|spring|weekend|holidays?|christmas|thanksgiving|new year|(?:mon|tues|wednes|thurs|fri|satur|sun)day|mon|tues?|wed|thu(?:rs?)?|fri|sat|sun|tomorrow|tonight|jan(?:uary)?|feb(?:ruary)?|march|april|may|june|july|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|later|then|further notice|\\d+(?:st|nd|rd|th)?)";
/** Tried in this order at each word. Each is a whole phrase, so no word that could turn a sentence around is ever passed over by itself. */
const PHRASES: [Does, RegExp][] = ([
  ["never-till", `(?:not|dont (?:need|want|send)(?: it| them)?|wait|hold(?: off)?(?: on)?(?: it| them)?|cant take(?: it| them)?)(?: \\w+)? (?:un)?till? ${WHEN}|not (?:right )?(?:now|yet|today|this (?:week|month|time|order|round|trip))`],
  ["till", `(?:un)?till? ${WHEN}`],
  ["later", `(?:later(?: on)?|(?:for |on |in )?next (?:week|month|time|year|order|shipment|delivery|trip|round|quarter)|(?:some )?(?:an)?other time|(?:(?:in|after) )(?:a (?:week|month|bit|while)|\\d+ (?:weeks|months)))`],
  ["now", "(?:right |for )?(?:now|today)|(?:this )(?:week|month|time|order|round|trip)|asap|first"],
  ["before", "(?:(?:on|from|as|like|of) )?(?:(?:the|my|our) )?(?:(?:same|exact) (?:(?:order|thing|as|stuff|items) )*)?(?:(?:as|from|on|like) )?(?:(?:the|my|our) )?(?:(?:last|previous|usual|regular|standing|same) (?:order|time|one|delivery|shipment|week|month|list)|usual)"],
  ["gone", "(?:is |are |costs? )?(?:way )?(?:too|so) (?:expensive|pricey|costly|much|high)|(?:can|could|should|has to|have to|gotta|needs? to) (?:go|wait|come off|be (?:cut|dropped|skipped|removed|cancell?ed|left (?:out|off)))|(?:goes|comes?) off|goes|(?:is|are|was) (?:a |an )?(?:no|0)(?= ?$)|(?:is|are|gets?) (?:off|cut|dropped|cancell?ed|out this (?:time|week|month))|off (?:the|this|my|our) (?:list|order)"],
  ["stays", "(?:can|could|should|has to|have to|gotta|needs? to) (?:stay|remain)(?: on)?|stays?(?: on)?|(?:is|are) (?:staying|fine|good|ok|okay)"],
  ["no", "no to|(?:take|leave|cut) (?:off|out)|(?:do not|dont|no need to) (?:send|bring|add|include|need|want|get|give)(?: (?:me|us))?|(?:instead|in place|in lieu) of|rather than|other than|aside from|apart from|no more|(?:stop|quit) (?:sending|bringing|giving|ordering|with)(?: (?:me|us))?|not(?: the)?|no|zero|(?:except|cept|xcept)(?: for)?|besides|excluding|minus|less|skip|hold(?: off(?: on)?| the)?|drop|lose|nix|scratch|cancel|ditch|scrap|remove|cut|bin|axe|get rid of|getting rid of|(?:we |i )?(?:never|dont|do not) (?:use|sell|order|buy|carry|stock)|wo|forget(?: about)?|without"],
  ["swap", "(?:swap|switch|change|replace|trade|exchange)(?! in\\b)(?: out)?(?: (?:my|our|the))?(?: from)?"],
  ["with", "for|with|to|into|over to"],
  ["only", "only|just|strictly"],
  ["yes", "yes|yep|yeah|keep|send|bring|add|double|triple|need|want|give (?:me|us)|gimme|get|order|also|plus|leave|take|ship|deliver|instead(?! of)"],
  ["all", "all(?: (?:of )?(?:it|them|eleven|11|the (?:rest|others)))?(?: (?:the )?(?:items|products|stuff))?|every ?thing(?: else)?|any ?thing(?: else)?|any(?: (?:kinds?|flavou?rs?|types?|of (?:them|the)))?|every(?: (?:kind|flavou?r|type|item|one))?|(?:the )?(?:whole|full) (?:list|lineup|shelf|order)"],
  ["or", "and|or|n|nd"],
] as [Does, string][]).map(([does, ways]) => [does, new RegExp(`^(?:${ways})(?= |$)`)]);

/** "You sent stew instead of Treet": what came, not what they'd like. */
const COMPLAINT = /\b(?:you|u|yall|ya['’]?ll|guys|they|driver|he|she)\s+(?:just\s+)?(?:sent|gave|delivered|brought|shipped|dropped)\b[^.;!?\n]*\b(?:instead|not|rather)\b/i;
/** What they have or had, what it depends on, or which of several: words we know that say more than an order does. */
const HAVING = /^(?:got|have|has|had|already|still|was|were|been|did|done|last|another|different|cheap(?:er|est)?|best|less|few|enough|again|because|if|same|much|many|most|deliver(?:y|ed)|received?|back|others?|rest|sales?|prices?|like|love)$/;
interface PlainOrder {
  line: string;
  tokens: Token[];
  /** What's wanted. "Everything except Clorox" and "bottles, not cans" name no item for it. */
  wanted: Named[];
  /** What they've added in so many words: "plus 2 cs stew". */
  added: PublishedItem[];
  /** A pack was turned down, so which of each kind is left isn't settled here. */
  packed: boolean;
  /** All they turned down or put off. */
  out: PublishedItem[];
}
/**
 * One rule in place of many phrases: when every word is one of our names, an amount, a pack, a yes, a no, a time or a word
 * that turns nothing around, the line can be answered. What the no is put to comes off, and the rest is shown. A word we
 * can't place, a food someone may avoid, or a no that could be put to two things, and there's no answer from here.
 */
function plainOrder(given: string, typed: string, spans: PassedOver["spans"] = []): PlainOrder | "either" | undefined {
  if (REACTS.test(typed) || CANT_HAVE.test(typed) || COMPLAINT.test(typed) || /\b(?:good|set|loaded|covered|fine|ok(?:ay)?) (?:on|with|for)\b/i.test(typed) || asksClaim(typed) || /\bfree\b/i.test(typed) || (QUESTION.test(typed) && !/^\W*(?:(?:hi|hey|hello|please|pls)\W+)?do not\b[^?]*$/i.test(typed) && !/^\W*(?:(?:hi|hey|hello)\W+)?(?:can|could|would|will)\b/i.test(typed))) return undefined;
  const tokens = tokensOf(given).map((token) => ({ ...token, refused: false, either: false }));
  const typedAs = tokens.map((token) => fold(token.typed).replace(/ /g, "") || token.typed);

  type Sign = { does: Does | "head" | "name" | "amount" | "pack" | "other"; from: number; to: number; items: PublishedItem[]; words: string[]; zero?: boolean };
  const signs: Sign[] = [];
  const known = (i: number) => tokens[i]?.role === "known";
  /** "Canned goods", "canned stuff" */
  const goods = (i: number) => tokens[i]?.words.join() === "canned" && /^(?:goods?|foods?|items?|stuff)$/.test(typedAs[i + 1] ?? "");
  // "3 premium" is a can, though the word by itself isn't a name.
  const named = (words: string[]) => itemsFor(new Set(words.join() === "premium" ? ["premium", "luncheon"] : words));
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] as Token;
    const add = (does: Sign["does"], to = i, more: Partial<Sign> = {}) => { signs.push({ does, from: i, to, items: [], words: [], ...more }); i = to; };
    // "The customers don't like Treet, send drinks": what says so is read already.
    const over = spans.find(({ all }) => token.start >= all[0] && token.start < all[1]);
    if (over && !(known(i) && token.start >= over.thing[0] && token.start < over.thing[1])) { add(token.role === "break" ? "stop" : "head"); continue; }
    if (known(i)) {
      // As many of the words as make one thing: "beef stew", "arizona mango". A brand said after, "mango arizona", is still the one thing.
      let best = -1;
      let to = i;
      for (let j = i; j < tokens.length && (known(j) || (j > i && /^(?:the|flavou?r|kind|ones?|drinks?|can|cans|bottles?)$/.test(typedAs[j] ?? "") && known(j + 1))); j++) {
        // "Chicken vienna vienna original": said again, it's the next thing.
        if (j > i && (goods(j) || tokens[j]?.words.some((word) => NAMING.has(word) && tokens.slice(i, j).some((t) => t.words.includes(word))))) break;
        if (named(tokens.slice(i, j + 1).flatMap((t) => (t.role === "known" ? t.words : []))).length > 0) best = j;
      }
      if (best < 0) while (known(to + 1)) to++;
      const end = best < 0 ? to : best;
      const words = tokens.slice(i, end + 1).flatMap((t) => (t.role === "known" ? t.words : []));
      // "Canned goods", "canned stuff"
      if (goods(i)) { add("name", i + 1, { items: PUBLISHED_ITEMS.filter((item) => item.category === "Canned Meats"), words }); continue; }
      // "Tall cans"
      if (words.join() === "tall" && /^cans?$/.test(typedAs[i + 1] ?? "")) { add("pack", i + 1, { words: ["tall", "cans"] }); continue; }
      // "Vienna original, zero chicken", "vienna, the chicken kind only": of the two Viennas, that one. "Vienna, no chicken" could be about what's inside.
      const other = /^(?:chicken|original|regular)$/.test(words.join()) && tokens.some((t) => t.words.includes("vienna")) && !/^(?:no|not|without|wo|the|any)$/.test(typedAs[i - 1] ?? "") ? itemsFor(new Set(["vienna", ...words])) : [];
      const kindOnly = /^(?:chicken|original|regular)$/.test(words.join()) && tokens.some((t) => t.words.includes("vienna")) && /^(?:(?:the|a) )?(?:kinds? |ones? |flavou?rs? |type )?only\b/.test(typedAs.slice(end + 1, end + 4).join(" ")) ? itemsFor(new Set(["vienna", ...words])) : [];
      const sort = tokens.some((t) => t.words.includes("original") || t.words.includes("regular")) ? [...other, ...kindOnly] : kindOnly;
      if (sort.length > 0) { add("name", end, { items: sort.slice(0, 1), words: ["vienna", ...words] }); continue; }
      const items = words.join() === "tea" ? [] : named(words);
      // "Chicken", "beef", "fruit": a food, and maybe one they can't eat.
      if (words.every((word) => INSIDE.has(word) || word === "fruit") || (items.length === 0 && words.join() !== "tea")) return undefined;
      add(items.length > 0 ? "name" : "other", end, { items, words });
      continue;
    }
    if (token.role === "break" && !/^(?:and|n|nd|or|plus|&|\+|\/)$/i.test(token.typed)) { add("stop"); continue; }
    if (/^[&+/]$/.test(token.typed)) { add(/plus/i.test(typed.slice(token.start, token.start + 4)) ? "yes" : "or"); continue; }
    if (token.amount) { add(token.amount.kind === "count" ? "amount" : "pack", i, { zero: token.amount.n === 0, words: [token.typed] }); continue; }
    if (/^(?:x?0x?)$/.test(typedAs[i] ?? "") || (typedAs[i] === "zero" && !/^(?:sugar|cal\w*)$/.test(typedAs[i + 1] ?? ""))) { add("amount", i, { zero: true }); continue; }
    if (/^x?\d+x?$/.test(typedAs[i] ?? "")) { add("amount"); continue; }
    // A phrase stops at a comma and at one of our names.
    let end = i;
    while (end < tokens.length && end - i < 9 && !known(end) && !(tokens[end]?.role === "break" && !/^\p{L}+$/u.test(tokens[end]?.typed ?? "")) && !tokens[end]?.amount) end++;
    const said = typedAs.slice(i, end).join(" ");
    const [does, way] = PHRASES.find(([, each]) => each.test(said)) ?? [];
    if (does && way) {
      add(does, i + (way.exec(said)?.[0].split(" ").length ?? 1) - 1);
      continue;
    }
    const [word = ""] = token.words;
    // "Mango, drinks too"
    if (/^too$/.test(typedAs[i] ?? "") && !/^\p{L}/u.test(typed.slice(token.end).trim())) { add("pass"); continue; }
    // "Can you", "a single one"
    if (/^(?:can|single)$/.test(typedAs[i] ?? "") && (!known(i - 1) || /^(?:i|we|you|u)$/.test(typedAs[i + 1] ?? ""))) { add("pass"); continue; }
    if (comesIn(word) || /^(?:singles?|loose)$/.test(word)) { add("pack", i, { words: [word] }); continue; }
    if (HAVING.test(typedAs[i] ?? "") && !(/^(?:got|have|has)$/.test(typedAs[i] ?? "") && /^(?:you|u|yall|i|we)$/.test(typedAs[i - 1] ?? "") && /^(?:do|can|could|may)$/.test(typedAs[i - 2] ?? ""))) return undefined;
    if (token.role === "filler" || token.role === "neutral" || !word) { add("pass"); continue; }
    if (token.role === "context" && (isPlain(word) || /^but$/.test(word))) { add(word === "but" ? "stop" : "pass", i, { words: [word] }); continue; }
    return undefined;
  }

  // "Everything but Treet", "any flavor but tea": this "but" is "except". Any other turns to something else.
  for (const [i, sign] of signs.entries()) {
    if (sign.does !== "stop" || sign.words[0] !== "but") continue;
    const clause = signs.slice(0, i);
    const start = clause.map((each) => each.does).lastIndexOf("stop") + 1;
    if (clause.slice(start).some((each) => each.does === "all") && !clause.slice(start).some((each) => ["no", "gone", "later", "never-till"].includes(each.does))) sign.does = signs[i + 1]?.does === "no" ? "pass" : "no";
  }

  // "AriZona: punch yes, mango no": what the list is of. So is "drinks - mango, no punch", when they're all in it.
  const spelled = signs.filter((sign) => sign.does !== "pass");
  const [head, gap, ...list] = spelled.slice(spelled.findIndex((sign) => sign.does !== "stop"));
  const inList = list.filter((sign) => sign.does === "name");
  if (head?.does === "name" && gap?.does === "stop" && head.items.length > 1 && inList.length > 1 && (/^[:]$/.test(tokens[gap.from]?.typed ?? "") || /^[–—-]$/.test(tokens[gap.from]?.typed ?? "")) && inList.every((sign) => sign.items.length < head.items.length && sign.items.every((item) => head.items.includes(item)))) head.does = "head";

  // ---- what each no and yes is put to ----
  const live = signs.filter((sign, i) => sign.does !== "pass" && sign.does !== "head" && !(sign.does === "stop" && signs.slice(0, i).every((before) => before.does === "pass" || before.does === "head")));
  type Thing = Sign & { mark?: "no" | "yes"; later?: Does; amount?: boolean };
  // "Treet no, stew yes", "Treet (no) stew (yes)": each is put to the one before it.
  const said = live.filter((sign) => sign.does !== "stop" && sign.does !== "amount");
  const each = said.length > 3 && said.length % 2 === 0 && said.every((sign, i) => (i % 2 === 0 ? sign.does === "name" : /^(?:no|yes|yep|yeah)$/.test(typedAs.slice(sign.from, sign.to + 1).join(" ")))) && new Set(said.filter((_, i) => i % 2).map((sign) => sign.does)).size > 1;
  const things = new Map<Sign, Thing>();
  const isThing = (sign?: Sign) => sign !== undefined && (sign.does === "name" || sign.does === "other");
  for (const sign of live) if (isThing(sign)) things.set(sign, spans.some(({ all }) => (tokens[sign.from]?.start ?? 0) >= all[0] && (tokens[sign.from]?.start ?? 0) < all[1]) ? Object.assign(sign, { mark: "no" }) : sign);
  if (things.size === 0 && !live.some((sign) => sign.does === "pack")) return undefined;
  /** "2 cs Vienna. No mango.": the no starts a sentence. */
  const ownSentence = (i: number) => live[i - 1]?.does === "stop" && /^[.;!\n]/.test(tokens[live[i - 1]?.from ?? 0]?.typed ?? "");
  const text = (i: number) => (live[i] ? typedAs.slice(live[i].from, live[i].to + 1).join(" ") : "");
  const notPacks = new Set<Sign>();
  const put = (at: number, mark: "no" | "yes", step: 1 | -1): boolean => {
    let i = at + step;
    let any = false;
    // "No treet and stew", "no treet, stew or vienna": the second may be a no as well, or what they want.
    const bare = mark === "no" && step > 0 && /^(?:no|not|without|dont|do not)\b/.test(text(at));
    // "Everything but treet, stew and vienna", "canned goods except treet, stew": the next is one more of what they've left out.
    const ahead = step > 0 && mark === "no" && !bare ? live.slice(0, at) : [];
    const all = !ahead.some(isThing) && ahead.some((sign) => sign.does === "all") && !live.some((sign) => sign.does === "before");
    const oneMore = (sign: Sign | undefined, last: Sign | undefined) => sign !== undefined && last?.does === "name" && isThing(sign) && (all ? !last.items.every((item) => sign.items.includes(item)) : ahead.some((group) => group.does === "name" && sign.items.length < group.items.length && sign.items.every((item) => group.items.includes(item))));
    while (["amount", "only", "all"].includes(live[i]?.does ?? "") || (live[i]?.does === "pack" && isThing(live[i + step]))) i += step;
    while (isThing(live[i])) {
      const thing = things.get(live[i] as Sign) as Thing;
      if (thing.mark && thing.mark !== mark && !(thing.mark === "yes" && any)) return false;
      thing.mark = mark;
      any = true;
      i += step;
      while (live[i]?.does === "amount" && step < 0) i += step;
      // "Scratch the lemonade can and the watermelon"
      if (mark === "no" && step > 0 && live[i]?.does === "pack" && live[i + 1]?.does === "or") i += step;
      // "Except Treet and stew". With an amount of its own after the "and", it's the next thing on the order.
      let next = i;
      while (live[next]?.does === "or" || (mark === "no" && !bare && text(next) === "," && live[next + 1]?.does === "or") || (text(next) === "," && oneMore(live[next + 1], live[i - step]))) next += step;
      if (bare && next > i && isThing(live[next]) && text(i) !== "or") return false;
      if (mark === "no" && step > 0 && next === i && text(i) === "," && live.slice(i).some((sign, n, rest) => sign.does === "or" && isThing(rest[n - 1]) && isThing(rest[n + 1]) && !rest.slice(0, n).some((each) => !isThing(each) && each.does !== "stop"))) return false;
      // "Hold the mango and the 22 oz cans", "no mango or 22 oz"
      if (mark === "no" && step > 0 && next > i) for (let at = next; live[at]?.does === "pack" && !isThing(live[at + 1]); at++) notPacks.add(live[at] as Sign);
      const [one, other] = [live[i - step], live[next]];
      if (next === i || !one || !other || !isThing(other)) break;
      // "Treet (except premium) or potted meat"
      if (/[()]/.test(typed.slice(tokens[Math.min(one.to, other.to)]?.end, tokens[Math.max(one.from, other.from)]?.start))) break;
      i = next;
    }
    // "Treet, vienna and mango can go": all three, or the last two?
    if (step < 0 && any && isThing(live[i]) === false && text(i) === "," && isThing(live[i - 1]) && live.slice(i, at).some((sign) => sign.does === "or")) return false;
    return any;
  };
  /** An amount goes with the name after it, or with the one before when the line starts with a name. */
  const first = live.find((sign) => isThing(sign) || sign.does === "amount");
  let swapping = false;
  const packs: { sign: Sign; no: boolean }[] = [];
  if (each) for (const [i, sign] of said.entries()) if (i % 2 === 0) (things.get(sign) as Thing).mark = said[i + 1]?.does === "no" ? "no" : "yes";
  for (const [i, sign] of each ? [] : live.entries()) {
    const next = live[i + 1];
    if (sign.zero) {
      const [before, after] = [live[i - 1], next];
      const its = isThing(after) && !(isThing(before) && first !== undefined && isThing(first)) ? after : isThing(before) ? before : undefined;
      if (!its) return undefined;
      (things.get(its) as Thing).mark = "no";
      continue;
    }
    if (notPacks.has(sign)) { packs.push({ sign, no: true }); continue; }
    if (sign.does === "pack" && !isThing(live[i - 1]) && !isThing(next)) packs.push({ sign, no: live[i - 1]?.does === "no" });
    else if (sign.does === "pack" && live[i - 1]?.does === "no") packs.push({ sign, no: true });
    if (sign.does === "swap") { if (!put(i, "no", 1)) return undefined; swapping = true; }
    if (sign.does === "with" && swapping) { if (!put(i, "yes", 1)) return undefined; swapping = false; }
    if (sign.does === "no") {
      const dont = /^do ?n/.test(text(i));
      // "Besides mango I also need punch"
      if (/^(?:besides|aside|apart|other than)/.test(text(i)) && !live.slice(0, i).some((each) => isThing(each) || each.does === "all")) return undefined;
      // "Mango I don't need 2 cases of watermelon"
      if (dont && isThing(live[i - 1]) && (isThing(next) || next?.does === "amount")) return undefined;
      // "Vienna, no premium" may only describe it. A size or a count they turn down is read elsewhere.
      if ((/^(?:no|not|without)$/.test(text(i)) && text(i + 1) === "premium" && head?.does !== "head" && !/^\s*:/.test(given) && !ownSentence(i) && !typedAs.includes("instead")) || (next?.does === "pack" && tokens[next.from]?.amount)) return undefined;
      if (next?.does !== "pack" && !put(i, "no", dont && !isThing(next) && next?.does !== "amount" ? -1 : 1)) return undefined;
    }
    // "Hold off on the stew til the 5th". "Hold 5 cases til the 5th" is for them to pick up.
    if (sign.does === "till" && (things.get(live[i - 1] as Sign)?.mark !== "no" || live[i - 2]?.does === "amount")) return undefined;
    if (sign.does === "gone" && !put(i, "no", -1)) return things.size > 2 ? "either" : undefined;
    if (sign.does === "stays" && live[i - 1]?.does !== "all" && !put(i, "yes", -1)) return undefined;
    if (sign.does === "later" || sign.does === "never-till" || sign.does === "now") {
      const back = live[i - 1];
      const ahead = ["stop", "or"].includes(back?.does ?? "stop") && isThing(live.slice(i + 1).find((each) => each.does !== "amount" && each.does !== "yes"));
      let at = ahead ? i + 1 : i - 1;
      while (["amount", "only", "yes"].includes(live[at]?.does ?? "") || (!ahead && live[at]?.does === "stop" && at === i - 1 && live[at]?.words[0] !== "but" && i === live.length - 1 && things.size < 2)) at += ahead ? 1 : -1;
      const its = live[at];
      if (isThing(its)) (things.get(its as Sign) as Thing).later = sign.does;
      else if (sign.does !== "now") return undefined;
    }
  }
  if (swapping) return undefined;
  const all = [...things.values()];
  // "AriZona next month, Clorox now". "Treet next week" by itself is a day to bring it.
  const later = all.filter((thing) => thing.later === "later" || thing.later === "never-till");
  if (later.length > 0) {
    const rest = all.filter((thing) => !later.includes(thing));
    const now = rest.some((thing) => thing.later === "now");
    const ahead = later.some((thing) => rest.some((other) => other.from > thing.from));
    if (rest.some((thing) => thing.mark !== "no") && (now || ahead || later.every((thing) => thing.later === "never-till" || /^later/.test(typedAs[live[live.indexOf(thing as Sign) + 1]?.from ?? -1] ?? "")))) {
      for (const thing of later) thing.mark = "no";
    } else if (rest.length > 0 && later.length === 1) {
      // "5 cs Treet, stew next week" is Treet now. "Treet, stew next week" may be a day for both.
      const [waits] = later as [Thing];
      const at = live.indexOf(waits);
      if (text(at - 1) === ",") {
        if (live.slice(0, at).some((sign) => sign.does === "amount")) waits.mark = "no";
        else return "either";
      }
    }
  }
  if (all.some((thing) => thing.does === "other" && thing.mark === "no" && thing.words.join() !== "tea")) return undefined;
  const off = all.filter((thing) => thing.mark === "no" && thing.does === "name");
  // "No mango" and "without watermelon" beside a can could be about what's in it.
  for (const [i, sign] of live.entries()) if (!each && !typedAs.includes("instead") && head?.does !== "head" && sign.does === "no" && /^(?:no|without|wo)$/.test(typedAs[sign.from] ?? "") && live[i + 1]?.words.every((word) => FRUIT.has(word)) && !ownSentence(i) && !NONE_JUST.test(given) && !(/,\s*(?:plus|also|and add|add)\b/i.test(given) && all.filter((thing) => thing.mark !== "no").length > 1)) return undefined;
  // "Vienna but the chicken kind only", "AriZona, just the mango": that one of them.
  const [group, turn, ...rest] = live.filter((sign) => sign.does !== "amount");
  const one = turn?.does === "stop" || !turn ? rest : [turn, ...rest];
  const its = one.filter(isThing)[0];
  if (group && its && group.does === "name" && one.length === 2 && one.some((sign) => sign.does === "only") && its.items.length < group.items.length && its.items.every((item) => group.items.includes(item))) {
    things.delete(group);
    group.does = "head";
    if (turn?.does === "stop") turn.does = "head";
    all.splice(all.indexOf(group), 1);
  }
  // "Only the Treet, stew": which is it?
  const on = all.filter((thing) => thing.mark !== "no" && thing.does === "name");
  const alone = live.filter((sign) => sign.does === "only");
  // "AriZona 16 oz only": it's the size they're firm on.
  if (on.length > 1 && alone.some((only) => on.some((thing) => thing.from < only.from) && on.some((thing) => thing.from > only.from))) return undefined;
  // "6-packs only: vienna, treet"
  if (alone.length > 0 && on.length > 1 && packs.some((pack) => !pack.no)) return undefined;
  // "Only Armour: treet, mango"
  if (alone.length > 0 && on.some((thing) => on.some((other) => other.items.length < thing.items.length && other.items.every((item) => thing.items.includes(item))))) return undefined;
  // "All the AriZona cans except lemonade": which of a kind come that way is read elsewhere.
  if (live.some((sign, i) => sign.does === "pack" && live[i - 1]?.does !== "no" && [live[i - 1], live[i + 1]].some((thing) => isThing(thing) && !thing?.items.every((item) => comesIn(sign.words[0])?.(item) ?? true)) && !tokens[sign.from]?.amount)) return undefined;
  if (on.some((thing) => thing.items.every((item) => off.some((other) => other.items.includes(item) && !(thing.items.length < other.items.length))))) return undefined;
  if (on.some((thing) => off.some((other) => other.items.length > thing.items.length && thing.items.every((item) => other.items.includes(item))))) return undefined;

  // ---- what's wanted, when nothing is named for it ----
  const wanted: Named[] = on.map(({ from, to, items, words }) => ({ from, to, words: new Set(words), items: items.filter((item) => !off.some((thing) => thing.items.includes(item))) }));
  // "Everything but", "any except", "everything else stays". Not "don't send any mango".
  const wide = live.find((sign, i) => sign.does === "all" && live[i - 1]?.does !== "no" && !isThing(live[i + 1]) && (["no", "stays"].includes(live[i + 1]?.does ?? "") || (live[i + 1]?.does === "stop" && live[i + 2]?.does === "no") || /^every|^all/.test(text(i))));
  if (on.length === 0) {
    if (live.some((sign) => sign.does === "before")) return undefined;
    const [want] = packs.filter((pack) => !pack.no);
    let items: PublishedItem[] = [];
    if (want && packs.filter((pack) => !pack.no).length === 1) {
      const amount = tokens[want.sign.from]?.amount;
      const [word = ""] = want.sign.words;
      items = word === "tall" ? PUBLISHED_ITEMS.filter((item) => item.category === "Beverages" && comesIn("can")?.(item)) : amount ? PUBLISHED_ITEMS.filter((item) => agrees(item, amount)) : /^(?:cans|tins)$/.test(word) ? PUBLISHED_ITEMS.filter((item) => item.category === "Canned Meats") : PUBLISHED_ITEMS.filter((item) => comesIn(word)?.(item));
    } else if (wide && packs.length === 0) items = PUBLISHED_ITEMS;
    items = items.filter((item) => !off.some((thing) => thing.items.includes(item)));
    if (wide && /flavo/.test(typedAs.slice(wide.from, wide.to + 1).join(" "))) items = items.filter((item) => item.category === "Beverages");
    const at = want?.sign.from ?? wide?.from ?? 0;
    if (items.length === 0) return undefined;
    wanted.push({ from: at, to: want?.sign.to ?? at, words: new Set(), items });
  }
  // "Everything except Treet, 5 stew"
  else if (wide && /^(?:every ?thing|all(?: (?:of )?(?:it|them|eleven|11))?)$/.test(typedAs.slice(wide.from, wide.to + 1).join(" ")) && !isThing(live[live.indexOf(wide) - 1]) && !/^(?:flavou?rs?|kinds?|types?)$/.test(typedAs[wide.to + 1] ?? "") && !live.some((sign) => sign.does === "before")) wanted.unshift({ from: wide.from, to: wide.to, words: new Set(), items: PUBLISHED_ITEMS.filter((item) => !off.some((thing) => thing.items.includes(item))) });
  /** "Drinks", "canned goods": beside a day or another item, it's still theirs. */
  const kind = (thing: Thing) => isKind(new Set(thing.words));
  // "Apple juice" isn't one of ours, and neither is a premium AriZona.
  if ([...things.values()].some((thing) => (isKind(new Set(thing.words)) && tokens[thing.from - 1]?.role === "context" && signs[signs.indexOf(thing) - 1]?.does === "pass" && !/^(?:x?\d+x?|what|which|every|my|our|your|the|these|those|this|some|all|just|only|and|also|plus|with|instead|for|to|not?|send|bring|add|today|now|later)$/.test(typedAs[thing.from - 1] ?? "")) || (thing.words.join() === "premium" && things.has(signs[signs.indexOf(thing) + 1] as Sign) && signs[signs.indexOf(thing) + 1]?.items.some((item) => item.brand !== "Armour")))) return undefined;
  // Nothing here for it to have changed.
  if (off.length === 0 && packs.every((pack) => !pack.no) && alone.length === 0 && !all.some((thing) => thing.mark === "no") && packs[0]?.sign.words[0] !== "tall" && !on.some(kind)) return undefined;

  // ---- the line with each no taken out, and what it's put to marked ----
  let line = given;
  const blank = (from: number, to: number) => (line = line.slice(0, from) + " ".repeat(to - from) + line.slice(to));
  const heard = new Set<Sign["does"]>(["no", "gone", "stays", "later", "never-till", "till", "now", "before", "swap", "with", "only", "all"]);
  heard.add("head");
  for (const sign of signs) {
    const refused = (things.get(sign)?.mark === "no") || packs.some((pack) => pack.no && pack.sign === sign);
    const cut = refused || heard.has(sign.does) || sign.zero || (sign.does === "stop" && sign.words[0] === "but") || (sign.does === "yes" && mayTurn(typedAs[sign.from] ?? ""));
    if (!cut) continue;
    blank(tokens[sign.from]?.start ?? 0, tokens[sign.to]?.end ?? 0);
    for (const token of tokens.slice(sign.from, sign.to + 1)) {
      if (refused && sign.does === "name") token.refused = true;
      else if (refused && sign.does === "pack" && (token.amount || comesIn(token.words[0]))) token.refused = true;
      else Object.assign(token, { role: "filler", words: [], amount: undefined });
    }
  }
  const added = live.flatMap((sign, i) => (/^(?:plus|add|also)$/.test(text(i)) && sign.does === "yes" ? [live.slice(i + 1).find((each) => each.does !== "amount")] : [])).flatMap((sign) => (on.some((thing) => thing === sign) ? (sign?.items ?? []) : [])).concat(on.filter((thing) => kind(thing) || thing.words.join() === "premium").flatMap((thing) => thing.items.filter((item) => !off.some((other) => other.items.includes(item)))));
  return { line, tokens, wanted, added, packed: packs.some((pack) => pack.no) && on.length > 0, out: PUBLISHED_ITEMS.filter((item) => off.some((thing) => thing.items.includes(item)) || (notPacks.size > 0 && on.some((thing) => thing.items.includes(item)) && turnedDown(typed, item))) };
}

export interface Request {
  typed: string;
  /** The same line with what only says they've run out left blank. */
  line: string;
  /** There's an "only" or a swap in it, and we can't tell what it's put to. */
  unclear: boolean;
  /** An "only" that's put to one of our things. */
  narrowed: boolean;
  named: Named[];
  /** There's something in it besides "do you have". */
  says: boolean;
  /** Every word belongs to an item, is its size, a plain count, or filler. */
  whole: boolean;
  tokens: Token[];
  /** All they turned down, when `plainOrder` read it. */
  out?: PublishedItem[];
}

let latest: Request | undefined;
/** The line as it stands without `plainOrder`, while we see whether that's enough. */
let reading: Request | undefined;
export function requestIn(raw: string): Request {
  const request = readRequest(raw);
  if (sized.has(request)) return request;
  // "AriZona 20 oz, no mango": the size beside a group picks among them, with or without an "only".
  const { tokens, named } = request;
  const ours = ourSizes(tokens);
  const [size, ...more] = tokens.flatMap((t, i) => (t.amount?.kind === "size" && !t.refused && ours.includes(t) ? [i] : []));
  if (size !== undefined && more.length === 0) {
    const amount = tokens[size]?.amount as Amount;
    const near = (run: Named) => (size > run.to ? size - run.to : run.from - size);
    const groups = named.filter((run) => run.items.length > 1 && run.items.some((item) => agrees(item, amount)));
    const [closestTo] = [...groups].sort((a, b) => near(a) - near(b));
    // With another item between them, the size is that one's.
    if (closestTo && !named.some((run) => run !== closestTo && near(run) < near(closestTo))) closestTo.items = closestTo.items.filter((item) => agrees(item, amount));
  }
  sized.add(request);
  return request;
}
const sized = new WeakSet<Request>();
function readRequest(raw: string): Request {
  // A long gap says no more than a short one. What they typed is never changed, only how it's read.
  const typed = raw.trim().replace(/[^\S\n]{4,}/g, "   ").replace(/\n{4,}/g, "\n\n\n");
  if (latest?.typed === typed) return latest;
  if (reading?.typed === typed) return (latest = reading);
  const line = heardAs(typed);
  const tokens = tokensOf(line);
  const { runs: named, used, ...only } = narrow(tokens, runsIn(tokens));
  const over = passedIn(line, tokens);
  const unclear = only.unclear || tokens.some((t) => t.either) || over.unclear;
  const inside = (i: number) => named.some((run) => i >= run.from && i <= run.to);
  const whole = named.length > 0 && !named.some((run) => run.near || run.not) && !unclear && tokens.every((t, i) => inside(i) || used.has(t) || t.role === "filler" || t.role === "break" || t.role === "neutral" || (t.amount !== undefined && named.some((run) => run.items.some((item) => t.amount && agrees(item, t.amount)))));
  latest = { typed, line, unclear, narrowed: tokens.some((t) => ONLY.test(t.typed) && used.has(t)), named, says: tokens.some((t) => t.role !== "filler" && t.role !== "break"), whole, tokens };
  if (backIn(typed).unclear || sameThing(typed) || COMPLAINT.test(typed) || WHAT_ELSE.test(typed) || LIST_OF_NO.test(typed)) return (latest = { ...latest, unclear: true });
  const plain = reading ? undefined : ((over.spans.length > 0 && EARLIER.test(line) ? undefined : plainOrder(line, typed)) ?? (over.spans.length > 0 && !over.unclear ? plainOrder(line, typed, over.spans) : undefined));
  if (!plain) return latest;
  if (plain === "either") return (latest = { ...latest, unclear: true });
  // Only where the line would have gone unanswered, shown what they put off, left it out without saying so, or missed one of our names in it.
  reading = latest;
  try {
    const answer = readAs(typed, true);
    const shown = "items" in answer ? answer.items : [];
    const whole = plain.wanted.filter((want) => want.words.size === 0).flatMap((want) => want.items);
    if ("items" in answer && [...whole, ...plain.added].every((item) => shown.includes(item)) && !answer.items.some((item) => plain.out.includes(item)) && plain.out.every((item) => "out" in answer && answer.out.includes(item)) && !("also" in answer && answer.also.length > 0)) return (latest = reading);
  } finally {
    latest = reading;
    reading = undefined;
  }
  // "AriZona in bottles, not cans": the usual way of picking which of a kind is left.
  const sorted = narrow(plain.tokens, runsIn(plain.tokens));
  const runs = !plain.packed ? plain.wanted : sorted.unclear ? [] : sorted.runs;
  if (runs.length > 0) latest = { typed, line: plain.line, unclear: false, narrowed: true, named: runs, says: true, whole: false, tokens: plain.tokens, out: plain.out };
  return latest;
}
/** They ruled something out, whether or not we could read what. */
export function rulesOut(raw: string): boolean {
  const typed = tappedIn(raw);
  const { line, tokens, named, unclear, narrowed } = requestIn(typed);
  const diet = dietIn(line, tokens, named);
  return unclear || narrowed || noneInside(typed) || (diet !== null && diet.kind !== "contents") || asksClaim(typed) || tokens.some((t) => t.refused) || unreadNo(line, tokens) || oneOfThose(tokens, named) || unsure(line, tokens).length > 0;
}
/**
 * Foods to leave out, which are the kit's to read. "No fruit punch" at the end of an order is one of our bottles and not a
 * fruit, and so is "no mango" beside two or more things they do want.
 */
function dietIn(line: string, tokens: Token[], named: Named[]) {
  let left = line;
  // What they've swapped or have already isn't a food to avoid.
  for (const { all: [from, to] } of passedIn(line, tokens).spans) left = left.slice(0, from) + " ".repeat(to - from) + left.slice(to);
  for (let i = 0; i < tokens.length; i++) {
    if (!tokens[i]?.refused) continue;
    let to = i;
    while (tokens[to + 1]?.refused && tokens[to + 1]?.role !== "break") to++;
    const said = tokens.slice(i, to + 1);
    const words = new Set(said.flatMap((t) => (t.role === "known" ? t.words : [])));
    const own = said.every((t) => t.role !== "unknown" && !t.slipped) && itemsFor(words).length === 1;
    // "Watermelon, not mango" picks a flavor. "Fruit punch without mango" asks what's in it.
    const picks = named.every((run) => run.items.length === 1) && tokens[i - 1]?.words[0] === "not";
    if (own && named.length > 0 && (words.size > 1 || picks || (named.length > 1 && named.every((run) => run.items.length === 1)))) {
      // With its "no", or the next thing on the list would be read as what they avoid: "no fruit punch, chicken vienna please".
      const no = tokens[i - 1];
      const from = (no && NEGATIONS.has(no.words[0] ?? "") ? no : said[0])?.start ?? 0;
      const end = said[said.length - 1]?.end ?? from;
      left = left.slice(0, from) + " ".repeat(end - from) + left.slice(end);
    }
    i = to;
  }
  return dietRequest(left, { names: PRINTED, isFood: (word) => FRUIT.has(word) });
}
/** It's about hours, delivery, an address or the like, so an offer to ask the price would miss the point. */
export const isAside = (answer: Answer) => (answer.kind === "question" ? answer.aside : answer.kind === "closest" && answer.said !== null && answer.said !== CANT_TELL);
export const isQuestion = (typed: string) => QUESTION.test(typed) || /\?\s*$/.test(typed);

const CANT_TELL: Said = { lead: "We can’t tell from here. Ask us.", more: "" };
/** They named something we show, and something it shouldn't be or have in it. */
const LEAVE_OUT: Said = { lead: "Ask the office with your exact wording.", more: "" };
/** "Vienna no 6-pack": the one size we've shown is the one they don't want. */
const NO_OTHER_PACK: Said = { lead: "We haven’t shown another pack size.", more: "Ask us about yours." };
const onlyPacksOut = (tokens: Token[]) => {
  const out = tokens.filter((t) => t.refused && t.role !== "break" && t.role !== "filler");
  // Beef Stew has no pack size printed, so there's no "another".
  const gone = [...refusedIn(tokens)];
  return out.length > 0 && gone.length > 0 && gone.every((item) => item.unitShown.endsWith("pack")) && out.every((t) => t.amount?.kind === "pack") && tokens.some((t) => !t.refused && t.role === "known") && !tokens.some((t) => t.role === "unknown");
};
const FRUIT = new Set("mango watermelon strawberry lemon lemonade grape cherry fruit".split(" "));
/** A food in the name of something we show. */
const isOurs = (word: string) => FRUIT.has(word) || word === "beef" || word === "chicken";
/** The words of each thing they turned down. */
function refusedRuns(tokens: Token[]): Set<string>[] {
  const runs: Set<string>[] = [new Set()];
  for (const token of tokens) {
    if (!token.refused || token.role === "break") runs.push(new Set());
    else if (token.role === "known") for (const word of token.words) runs[runs.length - 1]?.add(word);
  }
  return runs.filter((words) => words.size > 0);
}
/** What could be inside any of these, so a "no" to it is never about which item. */
const INSIDE = new Set("chicken beef pork meat lemon bleach sugar".split(" "));
/** "Vienna 0 chicken", "Treet x soy". "Vienna 0, chicken Vienna 2" is how many. */
const NONE_INSIDE = /(?<=\p{L}\s*,?\s+)(?:0|x)\s+(?:chicken|meat|pork|beef|soy|bleach|sugar|salt|sodium|msg|gluten|dairy|nuts?)\b(?!\s*(?:vienn?a|stew|sausage|\d))/iu;
const CANT_HAVE = new RegExp(String.raw`\b(?:can['’]?t|cannot|can not) (?:have|eat|drink|do|take|use) (?:any )?(?:${[...INSIDE].join("|")})\b(?! vienn?a)`, "i");
/** "Vienna, no chicken", "potted meat without beef". Not "vienna, not the Chicken Vienna", which turns down an item by its name. */
function avoids(tokens: Token[]): boolean {
  let words: string[] = [];
  for (const token of [...tokens, null]) {
    if (token?.refused && token.role !== "break") words.push(...token.words.filter((word) => token.role === "known" || INSIDE.has(word)));
    else {
      const rest = words.filter((word) => !INSIDE.has(word) && word !== "canned" && !BRANDS.includes(word));
      if (words.some((word) => INSIDE.has(word)) && (rest.length === 0 || itemsFor(new Set(words)).length === 0)) return true;
      words = [];
    }
  }
  return false;
}
/** "No watermellon" is read as a food to avoid, as "no watermelon" is: another item could have it inside. */
const refusedFood = (token: Token) => token.refused === true && token.slipped === true && token.words.some((word) => isOurs(word) || word === "pork");
/** The line in plain words. Everything here that's given what they typed reads it this way. */
function plain(raw: string): Plain {
  if (spelled?.raw === raw) return spelled.plain;
  const as = plainOf(raw, {
    names: (words) => namedIn(tokensOf(words)).map((run) => run.items.map((item) => item.id)),
    wanted: (words) => requestIn(words).named.length > 0,
    thing: (words) => {
      const tokens = tokensOf(words).filter((t) => t.role !== "filler" && !t.amount);
      return tokens.length > 0 && tokens.every((t) => !t.refused && (t.role === "known" || t.role === "unknown" || t.role === "neutral")) && tokens.some((t) => t.role === "known" || isGoods(t.words[0] ?? "")) && (namedIn(tokensOf(words)).length === 1 || tokens.some((t) => isGoods(t.words[0] ?? "")));
    },
    short: (id) => PUBLISHED_ITEMS.find((item) => item.id === id)?.short ?? "",
    finds: (line, wants, not) => {
      const answer = answerFor(line, true);
      const ids = idsOf(answer);
      return answer.kind !== "writing" && ids.length > 0 && wants.every((want) => want.some((id) => ids.includes(id) || not.includes(id))) && !not.some((id) => ids.includes(id));
    },
  });
  spelled = { raw, plain: as };
  return as;
}
let spelled: { raw: string; plain: Plain } | undefined;
/** For an item they've already tapped, what they haven't said isn't a no. */
const tappedIn = (typed: string) => plain(typed).which?.yes ?? plain(typed).line;
const PRINTED = [...BRANDS, ...PUBLISHED_ITEMS.flatMap((item) => [item.name, item.short])];

/** `rested`: they've stopped for a good while, or pressed the button, so what's there is all of it. */
/** `wants`: what they said to "Do you want bleach and Treet, or no bleach and Treet?" */
export function answerTo(typed: string, rested = false, wants?: boolean): Answer {
  const { line, which } = plain(typed);
  if (!which) return answerFor(line, rested);
  const answer = answerFor(line, rested);
  // "AriZona, no mango, watermelon": the watermelon is one of them already.
  if (wants) return which.ids.length > 0 && which.ids.every((id) => idsOf(answer).includes(id)) ? answer : answerFor(which.yes, true);
  if (answer.kind === "writing") return answer;
  // What they haven't said they want is neither shown nor called left out.
  const theirs = PUBLISHED_ITEMS.filter((item) => which.ids.includes(item.id));
  const items = "items" in answer ? answer.items.filter((item) => !theirs.includes(item)) : [];
  if (items.length === 0) return wants === false ? { kind: "question", said: LEAVE_OUT, aside: false } : { kind: "question", said: { lead: whichOf(which), more: "" }, aside: false, which };
  const left = answer.kind === "closest" ? answer : closest({ items, asks: answer.kind === "many" ? answer.asks : 1, said: null, also: [] }, line);
  return left.kind === "closest" ? { ...left, items, ...(wants === false ? { out: [...left.out, ...theirs.filter((item) => !left.out.includes(item))] } : { which, out: left.out.filter((item) => !theirs.includes(item)) }) } : left;
}
const whichOf = ({ them }: Which) => `Do you want ${them}, or no ${them}?`;
function answerFor(raw: string, rested: boolean): Answer {
  const read = readAs(raw, rested);
  // "Treet, no rice", "Treet but not spicy": it's the Treet, and there was more to it than that.
  const kept = "items" in read && read.kind !== "closest" && (NO_EXTRA.test(raw) || NOT_LIKE.test(raw) || raw.search(PACK_IT) >= 0) ? closest({ items: read.items, asks: read.kind === "many" ? read.asks : 1, said: null, also: [] }, raw) : read;
  NO_EXTRA.lastIndex = 0;
  const answer = kept.kind === "closest" && !kept.said && !kept.note && NOT_LIKE.test(raw) ? { ...kept, exact: false, note: "Ask us about the rest." } : kept;
  // "Only eleven of our 5,000+ products are shown here" is never said of a line that names one of the eleven.
  // "Luncheon meat other brand": not the one we'd show.
  if (answer.kind === "closest" && answer.size && SIZE_ONLY.test(raw)) return { kind: "question", said: { lead: answer.size.ours, more: answer.size.theirs }, aside: false };
  if ("items" in answer && OTHER_BRAND.test(raw)) return { kind: "question", said: LEAVE_OUT, aside: false };
  // "AriZona no straw" is on its way to strawberry.
  if (!rested && /\b(?:no|not|without|minus|w\/o)\s+(?:any\s+|the\s+)?straw$/i.test(raw)) return { kind: "writing", likely: [] };
  // "AriZona no mango ingredients", "Treet, no artificial color": we print no labels, so no item is offered for any brand.
  if (noneInside(raw) && (answer.kind !== "question" || answer.guess || answer.said === LEAVE_OUT || answer.said === NOT_SHOWN)) return answer.kind === "writing" ? { kind: "writing", likely: [] } : { kind: "question", said: CANT_TELL, aside: false };
  if (answer.kind === "question" && !answer.guess && answer.said === LEAVE_OUT && refusesFruit(raw) && requestIn(raw).named.some((run) => run.items.every((item) => item.category === "Beverages"))) return { ...answer, said: CANT_TELL };
  const last = lastCheck(answer.kind === "question" && answer.said === NOT_SHOWN && namesOurs(requestIn(raw).tokens) ? { ...answer, said: LEAVE_OUT } : answer, raw, !rested);
  return last.kind === "question" && last.said === LEAVE_OUT && onlyPacksOut(requestIn(raw).tokens) ? { ...last, said: NO_OTHER_PACK } : last;
}
/** Whatever got this far, an item that says all of something they turned down goes no further. With none left, it's their own words and Ask. */
function lastCheck(answer: Answer, typed: string, typing: boolean): Answer {
  const sized = sizedOut(typed);
  const held = alsoHolds(typed);
  const no = (item: PublishedItem) => saidNo(typed, item, typing) || sized(item) || held(item);
  if (answer.kind === "writing") return answer.likely.some(no) ? { kind: "writing", likely: answer.likely.filter((item) => !no(item)) } : answer;
  if (answer.kind === "question") {
    const guess = answer.guess && lastCheck(answer.guess, typed, typing);
    return guess === answer.guess ? answer : { ...answer, guess: guess && "items" in guess ? guess : undefined };
  }
  const gone = answer.items.filter(no);
  if (gone.length === 0) return answer;
  const items = answer.items.filter((item) => !gone.includes(item));
  if (items.length === 0) return gone.some(held) ? { kind: "question", said: CANT_TELL, aside: false } : { kind: "question", said: LEAVE_OUT, aside: true };
  const left = answer.kind === "closest" ? answer : closest({ items, asks: answer.kind === "many" ? answer.asks : 1, said: null, also: [] }, typed);
  return left.kind === "closest" ? { ...left, items, out: [...left.out.filter((item) => !gone.includes(item)), ...gone] } : left;
}
const noneInside = (typed: string) => asksNoneInside(typed, requestIn(typed).named.some((run) => run.items.some((item) => item.category === "Beverages")));
/** "Watermelon no mango", "fruit punch without the mango" could be about what's in the bottle. "Watermelon, skip the mango", "mango x" and "instead of mango" are about which bottle. */
const BARE_NO = /\b(?:no|not|without|w\/o|zero|minus|hold)\s+(?:(?:the|any|more)\s+)*$/i;
/**
 * "AriZona no mango": Mucho Mango goes, and so does each drink with mango on its label. A drink they asked for by name goes
 * only when the "no" could be about what's in it, and not when it comes after ("no mango, 2 cs watermelon"). "No Mucho Mango"
 * is an item's own name and takes nothing with it.
 */
function alsoHolds(typed: string): (item: PublishedItem) => boolean {
  const { line, tokens, named } = requestIn(typed);
  const fruits: { fruit: string; bare: boolean; to: number }[] = [];
  for (let at = 0; at < tokens.length; at++) {
    if (!tokens[at]?.refused || tokens[at]?.role === "break") continue;
    let to = at;
    while (tokens[to + 1]?.refused && tokens[to + 1]?.role !== "break") to++;
    const words = tokens.slice(at, to + 1).flatMap((token) => token.words.map(asOne));
    const full = words.includes("mucho") || words.includes("punch") || (words.includes("strawberry") && words.some((word) => /^(?:lemonade|lite|light|golden|bear|nicklaus)$/.test(word)));
    const found = full ? [] : words.filter((word) => PUBLISHED_ITEMS.some((item) => holds(item.id, word)));
    const bare = BARE_NO.test(line.slice(0, tokens[at]?.start ?? 0));
    fruits.push(...found.map((fruit) => ({ fruit, bare, to })));
    at = to;
  }
  if (fruits.length === 0) return () => false;
  const byName = named.filter((run) => run.items.length === 1);
  return (item) => fruits.some(({ fruit, bare, to }) => holds(item.id, fruit) && !byName.some((run) => run.items[0] === item && (!bare || run.from > to)));
}
/** "Treet, 3 cs Vienna 8 pack only", "24 count only, vienna": the only size they'll take isn't this one's. "Rice 24 pack only, vienna" is about the rice. */
function sizedOut(typed: string): (item: PublishedItem) => boolean {
  if (!SIZE_ONLY.test(typed)) return () => false;
  const parts = typed.split(/[,;\n]/);
  const only = parts.filter((part) => SIZE_ONLY.test(part)).map((part) => {
    const tokens = tokensOf(part);
    return { part, named: namedIn(tokens), others: tokens.some((token) => token.role === "unknown") };
  });
  return (item) => only.some(({ part, named, others }) => (parts.length === 1 || (named.length === 0 && !others) || named.some((run) => run.items.includes(item))) && otherSizeThan(item, part, ""));
}
/** The kit's check, told which items they also asked for by name, and where a new one starts. */
function saidNo(typed: string, item: PublishedItem, typing = false): boolean {
  const { line, tokens, named } = requestIn(typed);
  const byName = named.some((run) => !run.near && !run.not && run.items.includes(item) && run.items.length <= 2);
  const said = backIn(typed).line;
  return turnedDown(byName ? andThen(said, line, tokens) : said, item, { typing, byName, among: named.length > 1 });
}
/**
 * "Treet not Premium and stew", "Vienna not chicken and Treet", "AriZona bottles, no cans and Treet": the no picks among the
 * ones before it, so what comes after the "and" is the next thing on the order. "Armour, no Treet and stew" is a no to both.
 */
function andThen(typed: string, line: string, tokens: Token[]): string {
  if (line.length !== typed.length) return typed;
  let text = typed;
  for (const [i, and] of tokens.entries()) {
    if (!/^(?:and|&|\+|plus)$/i.test(and.typed)) continue;
    let from = i - 1;
    while (tokens[from]?.refused && tokens[from]?.role !== "break") from--;
    const no = [...refusedIn(tokens.slice(0, i))];
    const wordsOf = (some: Token[]) => new Set(some.filter((t) => t.role === "known").flatMap((t) => t.words));
    let start = from;
    while (start >= 0 && (tokens[start]?.role === "break" || NEGATIONS.has(tokens[start]?.words[0] ?? ""))) start--;
    let first = start;
    while (first >= 0 && tokens[first]?.role !== "break" && !tokens[first]?.refused) first--;
    const before = itemsFor(wordsOf(tokens.slice(first + 1, start + 1)));
    let to = i + 1;
    while (to < tokens.length && tokens[to]?.role !== "break" && !tokens[to]?.refused) to++;
    const next = itemsFor(wordsOf(tokens.slice(i + 1, to)));
    const picks = no.length === 0 || no.some((one) => before.includes(one) || KINDS.some((kinds) => kinds.includes(one.id) && before.some((other) => kinds.includes(other.id))));
    if (from < i - 1 && picks && next.length > 0 && !next.some((one) => before.includes(one))) text = text.slice(0, and.start) + ";".padEnd(and.end - and.start) + text.slice(and.end);
  }
  return text;
}
/** One of our items by its own name, whatever stands around it. A fruit by itself isn't one. */
const namesOurs = (tokens: Token[]) => {
  const near = new Set(tokens.flatMap((t) => (t.role === "known" ? t.words : [])));
  return itemsNamed(tokens).length > 0 && [...near].some((word) => !FRUIT.has(word) && NAMING.has(word) && !BRANDS.includes(word) && word !== "toilet") || [["toilet", "bowl"], ["premium", "luncheon"], ["golden", "bear", "lemonade"]].some((name) => name.every((word) => near.has(word)));
};
/** What stands in the line by name, with any strange word beside it let go. */
const itemsNamed = (tokens: Token[]) => {
  const runs = runsIn(tokens.map((t) => (t.role === "unknown" ? { ...t, role: "context" as const } : t)));
  return PUBLISHED_ITEMS.filter((item) => runs.some((run) => run.items.length <= 2 && !run.near && run.items.includes(item)));
};
function readAs(raw: string, rested: boolean): Answer {
  const typed = raw.replace(/[^\S\n]{4,}/g, "   ").replace(/\n{4,}/g, "\n\n\n");
  const guess = guessFor(typed, rested);
  const { line, tokens } = requestIn(typed);
  const mention = "items" in guess ? [] : mentioned(guess, line, tokens);
  if (!("items" in guess) && mention.length === 0) return guess;
  const words = BROWSING.test(typed) ? [] : unsure(line, tokens);
  // "Can you put treet in my cooler box": a sentence about something we show, with a part we can't place.
  if (!("items" in guess)) return { kind: "question", said: words.length > 0 ? MISREAD : tokens.some((t) => t.role === "unknown" && (isGoods(t.words[0] ?? "") || /^(?:green|black|white|red)$/i.test(t.typed))) ? LEAVE_OUT : { lead: `We’ve featured ${formatList(mention.map(nameOf))}.`, more: toConfirm(typed, "us") }, aside: words.length > 0 };
  if (words.length === 0) return guess;
  // The word they're in the middle of isn't a strange one yet.
  if (!rested && words.length === 1 && fold(typed).endsWith(words[0] ?? "") && /[\p{L}\p{N}]$/u.test(typed)) return { kind: "writing", likely: [] };
  const sure = surely(line, tokens);
  return (sure && brandAsked(line, tokens, sure)) ?? { kind: "question", said: MISREAD, aside: true, guess: sure };
}
/**
 * "Do you have AriZona? Need some for the zamboni crew": one whole brand, asked for in a sentence that's plain on its own,
 * and nothing in the rest that could take it back. It stands on the shelf beside Ask, and the rest stays theirs to say.
 */
function brandAsked(line: string, tokens: Token[], sure: Answer): Answer | undefined {
  const [run, ...others] = namedIn(tokens);
  if (!run || others.length > 0 || !("items" in sure) || !BRANDS.some((brand) => run.words.has(brand)) || !run.items.every((item) => item.brand === run.items[0]?.brand) || run.items.length < 3) return undefined;
  const pieces = line.split(/(?<=[.;!?\n])/);
  const about = pieces.filter((piece) => namedIn(tokensOf(piece)).length > 0);
  const [asked = ""] = about;
  if (about.length !== 1 || !(ORDERS.test(asked) || QUESTION.test(asked.trim())) || unsure(asked, tokensOf(asked)).length > 0) return undefined;
  if (pieces.some((piece) => piece !== asked && (unreadNo(piece, tokensOf(piece)) || BACK.test(piece) || fold(piece).split(" ").some(mayTurn)))) return undefined;
  return { ...closest({ items: run.items, asks: 1, said: null, also: [] }, line), exact: true, but: "" };
}
/** A word for what they named earlier: "get rid of it". */
const BACK = /\b(?:it|its|that|those|them|these|this|ones?)\b/i;
/** What a sentence is about, when that's one or two things we show and the answer so far says only that eleven are here. */
function mentioned(answer: Answer, line: string, tokens: Token[]): PublishedItem[] {
  if (answer.kind !== "question" || answer.said !== NOT_SHOWN || tokens.length < (isQuestion(line) ? 3 : 5) || tokens.some((t) => t.refused)) return [];
  const items = itemsNamed(tokens);
  return items.length <= 2 ? items : [];
}
/** What "Show what we matched" may bring out: only the pieces that read plainly on their own, and nothing they turned down anywhere in the line. Often that's nothing. */
function surely(line: string, tokens: Token[]): Answer | undefined {
  const holds = (part: string) => namedIn(tokensOf(part)).length > 0;
  const all = splitOrder(line, { names: PRINTED });
  const parts = partsToShow(all, holds, knowing(line, tokens)).filter((part) => !unreadNo(part, tokensOf(part)) && unsure(part, tokensOf(part)).length === 0);
  // "Treet, chuck it" is about the Treet.
  // "Treet? Really?": what follows the question mark is what they think of it.
  if ([...line.matchAll(/\?\s*(?=\p{L})([^?\n]+)/gu)].some(([, after = ""]) => !holds(after))) return undefined;
  if (parts.length === 0 || all.some((part) => !parts.includes(part) && !holds(part) && BACK.test(part))) return undefined;
  const answer = guessFor(parts.join("\n"), true);
  const refused = refusedIn(tokens);
  // What a part we left out names stays out of the others too.
  for (const part of all) if (!parts.some((each) => part.includes(each))) for (const run of runsIn(tokensOf(part))) if (run.items.length < 3) run.items.forEach((item) => refused.add(item));
  if (!("items" in answer) || answer.items.some((item) => refused.has(item))) return undefined;
  // A line of an order that stays behind is said, in their words: "We couldn't match: 4cs vienna orig."
  const goods = (part: string) => tokensOf(part).some((t) => t.role === "known" || (t.role === "unknown" && isGoods(t.words[0] ?? "")));
  const missed = all.filter((part) => !parts.includes(part) && goods(part)).map((part) => part.trim().replace(/\s+/g, " "));
  if (missed.length === 0) return answer;
  return { ...(answer.kind === "closest" ? answer : closest({ items: answer.items, asks: answer.kind === "many" ? answer.asks : 1, said: null, also: [] }, parts.join("\n"))), exact: false, missed };
}
function guessFor(typed: string, rested: boolean): Answer {
  const { says, whole, tokens, line, unclear, ...request } = requestIn(typed);
  let { named } = request;
  const last = tokens[tokens.length - 1];
  const unfinished = (): Answer => ({ kind: "writing", likely: likelyFor(tokens) });
  // Characters we don't read ("米", "🍚", "!!!") won't turn into one of our items, so there's nothing to wait for.
  if (typed.trim() && !/[\p{Script=Latin}\p{N}]/u.test(typed)) return /[\p{L}\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(typed) ? { kind: "question", said: NOT_SHOWN, aside: false } : { kind: "question", said: SAY_MORE, aside: true };
  if (rested && BROWSING.test(typed)) return { kind: "many", items: PUBLISHED_ITEMS, asks: 1, also: [] };
  if (!says) return typed.trim() && rested ? { kind: "question", said: SAY_MORE, aside: true } : unfinished();
  if (/\bof$/i.test(typed) && !rested) return unfinished();
  if (fold(typed).length < 3 && !SHORT.has(fold(typed))) return rested ? { kind: "question", said: NOT_SHOWN, aside: false } : unfinished();
  const diet = dietIn(line, tokens, named);
  // "No red 40" ends in a number and is all of it.
  const turnedDown = (diet !== null && diet.kind !== "contents") || asksClaim(typed);
  if (!rested && tokens.length < 7 && last) {
    if (last.half || (!turnedDown && /(?:^|[\s#/x$@])\d[\d./]*$/i.test(line))) return unfinished();
    if (named.length === 0 && last.role === "known" && HANGING.has(last.words[0] ?? "") && tokens.every((t) => t.role === "known" || t.role === "filler")) return unfinished();
  }
  // The last check: any "no" we can't read, and nothing is shown at all.
  const unread = unclear || unreadNo(line, tokens) || (!request.out && oneOfThose(tokens, named));
  /** Something in it is still wanted, besides what they rule out. */
  const wants = tokens.some((t) => !t.refused && (t.role === "known" || t.role === "unknown"));
  // "Just watermelon, no mango": one of our own flavors, and what's left is clear. "Vienna, no chicken" could be about what's inside, so nothing is shown.
  const avoided = avoids(tokens) || (diet?.kind === "avoid" && diet.foods.some((food) => INSIDE.has(food))) || CANT_HAVE.test(typed) || NONE_INSIDE.test(typed);
  const left = [...new Set(named.flatMap((run) => run.items))];
  const spoken = tokens.filter((t) => t.refused && t.role !== "break" && t.role !== "filler" && t.role !== "neutral");
  const ours = named.length > 0 && !unread && !asksClaim(typed) && (!diet || (diet.kind === "avoid" && diet.foods.every(isOurs))) && !REACTS.test(typed) && spoken.length > 0 && spoken.every((t) => t.role === "known");
  // "Arizona w/o mango" leaves one of the four out. "Fruit punch without mango" asks what's in it.
  const oneOf = [...refusedIn(tokens)].every((out) => named.some((run) => { const all = itemsFor(run.words); return all.length > 1 && all.includes(out); }));
  const flavor = ours && !avoided && (oneOf || !WITHOUT.test(typed));
  // "Arizona, no mango" leaves three. "Armour, no chicken" could be about any of the cans, so only a kind of the one they named may go.
  // "Hold the mango, double the Vienna" says which with a verb, so it isn't about what's inside.
  const byVerb = spoken.length > 0 && turnedAway(line, tokens).some(({ thing: [from, to] }) => spoken.every((t) => t.start >= from && t.start < to));
  // "2 cs Vienna. No mango." says it in a sentence of its own, and "no mango or Treet, just Vienna" lists what they won't take.
  const apart = tokens.some((t) => t.refused) && tokens.every((t, i) => !t.refused || t.role === "break" || tokens[i - 1]?.refused || /[.;!\n]\s*(?:(?:and|please|pls)\s+)?no\s*$/i.test(line.slice(0, t.start)));
  const listed = spoken.some((t) => t.words.some((word) => NAMING.has(word) && !FRUIT.has(word))) || NONE_JUST.test(line);
  const plainly = left.length === 1 || byVerb || apart || listed || [...refusedIn(tokens)].every((out) => named.some((run) => run.items.length > 1 && run.items.every((item) => item.brand === out.brand))) || left.every((item) => item.category === "Beverages" || !spoken.some((t) => t.words.some((word) => FRUIT.has(word))) || named.some((run) => run.items.length === 1 && run.items[0] === item));
  if (((diet && diet.kind !== "contents") || tokens.some(refusedFood)) && flavor && plainly) return closest({ items: left, asks: named.length, said: null, also: alsoIn(typed, tokens, named) }, typed);
  // "Skip the fruit punch" turns down a drink by its name, and says nothing about fruit.
  if (named.length === 0 && diet?.kind === "avoid" && diet.foods.every((food) => /^fruits?$/.test(food)) && /^\s*(?:(?:please|pls)\s+)?(?:no|skip|leave out|omit|drop)(?: the| any| more)* fruit punch\W*$/i.test(typed)) return { kind: "question", said: LEAVE_OUT, aside: true };
  if ((diet && diet.kind !== "contents") || asksClaim(typed) || tokens.some(refusedFood) || avoided) return { kind: "question", said: named.length > 0 && !avoided && !asksClaim(typed) && (!diet || (diet.kind === "avoid" && diet.foods.every(isOurs))) && !(diet && WITHOUT.test(typed)) && !/allerg|alerg|intoleran/i.test(typed) ? LEAVE_OUT : CANT_TELL, aside: !wants };
  // "Armour, no 5.5 oz": we never print what those cans weigh, so any of them could be it.
  const unweighed = tokens.some((t) => t.refused && t.amount?.kind === "size" && !PUBLISHED_ITEMS.some((item) => packedAs(item, t))) && named.some((run) => run.items.some((item) => !/oz/.test(item.unitShown)));
  // "Treet, no 6 or 12 pack": we'd have to know every way it's packed.
  const severalPacks = tokens.filter((t) => t.refused && t.amount).length > 1 && tokens.some((t) => t.refused && t.amount?.kind === "pack" && !PUBLISHED_ITEMS.some((item) => packedAs(item, t)));
  if ((unread || unweighed || severalPacks) && named.length > 0) return { kind: "question", said: LEAVE_OUT, aside: !wants };
  const inside = insideOf(typed) ?? natureOf(typed, tokens);
  const unprinted = diet !== null || asksContents(typed) || inside !== null;
  // "Does it contain peanuts" is about one item. It's never answered with four, or with the food itself.
  if (unprinted) named = named.filter((run) => run.items.length <= 2 && !run.items.some((item) => diet?.foods.some((food) => fold(item.name).split(" ").includes(food)) || (inside !== null && fold(item.name).split(" ").some((word) => inside.includes(word) && !DRINKS.has(word)))));

  const words = tokens.filter((t) => t.role !== "amount" && t.role !== "filler").flatMap((t) => t.words);
  const known = new Set(named.flatMap((run) => tokens.slice(run.from, run.to + 1).flatMap((t) => t.words)));
  // "Restock Vienna Sausage" is an order. "Do you restock shelves" is about our merchandisers.
  const restocks = named.length > 0 && !/\bshel(?:f|ves)\b/i.test(typed);
  // "4 cases Treet to Yigo Friday" is ours to bring, whether or not they say "deliver".
  const brought = named.length > 0 && placeIn(typed) === "guam" && /\bto (?:the )?[\p{L}ñ]+/iu.test(typed) && words.every((word) => !/^(?:deliver|ship|pick|pickup)/.test(word));
  const said = unprinted ? CANT_TELL : (publishedFor(restocks ? words.filter((word) => !/^restock/.test(word)) : words, typed, (word) => known.has(word) || NEUTRAL.has(word)) ?? (brought ? DELIVERED : null));

  // "Armour chili, no beans" may be about what someone can't eat. "No 6-pack" isn't.
  const couldBeFood = REACTS.test(typed) || tokens.some((t) => t.refused && t.role === "unknown");
  if (named.length === 0) {
    if (said) return { kind: "question", said, aside: !unprinted };
    // Nothing but a size: "6-pack", "20 fl oz".
    const [size, ...more] = tokens.flatMap(wantedAmount);
    const sized = !unread && size && size.kind !== "count" && more.length === 0 && tokens.every((t) => t.role === "amount" || t.role === "filler" || t.role === "neutral") ? PUBLISHED_ITEMS.filter((item) => agrees(item, size)) : [];
    if (sized.length > 0) return sized.length > 1 ? { kind: "many", items: sized, asks: 1, also: [] } : { kind: "found", items: sized };
    if (!wants && tokens.some((t) => t.refused)) return { kind: "question", said: couldBeFood ? CANT_TELL : LEAVE_OUT, aside: true };
    const strange = tokens.some((t) => t.role === "unknown" || (t.role === "known" && !t.refused));
    const aside = isBusiness(words, typed, strange);
    // "Clorox, no gel": they turned down all of what they named, so it isn't about something we haven't shown. "Fruit punch, no AriZona" is.
    const ours = tokens.some((t) => t.refused) && !tokens.some((t) => t.refused && t.words.some((word) => BRANDS.includes(word))) && tokens.some((t) => t.role === "known" && !t.refused) && !tokens.some((t) => t.role === "unknown");
    // "Watermelon is not selling, send others"
    const rest = tokens.some((t) => t.refused && t.role === "known") && tokens.some((t) => /^(?:others?|rest)$/i.test(t.typed)) && !tokens.some((t) => t.role === "unknown" && !/^(?:others?|rest)$/i.test(t.typed));
    return { kind: "question", said: aside ? NO_ANSWER : ours || rest ? LEAVE_OUT : unread ? (couldBeFood ? CANT_TELL : LEAVE_OUT) : NOT_SHOWN, aside };
  }
  // With one thing named, a size picks among its items: "arizona 20 oz" is three of the four.
  const amounts = ourSizes(tokens).flatMap(wantedAmount);
  const [only, ...others] = named;
  const fit = only && others.length === 0 ? only.items.filter((item) => amounts.every((amount) => agrees(item, amount))) : [];
  const items = fit.length > 0 ? fit : PUBLISHED_ITEMS.filter((item) => named.some((run) => run.items.includes(item)));
  if (!whole || said || (others.length === 0 && fit.length === 0)) return closest({ items, asks: named.length, said, also: alsoIn(typed, tokens, named) }, typed);
  return items.length > 1 ? { kind: "many", items, asks: named.length, also: [] } : { kind: "found", items };
}
const WITHOUT = /\b(?:without|w\/o|w\/out|wout|sans|with no)\b/i;
/** A body's way of saying no. That's never a matter of flavor. */
const REACTS = /allerg|alerg|intoleran|hives|rash|\bsick\b|stomach|react|bellyache|heartburn|swell/i;
/** How it's sold that we haven't published for any of these, so we can't say it's the same: "treet in a jar", "the jumbo vienna". */
const OTHER_PACK = /(?<!\btoo )\b(?:jars?|jugs?|gallons?|pouch(?:es)?|big|bigger|large|larger|small|smaller|mini|jumbo|family)\b/i;
const packageOf = ([first, ...more]: PublishedItem[], not: "can" | "bottle") => {
  const own = not === "can" ? "bottle" : "can";
  if (more.length > 0) return `in ${own}s, not ${not}s`;
  return first?.unitShown.endsWith("pack") ? `in a ${first.unitShown} of ${own}s, not ${not}s` : `in a ${first?.unitShown || own}, not a ${not}`;
};
/** "Arizona half and half" is a flavor, and not one we've shown. */
const HALVES = /\bhalf\s*(?:and|n|&|\+|\/)\s*half\b/i;
/** "We featured Original and Chicken in 6-packs. Ask us about a 12-pack." */
function otherSize(items: PublishedItem[], [size, ...more]: Amount[]): Closest["size"] {
  const [first] = items;
  const asked = size && (size.kind === "pack" ? `${size.n}-pack` : `${size.n} ${size.unit === "gal" ? "gallon" : (size.unit ?? "")} ${size.holder ?? "size"}`);
  // Nothing is printed for some, and we don't guess: "We have no size listed for Treet Luncheon Meat."
  if (first && items.length === 1 && !first.unitShown && asked && size?.kind !== "count" && more.length === 0) return { ours: `We have no size listed for ${first.short}.`, theirs: `Ask us about ${/^(?:8|11|18)\b/.test(asked) ? "an" : "a"} ${asked}.` };
  if (!first?.unitShown || !size || more.length > 0 || items.length > 4 || items.some((item) => !item.unitShown || item.brand !== first.brand || agrees(item, size))) return undefined;
  const pair = items.length === 2 && items.every((item) => item.id.startsWith("armour-vienna"));
  const names = pair ? "Original and Chicken" : formatList(items.map((item) => item.short));
  const theirs = size.kind === "pack" ? `${size.n}-pack` : `${size.n} ${size.unit === "oz" ? "oz" : size.unit === "gal" ? "gallon" : (size.unit ?? "")} ${size.holder ?? "size"}`;
  // "We featured AriZona in 20 fl oz bottles and a 22 fl oz can."
  const packs = [...new Set(items.map((item) => item.unitShown))].map((pack) => (items.filter((item) => item.unitShown === pack).length > 1 ? `${pack}s` : `a ${pack}`));
  return { ours: `We featured ${packs.length > 1 ? first.brand : names} in ${formatList(packs)}.`, theirs: `Ask us about ${/^(?:8|11|18)\b/.test(theirs) ? "an" : "a"} ${theirs}.` };
}
type Closest = Extract<Answer, { kind: "closest" }>;
function closest(found: { items: PublishedItem[]; asks: number; said: Said | null; also: string[] }, typed: string): Closest {
  const { tokens, named, out: off = [] } = requestIn(typed);
  const [{ not } = {}] = named.filter((run) => run.not);
  const sizes = ourSizes(tokens).flatMap(wantedAmount).filter((amount) => amount.kind !== "count");
  // "No original" beside Chicken Vienna is the other Vienna, though Treet has the word on it too.
  const loose = tokens.filter((t) => t.refused && t.role === "known").every((t) => t.words.every((word) => DESCRIBES.has(word)));
  // One they turned down by its own name is always said: "beef stew instead of mango".
  const byName = new Set(refusedRuns(tokens).flatMap((words) => { const items = itemsFor(words); return items.length === 1 ? items : []; }));
  const left = [...refusedIn(tokens)].filter((item) => !found.items.includes(item) && (byName.has(item) || found.items.some((one) => one.brand === item.brand && (!loose || tokens.some(refusedSize) || KINDS.some((kinds) => kinds.includes(one.id) && kinds.includes(item.id))))));
  // "No bottles: lemonade, toilet bowl cleaner": of all the bottles, the one they named.
  const few = left.length < 4 ? left : left.filter((item) => byName.has(item));
  // "Everything except AriZona", "swap Armour for Clorox": the whole brand, by its name.
  const brands = refusedRuns(tokens).flatMap((words) => {
    const items = [...words].every((word) => word === "can" || (DESCRIBES.has(word) && word !== "tall")) ? [] : itemsFor(words);
    return items.some((item) => found.items.includes(item)) ? [] : items;
  });
  const kept = few.length < 4 ? few : [];
  // "No AriZona: treet, mango, stew" leaves out the one of them they named.
  const more = PUBLISHED_ITEMS.filter((item) => !kept.includes(item) && (off.length > 0 ? off.includes(item) && !found.items.includes(item) : brands.includes(item) && !kept.some((one) => brands.includes(one))));
  const out = found.said !== CANT_TELL ? [...kept, ...more] : [];
  const called = [...new Set(named.map(callsIt))];
  // What's left to ask, in place of "the rest": the days and cases they wrote, when there's no mistaking them.
  const said = found.said?.asks ? { ...found.said, more: toConfirm(typed, "Guam") } : found.said;
  const exact = found.said !== CANT_TELL && found.said !== NO_ANSWER && found.also.length === 0 && !not && !named.some((run) => run.near) && !OTHER_PACK.test(typed) && !HALVES.test(typed) && sizes.every((amount) => found.items.some((item) => agrees(item, amount)));
  return { kind: "closest", ...found, said, out, missed: [], called, exact, but: not && named.length === 1 ? packageOf(found.items, not) : "", size: !found.said && found.also.length === 0 && !not ? otherSize(found.items, sizes) : undefined };
}
/** What a thing they named goes by in a list of them. */
const callsIt = ({ items }: Named): string => {
  const [first] = items;
  if (items.length === 1 && first) return first.id === "armour-treet" ? "Treet" : first.short;
  if (items.every((item) => item.id.startsWith("armour-vienna"))) return "Vienna Sausage";
  return first && items.every((item) => item.brand === first.brand) && items.length === PUBLISHED_ITEMS.filter((item) => item.brand === first.brand).length ? first.brand : formatList(items.map((item) => item.short));
};
const MISREAD: Said = { lead: "We may have read that wrong, so we haven’t guessed.", more: "Ask us as written, or try a brand and pack size.", ask: "Ask my question" };
/** The answer as it stands on the page: our guess, once they've tapped to see it for these same words. */
export const opened = (answer: Answer, open: boolean): Answer => (open && answer.kind === "question" && answer.guess ? answer.guess : answer);
/** "What do you sell" is answered with everything we show. */
const BROWSING = /^\s*(?:(?:hi|hello|hey|hafa adai)[,!. ]+)?(?:(?:so )?what(?:['’]?s| is| all)? ?(?:else )?(?:(?:do|does|can|have) (?:you|u|yall|you guys|i|we) (?:sell|have|carry|stock|got|offer|get|buy)(?: here)?|(?:kinds? of )?(?:items|products|brands|flavou?rs|stuff|goods)(?: (?:do|are)(?: (?:you|u|there))?(?: (?:sell|have|carry|stock))?)?|available|on the list|for sale)|(?:the |your |full |whole |product |item |show me |see |can i see )*(?:menu|catalog|catalogue|everything|(?:full|whole|product|item) list|all (?:items|products)|(?:items|products) (?:you )?(?:have|sell|list)))[?!. ]*$/i;
const NOT_SHOWN: Said = { lead: "Only eleven of our 5,000+ products are shown here.", more: "Ask us about it." };
const NO_ANSWER: Said = { lead: "We don’t have that answer here.", more: "Ask us." };
const SAY_MORE: Said = { lead: "Write the item you need.", more: "" };

/** "Hey, it's Junior from the ballpark snack bar" is who's asking. */
const INTRODUCED = /^\W*(?:(?:hi|hey|hello|hafa adai)[\s,!]+)?(?:[Tt]his is|[Ii]t['’]?s|[Ii]['’]?m|[Mm]y name is)\s+(?:\p{Lu}|(?:at|from|with)\b)/u;
/** The parts of a whole order that nothing here answers, by their product words: "2 cases eggs" is "eggs". None goes missing without a mention. */
function alsoIn(typed: string, tokens: Token[], named: Named[]): string[] {
  const also: string[] = [];
  const turned = turnedAway(typed, tokens);
  let from = 0;
  const parts = splitOrder(typed, { names: PRINTED });
  for (const part of parts) {
    // An amount moved in from the next piece ("rice, 20 bags") isn't at the same place in the line.
    let text = part;
    while (text.includes(", ") && !typed.includes(text, from)) text = text.slice(0, text.lastIndexOf(", "));
    const start = typed.indexOf(text, from);
    if (start < 0) continue;
    from = start + text.length;
    if (INTRODUCED.test(part)) continue;
    // "Spam or treet" comes as one piece, and is two things.
    const pieces: { token: Token; i: number }[][] = [[]];
    const inRun = (i: number) => named.some((run) => i >= run.from && i <= run.to);
    for (const [i, token] of tokens.entries()) {
      if (token.start < start || token.end > from) continue;
      // "Treet 2 spam 3": nothing between them but how many.
      if (token.role === "break" || (inRun(i) !== inRun(i - 1) && pieces[pieces.length - 1]?.length)) pieces.push([]);
      if (token.role === "break") continue;
      pieces[pieces.length - 1]?.push({ token, i });
    }
    const holds = (piece: { i: number }[]) => piece.some(({ i }) => inRun(i));
    /** Straight before or after one of ours, it's another thing only with an amount of its own: not "Treet for our rice bowls". */
    const touches = (piece: { i: number }[]) => [(piece[0]?.i ?? 0) - 1, (piece[piece.length - 1]?.i ?? 0) + 1].some(inRun);
    const isThing = (token?: Token) => token !== undefined && (token.role === "unknown" || token.role === "known");
    const counted = (piece: { token: Token }[]) => {
      const said = piece.filter(({ token }) => token.role !== "filler" && token.role !== "neutral").map(({ token }) => token);
      const [head, tail] = [piece[0]?.token.typed ?? "", piece[piece.length - 1]?.token.typed ?? ""];
      return /^(?:with|w\/?)$/i.test(head) || /^(?:with|w\/?)$/i.test(tail) || said.some((token, n) => (token.amount || /^x?\d/.test(token.typed)) && (isThing(said[n + 1]) || isThing(said[n - 1]) || (/^(?:bags|liners)$/i.test(said[n - 1]?.typed ?? "") && isThing(said[n - 2]))));
    };
    for (const within of pieces.some(holds) ? pieces.filter((piece) => !holds(piece) && (!touches(piece) || counted(piece))) : [pieces.flat()]) {
    const goods = within.flatMap(({ token }) => (!token.refused && !turned.some(({ all }) => token.start >= all[0] && token.start < all[1]) && (token.role === "unknown" || token.role === "known" || (/\p{L}/u.test(token.typed) && !fold(token.typed))) ? [token] : []));
    // One of ours is on the shelf or it isn't. It's never listed as something we haven't got here.
    if (goods.length > 0 && goods.every((token) => token.role === "known") && itemsFor(new Set(goods.flatMap((token) => token.words))).length > 0) continue;
    // "Calrose rice for Rosa" is the rice. Without a word we know for goods, only a thing with an amount, or a plain line of a list, is one.
    // "Garbage bags", "rice cooker": two words for one thing.
    const paired = (token?: Token): Token | undefined => {
      const next = within.find((each) => token && each.token.start >= token.end)?.token;
      return token && next && /^\s*$/.test(typed.slice(token.end, next.start)) && /^(?:bags?|liners?|boxes|cans|towels?|cookers?|cups?|plates?|rolls?|trays?|jugs?|jars?|bottles)\.?$/i.test(next.typed) ? next : undefined;
    };
    // "Hot dogs", "bottled water": the word ahead belongs to it.
    const described = (token?: Token): Token | undefined => {
      const before = within.filter((each) => token && each.token.end <= token.start).pop()?.token;
      return token && before && /^[\s-]*$/.test(typed.slice(before.end, token.start)) && (/^(?:bottled|canned|instant|hot|ground|frozen|fresh|brown|white|green|black|red|yellow|large|small|jumbo|mini)$/i.test(before.typed) && !before.refused) && !(before.typed.toLowerCase() === "hot" && !/^(?:dogs?|sauces?|chocolate|cocoa|cups?)\.?$/i.test(token.typed)) ? before : undefined;
    };
    const sure = goods.findIndex((token) => !token.words[0] || isGoods(token.words[0]) || (token.role === "unknown" && (paired(token) || described(token))));
    const plain = within.every(({ token }) => token.role !== "context") && goods.length < 4 && (within.some(({ token }) => token.amount || /^\d/.test(token.typed)) || (parts.length > 2 && !goods.some((token) => /^\p{Lu}/u.test(token.typed))));
    if (goods.length === 0 || (sure < 0 && (!plain || goods.some((token) => FOR_WHOM.has(token.words[0] ?? ""))))) continue;
    const beside = (a?: Token, b?: Token) => a !== undefined && b !== undefined && !tokens.some((t) => t.start >= a.end && t.end <= b.start && t.role === "context" && t.words[0] !== "with");
    let [first, last] = sure < 0 ? [0, goods.length - 1] : [sure, sure];
    while (beside(goods[first - 1], goods[first])) first--;
    while (beside(goods[last], goods[last + 1])) last++;
    also.push(typed.slice((described(goods[first]) ?? goods[first])?.start, (paired(goods[last]) ?? goods[last])?.end).replace(/\s+/g, " "));
    }
  }
  const [halves] = HALVES.exec(typed) ?? [];
  if (halves && named.length > 1 && !also.some((each) => each.includes(halves))) also.push(halves);
  // "The bowl cleaner and a case of bleach": the jug isn't the cleaner.
  const [, jug] = /(?:\band|\bor|\bplus|[,;&+\n])\s*(?:\d+\s*|an?\s+)?(?:(?:cases?|cs|gallons?|gal|jugs?|bottles?|boxes)\s+)?(?:of\s+)?((?:clorox\s+)?bleach)(?=\s*(?:$|[,;.!?&+\n]|and\b|or\b))/i.exec(typed) ?? [];
  if (jug && !tokens.some((token) => token.refused && token.words.includes("bleach")) && !turned.some(({ all }) => typed.lastIndexOf(jug) >= all[0] && typed.lastIndexOf(jug) < all[1]) && !also.some((each) => each.toLowerCase().includes("bleach"))) also.push(jug);
  // "AriZona green tea with AriZona Watermelon": the same brand on both sides, and only one of them on the shelf.
  const [tea] = /\b(?:arizona\s+)?(?:green|black|white|red)\s+tea\b/i.exec(typed) ?? [];
  if (tea && !/\b(?:no|not|skip)\s+(?:(?:the|any|more)\s+)?$/i.test(typed.slice(0, typed.indexOf(tea))) && !tokens.some((token) => token.refused && token.words.includes("tea")) && !turned.some(({ all }) => typed.indexOf(tea) >= all[0] && typed.indexOf(tea) < all[1]) && !also.some((each) => each.toLowerCase().includes(tea.toLowerCase()))) also.push(tea);
  return also;
}
/** "AriZona", when it's every one of its drinks. */
const outOf = (out: PublishedItem[]): string[] => {
  const all = BRANDS.map((brand) => PUBLISHED_ITEMS.filter((item) => fold(item.brand) === brand)).filter((items) => items.length > 1 && items.every((item) => out.includes(item)));
  return [...all.map(([first]) => first?.brand ?? ""), ...out.filter((item) => !all.flat().includes(item)).map((item) => item.short)];
};
/** What isn't on the shelf, and why: turned down, not something we've shown, or not read. */
export function alsoSaid(answer: Answer): string {
  if (!("also" in answer)) return "";
  const list = (parts: string[]) => ended(parts.map((part) => part.replace(/[\s.,;:]+$/, "")).join(", "));
  return [
    "out" in answer && answer.out.length > 0 && `We left out ${formatList(outOf(answer.out))}.`,
    "note" in answer && answer.note,
    answer.also.length > 0 && `Also in your question: ${list(answer.also)}`,
    "missed" in answer && answer.missed.length > 0 && `We couldn’t match: ${list(answer.missed)}`,
    answer.kind === "closest" && answer.which && whichOf(answer.which),
  ].filter(Boolean).join(" ");
}
/** One stop at the end, whatever their words end with. */
const ended = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`);

/** How an item stands to what they wrote: whether it's only near it, and our size when theirs is another. */
export function gapTo(raw: string, item: PublishedItem): { near: boolean; size: string } {
  const typed = tappedIn(raw);
  const { tokens, named } = requestIn(typed);
  const run = named.find((each) => each.items.includes(item));
  if (!run) return { near: false, size: "" };
  if (run.not) return { near: true, size: "" };
  // Their size is the one beside the name, up to the next item in the list.
  const others = named.length > 1 || tokens.some((token) => token.role === "unknown");
  const breaks = tokens.flatMap((token, i) => (token.role === "break" ? [i] : []));
  const before = breaks.filter((i) => i < run.from).pop() ?? -1;
  let after = breaks.find((i) => i > run.to) ?? tokens.length;
  if (!tokens.slice(after + 1, breaks.find((i) => i > after)).some((token) => token.role === "known" || token.role === "unknown")) after = breaks.find((i) => i > after) ?? tokens.length;
  const sizes = (others ? tokens.slice(before + 1, after) : tokens).flatMap(({ amount, refused }) => (amount && !refused && amount.kind === (item.unitShown.endsWith("pack") ? "pack" : "size") ? [amount] : []));
  return { near: run.near ?? false, size: sizes.length > 0 && !sizes.some((amount) => agrees(item, amount)) ? item.unitShown.replace(/ (?:can|bottle)$/, "") : "" };
}

/** Turning to something else, whatever it's called: "actually chopsticks", "tongs instead". */
const INSTEAD = /\b(?:instead|rather|actually|(?:change|switch|swap) (?:it|that|this|them|to|my|our|the)|make (?:it|that|them|this)|meant|thought (?:it|that|this) was)\b/i;
/** Turning down what they picked without its name. */
const OTHER_KIND = /\b(?:different|another|other|bigger|smaller|larger) (?:one|sizes?|flavou?rs?|kinds?|types?|brands?|packs?|cans?|bottles?)\b(?! of (?:it|this|these|that|those)\b)/i;
/** "Make it 22 oz" on a 20 fl oz bottle. A size that was in the search they tapped it from doesn't count, and neither does one we never printed. */
function otherSizeThan(item: PublishedItem | undefined, text: string, before: string): boolean {
  if (!item?.unitShown) return false;
  const kind = item.unitShown.endsWith("pack") ? "pack" : "size";
  const sizesIn = (typed: string) => { const { tokens } = requestIn(typed); return ourSizes(tokens).flatMap(wantedAmount).filter((amount) => amount.kind === kind); };
  const known = before ? sizesIn(before) : [];
  const now = sizesIn(text).filter((amount) => !known.some((one) => one.n === amount.n && one.unit === amount.unit));
  return now.length > 0 && !now.some((amount) => agrees(item, amount));
}
const NOT_THIS = /\b(?:never ?mind|nvm|(?:wrong|different) (?:item|one|thing|product)|chang(?:ed?|ing) (?:my|our) minds?|(?:by|a) mistake|remove|delete|don['’]?t (?:need|want) (?:it|this|that)\b)/i;
/** They want more than the one item, or they're still talking about it. */
const AS_WELL = /\b(?:also|too|plus|with|add(?:ing)?|extra|another|as well|besides|along|together|same|than|it|its|this|that|these|them)\b|^\s*(?:and|n|&|\+)\s/i;
/** "Don't substitute chicken" is how they want the order filled, and "don't forget the invoice" is a yes. */
const NO_SWAPS = /\b(?:please )?(?:no|don['’]?t|do not|never)\s+(?:(?:sub|subs|substitut\w+|swaps?)\b[^,;.\n]*|forget\b)/gi;
/**
 * Whether what they've written since turns down the item they picked. Then they have to answer before the message can name it,
 * so more for the same order, or a question about it, never sets it off. A whole other order on its own does: "2 cases rice".
 */
export function movedOn(raw: string, id: string, before = ""): boolean {
  const text = tappedIn(raw);
  if (OTHER_KIND.test(text) && !isQuestion(text)) return true;
  if (otherSizeThan(PUBLISHED_ITEMS.find((item) => item.id === id), text, before)) return true;
  const { line, tokens, named } = requestIn(text.replace(NO_SWAPS, " "));
  // "No mango" under a drink with mango on its label: ask whether it still belongs.
  if (PUBLISHED_ITEMS.some((item) => item.id === id && (turnsFrom(text, item) || alsoHolds(text)(item)))) return true;
  if ([...refusedIn(tokens)].some((item) => item.id === id) || NOT_THIS.test(withoutRead(line, tokens))) return true;
  // A swap we couldn't read, with the item in it: only they know which way it goes.
  const both = named.some((run) => run.items.some((item) => item.id === id)) && named.some((run) => !run.items.some((item) => item.id === id));
  if (both && (passedIn(line, tokens).unclear || PASSING.test(withoutRead(line, tokens)) || /\binstead\b(?! of)/i.test(line))) return true;
  if (requestIn(text).unclear && !named.some((run) => run.items.length === 1 && run.items[0]?.id !== id)) return true;
  // "Nut free please" is about what's in it, and "no invoice needed" is about the invoice.
  const itself = line.replace(/\b(?:no|not at|can['’]?t do)\s+(?!(?:thanks?|thank|need|longer|more|way|good|go|use|interest|deal|it|this|that|these|those|one|sir|maam|ma['’]am|po|sorry)\b)[\p{L}-]+/giu, " ");
  if (unreadNo(itself, tokensOf(itself)) && !dietIn(line, tokens, named) && !asksClaim(text)) return true;
  const instead = INSTEAD.test(line);
  const turning = instead || tokens.some((token) => ONLY.test(token.typed));
  const goods = tokens.filter((token) => !token.refused && (token.role === "known" || (token.role === "unknown" && !token.half && (instead || token.words.some(isGoods)))));
  if (goods.length === 0 || named.some((run) => run.items.some((item) => item.id === id)) || itemsFor(new Set(goods.flatMap((token) => token.words))).some((item) => item.id === id)) return false;
  // "Make that 2 cases of Watermelon only", "just watermelon": they've turned to another. "Just add rice too" is more of the same order.
  if (instead || (turning && !isQuestion(text))) return !/\b(?:also|plus|too|as well|add(?:ing)?|extra|another)\b/i.test(line);
  // "3 cases, 2 cases rice": the first of them can only be the item.
  const alone = line.split(/[,;.!?\n+&]+|\b(?:and|n|plus)\b/i).some((piece) => { const said = tokensOf(piece); return said.some((t) => t.amount?.kind === "count") && !said.some((t) => t.role === "known" || t.role === "unknown"); });
  return !AS_WELL.test(line) && !alone && !/\?/.test(text);
}

/** The search they tapped the item from turns it down, by its name or by what's printed on it. */
export const refuses = (raw: string, id: string): boolean => refusesIn(tappedIn(raw), id);
const refusesIn = (typed: string, id: string): boolean => [...refusedIn(requestIn(typed).tokens)].some((item) => item.id === id) || PUBLISHED_ITEMS.some((item) => item.id === id && (turnedDown(typed, item) || sizedOut(typed)(item) || alsoHolds(typed)(item) || (item.category === "Beverages" && noneInside(typed) && requestIn(typed).named.some((run) => run.items.includes(item)))));

/** "Armour Potted Meat in a 3 oz can". */
function featuredAs(items: PublishedItem[], asks = 1): string {
  const [first] = items;
  if (!first) return "";
  if (items.length === 1) return `${nameOf(first)}${first.unitShown && ` in a ${first.unitShown}`}`;
  const oneBrand = items.every((item) => item.brand === first.brand);
  if (items.length > 4 && asks > 1) return "all of these";
  if (items.length > 4) return oneBrand ? `${items.length} ${first.brand} items` : `${items.length} of these`;
  return oneBrand ? `${first.brand} ${formatList(items.map((item) => item.short))}` : formatList(items.map(nameOf));
}

/** All they wrote is the name of a thing: "bleach", "calrose rice". No amount, no "no", nothing asked. */
function justNamed(typed: string): boolean {
  const { tokens } = requestIn(typed);
  const latin = /\p{Script=Latin}/u.test(typed);
  if (latin && /(?!\p{Script=Latin})\p{L}/u.test(typed)) return false;
  return typed.trim().length <= 22 && tokens.length > 0 && tokens.length < 4 && tokens.every((t) => !t.refused && (t.role === "known" || t.role === "unknown") && /^[\p{L}\p{M}'’-]+$/u.test(t.typed)) && !/\n/.test(typed.trim());
}
/** The button that sends what they wrote. It names a thing only when there's nothing else to it, and the tag never says "Ask us" twice. */
export function askLabel(answer: Answer, typed: string): string {
  const [first] = answer.kind === "found" ? answer.items : [];
  if (first) return `Ask about ${first.short}`;
  if (answer.kind === "writing" || (answer.kind === "question" && answer.said === SAY_MORE)) return "Ask us";
  if (answer.kind === "question" && answer.said.ask) return answer.said.ask;
  if (answer.kind === "question" && answer.aside && answer.said !== CANT_TELL) return /\bask us\b/i.test(sentence(wordsFor(answer))) ? "Ask my question" : "Ask us";
  if (!justNamed(typed) && typed.trim().split(/\s+/).length < 3) return "Ask my question";
  return justNamed(typed) && !(answer.kind === "question" && (answer.said === CANT_TELL || answer.said === LEAVE_OUT || answer.said === NO_OTHER_PACK)) ? `Ask about ${typed.trim().replace(/\s+/g, " ")}` : "Ask about all of this";
}

export interface Words {
  /** Said just ahead of the names: "We’ve featured". */
  before: string;
  /** An item's name, or a short answer. It's set large. */
  lead: string;
  more: string;
}
/** Everything the tag says under the line, the same on both pages. */
export function wordsFor(given: Answer): Words {
  // "Are you open now" is answered by the clock each time it's drawn, so it turns over at noon and at closing.
  const answer = "said" in given && given.said?.now ? ({ ...given, said: { ...given.said, ...rightNow() } } as Answer) : given;
  const say = (lead: string, more: string, before = ""): Words => ({ before, lead, more });
  if (answer.kind === "found" && answer.items[0]) return say(nameOf(answer.items[0]), answer.items[0].rest);
  if (answer.kind === "many") {
    const names = answer.items.length > 4 ? "" : formatList(answer.items.map((item) => (answer.items.every((other) => other.brand === item.brand) ? item.short : nameOf(item))));
    if (answer.asks > 1) return say(names || "all of these", ". Ask about them together.", "We’ve featured");
    return say("Which one?", names ? `We’ve featured ${names}.` : "See the ones we’ve featured side by side, or ask for something else.");
  }
  if (answer.kind === "closest" && answer.size) return say(answer.size.ours, [alsoSaid(answer), answer.size.theirs].filter(Boolean).join(" "));
  // Lines of an order, not items: Vienna is two items and one line.
  if (answer.kind === "closest" && !answer.said && answer.also.length === 1 && answer.missed.length + answer.out.length === 0 && answer.asks > 1) return say((answer.also[0] ?? "").replace(/[\s.]+$/, ""), ".", "We’ve featured all but one of these:");
  if (answer.kind === "closest" && !answer.said && answer.also.length + answer.missed.length > 0 && answer.asks > 1) return say(formatList(answer.called), `. ${alsoSaid(answer)}`, "We’ve featured");
  if (answer.kind === "closest" && answer.said?.asks) return say(answer.said.lead, `We’ve featured ${answer.items.length === 1 && answer.items[0]?.id === "armour-treet" ? "Armour Treet" : featuredAs(answer.items, answer.asks)}. ${[alsoSaid(answer), answer.said.more].filter(Boolean).join(" ")}`);
  if (answer.kind === "closest") return answer.said ? say(answer.said.lead, `${answer.said.more} We’ve featured ${featuredAs(answer.items, answer.asks)}. ${alsoSaid(answer)}`.trim()) : say(answer.but ? `${answer.items.length === 1 ? answer.items.map(nameOf).join() : featuredAs(answer.items, answer.asks)} ${answer.but}` : featuredAs(answer.items, answer.asks), `. ${alsoSaid(answer) || AS_TYPED}`, "We’ve featured");
  return answer.kind === "question" ? say(answer.said.lead, answer.said.more) : say("", "");
}
export const sentence = ({ before, lead, more }: Words) => (before ? `${before} ${lead}${more}` : `${lead} ${more}`).trim();

/** The answer as a screen reader hears it. */
export function spokenFor(answer: Answer, heard: string): string {
  if (answer.kind === "found" && answer.items[0]) return `1 item for ${heard}: ${nameOf(answer.items[0])}${answer.items[0].unitShown && `, ${answer.items[0].unitShown}`}.`;
  if (answer.kind === "many" && answer.asks === 1) return `${answer.items.length} items for ${heard}. ${sentence(wordsFor(answer))}`;
  return sentence(wordsFor(answer));
}

const idsOf = (answer: Answer) => ("items" in answer ? answer.items : answer.kind === "writing" ? answer.likely : []).map((item) => item.id);
/**
 * What may stay on the shelf the moment the words change: what's there, if it's still the answer to the line as it stands.
 * Otherwise nothing, so "no beef stew" never keeps Beef Stew for even the length of a pause.
 */
export function stillTrue(shown: Answer, typed: string): Answer | null {
  if (sameAnswer(shown, answerTo(typed))) return shown;
  const now = answerTo(typed, true);
  return now.kind !== "writing" && idsOf(now).join() === idsOf(shown).join() && (idsOf(now).length > 0 || sameAnswer(now, shown)) ? now : null;
}

/** True while more typing hasn't changed the answer, so the shelf can hold still. */
export function sameAnswer(a: Answer, b: Answer): boolean {
  if (a.kind !== b.kind) return false;
  const ids = (x: Answer) => [...idsOf(x), "said" in x ? `${x.said?.lead} ${x.said?.more}` : "", alsoSaid(x)].join();
  return ids(a) === ids(b);
}

/** How long a pause means they've stopped. Nothing old is left standing while it runs, so a question can take a little longer than an item. */
export function pauseFor(typed: string): number {
  if (typed.length < 3) return 400;
  const answer = answerTo(typed);
  return "items" in answer || (answer.kind === "writing" && answer.likely.length > 0) ? 320 : 400;
}

/** Groups drawn standing together, smallest first. */
const TOGETHER: [picture: string, ids: string[]][] = [
  ["mix-vienna", ["armour-vienna-original", "armour-vienna-chicken"]],
  ["mix-luncheon", ["armour-treet", "armour-premium-luncheon"]],
  ["mix-tallboy", ["arizona-fruit-punch", "arizona-watermelon", "arizona-mucho-mango"]],
  ["mix-arizona", PUBLISHED_ITEMS.filter((item) => item.brand === "AriZona").map((item) => item.id)],
  ["mix-armour", PUBLISHED_ITEMS.filter((item) => item.brand === "Armour").map((item) => item.id)],
];

const kindOf = ({ id }: PublishedItem) => TOGETHER.find(([, ids]) => ids.length < 4 && ids.includes(id))?.[0] ?? id;
/** What to stand in the gap: one item, a group drawn together, or any other few side by side ("armour-treet+armour-beef-stew"). */
export function pictureFor(items: PublishedItem[]): string | null {
  const [first] = items;
  if (!first) return null;
  if (items.length === 1) return first.id;
  const ids = items.map((item) => item.id);
  // More than fit at a size anyone can read: one of each kind stands for the rest. The list page shows them all.
  const kinds = items.filter((item, i) => items.findIndex((other) => kindOf(other) === kindOf(item)) === i).map((item) => item.id);
  return TOGETHER.find(([, group]) => group.length === ids.length && ids.every((id) => group.includes(id)))?.[0] ?? (ids.length > 5 && kinds.length > 1 ? kinds : ids).join("+");
}
