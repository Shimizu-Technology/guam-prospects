import { traitAt } from "./asked";
import type { Words } from "./heard";

/**
 * An order written the way kitchens write one, put the way the search reads one: how many beside each thing, a comma between
 * things, a range said as a range. Words put in start with a thin space, so a heading can leave them out again.
 */
const THIN = "\u2009";
/** What was typed, without the words put in here. */
export const asWritten = (text: string) => text.replace(/\u2009(pks?|[a-z,]+)/gi, (_all, word: string) => ({ pk: " box", pks: " boxes" })[word] ?? "");

const NUMBER: Record<string, string> = { single: "1", one: "1", two: "2", three: "3", four: "4" };
const UNIT = "oz|ounces?|gal(?:lons?)?|mm|lbs?|pounds?|in|inch(?:es)?|ft|feet|foot|ply|mic(?:rons?)?|mil|qts?|quarts?|ml|cm";
/** Never the number of something: "3 compartment", "6 deep", "55 gal", "2 weeks". */
const NOT_A_COUNT = new RegExp(`^(?:${UNIT}|deep|comps?|compts?|compartments?|sections?|holes?|cs|cases?|ctns?|cartons?|dozens?|doz|dz|packs?|pks?|packages?|pcs?|pieces?|ct|counts?|bundles?|tubes?|each|ea|units?|sheets?|rolls?|sleeves?|bags?|boxes|box|bxs?|x|by|to|or|and|more|people|guests?|pax|persons?|heads?|kids?|days?|weeks?|months?|years?|hours?|hrs?|min(?:utes?)?|am|pm|st|nd|rd|th|percent|of|for|at|size|sized|degrees?|f|dollars?|stores?|locations?|tables?|seats?|rooms?|per|is|are|c|the|that|those|these|all|it)$`, "i");
const COUNTED = /^(?:cs|cases?|ctns?|cartons?|dozens?|doz|dz|packs?|pks?|packages?|pcs?|pieces?|bundles?|tubes?|each|ea|units?|rolls?|sleeves?|bags?|boxes|box|bxs?)$/i;
const LEAD = /^(?:\W|\b(?:i|we|need|want|order|can|could|get|please|pls|hi|hello|hey|to|would|like|have|send|us|me|deliver|good|morning|afternoon|po|yes|ok|so|just|also|the|for|today|tomorrow|my|our|gimme|give|you|take|its|it|is|here|quote|price|on|and|hafa|adai|hotel|buffet|bring|buy|grab|add|do|with|some)\b)*$/i;
const GLOVES = "vinyl|nitrile|latex|poly";
const MATERIAL = "styro(?:foam)?|foam|plastic|paper|bagasse|latex|vinyl|nitrile|poly|wood(?:en)?|bamboo|aluminum|glass|metal|steel|stainless|rubber|cotton|rayon|fiberglass|kraft";

interface Token {
  word: string;
  from: number;
  to: number;
}
const tokensOf = (text: string): Token[] => [...text.matchAll(/[^\s,;]+/g)].map((hit) => ({ word: hit[0].toLowerCase().replace(/[.!?:)]+$/, ""), from: hit.index, to: hit.index + hit[0].length }));

export interface Spelling {
  /** The codes on the list, letters and numbers only. */
  coded: (word: string) => "whole" | "start" | undefined;
  /** The code as printed, from its letters and numbers. */
  printed: (word: string) => string | undefined;
  /** What a slip was meant to be, when the word beside it says so: "cuting" beside "board". */
  meant: (word: string, beside: string[]) => string | undefined;
  /** A thing the words name together: "squeeze bottles". */
  thing: (word: string) => boolean;
  /** A real thing the list doesn't have: "shrimp". */
  elsewhere: (word: string) => boolean;
  /** A size the list prints as a range: "12–14 oz". */
  range: (a: string, b: string, unit: string) => boolean;
  /** Whether the list has these with that word, and without it: "clear" and "squeeze bottles". */
  either: (word: string, thing: string[]) => boolean;
  /** Whether this kind of thing comes in a size with this number: "cups 16". */
  sized: (word: string, n: string) => boolean;
}

/** "KE BHC99", "2 cs GN103 BM" and "24 BCT cotton": a code said with spaces is one code. */
export function codesJoined(text: string, { coded, printed }: Spelling, words: Words): string {
  const all = [...text.matchAll(/\w[\w/-]*/g)];
  let out = "";
  let from = 0;
  for (let i = 0; i < all.length; i += 1) {
    for (let n = Math.min(4, all.length - i); n > 1; n -= 1) {
      const run = all.slice(i, i + n);
      const said = text.slice(run[0]!.index, run[n - 1]!.index + run[n - 1]![0].length);
      if (/[^\w/ -]| {2}/.test(said)) continue;
      const code = printed(said.toLowerCase().replace(/[^a-z0-9]/g, ""));
      // "52 78" is two numbers. "5278 50" is a code only where the list has its dash.
      if (!code || !/\d/.test(code) || (!/[a-z]/i.test(code) && code.replace(/-/g, " ") !== said.replace(/-/g, " "))) continue;
      out += text.slice(from, run[0]!.index) + code.replace(/ /g, "-");
      from = run[0]!.index + said.length;
      i += n - 1;
      break;
    }
  }
  return joined(out + text.slice(from), coded, words);
}
function joined(text: string, coded: Spelling["coded"], words: Words): string {
  return text.replace(/(?<![\w-])([a-z]{1,4}) ([a-z]{0,5}-?\d[\w-]*)(?![\w″"/×])/gi, (all, a: string, b: string) => {
    if (words.kind(a.toLowerCase()) || /^(?:x|no|by|of|to|at|in|for|and|or|cs|size|oz)$/i.test(a)) return all;
    const typed = `${a}${b}`.toLowerCase().replace(/[^a-z0-9]/g, "");
    const how = coded(typed);
    return how === "whole" || (how === "start" && typed.length > 4) ? `${a}-${b}` : all;
  });
}

/** Slips in the list's own words, put right when a word beside it is one the list has with it. */
function spelled(text: string, { meant }: Spelling, slips: [string, string][]): string {
  const all = [...text.matchAll(/[a-z]+/gi)];
  const next = all.map((hit, i) => {
    if (hit[0].length < 4 || /[\w-]/.test(text[hit.index - 1] ?? "") || /[\d-]/.test(text[hit.index + hit[0].length] ?? "")) return undefined;
    const near = all.slice(Math.max(0, i - 2), i + 3).filter((one) => one !== hit && !/[,;.\n]/.test(text.slice(Math.min(one.index, hit.index), Math.max(one.index, hit.index)))).map((one) => one[0].toLowerCase());
    return meant(hit[0].toLowerCase(), near);
  });
  let out = text;
  for (let i = all.length - 1; i >= 0; i -= 1) {
    if (next[i] === undefined) continue;
    slips.push([all[i]![0], next[i]!]);
    out = out.slice(0, all[i]!.index) + next[i] + out.slice(all[i]!.index + all[i]![0].length);
  }
  return out;
}

/** "24 to 32 oz", "24-32 oz": everything from one to the other. */
function ranged(text: string, { range }: Spelling): string {
  return text.replace(/\bbetween (?=\d[\d.]* ?[a-z"″]* and \d)/gi, "from ").replace(/(\bfrom \d[\d.]* ?[a-z"″]*) and (?=\d)/gi, "$1 to ").replace(new RegExp(`(?<![\\w./×#-])(?<!\\b(?:no|not) )(?:from )?(\\d+(?:\\.\\d+)?) ?(oz|ounces?|gal(?:lons?)?|in(?:ch(?:es)?)?|"|″)?( to | thru | through |-| - |–)(\\d+(?:\\.\\d+)?)[ -]?(oz|ounces?|gal(?:lons?)?|in(?:ch(?:es)?)?|"|″)(?![a-z])`, "gi"), (all, a: string, _unit: string | undefined, join: string, b: string, unit: string) => {
    const [lo, hi] = [Number(a), Number(b)];
    // "2-12 oz" may be two of the 12 oz.
    if (lo >= hi || range(a, b, unit) || (/^\W+$/.test(join) && hi / lo > 2.5)) return all;
    return `from ${a} ${unit} to ${b} ${unit}`;
  });
}

/** How many, where it's said without a unit: "2 tongs", "forks qty 12", "gloves 10 napkins 6". */
function counted(text: string, words: Words, { thing, sized }: Spelling): string {
  let out = text
    .replace(/\b(?:a )?couple (?:of )?(?=cases?\b|cs\b|boxes\b|packs?\b|rolls?\b|bags?\b)/gi, "2 ")
    // "Forks qty 12", "gloves ea 5".
    .replace(/(?<=[a-z]{3})\s*[,:]?\s+(?:qty|quantity|qnty|amt|amount|ea|each|count)\b\.?\s*[:=-]?\s*(\d{1,4})(?![\w.″"/×-]| ?(?:oz|in\b|inch|mm|gal))/gi, ` $1${THIN}pcs`);
  const pieces = out.split(/([,;\n&+]|\b(?:and|plus)\b(?! (?:up|over|more|bigger|under|less)))/i);
  const named = (word: string) => words.kind(word) || thing(word);
  out = pieces.map((piece) => {
    const all = tokensOf(piece);
    const marks: { at: number; put: string }[] = [];
    const isCount = (i: number) => /^\d{1,4}$/.test(all[i]!.word) && Number(all[i]!.word) > 0 && !words.code(all[i]!.word);
    const until = (i: number) => all.slice(i + 1).findIndex((one) => /^\d/.test(one.word));
    const names = (i: number) => {
      const end = until(i);
      return all.slice(i + 1, end < 0 ? i + 7 : Math.min(i + 7, i + 1 + end)).some((one) => named(one.word));
    };
    // "Gloves 10 napkins 6": a number after each thing, with none in front.
    const after = all.flatMap((_, i) => (i > 0 && isCount(i) && named(all[i - 1]!.word) ? [i] : []));
    // "Gloves 10" says how many, and "cups 16" may be ounces.
    const each = (after.length > 1 || (after.length === 1 && all.length < 5 && !sized(all.at(-2)!.word, all.at(-1)!.word))) && after.at(-1) === all.length - 1 && !all.some((one, i) => /\d/.test(one.word) && !after.includes(i));
    if (each) {
      for (const i of after) marks.push({ at: all[i]!.to, put: `${THIN}pcs${i === all.length - 1 ? "" : `${THIN},`}` });
    } else
      for (let i = 0; i < all.length; i += 1) {
        const next = (all[i + 1]?.word ?? "").split("/")[0]!;
        const leads = LEAD.test(piece.slice(0, all[i]!.from));
        const tellsIt = i > 1 && words.tells(all[i - 1]!.word) && named(all[i - 2]!.word);
        const follows = i > 0 && (named(all[i - 1]!.word) || tellsIt);
        const [, n = ""] = /^(\d{1,3})$/.exec(words.code(all[i]!.word) ? "" : all[i]!.word) ?? [];
        // A new amount after a thing starts the next one: "2 full deep pans 4 half pans", "6 cs forks 2 cs cups".
        if (follows && i > 0 && n && names(i) && (COUNTED.test(next) || (!NOT_A_COUNT.test(next) && /^[a-z]/.test(next))) && marks.length + Number(/\d/.test(piece.slice(0, all[i]!.from))) > 0) marks.push({ at: all[i - 1]!.to, put: `${THIN},` });
        if (!isCount(i) || /^(?:no|not|number|item|table|room|store|unit|suite)$/.test(all[i - 1]?.word ?? "") || !/^[a-z(]/.test(next) || NOT_A_COUNT.test(next) || !(leads || follows) || !names(i)) continue;
        // A "10 scoop" may be a #10.
        if (/^(?:scoop|disher)(?:er)?$/.test(next) && /^(?:6|8|10|12|16|20|24|30)$/.test(all[i]!.word)) continue;
        marks.push({ at: all[i]!.to, put: `${THIN}pcs` });
      }
    return marks.sort((a, b) => b.at - a.at).reduce((said, { at, put }) => said.slice(0, at) + put + said.slice(at), piece);
  }).join("");
  return out;
}

/** "2 boxes medium vinyl, 1 box nitrile": boxes of gloves. */
function gloves(text: string, words: Words): string {
  const about = /\bgloves?\b/i.test(text);
  return text.replace(/(?<![\w./×-])(\d{1,3}|an?|one|two|three|four|five|six) (box(?:es)?|bxs?|bx)( of)?((?: [a-z]+(?:-[a-z]+)?){1,5}?)(?=\s*(?:$|[,;.!?\n&+]|\b(?:and|plus|please|pls|for)\b|\d))/gi, (all, n: string, box: string, _of: string | undefined, rest: string) => {
    const said = rest.trim().toLowerCase().split(/[\s-]+/);
    if (said.some((word) => words.kind(word) && !/^gloves?$/.test(word))) return all;
    const hands = said.some((word) => new RegExp(`^(?:${GLOVES}|gloves?)$`).test(word));
    const sized = said.every((word) => /^(?:x{0,2}[sl]|m|small|medium|med|large|lg|xl|xxl|extra|blue|black|white|clear|powder|free|exam|disposable|food|ones?)$/.test(word));
    if (!hands && !(about && sized)) return all;
    return `${n}${THIN}${/s$/i.test(box) ? "pks" : "pk"}${rest}${/\bgloves?\b/i.test(rest) ? "" : `${THIN}gloves`}`;
  });
}

/** A new thing with nothing between it and the last: "napkins aluminum half pans", "12oz hot cups 16oz cold cups". */
function apart(text: string, words: Words, { thing }: Spelling): string {
  const all = tokensOf(text);
  const named = (word: string) => words.kind(word) || thing(word);
  const lid = (word: string) => /^(?:lids?|covers?|tops?)$/.test(word);
  const tells = (word: string) => new RegExp(`^(?:${MATERIAL}|white|black|clear|red|blue|green|brown|hot|cold|small|medium|large|half|full|dinner|disposable)$`).test(word);
  const cuts: number[] = [];
  for (let i = 1; i < all.length; i += 1) {
    const [a, b] = [all[i - 1]!, all[i]!];
    if (/[,;\n.]/.test(text.slice(a.to - 1, b.from)) || !/s$/.test(a.word) || !named(a.word) || lid(a.word) || /^(?:glass|boxes|bags)$/.test(a.word)) continue;
    // "Lids for both", said after the cups.
    if (lid(b.word) && /^(?:for|to)$/.test(all[i + 1]?.word ?? "") && /^(?:both|all|each|them|those|these|every)$/.test(all[i + 2]?.word ?? "")) {
      cuts.push(a.to);
      continue;
    }
    const size = new RegExp(`^\\d[\\d.]*(?:-?(?:${UNIT}))$`).test(b.word) || (/^\d[\d.]*$/.test(b.word) && new RegExp(`^(?:${UNIT})$`).test(all[i + 1]?.word ?? ""));
    if (!size && !tells(b.word)) continue;
    let to = i + 1 + Number(size && /^\d[\d.]*$/.test(b.word));
    while (to < all.length && to < i + 6 && !named(all[to]!.word) && tells(all[to]!.word) && !/[,;\n.]/.test(text.slice(all[to - 1]!.to - 1, all[to]!.from))) to += 1;
    const end = all[to]?.word ?? "";
    if (named(end) && !lid(end) && /s$/.test(end) && !/[,;\n.]/.test(text.slice(all[to - 1]!.to - 1, all[to]!.from))) cuts.push(a.to);
  }
  return cuts.reduceRight((said, at) => `${said.slice(0, at)}${THIN},${said.slice(at)}`, text);
}

/** "No foam: 9x9 boxes, cups, bowls" and "no styrofoam 9x9 boxes, cups": a no in front of a list is about all of it. */
const IN_FRONT = new RegExp(`^(\\W*(?:(?:hi|hello|hey|please|pls|need|we need|order|quote|we want|everything|all|but)[\\s,]+)*)((?:no|zero|without|not any|absolutely no) (?:any )?(?:${MATERIAL})(?:(?:,? (?:or|and|nor) (?:no )?|, | ?\\/ ?)(?:${MATERIAL}))*)( (?:anywhere|anything|at all|please|pls|items?|products?|stuff|ones?|on (?:anything|any of (?:it|this|these))|for (?:me|us|all|any|everything)))*\\s*(:|;|\\n| - |,)?\\s*(?=(\\S+)([^\\n]*))`, "i");
function inFront(text: string): string {
  return text.replace(IN_FRONT, (all, lead: string, no: string, any: string | undefined, mark: string | undefined, next: string, rest: string) => (mark || any || (/^#?\d/.test(next) && /[,;\n&]|\band\b/.test(rest)) ? `${lead}${no}, ` : all));
}

/** What the list has for a shop that's opening. */
const SHOPS: [RegExp, string, string][] = [
  [/^(?:boba|bubble tea|milk ?tea)$/i, "boba straws, clear plastic cups with lids", "Straws, cups and lids the list has for boba."],
  [/^(?:coffee|espresso)$/i, "paper cups with lids, coffee stirrers", "Cups, lids and stirrers the list has for coffee."],
];
const FOR_A_SHOP = /^\W*(?:(?:i|we|need|want|do you have|looking for|get me|quote|please) )*(?:everything|all|all the stuff|all the supplies|supplies|stuff|whatever|what)(?: (?:i|we|you)(?: need| have)?)? (?:for|to open|to start|to set up) (?:a|an|my|our|the)?(?: ?(?:new|small|little))* ?(boba|bubble tea|milk ?tea|coffee|espresso) (?:shop|stand|place|cart|truck|bar|spot|store|cafe)s?\W*$/i;

const HUE = "white|black|clear|red|blue|green|brown|yellow|tan|cream";
const LONG = "large|larger|big|bigger|deep|deeper|long|longer|tall|taller|wide|wider";
/** Ways people put a thing in passing, said the way the rest of this reads it. */
const IN_PASSING: [RegExp, string][] = [
  [/\b(?:we['’]?re |we are |i['’]?m )?(?:down to|on) (?:our|my|the) last (?:(?:few|couple|two|2|one) )?(?:sleeves?|cases?|box(?:es)?|packs?|bags?|rolls?)? ?(?:of )?(?=[a-z\d])/gi, "need "],
  // "12 oz paper cups, can you send 2 cases plus lids that fit".
  [/,? (?:can|could|will|would) (?:you|u) (?:please |pls )?(?:send|get|bring)(?: us| me| over)* (\d+ ?(?:cases?|cs|boxes|bxs?|packs?|sleeves?)) (?=(?:plus|and|with|&) )/gi, " $1 "],
  // "Square containers only".
  [/\b(round|square|rectangular|oval) ((?:[a-z]+ ){0,2}[a-z]{3,}) only\b/gi, "$2 $1 only"],
  // "Gloves, any but vinyl".
  [/(?<=(?:^|[,;]) *)any(?:one)? (?:but|except|other than) (?:the )?(?=[a-z])/gi, "no "],
  // "Gloves, none with powder", "tongs that don't have plastic handles", "I don't want compartments".
  [/\bnone (?:with|that (?:has|have)|made (?:of|with)) (?:an? |any )?(?=[a-z])/gi, "no "],
  [/\b(?:that |which |and )?(?:(?:do not|don['’]?t|does not|doesn['’]?t) (?:have|come with)|(?:i |we )?(?:do not|don['’]?t) want) (?:an? |any )?(?=(?:[a-z]+ )?(?:handles?|compartments?|dividers?|lids?|holes?|powder|wrap(?:per)?s?|stems?|coating)\b)/gi, "no "],
  [/\bnon[ -]?stick coat(?:ing|ed)\b/gi, "non-stick"],
  [/\b(no|not|without) non[ -]?stick\b/gi, "not non-stick"],
  // "No larger than 33 gallons".
  [new RegExp(`\\b(?:no|not|nothing|none|never) (?:any )?(?:(?:${LONG}|more) than|over|above) (?=\\d+(?:\\.\\d+)?[ -]?(?:oz|ounces?|gal|gallons?|in|inch|inches|"|″|mm)(?![a-z]))`, "gi"), "up to "],
  [/\b(?:no|not|nothing|none) (?:bigger|larger|over|above)(?: than)? (?:an? )?(?:medium|med|m)\b/gi, "no large, no xl"],
  [/\b(?:no|not|nothing|none) (?:bigger|larger|over|above)(?: than)? (?:an? )?(?:small|s)\b/gi, "no medium, no large, no xl"],
  [/\b(?:no|not|nothing|none) (?:smaller|under|below)(?: than)? (?:an? )?(?:medium|med|m)\b/gi, "no small"],
  [/\b(?:no|not|nothing|none) (?:smaller|under|below)(?: than)? (?:an? )?(?:large|l)\b/gi, "no small, no medium"],
  // "Not the tiny 2 oz ones", "not the heavy duty stuff".
  [/\b(no|not|without|skip) the (?:tiny|little|small|big|huge|giant|dinky|puny) (?=\d)/gi, "$1 "],
  [/\b(no|not|without|skip)( the)? ((?:[a-z-]+ ){1,2})stuff\b/gi, "$1 $3ones"],
  [/\bbend(?:y|ing|able)\b(?= (?:ones?|straws?|kind|type)|\s*(?:$|[,;.!?\n]))/gi, "flexible"],
  [/(?<=\blids?\b[^,;.\n]*),? (?:but )?not for hot cups?\b/gi, " for cold cups"],
  [/(?<=\blids?\b[^,;.\n]*),? (?:but )?not for cold cups?\b/gi, " for hot cups"],
  // "Foil, heavy duty if you have it".
  [/,? (heavy duty|non-stick|wrapped|unwrapped|powder free|perforated)(?:,? if (?:you|u) (?:have|got|carry|stock) (?:it|them|any|some)| if possible| if you can)\b/gi, " $1"],
  [/(\d) ?(oz|ounces?|gal|in|inch(?:es)?)[ -]?ish\b/gi, "$1 $2"],
  [/(\d)[ -]?ish (?=oz|ounces?|gal|in\b|inch)/gi, "$1 "],
  [/\bwhat (?:do you|you) (?:have|got) for (?:hot )?(?:soups?|stews?|chowder|broth) (?:to go|togo|to-go|takeout)\b/gi, "soup containers"],
  // "Can opener, one that sits on the counter".
  [/,\s*(?:(?:the|an?) )?(?:ones?|kinds?|types?|sort) (?=(?:that|which|with|for) )/gi, " "],
  [/\bcookie (?=(?:sheets?|trays?|pans?)\b)/gi, "baking "],
  [/\bfridge (?=thermometers?\b)/gi, "refrigerator "],
  [/\b(?:something|anything|a thing|a tool) (?:to|for) (?:scoop(?:ing)?|serv(?:e|ing)|get(?:ting)?) (?:the |up )?ice\b/gi, "ice scoop"],
  // "Takeout boxes for plate lunch, 3 compartment".
  [/(?<=\b(?:box(?:es)?|containers?|clamshells?|plates?|trays?)\b[^,;.\n]*), (\d[ -]?(?:comp|compartments?|compts?)\b)(?=\s*(?:$|[,;.\n]))/gi, " $1"],
];
function said(typed: string, words: Words): string {
  let text = IN_PASSING.reduce((all, [ask, plainly]) => all.replace(ask, plainly), typed);
  // "Mop bucket, 2 mop heads and a handle".
  if (/\bmops?\b/i.test(text)) text = text.replace(/(,|\band|\bplus|&)( (?:\d+|an?|one|two))? (handles?)(?=\s*(?:$|[,;.!?\n]|and\b))/gi, "$1$2 mop $3");
  // "Cutting boards red, 2 green, 1 yellow": only the color is new.
  text = text.replace(new RegExp(`(?<=\\b(?:${HUE})\\b[^,;\\n]*(?:,|\\band) *(?:and )?)\\d{1,3} (?=(?:${HUE})\\s*(?:$|[,;.!?\\n]|and\\b))`, "gi"), "");
  // "Black trash bags 33 gal, also clear ones 2 cs".
  text = text.replace(new RegExp(`(?:,|\\band)? ?\\b(?:also|plus|and) (?:some |the |\\d+ (?:cs |cases? )?)?(${HUE}) ones\\b`, "gi"), (all, hue: string, at: number) => {
    const before = text.slice(0, at).toLowerCase().split(/[^a-z]+/).filter(Boolean);
    const kind = before.map((word) => words.kind(word)).lastIndexOf(true);
    if (kind < 0) return all;
    const first = before[kind - 1];
    return `, ${hue} ${first && /^(?:trash|garbage|portion|cold|hot|paper|plastic|cutting|mop)$/.test(first) ? `${first} ` : ""}${before[kind]}`;
  });
  return text;
}

/** "Need #8 and #12", "16 oz and 20 oz": numbers and sizes with no thing of their own. */
const ONLY_NUMBERS = /^(?:(?:i|we|need|want|get|send|in|the|a|size|sizes|both|just) )*((?:(?:#\s?\d+|(?:no|number|num)\.? ?\d+|\d+(?:\.\d+)?(?:[ -]?(?:oz|ounces?|gal(?:lons?)?|inch(?:es)?|in|"|″|mm))?)(?:\s*(?:,|&|\+|\/|and|or)\s*(?=[#\d]|no|num))?)+)$/i;
/** How it comes, said after the thing it's about. */
const COMES = /^(?:(?:the|that are|which are|they['’]?re|in|with|ones?|all|must be|individually|each|single|double|paper|poly|cello|plastic) )*(?:wrapped|unwrapped|compostable|biodegradable|disposable|microwavable|perforated|flexible|jumbo|giant|heavy[ -]duty|non[ -]?stick|powder[ -]free|bendy|compartments?|sections?)(?: ones?)?$/i;
const WHICH_ONES = /^(?:(?:and|but) )?(?:(?:the )?([a-z\d][a-z\d .″"#-]{1,28}?) (?:ones?|kinds?|type|style)(?: (?:for|with) (?:our |the |my )?[a-z]+)?|([a-z\d][a-z\d .″"#-]{1,28}?) (?:if (?:possible|you have (?:it|them|any)|you can)|(?:i|we) (?:think|believe|guess)|preferred|preferably|ideally))$/i;
/** "One of every color you got": all of them. */
const EVERY_SORT = /(?:,\s*)?\b(?:(?:one|1|two|2|some|a few|\d+) (?:of )?(?:every|each|all(?: the)?)|in (?:every|all(?: the)?)|every|all the) (?:colou?rs?|sizes?|kinds?|types?|sorts?|shapes?)(?: (?:that )?(?:do you have|(?:you|u)(?:['’]ve)?(?: guys)? (?:got|have|carry|stock|sell)|there (?:is|are)|available|possible))?/gi;
/**
 * A part with no thing of its own is about the thing before it: "paper straws, individually wrapped",
 * "dishers, need #8 and #12", "bowls, no foam, soup size 32 oz", "portion cups 2 oz, lids too, for sauces to go".
 */
function attached(typed: string, words: Words, { thing, elsewhere }: Spelling): string {
  const named = (part: string) => part.toLowerCase().split(/[^a-z]+/).some((word) => word && (words.kind(word) || thing(word))) || part.split(/\s+/).some((word) => /\d/.test(word) && words.code(word));
  typed = typed.replace(/\bhow many ([a-z][a-z -]{2,30}?) (?:do (?:you|i|we) get |are there |are |come |comes )(?:in|per) (?:a |the |each |one )?(?:box|case|pack|carton|sleeve|bag|roll|bundle)\b(?! of)/gi, "$1");
  typed = typed.replace(/(?<=\b[a-z]{5,}) (?:pattern|line|collection)(?=\s*(?:$|[,;.!?\n]))/gi, (all, at: number) => (words.tells(/[a-z]+$/i.exec(typed.slice(0, at))?.[0].toLowerCase() ?? "") || words.names(/[a-z]+$/i.exec(typed.slice(0, at))?.[0] ?? "") ? "" : all));
  // "A red cutting board for raw meat and a green one for veggies": the green one is a cutting board too.
  typed = typed.replace(/(?:,| and|, and| &| plus) (?:a|an|another|one|\d+) ([a-z]+) ones?\b/gi, (all, tell: string, at: number) => {
    const before = typed.slice(0, at);
    if (!traitAt(tell.toLowerCase()) || /\b(?:no|not|never|without|skip|except|instead)\b|n['’]t\b|[.;!?\n]/i.test(before)) return all;
    const said = before.toLowerCase().split(/[^a-z]+/).filter(Boolean);
    const last = said.map((word) => words.kind(word)).lastIndexOf(true);
    if (last < 0) return all;
    const from = last > 0 && !words.tells(said[last - 1]!) && words.names(said[last - 1]!) ? last - 1 : last;
    return `, ${tell} ${said.slice(from, last + 1).join(" ")}`;
  });
  let text = named(typed.replace(EVERY_SORT, " ")) ? typed.replace(EVERY_SORT, " ").replace(/^[\s,;]+/, "").replace(/ +(?=,)/g, "") : typed;
  text = text.replace(/\b(?:soup|family|party|regular|lunch|dinner|bar|takeout) size (?=\d)/gi, "");
  if (!/[,;]/.test(text) || text.length > 1500) return text;
  // "Portion cups 2 oz, lids too": the lids for those cups.
  text = text.replace(/((?:^|[,;\n])[^,;\n]*\b(?:cups?|containers?|bowls?)\b[^,;\n]*),\s*(?:and |plus )?(?:the |their |matching )?(?:lids?|covers?) (?:too|also|as well)(?=\s*(?:$|[,;.!?\n]))/gi, "$1 with lids");
  const parts = text.split(/([,;]\s*)/);
  const out: string[] = [];
  /** Where the last part with a thing in it is. */
  let last = -1;
  let things = 0;
  for (let i = 0; i < parts.length; i += 2) {
    const part = parts[i]!;
    const end = /(?:\s+(?:pls|please|plz|thanks|thx|ty))?[\s.!?]*$/i.exec(part)![0];
    const plain = part.slice(0, part.length - end.length).trim();
    const join = i ? parts[i - 1]! : "";
    if (last >= 0 && plain && (!named(plain) || /^with (?:the |their |matching )?(?:lids?|covers?|tops?)$/i.test(plain))) {
      const numbers = ONLY_NUMBERS.exec(plain)?.[1];
      const alone = things === 1;
      // "Dinner forks, the regal ones", "aprons, black if possible", "bags, 33 gal black I think".
      const which = WHICH_ONES.exec(plain);
      const telling = (which?.[1] ?? which?.[2])?.replace(/^(?:all |preferably |ideally |hopefully |maybe )/i, "");
      if (telling && !/\b(?:no|not|out|off|gone|cancel|skip|drop|hold|without|except|instead|never|\w+n['’]?t)\b/i.test(out[last]!) && (alone || /^the /i.test(plain)) && !/\b(?:no|not|non|without|or|and|any|other|same|only|both)\b/i.test(telling) && telling.toLowerCase().split(/[^a-z\d.″"#]+/).every((word) => !word || /\d/.test(word) || /^(?:oz|gal|inch|in|size|heavy|thick|thin|strong|sturdy|big|small)$/.test(word) || words.tells(word) || words.names(word))) {
        out[last] += ` ${telling}${end}`;
        continue;
      }
      // "Squeeze bottles 12 oz clear, and ketchup ones 8 oz": more of the same thing.
      const more = /^((?:and |also |plus )?(?:\d+ (?:cs|cases?|bx|boxes|dz|dozen|packs?) )?)((?!the\b)[a-z]+(?: [a-z]+)?) ones\b((?: \d.*| for (?:the|our|my) [a-z]+)?)$/i.exec(plain);
      const noun = more && out[last]!.toLowerCase().match(/[a-z]+/g)?.filter((word) => words.kind(word) || thing(word)).at(-1);
      if (more && noun && more[2]!.split(" ").every((word) => words.tells(word.toLowerCase()) || words.names(word))) {
        out.push(`${join}${more[1]}${more[2]} ${noun}${more[3]}${end}`);
        last = out.length - 1;
        things += 1;
        continue;
      }
      // "For sauces to go" says what they're for. Hot, cold and the like tell one from another.
      if (/^for (?:(?:the|our|my|a|an|some) )?[a-z]+(?: [a-z]+)?(?: (?:to go|togo|to-go|takeout|and [a-z]+))?$/i.test(plain) && !/\b(?:hot|cold|both|all|each|every\w*|them|those|these|it|now|later|today|next|this|that|here|sale|me|us|raw|iced)\b/i.test(plain)) {
        out[last] += end;
        continue;
      }
      // "Napkins white, dinner size", "salad tongs, clear plastic", "12 oz each": nothing in it is a thing, so it's about the one before.
      const describes = (one: string) => {
        const said = one.trim().toLowerCase().split(/[^a-z\d.″"#/]+/).filter(Boolean);
        return said.length > 0 && said.length < 6 && !named(one) && !/\d+ ?x ?\d+/i.test(one) && (said.length < 2 || words.names(one) === "") && !said.some((word) => elsewhere(word) || elsewhere(word.replace(/s$/, ""))) && said.some((word) => words.tells(word) || words.names(word) || /\d/.test(word)) && said.every((word) => /^(?:\d[\d.x]*(?:oz|in|gal|mm|"|″)?|oz|ounces?|gal|gallons?|inch(?:es)?|in|mm|size|sized|length|kind|color|colou?red|each|ones?|the|all|please|pls)$/.test(word) || words.tells(word) || words.names(word) !== "");
      };
      const next = parts[i + 2] ?? "";
      const measured = /\d(?:\.\d+)?\s*(?:oz|ounces?|gal(?:lons?)?|inch(?:es)?|in|mm|["″])(?![a-z])/i;
      if (describes(plain) && !/\b(?:no|not|non|without|w\/o|neither|nor|none|only|just)\b/i.test(i - 2 > 0 && !named(parts[i - 2]!) ? parts[i - 2]! : "") && !(measured.test(plain) && measured.test(out[last]!)) && !(/\b(?:no|not)\b/i.test(out[last]!) && !/\bsize\b|\d/i.test(plain)) && !(i > 2 && describes(parts[i - 2]!)) && !describes(next.replace(/[\s.!?]+$/, "")) && !/^\d+$/.test(plain) && !/\b(?:no|not|or)\b/i.test(plain) && !/\b(?:out|off|gone|cancel|skip|drop|hold|without|except|instead|never|only|just|or)\b|^\W*(?:no|not)\b|\b(?:no|not)\b.*\b(?:no|not)\b/i.test(`${out[last]!} ${plain}`)) {
        const more = ` ${plain.replace(/\b(?:each|all|the|ones?|kind|please|pls|length)\b/gi, "").replace(/ {2,}/g, " ").trim()}`;
        // "Napkins white not brown, dinner size": it goes with what they want, never with what they don't.
        const no = out[last]!.search(/[\s,]+(?:no|not)\b/i);
        out[last] = no > 0 ? `${out[last]!.slice(0, no)}${more}${out[last]!.slice(no)}${end}` : `${out[last]}${more}${end}`;
        continue;
      }
      // "Aprons, red or blue", "serving trays, square or rectangle not round".
      const either = /^([a-z]+) or ([a-z]+)(?:,? not ([a-z]+))?$/i.exec(plain);
      if (alone && i === 2 && either && either.slice(1).every((word) => !word || traitAt(word.toLowerCase())?.length === word.length) && !/\b(?:no|not|non|without|none|only|just|or|but|skip|never)\b|n['’]t\b/i.test(out[last]!)) {
        out[last] += ` ${plain}${end}`;
        continue;
      }
      const size = traitAt(plain.toLowerCase());
      if ((numbers && (/#|\bno\b|num/i.test(numbers) || (alone && !/\d(?:\.\d+)?\s*(?:oz|ounces?|gal(?:lons?)?|inch(?:es)?|in|mm|["″])?$/i.test(out[last]!.trim())))) || COMES.test(plain) || /^with (?:the |their |matching )?(?:lids?|covers?|tops?)$/i.test(plain) || (/^(?:half|full|quarter|third)(?:[ -]sized?)?$/i.test(plain) && /\b(?:pans?|sheets?|foil|trays?|covers?)\b/i.test(out[last]!) && !/\b(?:half|full|quarter|third|no|not)\b/i.test(out[last]!)) || (alone && size?.trait.what === "Size" && size.length === plain.length && i > 2)) {
        out[last] += ` ${numbers ?? plain}${end}`;
        continue;
      }
    }
    out.push(join + part);
    if (named(plain) && !/^(?:no|not|without|skip|except|hold|cancel)\b/i.test(plain)) {
      last = out.length - 1;
      things += 1;
    }
  }
  return out.join("");
}

export interface Written {
  text: string;
  /** Things in it that the list doesn't have, said as one choice of two: "gloves or shrimp". */
  also: string[];
  /** What was typed, and what it was read as. */
  slips: [string, string][];
  title?: string;
}
export function written(typed: string, words: Words, spelling: Spelling): Written {
  const shop = FOR_A_SHOP.exec(typed)?.[1];
  const [, set, title] = SHOPS.find(([test]) => shop && test.test(shop)) ?? [];
  if (set) return { text: set, also: [], slips: [], title };
  const also: string[] = [];
  const slips: [string, string][] = [];
  if (/\bfridge thermometers?\b/i.test(typed)) slips.push(["fridge", "refrigerator"]);
  let text = attached(said(spelled(typed, spelling, slips), words), words, spelling)
    // "Cancel the forks keep the napkins", "nix the forks, double the napkins".
    .replace(/\b(cancel|hold|scratch|drop|skip|nix|kill|lose|remove) ((?:the |our |my )?[a-z][a-z -]{2,30}?)(?:\s*[,;.]|\s+(?:and|but))?\s+(?:just )?(?:keep|double up on|double) (?=(?:the |our |my )?[a-z])/gi, "$1 $2, ")
    .replace(/((?:^|[,;.\n–—-]|\b(?:and|but|please|pls))\s*)(?:bin|toss|axe|kill|lose|chuck) the (?=[a-z])/gi, "$1cancel the ")
    // "5 cs napkins; hold the forks".
    .replace(/((?:^|[,;.\n–—-]|\b(?:and|but))\s*)hold (?:the )?(?!(?:off|on|up|out|my|our|your|it|them|that|this|all|until|till|for|down|by|a|an|please|pls|order|orders)\b)(?=[a-z])/gi, "$1cancel the ")
    .replace(new RegExp(`\\bcancel the (?=(?:${MATERIAL}|black|white|clear)(?: ones?| kind)?\\s*(?:$|[,;.!?\\n]))`, "gi"), "no ")
    .replace(/\bnot the ones? (?:with|that (?:has|have|say|says)|in) (?=[a-z])/gi, "no ")
    .replace(/\beps\b(?! ?\d)/gi, "foam")
    .replace(/\b(?:cept|xcept|exept|excpet)\b/gi, "except")
    .replace(/\bneither ([a-z -]{3,30}?) (?:nor|or) (?=[a-z])/gi, "no $1 or ")
    // "Would you mind pulling the straws from our order".
    .replace(/\bpull(?:ing)? (?:the |those |all |my |our )*([a-z][a-z -]{2,40}?) (?:from|off|out of) (?:(?:the|my|our|this|that) )*(?:order|list|invoice|po)\b/gi, "cancel the $1")
    // "Foam and plastic are a no go".
    .replace(new RegExp(`\\b(${MATERIAL}) (?:and|or|&) (${MATERIAL}) (?:are|is) (?:both )?(?:a )?(?:no[ -]?go(?:es)?|out|banned|not (?:ok|okay|allowed|an option))\\b`, "gi"), "no $1 or $2")
    // A bad time with one kind says nothing against the rest.
    .replace(/\b(?:(?:i|we) )?(?:got|get|been|was|were) burn(?:ed|t) (?:on|by|with) (?:(?:some|the|your|those|cheap|bad|thin|crappy) )*([^,;.!?\n]{3,40}?)(?: (?:last time|before|once|already))?(?=\s*(?:$|[,;.!?\n]))/gi, "$1")
    .replace(new RegExp(`(?<=\\b(?:gloves?|cups?|forks?|spoons?|plates?|boxes|containers?|straws?|bags?)\\b[^\\n]*[,;.!?]\\s*)(${MATERIAL}|black|white|clear) (?:is|are|would be) (?:fine|ok|okay|good|great)(?: (?:too|with (?:me|us)|by (?:me|us)))?(?=\\s*(?:$|[,;.!?\\n]))`, "gi"), "$1 only")
    .replace(/\b(single|one|two|three|four)[ -](?=(?:comp|compt|compartment|section)(?:s|ed)?\b)/gi, (_all, word: string) => `${NUMBER[word.toLowerCase()]} `)
    // "No hole flat lids" are the flat lids with no hole.
    .replace(/\b(?:no|without|w\/o|non|zero)[ -]+(?:an? |any |the )?(?:straw[ -])?(?:holes?|slots?|openings?)[ -]+((?:(?:flat|domed?|clear|black|white|plastic|\d+(?:\.\d+)? ?(?:mm|oz)|for|cups?)[ -])*(?:lids?|covers?|tops?))(?![a-z])/gi, "$1 no hole")
    // "Gloves or shrimp".
    .replace(/\b([a-z]+) or ([a-z]+)(?=\s*(?:$|[,;.!?\n]))/gi, (all, a: string, b: string) => {
      const [one, two] = [spelling.elsewhere(a), spelling.elsewhere(b)];
      if (one === two || !words.kind(one ? b : a)) return all;
      also.push(one ? a : b);
      return one ? b : a;
    });
  // "1 full cover" beside pans is the pans' cover.
  if (/\bpans?\b/i.test(text)) text = text.replace(/\b(full|half)( size(?:d)?)? (?=(?:covers?|lids?)\b)/gi, `$1$2${THIN}pan `);
  text = inFront(text)
    .replace(/\b(no|not|non|without|except) stainless[ -]steel\b/gi, "$1 stainless")
    // "No clear squeeze bottles", with nothing else asked for, is about the ones that aren't clear.
    .replace(/^(\W*(?:(?:hi|hello|please|pls|need|we need|i need|want|quote|looking for)[\s,]+)*)(?:no|non|without|zero) ([a-z]+) ((?:[a-z]+[ -]){1,2}[a-z]+)([\s.!?]*|,? (?:please|pls|thanks?|thank you)\W*)$/i, (all, lead: string, word: string, thing: string, end: string) => (spelling.either(word, thing.split(/[ -]/)) ? `${lead}${thing}, no ${word}${end}` : all));
  // "Napkins, no beverage no dispenser": two refusals with nothing between them.
  text = text.replace(/\b((?:no|not|without) (?:(?!no\b|not\b|without\b|and\b|or\b|nor\b)[a-z\d″"./-]+ ){1,3}?)(?=(?:no|not|without) (?!needed|wanted|now|today|sure|yet|too|more|longer|at\b|please|thanks)[a-z\d])/gi, (_all, one: string) => `${one.trimEnd()}${THIN}, `);
  return { text: apart(counted(gloves(ranged(text, spelling), words), words, spelling), words, spelling), also, slips };
}
