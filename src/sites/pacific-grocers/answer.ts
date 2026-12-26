import { dietRequest, saysNo } from "../../kit/diet.ts";
import { splitOrder } from "../../kit/order.ts";
import { unsureWords } from "../../kit/plain.ts";
import { fold } from "../../kit/search.ts";
import { agrees, comesIn, takeAmounts, TAKEN, type Amount } from "./amounts.ts";
import { AS_TYPED, formatList, nameOf, PUBLISHED_ITEMS, type PublishedItem } from "./data.ts";
import { asksClaim, asksContents, asksInside, FILLER, FILLER_PHRASES, isBusiness, isContext, isPlain, mayTurn, NEGATIONS, NEUTRAL, publishedFor, QUESTION, singlesOut, TOPIC_WORDS, type Said } from "./words.ts";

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
  | { kind: "closest"; items: PublishedItem[]; /** How many things they named that we show. */ asks: number; said: Said | null; also: string[] }
  /** Nothing we show, though we may have published the answer. `aside`: it's about hours, delivery or the like, not something to buy. */
  | { kind: "question"; said: Said; aside: boolean; /** What we'd have shown, had we been sure of the sentence. Only a tap brings it out. */ guess?: Answer };

// ---------- the words ----------

const BRANDS = ["armour", "arizona", "clorox"];
const VOCABULARY = (
  "armour arizona clorox treet luncheon lunch meat canned potted vienna sausage chicken original regular premium beef stew fruit punch watermelon mucho mango " +
  "tall boy juice cocktail drink beverage cold jack nicklaus golden bear lite light lemonade strawberry toilet bowl cleaner cleaning clean bleach gel rain household pork tea iced"
).split(" ");
const KNOWN = new Set(VOCABULARY);
/** Words worth forgiving a slip in. */
const NAMES = "armour arizona clorox treet luncheon potted vienna sausage chicken premium beef stew fruit punch watermelon mucho mango lemonade strawberry nicklaus golden toilet bowl cleaner cleaning bleach meat".split(" ");
/** One letter from a name, and something else entirely. */
const REAL_WORDS = new Set("posted posting carried chickens clean cleans beer beet bean beans been bear beard stem step slew stow steam steak tree trees street treats bunch munch pouch peach poach lunch ranch pinch bench fruity mangy macho pitted plotted bowel bowels boil bold gold brew cleaned clearer leaner chick chickpea sauce package golf goldfish mint vanilla premier meal melt broth bleachers beach beaches breach creating clearing steps potter manga beefy meaty punchy stewed goldens bowler toiletry chickeny".split(" "));
/** How many letters it takes before nothing else in a store starts the same way. */
const SURE: Record<string, number> = { armour: 4, arizona: 4, clorox: 4, vienna: 4, watermelon: 6, mucho: 4, lemonade: 6, sausage: 5, punch: 4, potted: 4, luncheon: 6, nicklaus: 5, beverage: 5 };
const PACKAGE_WORDS = ["pack", "packs", "cans", "can", "bottle", "bottles", "case", "cases", "gallon", "ounce", "count", "pound"];
/** Nobody stops here, so these wait for the next word. */
const HANGING = new Set(["toilet", "fruit", "golden", "canned", "premium", "original", "regular", "tall", "jack", "rain", "household", "cold", "lite", "light", "clean", "cleaning", "bowl", "boy", "lunch"]);

function single(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (/(?:o|ch|sh|x)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word;
}
/** Too short to guess from its letters. */
const SHORT = new Map([["stu", "stew"], ["stoo", "stew"], ["juce", "juice"], ["mangoe", "mango"], ["ice", "iced"], ["teas", "tea"]]);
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
  const thing = String.raw`((?:(?!\s(?:and |but |then |we |i |please )*(?:send|need|want|just|only|give|get|bring|add|order|but|instead)\b)[^,;.\n()])+)`;
  const ways = [
    // "hold the clorox, send treet", "86 treet", "already have clorox". Not "hold 5 cases til Monday" or "86 cases".
    new RegExp(String.raw`\b(?:hold(?:ing)?(?: off on)?|86(?:['’]?d)?|already (?:have|got|stock)|stop(?: sending)?)\s+(?:the |all |my |our |any |enough |plenty of )?(?!\d(?!${A_SIZE})|on\b|off\b|cases?\b|cans\b|bottles\b|packs?\b|the\b)(?![^,;.\n]*\b(?:un)?til(?:l)?\b|[^,;.\n]*\bfor\b)${thing}`, "dgi"),
    // "treet less the potted meat", "we're good on treet, need vienna"
    new RegExp(String.raw`\b(?:less(?! than| sugar| salt| sodium| fat)|(?:good|set|fine|stocked|ok|okay) on)\s+(?:the |all |any )?(?!\d(?!${A_SIZE})|the\b)${thing}`, "dgi"),
    /\b(?:leave|leaving|keep|keeping|take|taking|cut|cutting)\s+(?:out|off)\s+([^,;.\n]+)/dgi, /\b(?:leave|leaving|keep|keeping)\s+(?!out\b|off\b)([^,;.\n]{2,60}?)\s+(?:out|off)\b/dgi, /([\p{L}]+)-free\b/dgiu,
  ];
  return ways.flatMap((way) => [...line.matchAll(way)].flatMap((found) => (found.indices?.[1] ? [{ thing: found.indices[1] as [number, number], all: found.indices[0] as [number, number] }] : [])));
}
/** "No treet left", "we don't have any stew left": the shelf's empty, and they want it back. */
const RUN_OUT = /\b(?:no|not|don['’]?t|haven['’]?t|do not)\b(?=[^,;.\n]{1,40}\bleft\b(?! (?:off|out)\b))/gi;
/** "Treet is out", with nothing else said. After a comma it could mean leave it out. */
const IS_OUT = /^([^,;.\n]+\b(?:is|are|all)) out[.!\s]*$/i;
/** Ways to pass on something that have no "no" in them. */
const PASSING = /\b(?:hold(?:ing)? off|off (?:limits|(?:the|our|my) (?:table|list|menu|order))|(?:steer|stay|keep)(?:ing)? (?:clear|away)|pass(?:ing)? on|(?:i['’]?m|we['’]?re|am|are) (?:so )?(?:over|done with|sick of|tired of)|had enough|scratch|scrap|cancel|drop the|lose the|forget (?:about )?the|quit (?:the|sending)|stop (?:the|sending)|get rid of|can live without|too (?:big|small|large|heavy|sweet|salty|expensive|pricey))\b/i;
/**
 * "Armour, zero interest in stew": a group, then one of its own, with words between them we can't place. They may want
 * that one or be ruling it out, and no list of phrases covers every way to say so.
 */
function oneOfThose(tokens: Token[], named: Named[]): boolean {
  if (!tokens.some((t) => t.role === "unknown" || (t.role === "context" && !singlesOut(t.words[0], t.typed)))) return false;
  const loose = tokens.filter((t, i) => t.role === "known" && !named.some((run) => i >= run.from && i <= run.to));
  // "Canned meats, forget the treet". Not "does the watermelon have real juice".
  const kind = tokens.findIndex((t) => t === loose[0]) < Math.min(...named.map((run) => run.from)) ? itemsFor(new Set(loose.flatMap((t) => t.words))) : [];
  const groups = [...named.map((run) => run.items), kind].filter((items) => items.length > 1);
  const parts = [...named.map((run) => run.items), ...loose.map((t) => PUBLISHED_ITEMS.filter((item) => fold(item.name).split(" ").includes(t.words[0] ?? "")))];
  return groups.some((group) => parts.some((part) => part.length > 0 && part.length < group.length && part.every((item) => group.includes(item))));
}
/** "Treet 5, stew 0": none of those. */
const NONE = /(?:^|[\s=:(x])0(?=$|[\s,;)]|cs\b|cases?\b)/i;
/** "Is delivery free" is about the price. */
const FREE_DELIVERY = /\b(deliver\w*(?:\s+\S+){0,2}?)\s+free\b(?!\s+(?:of|from)\b)/gi;
/**
 * True when they say "no" to something and we can't name every bit of it. Each "no" we did read, with one of our own words
 * after it and nothing strange, is taken out first. If the kit still hears a "no" in what's left, nothing goes on the shelf.
 */
function unreadNo(line: string, tokens: Token[]): boolean {
  const left = withoutRead(line, tokens).replace(/^((?:is|are|was|were|has|have|did)\b[^,;]*)\bdiscontinued\b/i, "$1");
  return PASSING.test(left) || NONE.test(left) || saysNo(left.replace(FREE_DELIVERY, "$1").replace(RUN_OUT, "").replace(IS_OUT, "$1"), PRINTED);
}
/** The line without each "no" we did read, and what it ruled out. */
function withoutRead(line: string, tokens: Token[]): string {
  let left = line;
  const drop = (from: number, to: number) => (left = left.slice(0, from) + " ".repeat(to - from) + left.slice(to));
  const named = (refused: Token[]) => refused.some((t) => t.role === "known" || refusedSize(t)) && !refused.some((t) => t.role === "unknown");
  for (const { thing, all } of ruledOut(line)) if (named(tokens.filter((t) => t.start >= thing[0] && t.end <= thing[1]))) drop(all[0] - (/\bbut\s+$/i.exec(line.slice(0, all[0]))?.[0].length ?? 0), all[1]);
  for (const [i, token] of tokens.entries()) {
    if (token.refused || !(NEGATIONS.has(token.words[0] ?? "") || token.words[0] === "but")) continue;
    let to = i + 1;
    while (tokens[to]?.refused || (tokens[to]?.role === "break" && tokens[to + 1]?.refused)) to++;
    // "Armour, but not the vienna": the "but" goes with what follows it.
    const from = tokens[i - 1]?.words[0] === "but" ? tokens[i - 1] : token;
    if (named(tokens.slice(i + 1, to))) drop(from?.start ?? token.start, tokens[to - 1]?.end ?? token.end);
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
  const rest = PLAIN_ASKING.reduce((left, way) => left.replace(way, (_, ...parts) => (typeof parts[0] === "string" ? parts[0] : " ")), withoutRead(line, tokens));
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
  // "Treet, ugh" isn't a second item.
  const [groan] = /(?<=[,.;:!?…-]\s*)(?:u+gh+|ew+|yu+ck+|bleh|blah|meh|yikes|ha+|as if|good one)(?=\s*(?:[,.;!?…]|$))/i.exec(line) ?? [];
  if (groan) return [groan];
  const long = /\S{40,}/.exec(rest);
  if (long) return [long[0]];
  // Read as one of our names, run together or misspelled.
  const read = new Set(tokens.filter((t) => t.role === "known").flatMap((t) => fold(t.typed).split(" ")));
  // "Does treet have a pull tab" is answered with "We can't tell", whatever it asks after.
  for (const word of insideOf(line) ?? []) read.add(word);
  return unsureWords(asked, (word) => KNOWN.has(word) || read.has(word) || OURS.has(word) || FOR_WHOM.has(word) || isPlain(word), splitOrder(asked, { names: PRINTED }), (part) => namedIn(tokensOf(part)).length > 0);
}
/** What we publish about ourselves, how people ask what's in something, and two everyday kinds of rice. None of these can turn a sentence around. */
const OURS = new Set("pacific grocers export exports exporting freight cargo sea air contain contains containing til everything something yo jasmine calrose".split(" "));
/** The start of an order, or of a question about one. */
const ORDERS = /^\s*(?:(?:and|so|ok|okay|pls|please|just|i|we|u|you|can|could|would|may|hi|hey)\s+)*(?:\d|(?:a|half a|one|two|three|four|five|six|ten) (?:case|cases|cs|pallet|dozen)|need|want|wanna|get|got any|any|order|looking for|send|bring|add|have any|do (?:you|u)|does|price|how (?:much|many)|lemme get|gimme)\b/i;
/** "For the trash" and "for nobody" are no one's order. */
const NOWHERE = new Set("nobody noone none now others other trash garbage bin dump birds dogs rats pigs landfill us me reasons reason rash heartburn allergy allergies good".split(" "));
/** Who it's for, what for, and how it gets there: the things a buyer on an island names beside an item. Things and places only, never a word for what they think of it. */
const FOR_WHOM = new Set(
  ("typhoon typhoons hurricane storm supplies supply stocking kit kits emergency shipment shipments shipping expiration expiry program programs project sari station stations apartment apartments condo condos villa villas barracks dorm dorms golf course courses football soccer softball baseball basketball volleyball league camping camp camps hike hiking race marathon " +
    "airport airline airlines cruise tour tours bus buses van dive diving jobsite construction site sites worksite clubhouse pavilion park parks library museum temple mosque chapel convent parish nursing care center centers centre camper luau memorial retreat seminar training workshop orientation ceremony parade inauguration homecoming prom exam exams semester " +
    "household cleaning crew shift night breakroom pantry shelf shelves aisle display dock forklift trailer reefer hospital ward caregiver senior seniors veterans troops soldiers sailors airmen students teachers nurses guard guards fishermen divers surfers players neighbors coworkers cousin cousins auntie uncle nana tata mama papa grandma grandpa mother father mom dad wife husband son daughter brother sister " +
    "commissary exchange px bx nex karaoke tenant tenants landlord renters rate rates box boxes lanai backyard garage office teachers lounge gate area loading hardware mall flyer flyers asked asks").split(" "),
);
/** Whole ways of asking with a word in them that means something else in other company. The first group, where there is one, stays. */
const PLAIN_ASKING = [
  /^((?:we(?:['’]re)? |i(?:['’]m)? )?(?:(?:ran |run |running )?(?:out of|low on)|need)\b[^,;.\n]*) again\b/gi,
  /\b(?:running low on|running low|low on|ran out of|run out of|running out of|(?:are|were|we['’]?re|is|i['’]?m|all|almost|nearly|just|totally|completely) out of|^\s*out of)\b/gi,
  /\banything (?:from|by|in|with)\b/gi,
  /\blet (?:me|us) know (?:when|if|how|what)\b|\bhow long (?:do|does|can|will) (?:you|it|they|we|i) (?:keep|last)\b|\bgas stations?\b|\bput (?:me|us) down for\b|\bstanding orders?\b|\bhoping (?:to get|for)\b|\bplace an? order\b|\bsorry (?:to (?:bug|bother|text|ask)(?: you)?|for the late (?:text|message|notice))\b|\b(?:swing|swinging|running|run|stop|stopping|pass|passing) by\b|\brunning (?:to|late)\b|\bwhat['’]?s the ticket\b|\bsqueeze (?:in|me in|us in)\b|\b(?:is|are) turning(?= \d)|\bheads up\b|\bin a bit\b|\bjust checking\b|\bhook (?:me|us) up with\b|\bcar ?wash\b|\bdrop (?:off )?(?=\d)|\bsaw (?:you(?:r|rs)?|ur) (?:ad|ads|post|posts|flyer|booth|promo)\b|\b(?:ad|ads) for\b|\bwe can use\b|\bany chance (?=(?:you|u|ya|yall|we|i) (?:have|got|can|could|get|carry|sell)\b)|\bset aside(?= \d)|\b(?:still )?waiting (?:on|for)\b|\bcrazy (?:about|for)\b|\bran thru\b|\bco-?op\b|\bhold on\b(?= (?:let|a sec|one sec))|\bleaving (?=(?:on |this |next )?(?:mon|tues|wednes|thurs|fri|satur|sun)day\b|today|tomorrow|tonight)|\bright (?:number|place|office|person) (?:for|to)\b|\blookin\b|\blooking for a\b|\bdo (?:you|u|ya|yall|you guys) still(?= (?:have|got|carry|sell|stock)\b)|\bwhatever(?= [^,;.\n]{0,30}\byou have\b)/gi,
  // "Hey, it's Rose from the corner store"
  /\b(?:it['’]?s|this is|i['’]?m|its me)\s+[\p{L}'’]+(?=\s+(?:from|at|with|over at|again|here)\b)/giu,
  /\bplace an? order\b|\bchecking on\b|\bwondering (?:about|if)\b|\bi heard you (?:carry|have|sell)\b|\bgo through(?= \d)/gi,
  // "Do the Armour cans have pull tops", "does treet need refrigeration": a question about it, whatever it asks after.
  new RegExp(String.raw`^\s*(?:do|does|is|are|will|can)\s+(?:the |your |those |these )?(?:${VOCABULARY.join("|")})\b[^,;.\n]{0,40}?\s(?:have|need|come|require|include)\b(?! to\b| no\b|[^,;.\n]*\b(?:refunds?|returns?|exchange)\b)[^,;.\n]*\??\s*$`, "gi"),
  /\b(?:no|not|don['’]?t|haven['’]?t|do not)\b( [^,;.\n]{1,40}?) left\b(?! (?:off|out)\b)/gi,
  /\b(?:have|got)( [^,;.\n]{1,40}?) left\b(?=\s*(?:$|[?,;.\n]))/gi,
  /\bhold(?= \d+ (?:cases?|cs|cans|bottles|packs?|pallets?)\b)/gi,
  /^((?:is|are|was|were|has|have|did)\b[^,;]*)\bdiscontinued\b/gi,
  IS_OUT,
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
  slipped?: boolean;
}

function bareSize(typed: string): Amount | undefined {
  const n = Number(/^(\d{1,2})(?:['’]?s)?$/.exec(typed)?.[1]);
  return ([{ kind: "size", n, unit: "oz" }, { kind: "pack", n }] satisfies Amount[]).find((amount) => PUBLISHED_ITEMS.some((item) => agrees(item, amount)));
}
const wantedAmount = (token: Token) => (token.amount && !token.refused ? [token.amount] : []);

function tokensOf(line: string): Token[] {
  const { found, rest } = takeAmounts(line);
  const tokens: Token[] = found.map(({ amount, start, end }) => ({ role: "amount", start, end, words: [], typed: line.slice(start, end), amount }));
  const pieces = new RegExp(`w/o?(?=\\s)|[,;&+/\\n]|[.?!](?=\\s)|[^\\s${TAKEN},;&+/?!:()"“”–—-]+`, "gi");
  let before: Token | undefined;
  for (const { 0: typed, index: start } of rest.matchAll(pieces)) {
    const token: Token = { role: /^[,;&+/\n.?!]$/.test(typed) ? "break" : "unknown", start, end: start + typed.length, typed, words: [] };
    const word = token.role === "unknown" ? fold(typed) : "";
    if (word) token.words = [word];
    // "water melon"
    const joined = single(`${before?.words[0] ?? ""}${word}`);
    if (word && before?.words[0] && /^[\s-]*$/.test(line.slice(before.end, start)) && KNOWN.has(joined) && !(KNOWN.has(before.words[0]) && KNOWN.has(word))) {
      Object.assign(before, { role: "known", words: [joined], end: token.end, typed: line.slice(before.start, token.end) });
      before = undefined;
      continue;
    }
    tokens.push(token);
    before = token;
  }
  tokens.sort((a, b) => a.start - b.start);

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
  // Four letters are too few to guess from alone.
  const sure = tokens.some((t) => t.role === "known" && !(t.slipped && t.typed.length === 4));
  for (const token of tokens) if (token.slipped && token.typed.length === 4 && !sure) Object.assign(token, { role: "unknown", words: [fold(token.typed)], slipped: false });
  // "no chicken, only original", "anything but treet": what they rule out isn't what they're looking for.
  // "not sure if you have treet" and "no. 10 can" rule nothing out.
  let refusing = false;
  const out = ruledOut(line);
  const empty = new Set([...line.matchAll(RUN_OUT)].map((found) => found.index));
  for (const [i, token] of tokens.entries()) {
    if (out.some(({ thing: [from, to] }) => token.start >= from && token.end <= to)) token.refused = true;
    const [word = ""] = token.words;
    const but = word === "but" && /^(?:any|every)(?:thing)?$|^all$/.test(tokens[i - 1]?.words[0] ?? "");
    if (but || (NEGATIONS.has(word) && !token.typed.endsWith(".") && !empty.has(token.start))) refusing = true;
    else if (crossed(tokens, i)) refusing = true;
    // "Arizona, no 20s": the number on one of our packages, with the ounces left off.
    else if (refusing && !token.amount && bareSize(token.typed)) Object.assign(token, { role: "amount", words: [], refused: true, amount: bareSize(token.typed) });
    else if (token.role === "break" ? !JOINS.test(token.typed) && !listsOn(tokens, i) : token.role === "context" || word === "have" || word === "has" || word === "got") refusing = false;
    else if (refusing) token.refused = true;
  }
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

function roleOf(word: string, last: boolean): Partial<Token> {
  // A price, a range, a date: kept as typed, and never part of a name.
  if (/^x?\d|^x$/.test(word)) return { role: "context" };
  if (FILLER.has(word)) return { role: "filler" };
  const plain = knownAs(word);
  if (plain) return { role: "known", words: [plain], slipped: SHORT.has(word) && word !== "ice" && word !== "teas" };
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
  "armour-potted-meat": { may: "armour potted meat canned", is: (has) => has("potted") },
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
const isMeat = (words: ReadonlySet<string>) => words.size === 2 && words.has("armour") && (words.has("chicken") || words.has("beef"));
const DRINKS = new Set("drink beverage juice fruit cocktail cold tall boy".split(" "));
/** Only the kind of thing: "beverages", "canned meats". Inside a longer request it doesn't name our four drinks. */
const isKind = (words: ReadonlySet<string>) => [...words].every((word) => DRINKS.has(word) || word === "canned" || word === "meat") && !(words.has("tall") && words.has("boy"));

function itemsFor(words: ReadonlySet<string>): PublishedItem[] {
  if (words.size === 0) return [];
  const has = (word: string) => words.has(word);
  const matching = PUBLISHED_ITEMS.filter((item) => {
    const line = LINES[item.id];
    return line && [...words].every((w) => line.may.split(" ").includes(w)) && line.is(has);
  });
  if (matching.length > 0) return matching;
  if (isBleach(words)) return PUBLISHED_ITEMS.filter((item) => item.brand === "Clorox");
  // A whole brand, or the kind of thing it makes: "Armour", "canned meats", "cold drinks".
  const brand = BRANDS.find(has);
  const others = [...words].filter((w) => w !== brand);
  const all = (name: string) => PUBLISHED_ITEMS.filter((item) => item.brand.toLowerCase() === name);
  if (others.length === 0) return brand ? all(brand) : [];
  if ((!brand || brand === "armour") && has("meat") && (has("canned") || brand) && others.every((w) => w === "meat" || w === "canned")) return all("armour");
  if (brand === "armour" && others.length === 1 && (has("chicken") || has("beef"))) return all("armour").filter((item) => fold(item.name).split(" ").includes(others[0] ?? ""));
  // Their own ad calls the bottles "AriZona Tea Tall Boy". What's in them is juice cocktail and lemonade, so it's only the closest.
  if (brand === "arizona" && has("tea")) return others.every((w) => DRINKS.has(w) || w === "tea" || w === "iced") ? all("arizona") : [];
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
  let words = new Set<string>();
  let sizes: Token[] = [];
  const close = () => {
    const brand = PUBLISHED_ITEMS.filter((item) => words.has(item.brand.toLowerCase()));
    const rest = [...words].filter((word) => !BRANDS.includes(word));
    const exact = rest.join() === "meat" ? itemsFor(new Set(["armour", "meat"])) : itemsFor(words);
    const loose = PUBLISHED_ITEMS.filter((item) => rest.some((word) => fold(item.name).split(" ").includes(word)));
    const spoken = rest.length === 0 ? brand : exact.length > 0 ? exact : [...brand, ...loose];
    const packed = (words.size > 0 ? spoken : PUBLISHED_ITEMS).filter((item) => sizes.some((size) => packedAs(item, size)));
    // "No 20 oz mango" is that one bottle. A size none of them comes in takes all of what they named.
    for (const item of packed.length > 0 ? packed : spoken) out.add(item);
    words = new Set();
    sizes = [];
  };
  for (const token of tokens) {
    if (refusedSize(token)) sizes.push(token);
    else if (token.refused && token.role === "known") token.words.forEach((word) => words.add(word));
    else if (!token.refused || token.role === "break") close();
  }
  close();
  return out;
}

/** One thing they named, where it stands in the line. */
export interface Named {
  from: number;
  to: number;
  words: Set<string>;
  items: PublishedItem[];
  /** The nearest thing we show to what they named, and not that thing: "bleach", "strawberries". */
  near?: boolean;
}

/** Said twice, these are two things: "vienna sausage chicken vienna". */
const NAMING = new Set([...BRANDS, "vienna", "treet", "potted", "stew", "punch", "watermelon", "mango", "lemonade", "toilet"]);

/** Finds each thing they named, longest name first, so "treet vienna potted meat" is three. */
function namedIn(tokens: Token[]): Named[] {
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
    const line = said(before).length > 0 ? said(before) : words.every((word) => word === "original" || word === "regular") ? said(after) : [];
    const items = tokens[i - 1]?.role !== "known" && line.length > 0 ? itemsFor(new Set([...line, ...words])) : [];
    if (items.length > 0) found.push({ from: i, to, words: new Set([...line, ...words]), items });
    i = to;
  }
  // A word we don't know right beside the name makes it something else: "beef stew mix", "Lysol toilet bowl cleaner".
  const strange = (i: number) => (tokens[i]?.role === "unknown" && !tokens[i]?.half) || (tokens[i]?.role === "known" && !taken(i));
  // "Can I preorder treet": straight after "I" or "you" it's something to do, not part of the name. `unsure` still has to know what.
  const doing = (i: number) => tokens[i]?.role === "unknown" && /^(?:i|we|you|u|yall)$/i.test(tokens[i - 1]?.typed ?? "");
  const runs = found.filter((run) => (!strange(run.from - 1) || doing(run.from - 1)) && !strange(run.to + 1)).sort((a, b) => a.from - b.from);

  // In a list, only an amount right beside a name is about it.
  const beside = (run: Named) => (runs.length > 1 ? tokens.slice(Math.max(0, run.from - 1), run.to + 2) : tokens).flatMap(wantedAmount);
  const refused = refusedIn(tokens);
  return runs.flatMap((run) => {
    const amounts = beside(run);
    // Ten pounds of mango is fruit, not juice.
    if (amounts.some((a) => a.unit === "lb") && run.items.every((item) => item.category === "Beverages")) return [];
    // "Clorox" could be a gallon of bleach, and "Clorox 2" is another product. Only its own size, or no size, brings out the toilet bowl cleaner.
    if (((run.words.size === 1 && run.words.has("clorox")) || isBleach(run.words)) && (tokens[run.to + 1]?.typed === "2" || !run.items.every((item) => amounts.every((a) => agrees(item, a))))) return [];
    // "vienna, no chicken", and nothing at all for "toilet bowl cleaner without bleach".
    if (isKind(run.words) && tokens.some((t, i) => (i < run.from || i > run.to) && (t.role === "unknown" || t.role === "context" || t.role === "known"))) return [];
    const kept = run.items.filter((item) => !refused.has(item));
    const fresh = run.words.size === 1 && tokens[run.from]?.typed.toLowerCase() === "strawberries";
    return kept.length > 0 ? [{ ...run, items: kept, near: fresh || isBleach(run.words) || isMeat(run.words) || run.words.has("tea") }] : [];
  });
}

// ---------- the request ----------

export interface Request {
  typed: string;
  named: Named[];
  /** There's something in it besides "do you have". */
  says: boolean;
  /** Every word belongs to an item, is its size, a plain count, or filler. */
  whole: boolean;
  tokens: Token[];
}

let latest: Request | undefined;
export function requestIn(raw: string): Request {
  const typed = raw.trim();
  if (latest?.typed === typed) return latest;
  const tokens = tokensOf(typed);
  const named = namedIn(tokens);
  const inside = (i: number) => named.some((run) => i >= run.from && i <= run.to);
  const whole = named.length > 0 && !named.some((run) => run.near) && tokens.every((t, i) => inside(i) || t.role === "filler" || t.role === "break" || t.role === "neutral" || (t.amount !== undefined && named.some((run) => run.items.some((item) => t.amount && agrees(item, t.amount)))));
  latest = { typed, named, says: tokens.some((t) => t.role !== "filler" && t.role !== "break"), whole, tokens };
  return latest;
}
/** They ruled something out, whether or not we could read what. */
export function rulesOut(typed: string): boolean {
  const { tokens, named } = requestIn(typed);
  const diet = dietRequest(typed, { names: PRINTED, isFood: (word) => FRUIT.has(word) });
  return (diet !== null && diet.kind !== "contents") || asksClaim(typed) || tokens.some((t) => t.refused) || unreadNo(typed, tokens) || oneOfThose(tokens, named) || unsure(typed.trim(), tokens).length > 0;
}
/** It's about hours, delivery, an address or the like, so an offer to ask the price would miss the point. */
export const isAside = (answer: Answer) => (answer.kind === "question" ? answer.aside : answer.kind === "closest" && answer.said !== null && answer.said !== CANT_TELL);
export const isQuestion = (typed: string) => QUESTION.test(typed) || /\?\s*$/.test(typed);

const CANT_TELL: Said = { lead: "We can’t tell from here. Ask us.", more: "" };
/** They named something we show, and something it shouldn't be or have in it. */
const LEAVE_OUT: Said = { lead: "We can’t tell from here.", more: "Tell us what to leave out and we’ll check." };
const FRUIT = new Set("mango watermelon strawberry lemon lemonade grape cherry fruit".split(" "));
/** A food in the name of something we show. */
const isOurs = (word: string) => FRUIT.has(word) || word === "beef" || word === "chicken";
/** "No watermellon" is read as a food to avoid, as "no watermelon" is: another item could have it inside. */
const refusedFood = (token: Token) => token.refused === true && token.slipped === true && token.words.some((word) => isOurs(word) || word === "pork");
const PRINTED = [...BRANDS, ...PUBLISHED_ITEMS.flatMap((item) => [item.name, item.short])];

/** `rested`: they've stopped for a good while, or pressed the button, so what's there is all of it. */
export function answerTo(typed: string, rested = false): Answer {
  const guess = guessFor(typed, rested);
  if (!("items" in guess)) return guess;
  const words = unsure(typed.trim(), requestIn(typed).tokens);
  if (words.length === 0) return guess;
  // The word they're in the middle of isn't a strange one yet.
  if (!rested && words.length === 1 && fold(typed).endsWith(words[0] ?? "") && /[\p{L}\p{N}]$/u.test(typed)) return { kind: "writing", likely: [] };
  return { kind: "question", said: MISREAD, aside: true, guess };
}
function guessFor(typed: string, rested: boolean): Answer {
  const { says, whole, tokens, ...request } = requestIn(typed);
  let { named } = request;
  const last = tokens[tokens.length - 1];
  const unfinished = (): Answer => ({ kind: "writing", likely: likelyFor(tokens) });
  // Characters we don't read ("米", "🍚", "!!!") won't turn into one of our items, so there's nothing to wait for.
  if (typed.trim() && !/[\p{Script=Latin}\p{N}]/u.test(typed)) return /[\p{L}\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(typed) ? { kind: "question", said: NOT_SHOWN, aside: false } : { kind: "question", said: SAY_MORE, aside: true };
  if (!says) return typed.trim() && rested ? { kind: "question", said: SAY_MORE, aside: true } : unfinished();
  if (/\bof$/i.test(typed) && !rested) return unfinished();
  if (fold(typed).length < 3) return rested ? { kind: "question", said: NOT_SHOWN, aside: false } : unfinished();
  const diet = dietRequest(typed, { names: PRINTED, isFood: (word) => FRUIT.has(word) });
  // "No red 40" ends in a number and is all of it.
  const turnedDown = (diet !== null && diet.kind !== "contents") || asksClaim(typed);
  if (!rested && tokens.length < 7 && last) {
    if (last.half || (!turnedDown && /(?:^|[\s#/x$@])\d[\d./]*$/i.test(typed))) return unfinished();
    if (named.length === 0 && last.role === "known" && HANGING.has(last.words[0] ?? "") && tokens.every((t) => t.role === "known" || t.role === "filler")) return unfinished();
  }

  // The last check: any "no" we can't read, and nothing is shown at all.
  const unread = unreadNo(typed, tokens) || oneOfThose(tokens, named);
  /** Something in it is still wanted, besides what they rule out. */
  const wants = tokens.some((t) => !t.refused && (t.role === "known" || t.role === "unknown"));
  if ((diet && diet.kind !== "contents") || asksClaim(typed) || tokens.some(refusedFood)) return { kind: "question", said: named.length > 0 && !asksClaim(typed) && (!diet || (diet.kind === "avoid" && diet.foods.every(isOurs))) && !/allerg|alerg|intoleran/i.test(typed) ? LEAVE_OUT : CANT_TELL, aside: !wants };
  // "Armour, no 5.5 oz": we never print what those cans weigh, so any of them could be it.
  const unweighed = tokens.some((t) => t.refused && t.amount?.kind === "size" && !PUBLISHED_ITEMS.some((item) => packedAs(item, t))) && named.some((run) => run.items.some((item) => !/oz/.test(item.unitShown)));
  if ((unread || unweighed) && named.length > 0) return { kind: "question", said: LEAVE_OUT, aside: !wants };
  const inside = insideOf(typed);
  const unprinted = diet !== null || asksContents(typed) || inside !== null;
  // "Does it contain peanuts" is about one item. It's never answered with four, or with the food itself.
  if (unprinted) named = named.filter((run) => run.items.length <= 2 && !run.items.some((item) => diet?.foods.some((food) => fold(item.name).split(" ").includes(food)) || (inside !== null && fold(item.name).split(" ").some((word) => inside.includes(word) && !DRINKS.has(word)))));

  const words = tokens.filter((t) => t.role !== "amount" && t.role !== "filler").flatMap((t) => t.words);
  const known = new Set(named.flatMap((run) => tokens.slice(run.from, run.to + 1).flatMap((t) => t.words)));
  const said = unprinted ? CANT_TELL : publishedFor(words, typed, (word) => known.has(word) || NEUTRAL.has(word));

  if (named.length === 0) {
    if (said) return { kind: "question", said, aside: !unprinted };
    // Nothing but a size: "6-pack", "20 fl oz".
    const [size, ...more] = tokens.flatMap(wantedAmount);
    const sized = !unread && size && size.kind !== "count" && more.length === 0 && tokens.every((t) => t.role === "amount" || t.role === "filler" || t.role === "neutral") ? PUBLISHED_ITEMS.filter((item) => agrees(item, size)) : [];
    if (sized.length > 0) return sized.length > 1 ? { kind: "many", items: sized, asks: 1, also: [] } : { kind: "found", items: sized };
    if (!wants && tokens.some((t) => t.refused)) return { kind: "question", said: CANT_TELL, aside: true };
    const strange = tokens.some((t) => t.role === "unknown" || (t.role === "known" && !t.refused));
    const aside = isBusiness(words, typed, strange);
    return { kind: "question", said: aside ? NO_ANSWER : unread ? CANT_TELL : NOT_SHOWN, aside };
  }

  // With one thing named, a size picks among its items: "arizona 20 oz" is three of the four.
  const amounts = tokens.flatMap(wantedAmount);
  const [only, ...others] = named;
  const fit = only && others.length === 0 ? only.items.filter((item) => amounts.every((amount) => agrees(item, amount))) : [];
  const items = fit.length > 0 ? fit : PUBLISHED_ITEMS.filter((item) => named.some((run) => run.items.includes(item)));
  if (!whole || said || (others.length === 0 && fit.length === 0)) return { kind: "closest", items, asks: named.length, said, also: alsoIn(typed, tokens, named) };
  return items.length > 1 ? { kind: "many", items, asks: named.length, also: [] } : { kind: "found", items };
}
const MISREAD: Said = { lead: "We may have read that wrong, so we haven’t guessed.", more: "", ask: "Ask my question" };
/** The answer as it stands on the page: our guess, once they've tapped to see it for these same words. */
export const opened = (answer: Answer, open: boolean): Answer => (open && answer.kind === "question" && answer.guess ? answer.guess : answer);
const NOT_SHOWN: Said = { lead: "Only eleven of our 5,000+ products are shown here.", more: "Ask us about it." };
const NO_ANSWER: Said = { lead: "We don’t have that answer here.", more: "Ask us." };
const SAY_MORE: Said = { lead: "Write the item you need.", more: "" };

/** The parts of a whole order that nothing here answers, by their product words: "2 cases eggs" is "eggs". None goes missing without a mention. */
function alsoIn(typed: string, tokens: Token[], named: Named[]): string[] {
  const also: string[] = [];
  const refused = refusedIn(tokens);
  const turned = ruledOut(typed);
  let from = 0;
  for (const part of splitOrder(typed, { names: PRINTED })) {
    // An amount moved in from the next piece ("rice, 20 bags") isn't at the same place in the line.
    let text = part;
    while (text.includes(", ") && !typed.includes(text, from)) text = text.slice(0, text.lastIndexOf(", "));
    const start = typed.indexOf(text, from);
    if (start < 0) continue;
    from = start + text.length;
    const within = tokens.flatMap((token, i) => (token.start >= start && token.end <= from ? [{ token, i }] : []));
    if (within.some(({ i }) => named.some((run) => i >= run.from && i <= run.to))) continue;
    const goods = within.filter(({ token }) => !token.refused && !turned.some(({ all }) => token.start >= all[0] && token.end <= all[1]) && (token.role === "unknown" || token.role === "known" || (/\p{L}/u.test(token.typed) && !fold(token.typed)))).map(({ token }) => token);
    const [first] = goods;
    // One of ours is on the shelf or it isn't. It's never listed as something we haven't got here.
    if (goods.length > 0 && goods.every((token) => token.role === "known") && itemsFor(new Set(goods.flatMap((token) => token.words))).some((item) => !refused.has(item))) continue;
    if (first) also.push(/^(?:i|i['’]m|we|we['’]re|my|our|it|this|that)\b(?! (?:need|want|would|also))/i.test(text) ? text : typed.slice(first.start, goods[goods.length - 1]?.end).replace(/\s+/g, " "));
  }
  return also;
}
export const alsoSaid = (answer: Answer) => ("also" in answer && answer.also.length > 0 ? `Also in your question: ${answer.also.join(", ")}.` : "");

/** How an item stands to what they wrote: whether it's only near it, and our size when theirs is another. */
export function gapTo(typed: string, item: PublishedItem): { near: boolean; size: string } {
  const { tokens, named } = requestIn(typed);
  const run = named.find((each) => each.items.includes(item));
  if (!run) return { near: false, size: "" };
  // Their size is the one beside the name, up to the next item in the list.
  const others = named.length > 1 || tokens.some((token) => token.role === "unknown");
  const breaks = tokens.flatMap((token, i) => (token.role === "break" ? [i] : []));
  const before = breaks.filter((i) => i < run.from).pop() ?? -1;
  let after = breaks.find((i) => i > run.to) ?? tokens.length;
  if (!tokens.slice(after + 1, breaks.find((i) => i > after)).some((token) => token.role === "known" || token.role === "unknown")) after = breaks.find((i) => i > after) ?? tokens.length;
  const sizes = (others ? tokens.slice(before + 1, after) : tokens).flatMap(({ amount, refused }) => (amount && !refused && amount.kind === (item.unitShown.endsWith("pack") ? "pack" : "size") ? [amount] : []));
  return { near: run.near ?? false, size: sizes.length > 0 && !sizes.some((amount) => agrees(item, amount)) ? item.unitShown.replace(/ (?:can|bottle)$/, "") : "" };
}

/** What they've written since no longer sounds like the item they picked: they turned it down, or named something else. */
export function movedOn(text: string, id: string): boolean {
  const { tokens, named } = requestIn(text);
  if ([...refusedIn(tokens)].some((item) => item.id === id)) return true;
  const goods = tokens.filter((token) => !token.refused && (token.role === "known" || (token.role === "unknown" && !token.half)));
  return goods.length > 0 && !named.some((run) => run.items.some((item) => item.id === id)) && !itemsFor(new Set(goods.flatMap((token) => token.words))).some((item) => item.id === id);
}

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
  return justNamed(typed) && !(answer.kind === "question" && (answer.said === CANT_TELL || answer.said === LEAVE_OUT)) ? `Ask about ${typed.trim().replace(/\s+/g, " ")}` : "Ask about my whole request";
}

export interface Words {
  /** Said just ahead of the names: "We’ve featured". */
  before: string;
  /** An item's name, or a short answer. It's set large. */
  lead: string;
  more: string;
}
/** Everything the tag says under the line, the same on both pages. */
export function wordsFor(answer: Answer): Words {
  const say = (lead: string, more: string, before = ""): Words => ({ before, lead, more });
  if (answer.kind === "found" && answer.items[0]) return say(nameOf(answer.items[0]), answer.items[0].rest);
  if (answer.kind === "many") {
    const names = answer.items.length > 4 ? "" : formatList(answer.items.map((item) => (answer.items.every((other) => other.brand === item.brand) ? item.short : nameOf(item))));
    if (answer.asks > 1) return say("We’ve featured these.", names ? `${names}. Ask about them together.` : "Ask about them together.");
    return say("Which one?", names ? `We’ve featured ${names}.` : "See the ones we’ve featured side by side, or ask for something else.");
  }
  // Lines of an order, not items: Vienna is two items and one line.
  if (answer.kind === "closest" && !answer.said && answer.also.length > 0 && answer.asks > 1) return answer.also.length === 1 ? say(answer.also[0] ?? "", ".", "We’ve featured all but one of these:") : say(`We’ve featured ${answer.asks} of these ${answer.asks + answer.also.length}.`, alsoSaid(answer));
  if (answer.kind === "closest") return answer.said ? say(answer.said.lead, `${answer.said.more} We’ve featured ${featuredAs(answer.items, answer.asks)}. ${alsoSaid(answer)}`.trim()) : say(featuredAs(answer.items, answer.asks), `. ${alsoSaid(answer) || AS_TYPED}`, "We’ve featured");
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
