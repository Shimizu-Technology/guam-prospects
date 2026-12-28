import { factsOf } from "./facts";
import { type Item } from "./lib";

/**
 * A search that reads all the way through: things on the list, each with what it has to be and what it can't be.
 * "Mop handles metal only", "knives, none with wood and none made in china", "bread knife and paring knife, neither from china".
 * Every size, color, material, shape and origin is answered the same way for every kind. A word nobody here knows leaves the
 * whole search to the rest of this page, so nothing is ever read into it.
 */

export type What = "Size" | "Color" | "Material" | "Shape" | "Origin";
/** Yes, no, "some" when only some of its codes are, "other" when it comes in sizes of another sort, or the listing doesn't say. */
export type Says = "yes" | "no" | "some" | "other" | "unsaid";
export interface Trait {
  what: What;
  /** As a heading has it: "metal", "made in China", "12 oz". */
  name: string;
  /** The word as the search matches it: "metal", "12oz", "medium". Nothing for a shape or an origin. */
  word?: string;
}
export interface Wanted {
  /** The thing in their words, without the rest: "bread knife". */
  phrase: string;
  /** It has to be one of each of these. */
  only: Trait[][];
  no: Trait[];
}

const COLORS = "black|white|clear|red|blue|green|yellow|tan|beige|brown|gr[ae]y|pink|purple|orange|amber|gold|silver|natural|kraft";
const MATERIALS = "stainless[ -]steel|styro(?:foam)?|foam|plastic|paper|bagasse|latex|vinyl|nitrile|poly|wood(?:en)?|hardwood|bamboo|alumin(?:um|ium)|metal|steel|stainless|rubber|cotton|rayon|fiberglass|silicone|copper|brass|ceramic|porcelain|cloth|linen|nylon";
const PLACES: [RegExp, string][] = [[/^chin/, "China"], [/^japan/, "Japan"], [/^taiwan/, "Taiwan"], [/^(?:usa|u\.s|us$|america)/, "USA"], [/^korea/, "Korea"], [/^viet/, "Vietnam"], [/^thai/, "Thailand"], [/^mexic/, "Mexico"], [/^india/, "India"], [/^philippin/, "the Philippines"]];
const COUNTRY = "china|japan|taiwan|usa|u\\.s\\.a?\\.?|america|korea|vietnam|thailand|mexico|india|the philippines|philippines";
const LETTERED: Record<string, string> = { s: "small", sm: "small", small: "small", m: "medium", med: "medium", medium: "medium", l: "large", lg: "large", large: "large", xl: "xl", "x-large": "xl", "extra large": "xl", "extra-large": "xl", xxl: "xxl" };

/** One piece of the search, longest first. */
const TRAITS: [RegExp, (hit: RegExpExecArray) => Trait][] = [
  [new RegExp(`^(?:made (?:in|from) |from |in )?(${COUNTRY})(?:[ -]made)?(?![\\w])`), (hit) => ({ what: "Origin", name: `made in ${PLACES.find(([test]) => test.test(hit[1]!.replace(/^the /, "")))![1]}` })],
  [/^(chinese|japanese|taiwanese|american|korean)(?:[ -]made)?(?!\w)/, (hit) => ({ what: "Origin", name: `made in ${PLACES.find(([test]) => test.test(hit[1]!))![1]}` })],
  [new RegExp(`^(?:made (?:of|from|with) |of )?(${MATERIALS})(?!\\w)`), (hit) => {
    const said = hit[1]!.replace("-", " ").replace("aluminium", "aluminum");
    const word = /^styro/.test(said) ? "foam" : /^(?:wooden|hardwood)$/.test(said) ? "wood" : /^stainless/.test(said) ? "stainless" : said;
    return { what: "Material", name: word === "stainless" ? "stainless steel" : word, word };
  }],
  [new RegExp(`^(${COLORS})(?:[ -]colou?r(?:ed)?)?(?!\\w)`), (hit) => ({ what: "Color", name: hit[1]!, word: hit[1]! })],
  [/^(round|square|rectangular|rectangles?|oval|circular)(?:[ -]shaped?)?(?!\w)/, (hit) => ({ what: "Shape", name: hit[1]!.replace(/^rectangles?$/, "rectangular").replace("circular", "round") })],
  [/^(?:size )?(extra[ -]large|x-large|xxl|xl|small|medium|large|med|sm|lg|[sml])(?: size[ds]?)?(?![\w'’″"/-])/, (hit) => ({ what: "Size", name: LETTERED[hit[1]!]!, word: LETTERED[hit[1]!]! })],
  [/^(\d+(?:\.\d+)?)[ -]?(oz|ounces?|inch(?:es)?|in(?= |$)|"|″|gal(?:lons?)?|mm)(?![a-z])(?! ?[x×] ?\d)/, (hit) => {
    const unit = hit[2]!.startsWith("o") ? "oz" : hit[2]!.startsWith("g") ? "gal" : hit[2] === "mm" ? "mm" : "in";
    return { what: "Size", name: unit === "in" ? `${hit[1]}″` : `${hit[1]} ${unit}`, word: `${hit[1]}${unit}` };
  }],
];
const NO = /^(?:(?:that (?:are|is)|which are|but|and|are|is) )?(?:no|not|non|without|w\/o|none|neither|nor|never|except(?: for)?|minus|avoid|(?:do not|don['’]?t) (?:want|need|like)(?: any(?:thing)?)?|any(?:thing)? but)(?![\w'’])(?: (?:are|is|of (?:them|it|these|those)|them|these|that|which|with|made(?= with)|the|any|an?|too|be|to be|can be|should be|in(?! china| japan)))*(?!\w)/;
const ONLY = /^(?:(?:must|should|has to|have to|needs? to) be|(?:in )?(?:only|just|strictly|exclusively|solely|purely|nothing but))(?![\w'’])(?: (?:the|in(?! china| japan)|with|want|need))*(?!\w)/;
/** Said around a trait, and never a thing. */
const SMALL = /^(?:ones?|kinds?|types?|colou?rs?|colou?red|sizes?|sized|shapes?|please|pls|plz|thanks|thank you|thx|for (?:me|us)|at all|either|either way|okay|ok|if possible|in|is|are|that|which|with|the|any|an?|all|both|them|they|it|of|for all(?: of them)?|for both|stuff|items?|things?)(?![\w'’])/;
const WORD = /^#?[a-z\d][\w'’./″"-]*/;

const OF_A_PART = /^(?:wrap|handle|grip|blade|bristle|coat|lin(?:ed|ing)|rim|tip|trim|stripe|free|base|core|probe)/;

interface Clause {
  runs: string[];
  only: Trait[][];
  no: Trait[];
}

export function traitAt(text: string): { trait: Trait; length: number } | undefined {
  for (const [test, make] of TRAITS) {
    const hit = test.exec(text);
    if (hit) return { trait: make(hit), length: hit[0].length };
  }
  return undefined;
}

/** One clause, or nothing when any of it can't be read. */
function clauseOf(said: string): Clause | undefined {
  type Bit = { word?: string; trait?: Trait; no?: boolean; only?: boolean; and?: boolean; or?: boolean; small?: string };
  const bits: Bit[] = [];
  for (let text = said.trim(); text; ) {
    const take = (n: number, bit?: Bit) => {
      if (bit) bits.push(bit);
      text = text.slice(n).replace(/^\s+/, "");
    };
    const join = /^(?:(and|&|\+|plus|but)|(or|nor|\/))(?![\w'’])/.exec(text);
    const next = join && /^(?:but|nor)/.test(join[0]) && NO.exec(text);
    if (join && !next) {
      take(join[0].length, join[1] ? { and: true } : { or: true });
      continue;
    }
    const only = ONLY.exec(text);
    if (only) {
      take(only[0].length, { only: true });
      continue;
    }
    const no = NO.exec(text);
    if (no) {
      // "Not only", "no more than", "no hole": none of these turns down a trait.
      take(no[0].length, { no: true });
      continue;
    }
    // "Clear plastic cups": a trait in front of its thing is part of the name, and that's settled below.
    const hit = traitAt(text);
    if (hit) {
      take(hit.length, { trait: hit.trait, word: text.slice(0, hit.length) });
      continue;
    }
    const small = SMALL.exec(text);
    if (small) {
      take(small[0].length, { small: small[0] });
      continue;
    }
    const word = WORD.exec(text);
    if (!word) return undefined;
    take(word[0].length, { word: word[0] });
  }
  const out: Clause = { runs: [], only: [], no: [] };
  const limits: Trait[] = [];
  /** The limits with an "or" or an "and" in front. */
  const joined = new Set<number>();
  let run: Bit[] = [];
  const isName = (bit: Bit | undefined) => bit?.word !== undefined && !bit.trait;
  const limited = bits.some((bit) => bit.only);
  if (bits.filter((bit) => bit.only).length > 1) return undefined;
  const close = () => {
    const words = run.map((bit) => bit.word ?? bit.small ?? "").join(" ").trim();
    if (words) out.runs.push(words);
    run = [];
  };
  // "Paper wrapped", "wood handle", "foam lined": the trait is only about a part of it.
  if (bits.some((bit, i) => bit.trait && isName(bits[i + 1]) && OF_A_PART.test(bits[i + 1]!.word!))) return undefined;
  const lastName = bits.map(isName).lastIndexOf(true);
  const firstName = bits.findIndex(isName);
  const onlyAt = bits.findIndex((bit) => bit.only);
  /** The traits the "only" is about: the ones after the thing, or the ones right beside the "only". */
  const about = new Set<number>();
  if (limited) {
    const some = (from: number, to: number) => bits.slice(from, to).some((bit) => bit.trait);
    const mark = (from: number, to: number) => {
      for (let i = from; i < to; i += 1) if (bits[i]!.trait) about.add(i);
    };
    // "Only" between two things, "napkins and only white forks", could be about either.
    if (firstName >= 0 && onlyAt > firstName && onlyAt < lastName) return undefined;
    if (some(lastName + 1, bits.length)) mark(lastName + 1, bits.length);
    else if (firstName > 0 && some(onlyAt < firstName ? onlyAt : 0, firstName)) mark(onlyAt < firstName ? onlyAt : 0, firstName);
    else return undefined;
  }
  for (let i = 0; i < bits.length; i += 1) {
    const bit = bits[i]!;
    if (bit.no) {
      close();
      if (limited) return undefined;
      let at = i + 1;
      let had = 0;
      for (;;) {
        while (bits[at]?.small && (had > 0 || bits[at + 1])) at += 1;
        if (!bits[at]?.trait) break;
        out.no.push(bits[at]!.trait!);
        had += 1;
        at += 1;
        while (bits[at]?.small) at += 1;
        // "No red or green", "no wood and metal", "no black no white".
        if ((bits[at]?.or || bits[at]?.and) && bits[at + 1]?.trait) at += 1;
        else if (bits[at]?.or && bits[at + 1]?.no) at += 2;
        else break;
      }
      if (!had) return undefined;
      // "No plastic forks" turns down a thing. Only when nothing else was asked for is it about the rest of them.
      if (isName(bits[at])) {
        if (out.runs.length || bits.slice(at).some((one) => one.no)) return undefined;
        out.runs.push("\u0000");
      }
      i = at - 1;
      continue;
    }
    if (bit.only) {
      if (run.length && bits.slice(i + 1).some(isName)) return undefined;
      continue;
    }
    if (about.has(i)) {
      if (bits[i - 1]?.or || bits[i - 1]?.and) joined.add(limits.length);
      limits.push(bit.trait!);
      continue;
    }
    if (bit.and || bit.or) {
      if (bits.slice(i + 1).some((_, j) => about.has(i + 1 + j)) && !bits.slice(i + 1).some(isName)) continue;
      if (!run.length && about.size && limits.length) continue;
      if (bit.or) return undefined;
      run.push({ word: "\u0001" });
      continue;
    }
    run.push(bit);
  }
  close();
  const hidden = out.runs.indexOf("\u0000");
  if (hidden >= 0) out.runs.splice(hidden, 1);
  if (hidden >= 0) out.runs = out.runs.map((one) => `\u0000${one}`);
  // "Black or white only" is either one. "Only rubber paper bags" has to be both.
  for (const [i, one] of limits.entries()) {
    const last = out.only.at(-1);
    if (last && last[0]!.what === one.what && (one.what === "Color" || joined.has(i))) last.push(one);
    else out.only.push([one]);
  }
  return out;
}
/** Good manners at either end, which ask for nothing. */
const MANNERS = /^(?:(?:hi|hello|hey|hafa adai|please|pls|plz|thanks|thank you|thx|good (?:morning|afternoon|evening)|(?:do|can) (?:you|u) (?:have|carry|sell|stock)|(?:i |we )?(?:need|want|are looking for|['’]?d like)|looking for|got(?: any)?|any)\b[\s,!.]*)+|[\s,!.]*(?:\b(?:please|pls|plz|thanks|thank you|thx)\b[\s,!.?]*)+$/g;
/** Part of a thing, so a limit on it is no limit on the thing: "knives, wood handle only". */
const PART = /\b(?:handles?|grips?|blades?|bristles?|probes?|bases?|tips?|rims?)$/;
const headOf = (phrase: string) => phrase.split(" ").at(-1)!.replace(/(?<=[a-z]{3})s$/, "");
const TRIM = new RegExp(`^(?:(?:and|the|some|any|an?|of|with|in|is|are|that|which|for)\\s+)+|(?:\\s+(?:and|the|with|in|is|are|that|which|of|for|please|pls|thanks|ones?|both|all|they|them|it))+$`, "g");

/**
 * The things asked for, each with its limits. `known` says whether a phrase is one thing on the list, and `printed` whether a name there has it word for word.
 * Nothing when any word can't be read, or when nothing is limited or turned down.
 */
export function wantedIn(typed: string, known: (phrase: string) => boolean, printed: (phrase: string) => boolean): Wanted[] | undefined {
  const text = typed.toLowerCase().replace(/[\u2009\s]+/g, " ").replace(/[’]/g, "'").trim().replace(MANNERS, "");
  if (text.length > 300 || !/\b(?:no|not|non|none|neither|nor|without|never|except|minus|avoid|only|just|strictly|exclusively|solely|purely|must be|should be|don't|dont|do not|but)\b|w\/o/.test(text)) return undefined;
  const things: Wanted[] = [];
  /** Said on their own, so they're about everything asked for. */
  const all: Clause[] = [];
  let bare = false;
  const pieces = text.split(/\s*(?:[,;]|[.!?]+(?=\s|$)|\s[-–—]\s)\s*/).filter(Boolean);
  for (const piece of pieces) {
    const clause = clauseOf(piece);
    if (!clause) return undefined;
    const runs = clause.runs.flatMap((run) => {
      const hidden = run.startsWith("\u0000");
      const plain = run.replace("\u0000", "").split("\u0001").map((one) => one.trim()).join("\u0001");
      const cut = plain.split("\u0001").map((one) => one.replace(TRIM, "").trim()).filter(Boolean);
      const joined = cut.join(" and ");
      const each = cut.length > 1 && (printed(joined) || !cut.every(known)) && known(joined) ? [joined] : cut;
      if (hidden) bare = true;
      return each;
    });
    if (!runs.every(known)) return undefined;
    if (!runs.length) {
      if (!clause.no.length && !clause.only.length) {
        // "Please" on its own is nothing. Anything else left here wasn't read.
        if (/[a-z]/.test(piece.replace(new RegExp(SMALL.source.slice(1), "g"), ""))) return undefined;
        continue;
      }
      all.push(clause);
      continue;
    }
    if (things.length && runs.some((run) => PART.test(run) || things.some((one) => headOf(one.phrase) === headOf(run)))) return undefined;
    // "Cups no foam and forks no wood" goes thing by thing, and that's read elsewhere.
    if (runs.length > 1 && clause.no.length && clause.runs.length > 1) return undefined;
    things.push(...runs.map((phrase) => ({ phrase, only: [...clause.only], no: [...clause.no] })));
  }
  if (!things.length || (bare && things.length > 1)) return undefined;
  for (const one of things) {
    for (const clause of all) {
      one.only.push(...clause.only);
      one.no.push(...clause.no);
    }
    if (one.only.flat().some((each) => one.no.some((no) => no.name === each.name))) return undefined;
  }
  return things.some((one) => one.only.length || one.no.length) ? things : undefined;
}

/* ---------- What a listing says ---------- */

const UNWRAPPED = /\b(?:paper|poly|cello|plastic)[- ]wrap(?:ped)?\b/gi;
const IS: Record<string, RegExp> = {
  plastic: /\b(?:plastic|styrofoam|foam|vinyl|poly|polypropylene|abs|ldpe|pvc)\b/,
  paper: /\b(?:paper|parchment)\b/,
  wood: /\b(?:wood|wooden|hardwood)\b/,
  metal: /\b(?:metal|steel|stainless|aluminum|tin|wire|brass)\b/,
  steel: /\b(?:steel|stainless)\b/,
  foam: /\b(?:foam|styrofoam)\b/,
  silver: /\bsilver\b(?!-plated)/,
};
const SAYS_MADE = /\b(?:foam|styrofoam|plastic|paper|wood|wooden|hardwood|bamboo|coconut stick|steel|stainless|aluminum|tin|wire|glass|vinyl|nitrile|latex|poly|bagasse|nylon|cotton|rayon|fiberglass|rubber|silicone|pvc|ldpe|abs|polypropylene|napkin|tissue|parchment)\b/;
const HUES = new RegExp(`\\b(?:${COLORS}|cream|smoke|mint green|colors?|assorted handles)\\b`);
/** What it is, and then what its handle is: a steel knife with a plastic handle isn't a plastic knife. */
const without = (text: string) => `${/^[^,(]*/.exec(text)![0]} ${text.replace(/^[^,(]*/, "").replace(/[^,.;(]*\bhandles?\b[^,.;)]*/g, " ")}`;
const has = (text: string, word: string) => (IS[word] ?? new RegExp(`\\b${word}\\b`)).test(text);

/** What an item's own listing says about one trait. Never what shoppers call it, and never what its wrapper is. */
export function saysOf(one: Item, trait: Trait, only: boolean): Says {
  const title = one.title.toLowerCase().replace(UNWRAPPED, " ").replace(/\bfor\b.*/, " ");
  const text = `${title}. ${(one.detail ?? "").toLowerCase().replace("silver-plated ", "")}`;
  const codes = one.codes ?? [];
  const word = trait.word ?? "";
  if (trait.what === "Origin") {
    const { madeIn } = factsOf(one);
    return !madeIn ? "unsaid" : trait.name === `made in ${madeIn}` ? "yes" : "no";
  }
  if (trait.what === "Shape") {
    const { shape } = factsOf(one);
    if (!shape || (shape === "box" && !/round|oval/.test(trait.name))) return "unsaid";
    return shape === trait.name ? "yes" : "no";
  }
  if (trait.what === "Material") {
    const tagged = (tag: string) => Boolean(one.tags?.includes(tag));
    // Whatever isn't filed under foam isn't foam.
    if (word === "foam") return tagged("foam") || has(text, word) ? "yes" : "no";
    if ((one.group === "flatware" && /^(?:metal|steel|stainless)$/.test(word)) || (one.group === "glass" && word === "glass")) return "yes";
    const said = only ? `${title}. ${without((one.detail ?? "").toLowerCase().replace(/^/, "."))}` : text;
    // Turned down, plastic is every kind of it. As the only thing they'll take, it has to say plastic.
    if (word === "plastic") {
      if (only ? /\bplastic\b/.test(said) : has(said, word) || tagged("plastic") || tagged("foam")) return "yes";
      if (only && !tagged("foam") && (tagged("plastic") || /\b(?:poly|polypropylene|pvc|ldpe)\b/.test(said))) return "unsaid";
    } else if (has(said, word)) return "yes";
    // A napkin isn't steel or foam. The list doesn't say it's paper.
    if (word === "paper" && /\b(?:napkin|tissue|towelette)\b/.test(title)) return "unsaid";
    return /^(?:glass|flatware)$/.test(one.group) || SAYS_MADE.test(only ? `${without(title)}. ${said.slice(title.length)}` : text) || tagged("foam") || tagged("plastic") ? "no" : "unsaid";
  }
  const labels = codes.map(([label, code]) => `${label} ${/\(([a-z]+)\)/i.exec(code)?.[1] ?? ""}`.toLowerCase());
  if (trait.what === "Color") {
    const grey = (all: string) => all.replace(/\bgrey\b/g, "gray");
    const mine = grey(word);
    // "Black, blue, green or white handle" is a choice, so turning one down leaves the others.
    const choice = (text.match(new RegExp(`\\b(?:${COLORS})\\b`, "g")) ?? []).length > 2;
    if (has(grey(text), mine)) return choice ? "some" : "yes";
    const with_ = labels.filter((label) => has(grey(label), mine)).length;
    if (with_) return with_ === codes.length ? "yes" : "some";
    // A cup that says it's foam or paper isn't a clear one.
    if (word === "clear" && /\b(?:foam|styrofoam|paper|bagasse|steel|stainless|aluminum|wood|wooden)\b(?! wrapped)/.test(title)) return "no";
    return HUES.test(text) || labels.some((label) => HUES.test(label)) ? "no" : "unsaid";
  }
  return "unsaid";
}
/** "Metal not listed: ask Evertrade", when every one there is says something else. */
export const notListed = (name: string) => `${name.replace(/^[a-z]/, (c) => c.toUpperCase())} not listed: ask Evertrade`;
