import { dietRequest, FOODS, putOff, saysNo, signature } from "../../kit/diet";
import { refusals, ruledOut as printsWhatTheyRefused, turnsAway } from "../../kit/guard";
import { splitOrder } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { fold, searchItems } from "../../kit/search";
import { ABOUT_STOCK, ALWAYS_STRANGE, ASKED_WITH, ASKS_FOR, MISSPELLED, NOISE, NOT_OURS_ALONE, NOT_READ, PLAINLY, TURNS } from "./chat";
import { dayIn, OPENING, weekdayIn, type DayTyped } from "./days";
import { custom, FILLINGS, FROSTINGS, noticeText, pages, type Item, type Page } from "./menu";
import { doorsNote, holidayNote } from "./opening";
import { donutDays, holidayOn, monthDay, nextShopDay, type OrderClock } from "./order-clock";
import { holidayLine, limitLines, rule, type Order } from "./rules";
import { PER_BAG, shorthand } from "./shorthand";
import { sizeFor, SIZES, type Size } from "./sizes";

/** The only answer to an allergy, a diet or "does it contain". */
export const CANT_TELL = "We can’t tell from here. Ask the bakery.";
export const NO_MATCH = "We couldn’t match that wording. Ask the bakery.";
/** Over any list where a word was left over. */
export const CLOSEST = "These come closest. Your question goes as you typed it.";
/** Siopao comes both ways, so turning one down has an answer. */
const COMES = { mild: "The menu has a mild chicken siopao. Ask the bakery to confirm.", spicy: "The menu has a spicy chicken siopao. Ask the bakery to confirm." };
const HEAT = { spicy: "(?:spicy|spice|spiciness|spicey|hot)", mild: "mild" };
const refusal = (heat: string) =>
  new RegExp(
    `(?:\\b(?:but|and)\\s+)?\\b(?:no|not|none|non|nothing|never|without|w\\/o|wout|minus|except(?: for)?|skip(?:ping)?|avoid|omit|drop|hold|leave (?:out|off)|keep out|forget|(?:any(?:thing)?|all|everything) but|other th[ae]n|besides|instead of|rather than|less|(?:don['’]?t|do not|doesn['’]?t|does not|can['’]?t|cannot|won['’]?t) (?:like|want|need|eat|do|handle|have|take|send|give me|add))[\\s-]+(?:(?:too|so|very|that|the|any|really|a|an)\\s+)*${heat}(?=\\s*(?:$|[,;.!?]|(?:and|or|nor|but|please|pls|for|siopao|ones?|kinds?|versions?|thanks|either|though|tho)\\b))(?:\\s+(?:ones?|kinds?|versions?)\\b)?|\\b${heat}[\\s-]free\\b|\\b${heat}(?: (?:ones?|kinds?|versions?))? (?:out|off)\\b`,
    "giu",
  );
/** Turned down in a word or two, and the other one asked for by itself: "mild only". */
const TURNED = { spicy: [refusal(HEAT.spicy), /\b(?:only|just) mild\b|\bmild (?:ones? )?only\b/giu], mild: [refusal(HEAT.mild), /\b(?:only|just) spicy\b|\bspicy (?:ones? )?only\b/giu] };
const turnedHeat = (typed: string) => (["spicy", "mild"] as const).filter((heat) => TURNED[heat].some((words) => typed.search(words) >= 0));
/** The bakery's own rule for a cake they can walk out with. It names no flavor, because nobody can say which are in. */
const READY_MADE = "Most flavors are ready made as 9-inch rounds, with some 8 × 12 in popular flavors and 12 × 16 in chiffon. Ask which are in.";
const READY = /\b(?:same[ -]day|(?:ready|pre|already)[ -]?made|ready to go|ready (?:to|for) pick[ -]?up|last[ -]minute|walk[ -]?ins?|off the shelf|right now|(?:in|at|from) (?:the|your) (?:store|shop|case|display)|in[ -](?:store|shop|stock))\b/gi;
/** "Any cakes ready", unless they say a later day. */
const READY_NOW = /(?<=\b(?:any|any cakes?|anything|something|what(?:['’]?s| is|s)?) )ready\b/gi;
/** For a policy the bakery doesn't publish. */
export const NOT_GIVEN = "The menu doesn’t say. Ask the bakery.";
/** The bakery publishes no terms for these, so there's no day and no guarantee. */
const REGULAR = "For a regular or large order, ask the bakery to confirm the quantity and the day.";
/** Over a sentence with words in it that aren't plain searching or ordering. */
export const UNSURE = "We may have read that wrong, so we haven’t guessed.";

export interface Dated {
  named: Item[];
  others: Item[];
}
export interface Found {
  rows: Item[];
  heading: string;
  /** How many items, when every word they typed was understood. Otherwise 0, and nothing is counted. */
  count: number;
  /** The rows are near what they asked for, not the thing itself. */
  close: boolean;
  /** What to know about the day they typed, straight from `rule`. */
  dates: string[];
  /** The bakery's own published rules that answer what they asked. */
  notes: string[];
  /** Cake sizes to pick from: the one that serves as many as they said, or all four when their numbers leave it open. Never picked for them. */
  sizes: Size[];
  /** A regular order: a trade word, or 5 dozen up. */
  regular: boolean;
  /** An allergy, a diet or a question about the shop. It gets its line and Ask, and nothing else. */
  only: boolean;
  /** Parts of an order that nothing on any page matches, as typed. */
  missing: string[];
  /** What they turned down by name. None of the rows is one of these. */
  left?: string[];
  /** We may have misread the sentence, so the rest of this stays put away until they ask for it. */
  held?: boolean;
  /** With no rows, what a date would be about: the items their words name, and the others, which no line names. */
  dated?: Dated;
  /** "Rye, no pullman, donuts and carrot cake": the list after the no may be wanted or not. It isn't on any row, and they're asked once. */
  ask?: string;
  /** The page they named a kind from: "what cakes have coconut" on the breads page. */
  /** They've typed the beginning of a name on this page, so the other pages have nothing to doubt. */
  begun?: true;
  elsewhere?: Page;
}

/** What can be read out of their words. It finds items and rules, and never fills in the form. */
export interface Read {
  typed: string;
  day: DayTyped | null;
  /** A size they wrote themselves, such as 8 x 12. */
  size?: Size;
  /** Every size or half sheet they named, as typed. */
  sizeWords: string;
  photo: boolean;
  people: number;
  /** How many groups that adds up. */
  groups: number;
  /** "2 cakes for 15": the numbers don't settle on a size. */
  open: boolean;
  /** What's left once the day, the size and the head count are out. */
  rest: string;
}

const unique = <T>(list: T[]) => [...new Set(list)];
const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
const stem = (word: string) => word.toLowerCase().replace(/s$/, "");
const SPELLED: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const UNITS = "one|two|three|four|five|six|seven|eight|nine";
const NUMBER = `(?:(?:twenty|thirty|fou?rty|fifty|sixty|seventy|eighty|ninety)(?:[\\s-]+(?:${UNITS}))?|(?:a|one) hundred|${Object.keys(SPELLED).join("|")})`;
const figure = (words: string) => (/hundred/i.test(words) ? 100 : words.toLowerCase().split(/[\s-]+/).reduce((sum, word) => sum + (word === "one" ? 1 : (SPELLED[word] ?? 0)), 0));
/** Sizes and head counts in words: "six inch rolls", "eight by twelve", "cake for twenty". Any other number word stays, since it may be only an amount. */
const figures = (text: string) =>
  text
    .replace(new RegExp(`\\b(?:(an?|one|two|three|four|\\d{1,2})\\s+)?dozen\\s+(?=(?:${HEADS})\\b)`, "gi"), (_, many: string | undefined) => `${12 * (Number(many) || SPELLED[many?.toLowerCase() ?? ""] || 1)} `)
    .replace(new RegExp(`\\b(${NUMBER})(?=[\\s-]*(?:in(?:ch(?:es)?)\\b|"|(?:${HEADS})\\b))`, "gi"), (words: string) => `${figure(words)}`)
    .replace(new RegExp(`\\b(${NUMBER})\\s*(?:by|x|×)\\s*(${NUMBER})\\b`, "gi"), (_, a: string, b: string) => `${figure(a)} x ${figure(b)}`)
    .replace(new RegExp(`(?<=\\b(?:for|feeds?|serves?|serving|feeding|(?:party|group|crowd|table|class|family|team) of)\\s+(?:about |around |up to )?)(${NUMBER})(?=\\s*(?:$|[,.;!?]|(?:to|or|on|at|by|with|and|please|pls|this|next|but|no|not|without|who|that|if)\\b))`, "gi"), (words: string) => `${figure(words)}`);
const A_SIZE = `(?:\\d{1,2}\\s*(?:x|×|by)\\s*\\d{1,2}|\\d{1,2}[\\s-]*(?:in(?:ch(?:es)?)?\\b|"|”)|(?:half|full|quarter)[\\s-]+sheets?\\b)(?:[\\s-]*(?:rounds?|cakes?|sizes?|ones?)\\b)?`;
/** "No 9 inch, carrot cake": a size they turn down isn't one they want, and it says nothing about the cake after it. With "or" after it, it's one list, and we can't tell. */
const NO_SIZE = new RegExp(`\\b(?:no|not|without)\\s+(?:an?\\s+|the\\s+)?${A_SIZE}(?:\\s*(?:,|\\bor\\b|\\band\\b)\\s*${A_SIZE}(?=\\s*(?:$|[,;.!?)])))*(?=\\s*(?:$|[,;.!?)]|(?:for|on|by|this|next|please|pls|thanks?|today|tomorrow)\\b))(?![^;.!?)]*\\b(?:or|nor)\\b)`, "gi");
/** French rolls come by the inch, so there the size is the item. */
const withoutSizes = (text: string) => (BY_THE_INCH.test(text) ? text : text.replace(NO_SIZE, " ")).replace(/^\s*[,;.]\s*/, "");
const TURN = "(?:time|week|month|year|order)";
/** Only the name of something on the menu, whatever amount stands before it. */
const isName = (piece: string) => (learn(), piece.trim() !== "" && onlyNames(piece.replace(AMOUNTS, "")));
const bareOf = (piece: string) => tidy(piece.replace(AMOUNTS, "").replace(/^(?:the|my|our|your)\s+/i, ""));
const NAME = "([^,.;!?]+?)";
const NAME_ENDS = "(?=\\s*(?:$|[,.;!?]|\\b(?:and|plus|please|pls|plz|thanks?|this|next|today|tomorrow|tmrw?|on|by)\\b))";
const NOT_DO = "(?<!\\b(?:don['’]?t|do not|never|no|not|won['’]?t|can['’]?t|cannot|without)\\s+(?:[\\p{L}'’]+\\s+){0,2})";
/** "Swap challah in for the rye", "swap in challah for rye" and "sub challah for rye" bring the challah in. */
const SWAPPED_IN = [
  new RegExp(`${NOT_DO}\\b(?:swap|sub|substitute|switch|trade|change|put)\\s+in\\s+${NAME}\\s+(?:for|in place of|instead of)\\s+${NAME}${NAME_ENDS}`, "giu"),
  new RegExp(`${NOT_DO}\\b(?:swap|sub|substitute|switch|trade|change|put)\\s+${NAME}\\s+in\\s+(?:for|in place of|instead of)\\s+${NAME}${NAME_ENDS}`, "giu"),
  new RegExp(`${NOT_DO}\\b(?:sub|substitute)\\s+${NAME}\\s+for\\s+${NAME}${NAME_ENDS}`, "giu"),
];
/** "Substitute rye with challah" takes the rye out. */
const SWAPPED_OUT = new RegExp(`${NOT_DO}\\b(?:sub|substitute)(?:\\s+out)?\\s+${NAME}\\s+with\\s+${NAME}${NAME_ENDS}`, "giu");
function swaps(text: string): string {
  const put = (all: string, wanted: string, gone: string) => (isName(wanted) && isName(gone) ? `no ${bareOf(gone)}; ${wanted}` : all);
  return SWAPPED_IN.reduce((said, words) => said.replace(words, put), text).replace(SWAPPED_OUT, (all: string, gone: string, wanted: string) => put(all, wanted, gone));
}
/** "Why is there no challah?" and "you don't have any rye?" ask for it. */
const ASKED_WHY = /\b(?:why (?:is|are|was|were)(?: there|n['’]?t there)?|how come(?: (?:there(?:['’]?s| is| are)|you (?:guys )?have))?|why (?:do|did) you (?:guys )?have|why)\s+(?:no|not any|any)(?: more)?\s+(?=[\p{L}\d])/giu;
const NEVER_HAVE = /\b(?:how come|why)(?: (?:do|is it))? you (?:guys )?(?:never|don['’]?t(?: ever)?) (?:have|sell|make|carry)(?: any)?\s+(?=[\p{L}\d])/giu;
const HAVE_NO = /(?:^|(?<=[,.;!?]\s*))(?:so\s+)?(?:(?:you|u|y['’]?all)(?: guys)? (?:have no|got no|(?:don['’]?t|do not) (?:have|sell|make|carry)(?: any)?)|(?:do|don['’]?t) you (?:guys )?(?:not )?have(?: any)?|there['’]?s no|no more)\s+([^,.;!?]+?)(?:\s+(?:left|today|anymore))?\s*\?/giu;
/** "No donuts, just glazed": one kind of what they say no to is all they want. */
const JUST_ONE = /(?:^|(?<=[.;!?]\s*))no\s+(?:more\s+)?([\p{L}\s]+?)\s*[,;.]?\s+(?:just|only)\s+(?=\S)/iu;
const justOne = (text: string) => {
  const [, kind = ""] = JUST_ONE.exec(text) ?? [];
  return kind !== "" && tokens(kind).every(kindOf);
};
/** "Rye(no) challah(yes)", "rye: no, challah: yes" and "rye no challah yes" are a list with an answer after each name. */
const ANSWERED = /\s*([^()=:,;.!?]+?)\s*(?::|=|\(|\s)\s*(yes|yep|yeah|no|nope)\b\s*\)?\s*(?:[,;.]|and\b|but\b)?/giuy;
function answered(text: string): string {
  if (!/\b(?:yes|yep|yeah)\b/i.test(text) || !/\bno(?:pe)?\b/i.test(text)) return text;
  const said = [...text.matchAll(ANSWERED)];
  const end = said.reduce((sum, [all]) => sum + all.length, 0);
  learn();
  if (said.length < 2 || !/^\s*(?:please|pls|thanks?|thank you)?[\s.!]*$/i.test(text.slice(end)) || !said.every(([, name]) => onlyNames(name!.replace(AMOUNTS, "")))) return text;
  const those = (yes: boolean) => said.filter(([, , answer]) => /^y/i.test(answer!) === yes).map(([, name]) => name!);
  return `${those(true).join(", ")}${those(false).map((name) => `, no ${name}`).join("")}`;
}
/** "Between 20 and 30" is 20 to 30, and "half and half" is one donut box, before anything is split at the "and". */
/** "Any cake as long as it isn't mocha". */
const AS_LONG_AS = /\s*,?\s*\b(?:as|so) long as (?:it|they|that)(?:(?:['’]?s| is| are|['’]?re) not| (?:isn['’]?t|aren['’]?t|ain['’]?t|doesn['’]?t have|don['’]?t have)) (?:an? |any )?/gi;
export const joined = (text: string) =>
  withoutSizes(figures(swaps(answered(unsigned(shorthand(text, isName)))).replace(/\s*\n+\s*/g, "\n").trim().replace(/(?<![,;.!?])\n/g, ", ")))
    // Everything on the 86 list is out.
    .replace(/^\s*(?:the )?86(?:['’]?d)?(?: list)?\s*:\s*(.+)$/isu, (_, list: string) => `no ${list.split(/\s*(?:[,;\n]|\band\b)\s*/i).filter(Boolean).join(" or ")}`)
    .replace(/(\d\s*)cs\b/gi, "$1cases")
    .replace(/\bw(?=\s+\p{L})/giu, "with")
    .replace(AS_LONG_AS, " but not ")
    .replace(/\b(?:oh )?no,? wait\b[\s,.!-]*/gi, " ")
    // "Chocolate cake, nuts are ok, no coconut": what they don't mind isn't what they ask for.
    .replace(/(?<=\p{L}\s*[,;.]\s*|\b(?:and|but)\s+)(?:the )?(\p{L}+) (?:is|are) (?:totally |all |perfectly )?(?:ok(?:ay)?|fine|good|allowed)(?=\s*(?:$|[,;.!]|\bbut\b))/giu, (all: string, food: string) => (LEFT_OUT.has(singular(food)) || HEALTH.test(food) || singular(food) === "coconut" ? " " : all))
    // The shop's own shelf, their other supplier, and "(x rye)".
    .replace(/(?:^|(?<=[,.;!?]\s*))(?:(?:we['’]?re|we are|i['’]?m)\s+)?(?:all )?(?:out of|no more) (?:space|room) for\s+(?:the |any more |more )?([^,.;!?]+?)\s*(?:[,.;]\s*(?:so\s+)?|\bso\b\s*)(?=\S)/giu, (all: string, name: string) => (isName(name) ? `no ${bareOf(name)}; ` : all))
    .replace(/(?:^|(?<=[,.;!?]\s*))(?:my|our) (?:other|usual) (?:guy|supplier|vendor|bakery|baker|place)\s+(?:brings?|has|does|sends?|makes?|sells?)\s+(?:us\s+|me\s+)?([^,.;!?]+?)\s*[,.;]\s*(?=\S)/giu, (all: string, name: string) => (isName(name) ? `no ${bareOf(name)}; ` : all))
    .replace(/\s*\(\s*x\s+([^()]+?)\s*\)/giu, (all: string, name: string) => (isName(name) ? `, no ${bareOf(name)}` : all))
    .replace(/^\s*(?:we|i)\s+(?:(?:don['’]?t|do not) have (?:any )?more|have no more|ran out of)\s+([^,.;!?]+?)\s*[,.;]?\s+(?:so\s+)?(?:can|could|may) (?:we|i|you) (?:please )?(?:get|have|send(?: us)?|bring(?: us)?)\s+(\d+)(?:\s+(?:more|cases?|dozen|trays?|loaves|boxe?s?))*\s*(?:please|pls)?\s*[.!?]*$/iu, (all: string, name: string, many: string) => (isName(name) ? `${many} dozen ${name}` : all))
    .replace(/\b(no|without|minus)\s+([^,.;!?]+?)\s*,?\s+(?:plus|also|and also)\s+([^,.;!?]+?)(?=\s*(?:$|[,.;!?]))/giu, (all: string, no: string, name: string, more: string) => (isName(name) && isName(more) ? `${no} ${name}, also ${more}` : all))
    .replace(/[\s,;]*\b(?:no|without|not in|not) (?:jars?|cans?|bottles?|tins?)\b/gi, " ")
    // "Rye no seeds and challah no raisins": each has its own no.
    .replace(/(?<=\b(?:no|without)\s+[^,.;!?]+?)\s+and\s+(?=([^,.;!?]+?)\s+(?:no|without)\s)/giu, (all: string, name: string) => (isName(name) ? ", " : all))
    .replace(/(?<=\p{L}\s*)\bfresh(?=\s*(?:$|[,.;!?]))/giu, " ")
    .replace(/(?<=\p{L}{3,})\s+n\s+(?=\p{L}{3,})(?!cream\b)/giu, " and ")
    .replace(/\bsum (?=[\p{L}\d])/giu, "some ")
    .replace(/\b4 (?=(?:da|the|my|our|me|us|a)\b)/gi, "for ")
    .replace(/\bda (?=\p{L})/giu, "the ")
    .replace(/\bfr (?=(?:an?|the|my|our|me|us)\b)/gi, "for ")
    // "Instead of cupcakes this year let's do cake pops."
    .replace(new RegExp(`(?:^|(?<=[,.;!?]\\s*))instead of\\s+${NAME}(?:\\s+this ${TURN})?\\s*,?\\s+(?:let['’]?s|we['’]?ll|i['’]?ll)\\s+(?:do|get|have|try|take)\\s+(?=\\S)`, "giu"), (all: string, name: string) => (isName(name) ? `no ${bareOf(name)}; ` : all))
    // Why they don't want it isn't part of its name. A reason that may be about somebody's health stays, and nothing is listed.
    .replace(/\b(no more|no|skip the|skip)\s+([^,.;!?]+?)\s+(?:since|because|cuz|coz|bc)\s+([^,.;!?]+)/giu, (all: string, no: string, name: string, why: string) => (isName(name) && !MAY_HARM.test(why) && !HARD.test(why) && !DIET_WORDS.test(why) && !tokens(why).some((word) => HEALTH.test(word)) ? `${no} ${name}` : all))
    .replace(/\b(?:hold off on|hold|skip)\s+(?:the )?([^,.;!?]+?)\s+(?:un)?till?\s+(?:i|we)\s+[^,.;!?]+/giu, (all: string, name: string) => (isName(name) ? `skip the ${name}` : all))
    .replace(/(?:^|(?<=[,.;!?]\s*))(?:the )?([^,.;!?]+?)\s+(?:was|were)\s+[^,.;!?]{2,30}[,.;]?\s+(?:(?:and|so)\s+)?(?:(?:we['’]?re|we are|i['’]?m)\s+)?(?:returning|sending back)\s+(?:it|them|those)\b\s*[,.;!]?/giu, (all: string, name: string) => (isName(name) ? `no ${bareOf(name)}; ` : all))
    .replace(NEVER_HAVE, "do you have ")
    .replace(ASKED_WHY, "do you have ")
    .replace(HAVE_NO, (all: string, name: string) => (isName(name) ? `do you have ${name}?` : all))
    .replace(JUST_ONE, (all: string, kind: string) => (tokens(kind).every(kindOf) ? "just " : all))
    // "Returning 2 cases of rye, need challah."
    .replace(/(?:^|(?<=[,.;!?]\s*))(?:(?:we['’]?re|we are|i['’]?m|i am)\s+)?(?:returning|sending back|giving back)\s+([^,.;!?]+?)\s*(?:[,.;!?]|\band\b|\bbut\b)\s*(?=\S)/giu, (all: string, name: string) => (isName(name) ? `no ${bareOf(name)}; ` : all))
    // How they'd like it isn't a no about it.
    .replace(/[\s,;]*\b(?:but )?(?:(?:please|pls) )?(?:don['’]?t|do not) be (?:too )?late(?: again)?\b/gi, " ")
    .replace(/[\s,;]*\b(?:never|not) (?:been )?frozen\b/gi, " ")
    // "Challah, if not hoagies" is two things they'd take.
    .replace(/(?<=\S)\s*,?\s*\bif (?:there(?:['’]?s| is) |you have )?no\s+(?:the |more )?([^,.;!?]+?)(?=\s*(?:$|[,.;!?]))/giu, (all: string, name: string) => (learn(), wholeNames.has(solidName(name)) && !tasteOf(name) && !HEALTH.test(bareThing(name)) && !/sugar/i.test(name) ? ` or ${name}` : all))
    .replace(/,?\s*\bif not\b,?\s+(?:then )?(?=(\p{L}+))/giu, (all: string, next: string) => (learn(), foodWords.has(singular(next.toLowerCase())) || kindOf(next.toLowerCase()) || /^half$/i.test(next) ? " or " : all))
    .replace(/\s*[,;]\s*(?:the )?(?:boxes|box|bags?|twist ties|napkins|candles|labels) not (?:needed|necessary|required)\b/gi, " ")
    // "Minus the usual pandesal" is the pandesal.
    .replace(/\b(?:the |our |my )?usual\s+(?=([\p{L}\d]+))/giu, (all: string, next: string) => (learn(), foodWords.has(singular(next.toLowerCase())) || kindOf(next.toLowerCase()) || meansOurs(next.toLowerCase()) || vocabulary.has(next.toLowerCase()) && !GLUE.has(next.toLowerCase()) ? "" : all))
    // How to pack it. A box is also the Half-Half dozen, and a twist tie isn't a Twist Donut.
    .replace(/\s*[,;]?\s*\b(?:(?:and|but)\s+)?(?:no|without|skip the)\s+(?:(?:boxes|box|bags?|twist(?:ie|y)?[ -]ties|ice(?! cream))(?:\s*(?:,|or|and|\/)\s*(?=boxe?s?\b|bags?\b|twist|ice\b))?)+\b(?:\s+(?:please|pls|needed))?/gi, " ")
    .replace(/\bno (?:problems?|worries|biggie|pressure|stress|big deal)\b/gi, " ")
    // Beside a plus, a dash takes away: "glazed + maple - ube".
    .replace(/(?<=\+[^+,.;|]*\s)[-–—]\s+([^+,.;!?|]+?)(?=\s*(?:$|[,.;!?|]|\s[-–—]\s))/giu, (all: string, name: string) => (learn(), onlyNames(name) ? `minus ${name}` : all))
    .replace(/(\d\s*|\ban? )dzn?s?\b/gi, "$1dozen")
    .replace(/\b(?:plain|regular) (?=sugar\b)/gi, "")
    .replace(/\bthe following(?: (?:items?|ones?|things?))?\s*:?\s+(?=\p{L}|\d)/giu, "")
    .replace(/\bu\b(?!-)/gi, "you")
    .replace(/\bur\b/gi, "your")
    .replace(/\br\b(?=\s+\p{L})/giu, "are")
    .replace(/\by['’]?all\b/gi, "you")
    .replace(/(?<=\s)['’]?cept\b/gi, "except")
    .replace(/\b((?:all|every|any)\s+(?:(?:of\s+)?(?:the|your)\s+)?(?:breads?|loaves|rolls?|buns?|donuts?|doughnuts?|cakes?|pies?|cookies?|pastries))\s+but\s+(?:the\s+)?([^,.;!?]+?)(?:\s+ones?)?(?=\s*(?:$|[,.;!?]))/giu, (all: string, kind: string, name: string) => (learn(), onlyNames(name) ? `${kind} except ${name}` : all))
    // "Whole wheat only: hamburger buns, hot dog buns" says it once for the whole list, and so does "no chocolate: maple, glazed".
    .replace(/^\s*([^:,.;!?]+?)\s+only\s*:\s*(.+)$/isu, (all: string, kind: string, list: string) => (learn(), onlyNames(kind) && !tokens(kind).every(kindOf) ? list.split(/\s*(?:,|;|\band\b)\s*/i).filter(Boolean).map((one) => `${kind} ${one}`).join(", ") : all))
    .replace(/^\s*(?:no|not|minus|without|w\/o|w\/out|except|skip|hold)\s+(?:the )?([^:,.;!?]+?)\s*:\s*(.+?)[\s.]*$/isu, (all: string, food: string, list: string) => (learn(), onlyNames(food) ? `${list}, not ${food}` : all))
    .replace(/\b(?:swap(?: out)?|switch|replace|trade|change)\s+(?:the |my |our )?([^,.;!?]+?)\s+(?:for|with|to)\s+(?=\p{L}|\d)/giu, (all: string, name: string) => (learn(), onlyNames(name) ? `no ${name}; ` : all))
    .replace(/^((?:we|i)\s+)?got\s+(?:the |some )?([^,.;!?]+?)\s*[,.;]?\s+(?:but\s+)?(?:(?:we|i)\s+)?(?:wanted|asked for|ordered)\s+(?=\S)/iu, (all: string, _who: string | undefined, name: string) => (learn(), onlyNames(name.replace(AMOUNTS, "")) ? `no ${name.replace(AMOUNTS, "")}; ` : all))
    .replace(/\b(?:(?:we|i)\s+)?(?:don['’]?t|do not) (?:want|wanna) (?:to )?run out(?: of)?\s+/gi, " ")
    // "Last time rye, this time challah" is for the challah.
    .replace(new RegExp(`(?<=^|[,.;!?]\\s*)last ${TURN}\\s*,?\\s*(?:(?:we|i) (?:got|had|ordered|bought)\\s+)?([^,.;!?]+?)\\s*[,.;]\\s*(?:(?:but|and|so)\\s+)?this ${TURN}\\b\\s*,?\\s*(?=\\S)`, "giu"), (all: string, name: string) => (learn(), onlyNames(name.replace(AMOUNTS, "")) ? `no ${name.replace(AMOUNTS, "")}; ` : all))
    .replace(new RegExp(`(?<=^|[,.;!?]\\s*)([^,.;!?]+?) last ${TURN}\\s*[,.;]\\s*(?:(?:but|and|so)\\s+)?([^,.;!?]+?) this ${TURN}\\b`, "giu"), (all: string, name: string, wanted: string) => (learn(), onlyNames(name.replace(AMOUNTS, "")) ? `no ${name.replace(AMOUNTS, "")}; ${wanted}` : all))
    // "Besides rye we also need challah" wants both. "Don't include rye with my challah" wants one.
    .replace(/\bbesides\s+(?:the |some )?([^,.;!?]+?)\s*,?\s+(?=(?:we|i)(?:['’](?:d|ll))?\s+(?:also\s+|still\s+)?(?:need|want|would like|like|take)\b)/giu, (all: string, name: string) => (learn(), onlyNames(name) ? `${name}, ` : all))
    .replace(/\b(?:do not|don['’]?t)\s+(?:include|send|bring|add|put)\s+(?:any |the )?([^,.;!?]+?)\s+with\s+(?:my|our|the)\s+([^,.;!?]+)/giu, (all: string, name: string, wanted: string) => (learn(), onlyNames(name) && onlyNames(wanted) ? `${wanted}, no ${name}` : all))
    .replace(/^make (?:that|it)\s+(?=\d|an?\b|half\b)/i, "")
    .replace(/\b((?:can|could|will|would) you|please|pls)((?: please| pls)?) drop(?: off)?\s+(?=(?:(?:us|me)\s+)?(?:\d|an?\s|some\s))(?=[^.;]*\b(?:today|tonight|tomorrow|tmrw?|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?|by|to|at|here|this week|next week)\b)(?![^.;]*\b(?:from|off)\b)/gi, "$1$2 send ")
    // "No rye left, send 4" is an order for rye.
    .replace(/\bno (?:more )?([^,.;!?]+?) (?:left|(?:on|in) (?:the|our) (?:shel(?:f|ves)|case|store|shop|freezer)|in stock|on hand)(?: here)?\s*[,.;]?\s+(?=(?:(?:so|please|pls|and|can you|we|i)\s+)*(?:send|need|bring|want|get)\s+(?:(?:us|me)\s+)?(?:\d+|some|more|another)(?:\s+(?:more|dz|doz|dozens?|cases?|box(?:es)?|packs?|loaves|trays?|please|pls|thanks|today|tomorrow))*\s*[.!]*$)/gi, (all: string, name: string) => (learn(), onlyNames(name) ? `${name}, ` : all))
    // "Is the ube donut out on Thursday" asks if it's there.
    .replace(/^((?:is|are|will)\s+[^,.;!?]+?)\s+out(?=\s+(?:on|yet|every)\b)/i, "$1 available")
    // When their own place opens isn't a pickup day, and who's writing isn't an item.
    .replace(new RegExp(`${OPENING.source}[\\s.,;!]*`, OPENING.flags), " ")
    .replace(/\b((?:[Tt]hanks?|[Tt]hank you|THANKS|[Tt]hx|[Tt]y|[Tt]ysm|[Ss]alamat)\b[\s.!,]*)(?:[-–—~]\s*)?((?:\p{Lu}[\p{L}.'’]*\s*){1,3})$/u, (all: string, thanks: string, name: string) => (learn(), tokens(name).some((word) => kindOf(word) || foodWords.has(singular(word))) ? all : thanks))
    .replace(/[\s,;–—-]*\b(?:[Aa]sk|ASK) for (\p{Lu}\p{L}+)[\s.!]*$/u, (all: string, name: string) => (learn(), kindOf(name.toLowerCase()) || foodWords.has(singular(name.toLowerCase())) ? all : ""))
    .replace(/\bw(?:eat|heet|heta|haet)\b/gi, "wheat")
    .replace(/\b(?:bred|braed|breab)\b/gi, "bread")
    .replace(/\bhalf[\s-]*glazed?\b\s*(?:,|and|&|\+|\/)?\s*(?:the other )?half[\s-]*choc(?:olate|o)?\b|\bhalf[\s-]*choc(?:olate|o)?\b\s*(?:,|and|&|\+|\/)?\s*(?:the other )?half[\s-]*glazed?\b/gi, "half-half")
    .replace(/\bhalf[\s-]*(?:and|&|\+|\/|['’]?n['’]?)[\s-]*half\b/gi, "half-half")
    .replace(/(?:\b(for|of|serves?|serving|feeds?|feeding)\s+)?\b(?:around |about )?between\s+(\d{1,4})\s*(?:and|&|to|-|–)\s*(\d{1,4})\b(?!\s*(?:am|pm|a\.m|p\.m|o['’]?clock|in\b|inch|"|x|×|dollars|bucks|\d|:))/gi, (all: string, lead: string | undefined, low: string, high: string, at: number) =>
      Number(high) > 12 || new RegExp(`^\\s*(?:${HEADS})\\b`, "i").test(text.slice(at + all.length)) ? `${lead ?? "for"} ${low} to ${high}` : all,
    )
    // "20 or 30" and nothing else, or "cake 20 to 30".
    .replace(/^((?:(?:an?|some)\s+)?(?:\p{L}+\s+){0,3}cakes?\s+)?(\d{1,3})\s*(?:-|–|to|or)\s*(1[3-9]|[2-9]\d|\d{3})[\s?.!]*$/iu, (_, cake: string | undefined, low: string, high: string) => `${cake ?? ""}for ${low} to ${high}`);
/** Without who signed it: "4 dozen rye -Joe". */
const unsigned = (text: string) => {
  const signed = signature(text);
  learn();
  return signed && !tokens(signed).some((word) => kindOf(word) || foodWords.has(singular(word))) ? text.slice(0, -signed.length) : text;
};
export const tokens = (text: string) => fold(text.replace(/\bw\/\s*(?!o\b)/gi, "with ").replace(/\bcaret\b/gi, "carrot")).split(" ").filter(Boolean);

const CHILDREN = "kids|children|kiddos|keikis?";
const YOUNG = `${CHILDREN}|toddlers|babies|boys|girls|teens|teenagers|grandkids|grandchildren|students`;
const ADULTS = "adults|grown[ -]?ups";
const GROWN = `${ADULTS}|parents|moms|dads|men|women|ladies|seniors|elders|teachers|aunt(?:ie|y)?s|uncles|grandparents`;
const KIN = "cousins|sisters|brothers|siblings|nieces|nephews|friends|relatives|coworkers|employees|neighbou?rs|classmates";
/** These count everybody, so nothing is added to them. */
const EVERYONE = "people|persons?|pax|ppl|guests|servings?|heads|of us";
const HEADS = `${EVERYONE}|${YOUNG}|${GROWN}|${KIN}`;
/** Nobody can say how many people these are. */
const UNCOUNTED = /\b(?:\d+|two|three|four|five|six|both|several|(?:a )?(?:few|couple(?: of)?))\s+(?:families|couples|households|classes|teams|groups|tables)\b/i;
/** One person, in a list with "me" in it. */
const RELATION = "wife|husband|hubby|spouse|partner|mom|mother|dad|father|son|daughter|baby|sister|brother|cousin|friend|girlfriend|boyfriend|bf|gf|fianc[eé]e?|aunt(?:ie|y)?|uncle|grandma|grandpa|nana|nanay|tatay|tata|lola|lolo|tita|tito|nino|nina|boss|coworker|neighbou?r";
const COUNT = `(\\d{1,4})(?:\\s*(?:-|–|\\/|to\\b|or\\b)\\s*(\\d{1,4}))?`;
const PEOPLE = new RegExp(`(?:\\b(?:for|feeds?|serves?|serving|feeding|of)\\s+(?:about |around |up to )?)?\\b${COUNT}\\s*(${HEADS})\\b|\\b(?:for|feeds?|serves?|serving|feeding|(?:party|group|crowd|table|class|family|team) of)\\s+(?:about |around |up to )?${COUNT}\\b(?!\\s*(?:in\\b|inch|x|×|by\\s*\\d|"|dozen|doz|(?!(?:on|at|by|with|and|plus|please|pls|this|next|but|no|not|without|who|that|if|because|from|asap)\\b)\\p{L}))`, "giu");
const PAIR = /\b(\d{1,2})\s*(?:"|”|in(?:ch(?:es)?)?)?\s*(?:x|×|by)\s*(\d{1,2})\b\s*(?:in(?:ch(?:es)?)?\b|"|”)?/i;
const INCHES = /\b(\d{1,2})[\s-]*(?:in(?:ch(?:es)?)?\b|"|”)(?:\s*rounds?\b)?/i;
const SHEET = /\b(?:(?:half|full|quarter|1\/2|1\/4|whole)[\s-]*)?sheet(?=\s*cakes?\b|cakes?\b|s?\b)s?/i;
const PHOTO = /\b(?:edible (?:photos?|pictures?|images?|prints?)|photos?|pictures?|pics?|fotos?|images?|edible)\b/i;

const AND = "\\s*(?:,\\s*(?:and\\s+|plus\\s+)?|\\band\\b|\\bplus\\b|\\bwith\\b|[&+])\\s*";
/** "And I need it Friday" isn't one more person. */
const ME = "(?:me\\b|myself\\b|i(?=\\s*(?:$|[,.;!?]|\\b(?:on|at|for|this|next|today|tomorrow|please|pls)\\b)))";
const PERSON = `(?:${ME}|(?:(?:my|our|the) (?:${RELATION})(?!['’]s)|\\d{1,3} (?:${HEADS}))\\b)`;
/** "For me and my wife", "for me, my husband and 3 kids". Without "me" in it, "for my wife and my mom" may only be who it's for. */
const LISTS_ME = new RegExp(`(?<=\\b(?:for|feeds?|serves?)\\s+(?:just\\s+)?)(?=[^.;!?]*\\b${ME})${PERSON}(?:${AND}${PERSON})+`, "iu");
/** "10 kids and 2 adults and me" says it without a "for". */
const WITH_ME = new RegExp(`${LISTS_ME.source}|(?<![\\p{L}\\d])\\d{1,3} (?:${HEADS})\\b(?:${AND}${PERSON})*${AND}${ME}(?:${AND}${PERSON})*`, "iu");
/** "10 kids and some adults", "12 kids and their parents": the total isn't clear. */
const SOME_MORE = new RegExp(`\\b\\d{1,4}\\s*(?:${HEADS})${AND}(?:(?:some|a few|few|several|a couple(?: of)?|a bunch of|their|the|our|my|many|other)\\s+)*(?:${HEADS})\\b|\\b(?:some|a few|few|several|a couple(?: of)?|a bunch of)\\s+(?:${HEADS})${AND}\\d{1,3}\\s*(?:${HEADS})\\b`, "i");

/** Groups are added up when they're listed side by side and can't be the same people twice. Any others leave the size open. */
function headcount(text: string): { people: number; open: boolean; parts: number } {
  const mine = WITH_ME.exec(text)?.[0];
  if (UNCOUNTED.test(text) || SOME_MORE.test(text)) return { people: 0, open: true, parts: 0 };
  if (mine) {
    const each = mine.split(new RegExp(AND, "i")).filter(Boolean);
    return { people: each.reduce((sum, one) => sum + Number(/^\d+/.exec(one)?.[0] ?? 1), 0), open: false, parts: each.length };
  }
  const counts = [...text.matchAll(PEOPLE)].map((m) => ({ most: Math.max(...[m[1], m[2], m[4], m[5]].map((n) => Number(n ?? 0))), who: m[3]?.toLowerCase() ?? "", from: m.index, to: m.index + m[0].length }));
  if (counts.length === 0) return { people: 0, open: false, parts: 0 };
  if (/\b(?:[2-9]|two|three|four|five|few|several|couple(?: of)?)\s+(?:\p{L}+\s+)?cakes\b/iu.test(text)) return { people: 0, open: true, parts: 0 };
  if (counts.length === 1) return { people: counts[0]!.most, open: false, parts: 1 };
  const is = (words: string) => counts.filter(({ who }) => new RegExp(`^(?:${words})$`).test(who)).length;
  const one = new RegExp(`^${AND}(?:my|our) (?:${RELATION})(?=\\s*(?:$|[,.;!?]|\\b(?:on|at|for|this|next|today|tomorrow|please)\\b))`, "i").test(text.slice(counts.at(-1)!.to)) ? 1 : 0;
  const sum = counts.reduce((all, { most }) => all + most, one);
  const [first, ...others] = counts;
  const everyone = new RegExp(`^(?:${EVERYONE})?$`);
  // "20 people, 12 kids and 8 adults" and "30 guests including 10 kids" say the whole first.
  if (everyone.test(first!.who) && is(EVERYONE) <= 1 && !others.some(({ who }) => everyone.test(who)) && (sum - one === first!.most * 2 || /^\W*(?:including|incl|with)\b/i.test(text.slice(first!.to, others[0]!.from)))) return { people: first!.most, open: false, parts: 1 };
  const beside = others.every(({ from }, i) => /^\s*(?:(?:,|and|plus|with|&|\+|about|around|for)\s*)*$/i.test(text.slice(counts[i]!.to, from)));
  const twice = counts.some(({ who }) => everyone.test(who)) || new Set(counts.map(({ who }) => who)).size < counts.length || (is(CHILDREN) > 0 && is("boys|girls") > 0) || is(CHILDREN) > 1 || (is(ADULTS) > 0 && is(GROWN) > is(ADULTS)) || is(ADULTS) > 1;
  return beside && !twice ? { people: sum, open: false, parts: counts.length + one } : { people: 0, open: true, parts: 0 };
}

export function read(page: Page, query: string, now: OrderClock): Read {
  const typed = tidy(joined(query));
  const day = dayIn(typed, now);
  let rest = typed;
  const take = (words: string) => {
    if (words) rest = tidy(rest.replace(words, " "));
  };
  for (const spot of day?.spots ?? []) take(spot);
  if (page !== "cakes") return { typed, day, sizeWords: "", photo: false, people: 0, groups: 0, open: false, rest };
  const pair = PAIR.exec(rest);
  const inches = pair ? null : INCHES.exec(rest);
  const sheet = /shortcake/i.test(rest) ? null : SHEET.exec(rest);
  const [short, long] = pair ? [Number(pair[1]), Number(pair[2])].sort((a, b) => a - b) : [0, 0];
  const size = pair ? SIZES.find((s) => !s.round && s.h === short && s.w === long) : inches?.[1] === "9" ? SIZES[0] : undefined;
  const sizeWords = tidy([pair?.[0], inches?.[0], sheet?.[0]].filter(Boolean).join(" "));
  take(pair?.[0] ?? inches?.[0] ?? "");
  const { people, open, parts: groups } = headcount(rest);
  const photo = PHOTO.test(rest);
  rest = tidy(rest.replace(WITH_ME, " ").replace(SOME_MORE, " ").replace(PEOPLE, " ").replace(UNCOUNTED, " ").replace(PHOTO, " ").replace(/\b(?:including|incl)\b(?=\s*(?:$|[,.;]))/gi, " "));
  take(SHEET.exec(rest)?.[0] ?? "");
  return { typed, day, size, sizeWords, photo, people, groups, open, rest };
}

/** Words that hold a sentence together. They're left out of the search, and never out of the message. */
const GLUE = new Set(
  ("around a an the some any i we you u he she it its this that these those them they me us my our your of for and or with in on at to by from as so if about because just only really also but " +
    "do does did have has had having got get getting can could would will is are am was be should may what whats which who when where how why much many " +
    "send sending making baking want need like looking look find buy buying order ordering orders sell carry make makes made bake baked offer give bring pick up put add use using eat try know tell show see " +
    "please pls plz thanks thank hello hi hey hafa adai good morning im id ill dont care asap urgent urgently bg pk pkg ct everything catalog catalogue selection else best popular favorite favorites favourite recommend recommended first grab grabbing totally forgot crew bringing suggestion suggestions suggest whole sized size sizes kind kinds type types flavor flavors flavour flavours option options menu list available availability stock left still now " +
    "something anything thing things assorted assortment mixed variety there here all every each other another else more most very too not no without without yes " +
    "son daughter wife husband mom mother dad father kid kids friend friends office work family him her person someone people same day ready enough last minute dozen dozens doz box boxes bag bags pack packs piece pieces pcs loaf loaves tray trays slice half couple few several inch inches one two three four five six seven eight ten eleven twelve twenty thirty forty fifty hundred " +
    "wholesale bulk case cases account accounts restaurant restaurants hotel hotels cafe cafes catering caterer kitchen kitchens per week month year how price prices cost costs cheap write writing name names " +
    // What they ask of the shop, and where. An answer or a line of its own covers these.
    "lead time times deliver delivers delivered delivery deliveries ship ships shipping shipped deposit deposits down pay paid payment payments refund refunds refundable cancel online advance ahead notice far long early soon store storing storage freeze freezer refrigerate fridge last lasts keep keeps stay hours open opens opening close closed closing cutoff deadline address located location directions parking " +
    "sister sisters brother grandma grandpa grandmother nana lola lolo boss niece nephew cousin says saying " +
    "guam saipan tinian rota tamuning tumon dededo yigo barrigada mangilao hagatna agana agat yona talofofo inarajan merizo umatac rita sinajana piti asan chalan pago ordot mongmong toto maite harmon").split(" "),
);
/** A bakery word that's glue in "a loaf of rye" but means something alone. */
const KINDS: [RegExp, string][] = [
  [/^breads?$/, "bread"], [/^(?:loaf|loaves)$/, "loaves"], [/^rolls?$/, "roll"], [/^buns?$/, "bun"], [/^(?:donuts?|doughnuts?)$/, "donut"], [/^cakes?$/, "cake"],
  [/^pies?$/, "pie"], [/^cookies?$/, "cookie"], [/^pastr(?:y|ies)$/, "pastry"], [/^scones?$/, "scone"], [/^turnovers?$/, "turnover"], [/^artisan$/, "artisan"],
];
const kindOf = (word: string) => KINDS.find(([typed]) => typed.test(word))?.[1];
const PAGE_KINDS = new Set(["bread", "donut", "cake"]);
const PAGE_KIND_NAMED = /^(?:breads?|donuts?|doughnuts?|cakes?|pies?|cookies?|rolls?|buns?|pastries)$/i;
/** The page a kind is on. */
const pageOfKind = (kind: string): Page => (kind === "donut" ? "donuts" : /^(?:bread|loaves|roll|bun|artisan)$/.test(kind) ? "breads" : "cakes");
const ofKind = (page: Page, kind: string) => pages[page].items.filter((item) => new RegExp(`\\b${kind}\\b`).test(item.tags));

/** Everyday words and other foods that are one letter from something on the menu. They're never read as a misspelling of it. */
const NOT_A_SLIP = new Set(
  ("bluey saipan tinian rota turon fritter mixer cinnabon fruitcake halal kosher mochi manapua hopia mamon flans lumpia croissant macaron macaroon cannoli beignet cronut brownie muffin waffle wafer " +
    "crepe cracker crumpet baklava stollen babka panettone focaccia tortilla biscuit danish cobbler crumble custom pretzel tamale empanada pasta pizza sugarcane panini toaster jello " +
    "better bitter batter battery break bread broad brand brown black block blank cream dream steam cheer chair chain cover clover dinner diner donor flavor floor front frost fruit glass grain great green house mouse horse " +
    "image large lemon melon maple marble noble paint panty pants party paste pasta patty peach place plane plate point pound price print purple raise reason ribbon right rolls rose round salad sales scone score shape sheet shirt " +
    "short sleep slice slide slider smoke smores spice sport spring staff stale start stone store storm straw stuff sugar sweet table taste toast tower turned twice twist velour water wheat while white whole writing refund " +
    "art part past sand think leave leaves whale sheep feather father mother stick stack sweat sweep tired trick tiger carton change hall apply crime scene scope shore tie " +
    "candle candy cherry berry butler button bottom cotton custody customer cooking cooler coconut raising railing rolling rotten shower meringue mango mocha orange").split(" "),
);
/** Letters added, dropped, changed or swapped with the next one to turn one word into the other. Three or more is never a slip, so it isn't counted further. */
function slips(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return Infinity;
  const cost = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i || j));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      cost[i]![j] = Math.min(cost[i - 1]![j]! + 1, cost[i]![j - 1]! + 1, cost[i - 1]![j - 1]! + (same ? 0 : 1), swapped ? cost[i - 2]![j - 2]! + 1 : Infinity);
    }
  }
  return cost[a.length]![b.length]!;
}
/** A color is only ever that word: "in blue" isn't blueberry. */
const COLOR = /^(?:pink|blue|purple|gold|silver|black|white|red|green|yellow|orange|teal|lavender)$/;
/** Real words that happen to start a longer one on the menu: a car isn't a carrot cake, and a shop isn't a siopao. */
const WHOLE_WORDS = new Set(
  ("ann art ban bun bur but car con coo dar deb din don fat for fro gar gen ham her jew lad lat lay log man map mar mel mer min mix oat opt par pea per pic pin pop pul ric roc san sea she sou sun sup tar tea ten the tie toa top tur van who wit " +
    "butt cart char coat cook east fill fore four germ grad hall lady mars moth part past rain rock sand shop show turn whit").split(" "),
);
/** The kit forgives more than this small menu can: "leave" isn't "loaf". Each word has to be there, start one, or be a real slip of the whole word. */
function fair(words: string[], text: string, typing = false): boolean {
  const { there, runs } = runsOf(text);
  const joined = words.join("");
  return (
    runs.some((run) => stem(run) === stem(joined)) ||
    words.every((word) => {
      const plain = stem(word);
      if (there.some((other) => stem(other) === plain)) return true;
      if (NOT_A_SLIP.has(word) || NOT_A_SLIP.has(plain) || COLOR.test(word)) return false;
      if (word.length >= 3 && (typing || !WHOLE_WORDS.has(word)) && runs.some((run) => run.startsWith(word))) return true;
      return word.length >= 5 && runs.some((run) => run[0] === word[0] && slips(plain, stem(run)) <= (word.length >= 7 && run.length >= 8 ? 2 : 1));
    })
  );
}
const readBefore = new Map<string, { there: string[]; runs: string[] }>();
/** The words of a name or a description, and each one joined to the next: "hot dog" is also "hotdog". */
function runsOf(text: string) {
  const known = readBefore.get(text);
  if (known) return known;
  const there = tokens(text);
  const runs = there.flatMap((word, i) => [word, word + (there[i + 1] ?? ""), word + (there[i + 1] ?? "") + (there[i + 2] ?? "")]);
  if (readBefore.size > 2000) readBefore.clear();
  readBefore.set(text, { there, runs });
  return { there, runs };
}
/** 50 isn't 500, and the 2 in 12 isn't a 2. */
const wholeNumbers = (words: string[], text: string) => words.flatMap((word) => word.match(/\d+/g) ?? []).every((n) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text));

/** Near things, by the words for what they aren't. */
const NEAR: Record<string, string> = {
  "pig-in-a-blanket": "sausage roll hotdog hot dog corn dog",
  "challah-jewish-braided-bread": "brioche",
  "twist-donuts": "cruller churro donut",
  "custard-topped-chocolate": "boston bavarian cream creme filled custard donut",
  "fresh-fruit-tart": "fruit pie",
  "fresh-fruit-cake": "fruitcake",
};
const nearWords = (item: Item) => Object.entries(NEAR).find(([key]) => item.id.includes(key))?.[1] ?? "";
/** On their own these are a food the menu doesn't list, though a name on it has the word. */
const ANOTHER_FOOD = /^(?:hot ?dogs?|(?:ham)?burgers?|sandwich(?:es)?|cream|ice cream|butter|cheese|milk|eggs?)$/;
/** Cakes only another shop makes, and what goes with a cake. */
const NOT_OURS = /\b(?:ice cream|tres leches|buko|pancakes?|cake (?:mix|stands?|pans?|plates?|kni(?:fe|ves)|boxe?s?|toppers?))\b/i;
/** Things that share an occasion with a cake. Beside the word cake they're part of the design. */
const NOT_CAKE = /\b(?:candles?|dress(?:es)?|cards?|invitations?|hats?|toppers?|gifts?|frosting|icing)\b/i;

/** Words in a description that aren't what a cake is made with. */
const recipe = (item: Item) =>
  (item.about ?? "")
    .replace(/Other fillings and frostings are available|Two or three layers|Three layers/gi, " ")
    .replace(/\b(?:light|rich|sweet|fresh|topped|covered|filled|coated|soaked|sprinkled|seasonal|optional|plain|pieces|slices|layer|swirl|contains|with|and|in|or|on|top|of|a)\b/gi, " ");
const nameText = (item: Item) => `${item.full} ${item.custom ? "" : item.also} ${item.tags}`;
/** The name and what it's also called. */
const ownName = (item: Item) => `${item.name} ${item.also}`;
/** Without what comes both ways: siopao is mild or spicy. */
const fixedText = (item: Item) => allText(item).replace(/\bmild and spicy\b/gi, " ");
const allText = (item: Item) => `${nameText(item)} ${recipe(item)}`;

/** Every item whose name, kind or description has all of these words, its own name first. A word that's all there is so far may still be half typed. */
function every(page: Page, words: string[], textOf = allText, typing = false): Item[] {
  // A long order asks for the same words again and again.
  // No item says a dozen different things.
  const said = unique(words);
  if (said.length > 12) return [];
  const known = lookedUp.get(textOf) ?? new Map<string, Item[]>();
  if (known.size > 1000) known.clear();
  lookedUp.set(textOf, known);
  const key = [page, typing, ...said].join(" ");
  const rows = known.get(key) ?? look(page, said, textOf, typing);
  known.set(key, rows);
  return rows;
}
const lookedUp = new Map<(item: Item) => string, Map<string, Item[]>>();
function look(page: Page, words: string[], textOf: (item: Item) => string, typing: boolean): Item[] {
  const query = words.join(" ");
  // Cream cheese isn't cheese, and "ganache" doesn't ask for the one without it.
  const text = (item: Item) => (/cream/.test(query) ? textOf(item) : textOf(item).replace(/cream cheese/gi, " "));
  const kept = pages[page].items.filter((item) => !/\(No Ganache\)/.test(item.full) || !/ganache/.test(query) || /no ganache/.test(query));
  const hits = searchItems(kept.filter((item) => wholeNumbers(words, text(item)) && fair(words, text(item), typing)), query, text);
  const named = new Set(searchItems(hits, query, nameText));
  const byName = new Set(searchItems(hits, query, (item) => `${item.name} ${item.tags}`));
  const bare = (name: string) => stem(name.toLowerCase().replace(/ ?\d+"$/, "").replace(/ (?:bread|donut|doughnut|loaf)s?$/, ""));
  const [first = ""] = words.map(stem);
  const starts = ({ name }: Item) => name.toLowerCase().startsWith(first) || (first.length >= 5 && slips(first, stem(tokens(name)[0]!)) <= 1);
  const rank = (item: Item) => (bare(item.name) === bare(query) ? 0 : !named.has(item) ? 4 : !byName.has(item) ? 3 : starts(item) ? 1 : 2);
  return [...hits].sort((a, b) => rank(a) - rank(b));
}

/** `unlisted` is a flavor they named that the menu doesn't list for these. */
type Hits = { rows: Item[]; close: boolean; unlisted?: string };
const NONE: Hits = { rows: [], close: false };

/** A filling or frosting with the words for it. */
const DRESSED = /\b(?:with|w\/|and|in|plus)?\s*(?:\p{L}+\s+){0,2}(?:fillings?|frostings?|icing)\b/iu;
/** Cakes whose description already has the filling or the frosting they ask for. */
function alreadyDressed(from: Item[], cake: string[], text: string): Item[] {
  const asked = [...text.matchAll(/((?:\p{L}+\s+){1,2})(filling|frosting|icing)s?\b/giu)].map(([, words, what]) => ({ words: tokens(words!).filter((word) => !GLUE.has(word) && !/^(?:cake|extra|fresh)$/.test(word)).map((word) => singular(word).replace(/y$/, "")), what: what!.toLowerCase() }));
  if (asked.length === 0 || asked.some(({ words }) => words.length === 0)) return [];
  const has = (about: string) => asked.every(({ words, what }) => {
    const taste = words.join("\\w*\\s+") + "\\w*";
    return new RegExp(what === "filling" ? `\\b${taste}(?:\\s+\\w+)?\\s+filling|filled with (?:\\w+\\s+)?${taste}` : `\\b${taste}(?:\\s+\\w+)?(?:\\s+filling and)?\\s+(?:frosting|whip|buttercream|ganache)|(?:covered|coated) in (?:\\w+\\s+)?${taste}`, "i").test(about);
  });
  // "Vanilla cake with cherry filling" isn't the chocolate one, whatever else is vanilla in it.
  const base = (item: Item) => tokens(`${item.name} ${(item.about ?? "").split(/ with |,| topped| covered| filled| coated/)[0]}`).map(singular);
  const first = (item: Item) => Number(!new RegExp(`\\b${asked[0]!.words.join("\\w*\\s+")}\\w*\\s+${asked[0]!.what}`, "i").test(item.about ?? "")) * 2 + Number(!fold(item.name).startsWith(asked[0]!.words[0]!));
  return from.filter((item) => item !== custom && has(item.about ?? "") && cake.every((word) => !!kindOf(word) || base(item).includes(singular(word)))).sort((a, b) => first(a) - first(b));
}
/** On the menu, and also what people are called. */
const NAME_TOO = /^(?:rocky|rose|cherry|junior|velvet|carmel|apple|berry|olive|ginger|maple)$/;
const THEMES = custom.also.split(" ");
/** A theme word as typed. Short ones have to be exact: "flan" isn't "flag". */
const isTheme = (word: string) => THEMES.some((theme) => stem(theme) === stem(word)) || (word.length >= 7 && fair([word], custom.also));

/** "Plain glazed only", "only vanilla cake". Not "I only need one" or "only on Sunday". */
const ONLY = /\p{L}\s+only\b(?=\s*(?:$|[,;.!?)]|(?:please|pls|plz|po|thanks?|thank|for|on|by|at|today|tomorrow|tmrw?|and|with|no)\b))|\bnothing (?:else|more)\b/iu;
const ONLY_FIRST = /\b(?:only|just)\s+(?:the\s+|an?\s+)?(\p{L}+)/giu;
/** What makes one thing another flavor. */
const TASTES = [/\bube\b/i, /choc|cocoa|ganache|oreo|brownie|mocha/i, /vanilla/i, /strawberr/i, /blueberr/i, /raspberr/i, /cranberr|mixed berry/i, /cherr/i, /mango/i, /guava/i, /lemon/i, /apple/i, /banana/i, /pumpkin/i, /carrot/i, /coconut|haupia/i, /maple/i, /bacon/i, /raisin/i, /cinna|strudel/i, /coffee|tiramisu|kafe/i, /pistachio/i, /nuts?\b|pecan/i, /velvet/i, /marshmallow|smores/i, /peanut/i, /custard|boston|latiya/i, /cream cheese|cheesecake|cheese pie/i, /pebbles/i, /stuffed|melt/i, /fruit/i, /sprinkle|sugar/i];
/** With "only", what has a flavor they didn't name is left out. When that would leave nothing, it all stays, and comes closest. */
function onlyTheirs(rows: Item[], words: string[]): Item[] {
  const said = words.join(" ");
  if (words.every(kindOf)) return rows;
  const own = (item: Item) => `${item.name} ${item.about ?? ""}`.replace(/Other fillings and frostings are available|Plain, or topped.*|sweet buttercream/gi, " ");
  // "Ultimate chocolate cake only" is that one, not the one with ganache.
  const itself = words.length > 1 ? rows.filter(({ name }) => solidName(name) === solidName(said)) : [];
  if (itself.length > 0) return itself;
  // "Just velvet" is the velvet cake, whatever its frosting.
  const called = ({ name }: Item) => solidName(tokens(name).filter((word) => !PAGE_KINDS.has(kindOf(word) ?? "")).join(" ")) === solidName(said);
  const kept = rows.filter((item) => called(item) || (item !== custom && !TASTES.some((taste) => taste.test(own(item)) && !taste.test(said)) && !(/\bplain\b/.test(said) && /wheat/i.test(item.full) && !/wheat|plain/i.test(said.replace(/\bplain\b/, "")))));
  return kept.length > 0 ? kept : rows;
}
const saysOnly = (text: string) => ONLY.test(text) || [...text.matchAll(ONLY_FIRST)].some(([, word]) => (/^plain$/i.test(word!) || foodWords.has(singular(word!.toLowerCase()))) && !kindOf(word!.toLowerCase()));

/** The items that a few of the words name, best first: together if they can be, or one by one. */
function namedBy(page: Page, words: string[]): Item[] {
  const named = words.filter((word) => !kindOf(word) && word !== "hot" && every(page, [word], ownName).length > 0);
  if (named.length === 0) return [];
  const together = every(page, named, nameText);
  return together.length > 0 ? together : [...new Set(named.flatMap((word) => every(page, [word], nameText)))];
}

/** The one flavor among their words, for saying that the menu doesn't list it. */
const flavorIn = (words: string[]) => {
  const said = words.filter((word) => !kindOf(word) && FLAVOR.test(word));
  return said.length > 0 && words.every((word) => kindOf(word) || said.includes(word) || word === "fresh") ? said.join(" ") : undefined;
};
const FLAVOR = /^(?:ube|choc(?:olate|o)?|vanilla|strawberr(?:y|ies)|blueberr(?:y|ies)|raspberr(?:y|ies)|cherr(?:y|ies)|cranberr(?:y|ies)|mango(?:es)?|guava|lemon|lime|orange|apple|banana|pumpkin|carrot|coconut|haupia|matcha|mocha|coffee|caramel|maple|cinnamon|raisin|pistachio|oreo|custard|velvet|marble|peach|pineapple|melon|pandan|smores|fruit|berry|cheese|sourdough|wheat|rye)$/;
/**
 * "Strawberry jelly roll": they named a thing on the menu by its whole name, and a flavor the menu doesn't list for it.
 * The thing comes first, and nothing that only shares the flavor.
 */
function productNamed(page: Page, words: string[]): Hits {
  const run = words.map(stem).join("");
  const typed = unique(words.map(stem));
  const isCalled = (item: Item) => [item.name, ...(ONE_WORD[item.name] ?? [])].some((name) => {
    const own = tokens(name).map(stem);
    return own.every((word) => typed.includes(word) || (word.length >= 6 && typed.some((other) => slips(other, word) <= 1))) || (own.length > 1 && run.includes(own.join("")));
  });
  const called = pages[page].items.filter(isCalled);
  const theirs = new Set(called.flatMap(({ name }) => tokens(name).map(stem)));
  const said = flavorIn(words.filter((word) => !theirs.has(stem(word))));
  if (!said) return NONE;
  const rows = called.filter((item) => item !== custom && !PLAIN_KIND.test(item.name));
  if (rows.length === 0) return NONE;
  // "Jumbo cupcakes" are cupcakes too.
  const more = pages[page].items.filter((item) => !rows.includes(item) && rows.some(({ name }) => ` ${tokens(item.name).map(stem).join(" ")} `.includes(` ${tokens(name).map(stem).join(" ")} `)));
  return { rows: [...rows, ...more], close: true, unlisted: said };
}
/** A name that's only its kind, or only a flavor, doesn't say which thing they mean. */
const PLAIN_KIND = /^(?:Chocolate|Blueberry|Ube|Sugar|Glazed|Rye|Whole Wheat|Sourdough|Maple|Chiffon Cake|Velvet Cake)$/;
/** What people call it when they leave a word out. */
const ONE_WORD: Record<string, string[]> = { "Cream Puffs": ["puffs"], "Cream Horns": ["horns"], "French Baguette": ["baguette"], "Mini Fruit Tarts": ["tarts"], "Cinnabun": ["cinnamon roll"], "Tiramisu": ["tiramisu"], "Challah": ["challah"], "Butter Cookies": [], "Bagels": ["bagel"] };
/** Cakes whose description says it's fresh, in those words: "fresh strawberries". */
function printedFresh(words: string[]): Item[] {
  const what = words.filter((word) => word !== "fresh" && !kindOf(word));
  const cake = words.some((word) => kindOf(word) === "cake");
  if (what.length === 0) return [];
  const rows = pages.cakes.items.filter((item) => (!cake || /\bcake\b/.test(item.tags)) && what.every((word) => new RegExp(`\\bfresh ${singular(word).replace(/y$/, "")}`, "i").test(item.about ?? "")));
  return rows.sort((a, b) => Number(!fold(a.name).startsWith(stem(what[0]!))) - Number(!fold(b.name).startsWith(stem(what[0]!))));
}

/** Things people ask a bakery for that this menu doesn't have. In an order, they're named as something to ask about. */
const OTHER_FOODS = new Set("churro buko coco tres leche lumpia turon mochi hopia mamon croissant macaron macaroon cannoli beignet cronut muffin waffle crepe baklava babka panettone focaccia tortilla danish cobbler pretzel tamale empanada pasta pizza sushi biscuit chip".split(" "));
/** What it's for. A cake is made for one of these, and bread is only bread. */
const OCCASION = new Set("anniversary coworker coworkers base school hospital staff office class classroom teacher teachers church rosary nobena novena funeral wake fiesta party parties birthday potluck meeting event bbq barbecue barbeque picnic breakfast brunch lunch snack snacks beach camping wedding shower christening baptism graduation gathering".split(" "));

/** A color for the cake itself or its icing. White icing is any cake's. */
const IN_COLOR = /\b(?:pink|blue|purple|gold|silver|red|green|yellow|orange|teal|lavender)\s+(?:butter\s?cream|icing|frosting|writing|cakes?)\b/i;

/** The rows for the words that could name something. */
function match(page: Page, given: string[], text: string): Hits {
  const words = page === "cakes" || !/\b(?:for|to|at)\b/i.test(text) ? given : given.filter((word) => !OCCASION.has(word));
  if (words.length === 0) return NONE;
  const kinds = words.filter(kindOf);
  if (kinds.length > 0 && words.every((word) => kindOf(word) || word === "fresh")) {
    // "Artisan bread" is the artisan ones.
    const narrow = kinds.filter((word) => !PAGE_KINDS.has(kindOf(word)!));
    return { rows: [...new Set((narrow.length > 0 ? narrow : kinds).flatMap((word) => ofKind(page, kindOf(word)!)))], close: false };
  }
  const query = words.join(" ");
  const all = every(page, words, allText, fold(text) === query);
  const fresh = page === "cakes" && words.length > 1 && words.includes("fresh") ? printedFresh(words) : [];
  if (fresh.length > 0) return { rows: unique([...fresh, ...all]), close: false };
  const product = all.length === 0 ? productNamed(page, words) : NONE;
  if (product.rows.length > 0) return product;
  if (all.length > 0) {
    // "Hot dogs" are a food, and the bakery sells the bun. A cheesecake isn't a cake of that flavor.
    const another = ANOTHER_FOOD.test(query) || (words.includes("cake") && !/cheese/.test(query) && all.every((item) => /cheesecake/i.test(item.name)));
    // Roses are piped on a custom cake too.
    const piped = page === "cakes" && /\broses\b/i.test(text) && !/garden/i.test(text);
    return { rows: piped ? [custom, ...all] : all, close: another };
  }
  const onlyCake = kinds.some((word) => kindOf(word) === "cake") && kinds.every((word) => kindOf(word) === "cake");
  if (page === "cakes") {
    if (NOT_OURS.test(text) || (NOT_CAKE.test(text) && !/cakes?\b/i.test(text))) return NONE;
    // A party is a custom cake, beside whatever they named: "red velvet for my mom's birthday".
    const themes = words.filter(isTheme);
    if (themes.length > 0) {
      // The word after "happy birthday" is who it's for: Rocky isn't rocky road.
      const who = tokens(/\b(?:birthday|anniversary|congrat\w*)\s+(?:to\s+)?(\p{L}+)(?!\s+(?:road|garden|cakes?|velvet|chocolate|cheesecake))/iu.exec(text)?.[1] ?? "")[0];
      const named = namedBy(page, words.filter((word) => !themes.includes(word) && !COLOR.test(word) && !(word === who && NAME_TOO.test(word)))).filter((item) => !onlyCake || /\bcake\b/.test(item.tags));
      return { rows: [...new Set([...named, custom])], close: false };
    }
  }
  // "Pink and blue gender reveal": colors are for the design, unless they're in a name like red velvet.
  const uncolored = page === "cakes" ? words.filter((word) => !COLOR.test(word)) : words;
  if (uncolored.length < words.length && uncolored.some((word) => !kindOf(word))) return { ...match(page, uncolored, uncolored.join(" ")), close: true };
  // Two things in one search, joined by a word, a comma, a slash or only a space.
  const parts = text.split(/\s*(?:,|&|\+|\/|\band\b|\bor\b|\bplus\b)\s*/i).map(meant).filter((part) => part.length > 0);
  if (parts.length > 1) {
    const each = parts.map((part) => every(page, part));
    if (each.every((rows) => rows.length > 0)) return { rows: [...new Set(each.flat())], close: false };
  }
  const alike = searchItems(pages[page].items.filter(nearWords), query, nearWords).filter((item) => fair(words, nearWords(item)));
  if (alike.length > 0) return { rows: alike, close: true };
  // Some of the words name something here. The rest go to the bakery in their own words.
  const kind = kinds.map((word) => kindOf(word)!).find((word) => !PAGE_KINDS.has(word));
  const named = namedBy(page, words);
  const cakes = onlyCake ? named.filter((item) => /\bcake\b/.test(item.tags) || saysName(item, text, 1)) : [];
  const near = cakes.length > 0 ? cakes : named;
  // "Sandwich rolls" are rolls, so a sandwich loaf isn't near.
  const theirs = kind ? near.filter((item) => new RegExp(`\\b${kind}\\b`).test(item.tags) || saysName(item, text, 1)) : near;
  if (theirs.length > 0) return { rows: theirs, close: true };
  // On a page with none of that kind, there's nothing to say about its flavors.
  if (kind) return ofKind(page, kind).length > 0 ? { rows: ofKind(page, kind), close: true, unlisted: flavorIn(words) } : NONE;
  if (page === "cakes" && kinds.length > 0 && !/\b(?:not|no|without)\b/i.test(text)) return { rows: [custom], close: true };
  // "Craving something with sprinkles": one word is printed on some items, though it's in none of their names.
  const printed = given.filter((word) => word.length >= 4 && !kindOf(word) && !NOT_A_NAME.test(word) && !(OCCASION.has(word) && page === "cakes"));
  const rows = pages[page].items.filter((item) => item !== custom && printed.some((word) => tokens(`${item.full} ${item.tags}`.replace(/cream cheese/gi, " ")).some((there) => stem(there) === stem(word))));
  return rows.length > 0 && !NOT_OURS.test(text) ? { rows, close: true } : NONE;
}

/** The words that could name something. Figures and glue are out. */
function meant(text: string): string[] {
  // "5 dozen" and "2 tier" are counts. "4 in" and "9 grain" are names, and so is a figure at the end.
  // "Send 4" is how many. "French rolls 4" is the size in the name.
  const uncounted = text.replace(/(?<=\b(?:send|bring|give|need|want|get|order|take|make(?: it| that)?)\s+(?:(?:us|me)\s+)?)\d{1,4}(?=\s*(?:$|[,;!?]|\.(?!\d)))/gi, " ").replace(/\b(?:full|whole|entire) (?=(?:list|menu)\b)|\bbaker['’]?s (?=dozen\b)/gi, " ").replace(/\b(box(?:es)?|pack|case|order|tray) of (?:a )?\d{1,3}\b(?!\s*(?:"|in\b|inch))/gi, "$1").replace(/\b\d{1,3}[\s-]*(?:pcs?|pieces?|ct|count|packs?|pk)\b/gi, " box ").replace(/\bdinner part(?:y|ies)\b|\bfor dinner\b/gi, " ").replace(/(?<![\d/x×])\b\d{1,4}\b(?=[\s-]*\p{L})(?![\s-]*(?:in\b|inch|grain))/giu, " ").replace(/\b(?:two|three|four|five)(?=[\s-]+(?:tier|layer))/gi, " ");
  const words = tokens(uncounted.replace(/\b(?:without(?: the)?|minus)\s+ganache\b|\bganache[\s-]free\b/gi, "no ganache"));
  const kept = words.filter((word, i) => !GLUE.has(word) || (word === "whole" && words[i + 1] === "wheat") || (word === "no" && words[i + 1] === "ganache") || (word === "half" && words[i + 1] === "half") || (word === "half" && words[i - 1] === "half"));
  if (kept.length > 0) return kept;
  if (/dozen|\bbox|\bassort|\bmixed\b/i.test(text)) return ["dozen"];
  return words.filter((word) => /^(?:loaf|loaves)$/.test(word));
}

/** What someone eats or avoids that the kit's reader leaves to each site. */
const DIET_WORDS = /\b(?:gf|df|keto|paleo|diabet\w+|organic|low[ -]?(?:carbs?|sugar|fat|sodium|salt|cal\w*)|sugar[ -]?free|(?:not|less) (?:too |so |very )?sweet)\b/i;
/** Foods people ask to leave out that aren't on the kit's own list. */
const LEFT_OUT = new Set("sugar honey syrup cinnamon raisin custard rum animal marshmallow blueberry strawberry cherry lemon raspberry mango guava banana pumpkin apple berry fruit ube mocha coffee caffeine sprinkle frosting icing fondant topping filling glaze jelly jam seed".split(" "));
/** Foods with no place in a bread, a donut or a cake here. */
const NOT_IN_BREAD = /^(?:shrimps?|crabs?|fish|anchov(?:y|ies)|tuna|squid|onions?|garlic|tofu|pickles?|mushrooms?|olives?|ketchup|mayo|mustard|lettuce|tomato(?:es)?|cilantro|kimchi)$/i;
const HOW_IT_IS = /^(?:crunchy|crispy|crusty|soggy|burnt|burned|stale|hard|dry|chewy|oily|greasy|dense|flaky|dark|tough|old|squished|broken|sliced?|slices|unsliced|uncut|toasted|seeded|seeds?|fondant)$/i;
/** What can be in the dough without the menu saying so. Nobody can be told it isn't there. */
const IN_MOST = /flour|yeast|corn|starch|dye|colou?r|whey|casein|lactose|oil|shortening|fat|gelatin|alcohol|liquor|rum|wine|spice|malt|additive|chemical|preserv|gluten|grain|cream|salt|sodium|carb/i;
/** In everything a bakery makes, or in something its menu doesn't list by food. */
const BASICS = "milk|dairy|butter|cheese|cream|eggs?|soy|wheat|flour|yeast|lard|pork|ham|bacon|meat|beef|alcohol|liquor|gelatin|sesame|oil|shortening|salt|peanuts?|gluten|chicken|fish";
const NUTS = /\b(?:nuts?|walnuts?|pecans?|pistachios?|almonds?)\b/i;
const ALONE = new RegExp(`^(?:any )?(?:${BASICS})$`, "i");
/** "Which breads have milk?" A name with the food in it ("butter rolls") isn't a question about one. */
const ASKS_WHATS_IN = new RegExp(`^(?:which|what|any|do|does|is|are|has)\\b.*\\b(?:has|have|with|any|contains?|uses?|made (?:with|of|from)|in|got)\\b\\s+(?:any |the |real )?(?:${BASICS})\\b(?!\\s+(?:rolls?|bread|buns?|cookies?|pies?|puffs?|horns?|pudding|donuts?|cakes?|melt|sugar|cream|and sugar|frosting|icing|butter))|^(?:any|is there|are there) (?:any )?(?:${BASICS})\\b(?:\\s+(?:in|on|wash)\\b|\\??$)|^(?:${BASICS})\\s+(?:in|on)\\b`, "i");

const mentionsNuts = (item: Item) => /(?<!coco|do)nuts?\b|walnut|pecan|pistachio|almond/i.test(`${item.full} ${item.about ?? ""}`);
/** A food as the menu prints it for an item: "nut free" is walnuts in the carrot cake. */
function printedFood(item: Item, food: string): string[] {
  const nuts = tokens(item.about ?? "").filter((word) => NUTS.test(word));
  return /^(?:tree )?nuts?$/i.test(food) && nuts.length > 0 ? nuts.map((word) => (word === "nut" ? "nuts" : word)) : [food.toLowerCase()];
}
/** The item a question is about, by its whole name. */
function namedIn(page: Page, text: string): Item[] {
  const typed = new Set(tokens(text).map(stem));
  return pages[page].items.filter((item) => {
    const name = tokens(item.name).filter((word) => !kindOf(word));
    return name.length > 0 && name.every((word) => typed.has(stem(word))) && item !== custom;
  });
}

/** "Which cakes have", "does anything contain", "what has". What comes after it is what they're asking about. */
const ASKS_WHICH = /^(?:(?:which|what)(?: of (?:the|your))?(?: (?:breads?|loaves|rolls?|buns?|donuts?|doughnuts?|cakes?|pies?|cookies?|pastr(?:y|ies)|scones?|turnovers?|ones?|items?|things?|flavou?rs?|desserts?))?|(?:do|does|is|are) (?:any(?:thing)?(?: of (?:the|your))?)(?: (?:breads?|loaves|rolls?|buns?|donuts?|doughnuts?|cakes?|pies?|cookies?|pastr(?:y|ies)|scones?|turnovers?|ones?|items?|things?|flavou?rs?|desserts?))?) (?:have|has|got|contains?|uses?|with|(?:(?:is|are|come|comes) )?(?:made )?(?:with|of|from))\s+(?:any |real |the )?(.+)$/i;
/** Words in a description that aren't a food. */
const NOT_A_FOOD = /^(?:layers?|light|rich|sweet|fresh|plain|choice|fillings?|frostings?|icing|toppings?|photos?|top|pieces|slices|swirl|seasonal|optional|available|popular|large|small|mini|jumbo)$/i;
const singular = (word: string) => word.toLowerCase().replace(/ies$/, "y").replace(/s$/, "");
/** Whether the menu's own words for an item say this food. Peanut butter isn't butter, and "No Ganache" doesn't have any. */
function names(item: Item, food: string): boolean {
  if (item.custom) return false;
  // "Nuts" is any of them. Walnuts are only walnuts.
  if (/^(?:tree )?nuts?$/i.test(food)) return mentionsNuts(item);
  const text = `${item.full} ${item.about ?? ""}`.replace(/\(no \w+\)/gi, " ");
  const said = tokens(/peanut/i.test(food) ? text : text.replace(/peanut butter/gi, " ")).map((word) => singular(word).replace(/(?<=^(?:cheese|milk|corn|butter))(?:cake|bread|cream)$/, ""));
  return ` ${said.join(" ")} `.includes(` ${tokens(food).map(singular).join(" ")} `);
}
/** The foods they ask about, in their own words, when the menu names every one of them. Null when it doesn't, since a part of the answer would be worse. */
function foodsAsked(page: Page, rest: string, asked: string[]): string[] | null {
  const plain = rest.replace(/[?.!]+/g, " ").replace(/\s+(?:in|on) (?:it|them|top|those|these)\b.*$/i, "").replace(/(?:\s+(?:for|on|by|at|please|pls|plz|thanks|and|or))+\s*$/i, "").trim();
  const phrase = ASKS_WHICH.exec(plain)?.[1] ?? (ALONE.test(plain) ? plain.replace(/^any /i, "") : "");
  const said = phrase.split(/\s*(?:,|&|\/|\bor\b|\band\b)\s*/i).map(tidy).filter(Boolean);
  const theirs = asked.map((food) => tokens(rest).find((word) => singular(word) === singular(food)) ?? food);
  const known = (foods: string[]) => foods.length > 0 && foods.every((food) => tokens(food).length <= 3 && !tokens(food).some((word) => GLUE.has(word) || kindOf(word) || NOT_A_FOOD.test(word)) && pages[page].items.some((item) => names(item, food)));
  return known(said) ? said : known(theirs) ? theirs : null;
}

/** Where what they rule out stops: "no pan de sal, just ensaymada", "instead of carrot cake do you have velvet". */
const STOP = "(?=\\s*(?:[,;.!?()]|$|\\s[-–—]\\s|\\b(?:for (?:me|us|my)|just|only|but|please|pls|instead|do you|can (?:i|you|we)|is there|i(?:['’]d| want| need)?|and (?:\\d(?![\\s-]*grain)|one|two|three|four|five|six|i|just|only|some|an?|do|can))\\b))";
/** What starts something new after a comma. Anything else there is still part of the "no": "no maple, ube or chocolate". */
const FRESH = "(?:\\d(?![\\s-]*grain)|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|half(?!-half)|some|just|only|but|please|pls|thanks?|thank|hi|hello|i(?:['’](?:d|m|ll))?|we(?:['’](?:d|re|ll))?|you|can|could|may|do|does|is|are|will|what(?:['’]?s)?|which|how|want|need|give|make|get|have|send|for|to|with|in|on|at|by|from|pick(?:up)?|deliver\\w*|instead|maybe|rather|extra|today|tonight|tomorrow|tmrw?|tmw|next|this|(?:mon|tues?|wed(?:nes)?|thur?s?|fri|sat(?:ur)?|sun)(?:day)?)";
/** The rest of a list of things they rule out. */
const CARRIED = `(?:\\s*,(?!\\s*(?:(?:and|&)\\s+)?${FRESH}\\b)\\s*(?:(?:and|or|nor|&|no|not)\\s+)*(?!${FRESH}\\b)[^,;.!?()]+?${STOP})*`;
const LISTED = /\s*(?:,|&|\/|\+|\b(?:or|nor|and|no)\b)\s*(?:(?:or|nor|and|no|not)\b\s*)*/i;
const RULED_OUT = [
  /\b(?:leave|keep|take|cut)\s+(?:out |off )?(?:(?:the|any|all)\s+)?((?!out\b|off\b)[^;.!?\d]+?)\s+(?:out|off)\b/giu,
  new RegExp(
    "(?<!\\bif )\\b(?:(?:any(?:thing)?|every(?:thing)?|all|nothing|something|with)\\s+)?(?:(?<=nothing )(?:with|containing|that has)|(?<=(?:any|anything|everything|all) )but|(?<=\\b(?:any|every|all)(?: the| your)? \\p{L}+ )but(?!\\s+(?:" + FRESH + "|not|no|it|if|when|she|he|they|my|our|the)\\b)|with no|without|w\\/o|w\\/out|(?:(?:hard|firm|flat|big|strong|absolute) )?no (?:on|to)|no|not(?! (?:sure|too|very|so|only|just|yet)\\b)|minus|except(?: for)?|omit(?:ting)?|avoid(?:ing)?|exclud(?:e|ing)|skip(?:ping)?|hold (?:the|off(?: on)?)|leav(?:e|ing) (?:out|off)|keep out|take (?:out|off) (?:the|any)|other th[ae]n|besides|apart from|aside from|instead of|rather than|(?:do(?:n['’]?t| not)|can(?:['’]?t|not)) (?:want|like|need|put|add|include|have|eat|use))\\s+(?:(?:any|all|the|an?|of|with|in|into|more|such)\\s+)*([^,;.!?()]+?" + STOP + CARRIED + ")",
    "giu",
  ),
];
/** "Bagels (-blueberry)". A dash with a space after it only counts inside brackets. */
const DASHED = /(?:(?<=[([]\s*)[-–—]\s*|(?<=^|[\s,(])[-–—](?=\p{L}))([^,;.!?()[\]\d]+?)(?=\s*(?:[,;.!?()[\]]|\s[-–—]|$))/giu;
const FREE = /([\p{L}'’]+(?: [\p{L}'’]+){0,4})[\s-]free\b/giu;
/** "Vanilla cookies peanut free" is free of peanut, and "carrot cake free" of the whole name. */
function freeOf(said: string): string {
  const words = said.split(" ");
  const names = new Set(Object.values(pages).flatMap(({ items }) => items.map(({ name }) => fold(name))));
  const bare = (end: string) => tokens(end).filter((word) => !kindOf(word)).join(" ");
  return words.map((_, i) => words.slice(i).join(" ")).find((end) => names.has(fold(end)) || names.has(bare(end))) ?? words.at(-1)!;
}
/** Asked for by name on the menu, or kept for someone, so it isn't ruled out. */
const NOT_RULED_OUT = /\bpreserv|\bat home\b|\b(?:un)?till?\b/i;
/** Left off a cake without changing what's in it. Anything else that can't be placed may be a food. */
const NOT_FOOD = new Set("hot frozen fresh big small large huge giant tiny rush hurry writing words message name names photo picture candle candles topper decoration decorations theme box bag delivery pickup crust slicing cutting slices plastic wrap paper colors color design bow ribbon flowers stand".split(" "));
/** The same words after a "no", which then rules out nothing on the menu: "no writing", "not frozen". */
const HARMLESS = new RegExp(`\\bnothing (?:fancy|crazy|big|special|major)\\b|\\bfly(?:ing)? out\\b|\\bstop(?:ping)? by\\b|\\bswitch (?:the |my )?(?:pick ?up|day|date|time)\\b|\\bout (?:yet|today)\\b(?=\\s*(?:$|[?.!]))|\\b(?:no|not|without|dont|don['’]t need|skip the)\\s+(?:(?:any|the|a|an)\\s+)?(?:${[...NOT_FOOD].join("|")})\\b`, "gi");
/** More ways to turn a food down that the shared check doesn't read yet. After one of these, nothing is listed. */
const TURNED_DOWN = new RegExp(
  [
    "(?<!\\b(?:don['’]?t|do not|never) )\\bforget (?:about )?(?!to\\b|me[ -]not)",
    "\\b(?:we|i|he|she|they|kids?|everyone)(?:['’]?(?:re|m|s)| are| am| is)? (?:so |all )?(?:over|done with|sick of|tired of|bored of|burnt out on) (?!\\d)",
    "\\b(?:zero|had enough|enough of|too much|ditch|nix|scrap|lose|strike|ban(?:ned)?|yuck\\w*|gross|eww?|nasty)\\b",
    "\\b(?:keep|stay|steer)\\b[^,;.]*\\b(?:away|clear)\\b",
    "\\b(?:list|menu|lot|anything|everything) bar (?=[a-z])",
    "\\bleave\\b[^,;.]*\\b(?:at the (?:shop|store|bakery)|behind|there|home)\\b",
    "(?<!\\bpay)-less\\b",
    "\\b(?:say|saying|bid|kiss) (?:good ?bye|farewell|bye)\\b",
    "\\b(?:kill|(?:in|to) the hospital|swell|swells|swollen|itch\\w*|rash|hives|puke|vomit|throws? up|epi ?pen)\\b",
  ].join("|"),
  "i",
);
/** Said about a food, these may be about an allergy. */
const MAY_HARM = /\b(?:kills?|die|dies|hospital|swell\w*|swollen|itch\w*|rash|hives|puke|vomit|throws? up|epi ?pen|allerg\w*|react\w*|sick(?! of)|ill|safe)\b/i;
/** A cake size, a sheet or a head count, wherever it stands. */
const FIGURES = [PAIR, INCHES, SHEET, PEOPLE];
/** French rolls and bread come by the inch: "french rolls, not 4 inch" leaves out the 4". */
const BY_THE_INCH = /\b(?:french|rolls?|breads?|hoagies?)\b/i;
const NO_INCH = /\b(?:(?:any(?:thing)?|everything|all) but|no|not|without|except(?: for)?|skip|minus)\s+(?:the\s+)?((?:\d{1,2}[\s-]*(?:in(?:ch(?:es)?)?\b|"|”)?\s*(?:,\s*(?:or|and|nor)\b|,|\/|\b(?:or|and|nor)\b)\s*)*\d{1,2}[\s-]*(?:in(?:ch(?:es)?)?\b|"|”))(?:\s*(?:ones?|rolls?)\b)?/gi;
/** Said after the names, these turn them down. In brackets it's only the one it stands beside. */
const AFTER =
  /(?:\s*\((?:skip|no|none|cancel|out|no need|not (?:needed|now|this time))(?: (?:it|this|that|one))?\)|(?:['’]s|\s+(is|are|was|were))\s+(?:both\s+|all\s+)?(?:off (?:the|our|my) (?:list|table|menu|order)|(?:an?\s+)?(?:hard |big |definite )?no(?:[\s-]?go(?:es|s)?|s)?(?: from (?:me|us))?|out|not for us|(?:a )?(?:hard )?pass|(?:way )?too (?:much|expensive|pricey)|the ones? (?:that )?(?:i|we) (?:don['’]?t|do not) (?:want|need|like))|\s*[-–—,(]\s*(?:(?:that|it)['’]?s |which is )?the ones? (?:that )?(?:i|we) (?:don['’]?t|do not) (?:want|need|like)\)?|\s+(?:i|we) (?:don['’]?t|do not) (?:want|need)|\s+(?:has|have|had|needs?|gotta|got) to go|\s+no need|(?:\s+(?:is|are)|['’]s)?\s+(?:no longer|not) (?:needed|wanted|required|necessary)|\s+(is|are|was|were)(?:n['’]?t| not) (?:what (?:i|we) (?:want|wanted|need|needed)|selling|moving)|\s+(?:didn['’]?t|did not|doesn['’]?t|don['’]?t|do not|does not) sell(?: (?:well|here|at all|last (?:time|week)))?|\s*[,;]\s*(?:so\s+)?(?:(?:please )?(?:don['’]?t|do not) (?:send|bring|include|want|need)|none of|no more of|skip) (?:those|that|them|it)|\s+(?:was|were)\s+[^,.;!?]{2,40}?,?\s+so (?:please )?(?:skip|no|leave out|none of|don['’]?t send|don['’]?t bring) (?:it|them|that|those)|\s+(?:we|i) (?:already )?(?:got|have|had|bought)(?: (?:it|them|those))?(?: (?:from|at) (?:somewhere|someplace|someone) else| covered| already)(?: already)?|\s+can wait(?: (?:un)?till?(?: \w+){1,3})?|\s+(?:didn['’]?t|did not) (?:go(?: over)?(?: (?:well|fast))?|move|get eaten)|\s+(?:nobody|no one) (?:ate|eats|likes?|liked|wants?|wanted|touched)(?: it| them)?|\s+(?:got|were|was|came) (?:returned|back)|\s*[?,:]\s*(?:(?:hard|gonna|i['’]?ll|we['’]?ll)\s+)?(?:pass|nope|nah|not today(?!\s*[,;.]?\s*(?:(?:but|maybe|for|on|this|next)\s+)*(?:tom+or+ow|tmrw?|tmw|mon|tues?|wed|thu|fri|sat|sun|week))|no thanks?|no thank you)|\s*\?\s*no|\s+not today(?!\s*[,;.]?\s*(?:(?:but|maybe|for|on|this|next)\s+)*(?:tom+or+ow|tmrw?|tmw|mon|tues?|wed|thu|fri|sat|sun|week))|\s+(?:no(?!\s*\.?\s*\d)|nope|nah))(?:\s+(?:for (?:us|me)|here|now|today|this (?:time|week|month|weekend|order)|last time|please|pls|thanks))*(?=\s*(?:$|[,.;!)]|[-–—]\s|\b(?:and|but|so)\b))/giu;
const JOINT = /(\s*,\s*(?:(?:and|or|&|n)\s+)?|\s+(?:and|or|n|nor)\s+|\s*[&+/]\s*)/i;
const LEADING = /^\s*(?:(?:but|and|so|sorry|also|the|your|those|any|both)\s+)+/i;
const solidName = (name: string) => tokens(name).map(singular).join("");
const wholeNames = new Set((Object.keys(pages) as Page[]).flatMap((page) => pages[page].items.map(({ name }) => solidName(name))));
/** Whether a piece is only the name of something the menu has: "the mango cake". */
const onlyNames = (piece: string) => {
  if (wholeNames.has(solidName(piece.replace(LEADING, "")))) return true;
  const words = tokens(piece.replace(LEADING, "")).filter((word) => !/^(?:the|de|sal|in|a|w|with|one|ones|flavor|flavors)$/.test(word));
  return words.length > 0 && words.length <= 5 && words.every((word) => (!/\d/.test(word) || /^9$/.test(word)) && (kindOf(word) || foodWords.has(singular(word)) || meansOurs(word)));
};
/** "Rye and challah are off the list": the no covers every name joined to it, up to a piece that says more than a name. */
function turnedDownAfter(typed: string): { out: string[]; keep: string; unsure: boolean } {
  const out: string[] = [];
  let unsure = false;
  let keep = "";
  let from = 0;
  for (const found of typed.matchAll(AFTER)) {
    const before = typed.slice(from, found.index);
    const start = Math.max(...[...before.matchAll(/[.;!?]\s+|\s[-–—]\s/g)].map((end) => end.index + end[0].length), 0);
    const pieces = before.slice(start).split(JOINT);
    let at = pieces.length - 1;
    if (!onlyNames(pieces[at] ?? "")) continue;
    const bracket = found[0].trimStart().startsWith("(");
    const single = /^(?:is|was)$/i.test(found[1] ?? found[2] ?? "") || /^['’]s/i.test(found[0]);
    const names = [pieces[at]!];
    while (at >= 2) {
      const [joint, next] = [pieces[at - 1]!, pieces[at - 2]!];
      const comma = joint.trim() === ",";
      if (bracket && comma) break;
      if (!onlyNames(next)) {
        // "2 dz baguette and rye are off the list" may be about both.
        if (!comma && tokens(next).some((word) => kindOf(word) || foodWords.has(singular(word)))) unsure = true;
        break;
      }
      // "Challah, rye is a no go" is about the rye.
      if (single && comma) break;
      names.unshift(next);
      at -= 2;
    }
    out.push(...names.map((name) => tidy(name.replace(LEADING, ""))));
    keep += `${before.slice(0, start)}${pieces.slice(0, at).join("")} `;
    from = found.index + found[0].length;
  }
  if (out.length === 0) return { out, keep: typed, unsure };
  return { out, keep: tidy(`${keep}${typed.slice(from)}`.replace(/(?:\s*[,;]\s*)+(?=[.;,!?]|$)/g, "").replace(/\s*,(?:\s*,)+/g, ",").replace(/([.;!?])\s*[,;.]+/g, "$1").replace(/^[\s,;.!)-]+(?:(?:and|but|so)\s+)?/i, "")), unsure };
}
/** Said before the names, these turn them down. A bare "no" or "not" may be about a food, so it's read here only when the same thing is named beside it. */
const BEFORE =
  /(?:^|(?<=[,.;!?)]\s*)|\b(?:but|and|so|then|actually|please|pls)\s+)(?:(?:no thanks (?:on|to)|(?:nobody|no one)(?: here)? (?:buys?|bought|likes?|liked|eats?|wants?|orders?|ordered)|not a (?:big |huge )?fan of|(?:we['’]?re|we are|i['’]?m|i am) (?:loaded|good|set|stocked|overstocked) (?:up )?(?:with|on|for)|(?:(?:i|we|he|she|they|everyone|everybody|(?:the|my|our) \p{L}+)(?: here)?(?:['’]?(?:re|m|s|ve)| are| am| is| have| has)?\s+(?:(?:so|all|kinda|really|just)\s+)*(?:over|done with|sick of|tired of|bored of|never (?:use|order|buy)|hates?|dislikes?|can['’]?t stand|not feeling|had enough(?: of)?|(?:still )?(?:have|got) (?:plenty|enough|lots|tons)(?: of)?|(?:don['’]?t|doesn['’]?t|do not|does not) care for))|(?:had )?enough(?: of)?|(?:(?:i|we)(?:['’]?ve)?\s+)?already (?:have|got|bought)|not feeling|no need for|(?:hard |gonna |i['’]?ll |we['’]?ll )?pass on|hard no on|(?:please |pls )?forget(?: about)?|(?:get|getting) rid of|never (?:use|order|buy)|ditch|scrap|lose|86|scratch|drop|skip|cancel|remove|nix|hold|take off|leave (?:off|out))|(no|not|without|minus))\s+([^,.;!?()]+?)(?:\s+(?:off|from) (?:my|our|the) (?:list|order))?(?:\s+(?:please|pls|thanks|for now|today|this (?:time|round)(?: around)?|again|anymore|stuff))*(?=\s*(?:$|[,.;!?)]|[-–—]\s|\b(?:so|but|(?:and )?(?:just|only|send|add|give|bring|keep|double))\b))/giu;
const PIECES = new RegExp(`${JOINT.source.slice(0, -1)}|[.;!?]+\\s+)`, "i");
const AMOUNTS = /^\s*(?:(?:\d+(?![\s-]*grain)|an?|one|two|three|four|five|six|half a|a few|some)\s+)?(?:(?:x|dz|doz|dozens?|cs|cases?|box(?:es)?|packs?|loaf|loaves|pcs?|pieces?|trays?)\s+)?(?:of\s+)?/i;
/** A printed name with a number in it, held as one plain word while the amounts are read: "rye 3 9-grain 1", "2 half-half dozen". */
const NUMBERED = /\b(?:9|nine)[\s-]*grains?\b|\bfrench\s+(?:rolls?|breads?)\s+\d{1,2}(?:\s*["”]|[\s-]*in(?:ch(?:es)?)?\b)|\b\d{1,2}(?:\s*["”]|[\s-]*in(?:ch(?:es)?)?\b)\s*(?:french\s+)?(?:rolls?|breads?)\b|\bhalf[\s-]+half(?:\s+(?:dozen|doz|dz)\b)?/gi;
function withNamesHeld<T extends string | string[]>(text: string, read: (held: string) => T): T {
  const names: string[] = [];
  const held = text.replace(NUMBERED, (name) => `zq${"abcdefghijklmnoprstuvwxy"[names.push(name) - 1] ?? "zz"}qz`);
  if (names.length === 0 || names.length > 24) return read(text);
  const back = (said: string) => said.replace(/zq([a-y])qz/gi, (_, at: string) => names["abcdefghijklmnoprstuvwxy".indexOf(at.toLowerCase())] ?? "");
  const found = read(held);
  return (typeof found === "string" ? back(found) : found.map(back)) as T;
}
/** The kit's cuts, with the names that have a number in them kept whole. */
const cutOrder = (text: string) => withNamesHeld(text, (held) => splitOrder(held, { names: PRINTED }));
const bareName = (piece: string) => solidName(piece.replace(LEADING, "").replace(AMOUNTS, "").replace(/^\s*the\s+/i, "").replace(/\s+(?:please|pls|thanks)\s*$/i, ""));
function turnedDownBefore(typed: string): Turned {
  const out: string[] = [];
  let unsure = false;
  let either: Either | undefined;
  const keep = typed.replace(BEFORE, (all: string, bare: string | undefined, said: string, at: number) => {
    const names = said.split(/\s+(?:and|or|nor|n)\s+|\s*[&+/]\s*/i);
    if (!names.every(onlyNames)) return all;
    const [before, after] = [typed.slice(0, at), typed.slice(at + all.length)];
    const elsewhere = `${before} , ${after}`.split(PIECES).map(bareName);
    if (bare && !names.every((name) => elsewhere.includes(bareName(name)))) return all;
    // "Drop the rye, challah and bagels" may be three to drop.
    const next = /^\s*,\s*([^.;!?]*)/.exec(after)?.[1];
    if (next && (/\b(?:or|nor)\b/i.test(next) || (/\s(?:and|&|n)\s/i.test(next) && next.split(PIECES).every((piece, i) => i % 2 === 1 || onlyNames(piece))))) {
      unsure = true;
      if (!/\b(?:or|nor)\b/i.test(next)) either = { list: tidy(next), without: `${typed.slice(0, at)}${all}${after.replace(/^\s*,\s*[^.;!?]*/, "")}` };
    }
    out.push(...names.map((name) => tidy(name.replace(LEADING, ""))));
    return " ";
  });
  return { out, keep: out.length > 0 ? tidy(keep.replace(/(?<=^|[,.;!?])\s*(?:(?:and|but|just)\s+)*(?:keep|double(?: up on)?)\s+(?=(?:the|my|our)\s|\p{L}{3,}|9[\s-]?grain)/giu, " ").replace(/^[\s,;.!)-]+(?:(?:and|but|so)\s+)?/i, "").replace(/\s*,(?:\s*,)+/g, ",").replace(/([.;!?])\s*[,;.]+/g, "$1")) : typed, unsure, either };
}
/** A no beats a yes: "rye or challah but no challah" asks for the rye. */
function withoutNames(typed: string, out: string[]): string {
  const gone = new Set(out.map(bareName));
  const pieces = typed.split(PIECES);
  if (!pieces.some((piece, i) => i % 2 === 0 && gone.has(bareName(piece)))) return typed;
  let left = "";
  pieces.forEach((piece, i) => {
    if (i % 2 === 0 && piece.trim() && !gone.has(bareName(piece))) left += `${left ? (pieces[i - 1] ?? " ") : ""}${piece}`;
  });
  return tidy(left);
}
/** "Challah, rye not till Friday", when there's more than the rye. */
const NOT_TILL = /(?<=^|[,;.!?]\s*|\b(?:and|but)\s+)([^,;.!?]+?)\s+not (?:un)?till?\b[^,;.!?]*/giu;
/** "Rye next month, challah now": the rye can wait, and only the challah is for now. */
function waits(typed: string): { out: string[]; keep: string } {
  const till = [...typed.matchAll(NOT_TILL)].filter(([, name]) => onlyNames(name!)).map(([all]) => all);
  const late = [...withNamesHeld(typed, putOff), ...(tidy(till.reduce((text, piece) => text.replace(piece, " "), typed)).replace(/[^\p{L}]+/gu, "") ? till : [])];
  const out = late.map((piece) => tidy(piece.replace(/^(?:the|maybe)\s+/i, "").replace(/\s+(?:later(?: on)?|(?:some )?(?:other|another) (?:time|day)|next (?:month|week|year|time|order)|not (?:un)?till?)\b.*$/i, "")));
  if (out.length === 0 || !out.every(onlyNames)) return { out: [], keep: typed };
  const left = late.reduce((text, piece) => {
    const at = text.toLowerCase().indexOf(piece.toLowerCase());
    return at < 0 ? text : `${text.slice(0, at)},${text.slice(at + piece.length)}`;
  }, typed);
  return { out, keep: tidy(left.replace(/\b(?:right |for )?now\b/gi, " ").replace(/\s*[,;]\s*(?:(?:and|but|then|&)\s*)?(?=[,;.!?]|$)/gi, "").replace(/^[\s,;.!]+(?:(?:and|but|then|&)\s+)?/i, "")) };
}
/** A list after a no that can be read two ways, and their words without it. */
interface Either {
  list: string;
  without: string;
}
interface Turned {
  out: string[];
  keep: string;
  unsure: boolean;
  either?: Either;
}
/** What they turn down by its name on the menu, wherever the no stands. */
function declined(typed: string): Turned {
  const later = waits(typed);
  const after = turnedDownAfter(later.keep);
  const before = turnedDownBefore(after.keep);
  const out = [...later.out, ...after.out, ...before.out];
  // "We have plenty of rye, so none of that."
  const rest = before.keep.replace(/[\s,;]*(?:\b(?:so|and)\s+)?(?:\b(?:please )?(?:don['’]?t|do not) (?:send|bring|include|want|need)|\bnone of|\bno more of|\bskip) (?:those|that|them|it)\b(?: (?:please|pls|this time|today))*(?=\s*(?:$|[,.;!]))/gi, "");
  return { out, keep: out.length > 0 ? withoutNames(rest, out) : typed, unsure: after.unsure || before.unsure, either: before.either };
}
/** Everything but, and what they say they don't want, cover every name after them. */
const COVERS_ALL = /\b(?:but|except|other th[ae]n|besides|apart from|aside from|every\w*|all|any\w*|nothing|want|like|need|put|add|include|have|eat|use|walang|without any)\b/i;
/** What the sentence asks for before its no. */
const earlierIn = (before: string) => tokens(before.split(/[.;!?]/).at(-1)!).filter((word) => !GLUE.has(word) || kindOf(word));
/** "Glazed", "2 doz glazed" and "glazed 2 doz": the whole name of something on the menu. */
const isWhole = (piece: string) => {
  const name = bareName(piece.replace(/\s+\d+\s*(?:x|dz|doz|dozens?|cs|cases?|loaf|loaves|boxe?s?|trays?|packs?|pcs?)?(?=\s*(?:$|please\b|pls\b|thanks?\b))/i, ""));
  return wholeNames.has(name);
};
/** "Donuts, no sprinkles, glazed": the glazed is the donut they'd like, so the kind before the no doesn't bring the rest along. */
function theOne(given: string, keep: string): string {
  const [, kinds = "", item = ""] = /^([^,;.!?]+?)\s*[,;.](?:\s*[,;.])*\s*([^,;.!?]+?)[\s.!]*$/.exec(keep) ?? [];
  const before = tokens(kinds).filter((word) => !GLUE.has(word) || kindOf(word)).map(kindOf);
  if (before.length === 0 || !before.every((kind) => kind !== undefined) || !isWhole(item) || !/^[\s,;.:-]*(?:(?:but|and)\s+)?(?:no|not|without|minus|skip|except|hold)\b/i.test(given.slice(given.indexOf(kinds) + kinds.length))) return keep;
  return before.every((kind) => ofKind(pageOfKind(kind!), kind!).some((one) => askedFor(one.page, item).has(one))) ? item : keep;
}
/**
 * Where a no stops in "no rye, challah, hoagies": at the first, and the rest are what they'd like. "Or" makes it one list, and so does
 * a no of its own. "Hoagies, no rye, challah and bagels" could be either.
 */
function listAfter(lead: string, said: string, before: string, after: string): { refused: string; wanted?: string; unsure?: boolean; either?: string } {
  const parts = said.split(/\s*,\s*/);
  // "Also" and "plus" make the list wanted.
  const added = parts.findIndex((part, i) => i > 0 && /^(?:(?:and|but)\s+)?(?:also|plus|add)\s/i.test(part));
  if (added > 0 && !COVERS_ALL.test(lead)) return { refused: parts.slice(0, added).join(", "), wanted: parts.slice(added).join(", ").replace(/^(?:(?:and|but)\s+)?(?:also|plus|add)\s+/i, "") };
  const last = parts.reduce((at, part, i) => (/\b(?:or|nor)\b|^(?:(?:and|but)\s+)?(?:no|not)\b/i.test(part) ? i : at), 0);
  const rest = parts.slice(last + 1);
  if (rest.length === 0 || COVERS_ALL.test(lead)) return { refused: said };
  // "Pullman" is the Pullman White. "Coconut" is a food that could be on anything.
  const isFood = (part: string) => FLAVOR.test(tidy(part)) || sameFood(part) !== undefined || tokens(part).some((word) => HEALTH.test(word) || LEFT_OUT.has(singular(word)));
  const names = (part: string) => PAGES.some((page) => askedFor(page, part).size > 0) || tokens(part).some((word) => kindOf(word) !== undefined) || (onlyNames(part) && !isFood(part));
  // "Donuts, no sprinkles, glazed 2 doz": one item by its whole name, or with an amount, is what they'd like.
  const [only = ""] = rest;
  if (last === 0 && rest.length === 1 && /^\s*(?:no|not|without|minus)\s/i.test(lead) && !/\s(?:and|&|n)\s/i.test(only) && earlierIn(before).length > 0 && isWhole(only)) return { refused: parts[0]!, wanted: only.replace(/^(?:and|&|plus|also)\s+/i, "") };
  // "Donuts without maple, ube": only a kind is wanted.
  const earlier = earlierIn(before);
  const either = rest.join(", ").replace(/\s+(?:please|pls|thanks?|thank you)$/i, "");
  // "Donuts, no maple, ube" may be the ube they want, or one more to leave out.
  if (last === 0 && rest.every(names) && /^\s*(?:no|not|without|minus)\s/i.test(lead) && earlier.length > 0 && earlier.every(kindOf) && !/^(?:and|&|plus|also)\s/i.test(rest[0]!) && !/\b(?:every\w*|all|any\w*)\b/i.test(before)) return { refused: said, unsure: true, either };
  // "Maple, no bacon, coconut": one flavor by itself may be either, too.
  if (last === 0 && rest.length === 1 && earlier.length > 0 && !names(rest[0]!) && isFood(rest[0]!) && onlyNames(rest[0]!) && /^\s*no\s/i.test(lead)) return { refused: said, unsure: true, either };
  if (!rest.every(names) || (earlier.length > 0 && earlier.every(kindOf) && !(rest.length === 1 && /^(?:and|&|plus|also)\s/i.test(rest[0]!))) || /\b(?:every\w*|all|any\w*)\b/i.test(before.split(/[,.;!?]/).at(-1)!)) return { refused: said };
  const beside = [before, after].some(names);
  // "No crinkles or scones, cheesecake for Saturday" says where the no ends.
  const and = rest.some((part, i) => /\S\s+(?:and|&|n)\s/i.test(part) || (i > 0 && /^(?:and|&|n)\s/i.test(part)));
  if (last === 0 && and && (beside || !/^\s*(?:no|not)\s/i.test(lead))) return { refused: said, unsure: true, either };
  return { refused: parts.slice(0, last + 1).join(", "), wanted: rest.join(", ").replace(/^(?:and|&|plus|also)\s+/i, "") };
}
/** What they rule out, and their words without it. A day, a size or a head count in the part that goes still counts. */
export function ruledOut(given: string, now: OrderClock): Turned {
  learn();
  const { out, keep: rest, unsure: maybe, either: before } = declined(given);
  let two = before;
  // "Leave off the rye, add 1 dozen bagels": what they add isn't in the list before it.
  const typed = rest.replace(/,(?=\s*(?:(?:and|but|so)\s+)?(?:add|send|bring|give (?:me|us))\b)/gi, ";");
  let unsure = maybe;
  // "No answer when I called": the kit knows an everyday "no" from a refusal. A no right before something on the menu is always one: "no 9-grain".
  const everyday = (whole: string) => {
    const [, first = ""] = /^(?:no|(?:do not|don['’]?t) have)\s+(?:(?:the|a|an|any|more)\s+)*([\p{L}\p{N}-]+)/iu.exec(whole) ?? [];
    return first !== "" && !/\d/.test(first) && !tokens(first).some((word) => foodWords.has(singular(word)) || kindOf(word) || meansOurs(word) || NOT_FOOD.has(word)) && !saysNo(typed, PRINTED);
  };
  let keep = !BY_THE_INCH.test(typed) ? typed : typed.replace(NO_INCH, (_, sizes: string) => {
    out.push(...(sizes.match(/\d{1,2}/g) ?? []).map((n) => `${n}"`));
    // "No 6 inch, 4 inch": one list, or what they'd like instead.
    if (/,/.test(sizes) && !/\b(?:or|nor|and)\b/i.test(sizes)) unsure = true;
    return " ";
  });
  for (const words of [DASHED, ...RULED_OUT, FREE]) {
    keep = keep.replace(words, (all: string, span: string, at: number, text: string) => {
      // "Hold the carrot cake for me" is a cake to keep.
      if (/^hold\b/i.test(all) && /^\s*for (?:me|us)\b/i.test(text.slice(at + all.length))) return all;
      const list = words === FREE ? freeOf(span) : span;
      const before = words === FREE ? span.slice(0, span.length - list.length) : "";
      const whole = all.slice(before.length);
      // "Leave the rye here, take the nuts out" is two things, and the last check reads it.
      if (NOT_RULED_OUT.test(whole) || everyday(whole) || (/,/.test(list) && /\b(?:leave|keep|take|cut|want|need)\b/i.test(list))) return all;
      const { refused: said, wanted, unsure: both, either } = listAfter(whole.slice(0, whole.lastIndexOf(list)), list, `${text.slice(0, at)}${before}`, text.slice(at + all.length));
      if (both) unsure = true;
      if (either && given.includes(list)) two = { list: either, without: given.replace(list, list.split(/\s*,\s*/)[0]!) };
      const spots = [...(dayIn(wanted ? said : whole, now)?.spots ?? [])];
      // The 4 in "French rolls 4 in" is part of the name.
      const counted = said.replace(/\bfrench (?:rolls?|breads?) \d+\s*(?:"|”|in(?:ch(?:es)?)?\b)/gi, " ");
      for (const figure of FIGURES) spots.push(...[...spots.reduce((left, spot) => left.replace(spot, " "), counted).matchAll(new RegExp(figure, figure.flags.replace("g", "") + "g"))].map(([figures]) => figures.trim()));
      const thing = tidy(spots.reduce((left, spot) => left.replace(spot, " "), said));
      if (meant(thing).length === 0) return all;
      const [first = "", ...others] = thing.split(LISTED).filter((part) => meant(part).length > 0);
      // "No rush, carrot cake" and "no candles, two layers" rule out nothing on the menu.
      if (/,/.test(said) && meant(first).every((word) => NOT_FOOD.has(word))) return all.replace(said, said.slice(said.indexOf(",")));
      // "No 9 inch, carrot cake and velvet cake" turns down a size. The cakes after it are wanted, unless "or" makes it one list.
      const [figure = "", ...after] = said.split(",");
      if (after.length > 0 && FIGURES.slice(0, 3).some((size) => tidy(figure.replace(size, " ")) === "")) {
        if (/\b(?:or|nor)\b/i.test(said)) unsure = true;
        else return `${before} ${after.join(",")} `;
      }
      out.push(first, ...others);
      return `${before} ${spots.join(" ")}${wanted ? `, ${wanted}` : ""} `;
    });
  }
  const plain = out.map((thing) => tidy(thing.replace(/(?:\s+(?:thanks?|thank you|thx|please|pls|po|tho|though|(?:for |right )?now|today|again|anymore|stuff|this (?:time|round)(?: around)?|this (?:week|month|weekend)))+$/i, "")) || thing);
  return { out: plain.map((thing) => (/^(?:the\s+)?[^,]+\sones?$/i.test(thing) && wholeNames.has(solidName(thing.replace(/^the\s+|\s+ones?$/gi, ""))) ? tidy(thing.replace(/^the\s+|\s+ones?$/gi, "")) : thing)), keep: theOne(given, tidy(keep.replace(/^[\s,;.]+|[\s,;]+$/g, "").replace(/[\s,]+(?:but|and|or)$/i, ""))), unsure, either: two };
}
/**
 * "Rye, no pullman, donuts and carrot cake": the list after the no, what to search for until they say, and the same words read
 * each way. Null when their words can only be read one way.
 */
export const eitherWay = (query: string, now: OrderClock): { list: string; without: string; want: string; leave: string } | null =>
  orElse(() => {
    const typed = tidy(joined(query));
    const { either } = ruledOut(typed, now);
    if (!either || HARD.test(typed) || MAY_HARM.test(typed) || DIET_WORDS.test(typed)) return null;
    const without = tidy(either.without).replace(/[\s,;.]+$/, "");
    const list = either.list.split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean);
    return { list: either.list, without, want: `${without}; ${list.join("; ")}`, leave: `${without}; no ${list.join(" or ")}` };
  }, () => null);
/** What each picture above a list shows, in the menu's words. */
const PICTURES = { pullman: "pullman white loaf", pandesal: "pan de sal rolls", buns: "hamburger buns", rye: "rye loaf", donuts: "donuts with chocolate, ube, sprinkles and glaze, glazed", haupia: "haupia sunrise cake with coconut", ube: "ube donut", maple: "maple bacon donut" };
export type Pictured = keyof typeof PICTURES;
/** With a no in their words: the pictures that show it, and null when there's no no. A list we're still asking about counts as a no. */
export function picturesOf(query: string, now: OrderClock): Pictured[] | null {
  return orElse(() => {
    const typed = eitherWay(query, now)?.leave ?? query;
    const { out } = ruledOut(tidy(joined(typed)), now);
    const said = asSaid(typed);
    if (out.length === 0 && refusals(said).refused.length === 0) return null;
    const shows = (printed: string) => printsWhatTheyRefused(said, printed) || out.some((thing) => inWords(thing, printed) || (bareThing(thing) !== "" && bareThing(thing).split(" ").every((word) => tokens(printed).map(singular).includes(singular(word)))) || (bareThing(thing) === "" && tokens(thing).map(singular).some((word) => tokens(printed).map(singular).includes(word))));
    return (Object.keys(PICTURES) as Pictured[]).filter((name) => shows(PICTURES[name]));
  }, () => null);
}
/** A misspelled word as the page's own menu spells it, when it's one slip from it. */
function spelled(page: Page, text: string): string {
  const there = new Set(pages[page].items.flatMap((item) => tokens(`${item.full} ${recipe(item)}`)));
  return tokens(text).map((word) => (there.has(word) || GLUE.has(word) || word.length < 5 || NOT_A_SLIP.has(word) ? word : ([...there].find((other) => other.length > 4 && fair([word], other)) ?? word))).join(" ");
}
/** Red velvet, Boston cream pie and eclairs are usually made with chocolate, and the menu doesn't say theirs aren't. */
const CHOCOLATE = /choc|cocoa|ganache|oreo|brownie|mocha|smores|tiramisu|velvet|boston cream|eclair/i;
/** Apple, pumpkin and carrot are usually baked with cinnamon. */
const CINNAMON = /cinna|strudel|apple|pumpkin|carrot|oatmeal/i;
/** "Seasonal fruit" can be any of them. */
const OR_FRUIT = (fruit: string) => new RegExp(`${fruit}|fruit`, "i");
/**
 * One food under every name the menu prints for it, and what people call it. Turning down any of them turns down all of them.
 * Only what the menu's own words support is here: the Pig in a Blanket is drawn on this site with a hot dog in it.
 */
const SAME_FOOD: { said: RegExp; printed: RegExp }[] = [
  { said: /^(?:(?:vanilla|cool|cream cheese|sweet|fresh) )?whip(?:p(?:ed|ing))?(?: (?:cream|creme|vanilla|frosting|icing|topping))?s?$/, printed: /(?:(?:vanilla|cream cheese(?: with)?) )?\bwhip(?:ped)?\b(?: (?:cream|frosting))?/i },
  { said: /^(?:hot ?dog|corn ?dog|frank|frankfurter|sausage|wiener|weiner|pig in a blanket|pigs? in blanket)$/, printed: /hot dog|pig in a blanket/i },
  { said: /^(?:custard|bavarian(?: cream)?|boston(?: cream)?|pastry cream|cream filling|flan|latiya)$/, printed: /custard|boston cream|latiya/i },
  { said: /^(?:ganache|fudge|chocolate (?:ganache|glaze|coating|frosting|icing))$/, printed: /(?:chocolate )?ganache/i },
  { said: /^(?:coconut|niyok|coconut flake|toasted coconut)$/, printed: /coconut|haupia/i },
  { said: /^haupia(?: pudding)?$/, printed: /haupia/i },
  { said: /^(?:choco|chocolate|choc|cocoa|cacao)$/, printed: CHOCOLATE },
  { said: /^(?:coffee|mocha|espresso|kafe|cafe|caffeine)$/, printed: /coffee|mocha|kafe|tiramisu/i },
  { said: /^(?:cream cheese|cheesecake|cream cheese (?:frosting|icing|whip|filling))$/, printed: /cream cheese|cheesecake|cheese pies/i },
  { said: /^(?:cinnamon|cinnamon sugar)$/, printed: CINNAMON },
  { said: /^(?:marshmallow|smore)$/, printed: /marshmallow|smores/i },
  { said: /^(?:oreo|cookie(?:s)? and cream)$/, printed: /oreo/i },
  { said: /^(?:red velvet|velvet)$/, printed: /velvet/i },
  { said: /^(?:frosting|icing|buttercream|butter ?cream)$/, printed: /frosting|icing|buttercream|whip|ganache/i },
  { said: /^(?:berry|berries|mixed berry)$/, printed: /berr(?:y|ies)|fruit/i },
  { said: /^(?:fruit|fresh fruit|seasonal fruit)$/, printed: /fruit(?!y pebbles)|berr(?:y|ies)|cherr|lemon|mango|guava|apple|banana|pumpkin|raisin/i },
  // "Seasonal fruit" may be any of these, though the menu names none of them.
  { said: /^(?:kiwi(?:fruit| fruit)?|grape|papaya|peache?|orange|pineapple|(?:water)?melon|cantaloupe|honeydew|(?:dragon|passion|star|jack|bread) ?fruit|lychee|longan|rambutan|soursop|calamansi|lime|plum|apricot|nectarine|pear|fig|grapefruit|tangerine|mandarin|pomegranate|guyabano|citru)$/, printed: /\bfruits?\b/i },
  { said: /^(?:mousse)$/, printed: /mousse/i },
  { said: /^(?:cereal|pebbles?)$/, printed: /pebbles/i },
  { said: /^(?:sprinkle|jimmies)$/, printed: /sprinkle/i },
  { said: /^(?:wheat|whole wheat|brown bread)$/, printed: /wheat|grain/i },
  { said: /^(?:rum|liquor|alcohol)$/, printed: /\brum\b/i },
  { said: /^(?:peanut butter|peanut)$/, printed: /peanut/i },
];
/** Only the food in what they said: "blueberry", from "blueberry on top". */
const foodIn = (thing: string) => {
  const said = tidy(thing).split(" ");
  const food = (word: string, i: number) => (/^whole$/i.test(word) && /^wheat/i.test(said[i + 1] ?? "")) || tokens(word).some((one) => foodWords.has(singular(one)) || kindOf(one) !== undefined || meansOurs(one) || LEFT_OUT.has(one) || HEALTH.test(one));
  const places = said.flatMap((word, i) => (food(word, i) ? [i] : []));
  return places.length === 0 ? thing : said.slice(places[0], places.at(-1)! + 1).join(" ");
};
const wordsOnly = (thing: string) => tokens(thing.replace(/\b(?:on|in) (?:it|top|them|that|there)\b.*$|\bat all\b.*$/i, " ")).map((word) => (word === "cookies" ? word : singular(word))).filter((word) => !PAGE_KINDS.has(kindOf(word) ?? "") && !/^(?:any|the|a|an|real|extra|please|one|ones|kind|type|stuff|version|flavor|flavour|thing|po|pls|thank|thanks)$/.test(word)).join(" ").replace(/pigs? in a? ?blanket/, "pig in a blanket");
const sameFood = (thing: string) => (SAME_FOOD.find(({ said }) => said.test(wordsOnly(thing))) ?? FLAVORS.find(({ said }) => said === wordsOnly(thing)))?.printed;
/** A version of another item has what that one has, unless the menu says it doesn't. */
const VERSION_OF: Record<string, string> = { "Latiya Kafe": "Latiya", "Haupia Sunrise Cake": "Haupia Cake", "Chocolate Haupia Cake": "Haupia Cake", "Chocolate Strawberry Shortcake": "Strawberry Shortcake", "French Apple Pie": "Apple Pie", "Apple Strudel Turnover": "Apple Turnover", "Sourdough Boule": "Sourdough", "Sourdough Melt": "Sourdough", "Stuffed Pan de Sal": "Pan de Sal" };
const printedFor = ({ full, about = "" }: Item) => `${full} ${about}`.replace(/\(no \w+\)/gi, " ");
/** What the menu prints for an item, without the food it's sold without, and for the one it's a version of. */
const printedText = (item: Item) => {
  const base = VERSION_OF[item.name];
  return [item, ...(base ? pages[item.page].items.filter(({ name, about }) => name === base && !!about) : [])].map(printedFor).join(" ");
};
/** Party cakes and filled pastries with no flavor in their name, and no description. */
const NO_FLAVOR = /^(?:Cupcakes|Jelly Rolls|Cupcake cakes|Jumbo cupcakes|Mini cakes|Cake pops|Gender reveal cakes|Rainbow cakes|Cream Horns|Cream Puffs|Eclairs)$/;
/** The food as the menu prints it for this item, when it does. */
function holds(item: Item, thing: string): string[] | null {
  if (item.custom) return null;
  if (names(item, thing)) return printedFood(item, thing);
  const printed = printedFor(item);
  const found = sameFood(thing)?.exec(printed);
  // The whole word: "blueberry", not "blueberr".
  return found ? [`${/\p{L}*$/u.exec(printed.slice(0, found.index))![0]}${found[0]}${/^\p{L}*/u.exec(printed.slice(found.index + found[0].length))![0]}`.toLowerCase()] : null;
}

/** "Crown lists Velvet Cake with cream cheese whip. Ask the bakery whether it contains chocolate." The menu's words only suggest it. */
function mayHold(item: Item, thing: string): string | null {
  const food = holds(item, thing);
  if (!food || names(item, thing) || !fold(item.name).includes(fold(food[0]!)) || fold(food[0]!).includes(wordsOnly(thing))) return null;
  const dressed = /^[^,.]*?( with [^,.]+)/.exec(item.about ?? "")?.[1] ?? "";
  const many = /s$/.test(item.name);
  return `Crown lists ${item.name}${dressed}. Ask the bakery whether ${many ? "they contain" : "it contains"} ${wordsOnly(thing)}.`;
}

/** Everything a ruled-out thing could mean: the item by that name, however it's spelled, or anything whose printed words say it. */
function hiddenBy(page: Page, thing: string): Item[] {
  if (/^\d{1,2}"$/.test(thing)) return pages[page].items.filter(({ full }) => full.includes(` ${thing}`));
  const words = meant(thing).filter((word) => !PAGE_KINDS.has(kindOf(word)!));
  if (words.length === 0) return [];
  const bare = (text: string) => tokens(text).filter((word) => !PAGE_KINDS.has(kindOf(word) ?? "")).map(singular).join(" ");
  // "Stuffed pandesal" is the Stuffed Pan de Sal.
  const solid = (text: string) => bare(text).replace(/ /g, "");
  // "French apple" is the French Apple Pie. A hot dog is a food by itself.
  const itsName = words.length > 1 ? pages[page].items.find(({ name }) => solid(name) === solid(thing) || (!sameFood(thing) && !words.every((word) => HEALTH.test(word)) && ` ${bare(name)} `.includes(` ${bare(thing)} `)))?.name : undefined;
  const item = itsName !== undefined;
  const names = itsName !== undefined && solid(itsName) === solid(thing) ? bare(itsName) : bare(thing);
  // "Mild and spicy" comes both ways, and "No Ganache" has none.
  const said = (one: Item) => tokens(`${one.full} ${one.about ?? ""}`.replace(/\(no \w+\)|\bmild and spicy\b/gi, " ")).map(singular);
  return pages[page].items.filter((one) => (item ? ` ${said(one).join(" ")} `.includes(` ${names} `) : words.some((word) => (kindOf(word) ? words.length === 1 && new RegExp(`\\b${kindOf(word)}\\b`).test(one.tags) : said(one).includes(singular(word)))))).concat(every(page, words, fixedText), pages[page].items.filter((one) => !item && !!sameFood(thing)?.test(printedText(one)) && !one.custom));
}
/** Everything that may be what they've turned down, by any name for it. */
const refusedBy = (page: Page, given: string) => {
  const thing = /^\d/.test(given) ? given : spelled(page, given);
  const taste = tasteOf(thing)?.printed;
  const printed = taste ? pages[page].items.filter((item) => !item.custom && taste.test(printedText(item))) : [];
  return HOW_IT_IS.test(thing.trim()) ? [] : unique([...hiddenBy(page, thing), ...printed]).filter(({ full }) => !fold(full).includes(`no ${fold(thing)}`));
};
/** What people call an item, run together: its name, and its name without "cake" or "donut" unless that's only a flavor. */
const CALLED = new Map<Page, Map<string, Item[]>>();
function calledOn(page: Page): Map<string, Item[]> {
  const known = CALLED.get(page) ?? new Map<string, Item[]>();
  if (known.size === 0) {
    for (const item of pages[page].items) {
      if (item.custom) continue;
      const short = tokens(item.name).filter((word) => !PAGE_KINDS.has(kindOf(word) ?? "")).map(singular).join("");
      const flavor = item.name !== short && (FLAVORS.some(({ said }) => said === short) || short === "chiffon" || short === "sponge");
      for (const name of unique([solidName(item.name), solidName(item.full), ...(ONE_WORD[item.name] ?? []).map(solidName), ...(flavor ? [] : [short])])) known.set(name, [...(known.get(name) ?? []), item]);
    }
    CALLED.set(page, known);
  }
  return known;
}
/** The items they ask for by name, the longest name first: "chocolate haupia cake" isn't the haupia cake too. */
function askedFor(page: Page, text: string): Set<Item> {
  const called = calledOn(page);
  const words = tokens(text).map(singular);
  const found = new Set<Item>();
  for (let from = 0; from < words.length; from++) {
    for (let to = Math.min(words.length, from + 8); to > from; to--) {
      const items = called.get(words.slice(from, to).join(""));
      if (!items) continue;
      for (const item of items) found.add(item);
      from = to - 1;
      break;
    }
  }
  return found;
}
/** Without "the" in front and "ones" or "donuts" behind it. */
const bareThing = (thing: string) => tokens(thing).filter((word) => !PAGE_KINDS.has(kindOf(word) ?? "") && !/^(?:the|any|ones?|kinds?|flavou?rs?)$/.test(word)).map(singular).join(" ");
/** "No guava" is any of it. "No guava cake" is the cake by that name. */
const tasteOf = (thing: string) => (tokens(thing).some((word) => PAGE_KINDS.has(kindOf(word) ?? "")) && wholeNames.has(solidName(thing)) ? undefined : FLAVORS.find(({ said }) => said === bareThing(thing)));
/**
 * What a "no" takes off a page, and none of it is drawn. Something else they ask for by its own name stays: "no rye, pumpernickel".
 * When the menu prints what they don't want in that one, it goes too, and a line says why: "cocoa pebbles, no chocolate".
 */
function turnedOff(page: Page, out: string[], keep: string): { gone: Set<Item>; why: string[] } {
  const wanted = askedFor(page, keep);
  const gone = new Set<Item>();
  const why: [Item, string][] = [];
  for (const thing of out) {
    const itself = calledOn(page).get(solidName(thing)) ?? calledOn(page).get(solidName(bareThing(thing)));
    for (const item of refusedBy(page, thing)) {
      if (wanted.has(item) && !itself?.includes(item)) {
        const own = fold(item.name).split(" ").map(singular);
        const inName = bareThing(thing).split(" ").every((word) => own.includes(word));
        const option = bareThing(thing).split(" ").every((word) => tokens(item.options ?? "").map(singular).includes(word)) && !tokens(thing).some((word) => PAGE_KINDS.has(kindOf(word) ?? ""));
        if (itself && (inName || !option)) continue;
        why.push([item, reason(item, thing, inName)]);
      }
      gone.add(item);
    }
  }
  // The plain dinner rolls are still there when the whole wheat ones go.
  const still = new Set([...wanted].filter((item) => !gone.has(item)).map(({ name }) => name));
  return { gone, why: unique(why.filter(([{ name }]) => !still.has(name)).map(([, line]) => line)) };
}
/** They asked for it by name, and the no is about a word in that name. */
function hasToo({ name }: Item, thing: string): string {
  const word = tidy(thing.replace(/^(?:(?:all|any|the)\s+)+|\s+(?:donuts?|ones?)$/gi, "")).toLowerCase();
  const isOne = fold(name).split(" ").map(singular).join(" ").endsWith(tokens(word).map(singular).join(" "));
  const many = /s$/.test(name);
  const it = many ? "them" : "it";
  return `${name} ${isOne ? (many ? "are" : "is") : many ? "have" : "has"} ${word} too, so we left ${it} out. Ask if you still want ${it}.`;
}
/** Why something they asked for isn't listed. */
function reason(item: Item, thing: string, inName: boolean): string {
  const name = wordsOnly(thing) || thing;
  if (inName) return hasToo(item, thing);
  if (/\bplain\b/i.test(item.options ?? "")) return plainLine(item);
  const maybe = mayHold(item, thing);
  if (maybe) return maybe;
  const food = holds(item, thing);
  return food && !fold(item.name).includes(fold(food[0]!)) ? `The menu lists ${food[0]} in ${item.name}. Ask the bakery.` : `Ask the bakery about ${name.replace(/^(?:on|in|with|of)\s+/i, "")} in the ${item.name}.`;
}
/** A line that names something they turned down. */
const mentions = (line: string, out: string[]) => out.some((thing) => {
  const words = wordsOnly(thing);
  return words.length > 2 && (` ${tokens(line).map(singular).join(" ")} `.includes(` ${words} `) || !!sameFood(thing)?.test(line));
});

/** Allergies, diets, things to leave out, and what's in something. */
function diet(page: Page, typed: string, rest: string): Pick<Found, "heading" | "rows" | "count"> | null {
  const printedNames = pages[page].items.map(({ full }) => full);
  const ask = (text: string) => dietRequest(text.replace(/\b(?:without(?: the)?|minus|no)\s+ganache\b|\bganache[\s-]free\b/gi, " "), { names: printedNames, isFood: (word) => LEFT_OUT.has(word) });
  const asked = ask(typed);
  const fixed = { heading: CANT_TELL, rows: [], count: 0 };
  // The bread page says this about all of its bread.
  if (page === "breads" && /\bpreserv/i.test(typed) && (!asked || asked.foods.every((food) => food === "preservative" || food === "added"))) {
    return { ...fixed, heading: "Crown Bakery says its bread has no added preservatives." };
  }
  if (asked?.kind === "suitable" && page === "breads") {
    const rest = typed.replace(/\b(?:v[ae]g[ae]ns?|plant[\s-]?based)(?:[\s-]*(?:friendly|ok|safe))?\b/gi, " ");
    if (rest !== typed && !ask(rest) && !DIET_WORDS.test(rest)) {
      const words = meant(rest).filter((word) => word !== "friendly");
      const named = words.length === 0 ? pages.breads.items : match("breads", words, rest);
      const marked = (Array.isArray(named) ? named : named.close ? [] : named.rows).filter(({ vegan }) => vegan);
      if (marked.length > 0) return { heading: "Marked vegan-friendly on the menu", rows: marked, count: marked.length };
    }
  }
  if (asked && asked.kind !== "contents") return fixed;
  if (DIET_WORDS.test(typed)) return fixed;
  // Fillings and frostings have their own printed lists: "what cakes have guava filling".
  const dressed = /(\p{L}+)\s+(?:fillings?|frostings?|icing)\b/iu.exec(typed)?.[1];
  if (page === "cakes" && dressed && `${FILLINGS} ${FROSTINGS}`.toLowerCase().includes(singular(dressed))) return null;
  // An almond cake isn't on the menu, so asking for one is a search like any other.
  const printed = [...typed.matchAll(new RegExp(NUTS, "gi"))].every(([nut]) => /^nuts?$/i.test(nut) || pages[page].items.some((item) => new RegExp(stem(nut), "i").test(`${item.full} ${item.about}`)));
  if (!asked && NUTS.test(typed) && !printed) return null;
  const only = meant(typed).every((word) => /^nuts?$/.test(word) || kindOf(word));
  const nuts = NUTS.test(typed) && (only || (!namedIn(page, typed).some(({ name }) => NUTS.test(name)) && !every(page, meant(typed), nameText).length));
  const foods = foodsAsked(page, rest, asked?.foods ?? []) ?? (nuts ? [...typed.matchAll(new RegExp(NUTS, "gi"))].map(([nut]) => nut) : null);
  if (!asked && !nuts && !(foods && ASKS_WHICH.test(rest)) && !ASKS_WHATS_IN.test(typed) && !ALONE.test(typed.replace(/[?.!]+$/, ""))) return null;
  // "Made with butter" asks about butter, not the butter cookies. "Does the pistachio cake have real pistachios" asks about that cake.
  const isBasic = new RegExp(`^(?:${BASICS})$`, "i");
  const thisOne = /^(?:do|does|is|are)\s+(?:the|your)\b/i.test(typed);
  const inQuestion = (word: string) => !!foods?.some((food) => tokens(food).map(singular).includes(singular(word)));
  const about = namedIn(page, typed).filter(({ name }) => (thisOne && tokens(name).every((word) => !kindOf(word) || new RegExp(`\\b${kindOf(word)}`, "i").test(typed))) || (!NUTS.test(name) && !ASKS_WHICH.test(rest) && !tokens(name).every((word) => kindOf(word) || isBasic.test(word) || inQuestion(word))));
  if (!foods || (thisOne && about.length === 0)) return { ...fixed, rows: about };
  const said = [...new Set(foods.map((food) => (/^nuts?$/i.test(food) ? "nuts" : food.toLowerCase())))].join(" or ");
  if (about.length > 0) {
    const has = about.every((item) => foods.every((food) => names(item, food)));
    return has ? { heading: `The menu lists ${said} in this one. Ask the bakery about anything else.`, rows: about, count: about.length } : { ...fixed, rows: about };
  }
  // Every item of the kind they named that says so. The others are never cleared.
  const kinds = unique(tokens(rest).map(kindOf)).filter((kind) => kind !== undefined && pageOfKind(kind) === page && !foods.some((food) => tokens(food).some((word) => kindOf(word) === kind)));
  const ofTheirs = (item: Item) => kinds.length === 0 || kinds.some((kind) => new RegExp(`\\b${kind}\\b`).test(item.tags));
  const rows = pages[page].items.filter((item) => ofTheirs(item) && foods.some((food) => names(item, food)));
  return rows.length > 0 ? { heading: `The menu lists ${said} in ${rows.length === 1 ? "this one" : "these"}. Ask the bakery about the others.`, rows, count: rows.length } : fixed;
}

/** What a policy question on the cakes page is about: a cake, or one of the things beside them. */
export const isCake = (item: Item) => !!item.about || !!item.custom || (/cakes$/i.test(item.name) && !/^cupcakes$|cupcakes$/i.test(item.name));

/** "What time does pan de sal come out", "when do donuts sell out". No menu says, and the shop's hours aren't the answer. */
const BAKED_AT = /\b(?:what time|when)\b[^,;.?!]*\b(?:(?:com(?:e|es|ing)|sell|sells|run|runs|sold|put|taken) out|out of the oven|restock\w*)\b|\bwhat time\b[^,;.?!]*\b(?:made|baked|bake|ready|done|fresh|gone|left)\b/i;
const OPEN_AT = /\b(?:hours|open|opens|opening|close|closed|closes|closing|what time|holidays?)\b(?!\s*face)/i;
const OUT = /\b(?:(?:com(?:e|es|ing)|sell|sells|run|runs|sold|put|taken) out|out of the oven|restock\w*|gone|done|usually|normally)\b|\b(?:what time|when)\b(?: (?:does|do|is|are|will|did))?/gi;
const PRICE = /\b(?:pric(?:es?|ing|ey)|costs?|how much(?! (?:notice|time|advance))|expensive|cheap\w*|rates?|quotes?|estimates?)\b|\$/i;
/** What the bakery publishes about the shop, one rule for each question. Null when its menus say nothing. */
const SERVICE: [RegExp, (page: Page, now: OrderClock, typed: string, rows: Item[], day?: number) => string, onlyNamed?: boolean][] = [
  [/\bdeliver\w*\b|\bship(?:ping|s|ped)?\b/i, (page) => (page === "cakes" ? "Cakes can be delivered for a fee based on distance, with advance notice." : `The cake menu offers delivery. The ${page === "breads" ? "bread" : "donut"} menu doesn’t mention it.`)],
  [/\brefund\w*\b|\bcancel\w*\b/i, () => NOT_GIVEN],
  [
    /\bdeposits?\b|\bdown ?payments?\b|\bpay(?:ment)?s?\b/i,
    // The 50% is a cake rule. For bread the menu asks for a deposit and gives no amount.
    (page, now, typed, rows) => {
      if (page === "cakes") return rows[0] && !isCake(rows[0]) ? NOT_GIVEN : "Cakes take a 50% deposit when you order, in the shop or online.";
      return page === "breads" && !noNotice(rows) && /deposit|down ?payment/i.test(typed) && !/\bhow much\b|\bamount\b|\bpercent\w*|%/i.test(typed) ? breadRule(now, typed, rows) : NOT_GIVEN;
    },
  ],
  [PRICE, () => NOT_GIVEN],
  [BAKED_AT, () => "The menu doesn’t give that time. Ask the bakery."],
  [OPEN_AT, (_, now, __, ___, day) => hoursRule(now, day), true],
  [/\bhow (?:far|long|early|soon|much notice|many days)\b(?!.*\b(?:last|keep|good|stay|big)\b)|\b(?:in |far )?advance\b|\blead ?times?\b|\bcut ?off\b|\bdeadline\b/i, (page, now, typed, rows) => (page === "breads" ? breadRule(now, typed, rows) : page === "cakes" ? cakeNotice(rows, typed) : NOT_GIVEN), true],
  [/\bhow long (?:does|do|will|can|is)\b.*\b(?:last|keep|good|stay)\b|\blasts? (?:longer|more|for|\d)|(?<!\b(?:our|my|the|a|your|for|grocery|convenience) )\b(?:stor(?:e|ing|age)|freez\w*|refrigerat\w*|shelf life|expir\w*)\b/i, (page) => (page === "breads" ? "Use the bread within 2 to 3 days. Keep it cool and dry, or refrigerate or freeze it to keep it longer." : NOT_GIVEN), true],
  [/\b(?:address|located|location|directions?|parking(?! lot)|where (?:is|are) (?:you|the (?:shop|store|bakery)))\b/i, () => "121 Route 10, at the Barrigada Tri-Intersection. Next to Shell/Foody’s, across from 76 Circle K.", true],
];
const HOURS = /\b(?:hours|open|opens|opening|close|closed|closes|closing)\b/i;
/** The rules that answer what they asked. */
const servicesFor = (typed: string) => SERVICE.filter(([words]) => words.test(typed) && !(words === OPEN_AT && BAKED_AT.test(typed) && !HOURS.test(typed)));
/** Breakfast and savory items, which have no published notice. */
const noNotice = (rows: Item[]) => rows.length > 0 && rows.every(({ lead }) => lead === null);
function breadRule(now: OrderClock, typed: string, rows: Item[]): string {
  if (isRegular("breads", typed)) return REGULAR;
  const savory = rows.filter(({ lead }) => lead === null);
  const ask = savory.length === 0 ? "" : `Ask the bakery how far ahead to order ${savory.length > 3 ? "these" : savory.map(({ name }) => name.toLowerCase()).join(" or ")}.`;
  if (noNotice(rows)) return ask;
  const { holiday } = rule({ item: { lead: "artisan" }, at: now });
  return [`Order bread by 2\u00a0pm, with a deposit, for the next day. The four artisan breads take two days.`, ask, holiday === null ? "" : holidayLine(holiday)].filter(Boolean).join(" ");
}
/** Some cakes have published days. For the rest, the answer is to ask. */
function cakeNotice(found: Item[], typed: string): string {
  const named = namedIn("cakes", typed).filter((item) => found.includes(item));
  const rows = named.length > 0 ? named : found;
  const more = "Custom designs, large cakes and photos need notice too.";
  if (rows.length === 0) return `Some cakes need 3 or 4 days, and the list says which. For any other flavor, ask about notice. ${more}`;
  if (!rows.some(isCake)) return `Ask the bakery how far ahead to order ${rows.length === 1 ? "this" : "these"}.`;
  const timed = rows.filter(({ notice }) => notice);
  if (timed.length === 0) return `Ask about notice for ${rows.length === 1 ? "this flavor" : "these flavors"}. ${more}`;
  const [only] = timed;
  const days = timed.length === 1 ? `${only!.name}: ${noticeText(only!)}.` : "Those that need 3 or 4 days say so.";
  return `${days}${timed.length < rows.length ? " Ask about notice for the others." : ""} ${more}`;
}
function hoursRule(now: OrderClock, day?: number): string {
  const next = nextShopDay(now);
  const near = day ?? next;
  if (holidayOn(near)) return `${holidayNote(near, now.today)}. The shop is open most holidays, so call first.`;
  return `${near === now.today || day === undefined ? `${doorsNote(now)}. ` : ""}The shop is open 6\u00a0am to 8\u00a0pm daily, including most holidays.`;
}

const TRADE = /\b(?:wholesale(?:rs?)?|restaurants?|bulk|hotels?|caf[eé]s?|cater(?:er|ers|ing)|kitchens?|resale|resell|(?:regular|standing|recurring) (?:orders?|supply)|supplier|school lunch(?:es)?|food trucks?)(?!\p{L})/iu;
const WORDS = "one two three four five six seven eight nine ten eleven twelve".split(" ");
const SIZES_PRINTED = "Cakes come in 9 in round, 8 × 12, 12 × 16 and 18 × 24 in.";
/** Asking to see what there is. */
const BROWSING = /\b(?:menu|catalog(?:ue)?|everything|anything|selection|list|options?|what (?:all |else )?(?:do|did|does|can|have|you|u|is there|kinds?|types?|flavou?rs?|sizes?)|whats? (?:there|available|good)|(?:all|which|your|any|the|what) (?:flavou?rs?|kinds?|types?)|show (?:me )?(?:all|what)|flavou?rs?|sizes?)\b/i;
/** 5 dozen breads, or 60 of them, is a regular order's size. */
export function isRegular(page: Page, given: string): boolean {
  const text = given.replace(/\b(?:\(?671\)?[\s.-]*)?\d{3}[\s.-]\d{4}\b/g, " ");
  if (TRADE.test(text)) return true;
  if (page !== "breads") return false;
  const dozens = /\b(\d+|[a-z]+)[\s-]*(?:dozens?|doz)\b/i.exec(text)?.[1]?.toLowerCase() ?? "";
  const loose = /(?<![\d/x×-])\b(\d{2,4})\b(?!\s*(?:in\b|inch|"|x|×|people|guests|\/|dozen|doz))/i.exec(text)?.[1] ?? "";
  return (Number(dozens) || WORDS.indexOf(dozens) + 1) >= 5 || Number(loose) >= 60 || /\bhundreds?\b/i.test(text);
}

/** Words that need nothing done about them. Every other word has to be on a row, or the list only comes closest. */
const FILLER = new Set(
  ("biba buenas dias si yu yuos yu'os os ma'ase maase ma ase a an the some any i we you do does did have got sell send sending carry make making bake baking is are there please pls plz thanks thank hello hi hey hafa adai want need like would id im looking order buy get " +
    "of for on by at to in with and or can could may will pick up what which kind kinds available stock left still now today me my us our your just bag bags bg pack packs pk pkg pcs piece pieces dozen dozens doz box boxes loaf loaves one two three four five six seven eight nine ten twelve half inch inches").split(" "),
);
/** Whether a word they typed, or a second amount, isn't covered by the rows. */
function leftOver(rest: string, rows: Item[]): boolean {
  const amounts = rest.replace(/\d(?=")/g, "").match(/\d+/g) ?? [];
  if (/[$@%]|\d\s*\/\s*\d|\d\s*-\s*\d/.test(rest)) return true;
  const said = rows.map(allText);
  const extra = tokens(rest).filter((word) => !/^\d+$/.test(word) && !FILLER.has(word) && !kindOf(word) && !(rows.includes(custom) && isTheme(word)) && !said.some((text) => tokens(text).some((there) => stem(there) === stem(word)) || (!GLUE.has(word) && fair([word], text))));
  return extra.length > 0 || amounts.filter((n) => !said.some((text) => wholeNumbers([n], text))).length > 1;
}
const items = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;

/** Tastes that name something on the menu, and every printed word that means one is in it. Nothing here is a common allergy. */
const FLAVORS: { said: string; printed: RegExp }[] = [
  { said: "ube", printed: /\bube\b/i },
  { said: "chocolate", printed: CHOCOLATE },
  { said: "raisin", printed: /raisin/i },
  { said: "velvet", printed: /velvet/i },
  { said: "jelly", printed: /jelly|jam/i },
  { said: "maple", printed: /maple/i },
  { said: "carrot", printed: /carrot/i },
  { said: "cinnamon", printed: CINNAMON },
  { said: "whole wheat", printed: /whole wheat|grain/i },
  ...["guava", "mango", "lemon", "apple", "banana"].map((said) => ({ said, printed: OR_FRUIT(said) })),
  { said: "pumpkin", printed: OR_FRUIT("pumpkin") },
  { said: "cherry", printed: OR_FRUIT("cherr") },
  { said: "strawberry", printed: OR_FRUIT("strawberr|mixed berry") },
  { said: "blueberry", printed: OR_FRUIT("blueberr|mixed berry") },
  { said: "raspberry", printed: OR_FRUIT("raspberr|mixed berry") },
  { said: "cranberry", printed: OR_FRUIT("cranberr|mixed berry") },
];
const ASK_FLAVORS = "Ask which flavors these come in.";
/** "Cupcakes, Jelly Rolls, Cake pops and 5 others". */
const flavorless = (all: Item[]) => {
  const names = all.map(({ name }) => name);
  return names.length > 4 ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} others` : names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!;
};
const WHIPPED = SAME_FOOD[0]!;

const vocabulary = new Set<string>();
/** The words of names and descriptions that say a food. */
const foodWords = new Set<string>();
/** The words of the names alone, five letters and up. */
const nameWords = new Set<string>();
const NOT_A_NAME = /^(?:photo|custom|party|fresh|plain|light|rich|sweet|top|topped|layer|two|three|available|covered|coated|soaked|filled|and|with)$/;
/** Whether a word is one of the menu's own. The kit forgives one slip by itself. */
function knows(word: string): boolean {
  learn();
  // "Hot dog" is a name. A dog isn't.
  if (/^dogs?$/.test(word)) return false;
  return NOISE.test(word) || vocabulary.has(word) || vocabulary.has(singular(word));
}
function learn() {
  if (vocabulary.size === 0) {
    const all = PAGES.flatMap((page) => pages[page].items.map((item) => `${item.full} ${item.about ?? ""} ${item.also} ${item.tags} ${item.group} ${nearWords(item)}`));
    for (const text of [...all, FILLINGS, FROSTINGS, ...KINDS.map(([, kind]) => kind)]) for (const one of tokens(text)) if (!NOT_OURS_ALONE.test(one)) vocabulary.add(one).add(singular(one));
    for (const page of PAGES) for (const item of pages[page].items) if (!item.custom) for (const one of tokens(`${item.full} ${item.also} ${item.about ?? ""}`)) if (one.length > 2 && !GLUE.has(one) && !NOT_A_NAME.test(one)) foodWords.add(singular(one));
    for (const page of PAGES) for (const item of pages[page].items) if (!item.custom) for (const one of tokens(`${item.full} ${item.also}`)) if (one.length >= 5 && !NOT_A_NAME.test(one)) nameWords.add(one).add(singular(one));
    for (const one of [...OCCASION, ...ASKED_WITH]) vocabulary.add(one);
    // "Hotdog", "pandesal" and "9grain" are names with the space left out.
    for (const page of PAGES) for (const { full } of pages[page].items) for (const run of runsOf(full).runs) vocabulary.add(run);
  }
}
/** One slip in a name, such as "hawpia", or two in a long one, such as "pumpernikle". It's never one of the words that turn a sentence. */
function meansOurs(word: string): boolean {
  learn();
  if (word.length >= 5 && !NOT_A_SLIP.has(word) && !/^(?:repeal|later|donts|trades?)$/.test(word) && !TURNS.some((turn) => slips(word, turn) <= 1) && [...nameWords].some((ours) => ours[0] === word[0] && slips(word, ours) === 1)) return true;
  if (word.length < 7 || NOT_A_SLIP.has(word) || TURNS.some((turn) => slips(word, turn) <= 2)) return false;
  return [...foodWords].some((ours) => ours.length >= 8 && ours[0] === word[0] && slips(singular(word), singular(ours)) <= 2);
}


/**
 * "Our dog ate the last one lol, need 2 more rye": the words we don't know are in a sentence of their own, and the one that names
 * an item is a plain order. Beside the item they'd still count, and so would "it" or a word or two on their own, which could be about it.
 */
function besideThePoint(text: string, strange: (part: string) => boolean): boolean {
  const matched = (part: string) => tokens(part).some((word) => kindOf(word) || foodWords.has(singular(word)) || meansOurs(word));
  const said = text.split(/[,;.!?\n]+|\b(?:so|because|since)\b/i).map(tidy).filter(Boolean);
  const odd = said.filter(strange);
  const apart = (part: string) => tokens(part).length > 2 && !matched(part) && !/\b(?:it|its|that|them|those|these|this|they|one|ones|either|both|same)\b/i.test(part) && !tokens(part).some((word) => TURNS.some((turn) => slips(word, turn) <= 2));
  return odd.length > 0 && odd.every(apart) && said.some((part) => !odd.includes(part) && ASKS_FOR.test(part) && matched(part));
}

/** Whether a part of a sentence names an item, or a food the menu names in one: "nuts" lists six. */
const namesOurs = (now: OrderClock) => (part: string) => PAGES.some((page) => one(page, part, now).rows.length > 0 || !!diet(page, part, part)?.rows.length);
/** The words in it nobody uses only to search or order. */
function strangeIn(text: string, parts: string[], now: OrderClock): string[] {
  const ours = new Set((text.toLowerCase().match(/[a-z]+/g) ?? []).filter(meansOurs));
  // A food they don't make, such as macaroons, is named as missing. It's no reason to hold the rest.
  return unsureWords(text, (word) => knows(word) || ours.has(word) || OTHER_FOODS.has(singular(word)), parts, namesOurs(now));
}
/** A sign, another alphabet, or a word that may be the whole "no" by itself, however it's spelled. */
const mayRefuse = (typed: string, text: string) => (ALWAYS_STRANGE.exec(text) ?? NOT_READ.exec(typed) ?? ABOUT_STOCK.exec(typed))?.[0] ?? tokens(text).find((word) => word.length >= 4 && !knows(word) && MISSPELLED.some((turn) => word !== turn && slips(word, turn) === 1));

let lastDoubt: { typed: string; at: number; words: string[] } | null = null;
/** The words in a sentence that aren't plain searching or ordering, so we may have read it wrong. They're the same on every page. */
export const doubtful = (query: string, now: OrderClock): string[] => orElse(() => doubts(query, now), () => []);
function doubts(query: string, now: OrderClock): string[] {
  const typed = tidy(joined(query));
  const at = now.today * 1440 + now.minutes;
  if (lastDoubt?.typed !== typed || lastDoubt.at !== at) {
    const { out, keep } = ruledOut(typed, now);
    // What's been read already goes: the refusal, "no writing" and "hold two for me". So does the "but" that led into it.
    // Who it's for has been counted: "12 kids and 10 grownups".
    const text = tidy((out.length > 0 ? keep.replace(/^(?:but|and|or)\b|\b(?:but|and|or)(?:\s+(?:please|pls))?$|\binstead\b(?! of\b)|\b(?:i|we) meant\b/gi, " ") : typed).replace(HARMLESS, " ").replace(PLAINLY, " ").replace(WITH_ME, " ").replace(SOME_MORE, " ").replace(PEOPLE, " ").replace(UNCOUNTED, " "));
    const named = !NOT_READ.test(typed) && PRINTED.some((name) => fold(name) === fold(typed));
    const always = mayRefuse(typed, text);
    const words = named ? [] : unique([...(always ? [always] : []), ...strangeIn(text, cutOrder(text), now)]);
    lastDoubt = { typed, at, words: words.length > 0 && !always && besideThePoint(text, (part) => strangeIn(part, [part], now).length > 0) ? [] : words };
  }
  return lastDoubt.words;
}

/**
 * What "Show what we matched" lists: the parts of their sentence that read plainly by themselves, without anything another part
 * names. Null when that leaves nothing, and then there's no button.
 */
export const matchedIn = (page: Page, query: string, now: OrderClock): Found | null => {
  const found = orElse(() => matchedBy(page, query, now), () => null);
  const rows = found && lastCheck(found, query);
  return rows && rows.rows.length > 0 ? trimmed(rows, query, now) : null;
};
/** "Don't swap rye in for the 9-grain" may mean either one. */
const NO_SWAP = /\b(?:don['’]?t|do not|never|no)\s+(?:swap|sub|substitute|switch|replace|trade)\b/i;
function matchedBy(page: Page, query: string, now: OrderClock): Found | null {
  const typed = tidy(joined(query));
  if (mayRefuse(typed, typed) || NO_SWAP.test(query)) return null;
  const matched = namesOurs(now);
  const parts = cutOrder(typed);
  const ours = new Set((typed.toLowerCase().match(/[a-z]+/g) ?? []).filter(meansOurs));
  // The kit's reading lets a part through with a word we don't know in it ("ease up on the rye"), so each has to read plainly alone too.
  const clear = partsToShow(parts, matched, (word) => knows(word) || ours.has(word)).filter((part) => [part, part.replace(HARMLESS, " ").replace(PLAINLY, " ")].every((said) => strangeIn(said, [said], now).length === 0));
  const rest = parts.filter((part) => !clear.includes(part));
  // "I doubt it" and "actually make that milk" are about the part before them.
  if (clear.length === 0 || rest.some((part) => /\b(?:it|its|that|thats|them|they|those|these|this|one|ones|same|either|both|all)\b/i.test(part)) || /\ball good\b/i.test(typed)) return null;
  const doubted = rest.flatMap((part) => tokens(part).filter((word) => foodWords.has(singular(word)) || meansOurs(word)));
  const { out, keep } = ruledOut(typed, now);
  const hidden = new Set([...doubted.flatMap((word) => hiddenBy(page, word)), ...turnedOff(page, out, keep).gone]);
  const found = search(page, clear.join(", "), now, hidden);
  const rows = found.rows.filter((item) => !hidden.has(item));
  return rows.length > 0 ? { ...found, rows, heading: CLOSEST, count: 0, notes: found.notes.filter((line) => !mentions(line, [...out, ...doubted])) } : null;
}

const NOTHING: Found = { rows: [], heading: NO_MATCH, count: 0, close: false, dates: [], notes: [], sizes: [], regular: false, only: false, missing: [] };

/** What a search on this page shows. It names what's on the menu and repeats the bakery's own rules. It never writes an answer. */
export const find = (page: Page, query: string, now: OrderClock): Found => whole(query, now, (typed) => trimmed(withReasons(page, typed, now, lastCheck(unchecked(page, typed, now), typed)), typed, now));
/** Until they've said which way they mean a list, nothing in it is on a row. And no heading ever stands over an empty list. */
function whole(query: string, now: OrderClock, search: (typed: string) => Found): Found {
  const either = eitherWay(query, now);
  const found = search(either ? either.without : query);
  // A row that comes other ways too stays, without the choice we're asking about: "maple, no bacon, coconut".
  const rows = either
    ? found.rows.flatMap((item) => {
        const left = narrowed(item, either.leave, now);
        return left.full !== item.full || left.about !== item.about ? [left] : turnsDown(either.leave.slice(either.without.length + 2), item, now) ? [] : [item];
      })
    : found.rows;
  const heading = rows.length > 0 || found.sizes.length > 0 || found.heading !== CLOSEST ? (found.heading === items(found.rows.length) ? items(rows.length) : found.heading) : found.only || found.held ? CANT_TELL : NO_MATCH;
  const bag = "The menu doesn’t say how many come in a bag. Ask the bakery.";
  if (rows.length > 0 && !found.held && query.search(PER_BAG) >= 0) return { ...found, rows, heading: bag, count: 0, notes: [...(/^\d+ items?$/.test(heading) || heading === CLOSEST ? [] : [heading]), ...found.notes], ...(either && { ask: either.list }) };
  return { ...found, rows, heading, count: found.count > 0 ? rows.length : 0, ...(either && !found.held && { ask: either.list }) };
}
/** Whether their words turn down this item, by its name or by a food it's made with. */
function turnsDown(typed: string, item: Item, now: OrderClock): boolean {
  const { out, keep } = ruledOut(tidy(joined(typed)), now);
  return saidNoTo(typed, item) || turnedOff(item.page, out, keep).gone.has(asPrinted(item));
}
const unchecked = (page: Page, query: string, now: OrderClock): Found => orElse(() => findAll(page, query, now), () => ({ ...NOTHING, heading: CANT_TELL, only: true }));

/** The kind a row is, in the word people use for it. */
const KIND_PRINTED = /^(?:bread|loaf|roll|bun|donut|cake|pie|cookie|pastry|scone|turnover)$/;
const EITHER = /,\s*(?:or\s+)?|\s+or\s+/;
/** The menu's "or" choices, one by one. */
function choices({ id, name, options = "", about = "" }: Item): { flavors: string[]; made: string[] } {
  const always = options.replace(/,? ?\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b(?: and \w+day)?/gi, "");
  // "Half glazed, half chocolate" is all in the one item.
  if (name === "Siopao" && /mild and spicy/.test(options)) return { flavors: ["Chicken mild", "Chicken spicy"], made: [about] };
  const flavors = /\bor\b/.test(always) || /^(?:cheese-pies|crinkles)$/.test(id) || /^(?:Cheese Pies|Crinkles)$/.test(name) ? always.split(EITHER) : [always];
  const topped = /^Plain, or topped with (.+)$/.exec(about)?.[1];
  const either = / with (chocolate mousse), or (cream cheese with whip)/.exec(about);
  if (either) return { flavors, made: [either[1]!, either[2]!] };
  return { flavors, made: topped ? ["Plain", ...topped.split(EITHER)] : [about] };
}
const orList = (all: string[]) => (all.length > 1 ? `${all.slice(0, -1).join(", ")} or ${all.at(-1)}` : (all[0] ?? ""));
/** "The menu has a plain maple donut." */
function plainLine({ name, page }: Item): string {
  const said = name.toLowerCase();
  const one = page === "donuts" && !/donuts?$/.test(said) ? `a plain ${said} donut` : /s$/.test(said) ? `plain ${said}` : `a plain ${said}`;
  return `The menu has ${one}. Ask the bakery to confirm.`;
}
const NUT = /^(?:tree )?(?:nut|walnut|pecan|pistachio|almond|cashew|hazelnut|macadamia|peanut)$/;
/** Whether a food they turn down is in one of the menu's words for it. "Nuts" may be the walnuts. */
const inWords = (thing: string, text: string) => !!(tasteOf(thing)?.printed ?? sameFood(thing))?.test(text) || (NUT.test(wordsOnly(thing)) && /\bnuts?\b/i.test(text));
/** The printed item, whatever has been taken off its row. */
const asPrinted = (item: Item) => pages[item.page].items.find(({ id }) => id === item.id) ?? item;
/** The menu's choices without the ones they turned down, in the menu's own order: "Plain or with sprinkles or coconut". All of them when none would be left. */
function without(text: string, refused: (choice: string) => boolean): string {
  const [, main = text, days = ""] = /^(.*?)(, \w+day(?: and \w+day)?)?$/.exec(text) ?? [];
  const tail = /^On .* Glazed$/.test(main) ? " Glazed" : "";
  let under = "";
  const all = main.slice(0, main.length - tail.length).split(EITHER).map((piece) => {
    const [lead, rest = piece] = /^(?:with|on) (.+)$/i.exec(piece) ?? [];
    if (lead) under = lead.split(" ")[0]!.toLowerCase();
    return { under, said: rest };
  });
  const left = all.filter(({ said }) => !refused(`${said}${tail}`));
  if (left.length === 0 || left.length === all.length) return text;
  const join = (list: string[]) => (/\bor\b/.test(main) ? orList(list) : list.join(", "));
  const said = unique(left.map((one) => one.under)).map((lead) => `${lead ? `${lead} ` : ""}${join(left.filter((one) => one.under === lead).map((one) => one.said))}`).join(" or ");
  return `${said[0]!.toUpperCase()}${said.slice(1)}${tail}${days}`;
}
/** The row, the question and the message print an item without the choices they turned down. It keeps its id, and nothing else about it changes. */
export function narrowed(given: Item, typed: string, now: OrderClock): Item {
  const item = asPrinted(given);
  return orElse(() => {
    const said = asSaid(typed);
    const { out } = ruledOut(tidy(joined(typed)), now);
    const heat = item.name === "Siopao" ? turnedHeat(tidy(joined(typed))) : [];
    if (item.custom || (heat.length === 0 && out.length === 0 && refusals(said).refused.length === 0)) return item;
    const refused = (choice: string) => heat.some((one) => choice.includes(one)) || out.some((thing) => inWords(thing, choice)) || printsWhatTheyRefused(said, `${item.name} ${choice}`);
    const { flavors, made } = choices(item);
    if ([...flavors, ...made].every(refused)) return item;
    const options = item.options && (item.name === "Siopao" ? heatLeft(item.options, refused) : flavors.length > 1 ? without(item.options, refused) : item.options);
    const about = item.about && aboutLeft(item.about, refused);
    return options === item.options && about === item.about ? item : { ...item, options, about, full: options === item.options ? item.full : `${item.name} (${options})` };
  }, () => item);
}
const heatLeft = (options: string, refused: (choice: string) => boolean) => {
  const left = ["mild", "spicy"].filter((heat) => !refused(heat));
  return left.length === 1 ? options.replace("mild and spicy", left[0]!) : options;
};
function aboutLeft(about: string, refused: (choice: string) => boolean): string {
  const topped = /^Plain, or topped with (.+)$/.exec(about)?.[1];
  if (topped) {
    const left = topped.split(EITHER).filter((one) => !refused(one));
    return left.length > 0 ? `Plain, or topped with ${orList(left)}` : "Plain";
  }
  const [either, one = "", other = ""] = / with (chocolate mousse), or (cream cheese) with whip/.exec(about) ?? [];
  if (either && refused(one) !== refused(other)) return about.replace(either, refused(one) ? ` with ${other} and whip` : ` with ${one}`);
  return refused("rum") ? about.replace(", rum optional", "") : about;
}
/** Every list drawn for their words goes through here. */
const trimmed = (found: Found, query: string, now: OrderClock): Found => (found.rows.length === 0 ? found : { ...found, rows: found.rows.map((item) => narrowed(item, query, now)) });
/** What an item prints, once for each flavor it comes in: "Cheese Pies Mango", "Cheese Pies Pumpkin". */
function printedBy(item: Item, named: boolean): string[] {
  const { name, tags } = item;
  // "Custard pie (not cupcake cakes) and cupcakes": the cupcakes are asked for by name, so "cakes" alone doesn't take them.
  const kind = named ? "" : tokens(tags).filter((word) => KIND_PRINTED.test(word)).join(" ");
  const said = [name, kind, item.vegan ? "vegan friendly" : "", item.custom ? "custom photo" : ""].join(" ");
  const { flavors, made } = choices(item);
  return flavors.flatMap((flavor) => made.map((one) => `${said} ${flavor} ${one}`));
}
/** "Why is there no 9-grain" asks for it, "no donuts, just glazed" is for the glazed, and "hold it for me" keeps one aside. The last check reads them the other way round. */
const asSaid = (typed: string) =>
  typed
    .replace(AS_LONG_AS, " but not ")
    .replace(NEVER_HAVE, "do you have ")
    .replace(ASKED_WHY, "do you have ")
    .replace(/^\s*no more\s+([^,.;!?]+?)\s*\?+\s*$/iu, (all: string, name: string) => (isName(name) ? `do you have ${name}?` : all))
    .replace(JUST_ONE, (all: string, kind: string) => (tokens(kind).every(kindOf) ? "just " : all))
    .replace(/\bhold (?=(?:[^,.;!?]+?)\s+for (?:me|us)\b)/gi, "save ")
    // "Rye? No. Sourdough" is a no to the rye.
    .replace(/([^,.;!?]+)\?\s*no(?:pe)?\s*[.!]\s*/gi, "no $1. ");
/** Whether they said no to this item, in every flavor it comes in. Asked last, whatever the search made of the sentence. */
export function saidNoTo(typed: string, item: Item, typing = false): boolean {
  const said = asSaid(typed);
  const { wanted } = refusals(said);
  const named = [...refusals(item.name).wanted].every((word) => wanted.has(word));
  return printedBy(item, named).every((printed) => printsWhatTheyRefused(said, printed, typing));
}
export const saidNoToSize = (typed: string, size: string, typing = false): boolean => printsWhatTheyRefused(asSaid(typed), size, typing);
/** Something else on top of the item, or only compared with it. */
const ONE_MORE = /\b(?:also|add(?:ing)?|another|plus|too|as well|along with|together with|on top of|same as|like the|similar to|compared? to|than)\b|(?:^|[,.;!?]\s*)and\b|\band (?:an?|\d+|some|one|two|three|half|maybe)\b|[&+]/i;
/** "Saturday instead" changes the day. */
const DAY_INSTEAD = /\b(?:\w+day|to(?:day|night|morrow)|morning|afternoon|evening|\d+(?::\d\d)?\s*(?:am|pm))\s+instead\b/gi;
/**
 * Whether their words turn down the item they tapped, or name only another one: "actually, can I get a guava cake instead?" Then the
 * sheet asks, and they choose. A food in it that they don't want is another thing, and only gets a line.
 */
export function movedOn(typed: string, given: Item, now: OrderClock, first = ""): boolean {
  if (given.custom || !typed.trim()) return false;
  return orElse(() => {
    const said = asSaid(typed).replace(DAY_INSTEAD, " ");
    const own = tokens(given.name).filter((word) => !PAGE_KINDS.has(kindOf(word) ?? "")).map(singular);
    const kind = tokens(given.tags).filter((word) => KIND_PRINTED.test(word)).join(" ");
    if (turnsAway(said, own.join(" ") || given.name, `${given.name} ${kind}`)) return true;
    const { out, keep } = ruledOut(tidy(joined(typed)), now);
    const isIt = (thing: string) => (calledOn(given.page).get(solidName(thing)) ?? calledOn(given.page).get(solidName(bareThing(thing))) ?? []).some(({ name }) => name === given.name);
    const wanted = tokens(keep).map(singular);
    const named = own.length > 0 && own.every((word) => wanted.includes(word));
    if (out.some(isIt) && !named) return true;
    if (named || typed.trim() === first.trim() || ONE_MORE.test(typed)) return false;
    // The Half-Half box is glazed and chocolate already, so "all glazed" is still about the box.
    const ours = tokens(`${given.name} ${given.options ?? ""} ${given.about ?? ""}`).map(singular);
    // On another page a single word may only be a flavor: "with chocolate frosting".
    return PAGES.some((page) => [...askedFor(page, keep)].some((item) => (page === given.page || tokens(item.name).length > 1) && tokens(item.name).map(singular).some((word) => !ours.includes(word) && !kindOf(word))));
  }, () => false);
}
/** The same for a size: "actually 8 x 12". */
export function movedSize(typed: string, size: string, now: OrderClock, first = ""): boolean {
  return orElse(() => {
    if (saidNoToSize(typed, size)) return true;
    const other = read("cakes", typed, now).size;
    return typed.trim() !== first.trim() && other !== undefined && other.name !== size && !ONE_MORE.test(typed);
  }, () => false);
}
/** What the menu says about a food they don't want in the item they tapped. It stands outside the message, and the item stays in it. */
export function leaveOut(given: Item, typed: string, now: OrderClock): string[] {
  const item = asPrinted(given);
  if (item.custom || !typed.trim()) return [];
  return orElse(() => {
    const { out } = ruledOut(tidy(joined(typed)), now);
    const things = out.length > 0 ? out : refusals(asSaid(typed)).refused.map((words) => words.join(" "));
    const left = narrowed(item, typed, now);
    const { flavors, made } = choices(item);
    const all = made.length > 1 ? made : flavors;
    const where = /dozen$/.test(item.name) ? `the ${item.name}` : item.name;
    const own = tokens(item.name).map(singular);
    const lines = things.flatMap((thing) => {
      // "No haupia" on the Haupia Cake is about the cake, and the sheet asks.
      if (tokens(bareThing(thing)).every((word) => own.includes(singular(word)))) return [];
      const dropped = all.length > 1 ? all.filter((one) => inWords(thing, one) || printsWhatTheyRefused(`no ${thing}`, one)) : [];
      if (dropped.length > 0 && dropped.length < all.length) return left === item ? [] : [choiceLine(item, ...choices(left)[made.length > 1 ? "made" : "flavors"])];
      if (/^(?:rum|alcohol|liquor)$/.test(wordsOnly(thing)) && /rum optional/.test(item.about ?? "")) return [`The menu says rum is optional in the ${item.name}. Ask the bakery to leave it out.`];
      const maybe = mayHold(item, thing);
      if (maybe) return [maybe];
      const food = holds(item, thing);
      if (!food) return [];
      return [`The menu lists ${unique(food).join(" and ")} in ${where}. Ask if they can leave ${food.length > 1 || /s$/.test(food[0]!) ? "them" : "it"} out.`];
    });
    return unique(lines);
  }, () => []);
}
/** Takes rows away and never adds one. With nothing left, their words go to the bakery. */
function lastCheck(found: Found, query: string, typing = false): Found {
  if ((found.rows.length === 0 && found.sizes.length === 0) || refusals(asSaid(query)).refused.length === 0) return found;
  const rows = found.rows.filter((item) => !saidNoTo(query, item, typing));
  const sizes = found.sizes.filter(({ name }) => !saidNoToSize(query, name, typing));
  if (rows.length === found.rows.length) return sizes.length === found.sizes.length ? found : { ...found, sizes };
  if (rows.length === 0) return { ...NOTHING, heading: CANT_TELL, only: true, left: found.left };
  return { ...found, rows, sizes, count: found.count > 0 ? rows.length : 0, heading: found.heading === items(found.rows.length) ? items(rows.length) : found.heading };
}
/** A "no" that may be about somebody's health gets no reason and no choice from us. */
const mayBeHealth = (page: Page, typed: string, out: string[]) => HARD.test(typed) || MAY_HARM.test(typed) || DIET_WORDS.test(typed) || out.some((thing) => readPick(page, thing, typed) === "health");
/** "Maple bacon and glazed, no maple": the maple bacon is gone, and a line says why. */
function withReasons(page: Page, query: string, now: OrderClock, found: Found): Found {
  if (found.held || found.begun || refusals(asSaid(query)).refused.length === 0) return found;
  return orElse(() => {
    const typed = tidy(joined(query));
    const { out, keep, unsure } = ruledOut(typed, now);
    if (out.length === 0 || unsure || mayBeHealth(page, typed, out)) return found;
    const said = [found.heading, ...found.notes].join(" ");
    const lines = [...askedFor(page, keep)].flatMap((item) => {
      if (said.includes(item.name) || found.rows.some(({ name }) => name === item.name) || !saidNoTo(query, item)) return [];
      const own = tokens(item.name).map(singular);
      const thing = out.map((one) => one.replace(/^all\s+/i, "")).find((one) => solidName(one) !== solidName(item.name) && tokens(one).filter((word) => !/^(?:the|any|ones?|donuts?)$/.test(word)).every((word) => own.includes(singular(word))));
      return thing ? [hasToo(item, thing)] : [];
    });
    if (lines.length === 0) return found;
    const [first, ...others] = unique(lines);
    return found.rows.length === 0 && (found.heading === CANT_TELL || found.heading === NO_MATCH) ? { ...found, heading: first!, notes: [...others, ...found.notes], only: true } : { ...found, notes: unique([...lines, ...found.notes]) };
  }, () => found);
}
/** How a choice is said: "plain vanilla glazed", "ube cream for Ube". */
const choiceLine = (item: Item, ...choices: string[]) =>
  item.name === "Siopao" && choices.length === 1 ? COMES[/mild/.test(choices[0]!) ? "mild" : "spicy"] : choices.some((choice) => /^plain$/i.test(choice)) ? plainLine(item) : `The menu lists ${orList(choices.map((choice) => choice.replace(/^(?:with|on)\s+/i, "").toLowerCase()))} for ${item.name}. Ask the bakery to confirm.`;
/**
 * The menu's "or" choices are separate, so ruling one out keeps the others: "cheesecake with mango, no strawberry", "ube with cream,
 * not coconut". The item is listed, with the choice they named. Null when the no takes nothing off what they asked for.
 */
function byChoice(page: Page, query: string, typed: string, now: OrderClock, found: Found): Found | null {
  const { out, keep, unsure } = ruledOut(typed, now);
  if (out.length === 0 || unsure || found.held || HARD.test(typed) || MAY_HARM.test(typed) || DIET_WORDS.test(typed)) return null;
  const health = out.filter((thing) => readPick(page, thing, typed) === "health");
  const called = askedFor(page, keep);
  // "Strawberry, no sprinkles" on the donuts page is the Strawberry Glazed.
  const names = [...(called.size > 0 || page !== "donuts" ? called : askedFor(page, `${meant(keep).filter((word) => !kindOf(word)).join(" ")} glazed`))];
  // "Twist donuts cinnamon sugar" is one thing, though there's a Cinnamon Sugar too.
  const asked = orderParts(keep, now).length > 1 ? names : names.filter(({ name }) => !names.some((other) => other.name !== name && choices(other).flavors.length > 1 && choices(other).flavors.includes(name)));
  const said = asSaid(query);
  // Cocoa is chocolate, and a mixed berry has strawberries in it.
  const has = (text: string) => out.some((thing) => inWords(thing, text));
  // "Maple, no bacon": the menu has a Maple Bacon, so it's the other one they want.
  const isAnother = (item: Item, thing: string) => pages[page].items.some(({ name }) => solidName(name) === solidName(`${item.name} ${thing}`) || solidName(name) === solidName(`${thing} ${item.name}`));
  const each = asked.map((item) => {
    const { flavors, made } = choices(item);
    const all = made.length > 1 ? made : flavors.filter(Boolean);
    return { item, all, open: has(item.name.replace(/^Fruity /, "")) ? [] : all.filter((one) => !has(one) && !printsWhatTheyRefused(said, `${item.name} ${one}`)), other: out.some((thing) => isAnother(item, thing)) };
  }).filter(({ all }) => all.length > 0);
  if (each.every(({ all, open, other }) => open.length === all.length && !other) || doubtful(query, now).length > 0) return null;
  // A food that may be about somebody's health has an answer only when the menu prints the item both ways.
  if (!health.every((thing) => each.some(({ item, all }) => isAnother(item, thing) || all.some((one) => inWords(thing, one) || printsWhatTheyRefused(`no ${thing}`, one))))) return null;
  const own = new Set(asked.flatMap(({ name }) => tokens(name).map(singular)));
  const words = unique(tokens(read(page, keep, now).rest).map(singular)).filter((word) => !own.has(word) && !kindOf(word) && !/^(?:topping|filling|frosting|icing|glaze|dressing)$/.test(word) && (word === "plain" || foodWords.has(word) || LEFT_OUT.has(word) || OTHER_FOODS.has(word)));
  const score = (one: string) => tokens(one).map(singular).filter((word) => words.includes(word)).length;
  const picked = each.flatMap(({ item, open }) => {
    const best = Math.max(0, ...open.map(score));
    return best > 0 ? [{ item, ones: open.filter((one) => score(one) === best) }] : [];
  });
  const listed = found.only ? [] : found.rows;
  /** Anything else they asked for by name stays with it. */
  const list = (theirs: { item: Item; ones: string[] }[], lines = theirs.map(({ item, ones }) => choiceLine(item, ...ones))): Found => {
    const names = new Set(theirs.map(({ item }) => item.name));
    const others = asked.filter((item) => !names.has(item.name) && !saidNoTo(query, item));
    // "Maple, glazed, no nuts": the menu has a plain maple, and says nothing about nuts in the glazed. That one is for the bakery.
    const rows = unique([...theirs.map(({ item }) => item), ...(health.length > 0 ? [] : [...others, ...listed])]);
    const [heading, ...notes] = unique([...lines, ...(health.length > 0 && others.length > 0 ? [`Ask the bakery about ${orList(health)} in ${orList(unique(others.map(({ name }) => name)))}.`] : [])]);
    return { ...found, rows, heading: heading!, count: 0, close: false, only: false, notes: [...notes, ...(found.only ? [] : found.notes.filter((line) => !/doesn’t mention “plain”/.test(line) && ![...names].some((name) => line.toLowerCase().includes(name.toLowerCase()))))], left: found.left?.filter((name) => !rows.some((item) => item.name === name)) };
  };
  const isPlain = ({ ones }: { ones: string[] }) => ones.length === 0 || ones.some((one) => /^plain$/i.test(one));
  // "Maple with coconut, no nuts": only a plain one is far enough from the nuts for us to name it.
  if (picked.length > 0) return health.length > 0 && !picked.every(isPlain) ? null : list(picked);
  if (words.length > 0 && orderParts(keep, now).length < 2 && words.every((word) => !each.some(({ item, all }) => tokens(`${item.full} ${item.about ?? ""} ${all.join(" ")}`).map(singular).includes(word)))) {
    return { ...found, rows: [], heading: `The menu doesn’t list ${fold(keep).includes(words.join(" ")) ? words.join(" ") : words.join(" or ")} for ${each[0]!.item.name}. Ask the bakery.`, count: 0, only: true, notes: [] };
  }
  // The one printed plain comes first: "chocolate, no coconut" is the Chocolate before the one with nuts.
  const left = unique(each.filter(({ all, open, other }) => open.length > 0 && (open.length < all.length || other || each.some((one) => one.open.length === 0)))).map(({ item, open }) => ({ item, ones: open }));
  const alone = asked.filter((item) => !each.some((one) => one.item === item) && each.some((one) => one.item.name === item.name) && !has(item.name)).map((item) => ({ item, ones: [] as string[] }));
  const theirs = unique([...alone, ...left, ...each.filter(({ item, open }) => open.length > 0 && left.some((one) => one.item.name === item.name) && !left.some((one) => one.item === item)).map(({ item, open }) => ({ item, ones: open }))]).sort((a, b) => Number(isPlain(b)) - Number(isPlain(a)));
  if (theirs.length === 0 || (health.length > 0 && !theirs.some(isPlain))) return null;
  if (theirs.every(({ item }) => listed.includes(item)) && !theirs.some(isPlain)) return null;
  const plain = new Set(theirs.filter(isPlain).map(({ item }) => item.name));
  return list(theirs, theirs.filter((one) => isPlain(one) || !plain.has(one.item.name)).map((one) => (isPlain(one) ? plainLine(one.item) : choiceLine(one.item, ...one.ones))));
}
/** If a search ever fails, the page stays up and they can still ask. */
function orElse<T>(read: () => T, instead: () => T): T {
  try {
    return read();
  } catch {
    return instead();
  }
}
/** What a page has that begins the way they've typed so far: "pan de s", "2 dozen bagu". The names that start so come first. */
function begunIn(page: Page, said: string, names = false): Item[] {
  const typed = tokens(said);
  const last = typed.at(-1);
  if (last === undefined) return [];
  const start = typed.join(" ");
  const rank = (item: Item) => {
    if (tokens(item.full).join(" ").startsWith(start)) return 0;
    const fits = (text: string) => {
      const words = tokens(text);
      return words.some((word) => word.startsWith(last)) && typed.slice(0, -1).every((one) => words.some((word) => singular(word) === singular(one)));
    };
    return fits(item.name) ? 1 : fits(`${item.full} ${item.also} ${item.tags}`) ? 2 : 3;
  };
  return pages[page].items.map((item) => ({ item, at: rank(item) })).filter(({ at }) => at < (names ? 1 : 3)).sort((a, b) => a.at - b.at).map(({ item }) => item);
}
/**
 * The same search while the last word may be half typed. A beginning of a name counts as the name, so nothing on the way to
 * "pan de sal" says there's no such thing. Beside a no, the last word takes away everything it could begin.
 */
export const reading = (page: Page, query: string, now: OrderClock, typing: boolean): Found =>
  whole(query, now, (typed) => {
    const found = lastCheck(orElse(() => readSoFar(page, typed, now, typing), () => unchecked(page, typed, now)), typed, typing);
    return trimmed(typing ? found : withReasons(page, typed, now, found), typed, now);
  });
function readSoFar(page: Page, query: string, now: OrderClock, typing: boolean): Found {
  const found = unchecked(page, query, now);
  if (/[\s,.;!?)]$/.test(query)) return found;
  const started = tokens(query);
  const list = (rows: Item[]): Found => ({ ...NOTHING, rows, heading: items(rows.length), count: rows.length, dates: found.held ? [] : found.dates, begun: true });
  // All they've typed is the beginning of a name.
  const names = begunIn(page, query, true);
  const alone = started.length === 1 ? started[0]! : "";
  // Once they stop, one whole word is only itself: "ham" isn't the hamburger buns.
  if (names.length > 0 && !(found.only && (found.rows.length > 0 || !typing)) && (typing || !(alone.length > 2 && (FOODS.has(alone) || COLOR.test(alone) || (WHOLE_WORDS.has(alone) && alone !== "but"))))) {
    if (found.held || found.count === 0) return list(unique([...names, ...(typing || alone === "" ? begunIn(page, query) : [])]));
    const rows = unique([...found.rows, ...names]);
    return { ...found, rows, heading: rows.length === found.rows.length ? found.heading : items(rows.length), count: rows.length, missing: [] };
  }
  const typed = alone.length === 1 ? query : tidy(joined(query));
  const last = tokens(typed).at(-1);
  if (last === undefined) return found;
  const { out } = ruledOut(typed, now);
  if (out.length > 0 || saysNo(typed, PRINTED) || TURNED_DOWN.test(typed) || HARD.test(typed) || MAY_HARM.test(typed) || DIET_WORDS.test(typed)) {
    const theirs = typing && tokens(out.at(-1) ?? "").includes(last) ? new Set(begunIn(page, out.at(-1)!)) : NOBODY;
    const rows = found.rows.filter((item) => !theirs.has(item));
    return rows.length === found.rows.length ? found : { ...found, rows, count: 0, heading: rows.length > 0 ? CLOSEST : CANT_TELL };
  }
  const bare = (piece: string) => tidy(piece.replace(OPENER, "").replace(LEADING, "").replace(AMOUNTS, ""));
  const pieces = cutOrder(typed);
  const whole = begunIn(page, bare(typed));
  const begun = whole.length > 0 ? whole : pieces.length > 1 ? begunIn(page, bare(pieces.at(-1)!)) : [];
  const finished = knows(last) || GLUE.has(last) || FOODS.has(last) || WHOLE_WORDS.has(last);
  const near = found.heading === CLOSEST && !finished;
  if (begun.length === 0 || (!found.held && !near && begun.every((item) => found.rows.includes(item)))) return typing && found.missing.length > 0 ? { ...found, missing: [] } : found;
  if (!typing && finished) return found;
  const before = whole.length > 0 ? null : unchecked(page, pieces.slice(0, -1).join(", "), now);
  return list(unique([...(before && !before.held ? before.rows : []), ...begun, ...(found.count > 0 ? found.rows : [])]));
}

function findAll(page: Page, query: string, now: OrderClock): Found {
  const found = findPlain(page, query, now);
  const answer = byChoice(page, query, tidy(joined(query)), now, found) ?? found;
  if (!answer.held && (answer.rows.length > 0 || answer.heading !== NO_MATCH)) return answer;
  // "Pan de sel", "texas tost": one letter off a printed name is shown as the closest.
  const fixed = oneOff(query);
  if (fixed === null) return answer;
  const near = findPlain(page, fixed, now);
  return near.rows.length > 0 && !near.held ? { ...near, heading: CLOSEST, count: 0 } : answer.held && !near.held ? near : answer;
}
/** Their words with each name that's one letter off spelled as the menu prints it. Null when nothing is, or when there's a no in them. */
function oneOff(query: string): string | null {
  if (saysNo(query, PRINTED) || refusals(asSaid(query)).refused.length > 0 || TURNED_DOWN.test(query) || HARD.test(query) || MAY_HARM.test(query)) return null;
  const said = tokens(query.replace(/\b(?:na\s+)?(?:mainit|init)\b/gi, " "));
  if (said.length > 40) return null;
  const names = unique(PAGES.flatMap((page) => pages[page].items.filter((item) => !item.custom).map(({ name }) => tokens(name).join(" "))));
  const out: string[] = [];
  for (let i = 0; i < said.length; ) {
    const hit = names.map((name) => {
      const own = name.split(" ");
      const theirs = said.slice(i, i + own.length);
      const off = own.length > 1 && theirs.length === own.length ? own.reduce((sum, word, at) => sum + (word === theirs[at] ? 0 : slips(word, theirs[at]!)), 0) : Infinity;
      const solid = own.join("");
      return off <= 1 ? { name, long: own.length } : own.length > 1 && solid.length >= 7 && slips(solid, said[i]!) <= 1 ? { name, long: 1 } : null;
    }).filter((one) => one !== null).sort((a, b) => b.long - a.long)[0];
    if (hit) {
      out.push(hit.name);
      i += hit.long;
      continue;
    }
    const word = said[i]!;
    const plain = word.length < 4 || knows(word) || GLUE.has(word) || NOT_A_SLIP.has(word) || COLOR.test(word) || isTheme(word) || OTHER_FOODS.has(singular(word)) || LEFT_OUT.has(word) || HEALTH.test(word) || TURNS.some((turn) => slips(word, turn) <= 1);
    out.push(plain ? word : ([...foodWords].find((ours) => ours.length > 4 && ours[0] === word[0] && slips(word, ours) === 1) ?? word));
    i++;
  }
  const fixed = out.join(" ");
  return fixed === tokens(query).join(" ") ? null : fixed;
}
function findPlain(page: Page, query: string, now: OrderClock): Found {
  learn();
  const typed = tidy(joined(query));
  const { out, keep } = ruledOut(typed, now);
  const refused = out.length > 0 && !isPrinted(page, typed) ? turnedOff(page, out, keep).gone : NOBODY;
  // "No spicy siopao" still leaves the mild one.
  if (refused.size > 0 && turnedHeat(typed).length === 1) for (const item of [...refused]) if (item.name === "Siopao") (refused as Set<Item>).delete(item);
  let any = search(page, query, now, refused);
  if (any.heading === CLOSEST && any.rows.length > 0 && !any.held && any.notes.length + any.missing.length === 0 && byTheDozen(query) !== query) {
    const plain = search(page, byTheDozen(query), now, refused);
    if (plain.count > 0 && plain.rows.length === any.rows.length && plain.rows.every((item) => any.rows.includes(item))) any = { ...any, heading: plain.heading, count: plain.count };
  }
  // The size they don't want is in their question, and not on the list.
  let found = any.count > 0 && withoutSizes(figures(query)) !== figures(query) ? { ...any, heading: CLOSEST, count: 0 } : any;
  // One last look before anything is drawn.
  const allowed = refused.size > 0 ? found.rows.filter((item) => !refused.has(item)) : found.rows;
  // "2 dozen rye, no substitutes": the rye, and nothing near it.
  const exact = NO_SUBS.test(typed) || justOne(query) ? allowed.filter((item) => askedFor(page, out.length > 0 ? keep : typed).has(item)) : [];
  const rows = exact.length > 0 ? exact : allowed;
  if (exact.length > 0 && found.count > 0) found = { ...found, heading: items(rows.length), count: rows.length, rows };
  const clean = out.length > 0 ? { ...found, rows, count: rows.length < found.rows.length ? 0 : found.count, notes: found.notes.filter((line) => /^(?:The menu (?:has|lists|doesn’t mention “)|Ask the bakery about )/.test(line) || !mentions(line, out)), missing: found.missing.filter((part) => !mentions(part, out)) } : { ...found, rows, count: rows.length < found.rows.length ? 0 : found.count };
  // Everything they ask for by name is listed, said to be left out, or named here.
  if (rows.length > 0 && !clean.only) {
    const lines = [clean.heading, ...clean.notes, ...clean.missing].join(" ").toLowerCase();
    // "Twist donuts sugar" is one thing, and the Twist Donuts come in sugar.
    const one = cutOrder(typed).length < 2;
    const lost = unique([...askedFor(page, out.length > 0 ? keep : typed)].filter((item) => !refused.has(item)).map(({ name }) => name)).filter((name) => !rows.some((item) => item.name === name || (one && item.options?.includes(name))) && !lines.includes(name.toLowerCase()));
    if (lost.length > 0) clean.missing = [...clean.missing, ...lost];
  }
  // With nothing listed, the dates still stand, and name nothing we may have misread.
  if (clean.heading !== CANT_TELL && (rows.length === 0 || doubtful(query, now).length === 0)) {
    if (out.length === 0) return clean;
    // Everything they name is on the list or said to be left out.
    const printed = (given: string) => [page, ...PAGES].map((one) => [given, bareThing(given), spelled(one, given)].map((thing) => calledOn(one).get(solidName(thing))?.[0]?.name).find((name) => name !== undefined)).find((name) => name !== undefined);
    // "Everything except rye" leaves out the pumpernickel too, a dark rye.
    const also = EVERYTHING.test(typed.replace(/\b(?:on|in|with) (?:any|all)(?: of (?:it|them))?\b/gi, " ")) ? unique([...refused].map(({ name }) => name)).filter((name) => !rows.some((item) => item.name === name)) : [];
    const others = also.length < 5 ? also : [];
    // "Maple next month" is always said, whatever the heading names.
    const later = waits(typed).out.map(printed);
    const kind = (thing: string) => (PAGE_KIND_NAMED.test(tidy(thing.replace(/^(?:the|any|more)\s+/i, ""))) ? bareOf(thing).toLowerCase() : undefined);
    const left = unique([...declined(typed).out.map((thing) => kind(thing) ?? printed(thing) ?? foodIn(thing.replace(/^the\s+|\s+ones?$/gi, ""))), ...out.map((thing) => kind(thing) ?? printed(thing)), ...others].filter((name) => name !== undefined)).filter((name) => !rows.some((item) => item.name === name) && (later.includes(name) || !fold(clean.heading).includes(fold(name))));
    return left.length > 0 ? { ...clean, left } : clean;
  }
  if (rows.length > 0) return { ...clean, held: true, dates: datesApart(page, typed, now, refused, false).dates };
  return clean;
}
const NO_SUBS = /\bno (?:subs|substitut\w*|alternatives?|replacements?)\b/i;
const NOBODY: ReadonlySet<Item> = new Set();
/** A name exactly as it's printed. */
const isPrinted = (page: Page, typed: string) => !/\p{Extended_Pictographic}/u.test(typed) && pages[page].items.some((item) => fold(item.full) === fold(typed) || fold(item.name) === fold(typed));

/** The names in front of a line, when it has any. */
const NAMED = /^([^:]*?): (?=[a-z]|(?:Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day’s )/;
/** One line for each thing to know, under every name it's about. */
function sharedLines(lines: string[]): string[] {
  const about = new Map<string, string[]>();
  for (const line of lines) {
    const names = NAMED.exec(line)?.[1];
    const text = names === undefined ? line : line.replace(NAMED, "");
    about.set(text, unique([...(about.get(text) ?? []), ...(names?.split(/, | and (?!\d)/) ?? [])]));
  }
  return [...about].map(([text, names]) => (names.length > 0 ? `${names.join(", ").replace(/, ([^,]*)$/, " and $1")}: ${text}` : text));
}
/** The others' lines say "some cakes", since nothing about them is listed. */
function linesApart(page: Page, items: Item[], order: Omit<Order, "item">): string[] {
  const lines = limitLines(items, order, true);
  return unique(lines.map((line) => (/^(?:Artisan|Ask about|Custom|For a photo|The shop)|so call first\.$/.test(line) ? line : line.replace(/^.*?: artisan/, "Artisan").replace(NAMED, `Some ${page}: `))));
}
/** An allergy in their words. The day beside it still has its rules. */
const ALLERGY = /\b(?:(?:i|he|she|we|they|kids?|son|daughter|mom|dad|wife|husband)(?:['’]?(?:m|s|re))?\s+)?(?:(?:is|are|am|has|have|with)\s+)?(?:an?\s+)?(?:\p{L}+\s+)?(?:allergic to|allerg(?:y|ies)(?: to)?|intoleran\w*(?: to)?|celiac|coeliac)\b[^,;.!?]*/iu;
/** What stands in the way of the day they typed, though nothing can be listed: a "no" we can't answer never takes a date away. */
function datesApart(page: Page, whole: string, now: OrderClock, hidden: ReadonlySet<Item>, sure = true): { dates: string[]; dated: Dated } {
  const text = tidy(whole.replace(ALLERGY, " "));
  const { day, size, people, photo } = read(page, text, now);
  const cake = page === "cakes" ? cakeNamed(text) : undefined;
  const theirs = sure ? (cake ? [cake] : namedIn(page, text)) : [];
  const named = theirs.length <= 3 ? theirs : [];
  const dated = { named, others: one(page, text, now, null, true, hidden).rows.filter((item) => !named.includes(item)) };
  const when = day?.day ?? sameDay(text, now);
  return { dates: when === undefined ? [] : datesFor(page, dated, { size: (size ?? sizeFor(people))?.name, photo, regular: isRegular(page, text), day: when, at: now }), dated };
}
/** "Same day" and "last minute" are today, without saying so. */
export const sameDay = (text: string, now: OrderClock) => (/\bsame[ -]day\b|\blast[ -]minute\b|\bright now\b/i.test(text) ? now.today : undefined);
/** The dates for a page when nothing on it can be listed. */
export function datesFor(page: Page, { named, others }: Dated, order: Omit<Order, "item">): string[] {
  const lines = limitLines(named, order, true);
  const says = (line: string) => line.replace(NAMED, "").toLowerCase();
  const isCall = (line: string) => /so call first\.$/.test(line);
  // A big holiday is worth knowing whatever they want.
  const rest = others.length > 0 ? linesApart(page, others, order) : named.length > 0 ? [] : limitLines([page === "cakes" ? { page } : page === "breads" ? { lead: "next" } : {}], order).filter(isCall);
  const all = [...lines, ...rest.filter((line) => !lines.some((said) => says(said) === says(line)))];
  return [...all.filter(isCall).slice(0, 1), ...all.filter((line) => !isCall(line))];
}

function search(page: Page, query: string, now: OrderClock, hidden: ReadonlySet<Item> = NOBODY): Found {
  const typed = tidy(joined(query));
  if (!typed) return NOTHING;

  // A name exactly as it's printed comes first, whatever else the words could mean.
  const printed = /\p{Extended_Pictographic}/u.test(typed) ? [] : pages[page].items.filter((item) => fold(item.full) === fold(typed) || fold(item.name) === fold(typed));
  if (printed.length > 0) {
    const rows = printed.some(({ full }) => /\(no /i.test(full)) ? printed : unique([...printed, ...match(page, meant(typed), typed).rows]);
    return { ...NOTHING, rows, heading: items(rows.length), count: rows.length };
  }
  // Siopao comes both ways, so "not spicy" has an answer, and the row that says "mild and spicy" isn't it.
  const turned = turnedHeat(typed);
  if (turned.length > 0) {
    const left = tidy(turned.flatMap((heat) => TURNED[heat]).reduce((text, words) => text.replace(words, " "), typed).replace(/^[\s,;.]+|[\s,;]+$|^(?:but|and|or)\b|\b(?:but|and|or|the|one)$/gi, " "));
    const siopao = pages.breads.items.find(({ name }) => name === "Siopao")!;
    const others = search(page, left, now, hidden);
    if (left === "" || meant(left).length === 0 || every("breads", meant(left).slice(0, 1), ownName).includes(siopao) || others.rows.includes(siopao)) {
      const rows = page === "breads" ? unique([siopao, ...others.rows]) : others.rows;
      if ((others.only && others.heading === CANT_TELL) || turned.length > 1) return { ...NOTHING, heading: CANT_TELL, only: true };
      const comes = COMES[turned[0] === "spicy" ? "mild" : "spicy"];
      if (rows.length === 1 && rows[0] === siopao) return { ...others, rows, heading: comes, count: 0, close: false, only: false };
      return rows.length > 0 ? { ...others, rows, heading: CLOSEST, count: 0, notes: [comes, ...others.notes] } : { ...NOTHING, heading: comes, only: true };
    }
  }
  // What they rule out is never shown. Whether anything else has it isn't ours to say.
  const { day, size, photo, rest } = read(page, typed, now);
  // "What cakes have coconut" is about the cakes, whichever page it's asked on.
  const kinds = unique(tokens(rest).map(kindOf)).filter((kind) => kind !== undefined);
  const other = kinds.length > 0 ? pageOfKind(kinds[0]!) : page;
  if (other !== page && ASKS_WHICH.test(rest.replace(/[?.!]+/g, " ").trim()) && kinds.every((kind) => pageOfKind(kind) === other)) {
    const there = find(other, typed, now);
    return there.rows.length > 0 ? { ...NOTHING, elsewhere: other } : there;
  }
  const food = diet(page, typed, rest);
  const { out, keep, unsure } = ruledOut(typed, now);
  // "Chocolate cake for 20 no nuts": which cake is for the bakery to say, and the size for 20 is on the menu.
  const cant = { ...NOTHING, heading: CANT_TELL, only: true, sizes: unsure ? [] : sizesFor(page, typed, keep, out, now), ...datesApart(page, keep, now, hidden, !unsure && !saysNo(keep.replace(HARMLESS, " "), PRINTED) && !TURNED_DOWN.test(keep)) };
  // "Less sugar" is about somebody's health, as "no sugar" is.
  if (unsure || LESS_SUGAR.test(typed)) return cant;
  if (out.length > 0) {
    const things = out.map((thing) => (/^\d{1,2}"$/.test(thing) ? thing : spelled(page, thing)));
    const itsOwn = (thing: string) => tokens(thing).length > 1 && wholeNames.has(solidName(thing));
    // "Carrot cake no walnuts": the menu says there are some.
    const cake = page === "cakes" ? cakeNamed(keep) : undefined;
    // "Carrot cake (no walnuts) and velvet cake": the other one isn't dropped without a word.
    const others = orderParts(keep.replace(/[()[\]]/g, " "), now).filter(({ search }) => cakeNamed(search) !== cake).map(({ text }) => tidy(text));
    if (cake && others.length === 0 && /^Plain, or topped/.test(cake.about ?? "") && things.every((thing) => !itsOwn(thing) && /fruit|berr(?:y|ies)|cherr|lemon|mango|guava|topping/i.test(thing))) return { ...cant, heading: plainLine(cake) };
    const optional = /(\w+),? \(?optional/i.exec(cake?.about ?? "")?.[1]?.toLowerCase();
    if (cake && optional && things.every((thing) => holds(cake, thing)?.every((food) => food === optional))) return { ...cant, missing: others, heading: `The menu says ${optional} is optional in the ${cake.name}. Ask the bakery to leave it out.` };
    const soldWithout = pages[page].items.some(({ full }) => things.some((thing) => fold(full).includes(`no ${fold(thing)}`)));
    const kept = soldWithout ? null : leftOut(page, typed, keep, things, now, hidden, cant, day?.day);
    if (kept) return kept;
    const maybe = cake && things.length === 1 && others.length === 0 && !itsOwn(things[0]!) ? mayHold(cake, things[0]!) : null;
    if (maybe) return { ...cant, heading: maybe };
    if (cake && things.every((thing) => tokens(thing).length <= 3 && !itsOwn(thing) && holds(cake, thing))) return { ...cant, missing: others, heading: `The menu lists ${unique(things.flatMap((thing) => holds(cake, thing)!)).join(" and ")} in ${cake.name}. Ask the bakery.` };
    // "Ultimate Chocolate Cake (No Ganache)" is printed without it. The others may have it, whatever their own words leave out.
    if (soldWithout) {
      const without = pages[page].items.filter(({ full }) => things.every((thing) => fold(full).includes(`no ${fold(thing)}`)));
      const found = meant(keep).length === 0 ? { ...NOTHING, rows: without } : search(page, keep, now, new Set(pages[page].items.filter((item) => !without.includes(item))));
      const rows = found.rows.filter((item) => without.includes(item));
      return rows.length > 0 ? { ...found, rows, heading: items(rows.length), count: rows.length, close: false } : cant;
    }
    return cant;
  }
  // "None with nuts" doesn't ask for the ones with nuts.
  const refused = saysNo(typed.replace(HARMLESS, " "), PRINTED) || TURNED_DOWN.test(typed);
  if (food?.rows.length && refused) return cant;
  if (food) {
    const rows = food.rows.filter((item) => !hidden.has(item));
    return { ...NOTHING, ...food, rows, count: rows.length < food.rows.length ? 0 : food.count, sizes: rows.length === 0 ? cant.sizes : [], ...(rows.length === 0 ? datesApart(page, keep, now, hidden, namedIn(page, keep).length <= 1) : { dates: day ? limitLines(rows, { size: size?.name, photo, day: day.day, at: now }) : [] }), only: true };
  }
  // "Dad hates pan de sal": the kit's reader, told that this menu's own names are foods.
  const avoided = out.length === 0 && [typed, spelled(page, typed)].some((text) => dietRequest(text.replace(/\bno ganache\b/gi, " "), { names: pages[page].items.map(({ full }) => full), isFood: (word) => LEFT_OUT.has(word) || ownWords(page).has(word) })?.kind === "avoid");
  if ((refused || avoided) && out.length === 0) {
    // "86 the hoagies, pan de sal 2 dz": the kit says which parts still stand by themselves. The rest, and anything they name, stays out.
    const said = cutOrder(typed);
    const stands = partsToShow(said, namesOurs(now), knows);
    // "Hoagies? Pass. How about rolls?" comes as one piece, and only its end stands.
    const left = said.map((part) => tidy(stands.reduce((text, one) => text.replace(one, " "), part))).filter(Boolean);
    // A food may be an allergy, however they put it: "pie, pecan would kill my son". Then nothing is listed.
    const food = left.some((part) => tokens(part).some((word) => dietRequest(`no ${word}`, { isFood: (one) => LEFT_OUT.has(one) }) !== null));
    // "Hoagies + bagels – rye": beside a plus, the dash takes the rye away, and a piece on its own no longer says so.
    if (stands.length > 0 && left.length > 0 && !food && !/\+[^+,.;|]*\s[-−–—]\s*\p{L}/u.test(typed) && !MAY_HARM.test(typed) && stands.every((part) => !saysNo(part, PRINTED) && strangeIn(part, [part], now).length === 0)) {
      const gone = new Set([...hidden, ...left.flatMap((part) => tokens(part).filter((word) => foodWords.has(singular(word)) || kindOf(word) || meansOurs(word)).flatMap((word) => hiddenBy(page, word)))]);
      const still = search(page, stands.join(", "), now, gone);
      const rows = still.rows.filter((item) => !gone.has(item));
      if (rows.length > 0) return { ...still, rows, heading: CLOSEST, count: 0 };
    }
  }
  if (avoided) return cant;

  const parts = orderParts(typed, now);
  const found = parts.length > 1 ? wholeOrder(page, typed, parts, now, hidden) : one(page, typed, now, null, false, hidden);
  // "Chocolate cake" on the donuts page is a cake, so the way there comes before the chocolate donuts.
  // "Jelly rolls for our new place" names something on this page, though rolls are breads.
  const itsName = pages[page].items.some((item) => saysName(item, typed));
  if (found.heading === CLOSEST && other !== page && !itsName && !refused && !(parts.length > 1 && parts.some(({ text, on }) => on.includes(page) && (!on.includes(other) || namedIn(page, text).length > 0))) && kinds.every((kind) => pageOfKind(kind) === other)) {
    const there = find(other, typed, now);
    if (there.rows.length > 0 && !there.close) return { ...NOTHING, regular: found.regular };
  }
  // A "no" that nothing above could read may be about a food on a row, so there are no rows. A rule of the shop's still answers.
  return refused && (found.rows.length > 0 || found.heading === NO_MATCH) ? cant : found;
}

/** Any of these may be an allergy, a diet or a question about what's in something, and then nothing is listed. */
const HARD = /\b(?:free(?! (?:delivery|pick ?up))|cannot(?! stand| wait| decide)|can['’]?t(?! stand| wait| decide)|allerg\w*|react\w*|intoleran\w*|sensitiv\w*|doctor|sick(?! of)|safe|diet\w*|vegans?|never(?! (?:use|order|buy)\b)|avoid\w*|contain\w*)\b/i;
/** Foods people leave out for their health or their faith, whatever the menu prints. As the whole name of an item they're only that item. */
const HEALTH = /^(?:milk|dairy|butter|cheese|cream|egg|soy|wheat|gluten|flour|yeast|lard|pork|ham|bacon|meat|beef|chicken|fish|alcohol|liquor|rum|gelatin|sesame|oil|shortening|salt|sodium|fat|honey|syrup|caffeine|nut|walnut|pecan|pistachio|almond|peanut|dye|color|preservative|additive|malt|corn|starch|whey|casein|lactose|carb|grain|spice)s?$/i;
/** Sugar is a diet in these words. In any others, on the donuts page, it's the Sugar donut. */
const LESS_SUGAR = /\b(?:less|low)[\s-](?:added )?sugar\b(?! (?:donuts?|doughnuts?|ones?|cookies?)\b)/i;
const NO_SUGAR = /\b(?:no|less|low|zero)\s+(?:added |extra |more |real )*sugar\b(?! (?:donuts?|doughnuts?|ones?)\b)|\bsugar[\s-]?(?:free|less)\b/i;
const NOT_A_THING = /^(?:ok|okay|good|fine|great|allowed|possible|necessary|needed|required|working|available|ready|happening|sweet|sure|really|today|tomorrow)$/;
const EVERYTHING = /\b(?:every|all|any)(?:thing|\b)/i;
type No = "name" | "taste" | "unsaid" | "nothing" | "health";
/** What a "no" is about: a thing on the menu, a taste, something the menu never says, or maybe somebody's health. */
function readNo(page: Page, thing: string, typed: string): No {
  if (/^\d{1,2}"$/.test(thing)) return "name";
  const bare = bareThing(thing);
  const words = meant(thing);
  if (/^(?:(?:added|extra|more|real|refined) )+sugar$/.test(bare) && NO_SUGAR.test(typed)) return "health";
  if (bare === "sugar") return page === "donuts" && (!NO_SUGAR.test(typed) || /(?<!cinnamon )\bsugar\b/i.test(typed.replace(NO_SUGAR, " "))) ? "name" : "health";
  if (tasteOf(thing)) return "taste";
  if (PAGES.some((one) => calledOn(one).has(solidName(thing)) || calledOn(one).has(solidName(bare))) || (words.length > 0 && words.every(kindOf))) return "name";
  if (HOW_IT_IS.test(bare)) return "unsaid";
  // "No chicken" and "no milk this week" are about an order. "No milk" may be an allergy.
  if (bare === "chicken" || (/^(?:milk|butter|egg|cheese)$/.test(bare) && new RegExp(`\\bno (?:more )?\\p{L}+ (?:this|next) ${TURN}\\b`, "iu").test(typed))) return refusedBy(page, thing).length > 0 ? "taste" : "unsaid";
  if (words.length > 0 && words.every((word) => NOT_FOOD.has(word))) return "nothing";
  // Bacon is on one donut, and it's in the name.
  if (page === "donuts" && bare === "bacon") return "taste";
  if (sameFood(thing) && !HEALTH.test(bare) && !/peanut/.test(bare)) return "taste";
  // "Dinner rolls not wheat" picks the plain ones. "No wheat" may be an allergy.
  if (bare === "wheat" && /\b(?:not|skip|hold|leave (?:off|out)) (?:the |any )?(?:whole )?wheat\b|\bwheat ones?\b/i.test(typed)) return "taste";
  // "Banana cream" is most of a name.
  if (words.length > 1 && !words.every((word) => HEALTH.test(word)) && PAGES.some((one) => pages[one].items.some(({ name }) => ` ${tokens(name).map(singular).join(" ")} `.includes(` ${bare} `)))) return "taste";
  if (tokens(bare).some((word) => HEALTH.test(word))) return "health";
  if (NOT_IN_BREAD.test(bare)) return "unsaid";
  if (words.length > 0 && words.every((word) => foodWords.has(singular(word)) || meansOurs(word) || kindOf(word)) && PAGES.some((one) => refusedBy(one, thing).length > 0)) return "taste";
  if (words.length === 0 || words.length > 2 || NOT_A_THING.test(bare)) return "health";
  // "Sourdough, no rosemary". One slip from a food, it may be that food: "no penuts".
  return words.every((word) => !dietRequest(`no ${word}`) && !IN_MOST.test(word) && (knows(word) ? !NOISE.test(word) : /^[a-z]{4,}$/.test(word) && ![...FOODS, ...foodWords, ...LEFT_OUT].some((food) => Math.abs(food.length - word.length) < 3 && slips(food, singular(word)) <= (food.length > 6 ? 2 : 1)))) ? "unsaid" : "health";
}
/** "Vanilla glazed, not the ones with nuts" and "maple, not the bacon one" pick between what the menu prints. */
const PICKS = /\b(?:not|no|except|minus|without) the (?:ones? (?:with|that (?:have|has))\b|\p{L}+ ones?\b)|\bbut not the\b/iu;
function readPick(page: Page, thing: string, typed: string): No {
  const read = readNo(page, thing, typed);
  return read === "health" && PICKS.test(typed) && refusedBy(page, thing).length > 0 ? "taste" : read;
}
/** An order with a "no" in it, and the rest of it listed. Null when the no may be about somebody's health, or nothing else is asked for. */
/** "3 cases of challah" is as plain as "3 dozen challah". */
const byTheDozen = (text: string) => text.replace(/\b(?:cases?(?: of)?|trays? of|(?<=\b(?:\d+|an?|one|two|three|four|five|six) )trays?|\d{1,3}(?=\s+(?:9|nine)[\s-]*grain))\b/gi, "dozen");
function leftOut(page: Page, typed: string, keep: string, things: string[], now: OrderClock, hidden: ReadonlySet<Item>, cant: Found, day?: number): Found | null {
  if (HARD.test(typed) || MAY_HARM.test(typed) || DIET_WORDS.test(typed)) return null;
  const reads = things.map((thing) => readPick(page, thing, typed));
  if (reads.includes("health")) return null;
  const of = (read: No) => things.filter((_, i) => reads[i] === read);
  const [tastes, unsaid] = [of("taste"), of("unsaid")];
  const { gone, why } = turnedOff(page, [...of("name"), ...tastes], keep);
  const words = meant(keep);
  const named = words.some((word) => kindOf(word) || foodWords.has(singular(word)) || meansOurs(word) || isTheme(word)) || PAGES.some((one) => askedFor(one, keep).size > 0) || (words.length > 0 && !words.includes("dozen") && every(page, words).length > 0);
  // "Everything but maple" is the rest of the page.
  const all = !named && (EVERYTHING.test(typed) || /\b(?:what|something) else\b/i.test(typed));
  if (!named && !all && !(page === "donuts" && words.includes("dozen"))) return null;
  const hide = new Set([...hidden, ...gone, ...(tastes.length > 0 && !words.some((word) => isTheme(word)) ? [custom] : [])]);
  const wanted = tidy(keep.replace(/^(?:but|and|so)\b|\binstead\b(?! of\b)/gi, " "));
  const found = all ? { ...NOTHING, rows: pages[page].items } : search(page, wanted, now, hide);
  if (found.only) return found.heading === CANT_TELL ? null : { ...found, rows: found.rows.filter((item) => !hide.has(item)) };
  const listed = found.rows.filter((item) => !hide.has(item));
  const label = (given: string) => {
    const thing = given.replace(/^(?:any\s?(?:thing|ones?)|the ones?|ones?)\s+(?:with|that (?:has|have))\s+/i, "");
    return tokens(thing).length > 1 && wholeNames.has(solidName(thing)) ? tidy(thing).toLowerCase() : labelled(thing);
  };
  const labelled = (thing: string) => (WHIPPED.said.test(wordsOnly(thing)) ? "whipped cream" : (tasteOf(thing)?.said ?? tokens(thing).filter((word) => !PAGE_KINDS.has(kindOf(word) ?? "") && !/^(?:the|any|ones?|with|that|have|has)$/.test(word)).join(" ")));
  // Only a described cake can be said not to name its frosting.
  const dressing = tastes.length > 0 && tastes.every((thing) => /whip|frosting|icing|butter ?cream|filling|topping/.test(wordsOnly(thing)));
  const described = dressing && listed.some(({ about }) => about) ? listed.filter(({ about }) => about) : listed;
  // Nothing on the menu says what flavor a cupcake is, so it can't be under "these don't name chocolate".
  const open = tastes.length > 0 ? described.filter(({ full }) => NO_FLAVOR.test(full)) : [];
  // "Guava cake, no whipped cream": what's near the guava cake isn't what they asked for.
  const asked = askedFor(page, keep);
  const near = why.length > 0 && !described.some((item) => asked.has(item));
  const rows = near ? [] : open.length === described.length ? described : described.filter((item) => !open.includes(item));
  const onMenu = (thing: string) => tokens(thing).some((word) => word.length > 2 && !GLUE.has(word) && (vocabulary.has(word) || foodWords.has(singular(word))));
  const quoted = (things: string[]) => `“${things.map((thing) => thing.replace(/\s+ones?$/i, "")).join("” or “")}”`;
  // "Rye, no lumpia": a product they don't make and don't want needs no word about it.
  const notMade = (thing: string) => { const words = tokens(thing).filter((word) => !GLUE.has(word)); return words.length > 0 && words.every((word) => OTHER_FOODS.has(singular(word)) || kindOf(word)); };
  const [listedToo, never] = [unsaid.filter(onMenu), unsaid.filter((thing) => !onMenu(thing) && !notMade(thing))];
  const notes = [...(never.length > 0 ? [`The menu doesn’t mention ${quoted(never)}. Ask the bakery about that part.`] : []), ...(listedToo.length > 0 ? [`Ask the bakery about ${quoted(listedToo)}.`] : []), ...why, ...found.notes, ...(open.length > 0 && rows.length > 0 && described.length !== open.length ? [`${flavorless(open)}: ask which flavors these come in.`] : [])];
  if (rows.length === 0) return why.length > 0 ? { ...cant, missing: found.missing, heading: why[0]!, notes: notes.filter((line) => line !== why[0]), only: true } : found.heading === NO_MATCH && PAGES.some((one) => one !== page && askedFor(one, keep).size > 0) ? { ...found, rows, notes } : null;
  const clear = tastes.length > 0 && !rows.some((item) => tastes.some((thing) => refusedBy(page, thing).includes(item)));
  // "Donuts, no rye bread or anything with carrot cake": the rye is on another page, and it's still said.
  const elsewhere = of("name").filter((thing) => refusedBy(page, thing).length === 0 && !PAGE_KIND_NAMED.test(tidy(thing)));
  // Every word they left standing is on the menu, so this isn't a near match.
  const loose = byTheDozen(wanted);
  const plain = found.count > 0 || (loose !== wanted && found.notes.length === 0 && search(page, loose, now, hide).count > 0);
  const exact = plain && unsaid.every(notMade) && of("nothing").every((thing) => /^(?:rush|hurry|candle|writing|word|message|name|box|bag|delivery|pickup|wrap|plastic|paper)/.test(bareThing(thing))) && why.length === 0 && open.length === 0 && !all;
  const heading = open.length === described.length ? ASK_FLAVORS : clear ? `${rows.length === 1 ? "This one doesn’t" : "None of these"} list ${orList(unique([...tastes, ...elsewhere].map((thing) => label(foodIn(thing)))))}. Ask the bakery to be sure.` : exact ? items(rows.length) : CLOSEST;
  // A cake with words or a color on it is still made to order.
  const decorated = day !== undefined && hide.has(custom) && !gone.has(custom) && named && search(page, keep, now, hidden).rows.includes(custom) ? limitLines([custom], { day, at: now }).filter((line) => /^Custom/.test(line)) : [];
  return { ...found, rows, heading, count: exact && !clear ? rows.length : 0, close: clear ? false : found.close, notes, dates: unique([...found.dates, ...decorated]) };
}

/** The size for a head count, in an order for a cake where only what they rule out is in doubt. None when the cake itself may be what they don't want. */
function sizesFor(page: Page, typed: string, keep: string, out: string[], now: OrderClock): Size[] {
  const { people, size, open } = read(page, keep, now);
  const chosen = sizeFor(people);
  const left = keep.replace(PEOPLE, " ").replace(/\b[\p{L}'’]+(?:[\s-](?:free|allerg\w*|intoleran\w*)|less)\b|\b(?:allerg\w*|vegans?|celiac|coeliac|kosher|halal|keto|diabetic\w*)\b|\bto\b[^,;.]*$/giu, " ");
  if (page !== "cakes" || !chosen || size || open || people > 80 || !/\bcakes?\b/i.test(keep) || out.some((thing) => tokens(thing).every(kindOf)) || TURNED_DOWN.test(typed) || saysNo(left.replace(HARMLESS, " "), PRINTED) || strangeIn(left, [left], now).length > 0) return [];
  return [chosen];
}

const own = new Map<Page, Set<string>>();
/** The words of the names on a page, without its kinds: "pan", "ensaymada", "carrot". */
function ownWords(page: Page): Set<string> {
  const known = own.get(page) ?? new Set(pages[page].items.flatMap(({ name }) => tokens(name).filter((word) => word.length > 2 && !GLUE.has(word) && !kindOf(word)).flatMap((word) => [word, singular(word)])));
  own.set(page, known);
  return known;
}

/** One thing in a whole order, in their words, and the pages it's on. */
interface Part {
  text: string;
  /** The same words for the search: "ube" in "ube and carrot cake" is an ube cake. */
  search: string;
  on: Page[];
}
const PAGES = Object.keys(pages) as Page[];
const PRINTED = PAGES.flatMap((page) => pages[page].items.flatMap(({ full, name }) => [full, name]));
/** How a part that stands by itself starts. */
const AMOUNT = /^(?:about |around )?(?:\d|an?\b|one\b|two\b|three\b|four\b|five\b|six\b|seven\b|eight\b|nine\b|ten\b|twelve\b|half\b|some\b)/i;
const OPENER = /^(?:(?:hi|hello|hafa adai|can|could|may|i|we|you|want|need|would|like|id|get|have|order|please|pls|to|do|make|me|us|also|just|i['’]?d)\s+)+/i;

/** Each page asks about the same words, so the last order read is kept. */
let lastOrder: { typed: string; at: string; parts: Part[] } | null = null;
/** The things in an order, each with its own number and kind. None when it's one thing. */
function orderParts(typed: string, now: OrderClock): Part[] {
  const at = `${now.today} ${now.minutes}`;
  if (lastOrder?.typed !== typed || lastOrder.at !== at) lastOrder = { typed, at, parts: readOrder(typed, now) };
  return lastOrder.parts;
}
const EITHER_COLOR = new RegExp(`\\b(${COLOR.source.slice(4, -2)})\\s+(?:or|and|&|\\/)\\s+(?=(?:${COLOR.source.slice(4, -2)})\\b)`, "gi");
function readOrder(typed: string, now: OrderClock): Part[] {
  // "Glazed or chocolate" names two things as well.
  // "Pink or blue inside" is one cake's design.
  const cuts = cutOrder(typed.replace(SOME_MORE, (all: string) => all.replace(new RegExp(AND, "gi"), " with ")).replace(EITHER_COLOR, "$1 ").replace(/\bor\b/gi, "and")).map((cut) => tidy(cut.replace(OPENER, "")));
  if (cuts.length < 2) return [];
  const where = (search: string) => PAGES.filter((page) => {
    const { rows, close } = one(page, search, now);
    // "Spanish rolls for my tita's nobena" names one of ours, whatever else it says.
    return rows.length > 0 && (!close || namedIn(page, search).length > 0);
  });
  /** "Donuts and pullman": the pullman is a bread, so it's no kind of donut. */
  const onAnotherPage = (text: string, kind: string) => {
    const theirs = tokens(kind).map(kindOf).filter((one) => one !== undefined).map(pageOfKind);
    const on = where(text);
    return on.length > 0 && !on.some((page) => theirs.includes(page));
  };
  const parts: Part[] = [];
  let loose = "";
  for (const text of cuts) {
    const last = parts.at(-1);
    const { rest } = read("cakes", text, now);
    const words = meant(rest);
    // "Cake for 20, chocolate" is one cake. "Rolls and hoagies" are two things.
    const plainKind = last && meant(read("cakes", last.text, now).rest).every(kindOf) && !AMOUNT.test(text) && !words.some(kindOf) && !PAGES.some((page) => wholeName(page, rest)) && !onAnotherPage(text, last.text);
    const stands = AMOUNT.test(text) || words.some(kindOf);
    // A day, a size or "for my mom" belongs to the thing before it, and so do the rest of a cake's fillings.
    const on = plainKind || words.every((word) => COLOR.test(word)) || (/\b(?:filling|frosting|icing)s?\b/i.test(text) && !/cakes?\b/i.test(text)) || (last && !stands && /\b(?:with|w\/)/i.test(last.text)) ? null : where(text);
    // "Carrot cake and tres leches", "pan de leche or pan de coco": a food the menu doesn't have.
    const joins = new RegExp(`(?:\\b(?:and|or|plus)|[&+,/])\\s*(?:\\d+\\s+|some |an? )?${text.replace(/[^\p{L}\d ]/gu, ".")}`, "iu").test(typed);
    const other = (joins && !/\bwith\b/i.test(text) && (NOT_OURS.test(text) || /^pan de /i.test(text) || (words.length === 2 && kindOf(words[1]!) !== undefined && !OCCASION.has(words[0]!) && !COLOR.test(words[0]!)))) || words.length > 0 && words.length < 3 && (words.every((word) => OTHER_FOODS.has(singular(word))) || (words.every((word) => word.length > 3 && !OCCASION.has(word)) && new RegExp(`\\bor (?:some |an? )?${words.join(" ")}\\b`, "i").test(typed)));
    const unknown = on?.length === 0 && (other || (words.length > 0 && AMOUNT.test(text)) || dietRequest(`no ${words.join(" ")}`, { isFood: (word) => LEFT_OUT.has(word) }) !== null);
    if (on && (on.length > 0 || unknown)) {
      const start = loose ? `${loose}, ${text}` : text;
      parts.push({ text: start, search: start, on });
      loose = "";
    } else if (last) last.text = last.search = `${last.text}, ${text}`;
    else loose = loose ? `${loose}, ${text}` : text;
  }
  if (parts.length < 2 || parts.every(({ on }) => on.length === 0)) return [];
  // "Ube and carrot cake" is two cakes.
  for (let i = parts.length - 2; i >= 0; i--) {
    const [part, next] = [parts[i]!, parts[i + 1]!];
    const kind = AMOUNT.test(next.text) ? undefined : tokens(next.search).filter(kindOf).at(-1);
    // "Ciabatta and hamburger buns" isn't ciabatta buns. A flavor by itself still takes the kind after it.
    if (!kind || tokens(part.text).some(kindOf) || PAGES.some((page) => wholeName(page, part.text))) continue;
    const search = `${part.text} ${kind}`;
    // "Rye and whole wheat rolls": nothing here is a rye roll, so the rye is the loaf. An ube cake is the ube cheesecake.
    const own = meant(read("cakes", part.text, now).rest).map(stem);
    const listed = (page: Page) => match(page, meant(search), search).rows.some((item) => own.every((word) => tokens(`${item.full} ${item.also} ${item.about ?? ""}`).map(stem).includes(word)));
    const theirs = pageOfKind(kindOf(kind)!);
    const on = listed(theirs) ? [theirs] : where(search).filter(listed);
    if (on.length > 0) Object.assign(part, { search, on });
  }
  return parts;
}

/** Whether their words have an item's whole name in them: "mini cakes for our shop". */
function saysName({ name, custom: made }: Item, text: string, atLeast = 2): boolean {
  const own = tokens(name).map(singular);
  return !made && own.length >= atLeast && !PLAIN_KIND.test(name) && ` ${tokens(text).map(singular).join(" ")} `.includes(` ${own.join(" ")} `);
}
/** Whether a part is an item by its whole name, and the name isn't only a flavor. */
function wholeName(page: Page, text: string): boolean {
  const said = meant(text).map(stem).join(" ");
  return said !== "" && pages[page].items.some(({ name, custom: made }) => !made && !PLAIN_KIND.test(name) && [name, ...(ONE_WORD[name] ?? [])].some((one) => meant(one).map(stem).join(" ") === said));
}

/** Whether a part is an item by its whole name, whatever kind it says it is. */
function isItem(page: Page, text: string): boolean {
  const bare = (words: string[]) => words.filter((word) => !kindOf(word)).map(stem).join(" ");
  const said = bare(meant(text));
  return said !== "" && pages[page].items.some(({ name }) => bare(meant(name)) === said);
}

/** Every part found on its own, then anything that's all of them. A part on another page gets its link, and one on none is named. */
function wholeOrder(page: Page, typed: string, parts: Part[], now: OrderClock, hidden: ReadonlySet<Item> = NOBODY): Found {
  const missing = parts.filter(({ on }) => on.length === 0).map(({ text }) => text.replace(/^(?:an?|some)\s+/i, ""));
  const here = parts.filter(({ on }) => on.includes(page));
  if (here.length === 0) return { ...NOTHING, regular: isRegular(page, typed), missing };
  // Off the cakes page that's in its name: cocoa pebbles come on vanilla or chocolate, and "chocolate and vanilla donuts" are two.
  const both = here.length > 1 ? every(page, meant(typed), page === "cakes" ? allText : (item) => `${item.name} ${item.tags}`) : [];
  // "Cinnamon and raisin rolls" are one thing. "Glazed and chocolate" are two, each on the menu by itself.
  // "Rolls and hoagies" are two as well, though hoagies are rolls.
  if (both.length > 0 && here.length === parts.length && !parts.some(({ search }) => meant(read(page, search, now).rest).every(kindOf)) && !here.every(({ search }) => isItem(page, search)) && !parts.some(({ text }) => AMOUNT.test(text))) {
    const whole = one(page, typed, now, null, false, hidden);
    // "Mango and guava cake" may be one cake with both, and there's a Guava Cake too.
    const own = pages[page].items.filter((item) => !item.custom && !whole.rows.includes(item) && !hidden.has(item) && here.some(({ search }) => solidName(search) === solidName(item.name)));
    const count = whole.count > 0 ? whole.count + own.length : 0;
    return { ...whole, rows: [...whole.rows, ...own], count, heading: count > 0 ? items(count) : whole.heading };
  }
  const day = dayIn(typed, now);
  const found = here.map(({ text, search }) => {
    const theirs = one(page, search, now, day, true, hidden);
    // "Whole wheat, hamburger buns" may be the loaf, whatever kind comes after it.
    const said = search === text ? "" : meant(read(page, text, now).rest).map(stem).join(" ");
    const loaf = said ? pages[page].items.filter((item) => meant(item.name).map(stem).join(" ") === said && !hidden.has(item)) : [];
    return { ...theirs, rows: unique([...loaf, ...theirs.rows]) };
  });
  const firsts = found.flatMap(({ rows }) => rows.slice(0, 1));
  const rows = unique([...firsts, ...found.flatMap((part) => part.rows), ...both.filter((item) => !hidden.has(item))]);
  const all = here.length === parts.length && found.every(({ count }) => count > 0);
  const dates = sharedLines(found.flatMap((part) => part.dates));
  const isHoliday = (line: string) => /so call first\.$/.test(line);
  const services = servicesFor(typed).map(([, answer]) => answer(page, now, typed, rows, day?.day));
  return {
    ...NOTHING,
    rows,
    heading: all ? items(rows.length) : CLOSEST,
    count: all ? rows.length : 0,
    dates: [...dates.filter(isHoliday), ...dates.filter((line) => !isHoliday(line))],
    notes: unique([...found.flatMap((part) => part.notes), ...services]),
    sizes: unique(found.flatMap((part) => part.sizes)),
    regular: isRegular(page, typed),
    missing,
  };
}

/** The part of an order that an item answers, or all of it. "9-inch carrot cake and a 12 × 16 tiramisu" has a size for each. */
export function wordsFor(item: Item, typed: string, now: OrderClock): string {
  const parts = orderParts(typed, now);
  return parts.find(({ search, on }) => on.includes(item.page) && one(item.page, search, now).rows.includes(item))?.search ?? typed;
}

/** "Ube next Friday": ube isn't made on any Friday, and which one they mean isn't clear, so it asks with the two dates. */
export function wrongDay(items: Item[], typed: string, now: OrderClock): string[] {
  const said = weekdayIn(typed, now);
  if (!said) return [];
  // A date beside it that's another day of the week.
  const dated = dayIn(typed, now)?.spots.some((spot) => /\d/.test(spot) && !/^(?:at|by|around|about)\b|[ap]\.?m\b/i.test(spot));
  const which = !said.either ? "" : dated ? " Which date do you mean?" : ` Do you mean ${said.either.map(monthDay).join(" or ")}?`;
  return items.filter(({ days }) => days && !days.includes(said.weekday)).map(({ name, days }) => `${name} is made on ${donutDays(days!)}, not ${donutDays([said.weekday])}.${which}`);
}

/** A search for one thing. In an order, the day may be in another part, and its lines name what they're about. */
function one(page: Page, typed: string, now: OrderClock, shared: DayTyped | null = null, named = false, hidden: ReadonlySet<Item> = NOBODY): Found {
  const { day: theirs, size, people, groups, open, photo, sizeWords, rest } = read(page, typed, now);
  const day = theirs ?? shared;
  const asked = servicesFor(typed);
  const bakedAt = asked.some(([words]) => words === BAKED_AT);
  // "How much is delivery" has its answer already.
  const services = asked.length > 1 ? asked.filter(([words]) => words !== PRICE) : asked;
  const regular = isRegular(page, typed);
  const atOnce = page === "cakes" && (day?.day ?? now.today) <= now.today && rest.search(READY_NOW) >= 0;
  const readyMade = page === "cakes" && (rest.search(READY) >= 0 || atOnce);
  let words = meant(readyMade ? rest.replace(READY, " ").replace(READY_NOW, " ") : bakedAt ? rest.replace(OUT, " ") : rest);
  // On the donuts page a dozen with no flavor is a dozen of any of them.
  if (page === "donuts" && words.length === 1 && words[0] === "dozen") words = ["donut"];
  // "Menu" and "what do you have" ask for the page they're on, and so does a day by itself.
  const browsing = words.length === 0 && !readyMade && !sizeWords && !people && !open && !photo && asked.length === 0 && BROWSING.test(rest);
  if (!readyMade && ((words.length === 0 && !browsing && theirs && !/\p{L}/u.test(rest)) || (words.length > 0 && words.every((word) => word === "fresh") && (theirs || BROWSING.test(rest))))) words = [page.slice(0, -1)];
  const sized = (item: Item) => item === custom || /12x16/.test(item.tags);
  const bySize = !!sizeWords || people > 0 || open;
  const soon = readyMade || (page === "cakes" && day?.day === now.today);
  /** A cake to take home, with no flavor said. */
  const anyCake = soon && !photo && (words.length > 0 || bySize || readyMade) && words.every((word) => kindOf(word) === "cake" || (OCCASION.has(word) && word !== "wedding" && (readyMade || /cake/i.test(rest))));
  const occasion = anyCake && words.some((word) => OCCASION.has(word));
  if (occasion) words = ["cake"];
  // "Apple pie" on Donuts is on the Cakes page, and nothing here comes close to it.
  const says = (one: Page) => wholeName(one, rest) || pages[one].items.some((item) => saysName(item, rest));
  const onAnother = !says(page) && PAGES.some((other) => other !== page && says(other));
  let hits: Hits = onAnother ? NONE : browsing ? { rows: pages[page].items, close: false } : page === "cakes" && (bySize || photo || anyCake) && words.every((word) => kindOf(word) === "cake") ? { rows: ofKind("cakes", "cake").filter(sized), close: people > 80 || (!!sizeWords && !size) } : match(page, words, rest);
  // "2 dozen mixed for the crew" and "my mom's turning 70, around 25 people" name nothing, and still ask for donuts or a cake.
  const elsewhere = () => PAGES.some((other) => other !== page && match(other, words, rest).rows.length > 0);
  if (hits.rows.length === 0 && services.length === 0 && !NOT_OURS.test(rest)) {
    if (page === "donuts" && /\b(?:dozens?|doz|box(?:es)?|assort\w*)\b/i.test(rest) && (words.every((word) => isTheme(word) || OCCASION.has(word)) || !elsewhere())) hits = { rows: pages.donuts.items, close: true };
    // Writing, a color or a birthday asks for a cake decorated to order: "congrats Marisol in gold letters".
    if (page === "cakes" && /\bcongrat\w*\b|\bhappy (?!with|to|for|about|that|if|hour|meal|and)\p{L}+|\b(?:letters|lettering)\b|\b(?:turns|turning|turned) \d{1,3}\b/iu.test(typed) && !NOT_CAKE.test(rest) && !elsewhere()) hits = { rows: [custom], close: true };
    else if (page === "cakes" && people > 0 && people <= 80 && !NOT_CAKE.test(rest) && !elsewhere()) hits = { rows: ofKind("cakes", "cake").filter(sized), close: true };
  }
  if (services.length > 0) {
    // "Do you deliver cakes" is only about the shop. "Haupia cake, delivered" is about the haupia cake too.
    const named = words.some((word) => !kindOf(word) || !PAGE_KINDS.has(kindOf(word)!)) || bySize || photo || (bakedAt && words.length > 0);
    if (!named || (hits.close && services.some(([, , onlyNamed]) => onlyNamed))) hits = NONE;
  }
  // A tiered cake is made to order, so the form for one comes first.
  if (page === "cakes" && hits.rows.length > 1 && /\btier/i.test(typed)) hits = { ...hits, rows: [custom, ...hits.rows.filter((item) => item !== custom)] };
  if (photo) hits = { rows: [custom, ...hits.rows.filter((item) => item.about && words.some((word) => !kindOf(word)))], close: false };
  if (bySize && hits.rows.some((item) => item !== custom && sized(item))) hits = { ...hits, rows: hits.rows.filter(sized) };

  if (hits.rows.length === 0 && /\b(?:no|without)\b/i.test(typed)) return { ...NOTHING, heading: CANT_TELL, only: true };
  /** Everything said from here on is about the rows that stay. */
  const keep = () => {
    if (strict) {
      const rows = onlyTheirs(hits.rows, words);
      // "Plain pan de sal only" is the pan de sal itself.
      hits = { ...hits, rows, close: hits.close && (rows.length === hits.rows.length || leftOver(rest.replace(/\b(?:plain|only)\b/gi, " "), rows)) };
    }
    if (hidden.size > 0) hits = { ...hits, rows: hits.rows.filter((item) => !hidden.has(item)) };
  };
  const strict = saysOnly(typed);
  keep();
  const wrong = day?.day !== undefined ? [] : wrongDay(hits.rows.filter((item) => saysName(item, rest, 1) || words.some((word) => tokens(item.name).includes(word))), typed, now);

  let notes = [...new Set(services.map(([, answer]) => answer(page, now, typed, hits.rows, day?.day)))];
  if (hits.unlisted) notes.push(`The menu doesn’t list ${hits.unlisted} for ${hits.rows.length === 1 ? "this" : "these"}. Ask the bakery.`);
  if (page === "cakes") {
    if (groups > 1) notes.push(`That’s ${people} people in all.`);
    if (people > 80) notes.push("The largest size serves about 60 to 80.");
    if (sizeWords && !size && (hits.rows.length > 0 || words.length === 0)) notes.push(SIZES_PRINTED);
    if (/\btier(?:s|ed)?\b/i.test(typed) && !/chiffon/i.test(typed)) notes.push("The menu calls its Ultimate cakes an “ideal choice for tiered cakes”.");
    if (/\bfillings?\b/i.test(typed)) notes.push(`Fillings: ${FILLINGS}.`);
    if (/\b(?:frostings?|icing)\b/i.test(typed)) notes.push(`Frostings: ${FROSTINGS}.`);
    if (DRESSED.test(typed)) {
      // "Chocolate cake with guava filling" is a chocolate cake. The guava cake is another one.
      const plain = tidy(rest.replace(new RegExp(DRESSED, "giu"), " "));
      const cake = meant(plain);
      const theirs = cake.some((word) => !kindOf(word)) ? match("cakes", cake, plain).rows : [];
      const from = theirs.length > 0 ? theirs : pages.cakes.items;
      const choices = from.filter((item) => /Other fillings/.test(item.about ?? ""));
      // The ones already made that way come first, then the ones built to order.
      const already = alreadyDressed(from, cake, rest);
      hits = { rows: unique([...already, ...(choices.length + already.length > 0 ? choices : theirs)]), close: true };
    }
    // The menu names no colors, so a pink cake or blue icing is made to order, after any cake they did name.
    if (IN_COLOR.test(typed) && hits.rows.length > 0 && !hits.rows.includes(custom)) {
      const flavored = words.some((word) => !kindOf(word) && !COLOR.test(word) && !isTheme(word) && !/^(?:icing|frosting|buttercream|cream|butter|writing|written|wrote)$/.test(word));
      hits = { rows: flavored ? [...hits.rows, custom] : [custom, ...hits.rows], close: true };
    }
  }
  if (page === "breads") {
    if (/\b(?:un)?sliced?\b/i.test(typed)) {
      notes.push("Crown Bakery’s home page lists sliced loaves. The menu doesn’t say which.");
      if (hits.rows.length === 0) hits = { rows: ofKind("breads", "loaves"), close: true };
    }
    const inches = INCHES.exec(typed)?.[1];
    if (inches && !hits.rows.some((item) => item.full.includes(`${inches}"`))) {
      notes.push("French rolls come in 4 and 6 in, and French bread in 12 in.");
      hits = { rows: pages.breads.items.filter((item) => /\d"/.test(item.full)), close: true };
    }
  }

  keep();
  const when = day?.day ?? (readyMade ? now.today : undefined);
  let dates: string[] = [];
  if (when !== undefined && hits.rows.length > 0) {
    // A head count points to a size, and the rule for that size is the one to say.
    const order = { size: (size ?? sizeFor(people))?.name, photo, regular, day: when, at: now };
    // "Donuts for Sunday" leaves out the ube. One they named stays, with its rule.
    if (!photo && !words.some((word) => !kindOf(word))) {
      const works = (item: Item) => !rule({ ...order, item }).limits.some(({ kind }) => kind === "too-soon" || kind === "not-made");
      // When none of them can be ready by then, they stay, with the day they can.
      const ready = hits.rows.filter(works);
      hits = { ...hits, rows: (ready.length > 0 ? ready : hits.rows).sort((a, b) => Number(!!b.days) - Number(!!a.days)) };
    }
    dates = limitLines(hits.rows, order, named);
    const chosen = size ?? sizeFor(people);
    // What's usually in the shop isn't about a cake that needs its days.
    const cakes = hits.rows.filter(sized);
    const waits = cakes.filter((item) => rule({ ...order, item }).limits.some(({ kind }) => kind === "too-soon"));
    if (page === "cakes" && when === now.today && chosen && waits.length < cakes.length) {
      const stock = chosen.stock ? chosen.stock[0]!.toLowerCase() + chosen.stock.slice(1) : "every flavor needs notice";
      notes.push(waits.length > 0 ? `Other flavors in the shop at ${chosen.name}: ${stock.replace("most flavors", "most")}.` : `In the shop at ${chosen.name}: ${stock}.`);
    }
  }
  // "Can you deliver a cake Friday" has its answer and no row, and Friday may still be a big holiday.
  if (day && hits.rows.length === 0 && services.length > 0) {
    const about = page === "cakes" ? { page } : page === "breads" ? { lead: "next" as const } : {};
    dates = limitLines([about], { size: (size ?? sizeFor(people))?.name, day: day.day, at: now }).filter((line) => /so call first\.$/.test(line) && !notes.some((note) => /so call first/.test(note)));
  }
  // A custom cake is never ready made. One for more than the shop keeps ready needs its notice.
  const fits = size ?? sizeFor(people);
  const kept = (item: Item) => !rule({ item, at: now, day: now.today, size: (fits ?? SIZES[0]!).name }).limits.some(({ kind }) => kind === "too-soon");
  let ready = "";
  if (soon && (!fits || fits.stock) && people <= 80 && !(sizeWords && !size)) {
    const flavors = hits.rows.filter((item) => item !== custom && kept(item));
    if (anyCake && flavors.length > 0) {
      ready = fits ? `In the shop at ${fits.name}: ${fits.stock![0]!.toLowerCase()}${fits.stock!.slice(1)}. Ask which are in.` : READY_MADE;
      hits = { rows: flavors, close: false };
      dates = dates.filter((line) => !/^(?:Custom|Ask about availability)/.test(line));
      notes = notes.filter((note) => !note.startsWith("In the shop"));
    } else if (!fits && hits.rows.length > 0 && hits.rows.every(isCake) && (flavors.length > 0 || hits.rows.includes(custom))) notes.push(READY_MADE);
  }
  if (browsing && page === "cakes" && /\bsizes?\b/i.test(rest)) return { ...NOTHING, heading: SIZES_PRINTED, sizes: SIZES, only: true };
  const { rows, close } = hits;
  if (regular && rows.length > 0 && !notes.includes(REGULAR)) notes.push(REGULAR);
  const understood = rows.length > 0 && !close && !ready && services.every(([words]) => words === PRICE || words === BAKED_AT) && (browsing || !leftOver((strict ? rest.replace(/\b(?:plain|only)\b/gi, " ") : rest).replace(PRICE, " ").replace(bakedAt ? OUT : "", " "), rows));
  const heading = ready ? ready : understood ? items(rows.length) : rows.length > 0 ? CLOSEST : (notes.shift() ?? (regular ? REGULAR : NO_MATCH));
  const chosen = sizeFor(people);
  const sizes = page !== "cakes" || size || !rows.some((item) => sized(item) || /^(?:Gender reveal|Rainbow) cakes$/.test(item.name)) ? [] : open || people > 80 ? SIZES : chosen ? [chosen] : ready ? SIZES.filter(({ stock }) => stock) : [];
  if (wrong.length > 0) dates = [...wrong, ...dates];
  if (ready && occasion) notes.unshift("Pick one out and they can write on it.");
  return { rows, count: understood ? rows.length : 0, close, heading, dates, notes, sizes, regular, only: services.length > 0 && rows.length === 0, missing: [] };
}

/** The one cake a flavor field or a search names, if it names one. */
export function cakeNamed(text: string): Item | undefined {
  const words = tokens(text).filter((word) => !GLUE.has(word));
  if (words.length === 0) return undefined;
  const cakes = pages.cakes.items.filter((item) => item.about);
  const typed = new Set(words.map(stem));
  const whole = cakes.filter((item) => tokens(item.name).filter((word) => word !== "cake").every((word) => typed.has(stem(word)) || fair([word], text)));
  const longest = whole.sort((a, b) => b.name.length - a.name.length)[0];
  return longest && !/^(?:Chiffon|Sponge) Cake$/.test(longest.name) ? longest : whole.length === 1 ? whole[0] : undefined;
}
