import { dietRequest, FOODS, putOff, saysNo } from "../../kit/diet";
import { ruledOut as refusedIn, turnsAway } from "../../kit/guard";
import { splitOrder } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { fold } from "../../kit/search";
import { BRANDS, CUTS, EPISODES, itemById, ITEMS, type Item } from "./data";
import { EPISODE_FACTS } from "./episodes";
import type { Island } from "./island";
import site from "./site.json";
import { COMMON, HARSH, sour } from "./sour";
import { begins, guess, inFull, isFood, KINDS, keyOf, KNOWN, LONGEST, plainWord, senseOf, single, slips, sound, type Sense } from "./words";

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
  /** That food is one people can't have, or they ask about something else without ordering it, so it may be about what's in it. */
  inside: boolean;
  /** They turned down ribeye and asked for this, which is one: a tomahawk is a ribeye with its bone. */
  clash?: "tomahawk" | "rib-roast";
  /** They ruled out Certified Angus Beef by name. */
  noCab: boolean;
  /** "Brisket, not smoked": the cut alone, with none of its dishes or pictures. */
  uncooked: boolean;
  /** All they ruled out is a brand or a cut, so it's a choice and not a diet. */
  chosen: boolean;
  /** Dishes they ruled out by name while still asking for the cut: "strip loin, not kalbi". */
  undish: Set<string>;
  /** Those dishes as they called them. */
  turned: string[];
  /** "Anything but Spam": the foods left out of everything. */
  but: string[];
  /** One of these brands, with a product of theirs this page doesn't know. */
  product: boolean;
  /** They said how it should be trimmed, and nothing here says how anything is. */
  trim: boolean;
  island: Island | null;
}

/** Bone-in, bone in, bones, on or off the bone and boneless are one question, and it has two answers. */
const NOTHING_AFTER = "(?=\\s*(?:[^\\p{L}\\p{N}\\s]|$|(?:please|pls|plz|thanks?|thank|thx|tnx|ty|for|by|on|to|in|at|and|or|but|if|so|need|we|i|only|either|deliver\\w*|\\d+)(?![\\p{L}])))";
const NOT_ON = "(?<![\\p{L}-])(?:(?:no|not|non|without|minus|w\\/o|w\\/out|never|nothing|none|avoid|skip|hold|except|(?:do ?n’?t|do not|cannot|can ?not|can’?t) (?:want|need|like|use|take|send|do|have|sell|bring|give (?:me|us))|rather not have)(?: (?:the|a|an|any|anything|it|them|with|that|is|are|that’?s|on|on the))*[ -])";
const SOUP = "(?! ?(?:broth|marrow|meal|soup|stock|for (?:soup|broth|stock|the dog|my dog)))";
const GENERIC = "(?: (?:cuts?|steaks?|meats?|beef|ones?|stuff|items?|pieces?))?";
const BONES: [RegExp, "bnls" | "bnin"][] = [
  [new RegExp(`${NOT_ON}(?:bone ?-?less|de-?boned|off (?:of )?the bones?)${GENERIC}${NOTHING_AFTER}`, "giu"), "bnin"],
  [new RegExp(`${NOT_ON}bones?(?:[ -]?in|[ -]on)${GENERIC}${NOTHING_AFTER}`, "giu"), "bnls"],
  [new RegExp(`${NOT_ON}bones?${SOUP}(?![\\p{L}-]| (?:out|off|in)\\b)`, "giu"), "bnls"],
  [/(?<![\p{L}-]|\bt )(?:off (?:of )?the bones?|de-?bone(?:d| it| them)?|bone[ -]?less|bones?[ -](?:out|off|removed|taken out|free))(?!\p{L})/giu, "bnls"],
  [new RegExp(`(?<![\\p{L}-]|\\bt )(?:bones?[ -]in|on the bones?|with (?:the |a )?bones?${SOUP}(?: in| on)?)(?!\\p{L})`, "giu"), "bnin"],
  [/^\s*bones?\s*[?.!]*\s*$/iu, "bnin"],
];
const oneBone = (said: string) => BONES.reduce((left, [way, means]) => left.replace(way, (all) => means.padEnd(all.length)), said);

/** For matching only, every kind of apostrophe is one and every kind of dash is one. Nothing changes length. */
const plain = (text: string) => text.replace(/['’‘`´]/g, "’").replace(/[‐‑‒–—―−﹣－]/g, "-");

/** Words that sound like a "no" and aren't, blanked so nothing changes place: "never ordered Hereford before", "nothing fancy", "not just ribeye", "no subs". */
const HARMLESS = /\b(?:have |had )?never (?=(?:ordered|tried|bought|made|cooked|used|had|done|grilled|smoked|eaten)\b[^,.;!?\n]{1,40}\b(?:before|yet)\b)|\bnothing (?:too )?(?:fancy|crazy|special|major|big|huge)\b|\b(?:no|without) (?:substitut\w*|subs?|swaps?|swapping|replacements?|alternat(?:iv)?es?)\b(?! (?:for|to|of|such as|like|as|with|from|by)\b)|\b(?:do ?n’?t|do not|never) (?:sub|substitute|swap)\b(?: (?:it|them|anything|brands?))?(?=\s*(?:[.,;:!?\n]|$|please|pls|thank|thx))|\bnot (?:just|only)\b(?= )|\bfor (?:a|the|our|my) grill[ -]?outs?\b|\b(?:the )?exact(?:ly)? (?:that |this |the |same )?(?:brands?|match|items?|one)\b|\bor (?:nah|nope|no|not)(?=\s*[?.!]*\s*$)|\bstill(?= (?:(?:and|or|&) sparkling )?(?:mineral |spring |bottled |drinking )?water\b)|\bno need to (?:individually|separately) (?:wrap|bag|pack|package|box|seal|slice|cut|label)\b/gi;
/** "Brisket, not smoked, raw" is the cut itself. Bacon that isn't smoked is another matter. */
const COOKED = "(?:cooked|smoked|grilled|roasted|seasoned|marinated|prepared|braised|seared|charred|fried|barbecued|barbequed|bbq(?:’?d)?|sauced|baked|broiled|stewed|blackened|toasted|spiced|torched)";
const WANTS = "(?:do ?n’?t|do not|did ?n’?t|did not) (?:want|need|like|send|bring|give (?:me|us))|(?:would |’d )?rather not(?: have)?|(?:do ?n’?t|do not) have to be";
const RAW = new RegExp(`\\b(?:but |and )?(no|without|w/o|skip|hold|avoid|nothing|none|not|isn’?t|never|non|${WANTS})(?: (?:the|a|an|any|it|them|that|those|to be|be|been|being|already|of|too|all|more))*[ -](?:pre[ -]?)?${COOKED}(?:(?:,? (?:or|and|nor) |, ?|/)(?:not |no |pre[ -]?)?${COOKED})*\\b(?: (?:one|ones|kind|version|style|type|stuff)\\b)?(?! (?:with|in|by|on|at|near|sauce|rub|chips?|plates?|menu|onions?|rice)\\b)|\\bun(?:cooked|smoked|seasoned|marinated|grilled|roasted)\\b`, "gi");
/** They say how they do want it. */
const AS_RAW = /\b(?:raw|un(?:cooked|smoked|seasoned|marinated))\b/i;
const CURED = /\b(?:bacon|ham|spam|sausages?|hot ?dogs?|links?|tocino|longganisa|chicken|wings?|nuggets?|turkey|pork)\b/i;
/** Who it's for or who it's from, which is never what they're ordering: "attn Maria", "c/o Joe". */
const PERSON = /\b(?:attn|attention|c\/o|care of)\b[:.]? *(?:(?:mr|mrs|ms|chef)\b\.? *)?(\p{L}[\p{L}’-]*)/giu;
/** "Contact Jun at Proa", "call before delivery - ask for Joe": who to talk to, on the end of an order. */
const NOTE = /(?<=^|[.,;!?\n]\s*|\s[-–—]\s*)(?:(?:[Pp]lease|[Pp]ls|[Pp]lz|and|or|just) )*(?:(?:[Cc]all|[Tt]e?xt|[Mm]essage|[Mm]sg|[Ee]mail|[Cc]ontact|[Ww]hatsapp|[Rr]ing) (?:(?:me|us|my \p{L}+|the \p{L}+|\p{Lu}[\p{L}’]+)(?: (?:at|from|in|with|on|when|before|for|if) [^.,;!?\n]*)?|(?:before|when|on|upon|for) [^.,;!?\n]*)|[Aa]sk for \p{L}+(?: (?:at|in|from) [^.,;!?\n]*)?)(?=\s*(?:[.,;!?\n]|$))/gu;
/** "We have no brisket left in the freezer, send 3 cases", "no more brisket on the shelf, need 2 cs": they've run out, and it's what they want. */
const RUN_OUT = /\b(?:(?:we|i)(?:’ve)? (?:have |got |have got |currently have )?|there(?:’s| is) )?(?:zero|no)( more)? ([\p{L}’®-]+(?: [\p{L}’®-]+){0,3}?)(?: (?:left|remaining)(?: (?:in|on|at) (?:my|our|the) [\p{L}-]+)?| (?:in|on|at) (?:my|our|the) (?:freezer|shel(?:f|ves)|walk[ -]?in|store|shop|restaurant|kitchen|cooler|chiller|stockroom))?(?=[\s,;.!-]+(?:(?:so|and|we|i|please|pls|can|could|you|u|to|’ll|will) )*(?:need|send|get|order|bring|want|restock|reorder|deliver)\b(.*))/giu;
/** "We usually get ribeye from the other place but they're out": somebody else has none, so they're asking here. */
const THEY_RAN_OUT = /(?<=\b(?:get|got|buy|bought|order|ordered) [^.;!?\n]{2,40} from [^.;!?\n]{2,30}[, ]+)(?:but |and |cause |because |since )?they(?:’re|re| are| were) (?:all |always |sold |currently |totally )?out(?: of (?:it|them|that|those|stock))?\b/gi;
/** "It's Joe from the food truck", "this is Ana with Island Catering". */
const CALLER = /(?<=^|[,.;!?\n]\s*|\b(?:hi|hey|hello|yo|adai|morning|afternoon|evening) )(?:it’?s|this is|i’?m) (?!not |no |out |done |over )\p{L}+ (?:from|with|at|over at) (?:the |our |my )?[^,.;!?\n]{2,30}?(?=\s*(?:[,.;!?\n]|\b(?:need|needs|can|could|we|i|looking|do|want|wondering|checking)\b))/giu;
/** "It's garbage at the end" and "it's cheaper at the other place" have the same shape, and nobody's name in them. */
const NOT_A_NAME = /^\S+ (?:is )?\p{L}*(?:ed|ing|ly|able|ible|ful|less|ive|ous)\b|\b(?:better|cheaper|fresher|bigger|smaller|nicer|faster|easier|quicker|lower|higher|closer|tougher|harder|leaner|drier|dryer|fatter|older|tastier|weird|odd|wrong|off|rough|tough|dry|hard|old|low|short|light|warm|hot|cold|wet|raw|full|empty|open|the|a|an|all|just|so|too|very|more|most|different|same|available|great|good|fine|ok|okay|nice|cheap|free|up|down|in|here|there|only|always|usually|what|how|why|that|about)\b/iu;
/** "Walter" is a slip away from "water", so only the place they're from is checked for near spellings. */
const isCaller = (said: string) => {
  const [who = "", place = ""] = said.split(/ (?:from|with|at|over at) (.*)/s);
  const sense = senseOf(keyOf([fold(who.split(" ").at(-1) as string)]));
  return !NOT_A_NAME.test(who) && !said.split(" ").some(sour) && !names(place) && !sense;
};
/** "Tumon Bay Mall - 12 Tyson, 6 Kraft": who's asking, before the first amount. */
const WHO = /^\s*(?:[Oo]rder (?:from|for) )?\p{Lu}[\p{L}’'&.]*(?: [\p{L}’'&.]+){0,5}(?=(?:\s+[-–—]\s+|\s*:\s+)(?:\d|(?:(?:we|i|please|pls) )?(?:need|want|order|send)\b))/iu;
/** "Unwanted: 2 cs Kraft", "Too much - 2 cs Kraft": a heading over what they don't want, not who's asking. */
const HEADING = /^\s*(?:(?:the|my|our|still|way|all) )?(?:received|delivered|arrived|returned|too (?:much|many)|(?:more than )?enough|last time|sen[dt](?:ing)? back|tak(?:e|ing) (?:out|off)|leav(?:e|ing) (?:out|off)|hold(?:ing)? off|over it|problems?|issues?|short(?:s|ages?|[ -]dated)?|wast(?:e|ed|age)|unwanted|un(?:used|sold|needed)|over ?stock(?:ed)?|left ?overs?|pull(?:ed|s)?|reject\w*|mistakes?|surplus|excess|extras?|(?:dead|old) stock|slow (?:movers?|sellers?)|returns?|damag\w*|expired|bad|wrong|duplicates?)\s*(?::|[-–—](?=\s))/i;
/** Read many times over for one search, so the last answer is kept. */
let calmed = { text: "", said: "" };
const calm = (text: string) => {
  if (calmed.text !== text) calmed = { text, said: calmDown(text) };
  return calmed.said;
};
const calmDown = (text: string) => {
  const blank = (said: string) => " ".repeat(said.length);
  let said = oneBone(plain(text))
    .replace(HARMLESS, blank)
    .replace(THEY_RAN_OUT, blank)
    .replace(WHO, (said) => (/^\s*(?:order (?:from|for) )?\p{Lu}/u.test(said) && !names(said) && !saysNo(said, NAMES) && !HEADING.test(`${said}:`) && !/\b(?:too|much|many|enough|it|this|that|off|over|done|gone|out|last|back)\b/i.test(said) && isCaller(said.trim().replace(/^order (?:from|for) /i, "")) ? said.replace(/\S+/g, (word) => (senseOf(keyOf([fold(word)]))?.is === "island" ? word : blank(word))) : said))
    .replace(CALLER, (said) => (isCaller(said) ? blank(said) : said))
    .replace(PERSON, (said: string, name: string) => (names(name) ? blank(said.slice(0, -name.length)) + name : blank(said)))
    // Kitchens say "86 the brisket" for "take it off".
    .replace(/\b(?:get(?:ting)?|got) rid of\b/gi, (m) => "no".padEnd(m.length))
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
  return CURED.test(said) ? said : asRaw(said);
};
/** Takes out "not smoked", which is how they want it and not a "no" to the cut. */
function asRaw(said: string): string {
  const spans = [...said.matchAll(RAW)].flatMap((m): [number, number][] => {
    const [all, lead] = m;
    const end = m.index + all.length;
    if (!lead || /^(?:not|isn|never|non$)/i.test(lead)) return [[m.index, end]];
    const next = pieces(said.slice(end))[0];
    if (!next || !THING(next) || !/^[\s-]*$/.test(said.slice(end, end + next.at))) return [[m.index, end]];
    // "No smoked brisket" turns down the brisket too, unless they ask for it another way: "no smoked brisket, just raw brisket".
    if (!NAMED(next)) return [];
    const named = end + next.at + next.text.length;
    const [first] = leads(next);
    if (pieces(said.slice(named)).concat(pieces(said.slice(0, m.index))).some((p) => leads(p).includes(first as string))) return [[m.index, named]];
    return AS_RAW.test(said.slice(named)) ? [[m.index, end]] : [];
  });
  return spans.reduce((left, [from, to]) => `${left.slice(0, from)}${" ".repeat(to - from)}${left.slice(to)}`, said);
}

/** Whether these words name a cut, a brand or a food. */
const names = (words: string) => pieces(words).some((p) => /^(?:cut|dish|brand|cab|beef|steak|roast|kind|other|animal)$/.test(p.is.is));

/** "Raw brisket only" is the cut itself. "Raw shrimp" and "raw sugar" are something else. */
const RAW_CUT = /(?<!\b(?:no|not|non|never|without|isn’?t|than|vs) )(?<!\p{L})raw(?! (?:bar|deal|material|sugar|honey|milk|juice|onions?|garlic|vegetables?|veggies|fish|tuna|salmon|shrimps?|oysters?|nuts?|almonds?|eggs?)\b)(?!\p{L})/iu;
const uncooked = (text: string) => !CURED.test(text) && (plain(text).search(RAW) >= 0 || RAW_CUT.test(plain(text)));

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
  const text = calm(typed)
    .replace(/\bw\/o\b/gi, "non")
    .replace(/\bw\/out\b/gi, "minus")
    .replace(/\bt\/(?=loins?\b)/gi, "t-")
    // "Cookies & cream" is one flavor.
    .replace(/(\p{L}+) [&+] (?=(\p{L}+(?: \p{L}+)?))/gu, (all: string, a: string, b: string) => ([b, b.split(" ")[0] as string].some((c) => senseOf(keyOf(fold(`${a} n ${c}`).split(" ")), 3)) ? `${a} n ` : all));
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
      const word = inFull(fold(hit).replace(/ /g, ""));
      const number = /\d/.test(hit) && !senseOf(keyOf([word]));
      tokens.push({ word, start: at, end: at + hit.length, ...(number && { piece: { is: figure(hit), words: [fold(hit)], text: hit, at } }) });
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
    // A name doesn't run on into the next sentence: "no tomahawk. ribeye please".
    const ends = (n: number) => /^[.!?]+\s/.test(text.slice(tokens[n]?.end, tokens[n + 1]?.start)) && !/^(?:st|dr|mr|mrs|no)$/.test(tokens[n]?.word ?? "");
    while (room < LONGEST && tokens[i + room] && !tokens[i + room]?.piece && !ends(i + room - 1)) room += 1;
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
const OUT_PHRASE = /^(?:(?:dont|not|no need to) bother(?: with)?|never again(?: with)?|no (?:thank you|thanks|thank) (?:on|to|for)|no to|(?:(?:we ?re|were|im|i am|we are)(?: all)?|all) (?:set|good|covered) (?:on|for|with)|no need for|not (?:interested in|feeling|into)|not (?:a |a big |a huge |much of a |big )?fans? of)$/;
/** "No thanks on brisket, tri-tip please": after one of these a comma starts what they do want, unless the names are joined by "or" or "and". */
const POLITE = /^(?:no (?:thank you|thanks|thank) (?:on|to|for)|not .*fans? of)$/;
const BETWEEN = /^(?:is|are|the|an?|any|more|some|want|need|like|use|eat|of|than|from|by|with|on|(?:im |i am |we are |were )?looking for|interested in)$/;
const JOINS = (p: Piece) => is("comma", "and")(p) || p.words.join(" ") === "or";
const NAMED = is("cut", "brand", "cab", "dish");
/** "Just ribeye", "only Kraft", "need tri-tip": after a "no", they've started asking again. */
const AGAIN = /^(?:so|how much(?: is| are| for)?|how many|price|prices|pricing|quote|bump|add|double|increase|up|yes on|yes to|go|do|use|try|lets do|lets go|put|swap in|still|just|only|but|instead|rather|yes|yeah|ok|okay|then|keep|give|send|show|make|ill take|well take|go with|how about|what about|(?:.* )?(?:get|got|need|want|have|order|buy|carry|sell|stock|looking for|like))$/;
/** Beef in general, or a food these brands make. */
const GENERAL = is("beef", "meat", "steak", "roast", "kind", "other");
/** "Tyson? Pass.", "Tyson, no thanks.", "Tyson, skip it": a "no" to what was just named. */
const PASSED = /(?<=^|[\s,;:.?!-]|\p{L}(?=’s))(?:(?:(?:i|we)(?:’?ll| will)? |gonna |hard )?pass(?: on (?:that|it|them)(?: one)?)?|nah+|nope|naw|no,? ?(?:thanks?(?: you)?|thx|ty)|not (?:that|this) (?:one|brand)|skip (?:it|that|them)(?: one)?|not interested|(?<=\?\s*)not (?:today|tonight|now|this (?:time|week|month))|(?<=\p{L} )not this (?:time|week|month|year|round)|(?:(?:it |that )?(?:’s|is|are|’re) )?(?:a |an )?(?:hard |big |absolute |total )?(?:no[ -]go|(?<=(?:hard|big|absolute|total) )no|nono|no[ -]no)|(?:’s| is| are|’re) (?:not|never) (?:for|working for) (?:us|me)|(?:can |should |gets to )?sit(?:s|ting)?(?: (?:this|that) (?:one|week|time))? out|(?:’s| is| are|’re) (?:vetoed|covered|off (?:the|our|my) (?:list|menu|table))|(?<=\?\s*)no|(?<=\p{L}[ ,]+)no(?=(?: (?:please|pls|thanks?|thank you|thx))?\s*(?:[.,;!\n](?!\s*\d)|$)))(?=\s*(?:[.,;:!?\n-]|$|(?:instead|just|only|how about|what about|please|pls)\b))/giu;
const WONT = "(?:(?:really|just|definitely|actually|def) )?(?:do ?n’?t|do not|did ?n’?t|did not|wo ?n’?t|will not|ca ?n’?t|can ?not|would ?n’?t|would not|no longer|never)(?: (?:really|ever|even|actually))?";
const TAKE = "(?:want(?:ed)?|need(?:ed)?|like|use|take|order(?:ed)?|buy|eat|serve|sell|carry|care for|ask(?:ed)? for|have room for|get|go for)";
const BE = "(?:is|are|was|were|’s|’re|ain’?t|(?<=s) r)";
const TAIL = "(?: (?:at all|any ?more|any longer|right now|now|today|this (?:time|week|month|year|round)|at the moment|for now|here|there|anyways?|last (?:time|week|month|year)|so well|too well|very well|well|much|again|either|thanks?|tho|though|sorry|lately|for (?:us|me)))*";
const THEN = "(?=\\s*(?:[.,;:!?\\n-]|$|(?:instead|just|only|how about|what about|please|pls|so|but|send|need|want|give|get|can|could|we need|i need|we want|i want|do you|what else)\\b))";
/** "Brisket: cancel. Tri-tip: 2 cs", "brisket skip, tri-tip 2 cs": one word after the name, and then a stop. */
const LINE_NO = "[:–—-] ?(?:cancel(?:led|ed)?|skip|no|none|nope|zero|0|drop|remove|scratch|delete|omit|nix|pass|out|x)(?=\\s*(?:[.,;!\\n](?!\\d)|$))|(?<=[\\p{L}\\p{N}] )(?:cancel|skip|drop|remove|scratch|delete|omit|nix)(?=\\s*(?:[.,;!\\n]|$))|(?<=[,.] ?)(?:cancel|skip|drop|remove|scratch|delete|omit)(?=\\s*(?:[.;!\\n]|$))";
/** The no comes after the name and says it in a whole sentence: "brisket is the one I don't want", "brisket and ribeye didn't sell". */
const AFTER = new RegExp(
  `(?<=^|[\\s,&+/]|\\p{L}(?=[’:]))(?:${LINE_NO}|(?:both |all |all of them )?(?:${[
    `${BE} (?:both |all )?(?:the |a |an )?(?:only |last |first |other )?(?:one|ones|thing|things|brand|brands|cut|cuts|item|items|two|three|stuff|what|something)(?: thing| things)?(?: (?:that|which))? (?:i|we|they) ${WONT} ${TAKE}`,
    `${BE}(?: ?n’?t| not)(?: (?:quite|really|exactly))? (?:(?:what|(?:the|a) (?:one|ones|brand|cut|item|thing|kind)(?: that| which)?) (?:i|we)(?:’m|’re|’d|’ve| am| are| would| have)? (?:want(?:ed)?|need(?:ed)?|like|order(?:ed)?|ask(?:ed)? for|looking for|after|prefer|use|get)|the ones?|wanted|needed|required|necessary)`,
    `(?:did|does|do|is|are|was|were|has|have|wo|ca)(?: ?n’?t| not) (?:been |really |even |ever )*(?:sell(?:ing)?|sold|mov(?:e|ing|ed)|work(?:ing|ed)?(?: out)?|go(?:ing)? over well|do(?:ing)?(?: so| very| too)? well)`,
    "never (?:sells?|sold|moves?|moved)",
    `${BE} (?:both |all )?(?:off|not on) (?:the|our|my) (?:list|menu|table|order|truck)`,
    `${BE} (?:both |all )?(?:a |an )?(?:hard |big |absolute |total )?no[ -]?go(?:e?s)?`,
    `${BE} (?:both |all )?(?:out (?:for|with) (?:us|me)|out of (?:the|this|our|my) (?:order|menu|rotation)|cancell?ed|no longer (?:needed|wanted))(?! of)`,
    "(?:(?:wo|is|are|ai)(?: ?n’?t| not)|will not)(?: be)? (?:needed|wanted|necessary|required|happening)",
    `(?:can|could|should|must|gotta|has to|have to|needs? to|gets? to)(?: just| both| all)? (?:(?:stay|come|sit|be left|be taken|be kept)(?: right)? (?:off|out)(?: of)?(?: (?:the|this|our|my|that)(?: next)? (?:order|one|list|menu|truck|load|delivery))?|(?:go|be) (?:off|out of) (?:the|this|our|my) (?:order|list|menu))`,
    "(?:do|does)(?: ?n’?t| not) (?:need|have) to (?:come|ship|go|be (?:on|in|there|here|included|sent|added))",
    "(?:got|had|gets?|has|have) (?:no|zero) (?:takers|buyers|love|demand)",
    "(?:flopped|tanked|bombed)",
  ].join("|")})|(?:that )?(?:(?:i|we) ${WONT} ${TAKE}|(?:i|we|you) can (?:skip|do without|live without|leave out|leave off|drop|pass on))|(?:i|we) ${WONT} ${TAKE} (?:it|that|that one|them|those|these|either)|\\((?:skip|no|none|cancel|out|no need|0|(?:do ?n’?t|do not) (?:send|need|want|ship|add|include)|not (?:needed|now|today|this time))(?: (?:it|this|that|one|this one|that one|both|all|these|those|them)(?: \\w+)?)?\\))${TAIL}${THEN}`,
  "giu",
);
/** "And", "&" and "plus" tie two names together. A comma alone may start a new line. */
const TIES = (p: Piece) => (is("comma")(p) ? /^[&+/]$/.test(p.text) : JOINS(p) || /^(?:nor|plus|n)$/.test(p.words.join(" ")));
/** The one before each of those, and the words that said so. `lost` when it could be about more than one. */
function passedOn(list: Piece[], text: string): { out: Set<Piece>; by: Set<Piece>; lost: boolean } {
  const out = new Set<Piece>();
  const by = new Set<Piece>();
  let lost = false;
  const said = calm(text);
  const stops = [...said.matchAll(STOP)].map((m) => m.index);
  const thing = (p: Piece) => NAMED(p) || GENERAL(p);
  const small = (p: Piece) => is("filler")(p) || /^(?:our|my|your|this|that|these|those|all|both|sorry)$/.test(p.words.join(" "));
  const ways = [...[...said.matchAll(AFTER)].map((m) => ({ m, whole: true })), ...[...said.matchAll(PASSED)].map((m) => ({ m, whole: false }))];
  for (const { m, whole } of ways) {
    const from = m.index;
    const before = list.filter((p) => p.at < from);
    if (list.some((p) => by.has(p) && p.at >= from && p.at < from + m[0].length)) continue;
    let i = before.length - 1;
    while (i >= 0 && (is("comma", "filler", "plain", "number", "unit")(before[i] as Piece) || by.has(before[i] as Piece))) i -= 1;
    if (i < 0 || !thing(before[i] as Piece)) continue;
    const nearest = before[i] as Piece;
    const gap = said.slice(nearest.at + nearest.text.length, from);
    // "Brisket I don't need." is about brisket. "Brisket, I don't need ..." and "send brisket. We don't want ..." start again.
    const it = /\b(?:it|that|one|them|those|these|either)(?: |$)/.test(m[0]);
    if (whole && !(/^(?:that )?(?:i|we|you) /i.test(m[0]) && !it ? /^\s*$/ : /^[\s,.!?;-]*$/).test(gap)) continue;
    // "Tyson wings? Pass."
    const named = new Set<Piece>();
    const near = stops.filter((stop) => stop < nearest.at).at(-1) ?? -1;
    for (; i >= 0 && (before[i] as Piece).at > near && (thing(before[i] as Piece) || small(before[i] as Piece)); i -= 1) if (THING(before[i] as Piece)) named.add(before[i] as Piece);
    const verb = whole ? !/^\(/.test(m[0]) || /\b(?:both|all|these|those|them)\b/i.test(m[0]) : /^(?:(?:it |that )?(?:is|are)\b|’s|’re)/i.test(m[0]);
    if (verb) {
      // "Brisket, ribeye and tri-tip are off the list" is about all three, up to one with an amount or an ask of its own.
      const many = /^(?:both|all|are|were|’re|\()|\b(?:them|those|these|both|either)\b/i.test(m[0]) || (whole && /,/.test(gap));
      let tied = false;
      while (i >= 0 && (before[i] as Piece).at > near) {
        const last = [...named].at(-1) as Piece;
        let ties = false;
        const joint = i;
        while (i >= 0 && (is("comma")(before[i] as Piece) || TIES(before[i] as Piece))) {
          ties ||= TIES(before[i] as Piece);
          i -= 1;
        }
        if (i === joint) break;
        const run: Piece[] = [];
        for (; i >= 0 && (before[i] as Piece).at > near && (thing(before[i] as Piece) || small(before[i] as Piece)); i -= 1) run.push(before[i] as Piece);
        const more = run.filter(thing);
        // "Brisket for tacos, ribeye and tri-tip are off the list": the first could be in it too.
        if (more.length === 0) lost ||= tied && before.slice(0, i + 1).some((p) => p.at > near && NAMED(p));
        if (more.length === 0 || stops.some((stop) => stop > (more[0] as Piece).at && stop < last.at)) break;
        tied ||= ties;
        if (!tied && !many) break;
        const asked = (i >= 0 && (before[i] as Piece).at > near && is("number", "unit")(before[i] as Piece)) || run.some((p) => /\b(?:need|want|send|get|have|got|buy|order|like|looking|carry|sell|stock)\b/.test(p.words.join(" ")));
        // "2 cs brisket and ribeye are a no go", "ribeye, patties are off the list": it could be one of them or both.
        if (asked || (!tied && /s$/i.test(nearest.text))) {
          lost ||= ties || (!asked && !tied) || run.some((p) => /\b(?:have|got)\b/.test(p.words.join(" ")));
          break;
        }
        more.forEach((p) => named.add(p));
      }
    }
    // "Tyson and Kraft? Pass." could be about one or both.
    else if (i >= 0 && TIES(before[i] as Piece)) lost = true;
    // "No pass": it's part of another "no".
    if (i >= 0 && OUT.test((before[i] as Piece).words.join(" "))) continue;
    named.forEach((p) => out.add(p));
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
/** Where a sentence ends. "No. 5", "St. Rose" and "2.5" don't. */
const STOP = /(?<!\b(?:no|st|mr|mrs|ms|dr|vs|approx|lbs?|oz|cs|pcs?))[.!?]+(?=\s+\S)/gi;
/**
 * How far a "no" goes. It carries on past what a brand makes ("no Tyson chicken"), through commas, slashes, "or" and "and",
 * until they clearly ask for something again: "just ribeye", "need ribeye", "2 cases ribeye".
 */
function reach(list: Piece[], said: string[], from: number, stops: number[]): { over: Piece[]; lost: boolean } {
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
    // "Skip ribeye. Tenderloin only." Not "no ribeye. Or brisket."
    if (at > from && over.some(THING) && stops.some((stop) => stop > (list[at - 1] as Piece).at && stop <= p.at) && !/^(?:or|nor|and|also|neither|either|plus|same|too|&)$/.test(word)) {
      clear = true;
      break;
    }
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
      // "No Kraft, Hormel ham 4 cs": the ham is still part of what came after the comma.
      const goesOn = bare > 0 && !joint && !NAMED(p) && over.at(-1) !== undefined && is("brand")(over.at(-1) as Piece);
      if (!goesOn) bare = joint === "," && over.some(THING) ? over.length : -1;
      over.push(p);
    }
    joint = "";
  }
  return { over, lost: general && !clear };
}
/** Which pieces name something they've ruled out, and the words that said so. `lost` when a "no" covers more than we can name. */
function ruledOut(list: Piece[], passed: { out: Set<Piece>; by: Set<Piece> }, text: string): { out: Set<Piece>; by: Set<Piece>; lost: boolean } {
  const out = new Set(passed.out);
  const by = new Set(passed.by);
  let lost = false;
  const stops = [...text.matchAll(STOP)].map((m) => m.index);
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
    // "5 cs brisket; hold tri-tip". Not "hold tri-tip until Friday" or "hold one for me".
    const hold = word === "hold" && list[i + 1] !== undefined && NAMED(list[i + 1] as Piece) && !said.slice(i + 2).some((w) => /^(?:until|untill|till?|for|at|on|by|there|here)$/.test(w)) && !list.slice(i + 2).some(is("date"));
    if (!OUT.test(word) && !hold && !pair && !but && !isnt && !swap && !have && !long) return;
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
    const polite = long > 0 && POLITE.test(said.slice(i, i + long).join(" ")) && !said.slice(at, said.findIndex((_, j) => j > at && stops.some((stop) => stop <= (list[j] as Piece).at && stop > (list[at] as Piece).at)) >>> 0).some((w) => /^(?:or|nor|and)$/.test(w));
    const line = swapped || polite ? said.findIndex((_, j) => j > at && is("comma")(list[j] as Piece)) : asked ? said.findIndex((_, j) => j > at && is("comma")(list[j - 1] as Piece) && THING(list[j] as Piece) && OUT.test(said[j + 1] ?? "")) : -1;
    const scope = line > 0 ? reach(list.slice(0, line), said, at, stops) : reach(list, said, at, stops);
    // "We already have brisket, need rice"
    const needs = said.findIndex((w, j) => j > at && /\b(?:need|want|send|get|order|looking for)$/.test(w));
    if (have && !list.slice(at).some((p, j) => (is("cut", "dish", "brand", "kind")(p) || (needs > 0 && at + j > needs && is("other", "animal", "use")(p))) && !scope.over.includes(p))) return;
    scope.over.forEach((p) => (is("comma")(p) || THING(p) ? out : by).add(p));
    // "Cancel the brisket, keep the tri-tip"
    const keep = said.findIndex((w, j) => j > at && w === "keep");
    if (keep > 0 && !scope.over.includes(list[keep] as Piece) && list.slice(keep + 1).find((p) => !is("filler")(p)) && NAMED(list.slice(keep + 1).find((p) => !is("filler")(p)) as Piece) && !/^(?:out|off|away)$/.test(said.at(-1) ?? "")) by.add(list[keep] as Piece);
    // "Ribeye, no roast" and "chicken, no beef": beef in general is something we can leave out, once they've said what they do want.
    const wanted = list.slice(0, i).some((p) => is("cut", "dish", "brand", "kind")(p) && !out.has(p));
    if (!(wanted && scope.over.filter(THING).every((p) => NAMED(p) || is("beef", "meat", "steak", "roast")(p)))) lost ||= scope.lost;
  });
  // "No brisket, ribeye instead"
  list.forEach((p, i) => said[i] === "instead" && out.size > 0 && list[i - 1] && THING(list[i - 1] as Piece) && !out.has(list[i - 1] as Piece) && by.add(p));
  return { out, by, lost };
}
const ids = (list: Piece[]) => [...new Set(list.flatMap((p) => ("ids" in p.is && p.is.ids) || []))];
const EVERY_CUT = CUTS.map((c) => c.id);
const STEAKS = ["ribeye", "strip", "t-bone", "tomahawk", "tenderloin"];
/** What goes when they turn down ribeye. */
const RIBEYES = ["tomahawk", "rib-roast"];
const BONE_IN = ["t-bone", "tomahawk"];
/** "Boneless" and "bone-in", however they said it. */
const offBone = (p: Piece) => is("spec")(p) && /boneless|deboned/.test(p.words.join(""));
const onBone = (p: Piece) => is("spec")(p) && /bone(?!less|d)/.test(p.words.join(""));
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
  // "Bone-in" and "bone-in steaks" name the two that always are.
  if (what.some(onBone) && !what.some(offBone) && what.filter(THING).every(is("steak", "beef", "meat"))) return rows([], [...BONE_IN, ...(what.some(is("steak")) ? ["ribeye"] : what.some(is("beef", "meat")) ? ["short-rib"] : [])]);

  const cuts = what.filter(is("cut"));
  const dishes = what.filter(is("dish"));
  if (cuts.length > 0 || dishes.length > 0) {
    // "Strip loin kalbi" is about strip loin. "Kalbi" alone could be either cut that's been cooked that way.
    const wanted = ids(cuts.length > 0 ? cuts : dishes);
    const near = (cuts.length > 0 ? cuts : dishes).flatMap((p) => ("near" in p.is && p.is.near) || []);
    const bone = what.some(onBone);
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
  if (changed || what.some(is("unknown"))) return rows(what.some((p) => is("cab")(p) && p.text.length > 5) || !changed ? cab : [], [...others, ...(what.some(is("other", "animal", "beef")) ? [] : kinds.partly)]);
  // "Angus hot dogs": the hot dogs first, and the Angus beef after them.
  if (cab.length > 0 && kinds.partly.length > 0) return rows([], [...kinds.partly, ...cab]);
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

/** A few ways to say it that the kit's check doesn't know. The first is "rice + milk - fries", where the kit takes "fries" for Friday. */
const MORE_NO = /\+ ?[^+,.;|]{1,40}? [-–—−] (?=fries\b|fried\b|satay\b|t[- ]?bones?\b)|\bthumbs down\b|\bgot (?:too |so |really |pretty )?(?:pric(?:e)?y|expensive|costly|worse|bad)\b|\? *(?:eh|meh|nah|bleh)\b|\bhold (?:the|on|off)\b|\b(?:done|enough|finished|fed up|through) with\b|\bswitch\w* (?:away )?from\b|\boff (?:the|my|our) (?:menu|list|order)\b|\b(?:nobody|nada|void|lose|quit|stopped|hard pass|(?:did|was|were)(?:n.?t| not)|strike|deduct|negative|is a problem|out of (?:our|my|the) (?:budget|price range)|over (?:our |my )?budget|out of the question|behind|dropped|complain\w*|can stay (?:in|with|at|on|there|home|put))\b|\bin hot water\b|\b(?:was|were) (?:\w+ )?(?:great|good|fine|perfect|ok|okay|nice|better) (?:until|till|til|before)\b|(?<!(?:don.?t|never|not) )\bforget\b|\w bar the (?!code)/i;

/** "Brisket なし", "🙅 brisket". 骨なし is boneless. */
const SIGNS_NO = /(?<!骨)(?:なし|ナシ|無し|抜き|ぬき|ヌキ)|[🙅🤢🤮⛔🛑❎]/u;

/** What people call a cut, a trim or a pack of the things listed here. Whole phrases, where one word of it could mean something else. */
const CUT_WORDS = /\b(?:flanken|center[ -]cut|point end|point cut|point|lip[ -]on|tips|tails?|bones?|andouille|gems|cordon bleu|muscle|footlongs?|lite|silog)\b/gi;
/** Everyday phrases the kit doesn't know yet. Each is safe whole, though a word in it isn't. */
const EVERYDAY = new RegExp(
  [
    // "Can you drop 5 cases T-bone tomorrow"
    "(?:can|could|will|would) (?:u|you|ya|yall) (?:please |pls )?drop (?=\\d+ (?:cases?|cs|box(?:es)?|bags?|packs?|lbs?)\\b (?:of )?[\\w’'-]+(?: [\\w’'-]+){0,2} (?:today|tomorrow|tonight|on \\w+day|by \\w+)\\b)(?!.*\\b(?:from|off|out|instead)\\b)",
    "(?:looking (?:for|at)|need(?:ing|s)?|want(?:ing|s)?|find(?:ing)?|searching for|shopping for|in need of|after|seeking) (?:a |an |another |some )?(?:new |different |better |good |reliable |local |wholesale |regular )+(?:suppliers?|vendors?|distributors?|wholesalers?|sources?)(?= (?:for|of)\\b)",
    "(?:i was|we were|i[’']?ve been|someone) told (?:me |us )?(?:that )?(?:you|u)(?: guys)? (?=(?:carry|sell|have|supply)\\b)",
    "(?:i|we) can wait (?:til|till|until) \\w+",
    "(?:trying to |can[’']?t )?(?:decide|deciding|choose|choosing|torn) between",
    "(?:considering|leaning towards?)(?= ouritem)",
    "i think (?:it[’']?s|its|they[’']?re) called",
    "cooking for (?:about |around )?\\d+(?: people| guests| pax)?",
    "too(?=,? (?:please|pls|thanks?|thank you|thx)\\b)",
    "(?:want|love|like) to try (?:that|it|this|those|them)(?: (?:at|for) (?:our|my) (?:place|restaurant|kitchen|menu))?",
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
const MORE_WORDS = ["video", "videos", "episode", "episodes", "youtube", "clip", "mb", "bms", "mbs", "moist", "juicy", "yo", "til", "tv", "spot", "doing", "job", "feature", "craving", "competition", "vacation", "obsessed", "dis", "dat", "thickened", "current", "strictly", "solely", "exclusively", "niyo", "nyo", "ninyo"];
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
    // "MB4" and "frzn", the way the kit would know them.
    const short = /^[a-z\d]+$/i.test(p.text) && p.words.some((w) => inFull(fold(p.text).replace(/ /g, "")) === w) && !fold(p.text).includes(p.words[0] as string);
    const said = read.has(p) || lead ? "," : listed ? LISTED : other ? OTHER : short ? p.words.join(" ") : null;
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

/** Words that stand between a brand and what comes after only when they're saying something about it. */
const SAYING = /^(?:is|are|was|were|be|been|am|it|its|they|them|that|thats|this|those|these|he|she|we|i|im|us|me|my|our|you|u|your|but|so|or|if|than|then|cant|dont|doesnt|didnt|isnt|arent|wont|will|would|could|should|may|might|can|has|had|have|do|does|did|got|get|go|went|come|came|let|lets|again|still|yet|never|no|not|out|off|away|back|too|very|really|enough|all|just|only)$/;
/** What's said of a brand that isn't doing well, or of how it did: "Tyson hasn't been selling", "get the Tyson outta here". */
const GOING = /^(?:(?:has|have|had|is|are|was|were|do|does|did|wo|ca|could|should|would|ai)n[’'‘]?t|out(?:ta|a|tahere)|been|being|seem(?:s|ed)?|feel(?:s|ing)?|felt|taste[sd]?|tasting|smell(?:s|ed|ing)?|look(?:s|ed)|break(?:s|ing)?|broke|keeps?|kept|sells|selling|sold|mov(?:e|es|ed|ing)|sit(?:s|ting)|sat|stay(?:s|ed|ing)?|goes|going|gonna|went|came|turn(?:s|ed|ing)|used|anymore|lately)$/i;
/**
 * "Tyson popcorn shrimpettes" is a Tyson product this page doesn't know. The words we don't know have to stand where a product's name does,
 * after the brand or after "need" or an amount, none of them can sound like a "no" or a complaint, and the rest has to read plainly.
 */
function isProduct(text: string, all: Piece[], answered: Set<Piece>, strange: string[]): boolean {
  const left = all.filter((p) => !answered.has(p));
  if (!left.some(is("brand", "cab")) || /\p{L}/u.test(strange.join("").replace(/\p{Script=Latin}/gu, "")) || /[!👎]/u.test(text)) return false;
  const words = text.toLowerCase().match(/[\p{L}’'‘-]+/gu) ?? [];
  if (words.some((w) => sour(w) || GOING.test(w))) return false;
  // "Tyson collects dust", "let Tyson go", "downsize our Tyson"
  const ordinary = (w: string) => COMMON.has(fold(w).replace(/ /g, "")) || COMMON.has(fold(w).replace(/ ?s$/, "")) || SAYING.test(fold(w));
  const odd = new Set(strange.map((w) => fold(w).replace(/ /g, "")));
  const names = left.filter((p) => p.words.some((w) => odd.has(w)) || strange.some((w) => fold(p.text).replace(/ /g, "").includes(fold(w).replace(/ /g, ""))));
  if (names.length === 0 || names.some((p) => p.words.some(ordinary))) return false;
  const fits = names.every((p) => {
    const at = left.indexOf(p);
    for (let i = at - 1; i >= 0; i -= 1) {
      const q = left[i] as Piece;
      if (is("brand", "cab")(q)) {
        // "Tyson axed" and "Kraft slipping": alone after the name, those say what happened to it.
        return !(i === at - 1 && /(?:ed|ing)$/.test(p.words.at(-1) as string) && !left.slice(at + 1).some((r) => is("unknown", "kind", "other", "animal", "use")(r)));
      }
      if (is("number")(q) || (is("unit")(q) && left[i - 1] && is("number")(left[i - 1] as Piece)) || (is("filler")(q) && /\b(?:need|want|have|get|buy|order|carry|sell|stock|like|looking for|any|some|of)$/.test(q.words.join(" ")) && !/^to$/.test((left[i + 1] as Piece).words.join(" ")))) return true;
      if (is("comma", "and", "filler", "service", "date", "island", "for")(q) || q.words.some((w) => SAYING.test(w))) return false;
    }
    // "RoastWorks potatoes Simplot": a name, a food and the brand, and nothing said about any of them.
    const upTo = left.findIndex((q, j) => j > at && is("brand")(q));
    const between = left.slice(at + 1, Math.max(upTo, at + 1));
    return between.some(is("kind", "other")) && between.every(is("kind", "other", "unknown", "spec"));
  });
  if (!fits) return false;
  const plain = [...names].sort((a, b) => b.at - a.at).reduce((said, p) => said.slice(0, p.at) + " ".repeat(p.text.length) + said.slice(p.at + p.text.length), calm(text));
  return strangeWords(plain, all.filter((p) => !names.includes(p)), answered).length === 0 && !refuses(plain);
}

/** "Anything but Spam", "everything on your list except the hot dogs". */
const ALL_BUT = /^\W*(?:(?:hi|hey|hello|we|i|want|need|take|will|ll|send|give|show|me|us|please|pls)\W+)*(?:any|every)thing(?: (?:else|you (?:have|sell|carry)|on (?:your|the|ur) (?:list|menu)))? (?:but|except(?: for)?|besides|other than|apart from|aside from|minus)\b/i;
/** What people can't eat, more often than they just don't want any today. */
const ALLERGEN = /\b(?:milk|dairy|gatas|cheese|cream|butter|eggs?|nuts?|peanuts?|almonds?|walnuts?|pecans?|cashews?|soy\w*|wheat|gluten|flour|fish\w*|seafood|shellfish|shrimps?|prawns?|crabs?|lobsters?|clams?|oysters?|mussels?|squid|sesame|pork|pig|baboy|babuy|babui|msg|garlic|onions?|corn|mushrooms?|alcohol|wine|beer|sugar|salt|coconut|mustard|honey|gelatin|lard)\b/;
/** "No pork, just beef" is a choice of meat. "No peanuts, need beef patties" is about what's in them. */
const PORK = /^(?:(?:pork|pig|baboy|babuy|babui)(?: |$))+$/;
/** "No fries this week, need wings" and "no chicken, just brisket" choose between things. "No fries, do you have wings?" may not. */
const ORDERED = /\b(?:just|only|instead|need|want|send|get|order|bring|give|add|take|cases?|cs|lbs?|pounds?|box(?:es)?|bags?)\b/i;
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
  const same = names.filter((name) => fold(name) === fold(p.words.join(" ")));
  const hit = same.length > 0 ? same : names.filter((name) => fold(name).split(" ").map(single).some((w) => words.includes(w)));
  return hit.length > 0 ? hit : names;
}
/** The words for a cut itself. A dish called without any of them is only a way to cook it. */
const OF_CUT = new Set([...CUTS.flatMap((c) => fold(c.name).split(" ")), "steak", "roast", "rib", "burger"].filter((w) => w !== "beef").map(single));
const isRecipe = (p: Piece) => {
  const words = p.words.flatMap((w) => fold(w).split(" ")).map(single).filter((w) => !/^(?:beef|style|on|over|and|the)$/.test(w));
  return p.is.is === "dish" && !words.some((w) => OF_CUT.has(w)) && DISHES.some((d) => fold(d.name).split(" ").map(single).some((w) => words.includes(w)));
};
/** "No", "scratch the", "not a fan of", right before a name. "If there's no brisket" is something else. */
const NO_TO = /(?<!\bif (?:(?:there’?s|you have|you’?ve got|you got) )?)\b(?:no|not|non|without|minus|except|scratch|skip|cancel|remove|omit|drop the)(?: (?:the|any|more|of|to|on|for|thanks?|thank you|a fan))*[\s-]+$/i;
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

/** "Beef no ribey": an unfinished word may get longer in a search, but after a "no" it's a misspelling, or it could be any of them. */
function settled(p: Piece, i: number, list: Piece[]): Piece {
  // "Tyson homestyle strips" are Tyson's, not strip loins.
  if (is("cut")(p) && /^strips$/i.test(p.text)) {
    let from = i - 1;
    while (list[from] && is("unknown", "kind", "spec", "plain")(list[from] as Piece)) from -= 1;
    if (list[from] && is("brand")(list[from] as Piece)) return { ...p, is: { is: "unknown" } };
  }
  if (p.is.is !== "part") return p;
  let at = i - 1;
  while (list[at] && (BETWEEN.test((list[at] as Piece).words.join(" ")) || is("filler")(list[at] as Piece))) at -= 1;
  const before = list[at]?.words.join(" ") ?? "";
  if (!OUT.test(before) && !OUT_PHRASE.test(before) && !/^(?:but|other than|aside from|apart from)$/.test(before)) return p;
  const near = guess(keyOf(p.words))?.sense;
  if (near && /^(?:cut|dish|brand|cab)$/.test(near.is)) return { ...p, is: near };
  const could = p.is.senses.flatMap((s) => (s.is === "cut" || s.is === "dish" ? s.ids : []));
  const brand = p.is.senses.find((s) => s.is === "brand");
  return could.length > 0 ? { ...p, is: { is: "cut", ids: [...new Set(could)] } } : brand ? { ...p, is: brand } : p;
}

/** How something is made or cut. Nothing here prints any of it. Never a word that says whether they liked it. */
const DESCRIBED = "(?:spic(?:y|ed)|breaded|breading|battered|batter|marinated|marinade|seasoned|seasoning|sauced|sauces?|gravy|lean|fatty|marbled|thick|thin|big|small|large|jumbo|mini|slices?|singles|sticks?|links?|cubes?|cubed|chunks?|chunky|shredded|shreds?|sliced|diced|minced|halves|whole|pre-?cooked|salty|salted|sweet|sour|hot|mild|crispy|crunchy|crinkle(?: cut)?|curly|peppered|cured|smoky|injected|enhanced|aged|wagyu|imported|skins?|skin[ -]on|skinless|gristle|membrane|flavou?red|plain)";
const SIZE = "\\d[\\d./]*[ -]?(?:oz|ounces?|lbs?|pounds?|inch(?:es)?|\")\\.?";
const APART = new RegExp(`(?:\\s*[,;]\\s*|\\s+)((?:(?:but|and|just|only)\\s+)?(?:not|no|without|w/o|except(?: for)?|besides|minus)\\s+(?:(?:the|any|a|too|so|very|super|overly)\\s+)*(?:(?:ones?|kinds?|stuff)\\s+(?:(?:with|in|that(?:[’']s| is| are))\\s+)?(?:(?:the|any|a)\\s+)?)?([\\p{L}’'-]+(?: [\\p{L}’'-]+)?))(?:\\s+(?:ones?|kinds?|stuff))?(?=\\s*(?:[,.;!?\\n]|$))`, "giu");
const ONLY_DESCRIBED = new RegExp(`^${DESCRIBED}(?: (?:ones?|kinds?|stuff))?$`, "i");
/** Foods nobody would look for inside a brand here, or on a cut of beef. */
const ELSEWHERE = /^(?:lobsters?|crabs?|shrimps?|prawns?|salmon|tuna|mahi(?: mahi)?|clams?|oysters?|mussels?|squid|octopus|ox ?tails?)$/i;
/** "Brisket (no), ribeye (yes)", "yes: ribeye, no: brisket". */
const YES = /^(?:yes|yeah|yep|yup|yea|sure|\u2705|\u2714|\u2713|\u2611|\ud83d\udc4d)$/iu;
const NAY = /^(?:no|nope|nah|naw|none|\u274c|\u2716|\u2717|\u2718|\ud83d\udeab|\ud83d\udc4e)$/iu;
/** These answer for a name only when a colon, an equals sign or a bracket ties them to it. */
const YES_TIED = /^(?:y|ok|okay|need|want)$/i;
const NAY_TIED = /^(?:n|x|skip|cancel|pass|out|zero|0)$/i;
/** "Brisket (n), ribeye (y)" and "brisket x ribeye \u2713", with the short answers written out. */
function spelled(text: string): string {
  if (/(?<![\p{L}\p{N}’'/-])y(?![\p{L}\p{N}’'/])/iu.test(text) && /(?<![\p{L}\p{N}’'/-])n(?![\p{L}\p{N}’'/])/iu.test(text)) return text.replace(/(?<![\p{L}\p{N}’'/-])([yn])(?![\p{L}\p{N}’'/])/giu, (yn) => (/y/i.test(yn) ? "yes" : "no"));
  return /[\u2705\u2714\u2713\u2611]/u.test(text) ? text.replace(/(?<![\p{L}\p{N}] ?\d ?|[\p{L}\p{N}’'/-]|\d )x(?! ?\d|[\p{L}\p{N}’'/-])/giu, "no") : text;
}
/**
 * A list that answers yes or no for each name. Rewritten as what they want, with each "no" on its own at the end: "ribeye. no brisket".
 * Null when it isn't one, and `false` when it has both and we can't tell which goes with which.
 */
function answered(text: string): string | false | null {
  if (!/(?:\b(?:ye[sap]h?|yup|sure|y|ok|okay|need|want)\b|[:=]\s*\d|[\u2705\u2714\u2713\u2611]|\ud83d\udc4d)/iu.test(text) || !/(?:\b(?:no|n|nope|nah|naw|none|x|skip|cancel|pass|out|zero|0)\b|[\u274c\u2716\u2717\u2718]|\ud83d[\udeab\udc4e])/iu.test(text) || /\b(?:if|yes or no|either way)\b|\by\/n\b/i.test(text)) return null;
  const all = pieces(text);
  type Part = { of: "name" | "yes" | "no"; from: number; to: number; clause: number; ids: string[]; tied: boolean };
  const parts: Part[] = [];
  let clause = 0;
  let joined = false;
  let last = 0;
  for (const [i, p] of all.entries()) {
    const gap = text.slice(last, p.at);
    last = p.at + p.text.length;
    if (is("comma")(p) ? !/^[&+/]$/.test(p.text) : /[.!?;]\s/.test(gap) && !(/^\?\s+$/.test(gap) && (YES.test(p.text) || NAY.test(p.text)))) clause += 1;
    const word = p.words.join(" ");
    const tied = /[:=([]\s*$|\s[-–—]\s*$/.test(text.slice(0, p.at));
    const yes = YES.test(p.text) || (tied && YES_TIED.test(p.text));
    const nay = NAY.test(p.text) || (tied && NAY_TIED.test(p.text));
    // "Brisket: skip, ribeye: 2 cs": an amount is a yes.
    if (!yes && !nay && is("number", "unit")(p) && /[:=]\s*$/.test(text.slice(0, p.at))) {
      parts.push({ of: "yes", from: p.at, to: p.at, clause, ids: [], tied });
      joined = false;
      continue;
    }
    if (yes || nay) {
      const next = all[i + 1];
      // "No problem" and "no rush" answer for nothing.
      if (nay && !tied && next && !THING(next) && !is("comma", "filler", "number", "unit")(next) && !YES.test(next.text) && !NAY.test(next.text) && /[\p{L}\p{N}]/u.test(next.text) && !/^(?:more|the|any|thanks|thank you|please)$/.test(next.words.join(" ")) && !/[.,;!)\n]/.test(text.slice(last, next.at))) return null;
      // "Ribeye: 2 cs yes" says it once.
      if (parts.at(-1)?.of === "yes" && parts.at(-1)?.from === parts.at(-1)?.to) parts.pop();
      parts.push({ of: yes ? "yes" : "no", from: p.at, to: last, clause, ids: [], tied });
      joined = false;
    } else if (THING(p) && !is("unknown")(p)) {
      const before = parts.at(-1);
      const names = NAMED(p) ? leads(p).slice(0, 1) : [];
      // "Tyson chicken" and "ribeye and brisket" are answered together. "Ribeye brisket no" could be about one or both.
      if (before?.of === "name" && before.clause === clause && (joined || before.ids.length === 0 || names.length === 0 || is("brand")(p) !== all.some((q) => q.at >= before.from && q.at < before.to && is("brand")(q)))) {
        before.to = last;
        before.ids.push(...names);
      } else parts.push({ of: "name", from: p.at, to: last, clause, ids: names, tied });
      joined = false;
    } else if (JOINS(p) || is("and")(p) || /^(?:and|or|nor|plus|n)$/.test(word)) joined ||= !is("comma")(p) || /^[&+/]$/.test(p.text);
  }
  const has = (of: Part["of"]) => parts.some((q) => q.of === of);
  if (!has("yes") || !has("no") || parts.filter((q) => q.of === "name").length < 2) return null;
  const heads = (q?: Part) => q !== undefined && q.of !== "name" && /^\s*:/.test(text.slice(q.to));
  const alone = (q: Part) => parts.filter((o) => o.clause === q.clause).length === 1;
  const met = (a: Part, b: Part, mark: Part) => a.clause === b.clause || alone(mark) || (mark.tied && /[:=]/.test(text.slice(mark.to, mark.to + 2)));
  const pairs: [Part, "yes" | "no"][] = [];
  let sure = true;
  for (let i = 0; i < parts.length && sure; ) {
    const [a, b] = [parts[i] as Part, parts[i + 1]];
    if (!b || (a.of === "name") === (b.of === "name")) sure = false;
    else if (a.of === "name") {
      sure = met(a, b, b);
      pairs.push([a, b.of as "yes" | "no"]);
      i += 2;
    } else {
      sure = met(a, b, a) || heads(a);
      // "Yes: ribeye, strip loin. No: brisket"
      for (i += 1; parts[i]?.of === "name" && (parts[i + 1] === undefined || heads(parts[i + 1]) || parts[i + 1]?.of === "name" || parts[i + 1]?.clause !== parts[i]?.clause || pairs.at(-1)?.[0] !== parts[i - 1]); i += 1) pairs.push([parts[i] as Part, a.of]);
    }
  }
  const of = (answer: "yes" | "no") => pairs.filter(([, said]) => said === answer).flatMap(([q]) => q.ids);
  if (!sure || of("yes").some((id) => of("no").includes(id))) {
    // "5 cs brisket, no ribeye, yes please" is a plain order with a "no" in it.
    const plainly = parts.every((q, i) => q.of !== "no" || (!q.tied && parts[i + 1]?.of === "name" && parts[i + 1]?.clause === q.clause && parts[i - 1]?.clause !== q.clause)) && parts.every((q) => q.of !== "yes" || alone(q));
    return plainly || !parts.some((q) => q.of === "yes" && q.to > q.from) ? null : false;
  }
  const gone = pairs.filter(([, said]) => said === "no").map(([q]) => q);
  const drop = [...parts.filter((q) => q.of !== "name" && q.to > q.from), ...gone];
  let left = text;
  for (const q of drop.sort((a, b) => b.from - a.from)) left = `${left.slice(0, q.from).replace(gone.includes(q) ? /[\s(:=[]*(?:\d[\d.]*\s*(?:x|cs|cases?|box(?:es)?|bags?|packs?|lbs?|pcs?)?\s*(?:of\s*)?)?$/i : /[\s(:=[–—-]*$/, "")} , ${left.slice(q.to).replace(/^[)\]:=\s\ufe0f]*/, "")}`;
  left = left.replace(/\s*,(?:\s*[,;])*\s*/g, ", ").replace(/, (?=[.!?;\n])/g, "").replace(/^[\s,.;]+|[\s,;]+$/g, "");
  return `${left}. ${gone.map((q) => `no ${text.slice(q.from, q.to)}`).join(". ")}`;
}
/** "Minus brisket: 2 cs ribeye, 2 cs strip": the no ends at the colon, and the order comes after it. */
const LEFT_OUT = /(?<=^|[.!?;\n]\s*|\b(?:hi|hey|hello|please|pls)[\s,]+)((?:no|minus|without|w\/o|w\/out|except(?: for)?|excluding|skip|not|hold the|no more|leave out)\s+([^:.;!?\n\d]{2,60}?))\s*:(?=\s*(\S[^]*))/iu;
function ends(text: string): string {
  let left = text;
  for (let i = 0; i < 4; i += 1) {
    const m = LEFT_OUT.exec(left);
    if (!m || !names(m[2] as string) || !names(m[3] as string)) return left;
    left = `${left.slice(0, m.index)}${(m[3] as string).trim().replace(/[\s.,;]+$/, "")}. ${m[1]}`;
  }
  return left;
}
const MEASURE = "(?:inch(?:es)?|in|[\"”″]|oz|ounces?|lbs?|pounds?|#|%|cm|mm|kg|grams?|ct|count|cs|cases?|box(?:es)?|bags?|packs?|pcs?|pieces?)";
/** "Ribeye 1 inch not 2", "ground beef 80/20 not 90": the no is about the size. */
const NOT_SIZE = new RegExp(`(\\d[\\d./]*[ -]?${MEASURE}?(?: (?:thick|lean|cut))?)(,? ?\\(?(?:but |and )?(?:not|no|never|instead of|rather than) (?:the )?\\d[\\d./]*(?:[ -]?${MEASURE})?(?: (?:thick|lean|cut|ones?))?(?:(?:,? (?:or|nor) |/)\\d[\\d./]*(?:[ -]?${MEASURE})?)*\\)?)(?![\\d/])(?=\\s*(?:$|[,.;!?\\n]|(?:please|pls|plz|thanks?|thx|for|by|and)\\b))`, "giu");
/** "Sorry for the late order" is manners, and nothing went wrong. */
const APOLOGY = /\b(?:(?:so|very|really) )?(?:sorry|(?:my )?apolog(?:y|ies|ize|ise)|pardon|excuse)(?: again)?(?:,? (?:for|about|abt|on|4))? (?:the |my |our |this |such (?:a )?|being (?:so )?|it[’']?s (?:so )?|i[’']?m (?:so )?|we[’']?re (?:so )?)*(?:(?:super |really |very |so )?(?:late|last[ -]?min(?:ute)?|short|rushed|rush|messy|long|delayed|slow|double|extra|early|bad|poor)\b ?)+(?:(?:order(?:ing)?|notice|notif\w*|reply|response|text|texts|message|msg|email|e-mail|request|ask|call|spelling|typing|grammar|english|handwriting|list|note|payment|hour)\b)?(?: (?:today|tonight|again|this week|this time))?(?=\s*(?:[-–—.,;:!?\n]|$|\b(?:but|we|i|can|could|please|pls|need|need[s]?|and|\d)))[\s,.;:!-]*/giu;

/** "Ribeye is too expensive, brisket instead": the first is out and the second is what they want. */
const TOO_MUCH = /^(?:\s*(?:hi|hey|hello|ok|thanks|please)[ ,!]+)*(.{3,40}?)(?: (?:is|are|was|were|got)|[’']s) (?:(?:way|just|a (?:bit|little)) )?too [a-z]+[,.;\s]+(?:(?:so|let[’']?s|we[’']?ll|do|get|send|give (?:me|us)|i[’']?ll|take) )*(.{3,60}?) instead\b(.*)$/is;
/** "Brisket and ribeye, no lids": this page has none of these, so it's about how the order is packed. */
const PACKED = "(?:lids?|straws?|utensils?|cutlery|napkins?|forks?|spoons?|knives|chopsticks|(?:plastic |paper |shopping |grocery )?bags|sleeves|stirrers?|carriers?|ice|condiments|menus?|flyers?|labels|stickers)";
const PACKING = new RegExp(`(?:^|[,.;!\\n]|(?<=[\\p{L}\\d])(?= ))\\s*(?:(?:and|but|also|just|please|pls) )*(?:no|without|w/o|skip|hold|leave out|(?:i |we )?(?:don[\u2019']?t|do not|won[\u2019']?t) (?:need|want|send|include)) (?:the |any |more |extra )*(${PACKED}(?:(?:, | )?(?:or |and |no |& )+${PACKED})*)(?: (?:needed|necessary|required|please|pls|thanks?|this time|with (?:it|that|them|this)))*(?=\\s*(?:[,.;!?\\n]|$|(?:no|and no|just|only) ))`, "giu");
/** Who signs for it and where it's left, which is for the driver: "leave with security if nobody's there", "Manny will sign for it", "call me b4 u drop off". */
const HANDOVER = /(?<=^|[.,;!?\n]\s*|\s[-–—]\s*)(?:(?:please|pls|plz|and|or|just|you can|u can) )*(?:(?:leave|drop|put) (?:(?:it|them|that|everything|the (?:order|boxes|cases|delivery)) )?(?:off )?(?:with|by|at|in|inside|outside|behind|next to) [^.,;!?\n]*|sign(?:ing)? for it is [^.,;!?\n]*|(?:(?:mr|mrs|ms|chef|my|our|the) )?\p{L}+ (?:will|can|to|is going to|gonna) (?:sign|receive|check it in|be there)(?: (?:for )?(?:it|them|the (?:order|delivery)))?|(?:put|bill|charge) (?:it|this|them) under [^.,;!?\n]*|checks? payable to [^.,;!?\n]*|ring the (?:bell|buzzer)|(?:(?:the|our) )?(?:back|front|side|kitchen|loading) (?:door|gate|dock)(?: is|’s|'s) open|gate code [^.,;!?\n]*|(?:call|text|txt|message|ring|buzz|lmk|let (?:me|us) know) (?:(?:me|us) )?(?:before|b4|when|once|if) (?:you|u|the driver|they)(?:[’']?re| are| r)? [^.,;!?\n]*)(?=\s*(?:[.,;!?\n]|$))/giu;
const WRONG_NUMBER = /\b(?:sorry|my bad|oops)?[\s,]*(?:about the |for the |that was (?:a|the) )?wrong (?:number|person|chat|text)(?: (?:earlier|before|yesterday|last time|just now|sorry|my bad))*(?=\s*(?:[-–—.,;:!?\n]|$))[\s,.;:!-]*/giu;
const NOBODY = /\b(?:nobody|no one|no-one|none of (?:us|them|my customers|our customers|our guests))(?: (?:here|there|at (?:our|my) (?:place|restaurant|shop|store)|in (?:my|our) (?:family|house|kitchen)))? (?:really |ever |even )?(?:eats?|orders?|likes?|wants?|buys?|touches) (?:the |any )?(?=\p{L})/giu;
/** "No tomahawk, thx - Joann": who it's from, on the end, which the "no" before it doesn't cover. */
const SIGNED = /[\s,;.!–—-]+(?:(?:thx|thanks|thank you|ty|tks|cheers|regards|best)\b[\s,;.!–—-]*)+(?:\p{Lu}[\p{L}’'.]+(?: (?:\p{Lu}[\p{L}’'.]+|(?:from|at|@) .{2,30}))?)?\s*$|\s+[-–—]\s*\p{Lu}[\p{L}’'.]+(?: \p{Lu}[\p{L}’'.]+)?\s*$/u;
const NAME = "((?:the |our |my )?\\p{L}[\\p{L}’®-]*(?: [\\p{L}’®-]+){0,3}?)";
const FROM = "(?<=^|[.,;!?\\n]\\s*|\\b(?:and|but|so|hi|hey|hello|please|pls|ok|okay|yo|adai|morning|afternoon|evening|thanks|thank you|tnx|thx|sorry) )";
const TO = "(?=\\s*(?:[.,;!?\\n]|$))";
/** "Brisket's a no this week", "tri tip not today", "tenderloin x1 (skip strip)", "we have plenty of ribeye": each turns down one name and nothing beside it. */
const ONE_OUT = [
  new RegExp(`${FROM}(?:(?:hi|hey|hello|please|pls|ok|okay|yo|adai|morning|afternoon|evening|thanks|thank you|tnx|thx|sorry)[ ,!]+)*${NAME}(?:(?:[’']s| is| are) (?:a )?(?:hard |definite |firm |big |total )?no(?: (?:this|for|right|at|today|tonight) ?[^.,;!?\\n]*)?| no (?:this|for|right|at) [^.,;!?\\n]*|(?:[’']s| is| are)? not (?:(?:needed|necessary|required|wanted)(?: (?:any ?more|this time|this week|today|right now|now|yet|(?:until|til|till) [^.,;!?\\n]*))?|today|now|yet|tonight|any ?more|for (?:now|today|us|me)|right now|just yet|at (?:the|this) (?:moment|time)|this (?:time|week|month|order|round)|(?:until|til|till) [^.,;!?\\n]*)|(?:[’']s| is| are)? (?:later(?: on)?|(?:some )?other time|another time|(?:maybe )?next time))${TO}`, "giu"),
  new RegExp(`${FROM}(?:we|i)(?:[’']ve)?(?: still| already)? (?:have|got) (?:plenty|enough|lots|loads|tons)(?: of)? ${NAME}(?: (?:already|right now|for now|this week|left|still))?${TO}`, "giu"),
  /\s*\(\s*(?:skip|no|hold|without|minus|not) ([^()]{2,40}?)\s*\)/giu,
];
const WHEN = "(?:time|week|month|order|round|year)";
const INSTEAD = [
  // "Last time 2 cs brisket, this time ribeye"
  new RegExp(`^(?<start>.*?)\\blast ${WHEN} (?:(?:we|i|it was|was|had|got|ordered|bought|took) )*(?<out>[^.;!?\\n]{3,60}?)[\\s,;.]+(?:but |and |so )?this ${WHEN}[\\s,]+(?<want>[^]+)$`, "iu"),
  // "Brisket last time, ribeye this time"
  new RegExp(`^(?<start>\\s*(?:(?:hi|hey|hello|ok|okay|morning|thanks|sorry)[ ,!]+)*)(?!(?:hi|hey|hello|ok|okay|morning|thanks|sorry) )(?<out>[^,.;!?\\n]{3,60}?) last ${WHEN}[\\s,;.]+(?:but |and |so )?(?<want>[^,.;!?\\n]{3,60}?) this ${WHEN}\\s*[.!]?$`, "iu"),
  // "We got brisket last week so this week only ribeye"
  new RegExp(`^(?<start>\\s*(?:(?:hi|hey|hello|ok|okay|morning|thanks|sorry)[ ,!]+)*)(?:we|i) (?:got|had|ordered|bought|took) (?<out>[^,.;!?\\n]{3,60}?) last ${WHEN}[\\s,;.]+(?:but |and |so )?this ${WHEN}[\\s,]+(?:(?:just|only|we want|we need) )*(?<want>[^]+)$`, "iu"),
  // "Brisket, no longer needed. 5 cs ribeye"
  /^(?<start>\s*(?:(?:hi|hey|hello|ok|okay|morning|thanks|sorry)[ ,!]+)*)(?!(?:hi|hey|hello|ok|okay|morning|thanks|sorry) )(?<out>[^,.;!?\n]{3,40}?),? (?:(?:is|are) )?(?:no longer|not) (?:needed|wanted|required)(?: any ?more)?[\s,;.]+(?<want>[^]+)$/iu,
  // "No problem if you're out of brisket, ribeye works"
  /^(?<start>.*?)\bno (?:problem|prob|worries|biggie|big deal) if (?:(?:you[’']?re|you are|ur|u r|it[’']?s|it is) )?(?:(?:all |sold )?out(?: of)?|(?:you |u )?(?:don[’']?t|do not) have) (?<out>[^,.;!?\n]{3,40}?)[,;.]\s*(?<want>[^]+?)(?: (?:is|are) (?:fine|ok|okay|good)(?: too)?| works?(?: too)?)?\s*[.!]?$/iu,
  /^(?<start>.*?)\bno (?:problem|prob|worries|biggie|big deal) if (?:the )?(?<out>[^,.;!?\n]{3,40}?) (?:is|are) (?:all |sold )?(?:out|gone|unavailable)[,;.]\s*(?<want>[^]+?)(?: (?:is|are) (?:fine|ok|okay|good)(?: too)?| works?(?: too)?)?\s*[.!]?$/iu,
  // "Not brisket but ribeye"
  /^(?<start>\s*(?:(?:hi|hey|hello|ok|okay|morning|thanks|sorry)[ ,!]+)*)(?:(?:we|i) (?:want|need) )?not (?!(?:just|only|sure) )(?:the )?(?<out>[^,.;!?\n]{3,40}?),? but (?:rather |just )?(?<want>[^]+)$/iu,
  // "Returning 2 cs brisket, need ribeye"
  /^(?<start>\s*(?:(?:hi|hey|hello|ok|okay|morning|thanks|sorry)[ ,!]+)*)(?:(?:we[’']?re|we are|i[’']?m|i am) )?(?:returning|sending back) (?<out>[^,.;!?\n]{3,40}?)[\s,;.]+(?:and |but )?(?:(?:we|i) )?(?:need|want|send(?: us| me)?|get(?: us| me)?) (?<want>[^]+)$/iu,
  // "Do not include brisket with my ribeye"
  /^(?<start>\s*(?:(?:hi|hey|hello|ok|okay|morning|thanks|sorry)[ ,!]+)*)(?:please |pls )?(?:do not|don[’']?t|never) (?:include|add|send|put|pack|throw in) (?:any |the )?(?<out>[^,.;!?\n]{3,40}?) (?:with|in|to) (?:my|our|the) (?<want>[^]+)$/iu,
];
const AMOUNTS = /\b\d[\d.]*\s*(?:x|cs|cases?|boxe?s?|bags?|packs?|lbs?|pcs?)?\s*(?:of )?/giu;
function oneOut(said: string): string {
  for (const way of INSTEAD) {
    const { start = "", out = "", want = "" } = way.exec(said)?.groups ?? {};
    if (out && names(out) && names(want) && !names(start) && !saysNo(out, NAMES)) return `${want.replace(/[\s.,;]+$/, "")}. no ${out.replace(AMOUNTS, "").trim()}`;
  }
  const out: string[] = [];
  let left = said;
  for (const way of ONE_OUT)
    left = left.replace(way, (all: string, what: string) => {
      // "Tri tip later, short rib now" is listed as something for another day.
      if (/\b(?:later|time)\b/i.test(all) && putOff(plain(said)).length > 0) return all;
      const list = pieces(what);
      if (!list.some(NAMED) || !list.every((p) => NAMED(p) || JOINS(p) || is("and")(p) || /^(?:and|or|nor|the|our|my|any)$/.test(p.words.join(" ")))) return all;
      out.push(what.trim());
      return "";
    });
  if (out.length === 0) return said;
  left = left.replace(/^[\s.,;!]+|[\s.,;]+$/g, "").replace(/([.,;!?])(?:\s*[.,;])+/g, "$1");
  return [left, ...out.map((what) => `no ${what}`)].filter(Boolean).join(". ");
}
const FROM_START = "(?<=^|[.,;!?\\n]\\s*|\\b(?:so|and|but|also|hi|hey|hello|wait|ok|okay|please|pls|can you|can u|could you|just) )";
const ONE_NAME = "(?:the |my |our |that )?(?:\\d+ ?(?:x|cs|cases?|boxe?s?|bags?|packs?|lbs?|pcs?)? ?(?:of )?)?\\p{L}[\\p{L}\\d’'®-]*(?: (?!(?:for|with|in|please|pls|thanks?|and|plus|to)\\b)[\\p{L}\\d’'®-]+){0,3}";
/** "Swap ribeye in for the brisket", "sub in ribeye for brisket", "substitute ribeye for brisket": the first is what they want. */
const SWAP_IN = new RegExp(`${FROM_START}(?:(?:swap|sub|substitute|switch|trade|bring|put)(?:(?: us| me)? in (${ONE_NAME})| (${ONE_NAME}) in)|(?:sub|substitute) (${ONE_NAME})) for (${ONE_NAME})`, "giu");
/** "Substitute brisket with ribeye": the second is. */
const SWAP_WITH = new RegExp(`${FROM_START}(?:sub|substitute|switch|trade)(?: out)? (${ONE_NAME}) with (${ONE_NAME})`, "giu");
/** "No steak, just ribeye" and "no beef, just ground beef": the second is one kind of the first, so it's all they want. */
const JUST_ONE = /^\s*(?:(?:hi|hey|hello|please|pls)[ ,!]+)*no (?:other )?((?:beef|meat|steak|roast|hot ?dog|milk|cheese|ice cream|water|sausage|cut|brand)s?)[,;. ]+(?:just|only) (?:the )?([^,.;!?\n]{3,40})\s*[.!]?$/iu;
const oneKind = (all: string, kind: string, one: string) => {
  const [of, is1] = [pieces(kind), pieces(one)];
  if (is1.length === 0 || !names(one)) return all;
  const makes = of.flatMap((p) => (p.is.is === "kind" ? leads(p) : []));
  const inside = (p: Piece) => (makes.length > 0 ? p.is.is === "brand" && makes.includes(p.is.id) : is("cut")(p) || (/^(?:beef|meat)/i.test(kind) && (is("beef", "steak")(p) || (is("other")(p) && leads(p).includes("patties")))));
  return is1.every(inside) ? `just ${one}` : all;
};
/** "Steaks bar ribeye" leaves the ribeye out. "Our snack bar needs hot dogs" and "ice cream bar" are something else. */
const BAR = /(?<![\p{L}-])(?<!(?:^|[^\p{L}])(?:the|an?|our|my|your|this|that|at|for|sports?|snack|salad|coffee|juice|sushi|poke|raw|wine|tiki|pool|beach|hotel|lobby|dive|karaoke|cocktail|candy|chocolate|granola|protein|energy|open|full|mini|taco|burger|breakfast|dessert|oyster|smoothie|tapas|cream) )bar (?=(?:the |any )?(\p{L}[^,.;!?\n]*))/giu;
const AFTER_NO = "(?<=(?:^|[\\s,;.])(?:no|not|without|skip|minus|hold|leave out) (?:the |any |more )*[\\p{L}’' -]{2,40})";
const PEOPLE = "(?:our|my|the|these|those) (?:customers?|guests?|kids?|children|clients?|diners?|regulars|family|staff|boss|chefs?|people|wife|husband|crew|students|owner|manager)";
const NEVER_DO = "(?:do(?:es)?n[’']?t|do(?:es)? not|won[’']?t|will not|didn[’']?t|never)";
/** Why they don't want it: "because of the price", "our customers hate it", "we have plenty". It isn't part of the order. */
const WHY_NOT = new RegExp(
  `${AFTER_NO}[\\s,;–—-]+(?:and )?((?:because|cause|cuz|coz|bc|since|due to|on account of|as (?=the |our |my |it |they |we )) ?[^,.;!?\\n]+|(?:because |cause |cuz |coz |bc |since |as )?(?:${PEOPLE} (?:(?:really|just|all) )*(?:(?:hates?|hated|dislikes?|said (?:so|no))|${NEVER_DO} (?:really |even )?(?:likes?|eat|want|order|buy|touch|finish))(?: (?:it|them|that|those|this))?(?: (?:any ?more|at all|much|very much))?|(?:we|i)(?: still| already|[’']ve)* (?:have|got) (?:plenty|enough|some|lots|a lot|tons|too (?:much|many)|extra)(?: of (?:it|them|that|those))?(?: (?:left|here|already|now|still|in the freezer))*|(?:it|they|that|those)(?:[’']s|[’']re| is| are)? (?:(?:too|so|very|way too|just too) \\p{L}+|costs? (?:too|so) much|${NEVER_DO} (?:sell|move)(?: (?:well|here))?)))(?=\\s*(?:[,.;!\\n]|$))`,
  "giu",
);
/** "Ribeye x, brisket 2 cs": a cross after a name takes it off. */
const CROSSED = /(?<=^|[,;\n]\s*)(\p{L}[\p{L}’'-]*(?: \p{L}[\p{L}’'-]*){0,2}) [x✗✘❌]\s*(?=[,;\n]|$)[,;]?/giu;
/** "Without garlic and a case of fries": the next amount starts the next thing. */
const NO_AND_A = /\b((?:with )?no|without|skip|minus) (\p{L}[\p{L}’'-]*(?: \p{L}[\p{L}’'-]*)?),? (?:and |plus )(?=(?:an?|one|two|three|four|five|six|ten|\d+) (?:cs|cases?|box(?:es)?|bags?|packs?)\b)/giu;
const ONE_THING = "\\p{L}[\\p{L}’'-]*(?: (?!(?:or|nor|and|no|not|just|only|for|this|please|pls|but|plus|also)\\b)\\p{L}[\\p{L}’'-]*){0,2}";
/** "No chicken, pork or lamb", "no ribeye, no fries": every one of them is out, whether or not it's listed here. */
const NO_LIST = new RegExp(`(?<=\\p{L}[\\s,]*[, ])(?:no|without|skip|minus) (?:the |any )?(${ONE_THING}(?:(?:,? (?:or|nor|and)(?: no)? |, ?(?:no )?)${ONE_THING})+)(?=\\s*(?:[.;!?\\n]|$|,? (?:please|pls|thanks?)\\b))`, "giu");
const MID_NO = /\s*,\s*(?:but )?(no|not|without|skip|minus) (?:the |any )?(\p{L}[\p{L}’'-]*(?: \p{L}[\p{L}’'-]*){0,2})\s*,\s*(?!(?:or|nor|no|not|and|either|also|neither|just|only|plus|thanks?|thx|ty|salamat|please|pls|from|for|by|on|to|at|in|with)\b)(?=[\p{L}\d])/giu;
/** "No porck" is no pork. Only after a no, where a slip would change what we may show. */
const NO_FOOD = /\b((?:no|not|non|without|w\/o|skip|hold|minus|avoid|allergic to|don[’']?t (?:want|eat|need)) (?:the |any |more )?)([a-z]{4,12})(?![\p{L}’'-])/giu;
const REFUSABLE = "pork chicken turkey shrimp shrimps shellfish seafood lobster peanut peanuts walnut walnuts almond almonds cashew cashews dairy cheese butter gluten wheat garlic onion onions mushroom mushrooms sesame coconut oxtail bacon sausage lamb goat duck".split(" ");
const HOW = "(?:(?:extra |very |really |a (?:bit|little) )?(?:thick|thin|small|big|large|lean|even)(?:er|ner)?|in(?:to)? |to |at |up\\b|down\\b|like |as |about |\\d|half|crosswise|against |with the grain|for )";
const CUT_HOW = new RegExp(`\\b(?:cut|slice|dice|cube|portion|chop) (?:all )?(?:the |my |our |that )?(\\p{L}[\\p{L}’'-]*(?: \\p{L}[\\p{L}’'-]*)??)(?= ${HOW})`, "giu");
/** "Cut the brisket, 3 ribeye", "take off brisket", "pause the brisket", "no need brisket". */
const STOP_IT = /(?<!\b(?:you|u|they|who|to|i|we|not|can|could) )\b(?:cut(?: out)? (?:the|all the|my|our)|take off(?: the)?|pause(?: the| my| our)?|no need(?: of| for)?(?: the)?|(?:(?:we[’']?re|we are|i[’']?m|i am) )?over ?stocked (?:on|with)(?: the)?) (\p{L}[\p{L}’'-]*(?: \p{L}[\p{L}’'-]*)?)(?=\s*(?:[,.;!?\n]|$|(?:please|pls|and|but|this|for now|from)\b))/giu;
/** "Tyson 3 cs - no Hormel - fries 2 cs": a dash after an amount ends a line of an order. "Brisket - 0" and "brisket - cancel" are one line each. */
const dashed = (text: string) => text.replace(/(?<=\bno \p{L}[\p{L}’'-]*(?: \p{L}[\p{L}’'-]*)?) [-–—] (?=\p{L}[^\n]*\d)/giu, "\n").replace(/(?<=^|\n| - )(\p{L}[\p{L}’' -]*?) \d+ ?(?:cs|cases?) [-–—] (?:cancel(?:led)?|skip|none|drop|scratch|not needed)(?: [-–—] |(?=\s*(?:[,.;\n]|$)))/giu, "no $1\n").replace(/(?<=\d ?(?:cs|cases?|box(?:es)?|bags?|packs?|lbs?)| not needed) +[-–—] +(?!(?:cancel|skip|none|not|out|drop|remove|scratch|stop|hold|nah|nope|x)\b)(?=\p{L})/giu, "\n");
/** "Brisket is out of the question", "brisket won't work". */
const NOT_WANTED = /(?<=^|[.,;!?\n]\s*|\s[-–—]\s*|\b(?:and|but) )(?:the )?(\p{L}[\p{L}’'-]*(?: \p{L}[\p{L}’'-]*)?) (?:(?:is|are) (?:out of the question|off the table)|(?:won[’']?t|will not|doesn[’']?t|don[’']?t) work(?: (?:for|with) (?:us|me))?|(?:is |are )?(?:not (?:needed|required)|un(?:needed|wanted))|(?:(?:is |are |was )?not|(?:is|are|was)n[’']?t) selling(?: (?:well|here|now|lately))?)(?=\s*(?:[,.;!?\n]|$))/giu;
/** A comma and then something else, not one more thing under the same no. */
const ENDS_NO = /^\s*,\s*(?!(?:or|nor|no|not|and|either|also|neither)\b)[\p{L}\d]/iu;
/** "No brisket this time" is a no to brisket, like "no brisket today". */
const THIS_TIME = /\b(no|not|without|skip|minus|hold|leave out|(?:don[’']?t|do not) (?:need|want|send)) (?:the |any )?(\p{L}[\p{L}\d’'&, -]{1,60}?),? (?:(?:for |on )?(?:this|dis) (?:time|round|order|one|week|month|trip|delivery|shipment|batch|go|run|visit)|(?:for )?(?:right )?now|for (?:today|tonight|the moment)|at the moment|today|tonight|this time around)(?=\s*(?:[,.;!?\n]|$|(?:please|pls|thanks?|and|but|just|only)\b))/giu;
const HELLO = "(?:(?:hi|hey|hello|ok|okay|oh|wait|no wait|oops|sorry|thanks)[ ,!.]+)*";
/** "Actually make it tenderloin", "sorry, I meant brisket": how a sentence starts, when nothing came before it. */
const ACTUALLY = new RegExp(`^\\s*${HELLO}(?:(?:actually|on second thought),?\\s+(?=(?:make (?:it|that)|i|we|can|could|give|let|send)\\b)|(?:wrong (?:cut|item|one|thing)[ ,.!]+)?(?:(?:sorry|oops|actually),? )?(?:i|we) meant (?:to (?:say|type|put) )?)`, "iu");
const MAKE_IT = new RegExp(`^\\s*${HELLO}(?:(?:just|please|pls|let[’']?s) )*make (?:it|that) (?=([\\p{L}\\d][^;\\n]*))`, "iu");
/** "But" says no only when a refusal follows it. These say how much, by when, or that they aren't sure yet. */
const BUT = /,?\s+but\s+(?=((?:(?:i|we)(?:[’']?d|[’']?ll)? (?:also |just |only |really |still |do |would |will )*(?:need|want|like|prefer|take)|(?:only|just|at least|at most|maybe|about|around|up to|no more than|under|not over) (?:need |want |for |\$)?(?:\d|an? |one|two|three|four|five|half)|not (?:until|till|before)|by |before |for (?:today|tonight|tomorrow|\p{L}+day|the \d)|asap|how |what |which |when |(?:i|we) can wait (?:til|till|until) |can (?:i|we|you) |could (?:i|we|you) |do you |(?:my|our|the) budget|on a budget|(?:i[’']?m|we[’']?re) on a budget|(?:i|we) (?:have|only have|[’']ve got) (?:a budget|\$)|\$?\d)(?![^.;!?\n]*\b(?:if|wanted|ordered|different|something|other|another)\b)[^.;!?\n]*))/giu;
const OUT_NOW = "(?: (?:of (?:it|them|that|those)|on (?:it|them|that)|again|now|already|here|today|rn|at the moment))*";
/** "2 cases of brisket, we're out": they've run out, so it's what they want. */
const WE_RAN_OUT = new RegExp(`[\\s]*[,;.–—-][\\s]*(?:(?:and|cause|cuz|coz|because|bc|since|as) )*we(?: are|[’']?re)? (?:(?:all|almost|nearly|completely|totally|about|just|already|running) )*(?:out|low)${OUT_NOW}(?=\\s*(?:[.!\\n]|$))|\\s+(?:cause|cuz|coz|because|bc|since) we(?: are|[’']?re)? (?:(?:all|almost|nearly|completely|totally|about|just|already|running) )*(?:out|low)${OUT_NOW}(?=\\s*(?:[.!\\n]|$))`, "giu");
const WE_RAN_OUT_FIRST = new RegExp(`^\\s*(?:(?:hi|hey|hello|ok|okay)[ ,!.]+)*we(?: are|[’']?re)? (?:(?:all|almost|nearly|completely|totally|about|just|already|running) )*(?:out|low)${OUT_NOW}\\s*[,;.!–—-]+\\s*(?:so )?(?=((?:can|could|need|we need|i need|send|please|pls|get|\\d)[^\\n]*))`, "iu");
/** "Leave out the kalbi from the strip loin": the dish goes and the cut stays. */
const FROM_THE = /\b(?:(?:leave|leaving|take|taking|keep|cut|remove|skip|hold|omit|drop)(?: (?:out|off))?|no|without) (?:the |any |that )?(\p{L}[\p{L}’'-]*(?: \p{L}[\p{L}’'-]*){0,2}?)(?: (?:recipe|dish|version|video|style))?(?: (?:out|off))? (?:from|of|off|on|with|for) (?:the |my |our |your )?(\p{L}[\p{L}’'-]*(?: \p{L}[\p{L}’'-]*)?)(?=\s*(?:[,.;!?\n]|$|(?:please|pls|thanks?)\b))/giu;
const NO_THEN_AMOUNT = /[\s,;]+(?:and |but )?(no|not|without|skip|minus) (\p{L}[\p{L}’'-]*(?: \p{L}[\p{L}’'-]*){0,2}?),? (?:and |plus )?(?=\d+ ?(?:(?:x|cs|cases?|box(?:es)?|bags?|packs?) ?(?:of )?)?(\p{L}[^,.;!?\n]*))/giu;
/** Ways of putting it that mean something shorter, said that way so the rest reads it. */
function tidy(said: string): string {
  // Nobody's word is a hundred letters long, and reading one is slow.
  let text = said.replace(/(\p{L}{100})\p{L}+/gu, "$1");
  // "Hi sorry to bug you but": the hello goes with the sorry.
  text = text.replace(/^\s*(?:(?:hi|hey|hello)[ ,!]+)+(?=sorry\b)/i, "");
  text = dashed(text);
  // "Brisket 3 cs / ribeye 2 cs / thx": a slash with room on both sides ends a line.
  if ((text.match(/ \/ /g) ?? []).length > 1 && /\d/.test(text)) text = text.replace(/ +\/ +/g, "\n");
  // "Tyson is out, Hormel is in" answers for each.
  if (/\bout\s*[,;.&]?\s*(?:and |but )?(?:the )?[\p{L}’-]+(?: [\p{L}’-]+)? (?:is |are |r )?in\s*(?:[.,;!\n]|$)|\bin\s*[,;.&]?\s*(?:and |but )?(?:the )?[\p{L}’-]+(?: [\p{L}’-]+)? (?:is |are |r )?out\s*(?:[.,;!\n]|$)/iu.test(text)) text = text.replace(/ \b(?:(?:is|are|r) )?(in|out)\b(?=\s*(?:[.,;!\n]|$|and\b|but\b))/giu, (_, way: string) => (/in/i.test(way) ? ": yes" : ": no"));
  const swapped = (all: string, want: string, out: string) => (names(want) && names(out) ? `swap ${out.replace(AMOUNTS, "").trim()} for ${want}` : all);
  text = text
    .replace(/\b(any|every)thing (?:else )?(?:(?:on|from|in) (?:the|your|ur) (?:list|menu|site|page|catalog)|(?:that )?(?:you|u|ya) (?:have|got|sell|carry))(?= (?:but|except|besides|bar|minus|other than)\b)/giu, "$1thing")
    .replace(BAR, (all: string, rest: string, at: number, whole: string) => (names(whole.slice(0, at)) || /\b(?:anything|everything|all|any|every|cuts?|brands?|list|menu)\b/i.test(whole.slice(0, at))) && pieces(rest).slice(0, 1).some(is("cut", "dish", "brand", "cab", "kind")) ? "except " : all)
    .replace(/\s*\u2260\s*/gu, " not ")
    // "Not sure if you have it but looking for tri tip" asks for tri-tip.
    .replace(/^(\s*(?:(?:hi|hey|hello)[ ,!]+)*)(?:(?:i[’']?m |we[’']?re )?not sure|idk|dunno|(?:i |we )?don[’']?t know) (?:if|whether) (?:you|u|ya|yall|y[’']all)(?: guys)? (?:have|carry|sell|stock|got|do|get|offer)(?: (?:it|this|that|these|them|any))?(?:,? but |,? so |[,.;] ?)(?=(\p{L}[^\n]*))/iu, (all: string, hi: string, rest: string) => (names(rest) && !refuses(rest) ? hi : all))
    // "Para" is "for", in Spanish and in Tagalog.
    .replace(/(?<![\p{L}])para(?: sa| el| la| los| las)? (?=\p{L}|\d)/giu, "for ")
    .replace(/(?<=\b(?:for|on|by|this) )(sabado|s[áa]bado|sabalu|viernes|biyernes|betnes|domingo|damenggo|lunes|martes|miyerkules|miercoles|miércoles|huwebes|jueves)(?![\p{L}])/giu, (day: string) => (/^s/i.test(day) ? "Saturday" : /^(?:v|b)/i.test(day) ? "Friday" : /^d/i.test(day) ? "Sunday" : /^l/i.test(day) ? "Monday" : /^mar/i.test(day) ? "Tuesday" : /^mi/i.test(day) ? "Wednesday" : "Thursday"))
    .replace(NO_LIST, (all: string, list: string) => {
      const each = list.split(/,? (?:or|nor|and)(?: no)? |, ?(?:no )?/i);
      // With an "or", or a "no" of its own each, there's one way to read it.
      const nos = (list.match(/(?:,|\b(?:or|nor|and)) ?no /gi) ?? []).length;
      if (!(/\b(?:or|nor)\b/i.test(list) || nos === each.length - 1)) return all;
      const known = each.every((w) => pieces(w).some(THING) || w.split(" ").some((word) => FOODS.has(single(word.toLowerCase()))));
      const rows = each.filter((w) => pieces(w).every(NAMED));
      const foods = each.filter((w) => !rows.includes(w));
      if (!known || foods.length === 0 || (nos === each.length - 1 && NEVER_ORDERED.test(fold(list)))) return all;
      return [rows, foods].filter((part) => part.length > 0).map((part) => `no ${part.join(" or ")}`).join(". ");
    })
    // "Short rib, T-bone, no tri tip, fries": in the middle of a list, a no covers its own item.
    .replace(MID_NO, (all: string, no: string, what: string, at: number, whole: string) => {
      const [front, next] = [whole.slice(0, at), whole.slice(at + all.length)];
      const [before, out] = [pieces(front).filter(THING), pieces(what).filter(THING)];
      const own = before.length > 0 && before.every((p) => is("cut", "dish", "brand", "cab", "kind", "steak", "beef", "roast")(p) && !out.some((q) => is("brand")(q) && is("kind")(p) && leads(p).includes(leads(q)[0] as string)));
      const on = pieces(next.split(/[,.;!?\n]/)[0] as string).filter(THING);
      return own && !refuses(front) && out.length > 0 && out.every((p) => is("cut", "dish", "brand", "cab", "kind", "other", "animal")(p)) && on.length > 0 && on.every((p) => is("cut", "dish", "brand", "cab", "kind", "other", "animal")(p)) && !/\b(?:or|nor)\b/i.test(next) ? `, ${no} ${what}. ` : all;
    })
    .replace(WHY_NOT, (all: string, why: string) => (names(why) || /\b(?:out|low|allerg\w*|alerg\w*|diet\w*|halaa?l|kosher|haram|vegan|vegetarian|celiac|muslim|jewish|religio\w*|lent|keto)\b/i.test(why) ? all : "."))
    .replace(CROSSED, (all: string, what: string, _at: number, whole: string) => (pieces(what).length > 0 && pieces(what).every((p) => NAMED(p) || is("kind")(p)) && names(whole.replace(all, " ")) ? `no ${what}. ` : all))
    .replace(/(?<=^|[\s,;])!(?=\p{L})/gu, "no ")
    // One row is a roast by name.
    .replace(/^(\s*(?:all |the |any )*(?:raw )?(?:beef|steaks?|(?:beef )?cuts?),? (?:no|not|without|minus|except|but no)) (?:the |any )?roasts?(?=\s*(?:$|[.!]|,? (?:please|pls|thanks?)\b))/iu, "$1 ribeye roast")
    .replace(NO_AND_A, (_all: string, no: string, what: string) => `${/^with no$/i.test(no) ? "no" : no} ${what}. `)
    .replace(/(?<=\p{L}) lang(?: po| muna)?(?=\s*(?:[.,;!?\n]|$))/giu, " only")
    // "Is there no more brisket?" asks for brisket.
    .replace(/^(\s*(?:(?:hi|hey|hello)[ ,!]+)*)(?:(?:is|are) there no (?:more )?|wala na(?:ng)? ba(?:ng)? (?:kayong )?)(?=\p{L}(?:(?! in(?:side)? )[^?\n])*\?)/iu, "$1do you have ")
    .replace(/^\s*(?:just |only )(?:the )?(cuts|brands)\s*$|^\s*(?:the )?(cuts|brands) only\s*$/i, "$1$2")
    .replace(NO_FOOD, (all: string, no: string, word: string) => (KNOWN.has(word.toLowerCase()) || isFood(word.toLowerCase()) || pieces(word).some((p) => !is("unknown", "kind")(p)) ? all : `${no}${REFUSABLE.find((food) => slips(word.toLowerCase(), food) === 1 || sound(word.toLowerCase()) === sound(food)) ?? word}`))
    // "Cut the ribeye thick" is how they want it. "Cut the brisket" is a no.
    .replace(CUT_HOW, (all: string, what: string) => (pieces(what).every(NAMED) ? `${what} cut` : all))
    .replace(STOP_IT, (all: string, what: string) => (pieces(what).length > 0 && pieces(what).every(NAMED) ? `no ${what}` : all))
    .replace(NOT_WANTED, (all: string, what: string) => (pieces(what).length > 0 && pieces(what).every(NAMED) ? `no ${what}.` : all))
    .replace(THIS_TIME, (all: string, no: string, what: string, at: number, whole: string) => (pieces(what).some(NAMED) && pieces(what).every((p) => NAMED(p) || JOINS(p) || is("and")(p) || /^(?:and|or|nor|the|any)$/.test(p.words.join(" "))) ? `${no} ${what}${ENDS_NO.test(whole.slice(at + all.length)) ? "." : ""}` : all))
    // "This time" closes the no, so what comes after its comma is what they want.
    .replace(/(?<=\p{L})\.\s*,\s*/gu, ". ")
    .replace(ACTUALLY, "")
    .replace(MAKE_IT, (all: string, rest: string) => (names(rest) ? "" : all))
    .replace(/(?:\b(?:i[’']?m|i am|we[’']?re|we are) )?\b(?:(?:not|still not) sure|unsure|don[’']?t know)(?: yet)?(?: of| about)? (?=how (?:much|many|big)\b|(?:what|which) sizes?\b|when\b|(?:the )?(?:amount|sizes?|quantity)\b)/giu, "")
    .replace(/(?:,| but|, but) not too (?:many|much)(?=\s*(?:[.,;!?\n]|$))/giu, "")
    // "Can we do 3 cases of brisket instead": what it replaces, they haven't said.
    .replace(/^(\s*(?:can|could) (?:i|we) (?:please )?(?:do|get|have) ([^,.;!?\n]{3,40})) instead(?=\s*(?:[.?!]|$))/iu, (all: string, front: string, what: string) => (names(what) && !refuses(what) ? front : all))
    .replace(BUT, (all: string, rest: string, at: number, whole: string) => (names(whole.slice(0, at)) && !refuses(whole.slice(0, at)) && !names(rest) && !refuses(rest) && !rest.split(/\s+/).some(sour) ? ", " : all))
    .replace(WE_RAN_OUT, (all: string, at: number, whole: string) => (names(whole.slice(0, at)) && !refuses(whole.slice(0, at)) ? "" : all))
    .replace(WE_RAN_OUT_FIRST, (all: string, rest: string) => (names(rest) ? "" : all))
    .replace(FROM_THE, (all: string, dish: string, cut: string) => {
      const [a, b] = [pieces(dish).filter((p) => !is("plain")(p)), pieces(cut)];
      return a.length === 1 && a.every(is("dish")) && b.length === 1 && b.every((p) => is("cut")(p) && leads(a[0] as Piece).includes(leads(p)[0] as string)) ? `${cut}, no ${dish}` : all;
    })
    // "10 ribeye no brisket 5 wings": the amount starts the next thing they want.
    .replace(NO_THEN_AMOUNT, (all: string, no: string, what: string, next: string, at: number, whole: string) => (names(whole.slice(0, at)) && pieces(what).every((p) => NAMED(p) || is("kind", "other", "animal")(p)) && !ALLERGEN.test(fold(what)) && pieces(next).slice(0, 1).some(is("cut", "dish", "brand", "cab", "kind")) ? `. ${no} ${what}. ` : all))
    .replace(/\b(?<!at |at the )stake(s?)\b/giu, "steak$1")
    .replace(/\b(need|want|get|have|send|order|gimme|got|for|us|me|and|n) sum (?=\p{L})/giu, "$1 some ")
    .replace(/(?<=\p{L}) 4 (?=(?:da|the|my|our|this|tomorrow|tmrw?|tonight|today|mon|tues?|wed|thu|fri|sat|sun)(?:\p{L}*)\b)/giu, " for ")
    .replace(/\b(for|at|on|to|in) da (?=\p{L})/giu, "$1 the ")
    .replace(/[\s,;.!-]*\b(?:(?:please|pls|plz|and|just) )*(?:don[’']?t|do not) be (?:too )?(?:late|long|slow)\b(?: (?:this time|again|please|pls|today))*(?=\s*(?:[.,;!?\n]|$))/giu, "")
    .replace(/,? ?\b(?:(fresh),? (?:and )?)?never (?:been )?frozen\b/giu, ", not frozen")
    .replace(new RegExp(`${FROM_START}(?:(?:you|u|ya|yall|y[’']all) (?:guys )?(?:have|got|carry|sell) no (?=[^,;.!?\\n]{3,50}\\?)|(?:why|how come)(?: is| are|[’']?s)?(?: there(?:[’']?s| is| are)?| you(?: guys)?(?: have| got| carry| sell)?)? no )(?!(?:one|response|reply|answer|delivery|call|email|more)\\b)`, "giu"), "do you have ")
    .replace(/\bexcept for (?=\p{L})/giu, "except ")
    .replace(/\b(?:leave|leaving) (?:off|out) ([^,.;!?\n]{3,40}?)(?: (?:this|for this) (?:time|week|round|order))?(?=\s*(?:[,.;!?\n]|$))/giu, "leave out $1")
    .replace(/\bbut (?:please|pls) (?=(?:do ?n[’']?t|do not|leave|skip|no|hold|exclude)\b)/giu, "but ")
    .replace(/\bbut do ?n(?:o|[’'])?t (?:include|add|send|put)\b/giu, ", no")
    .replace(/\bbut do not (?:include|add|send|put)\b/giu, ", no")
    // "Swap the Kraft for something else": the Kraft goes, and what comes instead is for them to say.
    .replace(/\b(?:swap|switch|trade)(?: out)? ((?:the |my |our )?\p{L}[\p{L}’'-]*(?: \p{L}[\p{L}’'-]*)?) (?:for|with) (?:something|anything|some other|another)(?: else| other)?(?: (?:brand|cut|kind|one))?(?=\s*(?:[,.;!?\n]|$))/giu, "no $1")
    .replace(/\b(?:we[’']?re|we r|we are|i[’']?m|im|i am) done with (?=\p{L})/giu, "no ")
    // "Out of space for brisket", "my other guy brings the brisket", "(x brisket)".
    .replace(/\b(?:(?:we[’']?re|we r|we are|i[’']?m|im|i am) )?(?:(?:all |totally )?out of|(?:have |got )?no(?: more)?|ran out of) (?:freezer |fridge |shelf |storage |cooler )?(?:space|room) (?:left )?for (?:any |more |the )*(?=\p{L})/giu, "no ")
    .replace(/\b(?:my|our|the) (?:other|usual|regular) (?:guy|supplier|vendor|distributor|driver|company|source) (?:already )?(?:brings?|has|does|handles?|covers?|carries|supplies|sends|got)(?: us| me)? (?:the |our |my |all the |all our )?([^,.;!?\n]{3,40})/giu, "no $1")
    .replace(/\((?:x|✗|✘|❌) ?(\p{L}[^()\n]{2,40})\)/giu, ", no $1, ")
    .replace(/[,;.] ?(?:and |but |so )?(?:what|which|any) other (?=(?:beef |milk |cheese )?(?:brands?|cuts?|steaks?|kinds?)\b)/giu, ". other ")
    // "We don't have any more brisket, can we get 3 cases": they've run out, and it's what they want.
    .replace(/\b(?:we|i) (?:do ?n[’']?t|do not) have (?:any ?more ([^,.;!?\n]{3,30}?)|(?:any )?([^,.;!?\n]{3,30}?) any ?more),? (?:and |so )?(?=(?:can|could|need|send|pls|please|we need|get)\b)/giu, "we ran out of $1$2, ")
    .replace(/\b(skip|no|without) ((?:the |any )?(?:holiday|kalbi|smoked|grilled|teppanyaki)) (?:stuff|version|one|ones|dish|style|recipe)\b/giu, "$1 $2")
    // "Ribeye roast, no holiday": the holiday episode of that cut.
    .replace(/(?<=\p{L}[^.;!?\n]*)\b(skip|no|not|without|w\/o|minus|leave out) (?:the |any )?(holiday|two[- ]bone|2[- ]bone)(?=\s*(?:[.,;!?\n]|$|(?:please|pls|thanks?)\b))/giu, (all: string, no: string, which: string, at: number, whole: string) => {
      const front = whole.slice(0, at);
      const cut = /holiday/i.test(which) ? (/tenderloin|filet/i.test(front) ? "holiday tenderloin" : /rib|roast/i.test(front) ? "holiday rib roast" : "") : /tomahawk/i.test(front) ? "two-bone tomahawk" : "";
      return cut ? `${no} ${cut}` : all;
    })
    // "Brisket, no smoke", "tomahawk without fire": how it's cooked, not what's in it.
    .replace(/\b(?:no|not|without|w\/o|skip|minus|never)(?: (?:the|any|over|on|in|with))* (smoke|smoking|smoker|(?:live |open )?(?:fire|flames?)|grill|grilling|charring|char|bbq|barbecue|roasting|searing|frying|braising|cooking|oven)(?=\s*(?:[.,;!?\n]|$|(?:please|pls|thanks?|just|only|and|or)\b))/giu, (_, how: string) => `not ${/smok/i.test(how) ? "smoked" : /cook|oven|roast|sear|fry|brais/i.test(how) ? "cooked" : "grilled"}`)
    .replace(/\b(?:leave|leaving) (?:out|off) (?=(?:the |any )?(?:smoked|grilled|cooked|roasted|seared|fried|braised|marinated|seasoned) \p{L})/giu, "skip ")
    .replace(/(?<=\p{L}[^.;!?\n]*)[,;. ]+(?:skip|no|without|minus|hold|leave out)(?: the| any) (smoked|grilled|cooked)(?: (?:ones?|kind|type|version))?(?=\s*(?:[.,;!?\n]|$))/giu, ", not $1")
    .replace(/\b(no|without|skip)((?: the| any)?) hot dog(s?)\b/giu, "$1$2 hotdog$3")
    .replace(/\b((?:all|every|any|other)(?! beef cuts)(?: \p{L}+)? (?:milk|cheese|sausages?|cuts?|brands?|steaks?|beef|hot dogs?|meats?)),? but not (?=\p{L})/giu, "$1 except ")
    .replace(/(\bonly\b[^.;!?\n]*?|\bjust\b[^.;!?\n]*?)[\s,;.-]+(?:and )?(?:no other|not any other|nothing else)(?: (?:cuts?|steaks?|brands?|meats?|beef|items?|stuff|kinds?))?(?=\s*(?:[.,;!?\n]|$))/giu, "$1")
    .replace(SWAP_IN, (all: string, a: string, b: string, c: string, out: string) => swapped(all, a ?? b ?? c, out))
    .replace(SWAP_WITH, (all: string, out: string, want: string) => swapped(all, want, out))
    .replace(JUST_ONE, oneKind);
  return text
    .replace(/\s+(?:--+|[–—])\s*(?=(?:(?:absolutely|definitely|but|and|please|pls) )*(?:no|not|without|skip)\b)/giu, ", ")
    .replace(/(?<=^|[.,;!?\n]\s*|\b(?:and|but|so|hi|hey|hello|ok|thanks|please|pls|just|actually|let[’']?s|now|you can|u can) )forget (?:about )?(?=(?:(?:the|that|those|my|our|any) )?\p{L})/giu, "skip ")
    .replace(SIGNED, (name: string) => (pieces(name).every((p) => !THING(p) || is("unknown")(p)) ? "" : name))
    .replace(/\b((?:instead of|rather than|not|no|skip|without) (?:the|my|our)) (?:usual|regular) (?=\p{L})/giu, "$1 ")
    .replace(/(?<=\p{L}),? (?:tho|though)(?=\s*(?:[,.;!?\n]|$))/giu, "")
    .replace(/\b(it[’']?s|this is|i[’']?m) (\p{L}+) w\/ ?(?=\p{L})/giu, "$1 $2 with ")
    .replace(/(?<=^|[,.;!?\n]\s*|\b(?:hi|hey|hello|adai|morning|afternoon|evening)[ ,!]+)(?:it[’']?s|this is|i[’']?m) (?:the )?chef \p{L}+(?=\s*(?:[-–—,.;:!?\n]))/giu, "")
    .replace(/\b((?:all|every|any)(?: of)?(?: the| your)?)(?: beef)? (cuts?|brands?|steaks?),? but not (?=\p{L})/giu, "$1 $2 except ")
    .replace(NOBODY, "no ")
    // "Besides brisket we also need ribeye" wants both.
    .replace(/^(\s*(?:(?:hi|hey|hello)[ ,!]+)*)besides ([^.;!?\n]{3,40}?),? (?:we|i)(?:[’']d)? (?:also )?(?:need|want|will take|would like|like|order) ([^.;!?\n]{3,60}?)(?: too| also| as well)?(?=\s*(?:[.;!?\n]|$))/iu, (all: string, hi: string, one: string, two: string) => (names(one) && names(two) ? `${hi}${one} and ${two}` : all))
    .replace(/^\s*(?:(?:hi|hey|hello)[ ,!]+)*besides ([^.;!?\n]{3,40}?),? what (?:else )?(?:do |can |have )?(?:you|u) (?:guys )?(?:have|got|carry|sell|offer|stock)\s*(?:[?.!,]+\s*(?:(?:please|pls|plz|thanks|thank you|thx|tnx|ty|hi|hello|hey)[\s!.]*)*)?$/iu, (all: string, one: string) => (names(one) ? `everything except ${one}` : all))
    .replace(/(?<=\p{L}) (?:exclude|excludes|excluded) (?=\p{L})/giu, " except ")
    // "Got brisket, wanted ribeye" is a wrong delivery, the same as "you sent brisket".
    .replace(/^(\s*(?:(?:hi|hey|hello)[ ,!]+)*)(?:we |i )?(?:got|received) ([^.;!?\n]{3,40}?)[\s,]+(?:but )?(?:we |i )?(?:wanted|ordered|asked for) (?=\p{L}|\d)/iu, (all: string, hi: string, one: string) => (names(one) ? `${hi}you sent ${one}, we ordered ` : all))
    // "Any other cut than brisket"
    .replace(/\b(?:(?:any|some) )?(?:other|another) ((?:beef )?(?:cuts?|steaks?|brands?)) (?:than|then|besides) (?=\p{L})/giu, "any $1 except ")
    // "Ribeye, no brisket, plus tri tip": the plus starts something they want.
    .replace(/([\s,;] ?(?:but )?(?:no|not|without|skip|hold the) [^,.;!?\n]{3,40}?)(?:, ?| )(?:and )?(?:plus|also)(?: also)? ([^.;!?\n]{3,})/giu, (all: string, no: string, more: string, at: number, whole: string) => (names(more) && names(whole.slice(0, at)) ? `${no}. ${more}` : all))
    // "No subs for Tumon Cafe" says who it's for, not what.
    .replace(/[\s,;.]+no (?:subs?|substitut\w*|swaps?) (for [^.;!?\n]+)/giu, (all: string, whom: string) => (names(whom) ? all : ` ${whom}`))
    .replace(/(?<=\p{L}),? but (only|just) (?=\p{L})/giu, " $1 ")
    .replace(/\b(no \p{L}[\p{L}’ -]{2,30}?) (?:anymore|any more|any longer)(?=\s*(?:[.,;!?\n]|$))/giu, "$1")
    // "No Tyson - 2 cs brisket": the dash is where the order starts.
    .replace(/^(\s*(?:(?:hi|hey|hello|please|pls|ok|okay|yo|adai|morning|afternoon|evening|thanks|thank you|tnx|thx|sorry)[ ,!]+)*(?:no|skip|without|minus|hold the) (?:[\p{L}’' ]|(?<=\p{L})-(?=\p{L})){2,40}?) [-–—] (?=\d)/iu, "$1, ")
    .replace(/\b(?:we|i)(?:[’']ve| have)? (?:stopped|quit|are done|[’']re done) (?:using|buying|ordering|carrying|selling|serving|doing|getting) (?=\p{L})/giu, "no ")
    .replace(/(?<=^|[.,;!?\n]\s*|\b(?:and|but|we[’']?re|we are|i[’']?m|hi|hey|hello|please|pls|ok|okay|yo|adai|morning|afternoon|evening|thanks|thank you|tnx|thx|sorry) )not (?:doing|ordering|buying|getting|using|carrying|selling|serving) (\p{L}[\p{L}’ -]{2,30}?) (?:anymore|any more|this time|this week|today|right now)\b/giu, "no $1")
    .replace(/\bhold off on (?=\p{L})/giu, "skip ")
    .replace(/(?<=^|[.,;!?\n]\s*|\b(?:and|but|so|hi|hey|hello|please|pls|ok|okay|yo|adai|morning|afternoon|evening|thanks|thank you|tnx|thx|sorry) )(?:we|i) (?:don[’']?t|do not|no longer) (?:carry|sell|use|serve|stock|eat|do) (\p{L}[\p{L}’ -]{2,30}?)(?= ?(?:[.,;!?\n]|$))(?! ?yet)/giu, "no $1")
    .replace(/\b(?:cut|take|remove|drop) (?:the )?(\p{L}[\p{L}’ -]{2,30}?) (?:from|off|out of|off of) (?:my|our|the|that) (?:last |previous |standing |usual )?(?:order|list|ticket|invoice)\b/giu, "no $1")
    .replace(/^\s*(?:(?:hi|hey|hello|ok|thanks|please)[ ,!]+)*except(?: for)? ([^,.;!?\n]{3,30}?),? (?:i|we)(?:[’']?ll)? (?:need|want|take) ((?:every|all|any)(?: of)?(?: the| your)? (?:cuts?|brands?|steaks?))\b/iu, "$2 except $1")
    .replace(/\b(?:please |pls )?(?:ignore|disregard|forget|scratch) (?:my|the|that|our) (?:last|previous|other|earlier|first) (?:text|message|msg|email|one|order|list)\b[\s,.;:!-]*/giu, "")
    .replace(/\b(?:so )?sorry (?:for|about) (?:the )?(?:texting|messaging|calling|bothering|ordering|emailing|writing|asking|the bother|the trouble|the confusion)(?: (?:you|this|so|too|very|late|early|again|last|minute|tonight|today))*(?=\s*(?:[-–—.,;:!?\n]|$))[\s,.;:!-]*/giu, "")
    .replace(/\b(skip (?:the )?[\p{L}’-]+(?: [\p{L}’-]+)?) (?:until|till?|’til) (?:i|we) (?:call|text|say|know|ask|order)[^.,;!?\n]*/giu, "$1")
    .replace(/(?:[,.;]|\band\b)?\s*(?:everything|anything|the rest|all the rest) (?:else )?can wait(?=\s*(?:[.,;!?\n]|$))/giu, "")
    .replace(/\b(?:sorry,? )?i[’']?m new (?:here|to this|at this)\b[\s,.;:!-]*/giu, "")
    .replace(/\b(?:i |we )?meant (?:to (?:say|type|put) )?(?=\d)/giu, "")
    .replace(/(\b\d+ (?:cs|cases?|boxe?s?) (?:of )?\p{L}[\p{L}’ -]{2,28}?),? not \d+(?: (?:cs|cases?|boxe?s?))?(?=\s*(?:[.,;!?\n]|$))/giu, "$1")
    .replace(/\b(?:so |very )?sorry (?:to|for) (?:bug|bother|bugging|bothering|keep|trouble|pester)(?:ing)? (?:you|u)(?: guys)?(?: (?:again|so late|so early|this late|today|tonight))*(?=\s*(?:[-–—.,;:!?\n]|$|but\b))[\s,.;:!-]*|\bmy bad (?:for|about|on) (?:the |my |this )?(?:delay|late(?:ness)?|wait|mix ?up|confusion|short notice)\b[\w ]*?(?=\s*(?:[-–—.,;:!?\n]|$))[\s,.;:!-]*/giu, "")
    .replace(WRONG_NUMBER, "")
    .replace(HANDOVER, (note: string, at: number, all: string) => (!names(note) && names(all.slice(0, at) + all.slice(at + note.length)) ? "" : note));
}
/** Foods people can't have. Said on their own beside a food, "no milk" may be about what's in it. */
const CANT_HAVE = /\b(?:milk|dairy|gatas|cheese|cream|butter|eggs?|nuts?|peanuts?|almonds?|walnuts?|pecans?|cashews?|soy\w*|wheat|gluten|flour|fish\w*|seafood|shellfish|sesame|msg|sugar|salt|mustard|coconut|honey|gelatin|lard|alcohol|wine|corn)\b/;
/** Never something you'd order by the case, so it's always about what's in the food. */
const SAUCES = /^(?:.* )?(?:aioli|sauce|sauces|gravy|dressing|pesto|glaze|rub|marinade|seasoning|spices|herbs)$/i;
const NEVER_ORDERED = /\b(?:dairy|nuts?|peanuts?|almonds?|walnuts?|pecans?|cashews?|soy\w*|wheat|gluten|flour|shellfish|sesame|msg|sugar|salt|gelatin|lard|alcohol)\b/;
const DIET_WORDS = /\b(?:allerg\w*|alerg\w*|diet\w*|halaa?l|kosher|haram|vegan|vegetarian|celiac|coeliac|keto|intoleran\w*|free|religio\w*|lent|muslim|jewish|contains?|safe|ca ?n[’']?t (?:eat|have)|cannot (?:eat|have)|(?:does|do)(?:n[’']?t| not) eat|inside|in (?:it|them|that))\b/i;
const FOR_NOW = "(?: (?:this (?:time|week|month|order|round)|today|tonight|for now|right now|for this order|at the moment|needed))";
const SKIPPED = new RegExp(
  `(?:\\s*[,.;!\\n]\\s*|\\s+)(?:(?:and|but|also|please|pls|just) )*(no|not(?= (?:chicken|pork|turkey|lamb|bacon|ham|spam)\\b)|skip|without|w/o|hold|minus|leave out|(?:i |we )?(?:do ?n[’']?t|do not) (?:need|want|send)) (?:the |any |more )*([\\p{L}’'-]+(?: (?!(?:or|and|nor|this|today|tonight|for|right|at|needed|please|pls|no)\\b)[\\p{L}’'-]+)?(?:(?: (?:or|and|nor)(?: no)? |,? no | ?& ?)[\\p{L}’'-]+(?: (?!(?:or|and|nor|this|today|tonight|for|right|at|needed|please|pls|no)\\b)[\\p{L}’'-]+)?)*)(${FOR_NOW})?(?:,? (?:please|pls|thanks?|ty))?(?=\\s*(?:[,.;!?\\n]|$))`,
  "giu",
);
/** Nobody asks whether there's seafood in a raw steak, so "steak, no fish" is about what to send. */
const SEA = /^(?:(?:any |fresh |frozen )?(?:fish|seafood|shellfish|shrimps?|prawns?|crabs?|lobsters?|clams?|oysters?|mussels?|squid|salmon|tuna|or|and|nor|no|,|&)\s*)+$/;
const SEAFOOD = /\b(?:fish|seafood|shellfish|shrimps?|prawns?|crabs?|lobsters?|clams?|oysters?|mussels?|squid)\b/g;
const NO_FIRST = /^\s*(?:no|skip|not) (?:the |any )?(\p{L}[\p{L}’'-]*(?: (?:or |and )?\p{L}[\p{L}’'-]*)?)\s*(?:[,.;:!–—-]+\s*(?:but |i |we )?(?:just|only|need|want|send|give (?:me|us)|looking for|(?=\d))|\s+(?:but |i |we )?(?:just|only))\s*(\S.*)$/iu;
/** "2 cs ribeye, 3 cs brisket, no chicken", "Tyson wings, skip the fries": what they do want stays, and the food they don't is only named. */
function skipped(said: string): { rest: string; gone: string; doubt: string[] } | undefined {
  // "No seafood, just steak" is "steak, no seafood".
  const text = said.replace(NO_FIRST, (all: string, what: string, rest: string) => (names(rest) && !refuses(rest) && (SEA.test(fold(what)) || !CANT_HAVE.test(fold(what))) ? `${rest.replace(/[\s.!,]+$/, "")}, no ${what}` : all));
  if (DIET_WORDS.test(text) || /\?/.test(text)) return;
  for (const m of text.matchAll(SKIPPED)) {
    const [all, no = "", what = "", now] = m;
    const front = text.slice(0, m.index);
    const rest = `${front}${text.slice(m.index + all.length)}`;
    const about = pieces(rest).filter(THING);
    const foods = pieces(what).filter((p) => !JOINS(p) && !is("and")(p) && !/^(?:no|nor)$/.test(p.words.join()));
    const word = fold(what);
    if (!names(front) || foods.length === 0 || !foods.some((p) => !is("unknown")(p) || p.words.every((w) => FOODS.has(single(w)) || isFood(w) || SAUCES.test(w))) || !foods.every((p, i) => (is("unknown")(p) && foods[i + 1] && is("other", "kind", "animal")(foods[i + 1] as Piece) && !p.words.some((w) => sour(w) || COMMON.has(w))) || is("kind", "other", "animal")(p) || (is("unknown")(p) && p.words.every((w) => FOODS.has(single(w)) || isFood(w) || SAUCES.test(w))) || (is("spec", "plain")(p) && SAUCES.test(what)))) continue;
    // What else is in the order needn't be listed here: "2 cs brisket and 1 case oxtail, no chicken".
    if (!about.some(is("cut", "brand", "cab", "kind", "steak", "beef", "roast")) || !about.every(is("cut", "brand", "cab", "kind", "other", "animal", "steak", "beef", "roast"))) continue;
    // "2 cs hot dogs, no pork" may be about what's in the hot dogs.
    const makers = about.flatMap((p) => (is("brand", "kind")(p) ? leads(p) : []));
    const theirs = [...foods.flatMap(leads), ...MAY_HOLD.flatMap(([food, brands]) => (food.test(word) ? brands : []))];
    /** Brands in the order that may have the refused food in them. They aren't listed, and the rest of the order still is. */
    const doubt = makers.filter((id) => theirs.includes(id));
    const ordered = now !== undefined || /^(?:skip|leave|.*(?:need|send)$)/i.test(no);
    const amounts = /\d ?(?:x|cs|cases?|box(?:es)?|bags?|packs?|lbs?|pounds?|pcs?)\b|\b\d+ (?=\p{L})/iu.test(front);
    const sea = SEA.test(word);
    if (sea) doubt.push(...makers);
    if (!sea && (NEVER_ORDERED.test(word) || (CANT_HAVE.test(word) && !ordered && !(amounts && makers.length === 0)))) continue;
    if (!ordered && /\b(?:pork|pig|bab[ou]y|babui|garlic|onions?|mushrooms?)\b/.test(word)) doubt.push(...makers);
    if (doubt.length > 0 && !about.some((p) => is("cut", "brand", "cab", "kind")(p) && !leads(p).some((id) => doubt.includes(id)))) continue;
    return { doubt, rest, gone: what.replace(/(?: (?:or|and|nor)(?: no)? |,? no | ?& ?)/giu, ", ") };
  }
}
/** Something about how it's seasoned or cooked. No list here is sure of that, so no episode is offered beside it. */
const TASTE = /\b(?:gravy|sauce|spic|hot\b|season|marinat|marinade|salt|sweet|sour|smok|pepper|cured|cook|grill|fried|bread|batter|crisp|crunch|flavou?r|mild|glaze|garlic|charred|greasy|oily|rich)/i;
interface Aside {
  text: string;
  typed: Typed;
  /** What they said about how it comes, in their words. The page says it can't tell. */
  part?: string;
  /** Something they turned down that has no row here. */
  gone?: string;
  /** What they said can wait, in their words. */
  later?: string[];
}
/**
 * "Brisket but not spicy", "brisket, no oxtail", "Hormel except spam": the no is about something this page never lists,
 * so it's set aside and the rest is read on its own. Only when the whole sentence had no answer, and never for what someone can't eat.
 */
function setAside(said: string): Aside {
  let text = oneOut(tidy(said))
    .replace(/(?<![\p{L}])(?:x|[’'])?cept(?= )/giu, "except")
    .replace(/\bnot (?:the )?(?:ones?|kinds?|stuff) (?:from|by|made by) (?=\S)/gi, "not ")
    .replace(/\b(?:not|no) (?:the )?(?:ones?|kinds?) (?:with (?:the |a |any )?bones?(?: in)?|on the bone)(?![\p{L}])/giu, "boneless")
    .replace(APOLOGY, "")
    .replace(NOTE, (note: string, at: number, all: string) => (!names(note) && !/\b(?:no|not|off|out|cancel|stop|don[’']?t|never)\b/i.test(note) && names(all.slice(0, at) + all.slice(at + note.length)) ? "" : note));
  if (!/[\p{L}\p{N}]/u.test(text)) text = said;
  let part: string | undefined;
  text = text.replace(NOT_SIZE, (all: string, size: string, not: string) => {
    // "Brisket 115 not 140" is about the price they were told.
    if (!/[\p{L}/%"”″#]/u.test(size + not.replace(/^[^\d]*/, ""))) return all;
    part = `${size}${not}`.trim();
    return size;
  });
  const list = answered(spelled(text));
  if (list === false) {
    const typed = reads(text);
    return { text, typed: { ...typed, no: true, doubt: new Set([...typed.doubt, ...typed.pieces.flatMap(leads)]) } };
  }
  text = ends(list ?? text).replace(TOO_MUCH, (all: string, first: string, second: string, rest: string) => (names(first) && names(second) ? `${second}${rest.replace(/[\s.!]+$/, "")}. no ${first}` : all));
  // "Brisket next month, ribeye now": the brisket is for another day, so only the ribeye is listed.
  const waits = putOff(plain(text));
  if (waits.length > 0) {
    let now = text;
    for (const piece of waits) {
      const at = now.toLowerCase().indexOf(piece);
      if (at >= 0) now = `${now.slice(0, at)} ${now.slice(at + piece.length)}`;
    }
    const typed = reads(now);
    const later = waits.flatMap((piece) => pieces(piece).flatMap(leads));
    const asked = typed.wants.flatMap((w) => [...w.named, ...w.closest]);
    if (later.length > 0 && !typed.no && typed.strange.length === 0 && asked.length > 0) return { text: now, typed: { ...typed, out: new Set([...typed.out, ...later]) }, part, later: waits };
  }
  text = text.replace(new RegExp(`\\bno (${SIZE}) ([\\p{L}][\\p{L} -]*?),? (?:just|only) (?:the )?(${SIZE})(?: ones?)?`, "iu"), (all: string, size: string, what: string, other: string) => {
    if (!pieces(what).every(NAMED)) return all;
    part = `no ${size}`;
    return `${what} ${other}`;
  });
  const order = skipped(text);
  if (order) {
    const typed = reads(order.rest);
    if (!typed.no && typed.strange.length === 0) return { text: order.rest, typed: { ...typed, cooking: true, out: new Set([...typed.out, ...order.doubt]) }, part, gone: order.gone };
  }
  const whole = reads(text);
  if (!whole.no && whole.strange.length === 0) return { text, typed: whole, part };
  const packed: string[] = [];
  const bare = text.replace(PACKING, (_, what: string) => {
    packed.push(...what.split(/(?:, | )?(?:\b(?:or|and|no)\b ?|& )+/i).filter(Boolean));
    return "";
  });
  if (packed.length > 0 && names(bare)) {
    const typed = reads(bare);
    if (!typed.no && typed.strange.length === 0) return { text: bare, typed, part, gone: [...new Set(packed)].join(", ") };
  }
  for (const m of text.matchAll(APART)) {
    const what = m[2] as string;
    const front = text.slice(0, m.index);
    const rest = `${front}${text.slice(m.index + m[0].length)}`;
    const about = pieces(front).filter(THING);
    const refused = pieces(what);
    if (about.length === 0 || refused.length === 0) continue;
    const maker = about.at(-1) as Piece;
    const some = /\b(?:except|besides|but not)\b/i.test(m[1] as string) && maker.is.is === "brand" && refused.every(is("kind")) && KINDS.filter((k) => maker.is.is === "brand" && k.brands.includes(maker.is.id)).length > 1;
    const described = ONLY_DESCRIBED.test(what);
    const food = !described && refused.length === 1 && about.every(NAMED) && (ELSEWHERE.test(what) || (about.every(is("cut")) && refused.every(is("other", "animal")) && !ALLERGEN.test(fold(what))));
    if (!some && !described && !food) continue;
    const left = reads(rest);
    if (left.no || left.strange.length > 0) continue;
    const said = (m[1] as string).replace(/^(?:but|and|just|only)\s+/i, "");
    return food ? { text: rest, typed: { ...left, cooking: true }, part, gone: what } : { text: rest, typed: { ...left, cooking: left.cooking || TASTE.test(said) }, part: said };
  }
  return { text, typed: whole, part };
}
/** What they typed, with anything this page can't answer set to one side. Every page reads it here, so the rows, the picked item and the message agree. */
export function read(text: string): Typed {
  return checked({ ...setAside(text).typed, raw: text.trim() }, text);
}
/** Everything a row says for itself, and whose beef it is. "Beef" stays out: "no beef, just brisket" is about the rest of it. */
const printed = (item: Item) => (item.kind === "cut" ? `${item.name}, Certified Angus` : item.kind === "episode" ? `${item.name}, ${inside(item.watch)}` : item.name);
const inside = (watch: string) => {
  const facts = EPISODE_FACTS[watch.split("=")[1] ?? ""];
  return facts ? `${facts.how} ${facts.foods}` : "";
};
const PICTURES: Record<string, string> = site.imagery.stills;
/** A dish link, with what goes in it. The first one is the dish in the row's picture, so what the picture shows counts too. */
const DISH_SAYS = CUTS.flatMap((cut) => cut.dishes.map((d, i) => ({ of: cut, name: d.name, says: `${d.name}, ${d.short ?? ""}, ${inside(d.watch)}, ${i === 0 ? (PICTURES[`row-${cut.id}`] ?? "").replace(/\bcut\b/g, "") : ""}` })));
/** Four ways of writing a no that the shared check misplaces, put plainly for it: "brisket's not for us", "brisket? no ribeye? yes", "brisket: skip ribeye: 2 cs" and "brisket x ribeye ✓". */
const forCheck = (said: string) =>
  dashed(said)
    .replace(NOT_WANTED, (all: string, what: string) => (/need|want|requir/i.test(all) && pieces(what).every(NAMED) ? `no ${what}.` : all))
    .replace(/(?:[’']?s| is| are)? not for (?:us|me)(?=\s*(?:[.,;!]|$))/giu, " no")
    .replace(/(?<=\p{L})\? ?(no|nope|yes) (?=[^?.,;!\n]{3,40}\? ?(?:no|nope|yes)\b)/giu, (_, says: string) => (/yes/i.test(says) ? ". " : " no. "))
    .replace(/(:\s*(?:skip|no|cancel)) (?=[^.,;:!?\n]{3,40}:\s*\d)/giu, "$1. ")
    .replace(/(?<=\p{L}) x (?=\p{L}[^,.;\n]{2,40}[\u2713\u2714\u2705])/giu, " no. ");
/** The last check. Whatever the search made of it, a row, dish or picture that says everything they said no to stays off the page. It only takes away. */
function checked(typed: Typed, text: string, rows: Item[] = CUTS): Typed {
  const said = forCheck(text);
  const out = ITEMS.filter((item) => refusedIn(said, printed(item))).map((item) => item.id);
  const undish = DISH_SAYS.filter((d) => rows.includes(d.of) && !typed.out.has(d.of.id) && !out.includes(d.of.id) && refusedIn(said, d.says)).map((d) => d.name);
  return out.length + undish.length === 0 ? typed : { ...typed, out: new Set([...typed.out, ...out]), undish: new Set([...typed.undish, ...undish]) };
}

const DISHES = CUTS.flatMap((c) => c.dishes);
/** How an episode cooks it. "Cooked" and "seasoned" are all of them. */
const made = (watch: string) => (EPISODE_FACTS[watch.split("=")[1] ?? ""]?.how ?? "").split(" ").filter((how) => !/^(?:cooked|seasoned)$/.test(how));
function reads(text: string): Typed {
  // "Kalbi plates" are a dish, not something to eat it off. "Opening Jan 15" is their news, not a question about our hours.
  const typed = pieces(text).map((p, i, list): Piece => (/^plates?$/.test(p.words.join()) && list[i - 1] && is("dish", "use", "kind", "cut")(list[i - 1] as Piece) ? { ...p, is: { is: "plain" } } : p)).map((p, i, list): Piece => (p.words.join() === "opening" && (/^(?:grand|soft|for|our|were|we are|im)$/.test(list[i - 1]?.words.join(" ") ?? "") || (list[i + 1] && (is("date", "number")(list[i + 1] as Piece) || /^(?:in|on|by|next|this|soon|a|our|up|day|week|party)$/.test((list[i + 1] as Piece).words.join(" "))))) ? { ...p, is: { is: "plain" } } : p));
  const second = secondChoice(typed.map(settled));
  const all = second.list;
  const passed = passedOn(all, text);
  const turned = ruledOut(all, passed, text);
  const { out: ruled, by } = turned;
  const lost = turned.lost || passed.lost;
  second.read.forEach((p) => by.add(p));
  // "Strip loin, not kalbi" is about the dish. They still want the cut.
  const undish = new Set<string>();
  const dishOnly = new Set<Piece>();
  for (const p of ruled) {
    if (p.is.is !== "dish") continue;
    const cuts = all.filter((q) => q.is.is === "cut" && !ruled.has(q) && p.is.is === "dish" && q.is.ids.some((id) => p.is.is === "dish" && p.is.ids.includes(id)));
    // "No loco moco" on its own leaves the patties. "No burgers" and "no smoked brisket" mean the beef as well.
    if (cuts.length === 0) {
      if (!isRecipe(p)) continue;
      dishOnly.add(p);
      dishesCalled(p, p.is.ids).forEach((name) => undish.add(name));
      continue;
    }
    dishOnly.add(p);
    dishesCalled(p, cuts.flatMap((q) => ("ids" in q.is && q.is.ids) || [])).forEach((name) => undish.add(name));
    // "Leave out smoked brisket" is every episode that smokes it, whatever the dish is called.
    for (const word of p.words.flatMap((w) => w.split(" "))) DISHES.filter((d) => made(d.watch).includes(word)).forEach((d) => undish.add(d.name));
  }
  // "No Pauls milk, just California Sunshine": the milk is Pauls', and no other milk is turned down with it.
  const makersOwn = new Set<Piece>();
  all.forEach((p, i) => {
    const maker = all.slice(0, i).reverse().find((q) => !is("spec", "kind", "other")(q));
    if (ruled.has(p) && is("kind", "other")(p) && maker && ruled.has(maker) && is("brand")(maker)) makersOwn.add(p);
  });
  const out = new Set([...ruled].filter((p) => !dishOnly.has(p) && !makersOwn.has(p)).flatMap(leads));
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
  // "Kraft only: cheese, milk": the "only" covers every line under it.
  const heads = /^\s*(?:only )?[^:,]*?(?: only)?\s*:/i.exec(text)?.[0] ?? "";
  const madeBy = /\bonly\b/i.test(heads) ? all.filter((p) => p.at < heads.length).flatMap((p) => (p.is.is === "brand" ? [p.is.id] : p.is.is === "cab" ? ["cab"] : [])) : [];
  // "Ribeye roast, no ribeye" still wants the roast.
  const first = (p: Piece) => (p.is.is === "cut" || p.is.is === "dish" ? p.is.ids?.[0] : undefined);
  const unwanted = new Set([...ruled].filter((p) => !dishOnly.has(p)).map(first));
  const against = (kind: Sense["is"]) => [...ruled].some(is(kind));
  // "No steak, do you have a tomahawk?" and "no beef, just brisket" ask for the thing they turned down.
  const same = (id: string) => against("beef") || (against("steak") && /^(?:t-bone|tomahawk|ribeye)$/.test(id)) || (against("roast") && id === "rib-roast");
  let clash = unwanted.has("ribeye") ? (["tomahawk", "rib-roast"] as const).find((id) => !unwanted.has(id) && list.map(first).includes(id)) : undefined;
  for (const id of list.map(first)) if (id && !unwanted.has(id) && !same(id) && !(unwanted.has("ribeye") && RIBEYES.includes(id))) out.delete(id);
  // A no beats a yes. Whatever a "no" names stays out, whichever part of the sentence asks for it again.
  if (refuses(text)) for (const p of all) if (is("brand", "cut")(p) && !by.has(p) && NO_TO.test(calm(text).slice(0, p.at))) told.add(leads(p)[0] as string);
  told.forEach((id) => out.add(id));
  if (madeBy.length > 0) BRANDS.forEach((b) => madeBy.includes(b.id) || out.add(b.id));
  // Lasagna is cooked, whatever else it is.
  if (uncooked(text)) out.add("lasagna");
  EPISODES.filter((e) => e.shows.some((id) => out.has(id))).forEach((e) => out.add(e.id));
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
  const boneless = all.some(offBone);
  if (boneless && !all.some(onBone)) {
    // "Boneless ribeye and T-bone" says it of the ribeye. "Ribeye and T-bone, no bones" says it of both.
    const about = (p: Piece) => {
      const at = all.indexOf(p);
      return [all[at + 1], all[at - 1]].find((q) => q !== undefined && THING(q));
    };
    const every = NO_BONES.test(plain(text));
    const owners = all.filter(offBone).map(about);
    const asked = (id: string) => list.filter((p) => first(p) === id);
    for (const id of [...BONE_IN, "short-rib"]) {
      const names = asked(id);
      // Short ribs come both ways, so asked for by name they stay, with a word to sales.
      if (names.length > 0 && (id === "short-rib" || (!every && owners.every((q) => q !== undefined && !names.includes(q))))) continue;
      out.add(id);
      if (names.length > 0) told.add(id);
    }
  }
  /** A cut left out beside one they do want: "ribeye, no roast please". They know what they're after, so nothing close is added. */
  const exact = NO_SWAPS.test(text) || sole.some(is("cut", "brand")) || (list.some(is("cut")) && [...ruled].some(is("cut", "steak", "roast")));
  /** Something an episode may cook with. "No Tyson chicken" is about a brand. */
  const cooking = all.some((p) => is("claim")(p) && /salt|sodium|sugar/.test(p.words.join())) || [...ruled].some(is("kind", "other", "animal", "use")) && ![...ruled].some(is("brand"));
  // "Kraft cheese? No thanks" is about Kraft.
  const makes = [...ruled].flatMap((p) => (p.is.is === "brand" ? [p.is.id] : []));
  const foods = [...ruled].filter((p) => is("kind", "other", "animal", "use")(p) && !leads(p).some((id) => makes.includes(id))).map((p) => p.words.join(" ")).join(" ");
  const inside = foods !== "" && (!ORDERED.test(calm(text)) || (ALLERGEN.test(foods) && !PORK.test(foods)) || (ALLERGEN.test(foods) && !list.filter(THING).every(is("cut", "dish", "beef", "steak", "roast"))));
  // "No pork, just sausage": nothing here says what a sausage is made of, so that one is a question for sales.
  for (const p of ruled) if (!is("brand", "cab", "cut", "dish")(p) && !makersOwn.has(p)) for (const [food, brands] of MAY_HOLD) if (food.test(p.words.join(" "))) brands.forEach((id) => out.add(id));
  // "Any steak besides ribeye" and "Tyson? Pass." are choices. Once they're read, the words that made them say nothing about a diet.
  const allBut = ALL_BUT.test(text) && [...ruled].some(is("kind")) && [...ruled].every((p) => !THING(p) || NAMED(p) || (is("kind")(p) && !ALLERGEN.test(fold(p.text)) && !PORK.test(fold(p.text))));
  const chosen = allBut || (ruled.size > 0 && [...ruled].every((p) => !THING(p) || NAMED(p)));
  const rest = [...ruled, ...all.filter((p) => is("spec")(p) || second.read.has(p) || (chosen && by.has(p)))].sort((a, b) => b.at - a.at).reduce((left, p) => `${left.slice(0, p.at)}${ruled.has(p) || is("spec")(p) ? "it" : " "}${left.slice(p.at + p.text.length)}`, calm(text));
  const unread = all.reduce((left, p) => (ruled.has(p) || by.has(p) ? left.slice(0, p.at) + "|".repeat(p.text.length) + left.slice(p.at + p.text.length) : left), calm(text));
  // "Brisket or tri-tip, the latter"
  const which = list.filter(NAMED).length > 1 && /\b(?:latter|former)\b/i.test(text);
  let no = (lost && !allBut) || which || HEADING.test(text) || refuses(unread) || IN_IT.test(text);
  const refused = ruled.size + out.size > 0;
  /** "No bone-in, delivery Guam" turns nothing down that an island could be. */
  const onlyBones = boneless && ruled.size === 0;
  const answered = new Set([...ruled, ...by, ...limits, ...all.filter((_, i) => limits.includes(all[i + 1] as Piece))]);
  let strange = strangeWords(text, all, answered);
  // "Tyson downer": the kit takes that for a slip in an ordinary word.
  if (strange.length === 0) strange = all.filter((p, i) => is("unknown")(p) && !answered.has(p) && [all[i - 1], all[i + 1]].some((q) => q && is("brand", "cab")(q))).flatMap((p) => p.words.filter((w) => HARSH.has(w)));
  const product = strange.length > 0 && !no && isProduct(text, all, answered, strange);
  if (product) strange = [];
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
      // "Changed my mind about ribeye, just tomahawk please" has the same answer as "no ribeye, just tomahawk".
      const both = (["tomahawk", "rib-roast"] as const).find((id) => kept.some((p) => first(p) === id));
      if (both && dirty.some((c) => c.named.some((p) => first(p) === "ribeye"))) {
        clash = both;
        told.add("ribeye");
        ["ribeye", ...RIBEYES].forEach((id) => out.add(id));
      }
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
      const amount = !JOINS(p) && i > 0 && cuts.some((at) => at >= (kept[i - 1] as Piece).at + (kept[i - 1] as Piece).text.length && at <= p.at);
      const next = kept.slice(amount || apart ? i : i + 1, kept.findIndex((q, j) => j > i && JOINS(q)) + 1 || undefined);
      if ((JOINS(p) || amount || apart) && groups.at(-1)?.some(THING) && next.some(THING) && next[0]?.is.is !== "for" && !(groups.at(-1)?.some(is("for")) && next.filter(THING).every(is("use")))) groups.push(amount || apart ? [p] : []);
      else if (!is("comma")(p)) groups.at(-1)?.push(p);
    });
  const islands = [...new Set(list.flatMap((p) => (p.is.is === "island" ? [p.is.island] : [])))];
  // "Not to Saipan" names an island they don't want, so any "no" leaves the choice to them.
  return { raw: text.trim(), rest, chosen, boneless, refused, food: kept.some(is("other", "use", "animal", "rival", "kind")), no, strange, doubt, only, limit: limits.length > 0, fresh: NOT_FROZEN.test(text), exact: exact || product, cooking, inside, clash, noCab: [...ruled].some(is("cab")), uncooked: uncooked(text), undish, product, turned: [...dishOnly].map((p) => p.text.toLowerCase().replace(/ (?:style|recipe)$/, "").replace("wellington", "Wellington")), but: allBut ? [...ruled].filter(is("kind")).map((p) => p.text) : [], trim: all.some((p) => p.is.is === "spec" && p.is.trim) || limits.some((p) => !/^(?:frozen|shells?)$/.test(p.words.join())) || TRIM_SIZE.test(text), pieces: all, wants: groups.map((g) => want(g, text)), clear: groups.every(understood), out, told, island: islands.length === 1 && (!refused || onlyBones) && !no && !saidNo && strange.length === 0 && !saysNo(calm(text).replace(EVERYDAY, " "), NAMES) && !/\b(?:but|except|besides|outside)\b/i.test(text) ? (islands[0] ?? null) : null };
}

/** Whether a question can be about this cut: it names the cut, or it names nothing yet, as in "2 cases for Friday". */
export function suits(text: string, id: string): boolean {
  const { pieces: all, out, doubt } = read(text);
  if (out.has(id) || doubt.has(id)) return false;
  // "No brisket" names nothing they want, so it can be about any other cut.
  const things = all.filter((p) => THING(p) && !is("unknown")(p) && !(is("use")(p) && ids([p]).length === 0) && !(leads(p).length > 0 && leads(p).every((one) => out.has(one))));
  return things.length === 0 || things.some((p) => (is("cut", "dish")(p) ? ids([p]) : p.is.is === "part" ? p.is.senses.flatMap((s) => ("ids" in s && s.ids) || []) : leads(p)).includes(id));
}

const INSTEAD_OF_IT = /\b(?:instead|rather|chang(?:e|ed|ing)(?: (?:my|our|his|her|their|the))? minds?|(?:make|change|changed|switch|switched|swap) (?:it|that|this|to)|actually|on second thought)\b/i;
const AS_WELL = /\b(?:also|as well|plus|on top|in addition|along with|besides|add(?:ing)?|another|too(?=\s*(?:[,.;!?\n]|$|(?:please|pls|thanks?|for)\b)))\b|^\W*(?:and|&|\+)/i;
/** What stands before a name that's only there to say how or beside what: "for loco moco", "cheaper than ribeye". */
const BESIDE = /\b(?:for|with|like|than|as|versus|vs|from)\b(?![^,.;!?\n]*\b(?:need|want|get|have|send|order)\b)[^,.;!?\n]{0,16}$/i;
const newAmount = (text: string, all: Piece[]) => /\b(?:make|change|switch) (?:it|this|that) (?:to )?\d/i.test(text) && !all.some(is("cut", "dish", "brand", "cab", "kind", "other"));
/** Their own words, after our question, plainly ask for the same item or a new amount of it: "can I get brisket instead", "make it 5 cases". */
export function same(text: string, id: string): boolean {
  const { pieces: all, out, doubt } = read(text);
  return !out.has(id) && !doubt.has(id) && (newAmount(text, all) || all.some((p) => leads(p).includes(id)));
}
/**
 * They picked one thing, and their own words now ask for another and leave it out: "we changed our minds, can I get short ribs?"
 * "Also short ribs" keeps it. With our question about it still in the box (`ours`), they have to say it's a change.
 * The shared `turnsAway` also hears "not this one" and "I changed my mind", where nothing else is named.
 */
export function replaces(text: string, id: string, start: string, ours: boolean): boolean {
  const { pieces: all, out } = read(text);
  if (all.some((p) => leads(p).includes(id))) return false;
  const item = itemById(id);
  // "Make it 5 cases instead" is still about this one.
  if (!newAmount(text, all) && turnsAway(forCheck(text), item.name, printed(item))) return true;
  const began = pieces(start);
  const had = ours || began.some((p) => leads(p).includes(id));
  const cut = CUTS.some((c) => c.id === id);
  const others = all.filter(
    (p) =>
      is("cut", "dish", "brand", "kind", "other")(p) &&
      !(leads(p).length > 0 && leads(p).every((one) => out.has(one))) &&
      !(cut && leads(p)[0] === "hereford") &&
      !(id === "cab" && is("cut", "dish")(p)) &&
      !BESIDE.test(text.slice(0, p.at)) &&
      (had || !began.some((q) => q.words.join(" ") === p.words.join(" "))),
  );
  const change = INSTEAD_OF_IT.test(text);
  if (others.length === 0 || (AS_WELL.test(text) && !change)) return false;
  return !ours || change || others.some((p) => ONLY_NEXT.test(text.slice(0, p.at)) || ONLY_AFTER.test(text.slice(p.at + p.text.length)));
}

/** Whether these few words say a "no", a change of mind or this item's name, wherever they were added. */
const TURN = /^(?:no|not|only|just|instead|rather|make|change|switch|swap|skip|drop|hold|leave|remove|take|pass|forget|86)$/i;
export const turns = (said: string, id: string): boolean => (plain(said).match(/[\p{L}\p{N}][\p{L}\p{N}’/-]*/gu) ?? []).some((w) => TURN.test(w) || sour(w)) || refuses(said) || pieces(said).some((p) => leads(p).includes(id));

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
  /** All they did was turn these down, so there's nothing to list yet. */
  without: Item[];
  /** The dishes they turned down and nothing else, as they called them. */
  noDish: string[];
  /** The parts of an order that nothing here answers, in their words. */
  also: string[];
  /** Something they can't eat, or a claim nothing here prints, such as "organic". The page says it can't tell. */
  unsure: boolean;
  /** It's about what's in the food or who may eat it, so the page can say why it can't tell. */
  inIt?: boolean;
  /** Why nothing here can answer: something they can't eat or a claim, a "no" we can't place, or a trim. Anything else is just a question for sales. */
  why?: "diet" | "no";
  /** How they want it, in their words, when nothing here says. */
  part?: string;
  /** Something they turned down that has no row here. */
  gone?: string;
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
  /** They turned down ribeye and asked for this, which is one. */
  clash?: "tomahawk" | "rib-roast";
  /** "No beef": the brands named for something else. */
  noBeef: boolean;
  /** They ruled out Certified Angus Beef, and every cut here is that. */
  allCab: boolean;
  /** There's a match, but the sentence has words we don't know. Nothing is listed until they ask to see it, and then only what those words weren't about. */
  asksFirst: boolean;
  /** Nothing to show, and there's a word in it that means nothing to us. */
  lost: boolean;
  /** Nothing to show, and it's a food or a thing we know, so the page says it has no row for it. */
  missing: boolean;
  /** Nothing to show, and it's beef or it could be, so the ten cuts are a fair place to start. */
  start: boolean;
  /** A question for the office, and the page that says something about it. */
  see?: "office" | "supply";
  /** "Brisket, no ribeye, tri-tip and fries": the last two may be wanted or not. Each answer is their search, said plainly. */
  either?: { what: string; yes: string; no: string };
}

/** "Ribeye, no substitutions" */
const NO_SWAPS = /\b(?:no|without) (?:substitut\w*|subs?|swaps?|swapping|replacements?|alternat(?:iv)?es?)\b|\b(?:do ?n[’'‘`´]?t|do not|never) (?:sub|substitute|swap)\b|\bexact(?:ly)? (?:that |this |the |same )?(?:brands?|match|items?|one)\b|\b(?:that|this|same) brand only\b/i;
/** The kit takes "no sugar" as a food to leave out, and these say the same. */
const NO_SUGAR = /\b(?:sugar[ -]?(?:free|less)|unsweetened|(?:no|without|zero|w\/o)(?: added)? sugar)\b/i;
const NOT_GROUND = /\b(?:no|not|non|without|w\/o|w\/out|minus|except|skip)(?: the| any)?[ -]ground\b(?! (?:beef|meat|chuck|sirloin|pork|turkey|chicken))/i;
const NOT_FROZEN = /\b(?:non|not|never|no)[ -]?frozen\b/i;
/** "No beef" and nothing else. */
const NO_BEEF = /^(?:no|non|not|without|anything but|everything but|dont want|we dont want|i dont want)(?: any)? beef$/;
/** The brands named for something other than beef. */
const NOT_BEEF = BRANDS.filter((b) => !["cab", "hereford", "nathans"].includes(b.id));
/** Something said about how it comes, that nothing here can answer. */
/** Said of the whole order, not of one cut. */
const NO_BONES = new RegExp(`${NOT_ON}bones?${SOUP}`, "iu");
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

/** Words that may turn it down, tell what came last time, or swap it, wherever they stand. */
const MAY_REFUSE = /\b(?:but|not|wrong|sent|came|arrived|received|delivered|showed|got|was|were|did|been|had|back|already|until|unless|if|change[ds]?|makes?|made|gag\w*|puk\w*|barf\w*|sayonara|ciao|cya|peace|nuff|nuh|uh ?uh|heck|scale|overkill|hiatus|benched?|gripe\w*|glut|surplus|excess|fiasco|debacle|moratorium|embargo|hangover|fatigue|purgatory|sc?hm\w*|keep|leave|remove|take|took|pass|less|fewer|than|over|elsewhere|sick|return\w*|wait|later|moving|moved|past|had it|disregard|supplies|supplied|supplier has|too|penalt\w*|credit\w*|refund\w*|charge\w*|bill\w*|invoice\w*|gone|we have|we[’']ve|we sell|belongs?)\b/i;
const ASKS = new RegExp("(?:\\b(?:need|needs|want|wants|looking for|get|order|buy|send(?: (?:me|us))?|give (?:me|us)|do you (?:have|carry|sell)|got any|price (?:for|of|on)|quote (?:for|on)|how much (?:is|are|for)|love|craving|fans? of|plus)\\b|\\b\\d[\\d.]*\\s*(?:x|cs|cases?|box(?:es)?|bags?|packs?|lbs?|pounds?|pcs?))[\\s:]*(?:(?:the|an?|some|any|more|good|great|fresh|nice|your|of|best|really|new|another|about|around|\\d[\\d.]*|x|cs|cases?|box(?:es)?|bags?|packs?|lbs?|pounds?)\\s+)*$", "i");
/** The one thing they plainly ask for in a sentence we can't read all of. Nothing in it may sound like a no. */
function askedFor(text: string, { pieces: all, no, out, strange }: Typed): string[] | undefined {
  const things = all.filter((p) => is("cut", "dish", "brand", "cab", "kind")(p));
  const [one] = things;
  if (!one || things.length > 1 || no || out.size > 0 || MAY_REFUSE.test(text) || refuses(text) || /(?!\p{Script=Latin})\p{L}/u.test(text)) return;
  if ((text.match(/[\p{L}’']+/gu) ?? []).some((w) => sour(w) || GOING.test(w))) return;
  // "Xyzzy brisket": a word nobody knows says nothing against it. "Overbought", "vetoed" and everyday words may.
  const unknown = strange.length > 0 && !/\b(?:is|are|its|it[’']s|ain[’']?t)\b/i.test(text) && strange.every((w) => /^[a-z’']{3,}$/i.test(w) && !COMMON.has(fold(w)) && !SAYING.test(fold(w)) && !/^(?:over|un|dis|mis)|(?:ed|ing|ught)$/i.test(w) && all.some((p) => is("unknown")(p) && p.words.includes(fold(w))));
  return unknown || ASKS.test(text.slice(0, one.at)) ? leads(one) : undefined;
}

const bald = (query: string) =>
  fold(query)
    .replace(/^(?:(?:hi|hello|hey|hafa adai|buenas|good (?:morning|afternoon|evening))\b ?(?:there\b ?)?)+/, "")
    .replace(/(?: ?\b(?:please|pls|thanks?|thank you|thx))+$/, "");
const OTHERS = "The other brands in our portfolio.";
/** What they typed, without the small talk around it. */
const core = (query: string) =>
  bald(query)
    .replace(/^(?:(?:can|could|may) (?:i|we) (?:see|get|have) |show me |list |see |view |browse |give me |do you have |what(?:s| is| are)? |which |we need |i need |need |looking for )/, "")
    .replace(/^(?:all |every |of |on |in |the |your |our |a |an |any |full |whole |complete |entire )+/, "")
    .trim();
/** The words on our own menu and headlines, and the ways people ask to see everything. */
const BROWSE: [RegExp, () => Item[], string][] = [
  [/^(?:menu|catalog(?:ue)?|everything|anything|anything else|list|full list|items?|item list|products?|product list|inventory|stock|stock list|foods?|wholesale|wholesale foods?|meats? (?:and )?groceries|groceries (?:and )?meats?|(?:beef )?cuts? (?:and |or )?brands?|brands? (?:and |or )?cuts?|(?:do |can )?(?:you|u|yall|you guys)(?: guys)? (?:do )?(?:have|sell|carry|stock|supply|offer|got)|have|got|for sale)$/, () => [...CUTS, ...BRANDS], "Ten beef items and thirteen brands."],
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

/** Something went wrong with an order. */
const COMPLAINT = /\b(?:complain\w*|refunds?|refunded|returns?(?= (?:polic\w*|form|process|\w+ (?:cases?|box|boxes|order|product|items?)|please|pls|it|them|this|these|that|those|\W*$))|(?:want|need|have|how (?:do|can) (?:i|we)|can (?:i|we)|like) to return|(?:how (?:do|can) (?:i|we)|can (?:i|we)) return|returning|returned|on arrival|recall(?:s|ed)?|(?:expired|spoiled|rotten|mou?ldy|damaged|defective|crushed|leaking|contaminated|tainted|thawed|melted|freezer[ -]burn(?:t|ed)?|torn|broken|busted|dented|wrong|missing|short(?:ed)?(?![ -]?ribs?\b)|bad|late)(?: \w+){0,2} (?:products?|goods|items?|orders?|cases?|box(?:es)?|deliver\w*|shipments?|packag\w*|cans?(?! (?:i|we|you|u|they)\b)|invoice|batch)|(?:came|arrived|was|were|is|are|got|showed up|came in|delivered|received) (?:\w+ )?(?:expired|spoiled|rotten|mou?ldy|damaged|defective|crushed|leaking|contaminated|tainted|thawed|melted|torn|broken|dented|past (?:its|the|their) date)|damages?|quality (?:issue|problem|control|concern)|credit memo|report a problem|problem with (?:my|our|an?|the) (?:\w+ )?(?:order|delivery|invoice|product))\b/i;
/** "No returns" and "no damaged boxes please" ask for care, and the rest of the order still reads. */
const NO_COMPLAINT = /\b(?:no|without|avoid|never|not) (?:any |more )?(?:complain\w*|returns?|refunds?|damage\w*|dented|broken|expired|crushed)\b/i;

/** "Chicken alfredo", "philly steak": a product's name with nothing said about it, and nothing listed here goes by it. */
function productName({ raw, pieces: all, refused, no }: Typed): boolean {
  const words = raw.match(/[\p{L}\p{N}][\p{L}\p{N}’'-]*/gu) ?? [];
  const odd = all.filter(is("unknown"));
  if (refused || no || words.length > 4 || odd.length === 0 || /[.,;:!?\n\d]/.test(raw) || !/^[\p{Script=Latin}\s’'&-]+$/u.test(raw)) return false;
  if (!all.every((p) => is("unknown", "kind", "other", "beef", "meat", "steak", "roast", "use", "and")(p))) return false;
  if (words.some((w) => sour(w) || GOING.test(w) || SAYING.test(fold(w)) || COMMON.has(fold(w)))) return false;
  return words.length > 1 ? !odd.every(everyday) || all.some((p) => THING(p) && !is("unknown")(p)) : FOODS.has(fold(raw)) || isFood(fold(raw));
}
const allowed = (typed: Typed) => (item: Item) => !typed.out.has(item.id) && !typed.doubt.has(item.id);

/** "Please", "tnx" and "hi" at either end change nothing. "No thanks" and "thanks for nothing" aren't that. */
const KIND = "(?:please|pls|plz|thanks|thank (?:you|u)|thx|tnx|ty|hi|hello|hey)(?![\\p{L}\\p{N}’'-])";
const KIND_FRONT = new RegExp(`^(?:(?:hi|hello|hey)[\\s,!.]+)?(?:[\\s,!.]*${KIND.replace("|hi|hello|hey", "")}(?! *(?:but|for|to|and|there)\\b))+[\\s,!.]*(?=[\\p{L}\\p{N}])`, "iu");
const KIND_END = new RegExp(`(?<=[\\p{L}\\p{N}®’'%")][\\s,!.]*)(?<!(?:^|[^\\p{L}])(?:but|and|or|say|said|says)[\\s,!.]*)(?<!(?:^|[^\\p{L}])no[\\s,!.]*(?=thank|thx))(?<![\\p{L}\\p{N}])${KIND}(?:[\\s,!.]+${KIND})*[\\s!.]*$`, "iu");
/** "No brisket or ribeye": every name in it is under the same "no", so we can say what's left out. "No brisket, ribeye" could be read two ways. */
function plainlyOut({ told, pieces: all, raw }: Typed): boolean {
  const list = all.filter(NAMED);
  if (told.size < 2 && list.length < 2) return true;
  if (/\d|\b(?:need|want|send|please|pls|yes|only|just|so|give|get|from now on)\b/i.test(raw) && told.size > 1) return false;
  // One left out beside others that aren't listed for some other reason.
  if (told.size < 2) return true;
  const last = list.at(-1) as Piece;
  const before = list.at(-2) as Piece;
  const gaps = list.slice(1).map((p, i) => raw.slice((list[i] as Piece).at + (list[i] as Piece).text.length, p.at));
  return gaps.every((gap) => gap.length < 16 && !/[.;:!?\n]/.test(gap)) && /\b(?:and|or|nor|n|no|not)\b|[&/+]/i.test(raw.slice(before.at + before.text.length, last.at));
}
/** Nothing but "raw" or "uncooked": every cut, without the dishes. */
const ALL_RAW = /^\s*((?:all )?(?:raw|uncooked)|not cooked)(?= *(?:only|stuff|items?|cuts?|ones?|please|pls)?\s*[.!?]*\s*$)/i;
/** "Sorry, brisket is a no go" is about brisket. "Sorry about the brisket" is something else, and "sorry, brisket" may be a no of its own. */
const sorry = (said: string) => said.replace(/^(?:(?:hi|hello|hey)[\s,!.]+)?sorry[\s,!.]+(?=(\S.*))/is, (front: string, rest: string) => (pieces(rest).slice(0, 1).some(NAMED) && passedOn(pieces(rest), rest).out.size > 0 ? "" : front));
const unkind = (said: string) => sorry(said.replace(KIND_FRONT, "")).replace(KIND_END, "").replace(/[\s,]+$/, "").trim() || said;

/** The last check on what's about to be drawn: nothing they ruled out, whatever put it there. The rows, the count, the pictures and "Show what we matched" all come from here, and the picked item reads the same list. */
/** After a no, one more thing is what they want. Two joined by "and" can be read both ways. */
const EITHER = /^([^\n]*\S)\s*,\s*(?:but )?((?:no|not|without|skip|minus) (?:the |any )?(\p{L}[\p{L}’'-]*(?: \p{L}[\p{L}’'-]*){0,2}))\s*,\s*(?!(?:or|nor|no|not|and|either|also|neither|just|only|plus|thanks?|thx|ty|salamat|please|pls|from|for|by|on|to|at|in|with|need|want|send|get|we|i)\b)(\p{L}[^.;!?\n]*? and [^,.;!?\n]+?)\s*[.!]*\s*$/iu;
function twoWays(said: string): Found | undefined {
  const [, before = "", refusal = "", out = "", tail = ""] = EITHER.exec(said) ?? [];
  const food = (words: string) => pieces(words).some(THING) && pieces(words).every((p) => is("cut", "dish", "brand", "cab", "kind", "other", "animal")(p));
  const each = tail.split(/\s*,\s*(?:and )?| and /i);
  if (!tail || refuses(before) || !names(before) || !(food(out) || pieces(out).some(is("other", "kind", "animal"))) || !each.every(food)) return undefined;
  const front = `${before}, ${refusal}`;
  const shown = (text: string) => {
    const found = findOne(text);
    return found.asksFirst ? [] : [...found.named, ...found.closest].map((i) => i.id);
  };
  const theirs = each.flatMap((w) => pieces(w).flatMap(leads));
  const now = shown(front);
  if (now.length === 0 || theirs.some((id) => now.includes(id))) return undefined;
  const yes = [`${front}, also ${tail}`, `${front}, plus ${tail}`].find((text) => theirs.length === 0 || theirs.some((id) => shown(text).includes(id)));
  const no = [`${front}, ${each.map((w) => `no ${w}`).join(", ")}`].find((text) => shown(text).length > 0 && !theirs.some((id) => shown(text).includes(id)));
  if (!yes || !no) return undefined;
  const known = findOne(front);
  return { ...known, typed: { ...known.typed, raw: said.trim() }, order: true, whole: false, either: { what: and.format(each), yes, no } };
}

/** Until they say which, the two they joined aren't listed, and nothing they said is lost. */
/** "Strip loin, kalbi style? No thanks": the comma is in the dish's own name, so the no is about all of it. */
const NAMES_WITH_COMMA = CUTS.flatMap((c) => c.dishes.map((d) => d.name)).filter((name) => name.includes(","));
const ASKED_THEN_NO = /^([^?.!;\n]+)\?+\s*(?:no,? (?:thanks|thank (?:you|u))|not for us)(?: for us)?[\s.!]*$/i;
export function find(said: string): Found {
  const item = ASKED_THEN_NO.exec(said)?.[1]?.trim().toLowerCase();
  if (item && NAMES_WITH_COMMA.some((name) => name.toLowerCase() === item)) {
    const found = findOne(said.replace(",", ""));
    return { ...found, typed: { ...found.typed, raw: said.trim() } };
  }
  return twoWays(said) ?? findOne(said);
}
function findOne(said: string): Found {
  const first = answer(said);
  const typed = checked(first.typed, said, first.cooking || first.bare ? [] : first.start ? CUTS : [...first.named, ...first.closest]);
  const may = allowed(typed);
  const some = first.named.length + first.closest.length > 0;
  // Nothing left to show: their own words go to sales.
  const found = some && ![...first.named, ...first.closest].some(may) ? { ...first, browse: undefined, noBeef: false, unsure: true, why: "no" as const } : first;
  const inIt = found.why === "diet" && !found.typed.pieces.some(is("claim")) && (DIET_WORDS.test(said) || ALLERGEN.test(fold(said).replace(SEAFOOD, "")));
  return { ...found, typed, inIt, named: found.named.filter(may), closest: found.closest.filter(may) };
}

const and = new Intl.ListFormat("en", { type: "conjunction" });
function answer(said: string): Found {
  const { text: query, typed: heard, part, gone, later } = setAside(unkind(said).replace(ALL_RAW, "$1 beef"));
  const typed = { ...heard, raw: said.trim() };
  const bare = typed.uncooked;
  const nothing = { named: [], closest: [], whole: false, order: false, left: [], without: [], noDish: [], also: [], unsure: false, asWritten: false, boneless: false, fresh: false, cooking: false, clash: typed.clash, bare, allCab: false, noBeef: false, asksFirst: false, missing: false, lost: false, start: false };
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
  // How it was raised or made isn't printed for any of it, so nothing is listed as if it were. How salty a brand's own food is, its label says.
  if (typed.pieces.some((p) => is("claim")(p) && !/salt|sodium|uncured/.test(p.words.join()))) return { ...nothing, typed, unsure: true, why: "diet", allCab: typed.noCab };
  if (eats && typed.inside) return { ...nothing, typed, unsure: true, why: "diet", allCab: typed.noCab };
  // Nobody has to work out what a complaint wants left out.
  if (COMPLAINT.test(query) && !NO_COMPLAINT.test(query)) return { ...nothing, typed, see: "office", helps: true };
  if (typed.no) return { ...nothing, typed, see, helps: see !== undefined && !typed.pieces.some(NAMED), unsure: true, why: eats ? "diet" : "no", asWritten: !typed.refused && amounts, allCab: typed.noCab };
  // "Without Certified Angus Beef" leaves the other twelve brands, the way "anything but" does.
  if (typed.noCab && typed.chosen && typed.told.size === 1 && typed.strange.length === 0 && typed.only) return { ...nothing, typed, closest: BRANDS.filter((b) => b.id !== "cab"), browse: OTHERS, allCab: true };
  const all = rowsFor(typed);
  const front = typed.chosen && typed.strange.length === 0 && !(query.includes(". no ") && !said.includes(". no ")) ? EXCEPT.exec(asked)?.[1] : undefined;
  const every = front && BROWSE.find(([said]) => said.test(core(front)));
  if (every && all.named.length + all.closest.length === 0) all.closest = every[1]().map((i) => i.id);
  const product = (typed.strange.length > 0 || all.named.length + all.closest.length === 0) && productName(typed);
  const matched = all.named.length + all.closest.length > 0;
  if (product && matched) return { ...nothing, typed, missing: true };
  const asksFirst = matched && typed.strange.length > 0;
  let plain: (id: string) => boolean = asksFirst ? plainly(typed.raw) : () => true;
  // One thing asked for in so many words, and nothing turned down: they can see it if they press for it.
  const sure = asksFirst && ![...all.named, ...all.closest].some((id) => plain(id) && allowed(typed)(itemById(id))) ? askedFor(query, typed) : undefined;
  if (sure) {
    plain = (id) => sure.includes(id);
    typed.doubt = new Set([...typed.doubt].filter((id) => !sure.includes(id)));
  }
  const may = allowed(typed);
  const named = all.named.filter(plain).map(itemById).filter(may);
  const closest = all.closest.filter((id) => plain(id) && !named.some((i) => i.id === id)).map(itemById).filter(may);
  const rows = [...named, ...closest];
  const none = rows.length === 0;
  const { food } = typed;
  const others = front && !none && named.length === 0 && (every || /^steaks?$/.test(core(front)));
  // "All cuts minus ribeye" takes the tomahawk and the roast off the list as well, so all three are named.
  const taken = others && typed.told.has("ribeye") ? RIBEYES : [];
  const claim = typed.pieces.some(is("claim"));
  // They only said what they don't want, so there's nothing left to list.
  const unsure = claim || (none && !asksFirst && !product && (typed.refused || typed.only || typed.limit || typed.doubt.size > 0));
  const cuts = rows.some((i) => i.kind === "cut");
  return {
    typed,
    named,
    closest,
    whole: named.length > 0 && typed.clear && !part && !gone && !later,
    part: none ? undefined : part,
    gone: none ? undefined : (gone ?? (typed.but.length > 0 ? and.format(typed.but) : undefined)),
    browse: others ? (rows.every((i) => i.kind === "brand") ? OTHERS : rows.every((i) => i.kind === "cut") ? (every ? "The other cuts." : "The other steaks.") : "Everything else we list.") : undefined,
    order: later !== undefined || typed.wants.filter((w) => w.said || w.named.length + w.closest.length > 0).length > 1,
    // Said only of what they named, and only when none of it is on the page.
    clash: typed.clash,
    left: none ? [] : [...new Set([...typed.told, ...taken])].filter((id) => !(typed.clash && id === "ribeye") && typed.out.has(id) && !rows.some((i) => i.id === id)).map(itemById),
    noDish: none && !asksFirst && !claim && !eats ? typed.turned : [],
    without: none && !asksFirst && !claim && !eats && plainlyOut(typed) ? [...typed.told].map(itemById) : [],
    also: none || asksFirst ? [] : (later ?? []).concat(typed.wants.filter((w) => w.said && ![...w.named, ...w.closest].some((id) => !typed.out.has(id)) && !(w.named.length > 0 && w.named.some((id) => typed.told.has(id)) && w.named.every((id) => typed.out.has(id)))).map((w) => w.said)).filter((said, i, list) => list.findIndex((s) => fold(s) === fold(said)) === i),
    unsure,
    why: claim || (unsure && eats) ? "diet" : undefined,
    asWritten: false,
    boneless: typed.boneless && cuts,
    fresh: typed.fresh && !none,
    trim: typed.trim && cuts,
    cooking: (typed.cooking || gone !== undefined || typed.but.length > 0) && !none && (cuts || !claim),
    bare,
    helps: none && !unsure && see !== undefined,
    allCab: typed.noCab && (none || others !== false && others !== undefined && rows.every((i) => i.kind === "brand")),
    noBeef: false,
    asksFirst,
    missing: none && !unsure && !asksFirst && (food || product),
    lost: none && !unsure && !asksFirst && !food && !product && !see && typed.pieces.some((p) => is("unknown")(p) && !everyday(p)),
    // "We're dropping Certified Angus Beef" would get ten cuts of it.
    start: none && !unsure && !asksFirst && !see && !(typed.strange.length > 0 && typed.pieces.some(is("cab"))) && !typed.refused && (typed.pieces.some((p) => "beef" in p.is && p.is.beef) || (typed.pieces.some(is("beef")) && typed.pieces.some(is("use"))) || (!food && (/\b(?:usda|prime|choice|marbl\w*|dry[ -]aged|(?:to|for the|on the) (?:grill|smoke|bbq|barbecue)|for (?:grilling|smoking))\b/i.test(query) || (typed.pieces.some(is("number", "unit", "date")) && !typed.pieces.some(is("unknown")))))),
    see,
  };
}
