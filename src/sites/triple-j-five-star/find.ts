import { dietRequest, FOODS, saysNo } from "../../kit/diet";
import { splitOrder } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { fold } from "../../kit/search";
import { BRANDS, CUTS, itemById, ITEMS, type Item } from "./data";
import type { Island } from "./island";
import { begins, guess, isFood, KINDS, keyOf, KNOWN, LONGEST, plainWord, senseOf, single, type Sense } from "./words";

/** One stretch of what was typed, and what it means. `text` is always the buyer's own spelling. */
export interface Piece {
  is: Sense | { is: "comma" } | { is: "unknown" } | { is: "part"; senses: Sense[] };
  words: string[];
  text: string;
  /** Where it starts in the text. */
  at: number;
}
/** What on this page answers one thing they asked about. */
interface Rows {
  named: string[];
  /** Names known for it, then the nearest thing. */
  closest: string[];
  /** What they called it, in their own spelling. */
  said: string;
}
export interface Typed {
  /** Exactly what's in the box, but for the spaces around it. */
  raw: string;
  pieces: Piece[];
  /** "Brisket and fries" is two things. */
  wants: Rows[];
  /** Nothing was left over but how many and by when. */
  clear: boolean;
  /** Cuts and brands they said they don't want. */
  out: Set<string>;
  /** The ones of those they named themselves. "No ribeye" leaves out the tomahawk as well, but ribeye is what they said. */
  told: Set<string>;
  /** The text without those, for the diet reader. "Steak, not ribeye" is a choice of cut, not an allergy. */
  rest: string;
  /** They want it off the bone. Nothing here says which cuts come that way. */
  boneless: boolean;
  /** They said no to something. */
  refused: boolean;
  /** They asked for a food that isn't a cut or a brand here. */
  food: boolean;
  /** They said "no" to something and we can't tell what. */
  no: boolean;
  /** Words that aren't plain searching or ordering, so we may have read the rest wrong. */
  strange: string[];
  /** What those words, or a "no" we can't read, were said about. None of it is listed, even when they ask to see the rest. */
  doubt: Set<string>;
  /** All they said is what they don't want, such as "no fat". */
  only: boolean;
  /** They want it a way nothing here can answer, such as "brisket, no fat". */
  limit: boolean;
  /** Fresh, or never frozen. Nothing here says which cuts come that way. */
  fresh: boolean;
  /** Only the thing they named: "ribeye, no substitutions". */
  exact: boolean;
  /** They ruled out a food that isn't sold here by name, such as pork. An episode may cook with it. */
  cooking: boolean;
  /** They ruled out Certified Angus Beef by name. */
  noCab: boolean;
  /** "Brisket, not smoked": the cut alone, with none of its dishes or pictures. */
  uncooked: boolean;
  /** All they ruled out is a brand or a cut, so it's a choice and not a diet. */
  chosen: boolean;
  /** Dishes they ruled out by name while still asking for the cut: "strip loin, not kalbi". */
  undish: Set<string>;
  /** They said how it should be trimmed, and nothing here says how anything is. */
  trim: boolean;
  island: Island | null;
}

/** For matching only, every kind of apostrophe is one and every kind of dash is one. Nothing changes length. */
const plain = (text: string) => text.replace(/['’‘`´]/g, "’").replace(/[‐‑‒–—―−﹣－]/g, "-");

/** Words that sound like a "no" and aren't, blanked so nothing changes place: "never ordered Hereford before", "nothing fancy", "not just ribeye", "no subs". */
const HARMLESS = /\b(?:have |had )?never (?=(?:ordered|tried|bought|made|cooked|used|had|done|grilled|smoked|eaten)\b[^,.;!?\n]{1,40}\b(?:before|yet)\b)|\bnothing (?:too )?(?:fancy|crazy|special|major|big|huge)\b|\b(?:no|without) (?:substitut\w*|subs?|swaps?|swapping|replacements?)\b(?! (?:for|to|of)\b)|\b(?:do ?n’?t|do not|never) (?:sub|substitute|swap)\b(?: (?:it|them|anything|brands?))?(?=\s*(?:[.,;:!?\n]|$|please|pls|thank|thx))|\bnot (?:just|only)\b(?= )|\bfor (?:a|the|our|my) grill[ -]?outs?\b|\b(?:the )?exact(?:ly)? (?:that |this |the |same )?(?:brands?|match|items?|one)\b/gi;
/** "Brisket, not smoked, raw" is the cut itself. Bacon that isn't smoked is another matter. */
const COOKED = "(?:cooked|smoked|grilled|roasted|seasoned|marinated|prepared|braised|seared|charred|fried|barbecued|sauced)";
const RAW = new RegExp(`\\b(?:but )?(?:not|isn’?t|never|non|(?:do ?n’?t|do not) want (?:it|them|that|those)) (?:the |a |any |it |to be |be |being |already )*(?:pre[ -]?)?${COOKED}\\b(?: (?:one|ones|kind|version|style|type)\\b)?(?! (?:with|in|by|on|at|near)\\b)|\\bun(?:cooked|smoked|seasoned|marinated|grilled)\\b`, "gi");
const CURED = /\b(?:bacon|ham|spam|sausages?|hot ?dogs?|links?|tocino|longganisa|chicken|wings?|nuggets?|turkey|pork)\b/i;
/** Who it's for or who it's from, which is never what they're ordering: "attn Maria", "c/o Joe". */
const PERSON = /\b(?:attn|attention|c\/o|care of)\b[:.]? *(?:(?:mr|mrs|ms|chef)\b\.? *)?(\p{L}[\p{L}’-]*)/giu;
/** "We have no brisket left in the freezer, send 3 cases", "no more brisket on the shelf, need 2 cs": they've run out, and it's what they want. */
const RUN_OUT = /\b(?:(?:we|i)(?:’ve)? (?:have |got |have got |currently have )?|there(?:’s| is) )?(?:zero|no)( more)? ([\p{L}’®-]+(?: [\p{L}’®-]+){0,3}?)(?: (?:left|remaining)(?: (?:in|on|at) (?:my|our|the) [\p{L}-]+)?| (?:in|on|at) (?:my|our|the) (?:freezer|shel(?:f|ves)|walk[ -]?in|store|shop|restaurant|kitchen|cooler|chiller|stockroom))?(?=[\s,;.!-]+(?:(?:so|and|we|i|please|pls|can|could|you|u|to|’ll|will) )*(?:need|send|get|order|bring|want|restock|reorder|deliver)\b(.*))/giu;
/** "We usually get ribeye from the other place but they're out": somebody else has none, so they're asking here. */
const THEY_RAN_OUT = /(?<=\b(?:get|got|buy|bought|order|ordered) [^.;!?\n]{2,40} from [^.;!?\n]{2,30}[, ]+)(?:but |and |cause |because |since )?they(?:’re|re| are| were) (?:all |always |sold |currently |totally )?out(?: of (?:it|them|that|those|stock))?\b/gi;
const calm = (text: string) => {
  const blank = (said: string) => " ".repeat(said.length);
  let said = plain(text)
    .replace(HARMLESS, blank)
    .replace(THEY_RAN_OUT, blank)
    .replace(PERSON, (said: string, name: string) => (names(name) ? blank(said.slice(0, -name.length)) + name : blank(said)))
    // Kitchens say "86 the brisket" for "take it off".
    .replace(/\b86(?:’?d|’?ed)? (?=(?:the|all|any|that|those)\b)|\beighty[ -]six (?=(?:the|all|any|that|those)\b)/gi, (m) => "no".padEnd(m.length));
  said = said.replace(RUN_OUT, (all: string, more: string | undefined, what: string, after: string) => {
    const lacks = /\b(?:left|remaining)\b| (?:in|on|at) (?:my|our|the) /i.test(all) || (more && /^(?:we|i|there)\b/i.test(all));
    // "No more brisket, send ribeye": what comes after is what they want instead.
    // "No Tyson left, need 4 cases of chicken wings" is still Tyson.
    const same = (id: string) => pieces(what).flatMap(leads).includes(id);
    if (!lacks || !names(what) || (names(after) && !pieces(after).flatMap(leads).some(same))) return all;
    const at = all.indexOf(what, all.search(/\b(?:zero|no)\b/i) + 2);
    return `${blank(all.slice(0, at))}${what}${blank(all.slice(at + what.length))}`;
  });
  return CURED.test(said) ? said : said.replace(RAW, blank);
};

/** Whether these words name a cut, a brand or a food. */
const names = (words: string) => pieces(words).some((p) => /^(?:cut|dish|brand|cab|beef|steak|roast|kind|other|animal)$/.test(p.is.is));

const uncooked = (text: string) => !CURED.test(text) && plain(text).search(RAW) >= 0;

/** "40", "5-6" and "1/2" say how many. "1/15" and "5th" say when. "80/20", "2%" and "16oz" say what kind. */
function figure(text: string): Sense {
  if (/^\d+(?:[.,]\d+)?(?:lbs?|kgs?|pcs?|cs)$/i.test(text)) return { is: "unit" };
  if (/^\d+(?:st|nd|rd|th)$/i.test(text) || /^\d{4}-\d{1,2}-\d{1,2}$/.test(text)) return { is: "date" };
  const [, month, day, year] = /^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?$/.exec(text)?.map(Number) ?? [];
  if (month && day && month <= 12 && day <= 31 && (year || text.includes("/"))) return { is: "date" };
  return { is: /^\d+(?:[.,]\d+)?(?:-\d+)?$/.test(text) ? "number" : "plain" };
}

/** Cuts the text into pieces, longest known phrase first, then unfinished words, then likely misspellings. */
function pieces(typed: string): Piece[] {
  // "w/o" and "w/out" are swapped for words as long as they are, so every place in the text stays the same.
  const text = calm(typed).replace(/\bw\/o\b/gi, "non").replace(/\bw\/out\b/gi, "minus");
  type Token = { word: string; start: number; end: number; piece?: Piece };
  const tokens: Token[] = [];
  let at = 0;
  while (at < text.length) {
    const word = /[\p{L}\p{M}\d]+(?:[’'./-][\p{L}\p{M}\d]+)*(?:[’'%]|(?=\s|$))?/uy;
    word.lastIndex = at;
    let hit = word.exec(text)?.[0];
    if (hit) {
      // "Two-bone" is two words, but "12/31" and "10-15" are one.
      if (/[\p{L}][-/]|[-/][\p{L}]/u.test(hit)) hit = hit.split(/[-/]/)[0] as string;
      const number = /\d/.test(hit) && !senseOf(keyOf([fold(hit).replace(/ /g, "")]));
      tokens.push({ word: fold(hit).replace(/ /g, ""), start: at, end: at + hit.length, ...(number && { piece: { is: figure(hit), words: [fold(hit)], text: hit, at } }) });
      at += hit.length;
      continue;
    }
    const mark = String.fromCodePoint(text.codePointAt(at) as number);
    if (/[,;+&\n]/.test(mark) || (mark === "/" && /(?<!\bw)[\p{L}®™]\s*$/u.test(text.slice(0, at)) && /^\s*\p{L}/u.test(text.slice(at + 1)))) tokens.push({ word: "", start: at, end: at + 1, piece: { is: { is: "comma" }, words: [], text: mark, at } });
    // A question mark or a full stop can go. Any other mark means something.
    else if (!/[\s.?!’'"()/®™-]/.test(mark)) tokens.push({ word: "", start: at, end: at + mark.length, piece: { is: { is: "plain" }, words: [], text: mark, at } });
    at += mark.length;
  }

  const out: Piece[] = [];
  const run = (from: number, to: number) => tokens.slice(from, to);
  for (let i = 0; i < tokens.length; ) {
    const token = tokens[i] as Token;
    if (token.piece) {
      out.push(token.piece);
      i += 1;
      continue;
    }
    let room = 1;
    while (room < LONGEST && tokens[i + room] && !tokens[i + room]?.piece) room += 1;
    const make = (n: number, is: Piece["is"]): Piece => ({ is, words: run(i, i + n).map((t) => t.word), text: text.slice(token.start, tokens[i + n - 1]?.end), at: token.start });
    const joined = (n: number) => keyOf(run(i, i + n).map((t) => t.word));
    let hit: Piece | undefined;
    for (let n = room; n > 0 && !hit; n -= 1) {
      const sense = senseOf(joined(n), n);
      if (sense) hit = make(n, sense);
    }
    const known = (n: number) => run(i, i + n).every((t) => KNOWN.has(single(t.word)));
    // The last word may only be half typed.
    if (i + room === tokens.length && (!hit || (hit.words.length < room && !known(room)))) {
      const start = run(i, i + room).map((t) => t.word).join("");
      const senses = room > 1 || out.length > 0 ? (start.length > 2 ? begins(start) : []) : begins(start);
      if (senses.length > 0) hit = make(room, { is: "part", senses });
    }
    // "Be" is a small word anywhere else. Alone in the box, it's the start of "beef".
    if (tokens.length === 1 && token.word.length < 4 && /^(?:plain|filler|number|unit|date)$/.test(hit?.is.is ?? "")) {
      const senses = begins(token.word);
      if (senses.length > 0) hit = make(1, { is: "part", senses });
    }
    if (!hit || (/^(?:plain|filler|number|unit|date)$/.test(hit.is.is) && hit.words.length < room)) {
      let best: { n: number; sense: Sense; off: number } | undefined;
      for (let n = Math.min(room, 4); n > 0; n -= 1) {
        if (known(n)) continue;
        const near = guess(joined(n));
        if (near && near.off < (best?.off ?? 9)) best = { n, ...near };
      }
      if (best) hit = make(best.n, best.sense);
    }
    // "Prime ribb" and "strip loan": the first word is known, and the two together are nearly a name.
    if (hit && hit.words.length < room && !KNOWN.has(single(tokens[i + hit.words.length]?.word ?? "")) && !senseOf(joined(hit.words.length + 1).slice(joined(hit.words.length).length))) {
      const near = guess(joined(hit.words.length + 1));
      if (near && near.off === 1 && /^(?:cut|brand|cab)$/.test(near.sense.is)) hit = make(hit.words.length + 1, near.sense);
    }
    hit ??= make(1, { is: "unknown" });
    // "Not after lunch" and "before the dinner rush" say when.
    if (/^(?:breakfast|brunch|lunch|dinner|supper)$/.test(hit.words.join(" ")) && /\b(?:after|before|until|till?|during) (?:the )?$/i.test(text.slice(0, hit.at))) hit = { ...hit, is: { is: "date" } };
    out.push(hit);
    i += hit.words.length;
  }
  return out;
}

const is = (...kinds: Piece["is"]["is"][]) => (p: Piece) => kinds.includes(p.is.is);
const THING = is("cut", "dish", "brand", "brands", "kind", "beef", "meat", "steak", "roast", "cab", "use", "other", "animal", "rival", "unknown", "part");
/** "Chicken, no Tyson or Kraft." A word between that says something, as in "not frozen brisket" or "do you not have", means something else. */
const OUT = /^(?:non|no|not|dnt|dnot|donot|than|in place of|in lieu of|nor|never|nothing|dont|cant|without|except|minus|besides|excluding|exclude|omit|omitting|avoid|avoiding|skip|instead|rather|walang|wala|hindi|huwag|scratch|nix|zero|drop|cancel|scrap|strike|veto|vetoed|remove|lose|ditch|nix|nixed|delete)$/;
/** The longer ways to start one: "don't bother with the patties", "no thank you on the short rib", "we're all set on ribeye". */
const OUT_PHRASE = /^(?:(?:dont|not|no need to) bother(?: with)?|never again(?: with)?|no (?:thank you|thanks|thank) (?:on|to|for)|no to|(?:(?:we ?re|were|im|i am|we are)(?: all)?|all) (?:set|good|covered) (?:on|for|with)|no need for|not (?:interested in|feeling|into))$/;
const BETWEEN = /^(?:the|an?|any|more|some|want|need|like|use|eat|of|than|from|by|with|on|(?:im |i am |we are |were )?looking for|interested in)$/;
const JOINS = (p: Piece) => is("comma", "and")(p) || p.words.join(" ") === "or";
const NAMED = is("cut", "brand", "cab", "dish");
/** "Just ribeye", "only Kraft", "need tri-tip": after a "no", they've started asking again. */
const AGAIN = /^(?:bump|add|double|increase|up|yes on|yes to|go|do|use|try|lets do|lets go|put|swap in|still|just|only|but|instead|rather|yes|yeah|ok|okay|then|keep|give|send|show|make|ill take|well take|go with|how about|what about|(?:.* )?(?:get|got|need|want|have|order|buy|carry|sell|stock|looking for|like))$/;
/** Beef in general, or a food these brands make. */
const GENERAL = is("beef", "meat", "steak", "roast", "kind", "other");
/** "Tyson? Pass.", "Tyson, no thanks.", "Tyson, skip it": a "no" to what was just named. */
const PASSED = /(?<=^|[\s,;:.?!-]|\p{L}(?=’s))(?:(?:(?:i|we)(?:’?ll| will)? |gonna |hard )?pass(?: on (?:that|it|them)(?: one)?)?|nah+|nope|naw|no,? ?(?:thanks?(?: you)?|thx|ty)|not (?:that|this) (?:one|brand)|skip (?:it|that|them)(?: one)?|not interested|(?<=\?\s*)not (?:today|tonight|now|this (?:time|week|month))|(?<=\p{L} )not this (?:time|week|month|year|round)|(?:(?:it |that )?(?:’s|is|are|’re) )?(?:a |an )?(?:hard |big |absolute |total )?(?:no[ -]go|(?<=(?:hard|big|absolute|total) )no|nono|no[ -]no)|(?:’s| is| are|’re) (?:not|never) (?:for|working for) (?:us|me)|(?:can |should |gets to )?sit(?:s|ting)?(?: (?:this|that) (?:one|week|time))? out|(?:’s| is| are|’re) (?:vetoed|covered|off (?:the|our|my) (?:list|menu|table))|(?<=\?\s*)no|(?<=\p{L}[ ,]+)no(?=(?: (?:please|pls|thanks?|thank you|thx))?\s*(?:[.,;!\n](?!\s*\d)|$)))(?=\s*(?:[.,;:!?\n-]|$|(?:instead|just|only|how about|what about|please|pls)\b))/giu;
/** The one before each of those, and the words that said so. `lost` when it could be about more than one. */
function passedOn(list: Piece[], text: string): { out: Set<Piece>; by: Set<Piece>; lost: boolean } {
  const out = new Set<Piece>();
  const by = new Set<Piece>();
  let lost = false;
  for (const m of calm(text).matchAll(PASSED)) {
    const from = m.index;
    const before = list.filter((p) => p.at < from);
    let i = before.length - 1;
    while (i >= 0 && (is("comma", "filler", "plain", "number", "unit")(before[i] as Piece) || by.has(before[i] as Piece))) i -= 1;
    if (i < 0 || !(NAMED(before[i] as Piece) || GENERAL(before[i] as Piece))) continue;
    // "Tyson wings? Pass."
    const said = new Set<Piece>();
    for (; i >= 0 && (NAMED(before[i] as Piece) || GENERAL(before[i] as Piece) || is("filler")(before[i] as Piece)); i -= 1) if (THING(before[i] as Piece)) said.add(before[i] as Piece);
    // "Tyson and Kraft? Pass." could be about one or both.
    if (i >= 0 && !is("comma")(before[i] as Piece) && JOINS(before[i] as Piece)) lost = true;
    // "No pass": it's part of another "no".
    if (i >= 0 && OUT.test((before[i] as Piece).words.join(" "))) continue;
    said.forEach((p) => out.add(p));
    list.filter((p) => p.at >= from && p.at < from + m[0].length).forEach((p) => by.add(p));
  }
  return { out, by, lost };
}

/** The words that turn one: "if not", "or if you're out", "if there's no". */
const LACKING = /^(?:not|no|none|dont|doesnt|isnt|arent|cant|without|out|unavailable)$/;
/** The same thing said outright: "or else", "failing that", "as a backup". */
const FALLBACK = /^(?:or else|failing that|failing which|in that case|worst case|alternatively|as (?:a |my |our )?(?:back ?up|fall ?back|second choice|alternate)|(?:my |our )?(?:back ?up|fall ?back|(?:first|second|1st|2nd) (?:choice|pick|option)|plan b))$/;
/**
 * "Strip loin, if not tenderloin" is a first choice and a second one, not a "no". The "not" becomes a comma between them.
 * "Chicken, if not Tyson" turns down a brand of what they asked for, so that one stays a "no".
 */
function secondChoice(all: Piece[]): { list: Piece[]; read: Set<Piece> } {
  const list = [...all];
  const read = new Set<Piece>();
  const said = all.map((p) => p.words.join(" "));
  const blank = (from: number, to: number) => {
    for (let j = from; j <= to; j += 1) {
      // "If brisket isn't in stock, ribeye": brisket is still the first choice.
      if (NAMED(all[j] as Piece)) continue;
      const p = { ...(all[j] as Piece), words: [], is: { is: j === to ? "comma" : "plain" } } as Piece;
      list[j] = p;
      read.add(p);
    }
  };
  all.forEach((_, i) => {
    for (let n = Math.min(i + 3, all.length - 1); n >= i; n -= 1) if (FALLBACK.test(said.slice(i, n + 1).join(" "))) return blank(i, n);
    if (said[i] !== "if" || /^(?:only|but)$/.test(said[i - 1] ?? "")) return;
    let n = i + 1;
    while (n < all.length && n <= i + 5 && !LACKING.test(said[n] ?? "") && !is("comma")(all[n] as Piece)) n += 1;
    if (!LACKING.test(said[n] ?? "") || n > i + 5) return;
    const next = all.slice(n + 1).find((p) => !is("comma", "filler", "plain", "number", "unit")(p) && !AGAIN.test(p.words.join(" ")));
    // "Ribeye, or tri-tip if you can't" says it at the end.
    if (!next && /^(?:or|otherwise)$/.test(said.slice(0, i).reverse().find((w) => /^(?:or|and|otherwise|,)$/.test(w)) ?? "") && all.slice(0, i).filter(NAMED).length > 1) return blank(i, all.length - 1);
    if (!next || !(NAMED(next) || is("beef", "meat", "steak", "roast", "kind")(next))) return;
    const before = all.slice(0, i).filter(THING);
    if (is("brand", "cab")(next) && !before.some(NAMED) && before.some((p) => leads(p).some((id) => leads(next).includes(id)))) return;
    blank(i, n);
  });
  return { list, read };
}
/**
 * How far a "no" goes. It carries on past what a brand makes ("no Tyson chicken"), through commas, slashes, "or" and "and",
 * until they clearly ask for something again: "just ribeye", "need ribeye", "2 cases ribeye".
 */
function reach(list: Piece[], said: string[], from: number): { over: Piece[]; lost: boolean } {
  const over: Piece[] = [];
  let general = false;
  let aside = false;
  let clear = false;
  /** Where the last thing named after a bare comma starts, in case an amount after it shows they want it. */
  let bare = -1;
  let joint = "";
  for (let at = from; at < list.length; at += 1) {
    const p = list[at] as Piece;
    const word = said[at] as string;
    if (JOINS(p) || word === "and" || word === "nor") {
      joint = joint && joint !== "," ? joint : is("comma")(p) && word !== "and" ? "," : word;
      aside = false;
      over.push(p);
      continue;
    }
    if (over.length > 0 && AGAIN.test(word)) {
      // "No ribeye, brisket only"
      if (!joint && bare > 0 && /^(?:only|instead|ok|okay|yes)$/.test(word)) over.length = bare;
      clear = true;
      break;
    }
    if (is("number", "unit")(p) && over.some(THING)) {
      const next = list.slice(at).find((q) => !is("number", "unit", "filler", "plain", "spec")(q));
      // "No brisket, 2 cases ribeye" and "no brisket, ribeye 2 cases"
      if (joint && !/^(?:or|nor)$/.test(joint) && next && THING(next)) clear = true;
      else if (!joint && bare > 0) {
        over.length = bare;
        clear = true;
      }
      if (clear) break;
      continue;
    }
    if (is("for", "with")(p) || /^(?:in|on|to|at)$/.test(word)) {
      // "No Tyson for the wings" is still about Tyson. "No brisket, ribeye for Friday" wants the ribeye.
      if (is("for")(p) && !joint && bare > 0 && !/^(?:me|us)$/.test(said[at + 1] ?? "")) {
        over.length = bare;
        clear = true;
        break;
      }
      aside = true;
      continue;
    }
    if (!THING(p)) {
      if (!is("date", "island", "service", "claim")(p)) over.push(p);
      continue;
    }
    if (aside) general ||= NAMED(p);
    else {
      // What a refused brand makes goes with the brand. Any other food or kind of beef is more than we can name.
      if (!NAMED(p) && !(!joint && over.some(is("brand", "cab")))) general = true;
      bare = joint === "," && over.some(THING) ? over.length : -1;
      over.push(p);
    }
    joint = "";
  }
  return { over, lost: general && !clear };
}
/** Which pieces name something they've ruled out, and the words that said so. `lost` when a "no" covers more than we can name. */
function ruledOut(list: Piece[], passed: { out: Set<Piece>; by: Set<Piece> }): { out: Set<Piece>; by: Set<Piece>; lost: boolean } {
  const out = new Set(passed.out);
  const by = new Set(passed.by);
  let lost = false;
  const said = list.map((p) => (/^[&+/]$/.test(p.text) ? (p.text === "/" ? "or" : "and") : p.words.join(" ")));
  list.filter(is("spec")).forEach((p) => by.add(p));
  list.forEach((piece, i) => {
    if (passed.by.has(piece)) return;
    const word = said[i] as string;
    const pair = /^(?:other than|aside from|apart from|away from|leave out|leaving out|keep out|take out|cut out|hold the|(?:dont|not) (?:include|add|send|bring)|pass on)$/.test(`${word} ${said[i + 1]}`);
    // "Keep the Tyson out", "leave Tyson off"
    if (/^(?:keep|leave|take)$/.test(word)) {
      const end = said.findIndex((w, j) => j > i && /^(?:out|off|away)$/.test(w));
      if (end > i + 1 && list.slice(i + 1, end).every((p, j) => NAMED(p) || /^(?:the|an?|any|and|or)$/.test(said[i + 1 + j] ?? ""))) list.slice(i, end + 1).forEach((p) => out.add(p));
    }
    // These say what kind they want and rule nothing out: "nothing but Tyson", "not frozen", "no bone", "bone out", "without shells"
    const kind = [/^nothing but$|^bones? (?:out|off)$/, /^(?:not|no|non|without) (?:frozen|bones?|shells?|trimmed|sliced|ground|fat)$/].some((k) => k.test(`${word} ${said[i + 1]}`));
    if (kind) by.add(list[i] as Piece).add(list[i + 1] as Piece);
    if (kind && word === "nothing") return;
    // "Tyson-free"
    if (word === "free" && list[i - 1] && NAMED(list[i - 1] as Piece)) out.add(list[i - 1] as Piece).add(list[i] as Piece);
    const but = word === "but" && said.slice(0, i).some((w) => /\b(?:any|anything|every|everything|all|brands?|cuts?|steaks?)$/.test(w));
    // "Tyson chicken alternative", "substitute for Tyson"
    if (/^(?:alternatives?|substitutes?|replacements?|equivalent)$/.test(word)) {
      let start = i;
      while (list[start - 1] && (NAMED(list[start - 1] as Piece) || GENERAL(list[start - 1] as Piece) || /^(?:or|and)$/.test(said[start - 1] ?? ""))) start -= 1;
      if (list.slice(start, i).some(NAMED)) list.slice(start, i).forEach((p) => out.add(p));
      // "Fries alternatives"
      else if (start < i) lost = true;
      by.add(list[i] as Piece);
      if (/^(?:to|for|of)$/.test(said[i + 1] ?? "")) by.add(list[i + 1] as Piece);
      else return;
    }
    // "Don't bother with the patties"
    const long = [6, 5, 4, 3, 2].find((n) => i + n < list.length && OUT_PHRASE.test(said.slice(i, i + n).join(" "))) ?? 0;
    // "Swap the tenderloin line for tomahawk": out with the first, in with the second.
    if (/^(?:swap|switch|trade|change|replace)$/.test(word)) {
      const to = said.findIndex((w, j) => j > i && /^(?:for|to|with)$/.test(w) && list.slice(j + 1).find((p) => !is("filler", "plain", "number", "unit")(p)) !== undefined && THING(list.slice(j + 1).find((p) => !is("filler", "plain", "number", "unit")(p)) as Piece));
      const first = to > 0 ? list.slice(i + 1, to) : [];
      if (first.some(NAMED) && first.every((p) => !is("comma")(p))) {
        first.filter(THING).forEach((p) => (is("unknown")(p) ? by : out).add(p));
        [list[i] as Piece, list[to] as Piece, ...first.filter((p) => !THING(p))].forEach((p) => by.add(p));
      }
      return;
    }
    // "I already have brisket, need short rib"
    const have = word === "already" && /^(?:have|got)$/.test(said[i + 1] ?? "");
    const swap = /^(?:alternatives?|substitutes?|replacements?|equivalent)$/.test(word);
    // "Cheese that isn't Kraft", but not "isn't Kraft on your list?"
    const isnt = i > 0 && /^(?:isnt|arent)$/.test(word);
    if (!OUT.test(word) && !pair && !but && !isnt && !swap && !have && !long) return;
    // "No more than 3 cases"
    if (said[i + 1] === "more" && /^(?:than|then)$/.test(said[i + 2] ?? "")) return;
    let at = long ? i + long : pair || swap || have ? i + 2 : i + 1;
    while (BETWEEN.test(said[at] ?? "")) at += 1;
    if (!list[at] || !(NAMED(list[at] as Piece) || GENERAL(list[at] as Piece))) return;
    list.slice(i, at).forEach((p) => by.add(p));
    // "Chicken no beef, bacon no beef": the comma starts another line like the first.
    const asked = list[i - 1] !== undefined && THING(list[i - 1] as Piece);
    // "Instead of ribeye, strip loin": what comes after the comma is what they want.
    const swapped = /^(?:instead|rather|in place of|in lieu of)$/.test(word);
    const line = swapped ? said.findIndex((_, j) => j > at && is("comma")(list[j] as Piece)) : asked ? said.findIndex((_, j) => j > at && is("comma")(list[j - 1] as Piece) && THING(list[j] as Piece) && OUT.test(said[j + 1] ?? "")) : -1;
    const scope = line > 0 ? reach(list.slice(0, line), said, at) : reach(list, said, at);
    if (have && !list.slice(at).some((p) => is("cut", "dish", "brand", "kind")(p) && !scope.over.includes(p))) return;
    scope.over.forEach((p) => (is("comma")(p) || THING(p) ? out : by).add(p));
    // "Ribeye, no roast" and "chicken, no beef": beef in general is something we can leave out, once they've said what they do want.
    const wanted = list.slice(0, i).some((p) => is("cut", "dish", "brand", "kind")(p) && !out.has(p));
    if (!(wanted && scope.over.filter(THING).every(is("beef", "meat", "steak", "roast")))) lost ||= scope.lost;
  });
  // "No brisket, ribeye instead"
  list.forEach((p, i) => said[i] === "instead" && out.size > 0 && list[i - 1] && THING(list[i - 1] as Piece) && !out.has(list[i - 1] as Piece) && by.add(p));
  return { out, by, lost };
}
const ids = (list: Piece[]) => [...new Set(list.flatMap((p) => ("ids" in p.is && p.is.ids) || []))];
const EVERY_CUT = CUTS.map((c) => c.id);
const STEAKS = ["ribeye", "strip", "t-bone", "tomahawk", "tenderloin"];
const BONE_IN = ["t-bone", "tomahawk"];
const ROASTS = ["rib-roast", "tenderloin", "brisket"];

/** Every name printed on the page, so none of them is ever cut in two or read as a food to leave out. */
const NAMES = ITEMS.flatMap((i) => [i.name, ...(i.kind === "cut" ? i.dishes.map((d) => d.name) : [])]);

/** The kinds of food these words name, when every one of them belongs: "chicken wings", not "chicken broth". */
function kindsIn(list: Piece[]): { full: string[]; partly: string[] } {
  const heads = [...new Set(list.flatMap((p) => (p.is.is === "kind" ? [p.is.kind] : [])))];
  const rest = list.filter((p) => !is("spec", "claim", "plain", "number", "unit", "date", "part")(p));
  const fits = (kind: number) => rest.every((p) => (p.is.is === "kind" && p.is.kind === kind) || p.words.every((w) => KINDS[kind]?.with.has(single(w))));
  const brands = (kinds: number[]) => [...new Set(kinds.flatMap((k) => KINDS[k]?.brands ?? []))];
  return { full: brands(heads.filter(fits)), partly: brands(heads) };
}

/** A word that isn't a food, and that the kit knows from everyday orders: "help picking a steak". */
const everyday = (p: Piece) => is("unknown")(p) && p.words.every((w) => !FOODS.has(w) && !isFood(w) && unsureWords(`item ${w}`, (word) => word === "item").length === 0);

function look(said: Piece[]): Omit<Rows, "said"> {
  const what = said.filter((p) => !everyday(p));
  const brands = what.flatMap((p) => (p.is.is === "brand" ? [p.is.id] : []));
  const rest = what.filter((p) => p.is.is !== "brand");
  const kinds = kindsIn(rest);
  const changed = what.some(is("other", "animal", "rival"));
  const cab = what.some(is("cab")) ? ["cab"] : [];
  const rows = (named: string[], closest: string[] = []): Omit<Rows, "said"> => {
    const all = [...new Set([...brands, ...named])];
    return { named: all, closest: [...new Set(closest)].filter((id) => !all.includes(id)) };
  };
  if (kinds.full.length > 0) return rows(cab, kinds.full);

  const cuts = what.filter(is("cut"));
  const dishes = what.filter(is("dish"));
  if (cuts.length > 0 || dishes.length > 0) {
    // "Strip loin kalbi" is about strip loin. "Kalbi" alone could be either cut that's been cooked that way.
    const wanted = ids(cuts.length > 0 ? cuts : dishes);
    const near = (cuts.length > 0 ? cuts : dishes).flatMap((p) => ("near" in p.is && p.is.near) || []);
    const bone = what.some((p) => p.is.is === "spec" && /bone(?!less)/.test(p.words.join("")));
    const first = bone && wanted.includes("ribeye") && wanted.includes("rib-roast") ? [...wanted.filter((id) => id !== "rib-roast"), "tomahawk", "rib-roast"] : wanted;
    // Turkey brisket isn't near brisket, but wagyu ribeye is near ribeye.
    if (what.some((p) => p.is.is === "animal" && !p.is.breed)) return rows([]);
    if (changed || kinds.partly.length > 0) return rows([], cuts.length > 0 ? first.slice(0, 1) : []);
    return rows([...first, ...cab], near);
  }

  // "All brands", "groceries". Beside anything else it says nothing more.
  if (what.some(is("brands")) && what.filter(THING).every(is("brands", "meat"))) return rows([], [...(what.some(is("meat")) ? EVERY_CUT : []), ...BRANDS.map((b) => b.id)]);

  const parts = what.flatMap((p) => (p.is.is === "part" ? p.is.senses : []));
  if (parts.length > 0) {
    const starts = new Set(parts.flatMap((s) => (s.is === "cut" || s.is === "dish" ? s.ids.slice(0, s.is === "cut" ? 1 : 2) : s.is === "brand" ? [s.id] : s.is === "cab" ? ["cab"] : [])));
    const foods = parts.flatMap((s) => (s.is === "kind" ? (KINDS[s.kind]?.brands ?? []) : []));
    return rows(changed ? [] : [...CUTS, ...BRANDS].map((i) => i.id).filter((id) => starts.has(id)), foods);
  }

  const others = what.flatMap((p) => (p.is.is === "other" && p.is.close) || []);
  const uses = what.filter(is("use"));
  if (uses.length > 0) return rows([], [...ids(uses), ...(changed ? [] : kinds.partly)]);
  // Another maker's fries: the nearest thing here is the maker this page does name.
  if (changed || what.some(is("unknown"))) return rows([], [...others, ...(what.some(is("other", "animal", "beef")) ? [] : kinds.partly)]);
  if (cab.length > 0) return rows([...cab, ...EVERY_CUT]);
  if (brands.length > 0) return rows([]);
  if (what.some(is("steak"))) return rows([], STEAKS);
  if (what.some(is("roast"))) return rows([], ROASTS);
  if (what.some(is("beef"))) return rows([...EVERY_CUT, "cab"]);
  if (what.some(is("meat"))) return rows([], [...EVERY_CUT, "cab"]);
  return rows([], others);
}

/**
 * What they asked for that's a food or a thing, in their spelling, for "Also in your question". A word we don't know only counts
 * with an amount: "2 cases xyzzy" is an item, and "Maria" or "hold" isn't.
 */
function unlisted(head: Piece[], text: string): string {
  const amount = head.findIndex(is("unit")) >= 0 && head.findIndex(is("unit")) < head.findIndex(is("unknown"));
  const only = head.filter(THING).length > 0 && head.every((p) => THING(p) || is("number", "unit", "spec")(p));
  const foods = head.filter((p) => is("other", "animal", "rival", "kind", "cut", "dish", "brand", "cab", "beef", "meat", "steak", "roast")(p) || (p.is.is === "use" && !p.is.meal)).filter((p) => p.is.is !== "other" || !p.is.goods || only);
  const [first, last] = foods.length > 0 ? [foods[0], foods.at(-1)] : amount && only ? [head.find(is("unknown")), head.filter(is("unknown")).at(-1)] : [];
  return first && last ? text.slice(first.at, last.at + last.text.length) : "";
}

/** "Brisket for tacos": what comes after "for" or "with" is what they'll do with it. */
function want(list: Piece[], text: string): Rows {
  const side = list.findIndex((p, i) => is("for", "with")(p) && list.slice(0, i).some((q) => THING(q) && !is("unknown")(q)));
  const says = (part: Piece[]) => part.filter((p) => !is("filler", "for", "with", "comma", "and", "service", "island")(p));
  const head = says(side < 0 ? list : list.slice(0, side));
  const aside = side < 0 ? [] : says(list.slice(side));
  // "Beef for loco moco" is asking about loco moco.
  const asked = aside.some(is("cut", "dish")) && head.filter(THING).every(is("beef", "meat", "steak", "roast")) ? aside : head;
  const rows = look(asked);
  // "Eggs Benedict with tenderloin" and "fries with brisket" name the cut after the "with".
  const beside = asked === head && list[side] && is("with")(list[side] as Piece) ? aside.filter(is("cut", "brand", "cab")) : [];
  if (beside.length > 0) {
    const more = look(beside);
    rows.named = [...new Set([...rows.named, ...more.named])];
    rows.closest = [...new Set([...rows.closest, ...more.closest])].filter((id) => !rows.named.includes(id));
  }
  return { ...rows, said: unlisted(head, text) };
}

/** Every word is a name here, how many, by when, for which island, or a small word like "please". */
function understood(group: Piece[]): boolean {
  const joins = (p: Piece) => is("for")(p) || /^(?:by|before|until|on|next|this|in|to)$/.test(p.words.join(" "));
  const date = (p?: Piece) => p !== undefined && is("date")(p);
  const fine = group.every((p, i) => {
    // A "1/3 lb" patty is a size.
    if (/^\d\/\d$/.test(p.text) && /^(?:lb|pound)/.test(group[i + 1]?.words.join() ?? "")) return false;
    if (is("cut", "dish", "brand", "cab", "beef", "meat", "filler", "comma", "and", "island", "number", "unit", "date")(p)) return !("loose" in p.is);
    const next = group.slice(i + 1).find((q) => !joins(q) && q.words.join() !== "the");
    // "For 40" is how many people, not how many cases.
    const people = next !== undefined && is("for")(p) && is("number")(next) && !is("unit", "date")(group[group.indexOf(next) + 1] ?? p);
    return joins(p) && next !== undefined && is("date", "island", "number", "unit")(next) && !people;
  });
  // "3 cases of 5 lb brisket" is a pack size as well as an amount, so that one only comes close.
  const amounts = group.filter((p, i) => is("unit")(p) || (is("number")(p) && !date(group[i + 1]) && !date(group[i - 1]) && !(group[i + 1] && is("unit", "number")(group[i + 1] as Piece)) && !/^(?:a )?(?:couple|few|half)/.test(p.words.join(" "))));
  return fine && amounts.length <= 1;
}

/** A few ways to say it that the kit's check doesn't know. */
const MORE_NO = /\bhold (?:the|on|off)\b|\b(?:done|enough|finished|fed up|through) with\b|\bswitch\w* (?:away )?from\b|\boff (?:the|my|our) (?:menu|list|order)\b|\b(?:nobody|nada|void|lose|quit|stopped|hard pass|(?:did|was|were)(?:n.?t| not)|strike|deduct|negative|is a problem|out of (?:our|my|the) (?:budget|price range)|over (?:our |my )?budget|out of the question|behind|dropped|complain\w*|can stay (?:in|with|at|on|there|home|put))\b|\bin hot water\b|\b(?:was|were) (?:\w+ )?(?:great|good|fine|perfect|ok|okay|nice|better) (?:until|till|til|before)\b|(?<!(?:don.?t|never|not) )\bforget\b|\w bar the (?!code)/i;

/** "Brisket なし", "🙅 brisket". 骨なし is boneless. */
const SIGNS_NO = /(?<!骨)(?:なし|ナシ|無し|抜き|ぬき|ヌキ)|[🙅🤢🤮⛔🛑❎]/u;

/** What people call a cut, a trim or a pack of the things listed here. Whole phrases, where one word of it could mean something else. */
const CUT_WORDS = /\b(?:flanken|center[ -]cut|point end|point cut|point|lip[ -]on|tips|tails?|bones?|andouille|gems|cordon bleu|muscle|footlongs?|lite|silog)\b/gi;
/** Everyday phrases the kit doesn't know yet. Each is safe whole, though a word in it isn't. */
const EVERYDAY = new RegExp(
  [
    "too(?=,? (?:please|pls|thanks?|thank you|thx)\\b)",
    "goes through (?:a (?:lot|ton)|about)",
    "ready to go",
    "(?:last (?:time|week|month|order) )?(?:was|were) (?:so |really |very )?(?:perfect|great|awesome|excellent|delicious|amazing)(?! (?:but|until|till|before|once|except))",
    "came in (?:yet|today|already)",
    "(?:any|get a|got a) chance",
    "big (?:\\w+ )?fan",
    "update on (?:my|our|the)",
    "in charge of",
    "best way to",
    "running (?:a|some) (?:promo|special|sale)s?",
    "interested in carrying",
    "do you have enough",
    "fire (?:station|department|dept|house)",
    "(?:call|text|email) (?:me|us) back",
    "(?:find|finding|figure|figuring) out",
    "let (?:me|us) know",
    "put(?:ting)? together",
    "we (?:sell|serve)(?= otheritem)",
    "swears? by",
    "(?:normally|usually) (?:get|buy|order|take|use)",
    "(?:but )?(?:this|next) (?:week|month|time)(?: around)? (?:we )?(?:make it|need|want)",
    "competitors? prices?",
    "(?:if|whether) (?:you|u|yall)(?: guys)? still (?:have|got|carry|sell|stock)",
    "can the public",
    "can the ouritem make it",
    "surprise (?:my|our|his|her|the) \\w+ with",
    "save (?:me|us) (?:a|an|some|one|two|three|\\d+)",
    "hold (?:a|an|some|one|two|three|\\d+)(?=.{1,30} for (?:me|us)\\b)",
    "gonna (?:need|want|grill|smoke|cook|make|serve|order|try|get|ouritem|otheritem)",
  ]
    .map((said) => `\\b${said}\\b`)
    .join("|"),
  "gi",
);
const MORE_WORDS = ["moist", "juicy", "yo", "til", "tv", "spot", "doing", "job", "feature", "craving", "competition", "vacation", "obsessed", "dis", "dat", "thickened", "current", "strictly", "solely", "exclusively", "niyo", "nyo", "ninyo"];
/** Japanese for ordering and asking a price. */
const ORDER_JA = /ください|下さい|ありますか|お願いします|お願い|欲しい|ほしい|注文|いくら|値段|価格|ですか|です|グアム|サイパン|ケース|箱|個|枚|本|[をはがのでもとに、。ー]/gu;
/** "Still water", "hot dog" and "shelf stable" are fine as products. "Still have brisket", "the dog can eat it" and "stale" aren't. */
const TURNS = /^(?:still|dog|stable|non|low|slow|bit|road)$/;
const MADE_WITH = new Set(KINDS.flatMap((k) => [...k.with]).filter((word) => !TURNS.test(word)));
/** Stand-ins for something this page lists and for any other food or place we know, so the kit reads only the words around them. */
const [LISTED, OTHER] = ["ouritem", "otheritem"];
/** The words that aren't part of a plain search or order: "the brisket has to go". What we've already read as a "no" is left out. */
function strangeWords(text: string, all: Piece[], read: Set<Piece>, from = 0, to = text.length): string[] {
  let left = calm(text).slice(from, to);
  for (const [i, p] of [...all.entries()].reverse()) {
    if (p.at < from || p.at >= to) continue;
    const listed = is("cut", "dish", "brand", "cab", "beef", "meat", "steak", "roast", "kind", "part")(p) || (is("use", "other")(p) && ids([p]).length > 0);
    const other = is("use", "other", "animal", "rival", "spec", "claim", "island")(p);
    // "Chicken but not Tyson", "beef that isn't ribeye"
    const lead = /^(?:but|that|and)$/.test(p.words.join(" ")) && read.has(all[i + 1] as Piece);
    const said = read.has(p) || lead ? "," : listed ? LISTED : other ? OTHER : null;
    if (said) left = `${left.slice(0, p.at - from)} ${said} ${left.slice(p.at - from + p.text.length)}`;
  }
  // No word is this long, and spelling it out letter by letter would take seconds.
  left = left.replace(CUT_WORDS, " ").replace(/ +/g, " ").replace(EVERYDAY, " ").replace(/\p{L}{25,}/gu, "qzxwv").replace(/ +/g, " ");
  const names = [LISTED, OTHER];
  // "Jalapeño" and "kåtne" are ordinary words with their marks on.
  left = left.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
  // The kit reads our letters only. "Brisket 빼고" could say anything, so beside a cut it asks too.
  const foreign = left.normalize("NFKC").replace(ORDER_JA, " ").match(/(?!\p{Script=Latin})\p{L}+/gu) ?? [];
  if (foreign.length) return foreign;
  return unsureWords(left, (word) => names.includes(word) || MORE_WORDS.includes(word) || MADE_WITH.has(single(word)), splitOrder(left, { names }), (part) => part.includes(LISTED));
}

/** Brands whose foods can have the refused one in them. */
const MAY_HOLD: [RegExp, string[]][] = [
  [/\b(?:pork|pig|babuy|babui)\b/, ["hormel", "saags", "nathans", "pampangas"]],
  [/\b(?:chicken|poultry|manok|mannok)\b/, ["saags", "nathans", "pampangas"]],
  [/\b(?:milk|dairy|cream)\b/, ["dreyers", "kraft"]],
  [/\bbeef\b/, ["nathans"]],
];
/** "Strip loin 0 x 1", how much tail or fat is left on. */
const TRIM_SIZE = /\b\d(?:\/\d)? ?[x×] ?\d(?:\/\d)?\b(?! ?(?:lbs?|pounds?|oz|kg|#))/i;
/** The dishes on the page that a ruled out name takes with it. When none of them is called that, all the cut's dishes go. */
function dishesCalled(p: Piece, of: string[]): string[] {
  const cuts = CUTS.filter((c) => of.includes(c.id) && p.is.is === "dish" && p.is.ids.includes(c.id));
  const own = new Set([...cuts.flatMap((c) => fold(c.name).split(" ")), "beef", "steak", "roast", "style", "on", "over", "and", "the", "bone", "holiday"].map(single));
  const words = p.words.flatMap((w) => fold(w).split(" ")).map(single).filter((w) => !own.has(w));
  const names = cuts.flatMap((c) => c.dishes.map((d) => d.name));
  const hit = names.filter((name) => fold(name).split(" ").map(single).some((w) => words.includes(w)));
  return hit.length > 0 ? hit : names;
}
/** What a piece would put on the page. */
const leads = (p: Piece): string[] =>
  p.is.is === "brand" ? [p.is.id] : p.is.is === "cab" ? ["cab"] : p.is.is === "cut" || p.is.is === "dish" ? [...p.is.ids, ...(p.is.near ?? [])] : p.is.is === "kind" ? (KINDS[p.is.kind]?.brands ?? []) : p.is.is === "other" ? (p.is.close ?? []) : p.is.is === "steak" ? STEAKS : p.is.is === "roast" ? ROASTS : p.is.is === "beef" || p.is.is === "meat" ? [...EVERY_CUT, "cab"] : ids([p]);

/** "Only ribeye", "just 2 cases of ribeye", "ribeye only". Not "just need ribeye", which only means they need it. */
const ONLY_NEXT = /\b(?:nothing but|only|just|strictly|solely|exclusively)[\s\d:]*(?:(?:the|a|an|of|x|cases?|cs|boxe?s?|bags?|packs?|pcs?|pieces?|lbs?|pounds?)\b[\s\d]*)*$/i;
const ONLY_AFTER = /^\s*(?:(?:steaks?|cuts?|please|pls)\s+)?(?:only|strictly|solely|exclusively|alone)\b(?! if\b)|^\s*,\s*only\s*[.!]?\s*$/i;

/** A sentence, or the part of one that starts over: "changed my mind about Tyson, | just Kraft please". */
const CLAUSE = /[.;!?\n]+|,(?!\d)|(?<=\S\s+)\b(?=(?:but|so|just|only|instead)\b)/gi;
function clauses(text: string): { from: number; to: number }[] {
  const ends = [...text.matchAll(CLAUSE)].map((m) => [m.index, m.index + m[0].length] as const);
  return [...ends, [text.length, text.length] as const].map(([to], i) => ({ from: i > 0 ? (ends[i - 1]?.[1] ?? 0) : 0, to })).filter(({ from, to }) => /[\p{L}\d]/u.test(text.slice(from, to)));
}
/** "If there's no nuts in it, brisket is ok" asks what's in it, and nothing here says. */
const IN_IT = /\bno (?!bones?\b)[\w ]{2,24} in (?:it|them|that|those)\b/i;
const refuses = (said: string) => {
  const left = said.replace(EVERYDAY, " ");
  return saysNo(left, NAMES) || MORE_NO.test(left) || SIGNS_NO.test(left.normalize("NFKC"));
};

export function read(text: string): Typed {
  // "Kalbi plates" are a dish, not something to eat it off.
  const typed = pieces(text).map((p, i, list): Piece => (/^plates?$/.test(p.words.join()) && list[i - 1] && is("dish", "use", "kind", "cut")(list[i - 1] as Piece) ? { ...p, is: { is: "plain" } } : p));
  const second = secondChoice(typed);
  const all = second.list;
  const passed = passedOn(all, text);
  const turned = ruledOut(all, passed);
  const { out: ruled, by } = turned;
  const lost = turned.lost || passed.lost;
  second.read.forEach((p) => by.add(p));
  // "Strip loin, not kalbi" is about the dish. They still want the cut.
  const undish = new Set<string>();
  const dishOnly = new Set<Piece>();
  for (const p of ruled) {
    if (p.is.is !== "dish") continue;
    const cuts = all.filter((q) => q.is.is === "cut" && !ruled.has(q) && p.is.is === "dish" && q.is.ids.some((id) => p.is.is === "dish" && p.is.ids.includes(id)));
    if (cuts.length === 0) continue;
    dishOnly.add(p);
    dishesCalled(p, cuts.flatMap((q) => ("ids" in q.is && q.is.ids) || [])).forEach((name) => undish.add(name));
  }
  const out = new Set([...ruled].filter((p) => !dishOnly.has(p)).flatMap(leads));
  const told = new Set([...ruled].filter((p) => !dishOnly.has(p)).flatMap((p) => (p.is.is === "brand" ? [p.is.id] : p.is.is === "cab" ? ["cab"] : p.is.is === "cut" || p.is.is === "dish" ? p.is.ids.slice(0, 1) : [])));
  // "Chicken wings, any brand" is about the wings, and so is "any brand except Tyson".
  const plainer = all.some((p) => THING(p) && !ruled.has(p) && !by.has(p) && !is("brands", "meat", "unknown")(p));
  const wanted = all.filter((p, i) => !ruled.has(p) && !(plainer && is("brands")(p)) && !(by.has(p) && is("unknown")(p)) && !(p.is.is === "unknown" && i > 0 && LIMIT.test(`${all[i - 1]?.words.join(" ")} ${p.words.join(" ")}`)));
  // "Milk, only Pauls" is Pauls, and "beef, ribeye only" is ribeye. The "only" reaches back over the comma, so the wider word asks for nothing more.
  const sole = wanted.filter((p) => ONLY_NEXT.test(calm(text).slice(0, p.at)) || ONLY_AFTER.test(calm(text).slice(p.at + p.text.length)));
  // "Pauls milk only"
  sole.filter(is("kind", "beef", "meat", "steak", "roast")).forEach((p) => {
    const maker = wanted[wanted.indexOf(p) - 1];
    if (maker && is("brand", "cab")(maker)) sole.push(maker);
  });
  const makers = sole.flatMap((p) => (p.is.is === "brand" ? [p.is.id] : []));
  const narrow = makers.length > 0 ? (p: Piece) => (p.is.is === "kind" && leads(p).some((id) => makers.includes(id))) || (makers.includes("hereford") && is("beef", "meat", "steak", "roast")(p)) : sole.some(is("cut", "dish")) ? is("beef", "meat", "cab", "steak", "roast") : sole.some(is("steak", "roast")) ? is("beef", "meat", "cab") : sole.some(is("cab")) && wanted.some(is("cut", "dish", "steak", "roast")) ? is("cab") : () => false;
  const list = wanted.filter((p) => !narrow(p));
  // "Ribeye roast, no ribeye" still wants the roast.
  const first = (p: Piece) => (p.is.is === "cut" || p.is.is === "dish" ? p.is.ids?.[0] : undefined);
  const unwanted = new Set([...ruled].map(first));
  for (const id of list.map(first)) if (id && !unwanted.has(id)) out.delete(id);
  // "Beef, not ground"
  const whole = NOT_GROUND.test(plain(text)) && list.some(is("beef", "meat")) && !list.some(is("cut", "dish"));
  if (whole) out.add("patties");
  // Every cut here is Certified Angus Beef.
  if (out.has("cab")) EVERY_CUT.forEach((id) => out.add(id));
  // "Beef, no fat" asks for beef. The fat isn't one more thing they want.
  const limits = all.filter((p, i) => i > 0 && !(whole && p.words.join() === "ground") && LIMIT.test(`${all[i - 1]?.words.join(" ")} ${p.words.join(" ")}`));
  // "No. 5126" is a number, not a "no".
  const saidNo = all.some((p, i) => SAYS_NO.test(p.words.join(" ")) && !is("number")(all[i + 1] ?? p));
  const only = (saidNo || NO_SWAPS.test(text)) && !list.some((p, i) => THING(p) && !limits.includes(p) && !SAYS_NO.test(list[i - 1]?.words.join(" ") ?? ""));
  const boneless = /\b(?:deboned|bone ?less|(?:no|without|minus|w\/o) (?:the )?bones?|(?<!\bt )bones? (?:out|off))\b/i.test(plain(text).replace(/-/g, " ")) && !/\bnot (?:bone ?less|deboned)\b/i.test(text);
  if (boneless) BONE_IN.forEach((id) => out.add(id));
  /** A cut left out beside one they do want: "ribeye, no roast please". They know what they're after, so nothing close is added. */
  const exact = NO_SWAPS.test(text) || sole.some(is("cut", "brand")) || (list.some(is("cut")) && [...ruled].some(is("cut", "steak", "roast")));
  /** Something an episode may cook with. "No Tyson chicken" is about a brand. */
  const cooking = [...ruled].some(is("kind", "other", "animal", "use")) && ![...ruled].some(is("brand"));
  // "No pork, just sausage": nothing here says what a sausage is made of, so that one is a question for sales.
  for (const p of ruled) if (!is("brand", "cab", "cut", "dish")(p)) for (const [food, brands] of MAY_HOLD) if (food.test(p.words.join(" "))) brands.forEach((id) => out.add(id));
  // "Any steak besides ribeye" and "Tyson? Pass." are choices. Once they're read, the words that made them say nothing about a diet.
  const chosen = ruled.size > 0 && [...ruled].every((p) => !THING(p) || NAMED(p));
  const rest = [...ruled, ...all.filter((p) => is("spec")(p) || second.read.has(p) || (chosen && by.has(p)))].sort((a, b) => b.at - a.at).reduce((left, p) => `${left.slice(0, p.at)}${ruled.has(p) || is("spec")(p) ? "it" : " "}${left.slice(p.at + p.text.length)}`, calm(text));
  const unread = all.reduce((left, p) => (ruled.has(p) || by.has(p) ? left.slice(0, p.at) + "|".repeat(p.text.length) + left.slice(p.at + p.text.length) : left), calm(text));
  let no = lost || refuses(unread) || IN_IT.test(text);
  const refused = ruled.size + out.size > 0;
  const answered = new Set([...ruled, ...by, ...limits, ...all.filter((_, i) => limits.includes(all[i + 1] as Piece))]);
  let strange = strangeWords(text, all, answered);
  // A part of the sentence that says something we can't read keeps what it names off the page, whatever the rest asks for.
  const doubt = new Set<string>();
  let kept: Piece[] = list;
  if (strange.length > 0 || (no && !lost)) {
    const parts = clauses(calm(text)).map(({ from, to }) => {
      const named = list.filter((p) => p.at >= from && p.at < to && leads(p).length > 0);
      return { from, to, named, dirty: refuses(unread.slice(from, to)) || strangeWords(text, all, answered, from, to).length > 0, again: /^\s*(?:just|only|instead)\b/i.test(text.slice(from, to)) };
    });
    const dirty = parts.filter((c) => c.dirty);
    dirty.forEach((c) => c.named.flatMap(leads).forEach((id) => doubt.add(id)));
    // "Tyson was awful" and "we got Tyson. It was awful" are both about Tyson.
    if (dirty.length === 0 || dirty.some((c) => c.named.length === 0 && /\b(?:it|its|that|thats|this|them|they|those|these|one|ones)\b/i.test(text.slice(c.from, c.to)))) list.flatMap(leads).forEach((id) => doubt.add(id));
    // "Changed my mind about Tyson, just Kraft please" asks for Kraft, and that part is plain.
    if (dirty.length > 0 && dirty.every((c) => c.named.length > 0) && parts.some((c) => c.again && !c.dirty && c.named.length > 0)) {
      no = false;
      strange = [];
      kept = list.filter((p) => !dirty.some((c) => p.at >= c.from && p.at < c.to));
      // "Changed my mind about ribeye, just tomahawk": near as they are, tomahawk is the one they asked for.
      kept.map(first).forEach((id) => id && !dirty.some((c) => c.named.some((p) => first(p) === id)) && doubt.delete(id));
    }
  }
  // "5 cases brisket 2 cases ribeye" has nothing between the two but an amount. The kit knows where to cut.
  const cuts: number[] = [];
  let seen = 0;
  for (const part of splitOrder(text, { names: NAMES })) {
    const start = text.indexOf(part.split(", ")[0] as string, seen);
    if (start > 0) cuts.push(start);
    seen = Math.max(seen, start);
  }
  // A comma or an "and" starts another thing only when there's one on both sides of it. ", for tacos" belongs to the one before.
  const groups: Piece[][] = [[]];
  // "Cookies and cream ice cream" is one thing.
  const one = kept.map((p): Piece => (is("and")(p) ? { ...p, is: { is: "unknown" } } : p)).filter((p) => !is("filler", "service", "island", "comma")(p));
  if (kindsIn(one).full.length > 0) groups[0] = kept;
  else
    kept.forEach((p, i) => {
      // "Hot dogs ice cream" and "brisket fries" are two things. "Chicken nuggets" is one.
      const before = groups.at(-1)?.filter(is("kind", "cut", "dish")) ?? [];
      const apart = is("kind")(p) && before.length > 0 && kindsIn([...before, p]).full.length === 0;
      const amount = !JOINS(p) && i > 0 && cuts.some((at) => at > (kept[i - 1] as Piece).at && at <= p.at);
      const next = kept.slice(amount || apart ? i : i + 1, kept.findIndex((q, j) => j > i && JOINS(q)) + 1 || undefined);
      if ((JOINS(p) || amount || apart) && groups.at(-1)?.some(THING) && next.some(THING) && next[0]?.is.is !== "for" && !(groups.at(-1)?.some(is("for")) && next.filter(THING).every(is("use")))) groups.push(amount || apart ? [p] : []);
      else if (!is("comma")(p)) groups.at(-1)?.push(p);
    });
  const islands = [...new Set(list.flatMap((p) => (p.is.is === "island" ? [p.is.island] : [])))];
  // "Not to Saipan" names an island they don't want, so any "no" leaves the choice to them.
  return { raw: text.trim(), rest, chosen, boneless, refused, food: kept.some(is("other", "use", "animal", "rival", "kind")), no, strange, doubt, only, limit: limits.length > 0, fresh: NOT_FROZEN.test(text), exact, cooking, noCab: [...ruled].some(is("cab")), uncooked: uncooked(text), undish, trim: all.some((p) => p.is.is === "spec" && p.is.trim) || limits.some((p) => !/^(?:frozen|shells?)$/.test(p.words.join())) || TRIM_SIZE.test(text), pieces: all, wants: groups.map((g) => want(g, text)), clear: groups.every(understood), out, told, island: islands.length === 1 && !refused && !no && !saidNo && strange.length === 0 && !saysNo(calm(text).replace(EVERYDAY, " "), NAMES) && !/\b(?:but|except|besides|outside)\b/i.test(text) ? (islands[0] ?? null) : null };
}

/** Whether a question can be about this cut: it names the cut, or it names nothing yet, as in "2 cases for Friday". */
export function suits(text: string, id: string): boolean {
  const { pieces: all, out, doubt } = read(text);
  if (out.has(id) || doubt.has(id)) return false;
  const things = all.filter((p) => THING(p) && !is("unknown")(p) && !(is("use")(p) && ids([p]).length === 0));
  return things.length === 0 || things.some((p) => (is("cut", "dish")(p) ? ids([p]) : p.is.is === "part" ? p.is.senses.flatMap((s) => ("ids" in s && s.ids) || []) : leads(p)).includes(id));
}

export interface Found {
  typed: Typed;
  /** Things this page names that they asked for. */
  named: Item[];
  closest: Item[];
  /** Every word was understood, so these are the things they asked for and not only close to them. */
  whole: boolean;
  /** They named more than one thing. */
  order: boolean;
  /** What they said to leave out and would have had a row, when there's something else to show. */
  left: Item[];
  /** The parts of an order that nothing here answers, in their words. */
  also: string[];
  /** Something they can't eat, or a claim nothing here prints, such as "organic". The page says it can't tell. */
  unsure: boolean;
  /** Why nothing here can answer: something they can't eat or a claim, a "no" we can't place, or a trim. Anything else is just a question for sales. */
  why?: "diet" | "no";
  /** The cuts come without their dishes and pictures. */
  bare: boolean;
  /** They asked to see what there is, and this line says what that is. */
  browse?: string;
  /** They asked how to buy and named nothing. */
  helps?: boolean;
  /** How they want it trimmed, with a cut to show. */
  trim?: boolean;
  /** An order with a "no" somewhere that we can't place, so it goes to sales the way they wrote it. */
  asWritten: boolean;
  /** They want it off the bone, and there's a cut to show. */
  boneless: boolean;
  /** They want it fresh, and there's something to show. */
  fresh: boolean;
  /** They ruled out a food an episode may cook with, so the cuts are listed without their episodes. */
  cooking: boolean;
  /** "No beef": the brands named for something else. */
  noBeef: boolean;
  /** They ruled out Certified Angus Beef, and every cut here is that. */
  allCab: boolean;
  /** There's a match, but the sentence has words we don't know. Nothing is listed until they ask to see it, and then only what those words weren't about. */
  asksFirst: boolean;
  /** Nothing to show, and it's a food or a thing we know, so the page says it has no row for it. */
  missing: boolean;
  /** Nothing to show, and it's beef or it could be, so the ten cuts are a fair place to start. */
  start: boolean;
  /** A question for the office, and the page that says something about it. */
  see?: "office" | "supply";
}

/** "Ribeye, no substitutions" */
const NO_SWAPS = /\b(?:no|without) (?:substitut\w*|subs?|swaps?|swapping|replacements?)\b|\b(?:do ?n[’'‘`´]?t|do not|never) (?:sub|substitute|swap)\b|\bexact(?:ly)? (?:that |this |the |same )?(?:brands?|match|items?|one)\b|\b(?:that|this|same) brand only\b/i;
/** The kit takes "no sugar" as a food to leave out, and these say the same. */
const NO_SUGAR = /\b(?:sugar[ -]?(?:free|less)|unsweetened|(?:no|without|zero|w\/o)(?: added)? sugar)\b/i;
const NOT_GROUND = /\b(?:no|not|non|without|w\/o|w\/out|minus|except|skip)(?: the| any)?[ -]ground\b(?! (?:beef|meat|chuck|sirloin|pork|turkey|chicken))/i;
const NOT_FROZEN = /\b(?:non|not|never|no)[ -]?frozen\b/i;
/** "No beef" and nothing else. */
const NO_BEEF = /^(?:no|non|not|without|anything but|everything but|dont want|we dont want|i dont want)(?: any)? beef$/;
/** The brands named for something other than beef. */
const NOT_BEEF = BRANDS.filter((b) => !["cab", "hereford", "nathans"].includes(b.id));
/** Something said about how it comes, that nothing here can answer. */
const LIMIT = /^(?:no|not|without|less|non) (?:fat|fatty|frozen|shells?|trimmed|sliced|ground)$/;
const SAYS_NO = /^(?:no|not|non|none|without|minus|less|never|nothing|dont|dnt|avoid|avoiding|skip|omit|exclude|excluding|except)$/;
const rowsFor = ({ wants, exact, pieces: all, out }: Typed) => {
  // "Pauls milk, no substitutions" is Pauls alone. "Milk, no substitutions" names no brand, so both are what they asked for.
  const gather = (key: "named" | "closest") => [...new Set(wants.flatMap((w) => (exact && key === "closest" && w.named.some((id) => !out.has(id)) ? [] : w[key])))].filter((id) => !out.has(id));
  // "Ribeye, no substitutions" is ribeye alone, though "ribeye" can mean the roast too.
  const itself = (id: string) => !EVERY_CUT.includes(id) || all.some((p) => (p.is.is === "cut" && p.is.ids[0] === id) || (p.is.is === "dish" && p.is.ids.includes(id)));
  return { named: gather("named").filter((id) => !exact || itself(id)), closest: gather("closest") };
};
/**
 * What "Show what we matched" may list: only what the parts of the order that read plainly on their own ask for,
 * and never anything another part names. "Ribeye only, brisket can wait" gives ribeye.
 */
function plainly(text: string): (id: string) => boolean {
  const parts = splitOrder(text, { names: NAMES }).map((part) => {
    const typed = read(part);
    return { part, typed, ids: new Set([...typed.pieces.flatMap(leads), ...typed.out]) };
  });
  const clear = new Set(partsToShow(parts.map(({ part }) => part), (part) => parts.some((p) => p.part === part && p.ids.size > 0), plainWord));
  // "Tyson and Kraft, we didn't like those": it could be about any of them.
  if (parts.some(({ part }) => !clear.has(part) && /\b(?:it|that|those|them|they|these|this|ones?)\b/i.test(part))) return () => false;
  const shown = new Set<string>();
  for (const { part, typed } of parts) if (clear.has(part) && !typed.no && typed.strange.length === 0) Object.values(rowsFor(typed)).flat().forEach((id) => shown.add(id));
  for (const { part, typed, ids } of parts) if (!clear.has(part) || typed.no || typed.strange.length > 0) ids.forEach((id) => shown.delete(id));
  return (id) => shown.has(id);
}

const bald = (query: string) =>
  fold(query)
    .replace(/^(?:(?:hi|hello|hey|hafa adai|buenas|good (?:morning|afternoon|evening))\b ?(?:there\b ?)?)+/, "")
    .replace(/(?: ?\b(?:please|pls|thanks?|thank you|thx))+$/, "");
/** What they typed, without the small talk around it. */
const core = (query: string) =>
  bald(query)
    .replace(/^(?:(?:can|could|may) (?:i|we) (?:see|get|have) |show me |list |see |view |browse |give me |do you have |what(?:s| is| are)? |which |we need |i need |need |looking for )/, "")
    .replace(/^(?:all |every |of |on |in |the |your |our |a |an |any |full |whole |complete |entire )+/, "")
    .trim();
/** The words on our own menu and headlines, and the ways people ask to see everything. */
const BROWSE: [RegExp, () => Item[], string][] = [
  [/^(?:menu|catalog(?:ue)?|everything|anything|anything else|list|full list|items?|item list|products?|product list|inventory|stock|stock list|foods?|wholesale|wholesale foods?|meats? and groceries|groceries and meats?|(?:beef )?cuts and brands|brands and cuts|(?:do |can )?(?:you|u|yall|you guys)(?: guys)? (?:do )?(?:have|sell|carry|stock|supply|offer|got)|have|got|for sale)$/, () => [...CUTS, ...BRANDS], "Ten beef items and thirteen brands."],
  [/^(?:cuts?|beef cuts?|beef items?|cuts? of (?:beef|meat)|meat cuts?|dish|dishes|episodes?|videos?|video series|series|meat minutes|chefs?|guam chefs|recipes?)$/, () => CUTS, "Ten beef items from Meat Minutes."],
  [/^(?:brands?|food brands?|brand list|list of brands|portfolio|names|groceries|grocery|grocery items?|grocery brands?|(?:what |which )?brands? (?:do|can) (?:you|u|yall) (?:have|carry|sell|stock|get|offer)|brands? (?:are|is) there)$/, () => BRANDS, "Thirteen brands from our portfolio."],
];
/** Who buys from them is a page of its own. */
const BUYERS = /^(?:(?:which |what |who are )?(?:your |the )?(?:(?:hotels?|restaurants?|stores?|grocery stores?|customers?|clients?)(?: (?:and|or) )?)+(?: (?:do |can )?(?:you|u) (?:supply|sell to|serve|have))?|(?:do |can |does )?(?:you|u|triple j|five star|triple j five star) (?:supply|sell to|serve|sell) (?:(?:to )?(?:hotels?|restaurants?|stores?|grocery stores?|retail(?:ers)?|the military|military|bases?)(?: (?:and|or) )?)+|who (?:buys|orders) from (?:you|u)|hotels?|restaurants?|(?:retail )?(?:grocery )?stores?|retail|supermarkets?|customers?|(?:who )?(?:do )?(?:you|u) (?:supply|sell to|serve)|who (?:do )?(?:you|u) (?:supply|sell to|serve)|who we supply|supply|supplier)$/;
const HERE = / (?:(?:on|in|to|for|around|across) (?:the )?)?(?:guam(?: (?:and|or) saipan)?|saipan|islands?|here|tumon|cnmi)$/;
/** "Any cut besides brisket", "brands apart from Hormel": the front half is a way to see everything, and the rest is what to leave out. */
const EXCEPT = /^(.+?) (?:but(?: not| no)?|except(?: for)?|besides|other than|apart from|aside from|minus|without|not|no|excluding|bar)\b/;
/** Asking about price, or how it's packed, and naming nothing. */
const ABOUT_ORDERS = /^(?:how much|prices?|pricing|price list|costs?|rates?|quotes?|pack sizes?|sizes?|case sizes?|availability|order|ordering|how (?:do|can) (?:i|we) (?:order|buy)|ask|ask sales|sales|help)$/;

/** The last look before anything is drawn: nothing of what they ruled out, whatever put it there. */
const allowed = (typed: Typed) => (item: Item) => !typed.out.has(item.id) && !typed.doubt.has(item.id);

export function find(query: string): Found {
  const typed = read(query);
  const bare = typed.uncooked;
  const nothing = { named: [], closest: [], whole: false, order: false, left: [], also: [], unsure: false, asWritten: false, boneless: false, fresh: false, cooking: false, bare, allCab: false, noBeef: false, asksFirst: false, missing: false, start: false };
  const asked = core(query);
  const browse = BROWSE.find(([said]) => said.test(asked));
  if (browse) return { ...nothing, typed, closest: browse[1](), browse: browse[2] };
  if (BUYERS.test(asked) || BUYERS.test(asked.replace(HERE, ""))) return { ...nothing, typed, see: "supply", helps: true };
  if (ABOUT_ORDERS.test(asked)) return { ...nothing, typed, helps: true, start: true };
  if (NO_BEEF.test(bald(query))) return { ...nothing, typed, closest: NOT_BEEF, noBeef: true };
  // Nothing here is printed as safe or allowed for anyone, so a food to leave out never gets a list. Neither does a "no" we can't read.
  const diet = NO_SUGAR.test(query) || dietRequest(typed.rest, { names: NAMES, isFood }) !== null;
  const amounts = typed.pieces.some(is("unit")) || typed.wants.filter((w) => w.said || w.named.length > 0).length > 1;
  if (diet) return { ...nothing, typed, unsure: true, why: "diet", allCab: typed.noCab };
  const see = typed.pieces.flatMap((p) => (p.is.is === "service" && p.is.see) || [])[0];
  // "No dairy" and "no pork" are about what someone eats. "No Tyson" isn't.
  const eats = !typed.chosen && dietRequest(query, { names: NAMES, isFood }) !== null;
  if (typed.no) return { ...nothing, typed, see, helps: see !== undefined && !typed.pieces.some(NAMED), unsure: true, why: eats ? "diet" : "no", asWritten: !typed.refused && amounts, allCab: typed.noCab };
  const all = rowsFor(typed);
  const front = typed.chosen && typed.strange.length === 0 ? EXCEPT.exec(asked)?.[1] : undefined;
  const every = front && BROWSE.find(([said]) => said.test(core(front)));
  if (every && all.named.length + all.closest.length === 0) all.closest = every[1]().map((i) => i.id);
  const matched = all.named.length + all.closest.length > 0;
  const asksFirst = matched && typed.strange.length > 0;
  const plain = asksFirst ? plainly(typed.raw) : () => true;
  const may = allowed(typed);
  const named = all.named.filter(plain).map(itemById).filter(may);
  const closest = all.closest.filter((id) => plain(id) && !named.some((i) => i.id === id)).map(itemById).filter(may);
  const rows = [...named, ...closest];
  const none = rows.length === 0;
  const { food } = typed;
  const others = front && !none && named.length === 0 && (every || /^steaks?$/.test(core(front)));
  const claim = typed.pieces.some(is("claim"));
  // They only said what they don't want, so there's nothing left to list.
  const unsure = claim || (none && !asksFirst && (typed.refused || typed.only || typed.limit || typed.doubt.size > 0));
  const cuts = rows.some((i) => i.kind === "cut");
  return {
    typed,
    named,
    closest,
    whole: named.length > 0 && typed.clear,
    browse: others ? (rows.every((i) => i.kind === "brand") ? "The other brands in our portfolio." : rows.every((i) => i.kind === "cut") ? (every ? "The other cuts." : "The other steaks.") : "Everything else we list.") : undefined,
    order: typed.wants.filter((w) => w.said || w.named.length + w.closest.length > 0).length > 1,
    // Said only of what they named, and only when none of it is on the page.
    left: none ? [] : [...typed.told].filter((id) => typed.out.has(id) && !rows.some((i) => i.id === id)).map(itemById),
    also: none || asksFirst ? [] : typed.wants.filter((w) => w.said && ![...w.named, ...w.closest].some((id) => !typed.out.has(id))).map((w) => w.said).filter((said, i, list) => list.findIndex((s) => fold(s) === fold(said)) === i),
    unsure,
    why: claim || (unsure && eats) ? "diet" : undefined,
    asWritten: false,
    boneless: typed.boneless && cuts,
    fresh: typed.fresh && !none,
    trim: typed.trim && cuts,
    cooking: typed.cooking && cuts,
    bare,
    helps: none && !unsure && see !== undefined,
    allCab: none && typed.noCab,
    noBeef: false,
    asksFirst,
    missing: none && !unsure && !asksFirst && food,
    // "We're dropping Certified Angus Beef" would get ten cuts of it.
    start: none && !unsure && !asksFirst && !see && !(typed.strange.length > 0 && typed.pieces.some(is("cab"))) && !typed.refused && (typed.pieces.some((p) => "beef" in p.is && p.is.beef) || (typed.pieces.some(is("beef")) && typed.pieces.some(is("use"))) || !food),
    see,
  };
}
