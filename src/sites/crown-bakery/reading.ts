import type { Page } from "./menu";
import { SIZES, type Size } from "./sizes";

/** A day somebody typed. */
export interface Day {
  /** Their words, without "for" or "on": "Thursday, 3 pm". */
  words: string;
  /** 0 is Sunday. */
  weekday?: number;
  /** Days from today. */
  offset?: number;
  month?: number;
  date?: number;
}

/** A diet, an allergy, or something to leave out. Only the bakery's own menu can answer one. */
export interface Need {
  /** "halal", "nut-free", "vegan" */
  label: string;
  /** The food to keep out, when it's a food a recipe would name. */
  food?: RegExp;
  vegan?: boolean;
}

/** What they ask about besides a product. */
export type Topic = "delivery" | "price" | "hours" | "place" | "photo" | "preservatives" | "keeping" | "deposit" | "writing" | "ahead" | "jobs" | "sliced" | "ready" | "dozen" | "otherSize" | "sheet";

export interface Reading {
  /** As typed, with the spaces tidied. */
  typed: string;
  /** A whole question or sentence. It's sent as it is. */
  sentence: boolean;
  /** What's left of a request once "I need" is taken off: "a dozen glazed donuts for tomorrow". */
  phrase: string;
  /** The same, without the day, its size or both, for a form that has a field for them. */
  bare: string;
  /** Only the words that can name a product. */
  rest: string;
  needs: Need[];
  day?: Day;
  /** Dozens ordered. 0 when no count was typed. */
  dozens: number;
  /** A regular order by its words. */
  trade: boolean;
  people: number;
  /** The same in their figures: "20-25". */
  crowd: string;
  size?: Size;
  topics: Set<Topic>;
}

const tidy = (text: string) => text.replace(/\s+/g, " ").trim();

const ONES = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const NUMBER = `(?:${TENS.join("|")})(?:[\\s-](?:${ONES.slice(0, 9).join("|")}))?|${ONES.join("|")}`;
/** Counted things. "Nine grain" is a bread, so a number word turns into a figure only in front of one of these. */
const COUNTED = "dozens?|doz|dz|people|persons?|pax|ppl|guests|kids|children|adults|servings?|boxe?s?|loaves|loaf|rolls?|buns?|donuts?|doughnuts?|bagels?|cupcakes?|cookies|pies|cakes?|inch|inches|in|x|by";
function figures(text: string): string {
  const value = (words: string) => {
    const [tens, ones] = words.toLowerCase().split(/[\s-]/);
    const ten = TENS.indexOf(tens!);
    return ten >= 0 ? (ten + 2) * 10 + (ones ? ONES.indexOf(ones) + 1 : 0) : ONES.indexOf(tens!) + 1;
  };
  return text
    .replace(/\b(?:a |one )?hundred\b/gi, "100")
    .replace(/\b(?:a )?couple(?: of)? (?=dozen|doz)/gi, "2 ")
    .replace(new RegExp(`\\b(${NUMBER})(?=[\\s-]+(?:${COUNTED})\\b)`, "gi"), (words) => String(value(words)))
    .replace(new RegExp(`\\b(for|feeds?|serves?|serving|by|x) (${NUMBER})\\b(?!\\s*(?:grain|days?|weeks?))`, "gi"), (_, before: string, words: string) => `${before} ${value(words)}`);
}

const HELLO = /^(?:(?:h[aå]fa adai|hello(?! kitty)|hi|hey|good (?:morning|afternoon|evening))(?: there)?[\s,.!]+)+/i;
const LEAD =
  /^(?:please\s+)?(?:(?:i|we)(?:\s+(?:would|do))?(?:\s*['’]?\s*(?:m|am|are|re|d|ll))?\s*(?:just\s+|really\s+|also\s+)?(?:need(?:ing)?|wan(?:t(?:ed)?|na)|look(?:ing)? for|like|order(?:ing)?|get|take|have|searching for|craving)(?:\s+to\s+(?:order|buy|get|pre-?order|pick up|purchase|have))?(?:\s+(?:order|buy|get)(?=\s))?|look(?:ing)? (?:for|to (?:order|buy|get))|searching for|need(?:ing)?(?: to (?:order|buy|get))?|want(?:ing)?(?: to (?:order|buy|get))?|(?:to )?(?:pre-?)?order(?:ing)?(?=\s+(?:\d|a\b|an\b|some\b|one\b))|get me|give me|got any|any)\s+/i;
const TAIL = /[\s,.!]*(?:\b(?:please|pls|plz|thanks?(?: you)?|po)\b[\s,.!]*)+$/i;
const ASKS = /^(?:so\s+)?(?:wh(?:at|ich|o|en|ere|y)(?:['’]?s|['’]?re)?|how|do|does|did|can|could|would|will|is|are|am|may|should|have you|any chance)\b/i;
const VERB = /\b(?:is|are|am|can|could|do|does|will|would|have|has|it['’]?s|i['’]?m|allergic|turning)\b/i;

/** "no nuts", "without coconut" and "nut free" are the same need. */
const FOODS: [RegExp, string, RegExp?][] = [
  [/^(?:tree ?)?nuts?$|^nuts?$/i, "nut-free", /nut|pecan|pistachio|almond/i],
  [/^peanuts?$/i, "peanut-free", /nut|pecan|pistachio/i],
  [/^walnuts?$/i, "walnut-free", /nut|pecan|pistachio/i],
  [/^gluten|^wheat|^flour/i, "gluten-free"],
  [/^(?:dairy|milk|lactose)$/i, "dairy-free"],
  [/^eggs?$/i, "egg-free"],
  [/^sugar$/i, "sugar-free"],
  [/^yeast$/i, "yeast-free"],
  [/^soy$/i, "soy-free"],
  [/^(?:pork|lard|alcohol|gelatin|meat|sesame|fat|salt|sodium|carbs?|oil|butter|corn|chicken|bacon)$/i, "food"],
];
function without(word: string): Need {
  const known = FOODS.find(([typed]) => typed.test(word));
  if (known && known[1] !== "food") return { label: known[1], food: known[2] };
  const plain = word.toLowerCase().replace(/s$/, "");
  return { label: `made without ${word.toLowerCase()}`, food: known ? undefined : new RegExp(plain, "i") };
}

const DIETS: [RegExp, Need][] = [
  [/\b(?:hall?aa?l|helal|hala)\b/gi, { label: "halal" }],
  [/\b(?:kosher|kosh[ae]|koser)\b/gi, { label: "kosher" }],
  [/\b(?:ve(?:g[ae]n|gans)|vagan)(?:[\s-]*friendly)?\b|\bplant[\s-]?based\b/gi, { label: "vegan", vegan: true }],
  [/\b(?:vegetarians?|veggie)(?:[\s-]*friendly)?\b/gi, { label: "vegetarian" }],
  [/\bketo(?:genic)?(?:[\s-]*friendly)?\b/gi, { label: "keto" }],
  [/\bpaleo\b/gi, { label: "paleo" }],
  [/\blow[\s-]?(?:carbs?|sugar|fat|sodium|salt|cal(?:orie)?s?)\b/gi, { label: "" }],
  [/\bdiabeti(?:c|cs|es)(?:[\s-]*(?:friendly|safe))?\b/gi, { label: "right for a diabetic" }],
  [/\bco?eliacs?\b/gi, { label: "gluten-free" }],
  [/\borganic\b/gi, { label: "organic" }],
  [/\bnon[\s-]?gmo\b/gi, { label: "non-GMO" }],
  [/\blactose[\s-]*intolera\w+\b/gi, { label: "dairy-free" }],
  [/\bglut[ae]n[\s-]*(?:free|fre|fee|less)?\b/gi, { label: "gluten-free" }],
];
const NOT_A_NEED = /^(?:feel|hands|toll|ganache|for|of|preservatives?|a|is|are|delivery|problem|added|idea|clue)$/i;
const PRESERVATIVES = /\b(?:(?:no|without|free of|any|zero|have|has|use)\s+)*(?:added\s+)?preser?vati?ves?(?:[\s-]*free)?\b/i;

/** "No nuts", "nut free", "allergic to eggs", "halal": read and taken out, so none of it is ever matched as a misspelling. */
function needsIn(text: string): { needs: Need[]; rest: string } {
  const needs: Need[] = [];
  let rest = text.replace(/\bfree delivery\b/gi, "delivery");
  const add = (need: Need) => {
    if (!needs.some(({ label }) => label === need.label)) needs.push(need);
    return " ";
  };
  for (const [typed, need] of DIETS) rest = rest.replace(typed, (words) => add(need.label ? need : { label: words.toLowerCase().replace(/[\s-]+/, "-") }));
  rest = rest
    .replace(/\b(?:has |with |have )?(?:an? )?(\p{L}+)[\s-]*allerg(?:y|ies|ic|en)\b/giu, (all, word: string) => (NOT_A_NEED.test(word) || /^(?:is|am|son|daughter|food|has|with|severe|i['’]?m|have)$/i.test(word) ? all : add(without(word))))
    .replace(/\b(?:allerg(?:ic|y|ies)|intoleran(?:t|ce)|sensitive)(?:\s+to\s+(\p{L}+))?/giu, (_, word?: string) => add(word ? without(word) : { label: "safe for an allergy" }))
    .replace(/(?<!\p{L})(\p{L}+)[\s-]free\b/giu, (all, word: string) => (NOT_A_NEED.test(word) ? all : add(without(word))))
    .replace(/\b(egg|sugar|flour|dairy|nut|yeast|milk)(?:less|free)\b/gi, (_, word: string) => add(without(word)))
    .replace(/\b(?:no|without|w\/o|minus|free (?:of|from)|(?:do(?:es)?n['’]?t|does not|do not) (?:have|contain)|not|zero|leave out|hold the)\s+(?:any\s+|the\s+|added\s+)?(\p{L}+)(?:\s+(?:or|and|&)\s+(\p{L}+))?/giu, (all, one: string, two?: string) => {
      if (NOT_A_NEED.test(one)) return all;
      add(without(one));
      if (two && !/^cakes?$|^breads?$/i.test(two)) add(without(two));
      return " ";
    });
  return { needs, rest: needs.length > 0 ? rest.replace(/\b(?:nuts?|friendly|safe|diet)\b\s*$/i, " ") : rest };
}

const WEEKDAY = "(?:sun|mon|tues?|wed(?:s|nes)?|wens|thu(?:rs?)?|fri|sat(?:ur|er)?)(?:day)?s?";
const DAYS = ["sun", "mon", "tue", "we", "thu", "fri", "sat"];
const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const BEFORE = "(?:(?:for|on|by|until|before|this|coming|due|pick(?:ed)? ?up|starting)\\s+)*";
const HOLIDAYS: [RegExp, Partial<Day>][] = [
  [/christmas eve/i, { month: 12, date: 24 }],
  [/christmas(?: day)?|xmas/i, { month: 12, date: 25 }],
  [/new year['’]?s? eve/i, { month: 12, date: 31 }],
  [/new year['’]?s?(?: day)?/i, { month: 1, date: 1 }],
  [/(?:4th|fourth) of july|july (?:4th|fourth)|independence day/i, { month: 7, date: 4 }],
  [/liberation day/i, { month: 7, date: 21 }],
  [/thanksgiving(?: day)?|easter(?: sunday)?/i, {}],
];
const TIME = /\b(?:at\s+|around\s+|by\s+)?(?:(?:[1-9]|1[0-2])(?::[0-5]\d)?\s*(?:am|pm|a\.m\.?|p\.m\.?)|noon)(?![\p{L}])|\b(?:in the )?(?:mornings?|afternoons?|evenings?)\b|\bat (?:[1-9]|1[0-2])(?::[0-5]\d)?\b/giu;

const capital = (text: string) => text.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
/** "for thursday" is written "for Thursday". */
export const proper = (text: string) => text.replace(new RegExp(`\\b(?:(?:sun|mon|tues|wednes|thurs|fri|satur)days?|${MONTH.replace("|may", "").replace("mar(?:ch)?", "march")}(?=\\s+\\d)|christmas|easter|thanksgiving|new years?)\\b`, "gi"), capital);

/** The one day they named. Two days, or "every Monday", isn't a pickup day; it stays in their words. */
function dayIn(text: string, holidays: boolean): { day?: Day; rest: string } {
  const spots: { at: string; day: Partial<Day>; words: string }[] = [];
  let rest = text;
  const take = (pattern: RegExp, read: (words: string) => Partial<Day>) => {
    rest = rest.replace(pattern, (at) => {
      const words = tidy(at.replace(new RegExp(`^${BEFORE}`, "i"), ""));
      spots.push({ at, day: read(words.toLowerCase()), words });
      return " ";
    });
  };
  if (holidays) for (const [name, day] of HOLIDAYS) take(new RegExp(`\\b(?:for|on|by|before)\\s+${name.source}\\b`, "gi"), () => day);
  take(new RegExp(`\\b${BEFORE}(?:the )?${MONTH}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?\\b`, "gi"), (w) => ({ month: MONTHS.indexOf(w.replace(/^the /, "").slice(0, 3)) + 1, date: Number(/\d+/.exec(w)![0]) }));
  take(new RegExp(`\\b${BEFORE}(?:the )?\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b`, "gi"), (w) => ({ month: MONTHS.findIndex((m) => new RegExp(`\\b${m}`).test(w)) + 1, date: Number(/\d+/.exec(w)![0]) }));
  take(/\b(?:for|on|by|before)\s+(?:the )?\d{1,2}(?:st|nd|rd|th)\b(?!\s*(?:birthday|b-?day|anniversary|bday|inning))/gi, (w) => ({ date: Number(/\d+/.exec(w)![0]) }));
  take(/\b(?:(?:for|on|by|before)\s+)?(?:1[0-2]|[1-9])\/(?:3[01]|[12]\d|[1-9])\b(?!\/)/g, (w) => ({ month: Number(w.split("/")[0]), date: Number(w.split("/")[1]) }));
  take(/\b(?:(?:for|by|on)\s+)?(?:the )?day after tomorrow\b/gi, () => ({ offset: 2 }));
  take(/\b(?:(?:for|by|on)\s+)?(?:tomm?orr?ow|tmrw?|tmw)\b/gi, () => ({ offset: 1 }));
  take(/\b(?:(?:for|by)\s+)?(?:today|tonight|right now|later today|this (?:morning|afternoon|evening))\b/gi, () => ({ offset: 0 }));
  take(new RegExp(`\\b(?:${BEFORE}(?:next|every|each)\\s+|(?:${BEFORE})next\\s+)(?:${WEEKDAY}|week(?:end)?|month|day|other \\w+)(?:(?:\\s*(?:,|and|&)\\s*(?:every )?)${WEEKDAY})*\\b`, "gi"), () => ({}));
  take(/\b(?:every|each) (?:other )?(?:day|morning|afternoon|evening|week|weekend|month)\b|\b(?:daily|weekly|monthly)\b|\b(?:a|per) (?:day|week|month)\b/gi, () => ({}));
  take(new RegExp(`\\b${BEFORE}(?:the )?(?:this )?weekends?\\b`, "gi"), () => ({}));
  take(/\b(?:for |in )(?:\d+|a|one|two|three|a few) (?:days?|weeks?)(?: from now)?\b/gi, () => ({}));
  take(new RegExp(`\\b${BEFORE}${WEEKDAY}\\b(?!['’]s)`, "gi"), (w) => ({ weekday: DAYS.findIndex((d) => w.startsWith(d)) }));
  const times: string[] = [];
  if (spots.length > 0 || /\b(?:pick ?up|for|by|at)\s+(?:at\s+)?\d{1,2}(?::\d\d)?\s*(?:am|pm)\b/i.test(rest)) {
    rest = rest.replace(TIME, (at) => {
      times.push(tidy(at.replace(/^(?:at|by|around|in the)\s+/i, "")));
      return " ";
    });
  }
  rest = rest.replace(/\b(?:every ?day|daily|weekly|(?:a|per|each|every) (?:week|month|day)|asap|now|early)\b/gi, " ");
  if (spots.length === 0) return { rest };
  const named = spots[0]!;
  const words = [proper(capital(named.words)), ...times].join(", ").replace(/, (?=(?:morning|afternoon|evening)s?$)/i, " ");
  return { rest, day: spots.length > 1 || /\b(?:every|each|next|daily|weekly|monthly|(?:a|per) (?:day|week|month))\b/i.test(named.at) || /days$/i.test(named.words) ? { words: spots.length > 1 || /\b(?:every|each|daily|weekly|monthly|per)\b|^a /i.test(named.at) ? "" : words } : { words, ...named.day } };
}

/** The size named, in any of the ways people type it: "9 inch", "8x12", "12 by 8". */
function sizeIn(query: string): { size: Size; text: string } | null {
  const pair = /\b(8|12|16|18|24)\s*(?:"|”|in(?:ch(?:es)?)?)?\s*(?:x|×|by)\s*(8|12|16|18|24)\b\s*(?:in(?:ch(?:es)?)?\b|"|”)?/i.exec(query);
  if (pair) {
    const [h, w] = [Number(pair[1]), Number(pair[2])].sort((a, b) => a - b);
    const size = SIZES.find((s) => !s.round && s.h === h && s.w === w);
    return size ? { size, text: pair[0] } : null;
  }
  const round = /\b(?:9|nine)[\s-]*(?:in(?:ch(?:es)?)?\b|"|”)(?:\s*rounds?\b)?/i.exec(query);
  return round ? { size: SIZES[0]!, text: round[0] } : null;
}

const HEADS = "(?:people|persons?|pax|ppl|guests|servings?|kids|children|adults|students|employees|coworkers|co-workers|heads|friends|staff)";
const PEOPLE = new RegExp(
  `\\b(?:(?:good |enough )?(?:for|feeds?|serves?|serving|feeding|party of|group of)\\s+(?:about\\s+|around\\s+|up to\\s+|a party of\\s+|a group of\\s+)?)?(\\d{1,4})(?:\\s*(?:-|–|to)\\s*(\\d{1,4}))?\\s*${HEADS}\\b` +
    `|\\b(?:good |enough )?(?:for|feeds?|serves?|serving|feeding|party of|group of)\\s+(?:about\\s+|around\\s+|up to\\s+)?(\\d{1,4})(?:\\s*(?:-|–|to)\\s*(\\d{1,4}))?\\b(?!\\s*(?:in\\b|inch|x|×|by\\b|"|dozen|doz|\\p{L}))`,
  "iu",
);
const TRADE = /\b(?:wholesale(?:rs?)?|whole sale|restaurants?|bulk|hotels?|caf[eé]s?|cater(?:er|ers|ing)|kitchens?|resale|resell|(?:regular|standing|recurring) (?:orders?|supply)|supplier|school lunch(?:es)?|food trucks?)(?![\p{L}])/giu;
/** "20 dozen", "half a dozen". The Half-Half dozen is a box they sell, so its name is left alone. */
const DOZENS = /(?<![\p{L}\d])(?:(\d+)\s*|half (?:a |of a )?|1\/2 |a few |several |a |per )?(?:dozens?|doz|dz)(?![\p{L}])(?:\s+(?:box(?:es)?\s+)?of\b)?/giu;
/** "24 rolls", "12 pack". "9 grain" is a bread, and 4 in is a size. */
const COUNT = /(?<![\d.x×/#$-])\b(\d{1,4})\b(?!\s*(?:[-"”″']|in\b|inch|inches|x\b|×|by\b|grain|th\b|st\b|rd\b|tiers?|layers?|years?|yrs?|yo\b|\d))(?<!(?:x|×|by|-|number|no\.)\s*\d{1,4})(?=\s*\p{L})/iu;
/** "12 pack", "2 loaves of" */
const PACKS = /(?<![\d.x×/#$-])(\d+)[\s-]*(?:loaf|loaves|box(?:es)?|bags?|trays?|packs?|pk|pcs?|pieces?|orders?|cases?|ct|count)\b(?:\s+of\b)?/gi;
/** "a loaf of", "a box of" */
const HOLDER = /\b(?:an?|one|some|\d+)?\s*(?:box(?:es)?|bags?|loaf|loaves|trays?|packs?|slices?|pieces?|orders?|cases?)\s+of\b/gi;

/** Words that hold a question together. None of them names a product. */
const GLUE = new Set(
  ("a an the of for and & or with in on at to by from my our your ur you u i we me us it its this that these those them they he she his her " +
    "what whats which who when where how why do does did can could would will is are am was be been may should have has had having got get getting give make makes made making sell sells sold selling carry carries bake bakes baked offer offers order orders ordering buy buying purchase pre preorder " +
    "want wants need needs like looking look find see show tell know about any anything something some somethin thing things there here all every each other else also still yet just only even really " +
    "available availability stock left kind kinds type types sort sorts flavor flavors flavour flavours option options choice choices variety varieties selection menu list lists items item product products " +
    "please pls thanks thank hello hi hey hafa adai good morning guys guy sir maam mam po crown bakery bakerys come comes coming go going pick up put add added adding use used using eat take try bring serve ready " +
    "contain contains containing include includes included inside top topped filled filling free if so as but because than then too very more most much many few several lot lots per week weekly daily day days " +
    "son sons daughter daughters wife husband mom mother dad father kid kids boy girl friend friends coworker office work family him new one ones im id well right now near around guam usually always fresh freshly whats").split(" "),
);
/** Glue that is also part of a printed name. */
const NAMED_GLUE = /\bcake pops?\b/i;

const TOPICS: [Topic, RegExp, Page?][] = [
  ["delivery", /\bdeliver(?:y|ies|ed|ing|s)?\b(?:\s+(?:to|in|fee|charge|cost)\s+(?:\p{L}+))?|\bship(?:ping|ped)?\b/giu],
  ["photo", /\b(?:edible (?:photos?|pictures?|images?|prints?)|photos?|pictures?|pics?|fotos?|images?|edible)\b(?:\s+print(?:s|ed)?)?/gi, "cakes"],
  ["writing", /\b(?:write|writing|inscription|lettering)\b(?:\s+(?:names?|messages?|happy birthday|something|words))?/gi, "cakes"],
  ["deposit", /\bdeposits?\b|\bdown ?payments?\b|\bpay(?:ing)? (?:online|in (?:the )?(?:shop|store))\b/gi],
  ["price", /\bhow much(?: money)?(?: is| are| for| does| do| would| will)?\b|\bpric(?:e|es|ed|ing)(?: list)?(?: of| for)?\b|\bcosts?\b|\bcheap(?:est|er)?\b|\bexpensive\b|\bbudget\b/gi],
  ["ahead", /\bhow (?:far|long|early|much notice|many days|soon)(?:\s+(?:ahead|in advance|before|of notice))?\b|\b(?:far )?ahead\b|\b(?:in )?advance(?:d)?(?: notice)?\b|\blead ?times?\b|\bcut ?off(?: time)?\b|\bdeadline\b/gi],
  ["hours", /\b(?:hours?|open(?:ing)?|clos(?:e|ed|es|ing)|what time)\b/gi],
  ["place", /\b(?:where(?:['’]?s| is| are)?|address|locat(?:ed|ion|ions)|directions?|parking)\b/gi],
  ["jobs", /\b(?:jobs?|hiring|hire|careers?|vacanc(?:y|ies)|apply|job application|employment)\b/gi],
];
const KEEPING = /\bhow long (?:does|do|will|can|is)\b[^?]*\b(?:last|keep|good|stay)\b|\bhow (?:do|to|should|can)\b[^?]*\b(?:stor(?:e|ed)|keep)\b|\b(?:freez\w*|refrigerat\w*|shelf life|storage|expir\w*|go(?:es)? bad)\b/i;
const READY = /\bsame[\s-]?day\b|\b(?:ready|pre)[\s-]?(?:made|to go)\b|\blast[\s-]?minute\b|\bon the spot\b|\bgrab (?:and|n) go\b|\bwalk[\s-]?in\b|\boff the shelf\b/gi;
const SHEET = /\b(?:(?:half|full|quarter|1\/2|1\/4|whole|large|big)[\s-]*)?(?:sheet|slab|sheetcake)s?\b(?=\s*cakes?\b)?/gi;

/** What someone means by what they typed. `page` decides what a day or a number stands for. */
export function reading(page: Page, query: string): Reading {
  const typed = tidy(query);
  const topics = new Set<Topic>();
  const greeted = tidy(typed.replace(/[“”]/g, '"').replace(HELLO, ""));
  const asks = ASKS.test(greeted) || /[?.!,]\s*(?:do|can|could|is|are|what|which|how|will)\b/i.test(greeted) || /\b(?:can|do|could|will) (?:you|u|i|we)\b/i.test(greeted);
  const led = tidy(greeted.replace(LEAD, "").replace(TAIL, "").replace(/[?!.]+$/, ""));
  const long = greeted.split(" ").length;
  const sentence = (asks && long >= 3) || (/\?$/.test(greeted) && long >= 3) || (long >= 5 && VERB.test(led));
  const phrase = sentence ? greeted : led;

  let rest = figures((asks ? greeted : led).replace(/[?!]/g, " ").replace(/\bw\/(?!o\b)\s*/gi, "with "));
  rest = rest.replace(/\bwith(?:out)?\s+no\s+/gi, "no ").replace(/\b(?:without(?: the)?|minus)\s+ganache\b|\bganache[\s-]free\b/gi, "no ganache");
  if (PRESERVATIVES.test(rest)) {
    topics.add("preservatives");
    rest = rest.replace(PRESERVATIVES, " ");
  }
  const { needs, rest: fed } = needsIn(rest);
  rest = fed;
  if (KEEPING.test(rest)) {
    topics.add("keeping");
    rest = rest.replace(/\bhow long\b|\b(?:last|lasts|keep|stay|stor(?:e|ed|age)|freez\w*|refrigerat\w*|shelf life|expir\w*|bad|long|frozen)\b/gi, " ");
  }

  const { day, rest: undated } = dayIn(rest, page !== "cakes");
  const today = day?.offset === 0;
  rest = undated;
  if (READY.test(rest) || (today && page === "cakes")) topics.add("ready");
  rest = rest.replace(READY, " ");

  const crowd = PEOPLE.exec(rest);
  if (crowd) rest = rest.replace(crowd[0], " ");
  const people = crowd ? Math.max(...crowd.slice(1).map((n) => Number(n ?? 0))) : 0;

  const figure = crowd ? tidy(crowd.slice(1).filter(Boolean).join(" to ")) : "";

  const sized = page === "cakes" ? sizeIn(rest) : null;
  if (sized) rest = rest.replace(sized.text, " ");
  if (page === "cakes" && !/shortcakes?/i.test(rest)) {
    rest = rest.replace(/\bsheet ?cakes?\b/gi, "sheet cake").replace(SHEET, () => {
      topics.add("sheet");
      return " ";
    });
  }
  if (!sized && /\b\d{1,2}\s*(?:x|×|by)\s*\d{1,2}\b|\b\d{1,2}[\s-]*(?:in(?:ch(?:es)?)?\b|"|”)/i.test(rest)) topics.add("otherSize");

  let dozens = 0;
  if (!/half[\s-]*(?:and[\s-]*|n[\s-]*)?half/i.test(rest)) {
    for (const match of rest.matchAll(DOZENS)) {
      topics.add("dozen");
      dozens = Math.max(dozens, /half|1\/2/i.test(match[0]) ? 0.5 : Number(match[1] ?? 1));
    }
    rest = rest.replace(DOZENS, " ");
  }
  rest = rest.replace(PACKS, (_, n: string) => {
    dozens = Math.max(dozens, Number(n) / 12);
    return " ";
  }).replace(HOLDER, " ");
  const count = COUNT.exec(rest);
  if (count) {
    dozens = Math.max(dozens, Number(count[1]) / 12);
    rest = rest.replace(new RegExp(`(?<!\\d)${count[1]}(?!\\d)`), " ");
  }
  rest = rest.replace(/\b(?:trays?|platters?)\b/gi, " ");
  // "Something for hot dogs" is the bun.
  if (page === "breads") rest = tidy(rest).replace(/^(?:something |anything |breads? |buns? |rolls? )?for (?:my |the |our )?(hot ?dog|(?:ham)?burger|slider)s?$/i, "$1 buns");
  if (sized) rest = rest.replace(/\bhow (?:big|large|many(?: people)?)\b|\b(?:feeds?|serves?|serving)\b/gi, " ");
  if (page !== "donuts") {
    rest = rest.replace(/\b(?:what |which |how (?:big|large) )?(?:a )?sizes?\b/gi, () => {
      if (people === 0 && !sized) topics.add("otherSize");
      return " ";
    });
  }
  rest = rest.replace(/\bassort(?:ed|ment)\b|\bmix(?:ed)?\b(?!\s*berr)/gi, " ");
  if (page === "donuts") rest = rest.replace(/\bspecials?\b/gi, " ");
  const trade = rest.search(TRADE) >= 0;
  rest = rest.replace(TRADE, " ");

  for (const [topic, words, only] of TOPICS) {
    if (only && only !== page) continue;
    if (rest.search(words) < 0) continue;
    // "Open face" and "message" are only topics inside a question or on their own.
    if ((topic === "hours" || topic === "place") && !asks && tidy(rest.replace(words, " ")).split(" ").filter(Boolean).length > 1) continue;
    topics.add(topic);
    rest = rest.replace(words, " ");
  }
  if (/\bsliced\b/i.test(rest)) topics.add("sliced");

  const kept = tidy(rest.replace(/[^\p{L}\p{N}\s"”″'’/().&-]/gu, " "))
    .split(" ")
    .filter((word) => word && !GLUE.has(word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")) && /[\p{L}\p{N}]/u.test(word));
  rest = NAMED_GLUE.test(rest) ? tidy(rest) : kept.join(" ");

  // What goes in a box beside a day field: their words, with the day only in the field.
  const dayless = day?.words && !sentence ? tidy(dayIn(phrase, page !== "cakes").rest) : phrase;
  const bare = sentence ? phrase : tidy((sized ? dayless.replace(sized.text, " ") : dayless).replace(/\b(?:for|on|by)\s*$/i, " "));
  return { typed, sentence, phrase, bare, rest, needs, day, dozens, trade, people, crowd: figure, size: sized?.size, topics };
}
