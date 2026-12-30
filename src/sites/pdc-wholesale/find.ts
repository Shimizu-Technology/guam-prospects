import { dietRequest, FOODS as COMMON, saysNo, signature, spellNo, type DietRequest } from "../../kit/diet";
import { refusals, ruledOut as printsRefused, turnsAway } from "../../kit/guard";
import { splitOrder, withoutHeading } from "../../kit/order";
import { partsToShow, unsureWords } from "../../kit/plain";
import { fold, searchItems } from "../../kit/search";
import { asking } from "./asks";
import { inFull, namedAside, setNamedAside } from "./aside";
import { basesIn, cutBase, cutForm, cutLinks, kindOf, readWork, withDraft, type CutTo, type Work } from "./cutting";
import { fullName, shelfOf, type Item } from "./data";
import type { Ask } from "./hooks";
import { belongs, namesAnother, VARIETY } from "./groups";
import { afterNo, saidOutright, type Answers } from "./middle";
import { readRequest, type Request } from "./request";
import { NO_JUST, NOT_THEN, NO_SWAP, RECASTS, SWAPS, TWO_SWAPS } from "./recast";
import { ADDS, AT_THE_END, BESIDES, cancelKeep, EACH_AFTER, EACH_KIND, eachOf, FROM_WHOM, lastNo, letGo, NO_THING, NOT_FROM, NOBODY, noForAll, NOT_FORM, ON_THE_COB, ONES_WITH, onlyKind, onlyNumbers, OR_SIZE, OTHER_SIZE, refs, SAYS_FORM, thenPlease, thisTime, TURNS_DOWN, UNFORMED, WHAT_ELSE, WHICH_ONE, whoFor, yesAndNo } from "./said";
import { IN_FOOD, ruledOut, setAside, THEN, tidyNo, type RuledOut } from "./ruled-out";
import { hasSize } from "./sizes";
import {
  type Elsewhere, type Topic,
  ABOUT_SERVICE, ALSO, CHANGES, COMES_IN, DESCRIBES, DIET, DIET_PROOF, DISHES, elsewhere, FLAVOR_STEMS, FLAVORED, folded, FOODS, foodSlip, IN_NAME_ONLY, KINDS_OF, KITCHEN, LAST_RESORT, LEADS, leanWords, LOCAL, MADE, MAYBE_DAY, MIGHT_BE, NEAREST, NOT_LISTED, OFFICE_ONE, plainMs, REAL_WORDS,
  isHot, SHELF_WORDS, shipping, shortSlip, shortWords, slip, stem, VARIETIES, WHEN, WHERE_ALONE,
} from "./words";

/** What's printed for an item: brand, name, pack. */
export const printed = (item: Item) => `${item.brand} ${item.name} ${item.pack}`.trim();

const texts = new Map<number, string>();
function textOf(item: Item): string {
  const known = texts.get(item.id);
  if (known) return known;
  // "(Non Driscolls)" says whose they aren't
  const own = plainMs(`${item.brand} ${item.name.replace(/\(Non (\w+)\)/i, "Non$1")}`);
  const name = fold(own);
  const also = ALSO.filter(([shelf, match]) => shelf.test(item.category) && match.test(name)).map(([, , words]) => words);
  const text = [own, SHELF_WORDS[item.category] ?? "", ...also].join(" ");
  texts.set(item.id, text);
  return text;
}
const plains = new Map<number, string>();
/** Every word an item can be found by, folded. */
function wordsOf(item: Item): string {
  let words = plains.get(item.id);
  if (words === undefined) plains.set(item.id, (words = fold(textOf(item))));
  return words;
}
const stemsOf = new Map<number, Set<string>>();
function has(item: Item, word: string): boolean {
  let stems = stemsOf.get(item.id);
  if (!stems) stemsOf.set(item.id, (stems = new Set(wordsOf(item).split(" ").map(stem))));
  return stems.has(stem(word));
}
const everyStem = new WeakMap<Item[], Map<string, string>>();
/** This word as the list has it, or nothing: "blackberrys" is "blackberry". */
function listedAs(items: Item[], word: string): string | undefined {
  let stems = everyStem.get(items);
  if (!stems) everyStem.set(items, (stems = new Map([...vocab(items)].map((one) => [stem(one), one]))));
  return vocab(items).has(word) ? word : stems.get(stem(word));
}
/** Every word on the list. Kept per list: a search can come before the catalog has loaded. */
const vocabularies = new WeakMap<Item[], Set<string>>();
function vocab(items: Item[]): Set<string> {
  let known = vocabularies.get(items);
  if (!known) vocabularies.set(items, (known = new Set(items.flatMap((item) => wordsOf(item).split(" ")))));
  return known;
}

/** Two words side by side on a listing, by what they make when typed as one. */
const pairs = new WeakMap<Item[], Map<string, string[]>>();
function pairsOf(items: Item[]): Map<string, string[]> {
  let known = pairs.get(items);
  if (!known) {
    pairs.set(items, (known = new Map()));
    for (const item of items) {
      const all = wordsOf(item).split(" ");
      for (let i = 0; i + 1 < all.length; i += 1) known.set(`${all[i]}${all[i + 1]}`, all.slice(i, i + 2));
    }
  }
  return known;
}

/** Brands PDC names on its site that have no items in the printed catalog. Pet food is one of its six categories. */
const NAMED_BRANDS = [
  { name: "Milk-Bone", match: /^(milk ?bones?|dog (food|treats?|biscuits?))\b/ },
  { name: "Meow Mix", match: /^(meow( ?mix)?|cat food)\b/ },
  { name: "Milk-Bone and Meow Mix", match: /^(pets?|pet (foods?|treats?))$/ },
  { name: "Suntory BOSS Coffee", match: /^(suntory|boss( ?coffee)?$)/ },
];
export const namedBrand = (query: string) => {
  const { words } = readRequest(query);
  const named = NAMED_BRANDS.find(({ match }) => match.test(words));
  // "Milk-Bone can wait" isn't a search for it
  const said: string[] = `${named?.match.source} ${named?.name}`.toLowerCase().match(/[a-z]+/g) ?? [];
  if (!named || unsureWords(query, (word) => said.includes(word) || said.join("").includes(word)).length > 0) return undefined;
  if (!saysNo(query)) return named.name;
  // "Dog food, no Milk-Bone": the one brand we'd name is the one they don't want.
  const after = folded(words.replace(named.match, ""));
  return /\bno$/.test(folded(query)) || folded(named.name).split(" ").some((word) => after.split(" ").includes(word)) ? undefined : named.name;
};

export function askBrand(typed: string): Ask | undefined {
  const brand = namedBrand(typed);
  return brand ? { title: `Ask about ${brand}`, about: [["Brand", brand]], ...asking(typed, `Which ${brand} items can I get, and in what case sizes?`) } : undefined;
}

/** Why an item is shown but not counted. In the order they're shown. */
export type Why = "confirm" | "total" | "size" | "volume" | "diet" | "close" | "dish" | "name";
const ORDER: Why[] = ["confirm", "total", "size", "volume", "diet", "close", "dish", "name"];
export interface Near {
  why: Why;
  list: Item[];
}
/** One line of an order. */
export interface Line {
  /** Their words for it. */
  said: string;
  list: Item[];
  near: Near[];
  over?: boolean;
  /** The near ones go under the ones listed: they might be it too, and their names don't say. */
  maybe?: boolean;
  request: Request;
}
export interface Found {
  request: Request;
  /** The thing that was asked for. Only these are counted. */
  list: Item[];
  /** Related, each kind under its own heading. */
  near: Near[];
  /** The matches come from a guess at the spelling, or from the first letters of a word still being typed. */
  guess?: "spelling" | "start";
  /** A word or a size they typed isn't on what's listed, so nothing here should pass for the answer. */
  over?: boolean;
  /** Where this can be cut to order. */
  cut?: CutTo[];
  /** The search named the work ("chopped romaine"), which is a service and not an item. */
  asked?: boolean;
  /** An allergy, a diet or a food to leave out. No listing says enough to answer it, whatever is shown. */
  unsure?: boolean;
  /** They asked what there is, so it's the whole list by shelf. */
  browse?: boolean;
  /** What was left out, by the words in its name. */
  without?: string[];
  /** Everything listed for it has the name of what they ruled out ("bananas, no Dole"). */
  gone?: boolean;
  /** "Leg quarters, no Tyson", when Tyson's are the only ones listed. */
  only?: { what: string; brand: string };
  /** They left out a food or a flavor, which may be in something without its name saying so. */
  foods?: boolean;
  /** Some of the same food is listed without saying ("without skin"). */
  rest?: boolean;
  /** "Can you ship frozen meat to Saipan": what we publish about getting it there, above what they asked for. */
  going?: string;
  /** Parts of a longer order that found nothing, or ask about something else, in their words. */
  also?: string[];
  /** More than one thing was asked for, so there's a way to ask about all of it at once. */
  several?: boolean;
  /** Each thing they asked for, in the order they typed it, with what's here for it. */
  lines?: Line[];
  /** With several things asked for, the ones that are really here. */
  sure?: Item[];
  /** "Wings, no thighs, rice and eggs": what may be wanted or not, and what they answered. Until then it isn't listed. */
  asks?: { said: string[]; answer?: string }[];
  /** The sentence has words that aren't plain searching or ordering, so nothing is listed. This is what it would have been. */
  doubt?: Found;
}
/** Is this only near what they typed? Then the message says so beside their words. */
export function isClosest({ list, near, over, unsure, sure, doubt }: Found, item: Item): boolean {
  if (doubt) return true;
  if (unsure || sure?.includes(item)) return false;
  return list.includes(item) ? Boolean(over) : near.some(({ why, list: these }) => why !== "dish" && why !== "volume" && why !== "diet" && these.includes(item));
}
type Match = Pick<Found, "list" | "near" | "guess" | "over">;
const NOTHING: Match = { list: [], near: [] };
const apart = (why: Why, list: Item[]): Near[] => (list.length > 0 ? [{ why, list }] : []);
const some = ({ list, near }: Pick<Match, "list" | "near">) => list.length + near.length > 0;

/** Up to four to choose from. Past that ("lettuce"), the form asks which. */
function cuts(list: Item[], work: Work | undefined, typed: string): CutTo[] | undefined {
  const enough = list.slice(0, 3).some(cutBase) && list.filter((item) => cutBase(item)).length * 3 >= list.length;
  const all = enough ? [...new Set(list.flatMap((item) => cutBase(item) ?? []))] : work ? basesIn(work.rest) : [];
  const whole = all.filter((base) => !base.startsWith("Ground"));
  // Ground meat is only the place to start when that's what they're after. And nobody grinds a vegetable to order.
  const bases = work?.grind ? all.filter((base) => kindOf(base) === "meat") : whole;
  if (bases.length > 0) return cutLinks(bases, typed);
  return all.length > 0 && !work?.grind ? (work ? [cutForm("meat", typed)] : cutLinks(all, typed)) : undefined;
}

/* ---- Reading a whole search ---- */

/** "What do you sell", "menu", "full list": the whole list, with the office above it. */
const BROWSING =
  /^(?:(?:hi|hello|hey|hafa adai|so|ok|please|pls|can|could|may|i|we|you|u|see|show|send|give|get|me|us|just|want|need|to|like|would|looking|browsing|browse|for|at|have|do) )*(?:(?:what|whats|which)(?: (?:all|else|kinds?|types?|sorts?|flavou?rs?|brands?|items?|things?|products?|stuff|foods?|is|are|of|do|does|can|could|would|you|u|yall|guys|pdc|we|i|here|there|your|the|a|on|in|all|list|menu|catalogu?e?|got|have|carry|sell|stock|offer|supply|get|buy|order|available|for|sale))+|(?:the |your |a |an )?(?:(?:full|whole|entire|complete|current|item|food|product) )*(?:menu|catalogu?e?|list|inventory|selection|range|line ?up|assortment)|everything|all(?: (?:items?|products?|of it|the items?))?|anything|(?:your |the |all )*(?:items?|products?|goods|stuff)|browse|just looking|just browsing)(?: (?:please|pls|you have|you got|you sell|you carry|do you have|here|in stock|available|today|now|thanks))*$/;

/** "No ribeye, just striploin" is striploin, and no ribeye. */
const CHANGED_MIND = /^(?:(?:actually|sorry|oh|ok|okay|wait)[\s,]+)*(?:no|not|skip|forget|never ?mind)\s+(?!(?:sure|rush|hurry|worries|problem|idea|later|yet)\b)(?:the )?(.+?)[\s,.;!]+(?:(?:just|only|but)(?: the)?|(?:do you|you) (?:have|got|carry)|(?:i|we) (?:want|need)|give me|instead)\s+(.+)$/is;
/** "No raspberries, blueberries only" */
const LAST_SAID = /^no\s+([^,.;]+)[,.;]\s*([^,.;]+?)\s+(?:only|instead|please|is fine|are fine|ok|okay|yes)[.!]?$/i;
/** "If you don't have ribeye, send striploin" and "do you not have pork?" want the ribeye and the pork. */
const WANTED = /\bif (?:(?:you|u|yall|there)(?: are|['’]?re| is|['’]?s)? )?(?:(?:do not|don['’]?t) (?:have|carry|got|stock)|have no|no|not|out of|isn['’]?t|aren['’]?t)(?: any)?(?= [a-z])|\b(?:why )?(?:don['’]?t you|do you not) (?:have|carry|sell)\b/gi;
/** "No more beef, need 5 cases" has run out, and wants more. */
const RAN_OUT = /^(?:we have |we['’]?ve got |there['’]?s |i have |(?:we |i )?(?:only )?got )?(?:no more(?= )(?!.* (?:left|remaining|on (?:the|our) shel))|no(?: more)?(?=.* (?:left|remaining|on (?:the|our) shel(?:f|ves))[\s,.;!])) ((?:(?!\b(?:on|for|from|with|this|next)\b).)+?)(?: (?:left|remaining|on (?:the|our) shel(?:f|ves)))?[\s,.;!]+(?:(?:so|we|i|please|pls) )*(?:need|send|order|want|get)(?: us| me| another)* (\d[\d ]*(?:cs|cases?|bx|box(?:es)?|bags?|sacks?|lbs?|pounds?|pallets?|pcs?|packs?|trays?|dozen|more|kgs?|kilos?)?)(?: more)?(?: please| pls)?[.!]?$/i;
/** "Order for Proa: 4 cs short ribs": who it's for isn't something to find. Not "order to cancel". */
const ORDER_FOR = /^\s*(?:(?:hi|hello|hey|good (?:morning|afternoon|day)|h[aå]fa adai)[\s,!.]*)?(?:(?:here(?:['’]?s| is)|this is|new|our|my|the|weekly|an?)\s+)*(?:order|po|list|request)(?: (?:for|from)(?! (?:cancel|no\b|not\b))[^:;,.!?\n\d]{1,40}?)?\s*[:\u2013\u2014-]\s*/i;
/** "Leave at back door", "drop it by the side gate": where it goes, and never bay leaves. */
const DROP_AT = /[\s,.;(-]*\b(?:please |pls |just |and )*(?:leave|drop|put|set|place)(?: (?:it|them|everything|the (?:order|boxes|delivery)|off))*(?: (?:off|down))? (?:at|by|in|inside|with|on|near|behind|beside|next to|outside)\s+(?:the |our |my )?(?:(?:back|front|side|rear|loading|main|kitchen|service|delivery|walk[ -]?in|security|guard|receiving|store|garage|guest)\s+)*(?:doors?|gates?|docks?|entrance|desk|guard|reception(?:ist)?|porch|steps|kitchen|cooler|freezer|chiller|fridge|house|office|receiving|warehouse|loading|bay|area|room|security|counter|manager|chef|cook)\b\)?/gi;
/** What the meat plant or the vegetable line takes off. Asked for beside something they cut, it's an instruction and not a refusal. */
const TAKEN_OFF = /[\s,]*\b(?:with(?:out| no)|w\/o|no|minus|not?|hold(?: off)?|take off|cut off|remove|trim(?: off)?)\s+(?:the |any |too much |much |all )*(?:(?:hard |excess |extra |thick |visible |outer |heavy )?fat[ -]?(?:caps?|on)|(?:excess|extra|visible|hard|outer) fat|caps?|cores?|stems?|stalks?|stalk ends?|rinds?|gristle|silver ?skin|sinew|cartilage|roots?|root ends?|ends?|tips?|outer leaves|loose leaves|brown leaves|wilted leaves|ribs?(?= in\b)|membranes?)(?: on| in| attached)?\b(?! ?(?:cut|roll|roast))/gi;
const HAS_FAT = /\b(?:beef|pork|brisket|rib ?eyes?|belly|chuck|sirloin|striploin|steaks?|lamb|duck|butts?|loins?|shank|round|clod|meat)\b/i;
const cutAway = (query: string) => query.replace(TAKEN_OFF, (same) => (/roots?|leaves/i.test(same) && /\b(?:vegetables?|veg|veggies?|produce)\b/i.test(query) ? same : " trimmed")).replace(HAS_FAT.test(query) ? /[\s,]*\b(?:with(?:out| no)|w\/o|no|minus|hold) (?:the |any |much )?fat\b(?! free)/gi : /$^/, " trimmed").replace(/\bpork but(?=\s*(?:$|[,;.!?\n\d(]|bone|for|please|pls|x ?\d|steaks?|boneless|and|plus))/gi, "pork butt");

/** "No brown edges", "not freezer burned", "no bruised ones": the shape it should come in, and not a thing to leave out. The office reads it in their question. */
const SHAPE_IT_IS_IN = new RegExp(
  "[\\s,(]*\\b(?:(?:and|but|with|please|pls|just) )*(?:no|not|without|w\\/o|never|minus|don['’]?t (?:want|send|give|need)(?: me| us)?|do not (?:want|send|give)(?: me| us)?)\\s+(?:(?:any|the|too|all|over|so|more|those|with|got|have) )*" +
  "(?:(?:brown|browning|yellow|yellowing|black|dark|soft|bad|dry|torn|burnt|green|white|freezer|ice|frost|water|rust|old|big|dirty) ?-?)?" +
  "(?:edges?|bruis(?:e|es|ed|ing)|spots?|spotted|spotty|patches|blemish(?:es|ed)?|scars?|dings?|dents?|dented|crack(?:s|ed)?|rust(?:ed|ing|y)?|mou?ld(?:y|s)?|rot(?:s|ten|ting)?|slim(?:e|y|ing)|sog(?:gy)?|soggy|mushy|squishy|wilt(?:ed|ing|y|s)?|limp|wrinkl(?:es|ed|y)|shrivel(?:ed|led)?|overripe|over ?ripe|ripe|unripe|spoil(?:ed|ing|age)?|expired|stale|smelly|stinky|freezer ?-?burn(?:ed|t|s)?|frostbit(?:e|ten)?|burn(?:ed|t|s)?|crystals?|thawed|refrozen|damag(?:e|es|ed)|broken|leak(?:s|ing|y)?|holes?|bugs?|worms?|insects?|tears?|dirt(?:y)?|sandy?|grit(?:ty)?|browning|yellowing|yellowed|blackened|old|short ?-?dated?|close ?-?dated?|past date|crushed|smashed|squashed|discolou?red|bad ones|seconds)" +
  "(?: (?:leaves|leaf|edges?|ones?|spots?|tips?|ends?|parts?|skins?|eggs?|shells?|boxes|bags|cans?|cases?|stock|fruit|stems?|marks?|yet))?\\b(?! ?(?:peppers?|onions?|tomato(?:es)?|potato(?:es)?|garlic|cheese|ham|squash))(?:(?:,| or| and|,? nor) (?:no |not |any )?(?:brown|yellow|black|soft|wilted|bruised|slimy|mou?ldy|rotten|torn|dented|cracked|broken|dry|limp)(?: (?:leaves|edges?|spots?|tips?|ones?|ends?))?|(?:,| or| and) (?:no |any )?(?:bruis(?:es|ing)|spots?|dents?|cracks?|holes?|mou?ld|rust|wilting|rot|leaks?|blemishes|tears))*(?=$|[\\s,.;!?)])",
  "gi",
);

/** "Not the frozen kind", "no bone-in ones" */
const KIND_OF_IT = /\b(frozen|fresh|chilled|refrigerated|bone[ -]?in|boneless|skin[ -]?on|skinless)[ -](?:kind|type|sort|style|version|stuff|variet(?:y|ie)|option|one)s?\b/gi;

/** "No bones" is boneless, "nothing with chocolate" is no chocolate, "no sugar" is sugar free. */
/** "Mild peppers" are the ones that aren't hot. */
const MILD = /\bmild((?:er)?(?: [a-z]+)? (?:peppers?|chil(?:i|e|ie)s?|sili|sauces?|salsa|chips?|links?|sausages?|drizzles?))\b/i;
const NOTHING_WITH = "(?:[\\s,]*\\b(?:and |but |just )?(?:nothing|anything but|none|not(?: any(?:thing)?)?)(?: (?:with|that has|that have|that contains?|containing|that['’]?s|on|has))+|\\b(?:with(?:out| no)|w\\/o|no|minus|not|sans|(?:do not|don['’]?t|dont) (?:want|need|send|like)(?: me| us)?))\\s+(?:the |any |its )?";
const plainly = (query: string) =>
  leanWords(cutAway(tidyNo(query.replace(KIND_OF_IT, "$1").replace(MILD, (_, rest: string) => `${rest.replace(/^er/, "").trim()}, not spicy`).replace(/\bu\b(?!\.)/gi, "you").replace(/\bur\b/gi, "your").replace(SHAPE_IT_IS_IN, " ").replace(/\b(?:no|not|nothing) raw(?: ones?)?\b/gi, "cooked").replace(/\b(?:no|not)(?: the| any)? fresh(?: ones?)?(?=$|[\s,.;!?])(?! ?(?:feet|hocks|spearmint|watermelon))/gi, "frozen")).replace(/\b(?:single|individual)[ -]serv(?:ings?|ed)\b/gi, "single serve").replace(ORDER_FOR, "").replace(DROP_AT, " ").replace(/\b(?:maybe|perhaps|possibly)\s+(?=[a-z\d])/gi, " ").replace(/\bstrictly\b/gi, "only").replace(/[\s,]*\bif (?:at all |it['’]?s )?possible\b/gi, " ")).replace(RAN_OUT, (_, what: string, many: string) => `${many} ${what.replace(/ (?:left )?in (?:the|our) .*$/i, "")}`).replace(WANTED, ", ").replace(/\bprefer (.+?) (?:to|over|than) (.+)$/i, "$1, no $2").replace(CHANGED_MIND, "$2, no $1").replace(LAST_SAID, "$2, no $1"))
    .replace(/[\s,]*\b(?:(?:but |and |just )*(?:not|never|non|no)[ -]+(?:the |any )?frozen(?: ones?\b)?|unfrozen)\b/gi, " unfrozen")
    .replace(new RegExp(`${NOTHING_WITH}bones?(?:[ -]in)?(?: (?:it|them|in (?:it|them)))?\\b|\\bbones? (?:out|off|removed)\\b|\\b(?:bones?[ -]free|free of bones?|zero bones?)\\b`, "gi"), " boneless")
    .replace(new RegExp(`${NOTHING_WITH}skins?(?:[ -]on)?\\b|\\b(?:skin[ -]free|free of skin)\\b`, "gi"), " skinless")
    // "Chicken, no dark meat, no bones": the boneless chicken, with no dark meat in it.
    .replace(/((?:[\s,]*\b(?:no|not|without) (?:the |any )?(?:dark|white)(?: meat)?\b)+)((?:[\s,]*\b(?:and |but )?(?:boneless|skinless|bone in|skin on)\b)+)/gi, " $2$1")
    .replace(/\bnot skin[ -]on\b|\bskins? (?:off|removed)\b/gi, "skinless")
    .replace(/\bwith (?:the |its |their )?skins?(?: (?:still )?on)?\b|\bskins? (?:left |still |stays? )on\b/gi, "skin on")
    .replace(/\bwith (?:the |its |their )?bones?(?: (?:still )?in)?\b|\bon the bone\b|\bbones? (?:left |still |stays? )in\b/gi, "bone in")
    .replace(/\b(head|shell)s? (?:off|removed)\b/gi, "no $1")
    .replace(/[\s,]*\b(?:with(?: no|out)|w\/o|no|minus)\s+(?:the |any )?(head|seed|tail|shell)s?(?:[ -]on)?\b(?! ?on\b)/gi, (same, part: string) => /tail/i.test(part) && !/shrimp|prawn|hipon|uhang|lobster|ezp|\d\/\d/i.test(query) ? same : ` ${({ head: "headless", seed: "seedless", tail: "tail off", shell: "peeled" })[part.toLowerCase()] ?? ""}`)
    .replace(/\b(\d{2,3})['’]?s\b/g, "$1")
    .replace(/(?<=[a-z#]) x ?\d{1,3}(?=\s*(?:$|[,;\n]))/gi, "")
    .replace(/\b(?:abt|about|around|approx(?:imately)?\b\.?|roughly) (?=\d)/gi, "")
    .replace(/\bbut\s+(?:(?:please|pls|only)\s+)?(?=(?:boneless|skinless|headless|seedless|peeled|tail off|bone in|skin on|unfrozen)\b)/gi, "")
    .replace(/\b(?:and |but )?nothing (?:with |that has |that contains |containing |that's |thats |too )?(?!else)(?=[a-z])/gi, "no ");

const GOING = /\b(?:deliver(?:y|ed)?|ship(?:ping|ped)?)\b/i;

/** Words that can turn a sentence around, even if a listing has one ("Caramel To-go", "coming out of our ears", "hot dogs", "Milky Way"). */
const TURNS = new Set("go back less hold stay over was off out up not no dead bad spare ear dog way leave drop knock blow freeze dud seriously outrageous".split(" "));
const turns = (word: string) => TURNS.has(word) || TURNS.has(word.replace(/s$/, ""));
const known = new WeakMap<Item[], Set<string>>();
/** Is this word about something here? Every word on the list and every one the search is ready for. */
function knows(items: Item[], word: string): boolean {
  let words = known.get(items);
  if (!words) {
    const printedWords = namesOf(items).flatMap((name) => plainMs(name).toLowerCase().replace(/['’]/g, "").match(/[a-z]+/g) ?? []);
    const ready = [...KITCHEN, ...LOCAL.keys(), ...Object.keys(DISHES), ...DESCRIBES, ...CHANGES, ...FLAVOR_STEMS, ...KINDS_OF, ...[...NEAREST, ...MIGHT_BE, ...LEADS, ...ALSO].map(([asks]) => asks.source)];
    words = new Set([...vocab(items), ...printedWords, ...ready.flatMap((text) => text.toLowerCase().match(/[a-z]{3,}/g) ?? [])].filter((one) => !turns(one)));
    known.set(items, words);
  }
  return !turns(word) && (words.has(word) || listedAs(items, word) !== undefined);
}

/** "Baby back ribs", "Caramel To-go" and "Knock Out" are names, though "back", "go" and "out" on their own aren't. */
/** Nothing on the list is printed in Japanese, Chinese or Korean, so beside a match it's something we can't read. */
const OTHER_SCRIPT = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Hangul}]/u;
const turned = new WeakMap<Item[], RegExp[]>();
function turnedNames(items: Item[]): RegExp[] {
  let all = turned.get(items);
  if (!all) {
    const pairs = new Set(["spare rib", "back rib", "pig ear", "corn ear", "hot dog", "corn dog"]);
    for (const item of items) {
      const words = fullName(item).toLowerCase().match(/[a-z]+/g) ?? [];
      words.forEach((word, i) => {
        // "Drop Knock Out" is one run of them, and "Juicy" goes with it
        if (!turns(word) || turns(words[i + 1] ?? "")) return;
        let from = i;
        while (from > 0 && turns(words[from] ?? "")) from -= 1;
        pairs.add(words.slice(Math.max(0, (words[from]?.length ?? 0) < 3 ? from - 1 : from), i + 1).join(" "));
      });
    }
    turned.set(items, (all = [...pairs].sort((a, b) => b.length - a.length).map((pair) => new RegExp(`\\b${pair.replaceAll(" ", "[ -]?")}s?\\b`, "gi"))));
  }
  return all;
}

/**
 * What "Show what we matched" may bring back: only the pieces of the order that read plainly on their own, and never
 * anything that matches a piece we held back or something they ruled out. "Rice only, shrimp can wait" is rice.
 */
function plainPart(items: Item[], query: string, plain: (part: string) => boolean): Found {
  const nothing: Found = { request: readRequest(query), ...NOTHING };
  const parts = splitOrder(query, { names: [...namesOf(items), "M&Ms", "M&M's"] });
  // "Send 4" on its own names nothing.
  const matched = (part: string) => (readRequest(part).words !== "" || readRequest(part).sizes.some(({ unit, pair }) => unit || pair)) && (names(items, plainly(part)) || some(findOne(items, readRequest(part), part)));
  // "Is anyone actually buying shrimp": the end of a line only counts when all of it reads plainly.
  const read = partsToShow(parts, matched, (word) => knows(items, word)).filter((part) => parts.includes(part) || parts.some((whole) => whole.endsWith(part) && plain(whole)))
    // "Need to unload 10 cases of romaine": with nothing between them, the piece before says what the romaine is about.
    .filter((part) => {
      const at = query.indexOf(part);
      const before = parts[parts.indexOf(part) - 1];
      return at <= 0 || !before || plain(before.split(/[.?!]\s+/).pop() ?? "") || /(?:[,;.!?:\n+&]|\b(?:and|or|plus|also)\b)\s*$/i.test(query.slice(0, at));
    });
  // "We ran out of patience with party wings, send thighs": the piece with every word known goes first, and alone.
  const known = read.filter(plain);
  const clear = known.length > 0 ? known : read;
  // "Romaine is all good, just need milk": every piece reads plainly and the whole doesn't, so we can't say which to leave out.
  if (parts.every(plain)) return nothing;
  const no = noIn(items, plainly(sizesOf(items, query)));
  if (clear.length === 0 || no.unread) return nothing;
  const found = readItems(items, clear.join(", "));
  const back = parts.filter((part) => !clear.includes(part));
  // "Romaine and iceberg, we're over it": the piece we can't read may be about any of them.
  // What isn't shown is named, so nothing they typed goes missing.
  const also = back.flatMap((part) => goodsIn(part) ?? []);
  if (back.some((part) => /\b(?:it|its|that|thats|those|these|them|they|this(?! (?:week|time|month|order|trip)\b)|ones?)\b/i.test(part.replace(/['’]/g, "")))) return nothing;
  const held = new Set([...back.flatMap((part) => findOne(items, readRequest(part), part).list), ...items.filter((item) => back.some((part) => ` ${folded(part)} `.includes(` ${folded(fullName(item))} `)))]);
  const keep = (list: Item[]) => list.filter((item) => !held.has(item) && !no.out.some(({ is }) => is(item)));
  const near = found.near.flatMap(({ why, list }) => apart(why, keep(list)));
  const lines = found.lines?.map((line) => ({ ...line, list: keep(line.list), near: line.near.flatMap(({ why, list }) => apart(why, keep(list))) })).filter(some);
  // The form still gets every word they typed.
  const cut = found.cut?.map((one) => ({ ...one, to: withDraft(one.to, query) }));
  return { ...found, cut, list: keep(found.list), near, lines: lines && lines.length > 1 ? lines : undefined, over: true, also: [...(found.also ?? []), ...also], several: true };
}

/* ---- What they typed, and what's read ---- */

interface Read {
  /** Short words whole, and a comma where only a number starts the next line: "2 romaine 1 iceberg". */
  text: string;
  /** A piece of it in the letters they typed. */
  theirs: (piece: string) => string;
}
const MANNER = "(?:po|please|pls|plz|thanks?(?: (?:you|u|again|so much|a lot))*|thx|tnx|tnks|tks|salamat(?: po)?|hi|hello|hey|h[aå]fa adai|si yu['’]?us ma['’]?[aå]se['’]?)(?![\\w'’-])";
const MANNERS_FIRST = new RegExp(`^\\s*(?:(?:${MANNER}|(?:good )?(?:morning|afternoon|evening)(?=\\s*[!,.]))[\\s,.!]*)+`, "i");
const MANNERS_LAST = new RegExp(`(?:[\\s,.!]+${MANNER})+[\\s.!]*$`, "i");
const EITHER_WAY = /(?<!\b(?:no|not|without|neither|except|skip|avoid|hold|(?:no|not|n['’]?t) (?:want|need))\b(?: the| any)* )\b(?:the )?(?:fresh|frozen|chilled) (?:or|vs\.?|versus)(?: the)? (?:fresh|frozen|chilled)\b/gi;
const PLATTER_OF = /^\W*(?:(?:we|i|need|want|making|make|doing|looking|for|an?|the|[a-z]+) ){0,4}?(?:platters?|charcuterie(?: boards?)?) (?:of|with) (?=[a-z\d])/i;
const MEAT = /(?<!\b(?:no|not|without|w\/o|except|skip|minus|hold|avoid|hates?|n['’]?t (?:want|need|like|eat))\s(?:the |any )?)(?:\b(chicken|turkey|poultry|manok)[, ]+)?(?:\b(?:all|only|just|the) )?\b(?:white|dark)[- ]meat\b(?: only)?(?: (chicken|turkey|poultry|manok)\b)?(?: only)?/gi;
const BOTH = /[\s,.;(-]+(?:both|all(?: of (?:it|them))?|everything)(?: (?:of them|are|is|in|as|must be|has to be|have to be|should be|to be|needs? to be))* (halal|kosher|(?:sugar|gluten|dairy|nut)[- ]free)\b(?: only)?[\s.!)]*$/i;
const WHOSE = /^\W*(?:i|we)(?:['’]?re| am| are)? (?:run|own|manage|operate|opening|starting) (?:an?|our|my) [a-z ]{2,30}[,.;]\s*(?=what (?:do|can|all)\b)/i;
const HOW_MANY = /(?:(?<![a-z\d])(?:qty|quantity|quan)\b\W{0,2}\d{1,3}(?: ?(?:ea(?:ch)?|cs|cases?|pcs?)\b)?|(?<![\d.] ?)(?<=^|[\s,(]) ?\d{1,3} ?ea(?:ch)?\b\.?|(?<=[a-z\d%)#"'] ?)(?<![a-z])x ?\d{1,3}(?![\d/.]| ?(?:lbs?|pounds?|#|oz|ounces?|kgs?|kilos?|g|grams?|ml|l|liters?|gal|gallons?|quarts?|pints?|ct|count|dozen|dz|pks?|packs?|in|inch|x|-|\u2013|cases?|cs|bags?|sacks?|box(?:es)?)\b))(?=$|[\s,;.)!?])/gi;
const ABOUT_THEM = [
  /\s+(?:is|are) (?:all |almost |nearly |completely )?sold out(?: here| already| at (?:our|the) (?:store|shop|place))?[\s,.;]+(?:(?:so|please|pls|we|i|can you) )*(?:send|need|get|give|bring)(?: us| me)?(?: (?:some|more|a few|another|\d+)| ?(?:cases?|cs|boxes|bags?))+(?: (?:of )?each)?(?: more)?[\s.!]*$/gi,
  /^\W*(?:sorry,? )?(?:i|we) (?:don['’]?t|do not) have (?:an? |our |any )?(?:[a-z]+ )?account(?: (?:with|at) (?:you|yall|you guys|pdc))?(?: yet| right now)?[\s,.;]+(?:(?:but|and|so|just) )*(?=\S)/gi,
  /[\s,.;(]+(?:(?:but|and) )?(?:i|we) (?:don['’]?t|do not) have (?:an? |our |any )?(?:[a-z]+ )?account(?: (?:with|at) (?:you|yall|you guys|pdc))?(?: yet| right now)?[\s.!)]*$/gi,
  /[\s,]+(?:for|to) (?:our|my|the|a) (?:new |small |little )*(?:place|spot|restaurant|cafe|store|shop|kitchen|food truck|bakery|hotel|bar)(?: (?:bar|kitchen|restaurant|shop|cafe|store))?(?: (?:in|at|on|near) (?!the\b)[a-z]+(?: (?!(?:tomorrow|today|this|next|by|on|please)\b)[a-z]+)?)?(?=\s*(?:$|[.!?;\n]|(?:tomorrow|today|tonight|this|next|by|on|before|please|pls)\b))/gi,
  /(?<=[a-z\d][.!;\n]\s*)(?:we(?:['’]?re| are) )?opening (?:on |in |this |next |around )*[a-z]+(?: \d{1,2}(?:st|nd|rd|th)?)?[.!;]*(?=\s|$)/gi,
  /(?<=[.!\n]\s*(?:(?:thanks?|thank you|thx|tnx)[,.!]*\s*)?)[-\u2013\u2014]\s?[A-Z][a-z]+\.?\s*$/g,
];
const shortNames = new WeakMap<Item[], string[]>();
type Edit = [start: number, end: number, full: string];
const matches = (pattern: RegExp, text: string) => [...text.matchAll(pattern)].map((found) => [found.index, found.index + found[0].length] as const);
const clearOf = (edits: Edit[]) => ([start, end]: Edit) => !edits.some(([a, b]) => start < b && end > a);
/** Nobody knows this word, here or in the shared reader. */
const strangeWord = (word: string) => unsureWords(`eggs ${word}`, (one) => one === "eggs").includes(word);
const AFTER_A_NO = /(?<=\b(?:no|not|without|w\/o|skip|skip the|except|minus|hold|cancel|drop|leave (?:out|off)|(?:don['\u2019]?t|do not) (?:want|need|send|add)|omit|avoid|allergic to|(?:no|not|without) [a-z]+ (?:or|nor|and)) (?:any |the |added )?)[a-z]{4,}\b/gi;
const DOESNT_MATTER =
  /[\s,.;(-]*\b(?:(?:and|but|i|we|really) )*(?:(?:don['\u2019]?t|do not) (?:really )?(?:care|mind) (?:(?:about|what|which|on)(?: the)? (?:sizes?|brands?|kinds?|types?)(?: it is)?)|(?:sizes?|brands?|kinds?) (?:doesn['\u2019]?t|does not|don['\u2019]?t|do not) matter|(?:what|which)ever (?:kinds?|sizes?|brands?|types?)?(?: ?(?:that )?(?:you|u|yall) (?:have|got|carry)(?: (?:in stock|today|now))?| is (?:fine|ok|okay|cheapest|available)| works)|any (?:sizes?|brands?|kinds?) (?:is|are) (?:fine|ok|okay|good)|any (?:sizes?|brands?) ?(?:fine|ok|okay|works))\)?(?=\s*(?:$|[,.;!\n]))/gi;
/** "I'm a private chef, need": who's asking, and then the order. */
const IM_A = /^\W*(?:(?:hi|hello|hey|good (?:morning|afternoon|evening)|h[aå]fa adai)\W+)?(?:i|we)(?:['\u2019]?m|['\u2019]?re| am| are) (?:an? |the )?([a-z]+(?: [a-z]+){0,3}?)(?: (?:in|at|on|from) [a-z]+(?: [a-z]+)?)?[\s,.;-]+(?:(?:and|so|i|we|who|looking to|would like|id like) )*(?:need|want|looking for|to order|order|get)(?:s|ing)? (?=[a-z\d])/i;
/** Short words and manners first, so everything after reads the same with or without them. */
function asRead(items: Item[], query: string): Read {
  const first = edited(query, around(items, query));
  const spelled = edited(first.text, spelling(items, first.text));
  const said = edited(spelled.text, restated(items, spelled.text));
  const read = edited(said.text, meaning(items, said.text));
  return { text: read.text, theirs: (piece) => first.theirs(spelled.theirs(said.theirs(read.theirs(piece)))) };
}
/** Said another way: each of these is read as the plain order it is. */
function restated(items: Item[], query: string): Edit[] {
  const edits: Edit[] = [];
  const add = (start: number, end: number, full: string) => {
    if (clearOf(edits)([start, end, full])) edits.push([start, end, full]);
  };
  const goods = (said: string) => { const { words } = readRequest(said); return names(items, words) || isThing(items, words) || isBrand(items, words); };
  // "I only want frozen mango, corn and peas"
  for (const [start, end] of matches(/^\W*(?:i|we) (?:only|just) (?:want|need|take|buy|use) (?:the )?(?=[a-z])/gi, query)) add(start, end, "only ");
  // "Oxtail(no) tripe(yes)"
  const sides = yesAndNo(query);
  if (sides && [...sides.names, sides.wanted.split(", ")[0] ?? ""].every((name) => goods(name) || nowhere(items, name))) add(0, query.length, `${sides.wanted}, ${sides.names.map((name) => `cancel the ${name}`).join(", ")}`);
  // "Whole milk, no 2%", "2% milk, not whole": there are two milks here, and saying which one they want leaves out the other
  const skim = "(?:2 ?%|two percent|2 percent|reduced[ -]fat|low ?-?fat|skim(?:med)?|1 ?%|non ?-?fat|fat free)";
  const whole = "(?:whole|homogenized|full[ -]?(?:fat|cream))";
  for (const [want, not] of /\bmilk\b/i.test(query) ? [[whole, skim], [skim, whole]] as const : []) {
    const refused = new RegExp(`[\\s,(]*(?<![a-z])(?:(?:and|but) )?(?:not|no|without|never|instead of|rather than|(?:do not|don['\u2019]?t) (?:want|send)) (?:the |any )?${not}(?: milk)?(?: (?:kind|one|please|pls))?\\)?(?=\\s*(?:$|[,.;!\\n]|and\\b|(?:just|only)\\b))`, "gi");
    const [first] = matches(refused, query);
    if (!first) continue;
    const rest = query.replace(refused, " ");
    const plain = [...rest.matchAll(/(?<!(?:oat|almond|soy|coconut|rice|cashew|goat|chocolate|condensed|evaporated|powdered) ?)\bmilk\b(?! ?(?:duds?|chocolate|way))/gi)];
    if (!new RegExp(`(?<![a-z\\d])${want} milk\\b`, "i").test(rest)) {
      // "Milk, no 2%" and "milk, whole not reduced fat"
      const at = query.search(/\bmilk\b/i);
      const after = new RegExp(`^milk[\\s,]+(?:(?:just|only) )?${want}(?=[\\s,.;!]|$)`, "i").exec(query.slice(at))?.[0] ?? "";
      if (plain.length !== 1 || at < 0 || at > first[0] || !new RegExp(`^milk[\\s.!]*$|^milk\\s*(?:[,;]|and\\b)`, "i").test(rest.replace(new RegExp(`(?<=\\bmilk)[\\s,]+(?:(?:just|only) )?${want}(?![a-z])`, "i"), "").slice(rest.search(/\bmilk\b/i)))) continue;
      add(at, at + (after ? after.length : 4), want === whole ? "whole milk" : "2% milk");
    }
    for (const [start, end] of matches(refused, query)) {
      add(start, end, "");
      // "No 2%, just whole milk"
      const just = /^[\s,.;]*(?:(?:but|just|only|and) )+/i.exec(query.slice(end));
      if (just && start === 0) add(end, end + just[0].length, "");
    }
  }
  for (const [start, end] of matches(/\bpepper ?jack\b(?! cheese)/gi, query)) add(start, end, "pepper jack cheese");
  for (const [start, end] of matches(/\blettuce mix(?:es)?\b/gi, query)) add(start, end, "mixed lettuce");
  // "Does the truck go to Tinian"
  for (const [start, end] of matches(/^\W*(?:(?:hi|hello|hey)\W+)?(?:do|does|will|can|could|is|are) (?:the|your|ur|a) (?:delivery )?(?:trucks?|drivers?|vans?|boats?|barges?) (?:ever )?(?:go|goes|going|come|coming|run|drive|driving|get|stop|make it|head|headed|heading)(?: (?:out|over|up|down|all the way))? (?:to|in|by|at|through|near) (?=[a-z])/gi, query)) add(start, end, "do you deliver to ");
  // "Lettuce mix, whatever you have", "10 lb shrimp, dont care about size"
  for (const [start, end] of matches(DOESNT_MATTER, query)) add(start, end, "");
  // "All lettuce except romaine", "all the lettuce but the romaine one"
  const every = /^\W*(?:(?:need|want|send|get|we need|i need|give me) )?all (?:of )?(?:the |your )?(?=([a-z]+)( [a-z]+)?)/i.exec(query);
  if (every && (names(items, every[1] ?? "") || goods(`${every[1]}${every[2] ?? ""}`)) && !namesOf(items).some((name) => folded(query).includes(folded(name)) && /\ball\b/i.test(name))) {
    add(0, every[0].length, "");
    const but = /[\s,]+(?:but|except(?: for)?|besides) (?:the )?(?=[a-z][a-z ]*? ones?[\s.!]*$)/i.exec(query);
    if (but) {
      add(but.index, but.index + but[0].length, " except ");
      add(query.search(/ ones?[\s.!]*$/i), query.length, "");
    }
  }
  // "No 50 lb calrose, just 15 lb": the rice is said once.
  const other = OTHER_SIZE.exec(query);
  if (other && goods(other[2] ?? "")) add(0, query.length, `${other[2]} ${other[3]}, no ${other[1]}`);
  // "A case each of vanilla, chocolate and neapolitan ice cream": the ice cream is said once, for all three.
  const each = EACH_KIND.exec(query);
  if (each) {
    const [, lead = "", first = "", last = ""] = each;
    const kinds = first.split(/\s*,\s*/).filter(Boolean);
    const [kind = "", ...what] = last.split(" ");
    const thing = what.join(" ");
    const there = (one: string) => { const { list, over, guess } = findOne(items, readRequest(`${one} ${thing}`), ""); return list.length > 0 && !over && !guess; };
    if (thing && goods(thing) && kinds.every((one) => (/,? (?:and|&) /i.test(query) && FLAVOR_STEMS.has(stem(one.toLowerCase()))) || KIND_HERE.test(one.toLowerCase()) || !goods(one)) && [...kinds, kind].filter(there).length > 1) {
      if (/case|box|bag|quote|each/i.test(lead)) add(0, lead.length, "");
      let from = lead.length;
      for (const one of kinds) add((from = query.indexOf(one, from) + one.length), from, ` ${thing}`);
    }
  }
  // "Tim Tam dark, original, white": the name is said once, for all three.
  const after = each || saysNo(query) ? null : EACH_AFTER.exec(query);
  if (after) {
    const [, lead = "", thing = "", first = "", more = ""] = after;
    const kinds = more.split(/,? (?:and|&|or) |, ?/i).filter(Boolean);
    const there = (one: string) => { const { list, over, guess } = findOne(items, readRequest(`${thing} ${one}`), ""); return list.length > 0 && !over && !guess; };
    if (goods(thing) && !kinds.some((one) => goods(one)) && [first, ...kinds].every(there)) {
      let from = lead.length + thing.length + first.length + 1;
      for (const one of kinds) add((from = query.indexOf(one, from)), from, `${thing} `);
    }
  }
  return edits;
}
/** "Cabbage, no Chinese" and "avocado, not Mexican": here the name does say it. */
const namedFor = (items: Item[], query: string) => /\bchinese\b/i.test(query) && /\b(?:cabbages?|repolyo|vegetables?|veggies?)\b/i.test(query) && items.some((item) => has(item, "chinese"));
/** "2 cs romaine" is romaine. */
const bareName = (name = "") => name.replace(/^\d+ ?(?:(?:cs|cases?|lbs?|bags?|box(?:es)?) )?(?:of )?(?=[a-z])/i, "");
const allOf = ({ list, near }: Match) => [...list, ...near.flatMap((group) => group.list)];
/** "No shrimp, just prawns" is one thing by two names. "No beef, just ground beef" is one kind of it. */
function sameOrKind(items: Item[], not = "", yes = ""): "same" | "kind" | undefined {
  const rows = (name: string) => {
    const found = answered(items, bareName(name));
    return new Set(found.list.length > 0 ? found.list : allOf(found));
  };
  const [all, one] = [rows(not), rows(yes)];
  if (all.size === 0 || one.size === 0) return undefined;
  const inside = [...one].every((item) => all.has(item));
  if (inside && one.size === all.size) return "same";
  return inside || folded(not).split(" ").every((word) => folded(yes).split(" ").map(stem).includes(stem(word))) ? "kind" : undefined;
}
/** What's around the order: their PO number, who it's for and who signed it. And a comma where one thing ends and the next starts. */
function around(items: Item[], query: string): Edit[] {
  const edits: Edit[] = [];
  const add = (start: number, end: number, full: string) => {
    if (clearOf(edits)([start, end, full])) edits.push([start, end, full]);
  };
  const goods = (said: string) => { const { words } = readRequest(said); return names(items, words) || isThing(items, words) || isBrand(items, words); };
  const recast = (table: typeof RECASTS) => {
    for (const [said, plainly, things] of table) for (const found of query.matchAll(said)) if (things.every((i) => goods(found[i] ?? "") || (table === SWAPS && (nowhere(items, found[i] ?? "") || isFlavor((found[i] ?? "").toLowerCase()))))) add(found.index, found.index + found[0].length, plainly(found));
  };
  recast(SWAPS);
  // "Hard pass on the oxtail"
  for (const [start, end] of matches(/\b(?:hard|firm|big) (?=pass on\b)/gi, query)) add(start, end, "");
  // "No beef, just ground beef": one kind of it, and that's all they want.
  for (const found of query.matchAll(NO_JUST)) if (sameOrKind(items, found[2], found[3]) === "kind") add(found.index, found.index + found[0].length, `${found[1]}${found[3]}`);
  // "3 cs romaine and swap the green leaf for red leaf"
  const swap = /(?<=[a-z\d][\s,;.]*)(?:(?:and|then|but|also|please|pls) )*\b(?:swap|switch|trade|replace|change)(?: out)? (?:the |my |our )?([a-z][a-z' -]*?) (?:for|with|to) (?:the |some )?([a-z\d][a-z\d' -]*?)(?=\s*(?:$|[,.;!\n]| (?:t(?:hn|h|n)x|thanks?|thank you|ty|please|pls|hi|hello)\b))/i.exec(query);
  if (swap && goods(swap[1] ?? "") && goods(swap[2] ?? "") && goods(query.slice(0, swap.index))) add(swap.index, swap.index + swap[0].length, `${/[,;.]\s*$/.test(query.slice(0, swap.index)) ? "" : ", "}${swap[2]}, no ${swap[1]}`);
  // "Please don't include chicken thighs, just wings" and "skip the romaine, I need iceberg" are "wings, no chicken thighs".
  for (const found of query.matchAll(NOT_THEN)) if (goods(found[2] ?? "") && goods(found[3] ?? "") && !sameOrKind(items, found[2], found[3])) add(found.index, found.index + found[0].length, `${found[1]}${found[3]}, no ${found[2]}`);
  recast(RECASTS);
  // "Snickers or Twix in 20 oz": the size is for both.
  for (const found of query.matchAll(/\b([a-z][a-z\d'& ]*?) or ([a-z][a-z\d'& ]*?)( in \d+(?:\.\d+)? ?(?:fl ?)?(?:oz|z|g|ml|l|lbs?|ct)\b)/gi)) {
    const at = found.index + (found[1] ?? "").length;
    if (goods(found[1] ?? "") && goods(found[2] ?? "")) add(at, at + 1, `${found[3]} `);
  }
  // "4 cs romaine for Tumon cafe Friday"
  for (const found of query.matchAll(/(?<=[a-z]{3}) for (?:the |our |my )?([a-z'\u2019]+ )(?:[a-z'\u2019]+ )?(?:cafe|café|restaurant|hotel|resort|kitchen|bakery|catering)(?=\s*(?:$|[,.;!\n]|(?:on |by |this |next )?(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\b|today|tomorrow|please|pls|thanks?))/gi)) if (!goods(found[1] ?? "")) add(found.index, found.index + found[0].length, "");
  // "Anything but sour skittles"
  const [all = "", of = "", kind = ""] = /^\W*(?:(?:hi|hello|please|pls|tnx|thx|thanks?)\W+)*(?:anything|any|everything|all)(?: of them)? (?:but|except)(?: the)? ((?:[a-z]+ )+?)([a-z&']+)(?: (?:please|pls|tnx|thx|thanks?|hi|hello))*\W*$/i.exec(query) ?? [];
  if (all && goods(kind) && of.trim().split(" ").every(isFlavor)) add(0, query.length, `${kind}, no ${of.trim()}`);
  // "Last time eggs, this time romaine" is romaine. "Besides eggs we also need romaine" is both.
  for (const [start, end] of thisTime(query)) add(start, end, "");
  // "2 cs romaine. No iceberg. 3 cs garlic"
  for (const [start, end] of matches(/(?<=\b(?:no|not|without|skip|cancel) [a-z][a-z' ]*)\.\s+(?=\d+ ?(?:x |cs |cases? |bags? |box(?:es)? |lbs? )(?:of )?[a-z])/gi, query)) add(start, end, "; ");
  const both = !/\b(?:what|which|any|anything|else|no|not|never|don['\u2019]?t)\b/i.test(query) && ADDS.test(query) ? BESIDES.exec(query) : null;
  if (both && goods(both[2] ?? "")) {
    const at = both[0].indexOf(both[2] ?? "", (both[1] ?? "").length + 7);
    add((both[1] ?? "").length, at, "");
    add(at + (both[2] ?? "").length, both[0].length, ", ");
    for (const [start, end] of matches(/[\s,]+(?:too|as well|also)(?=[\s.!]*(?:$|(?:please|pls|thanks?|tnx)\b))/gi, query)) add(start, end, "");
  }
  const [, greet = "", but = "", what = ""] = WHAT_ELSE.exec(query) ?? [];
  if (but && goods(but) && goods(what)) add(greet.length, query.length, `${what}, no ${but}`);
  for (const [start, end] of matches(NOBODY, query)) add(start, end, "no ");
  // "Calrose if you have it, if not pork belly", "iceberg if no chuck roll": either, and neither is a no.
  for (const found of query.matchAll(/[\s,;.]*\b(?:(?:and|or|but) )?if (?:not|no|there['\u2019]?s no|you(?:['\u2019]?re| are) out of(?: it)?)\b,?(?: (?:then|the|any))? ([a-z\d][^,;.\n]*)/gi)) {
    const at = found.index + found[0].length - (found[1] ?? "").length;
    // "Ribeye if not frozen" is about how it comes.
    const how = /^(?:frozen|fresh|chilled|cooked|raw|breaded|sliced|shredded|diced|boneless|bone[- ]in|skinless|peeled|head[- ]on|previously)\b/i.test(found[1] ?? "");
    if (how && /if not\b/i.test(found[0])) add(found.index, at, ", not ");
    else if (!how && goods(found[1] ?? "") && goods(query.slice(0, found.index).replace(/ if (?:you|u|ya) .*$/i, ""))) add(found.index, at, ", ");
  }
  // "PRIME 20z"
  for (const [start, end] of matches(/(?<=\d) ?z(?![a-z\d])/gi, query)) add(start, end, " oz");
  for (const [start, end] of refs(query)) add(start, end, start === 0 || end >= query.length ? "" : ", ");
  const signed = signature(query);
  if (signed && signed.length < query.length) add(query.length - signed.length, query.length, "");
  const [whole = "", who = ""] = whoFor(query) ?? [];
  if (who && !goods(who) && !saysNo(who) && !/\b(?:only|just|frozen|fresh|chilled|boneless|bone|skin|need|want|send|order)\b/i.test(who)) add(0, whole.length, "");
  // "Its ana from the hilton. 5 cs pineapple"
  const [hello = ""] = FROM_WHOM.exec(query) ?? [];
  if (hello && !goods(hello.replace(/[^a-z' ]/gi, "")) && !saysNo(hello) && goods(query.slice(hello.length).split(/[,;\n]|\band\b/)[0] ?? "")) add(0, hello.length, "");
  // "Change delivery to friday"
  for (const found of query.matchAll(/[\s,;.]*\b(?:(?:and|please|pls|can you|also) )*(?:change|move|switch|push|swap) (?:the |my |our )?(?:deliver(?:y|ies)|orders?|pick ?-?up|drop ?-?off|date|day)(?: (?:date|day|time))? (?:back |up )?(?:to|for|from) ([^,;.\n]+)/gi)) if (!goods(found[1] ?? "")) add(found.index, found.index + found[0].length, "");
  // "No more brisket on the order, send 2 cases" isn't "no more brisket, send 2 cases": those words stay.
  // "No mushrooms on this order", "frozen berries for smoothies"
  for (const [start, end] of matches(/(?<=\b(?:no|not|without|skip) (?!more\b)[a-z][a-z ]*) (?:on|for|in|with) (?:this|my|our|the) (?:order|one)(?=\s*(?:$|[,.;!\n]| (?:tnx|thx|thanks?|please|pls)\b))/gi, query)) add(start, end, "");
  for (const [start, end] of matches(/(?<=[a-z]{3}) (?:for|to make) (?:the |our |my |some )?smoothies?\b/gi, query)) if (goods(query.slice(0, start).split(/[,;.\n]/).pop() ?? "")) add(start, end, "");
  // "Im a private chef need 2 lobster tails"
  const [am = ""] = IM_A.exec(query) ?? [];
  if (am && !goods(am.replace(IM_A, "$1")) && !saysNo(am)) add(0, am.length, "");
  // "2 cs iceberg n a case of cilantro", "spareribs, otherwise baby backs"
  for (const [start, end] of matches(/(?<=[a-z\d]) n (?=(?:an? |half |\d+ ?)(?:cases?|cs|box|bag|case|dozen))/gi, query)) add(start, end, ", ");
  for (const [start, end] of matches(/(?:,| or)? otherwise (?=[a-z])/gi, query)) if (goods(query.slice(end).split(/[,;.\n]/)[0] ?? "") && goods(query.slice(0, start))) add(start, end, ", ");
  // "Gonna need more oxtail"
  for (const [start, end] of matches(/^\W*(?:(?:(?:i|we)(?:['’]?(?:re|m|ll))? )?(?:gonna|going to|will) )?need (?:some )?more (?=[a-z])(?!than\b)/gi, query)) add(start, end, "need ");
  for (const found of query.matchAll(OR_SIZE)) {
    // "Shrimp 21/25 5 cs or 16/20 if out": either one, so both are read as the shrimp.
    const what = /(?:^|[,;.\n]\s*)([^,;.\n]*)$/.exec(query.slice(0, found.index))?.[1] ?? "";
    if (!goods(what) || !/if|cs|case|box|bag|lb/i.test(found[0])) continue;
    const [end, next] = [found.index + found[0].length, found.index + found[0].lastIndexOf(found[2] ?? "")];
    add(found.index + (/,? or (?:the )?$/i.exec(query.slice(found.index, next))?.index ?? 0), next, `, ${what.replace(/^\s*(?:\d+ ?(?:cases?|cs|bx|boxes|bags?|lbs?) (?:of )?|need |send |want )+/i, "").trim()} `);
    if (next + (found[2] ?? "").length < end) add(next + (found[2] ?? "").length, end, "");
  }
  // "No thanks on ketchup, chuck roll please"
  const asks = thenPlease(query);
  if (asks) add(...asks, ". need ");
  for (const [start, end] of matches(ONES_WITH, query)) add(start, end, "no ");
  for (const [start, end] of matches(ON_THE_COB, query)) add(start, end, "no ");
  // "Forgt the taro", "exept Dole", "bin the taro"
  for (const found of query.matchAll(/\b[a-z]{4,8}\b/gi)) if (spellNo(found[0].toLowerCase()) !== found[0].toLowerCase()) add(found.index, found.index + found[0].length, spellNo(found[0].toLowerCase()));
  for (const [start, end] of matches(/(?<=^|[,;.!?] ?|\b(?:and|but|please|pls|just|then) )bin (?=(?:the|that|those) [a-z]{3})/gi, query)) add(start, end, "drop ");
  // "A couple cases of skittles"
  for (const [start, end] of matches(/\b(?:a )?couple (?:of )?(?=(?:cases?|cs|boxes|bags|sacks|packs|trays) )/gi, query)) add(start, end, "2 ");
  for (const [start, end] of matches(/\b(?:a few|few|several) (?:of )?(?=(?:cases?|cs|boxes|bags|sacks|packs|trays) )/gi, query)) add(start, end, "3 ");
  // "Hey, could you guys send over 2 cases"
  for (const [start, end] of matches(/\b(?:can|could|would|will) (?:you|u|yall|y'all)(?: guys| all)? (?:please |pls |maybe )?(?:send|bring|get|drop (?:off|by))(?: (?:over|off|by))?(?: (?:us|me))?(?: over)?(?= (?:an? |some |\d|few|couple|several))/gi, query)) add(start, end, "send");
  // "Tomorrow morning" is tomorrow
  for (const [start, end] of matches(/(?<=\b(?:tomorrow|tmrw|today|(?:mon|tues|wednes|thurs|fri|satur|sun)day)) (?:early )?(?:morning|afternoon|evening|night|a\.?m\.?|p\.?m\.?)(?![a-z])/gi, query)) add(start, end, "");
  // "Brisket 4 cs now"
  if (!/\b(?:next|later|until|till?|hold)\b/i.test(query)) for (const [start, end] of matches(/(?<=\d ?(?:cs|cases?|bx|box(?:es)?|bags?|lbs?)),? (?:right )?now(?=\s*(?:$|[,.;!]))/gi, query)) add(start, end, "");
  // "Onion red 3 onion yellow 2 garlic 1": the shared reader cuts it into three, with only a space where each one ends.
  let at = 0;
  let before = -1;
  for (const part of splitOrder(query, { names: [...namesOf(items), "M&Ms", "M&M's", "M & M"] })) {
    const start = query.indexOf(part, at);
    if (start < 0) break;
    if (before >= 0 && start > before && /^ +$/.test(query.slice(before, start)) && /^[a-z]/i.test(part) && /\d/.test(query.slice(0, before))) add(before, start, ", ");
    at = before = start + part.length;
  }
  return edits;
}
function spelling(items: Item[], query: string): Edit[] {
  const edits: Edit[] = [];
  const clear = clearOf(edits);
  // "Turtle Chips Choco Churros" is the name, short word and all.
  let printedShort = shortNames.get(items);
  if (!printedShort) shortNames.set(items, (printedShort = namesOf(items).filter((name) => shortWords(name).some(([short]) => name.search(short) >= 0))));
  const names = printedShort.flatMap((name) => matches(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]"), "gi"), query));
  for (const [short, full] of shortWords(query)) {
    for (const [start, end] of matches(short, query)) {
      const edit: Edit = [start, end, full];
      if (clear(edit) && !names.some(([a, b]) => start < b && end > a)) edits.push(edit);
    }
  }
  // "Cookies no rasins" is cookies with no raisins. A word that's close to no food at all stays as it is.
  for (const found of query.matchAll(AFTER_A_NO)) {
    const word = found[0].toLowerCase();
    // So few letters may be a word nobody here has heard of: "no past orders".
    if (REAL_WORDS.has(word) || COMMON.has(word) || knows(items, word) || TURNS_DOWN.test(word) || (word.length < 5 && !strangeWord(word))) continue;
    const food = foodSlip(word);
    const listed = onList(items, word);
    // "Penuts" is close to a listed name too, and it's the same food.
    if (listed && listed !== word && stem(listed) !== stem(food)) continue;
    const edit: Edit = [found.index, found.index + word.length, food];
    if (food && food !== word && clear(edit)) edits.push(edit);
  }
  // "Snikers king size not almond": with a no in it, a brand has to be read before what's off it can be.
  const brands = saysNo(query) ? new Set(brandsOf(items).map((brand) => brand.toLowerCase()).filter((brand) => /^[a-z]{5,}$/.test(brand))) : undefined;
  if (brands) for (const found of query.matchAll(/\b[a-z]{6,}\b/gi)) {
    const word = found[0].toLowerCase();
    const brand = REAL_WORDS.has(word) || COMMON.has(word) || listedAs(items, word) ? "" : slip(word, brands);
    const edit: Edit = [found.index, found.index + word.length, brand];
    if (brand && clear(edit)) edits.push(edit);
  }
  for (const found of query.matchAll(THEN)) {
    const edit: Edit = [found.index + (found[1] ?? "").length, found.index + found[0].length, ". need "];
    if (clear(edit)) edits.push(edit);
  }
  // "Tnx", "please" and "hi" at either end are manners, and never change the answer.
  for (const pattern of [MANNERS_FIRST, MANNERS_LAST]) {
    const found = pattern.exec(query);
    const edit: Edit | undefined = found && found[0].length > 0 ? [found.index, found.index + found[0].length, ""] : undefined;
    if (edit && clear(edit) && /[a-z\d]/i.test(query.slice(0, edit[0]) + query.slice(edit[1]))) edits.push(edit);
  }
  return edits;
}
function meaning(items: Item[], query: string): Edit[] {
  const edits: Edit[] = [];
  const clear = clearOf(edits);
  // "Fruit platter: melon, pineapple" and "platter of melon, pineapple": what it's for, and then the order.
  const heading = query.length - withoutHeading(query).length || (PLATTER_OF.exec(query)?.[0].length ?? 0);
  if (heading > 0) edits.push([0, heading, ""]);
  // "White meat chicken" is chicken with no dark meat in it, and the other way around.
  const meats = matches(MEAT, query);
  const [meat] = meats;
  // "No wings or dark meat" is a no to both.
  const alsoNo = meat && /\b(?:no|not|without|except|skip|minus|avoid)\b[^,;.]*\b(?:and|or|nor)\W*(?:the |any )?$/i.test(query.slice(0, meat[0]));
  if (meat && !alsoNo && meats.length === 1 && (/\b(?:chicken|turkey|poultry|manok|birds?)\b/i.test(query) || /^\W*\w+ meat\W*$/i.test(query))) {
    const [, bird = "", bird2 = ""] = new RegExp(MEAT.source, "i").exec(query.slice(...meat)) ?? [];
    const other = /white/i.test(query.slice(...meat)) ? "dark" : "white";
    const edit: Edit = [...meat, `${bird || bird2 || (/\b(?:chicken|turkey|poultry|manok|birds?)\b/i.test(query) ? "" : "chicken")} no ${other} meat`];
    if (clear(edit)) edits.push(edit);
  }
  // "Rice and lunch meat, both halal": it's said once, for each of them.
  const both = BOTH.exec(query);
  if (both && clear([both.index, query.length, ""])) {
    const before = query.slice(heading, both.index);
    const parts = splitOrder(before, { names: namesOf(items) });
    let at = heading;
    const starts = parts.map((part) => (at = query.indexOf(part, at)));
    if (parts.length > 1 && !starts.includes(-1) && !parts.some((part) => /\b(?:not?|without)\b/i.test(part))) {
      for (const start of starts) edits.push([start, start, `${both[1]} `]);
      edits.push([both.index, query.length, ""]);
    }
  }
  // "What's cheaper, the frozen or chilled chuck roll": either one, so it leaves nothing out.
  // "Is your ground beef fresh or frozen" is a question, and no listing answers it.
  for (const [start, end] of /^\W*(?:is|are)\b/i.test(query) ? [] : matches(EITHER_WAY, query)) {
    const edit: Edit = [start, end, /\b(?:cheaper|better|which)\b[\w ,]*$/i.test(query.slice(0, start)) ? "," : " "];
    if (clear(edit)) edits.push(edit);
  }
  // "We own a small cafe, what do you carry": who's asking, then the question.
  const whose = WHOSE.exec(query);
  if (whose && clear([0, whose[0].length, ""])) edits.push([0, whose[0].length, ""]);
  // "2 cs eggs for our new place in Tumon. Opening Jan 15. - Ben", "we don't have an account yet, need eggs": about them, not the order.
  const goods = (said: string) => { const { words } = readRequest(said); return names(items, words) || isThing(items, words) || isBrand(items, words); };
  for (const about of ABOUT_THEM) {
    for (const [start, end] of matches(about, query)) {
      const edit: Edit = [start, end, ""];
      if (clear(edit) && !(/^\s*[-\u2013\u2014]/.test(query.slice(start, end)) && goods(query.slice(start, end).replace(/[^a-z' ]/gi, ""))) && (query.slice(0, start) + query.slice(end)).split(SPLIT).some(goods)) edits.push(edit);
    }
  }
  // "Top round qty 4 chilled", "black tiger 13/15 x4": how many, said after it. It isn't part of the name.
  for (const found of query.matchAll(HOW_MANY)) {
    const [start, end] = [found.index, found.index + found[0].length];
    // "Tomato 5x6" is a size.
    if (/\dx/i.test(query.slice(start - 1, start + 1))) continue;
    // "No 72 ea packs" is a size they don't want.
    if (/\b(?:no|not|without|w\/o|except|skip|minus|avoid|than|under|over)\W+(?:the |any |a )?$/i.test(query.slice(0, start + found[0].search(/\S/))) || /^\s*(?:packs?|cases?|cs|boxe?s?|ones?|size)\b/i.test(query.slice(end))) continue;
    // "Ground beef 8 x 10" is a pack when the list prints one.
    const pack = /(\d+) ?$/.exec(query.slice(0, start));
    const [, times] = /^\s*x ?(\d+)/i.exec(found[0]) ?? [];
    if (pack && times && !/[/\u2013-]\d+ ?$/.test(query.slice(0, start)) && items.some((item) => new RegExp(`(?<!\\d)${pack[1]} × ${times}(?!\\d)`).test(item.pack))) continue;
    const next = query.slice(end).split(/[,;\n]|\s+(?:x ?\d|qty|quantity|\d+ ?ea)/i)[0] ?? "";
    // "Taro qty 2 pita qty 3": the pita has its own count, on the list or not.
    const counted = /^\s*[a-z]{3}/i.test(next) && /^\s*(?:x ?\d|qty|quantity|\d+ ?ea)/i.test(query.slice(end + next.length));
    const edit: Edit = [start, end, start > 0 && !HOW_IT_COMES.test(next) && (counted || goods(next)) ? ", " : " "];
    if (clear(edit)) edits.push(edit);
  }
  // "Juicy drop pops" is a candy's name, and nobody is dropping the pops.
  for (const [start, end] of matches(/(?<!topps )\bjuicy drop (?=pops?\b|gumm|knock)/gi, query)) edits.push([start, end, "Topps Juicy Drop "]);
  // "Anything in ice cream besides chocolate" is the ice cream.
  const shelf = /^\W*(?:(?:do you have|have|got|need|want|show me|i|we|you)\s+)*(?:anything|everything|whatever(?: you have)?) in (?!place|lieu|stead|exchange|return|addition|front|with)(?:the )?(?=[a-z])/i.exec(query);
  if (shelf && goods(query.slice(shelf[0].length).split(/\b(?:besides|but|except|other|not|no|without|that)\b|[,;.?!]/i)[0] ?? "")) edits.push([0, shelf[0].length, ""]);
  // "Whipping cream and half and half": the last of it is one thing, and there's none here to list.
  const halves = /[\s,;&+]+(?:and |plus )?half ?(?:and|&|n|-and-) ?half\b/i.exec(query);
  if (halves && goods(query.slice(0, halves.index)) && /^\W*(?:$|[,;\n])/.test(query.slice(halves.index + halves[0].length))) {
    const at = halves.index + halves[0].search(/half/i);
    edits.push([halves.index, at, ", "], [at, halves.index + halves[0].length, "creamer"]);
  }
  // "Snickers but the king size only": it's the king size they're after.
  for (const [start, end] of matches(/(?<=[a-z\d]) but (?:just |only )?(?:the )?(?=[a-z\d][a-z\d ]{2,30} only\b)/gi, query)) edits.push([start, end, " "]);
  // "I don't want the corned brisket, just the plain one chilled": the brisket, and not corned.
  const plainOne = /\b(?:i|we) (?:don['\u2019]?t|do not) (?:want|need) (?:the |any )?([a-z]+) ([a-z ]+?),? (?:just|only) (?:the )?(?:plain|regular|normal)(?: ones?| kind)?\b/i.exec(query);
  if (plainOne && goods(plainOne[2] ?? "") && goods(`${plainOne[1]} ${plainOne[2]}`)) {
    edits.push([plainOne.index, plainOne.index + plainOne[0].length, `${plainOne[2]}`]);
    edits.push([query.length, query.length, `${/\bchilled\b/i.test(query) && !/\bfrozen\b/i.test(query) ? " preferred, frozen ok" : ""}, no ${plainOne[1]}`]);
  }
  // "No oat milk, just regular 2%": the milk is said once.
  const milk = /\b(?:no|not|without) (?:oat|almond|soy|coconut|rice|cashew) ?milk\b[\s,.;]*(?:but |and )?(?:just |only )?(?:the )?((?:regular|plain|normal|whole|2 ?%|two percent|reduced fat|low ?fat|full fat|homogenized)(?: (?:regular|2 ?%|two percent|reduced fat|low ?fat|one))*)(?! ?milk)(?=\W*$|[,;.])/i.exec(query);
  if (milk) edits.push([milk.index, milk.index + milk[0].length, `${milk[1]} milk`]);
  // "Meron ba kayong hipon at bangus": do you have shrimp and milkfish.
  const tagalog = /\b(?:meron|mayroon)(?: po)?(?: ba)?(?: po)?(?: kayo(?:ng)?)?(?=\s)/i.exec(query);
  if (tagalog) {
    edits.push([tagalog.index, tagalog.index + tagalog[0].length, "have"]);
    for (const [start, end] of matches(/\bat\b/gi, query)) edits.push([start, end, "and"]);
  }
  for (const at of linesByNumber(items, query)) edits.push([at, at, ","]);
  return edits;
}
/** The text with every edit made, and the way back to what they typed. */
function edited(query: string, edits: Edit[]): Read {
  edits.sort((a, b) => a[0] - b[0]);
  if (edits.length === 0) return { text: query, theirs: (piece) => piece };
  let text = "";
  let from = 0;
  /** Where each run of what's read starts, and where it is in what they typed. */
  const runs: { at: number; start: number; end: number; same: boolean }[] = [];
  const add = (start: number, end: number, said: string, same: boolean) => {
    if (said) runs.push({ at: text.length, start, end, same });
    text += said;
  };
  for (const [start, end, full] of edits) {
    add(from, start, query.slice(from, start), true);
    add(start, end, full, false);
    from = end;
  }
  add(from, query.length, query.slice(from), true);
  const back = (at: number, last: boolean) => {
    const run = [...runs].reverse().find((one) => one.at <= at) ?? { at: 0, start: 0, end: 0, same: true };
    return run.same ? run.start + at - run.at + (last ? 1 : 0) : last ? run.end : run.start;
  };
  let done = 0;
  const theirs = (piece: string) => {
    const next = text.indexOf(piece, done);
    const at = next >= 0 ? next : text.indexOf(piece);
    if (!piece || at < 0) return piece;
    done = at + piece.length;
    return query.slice(back(at, false), back(at + piece.length - 1, true));
  };
  return { text, theirs };
}
/** "2 romaine 1 iceberg 1 cilantro 30ct": with nothing but a number between them, each number in front of a thing starts a line. */
function linesByNumber(items: Item[], query: string): number[] {
  // "5 Gum 5 PTP Cobalt" is one name, number and all.
  const said = query.toLowerCase();
  const inName = namesOf(items).filter((name) => / \d/.test(name) && said.includes(name.toLowerCase())).map((name) => [said.indexOf(name.toLowerCase()), name.length] as const);
  const starts = [...query.matchAll(/(?<=[a-z\d][.)]?) +(?=\d{1,3} ?(?:x )?[a-z]{3,})/gi)].map(({ index }) => index).filter((at) => !inName.some(([from, long]) => at > from && at < from + long));
  if (starts.length === 0 || !/^[^\d]{0,40}\d/.test(query)) return [];
  const thing = (from: number, to: number) => {
    // "2 to 3 cases bananas" is one amount.
    if (/\b(?:to|or|by|for|at|x|of|from|about|than|and|the)\s*$/i.test(query.slice(from, to))) return false;
    const { words, amount, sizes } = readRequest(shortWords(query).reduce((said, [short, full]) => said.replace(short, full), query.slice(from, to).replace(/^.*[,;\n]/s, "")));
    return (amount !== undefined || sizes.length > 0) && (names(items, words) || isBrand(items, words) || isThing(items, words));
  };
  let from = 0;
  return starts.filter((at, i) => {
    if (!thing(from, at) || !thing(at, starts[i + 1] ?? query.length)) return false;
    from = at;
    return true;
  });
}
/** A slash or a comma left at either end of a line belongs to neither. */
const trimmed = (said: string) => said.replace(/ n$|^\s*(?:or|and) (?=\S)/gi, "").replace(/^[\s/&+,;:.\u2013\u2014-]+(?=\S)|[\s/&+,;:\u2013\u2014-]+$/g, "");

/** What comes before the first thing on a line: "Can I get a price on", "I need". */
const LINE_LEAD = /^\W*(?:(?:(?:hi|hello|hey|please|pls|so|also|just|can|could|may|would|i|we|you|u|guys|got|get|have|order|need|want|like|looking for|send|give|quote|bring|us|me|to|(?:(?:a|the|your) )?(?:prices?|pricing|cost|quote) (?:on|for|of))(?![a-z'\u2019]))[\s,:]*)+(?=[a-z\d])/i;
/** A heading is the whole thing they asked for: "2 cases of chicken thighs", and "a 50 lb bag of rice", with its "a". */
function asHeading(said: string, query: string): string {
  const whole = said.replace(/[\s,]+(?:(?:and|n|&|plus) )?an?$/i, "").replace(/[\s,]+(?:and|n|&|plus)$/i, "");
  const line = whole.replace(LINE_LEAD, "");
  const kept = /[a-z]{3}/i.test(line) ? line : whole;
  const at = query.indexOf(kept);
  const a = /^\d/.test(kept) && at > 0 ? /(?:^|[\s,;(])(an? )$/i.exec(query.slice(0, at))?.[1] : undefined;
  return a ? a + kept : kept;
}
/** Asking the price isn't something else in their question. */
const ASKS_PRICE = /^(?:(?:a|an|the|your|ur|what|whats|what's|is|are|how|much|price|prices|pricing|cost|quote|of|on|for|and|n|can|could|i|we|you|u|get|give|send|have|me|us|please|pls|need|want|each|per|case|it|them)(?:[\s,?.!]+|$))+$/i;

/** "We ran out of brisket need chuck roll": it's the chuck roll they're after. The brisket is still named. */
const RAN_DRY = /^\W*(?:(?:hi|hello|hey|h[aå]fa adai)\W+)?(?:(?:we|i)(?:['’]?(?:re|m|ve))? ?(?:are |have |just |all |almost )*)?(?:ran|run|running|out)(?: all)?(?: out)?(?: of| on)? (?:the |our )?((?:(?!\b(?:with|for|on|in|time|room|space|at)\b)[a-z ])+?)[\s,.;!]+(?:(?:so|and|we|i|now|just) )*(?:need|send|want|order|get)(?: us| me| some)* (?=[a-z\d])/i;

/* ---- The last look ---- */

const NEVER = "(?:no|not|never|nothing|without|w\\/o|minus|except(?: for)?|skip|avoid|omit|hold|exclud(?:e|ing)|other than|hates?|(?:do not|don['’]?t|does not|doesn['’]?t) (?:want|need|send|like|give|use|take|buy|get)(?: me| us)?)(?:\\s+(?:the|any|that|those|it|its|it['’]s|is|are))*\\s+";
/** "Not the frozen kind", "no bone-in ones": a listing that says so itself is out, on whichever line it is. */
const STATES: [said: string, is: (item: Item) => boolean][] = [
  ["frozen|froze", (item) => inState(item, "frozen") === true],
  ["fresh(?! ?(?:feet|hocks|spearmint|watermelon))", (item) => inState(item, "fresh") === true],
  ["chilled|refrigerated", (item) => /\bchill(?:ed)?\b/i.test(item.name) && item.category !== "drinks"],
  ["bone[ -]?in", ({ name }) => /\bbone[- ]in\b/i.test(name)],
  ["boneless", ({ name }) => /\bboneless\b/i.test(name)],
  ["skin[ -]?on", ({ name }) => /\bskin[- ]on\b/i.test(name)],
  ["skinless", ({ name }) => /\bskinless\b/i.test(name)],
];
function notThisWay(query: string): ((item: Item) => boolean)[] {
  return STATES.flatMap(([said, is]) => {
    const refused = new RegExp(`\\b${NEVER}(?:(?:${STATES.map(([one]) => one).join("|")}) (?:or|nor) )?(?:${said})\\b`, "gi");
    // "Frozen corn, and ribeye, not frozen": one line wants what the other doesn't, so each is read by itself.
    return refused.test(query) && !new RegExp(`\\b(?:${said})\\b`, "i").test(query.replace(refused, " ")) ? [is] : [];
  });
}

/**
 * The last look before anything is drawn: no row, close match, line, link, count or word on the page may be something they
 * named after a "no", however it got this far. Everything on the page comes from here.
 */
function lastLook(items: Item[], query: string, found: Found): Found {
  const { out, mild } = noIn(items, plainly(sizesOf(items, query)));
  const states = notThisWay(query);
  if (out.length === 0 && !mild && states.length === 0) return found;
  const foods = out.some(({ food }) => food) || undefined;
  // "Mixed vegetables, no peas": the bag doesn't say what's in the mix.
  const vegetable = (item: Item) => /^(?:vegetables|frozen-veg)$/.test(item.category);
  const mixed = out.some(({ words, is }) => words.length > 0 && items.some((item) => vegetable(item) && is(item)));
  const bad = (item: Item) => out.some(({ is }) => is(item)) || (mixed && vegetable(item) && /\bmix(?:ed)?\b|\bblend\b/i.test(item.name)) || states.some((is) => is(item)) || (mild && isHot(printed(item)));
  const keep = (list: Item[]) => list.filter((item) => !bad(item));
  /** With something left out of raw food, "only in the name or flavor" is raw food too: no chicken chips under "chicken, no dark meat". */
  const groups = (near: Near[], main: Item[]) => {
    const raw = [...main, ...near.filter(({ why }) => why !== "name").flatMap(({ list }) => list)].some(isSingle);
    return near.flatMap(({ why, list }) => apart(why, keep(list).filter((item) => why !== "name" || !raw || isSingle(item))));
  };
  const from = (name: string) => items.filter((item) => cutBase(item) === name);
  /** "Eggs and rice, no eggs": the eggs aren't something else in their question. */
  const refused = (said: string) => {
    const words = folded(readRequest(said).words).split(" ").filter((word) => word && !FILLER.test(word));
    if (words.length === 0) return false;
    return out.some((one) => (one.words.length > 0 ? one.words.every((word) => words.some((theirs) => stem(theirs) === stem(word))) : items.some((item) => words.every((word) => has(item, word))) && items.every((item) => !words.every((word) => has(item, word)) || one.is(item))));
  };
  const clean = (one: Found): Found => {
    const lines = one.lines?.map((line) => ({ ...line, list: keep(line.list), near: groups(line.near, line.list) }));
    const next = {
      ...one,
      foods,
      list: keep(one.list),
      near: groups(one.near, one.list),
      lines: lines?.filter(some),
      also: [...(one.also ?? []), ...(lines ?? []).filter((line) => !some(line)).map(({ said }) => said)].filter((said) => !refused(said)),
      sure: one.sure && keep(one.sure),
      cut: one.cut?.filter(({ name }) => from(name).length === 0 || !from(name).every(bad)),
      doubt: one.doubt && clean(one.doubt),
    };
    const left = [...next.list, ...next.near.flatMap(({ list }) => list), ...(next.lines ?? []).flatMap((line) => [...line.list, ...line.near.flatMap(({ list }) => list)])];
    // "We left out X" is only for when none of X is left to see.
    next.without = one.without?.filter((said) => !left.some((item) => folded(said).split(" ").every((word) => has(item, word)))).map((said) => (said === "sugar free" && /zero sugar/i.test(query) ? "zero sugar" : plural(query, said.replace(/(?<=[a-z]) (?:kinds?|types?|sorts?|styles?|ones?|flavou?red|scented)$/, ""))));
    return next;
  };
  const next = clean(found);
  return mixed && some(found) && !some(next) ? { ...next, unsure: true } : next;
}

/** What's in the catalog for this, best first. When the sentence isn't a plain search or order, nothing is, until they ask to see it. */
export const findItems = (items: Item[], query: string, answers = ""): Found => readThrough(items, query, answers);
/** The same while they're still typing: "romaine no" may be on its way to another word. */
const findSoFar = (items: Item[], query: string, answers = ""): Found => readThrough(items, query, answers, true);
/** Nothing listed, and the office gets their words. */
const askThem = (typed: string): Found => ({ request: { ...readRequest(typed), raw: typed.trim(), topic: undefined }, ...NOTHING, unsure: true });
/**
 * "Remove the ice cream, keep the butter and mangoes". What's cancelled goes as a whole name, so no "cream" is left over: it's never
 * looked for, listed, or said to be missing. When what they keep can't all be read, nothing is listed and the office gets their words.
 */
function cancelled(items: Item[], query: string, drops = false): { off: string[]; is: (item: Item) => boolean; kept: string } | "ask" | undefined {
  const said = cancelKeep(query, drops);
  if (!said || said === "ask") return said;
  // Half-and-half is one thing
  const off = splitOrder(said.cancelled.replace(/-and-/gi, "-zandz-"), { names: namesOf(items) }).flatMap((one) => one.split(SPLIT)).flatMap((one) => one.split(/\s+and\s+/i)).map((one) => one.replace(/-zandz-/g, "-and-").replace(/^(?:the|my|our) /i, "").trim()).filter(Boolean).map((one) => (/\d/.test(one) && readRequest(one).words) || one);
  const rows = new Set(off.flatMap((name) => { const { list, over, guess } = searched(items, name); return over || guess ? [] : list; }));
  return { off, is: (item) => rows.has(item) || off.some((name) => sideBySide(item, name)), kept: said.kept };
}
function withoutCancelled(items: Item[], typed: string, order: Exclude<ReturnType<typeof cancelled>, "ask" | undefined>): Found {
  const all = readThrough(items, order.kept, "");
  const stays = (item: Item) => !order.is(item);
  const near = (groups: Near[]) => groups.map((group) => ({ ...group, list: group.list.filter(stays) })).filter(({ list }) => list.length > 0);
  const lines = all.lines?.map((line) => ({ ...line, list: line.list.filter(stays), near: near(line.near) }));
  const found = { ...all, list: all.list.filter(stays), near: near(all.near), sure: all.sure?.filter(stays), lines };
  if (!some(found) || all.unsure || all.doubt || all.browse || all.request.topic || all.asks || lines?.some((line) => !some(line))) return askThem(typed);
  return { ...found, request: { ...all.request, raw: typed.trim() }, several: true, without: order.off.map((name) => asPrinted(items, name.toLowerCase())), cut: all.cut?.map((one) => ({ ...one, to: withDraft(one.to, typed) })) };
}
/** With a no in the middle, what comes after it is read as said, or they're asked. Their own words stay as they typed them. */
function readThrough(items: Item[], typed: string, answers: Answers, typing = false): Found {
  const query = inFull(typed);
  // "Party for 50" and no more: nothing in it to look for.
  if (!query && typed.trim()) return { request: { ...readRequest(""), raw: typed.trim() }, ...NOTHING };
  const order = cancelled(items, query);
  if (order) return order === "ask" ? askThem(typed) : withoutCancelled(items, typed, order);
  const after = middleOf(items, query);
  const { left, out } = setNamedAside(saidOutright(query, after, answers, "off"));
  let aside = out.length > 0 && hasGoods(items, left);
  if (after.length === 0 && !aside && query === typed) return lastCheck(items, query, searched(items, query), typing);
  // Until they say, none of it is listed, not even under what comes before.
  const refusing = saidOutright(query, after, answers, "no");
  const rows = (one: Found) => [one, ...(one.lines ?? [])].flatMap(allOf);
  let all = searched(items, aside ? left : saidOutright(query, after, answers, "off"));
  // "Chips, not packets": nothing there is a portion pack, so it's a question of how it comes.
  if (aside && out.some(({ said, is }) => /packets/.test(said) && !rows(all).some(is))) [aside, all] = [false, searched(items, saidOutright(query, after, answers, "off"))];
  const gone = aside ? out.filter(({ said, is }) => said && rows(all).some(is)).map(({ said }) => said) : [];
  const found = lastCheck(items, refusing, all, typing);
  const asks = after.filter((one) => one.asks).map(({ items }, i) => ({ said: items, answer: answers[i] }));
  const own = (one: Found): Found => ({
    ...one,
    request: { ...one.request, raw: typed.trim(), topic: asks.length > 0 ? undefined : one.request.topic },
    cut: one.cut?.map((cut) => ({ ...cut, to: withDraft(cut.to, typed) })),
    doubt: one.doubt && own(one.doubt),
    without: gone.length > 0 ? [...(one.without ?? []), ...gone] : one.without,
    gone: one.gone || (gone.length > 0 && !some(one)),
  });
  return { ...own(found), several: after.length > 0 || found.several, asks: asks.length > 0 ? asks : undefined };
}
const hasGoods = (items: Item[], said: string) => { const { words } = readRequest(said); return names(items, words) || isThing(items, words) || isBrand(items, words); };
function middleOf(items: Item[], query: string) {
  const listed = [...namesOf(items)];
  return afterNo(query, {
    // "Green and yellow" is two kinds, and "rice and beans" is on two lines here. "Half & Half" is one thing.
    split: (text) => splitOrder(text, { names: listed }).flatMap((one) => {
      const two = one.split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean);
      const { list, over, guess } = two.length > 1 ? findOne(items, readRequest(one), "") : { ...NOTHING, list: items };
      return two.length > 1 && (two.every((word) => COLOR.test(word.toLowerCase())) || list.length === 0 || over || guess) ? two : [one];
    }),
    goods: (said) => { const { words } = readRequest(said); return names(items, words) || isThing(items, words) || isBrand(items, words); },
    maker: (said) => isBrand(items, readRequest(said).words),
    how: (said) => folded(said).split(" ").every((word) => COMES_IN.test(word) || describes(word) || CHANGES.has(word) || KINDS_OF.has(word)),
    another: (before, said) => {
      if (!folded(said).split(" ").every((word) => COLOR.test(word) || KIND_OR_SIZE.test(word) || isFlavor(word))) return false;
      const { list, over, guess } = findOne(items, readRequest(`${before.replace(/[\s,;]+$/, "")} ${said}`), "");
      return list.length > 0 && !over && !guess;
    },
    plain: (said) => unsureWords(said, (word) => knows(items, word)).length === 0,
    sameKind: (before, not, next) => {
      const no = ruledOutOf(items, `${before.replace(/[\s,]+$/, "")}, no ${not}, ${next}`);
      if (no.within) return true;
      const allergen = (said: string) => dietRequest(`no ${said}`)?.foods.some((food) => ALLERGEN.test(food));
      return Boolean(allergen(not) && allergen(next));
    },
  });
}
const KIND_OR_SIZE = /^(?:plain|original|regular|classic|jumbo|xl|large|medium|small|mini|\d[\d./]*|lbs?|oz|ct|count|kg|g|l|ml|gal|pack|pk|dozen|\d+[a-z]+)$/;
const COLOR = /^(?:red|green|yellow|orange|white|purple|black|gold|dark)$/;
/** "Snacks, no peanuts, milk" may be one list of what they can't have. */
const ALLERGEN = /^(?:peanuts?|nuts?|almonds?|cashews?|milk|dairy|eggs?|wheat|gluten|soy|sesame|fish|shellfish|shrimps?|crabs?)$/i;
/**
 * All that a row prints about itself: its name, brand, pack and kind. A shelf of two kinds ("Gum and mints") doesn't say which one
 * it is, and the note under a row is how to order it.
 */
function printedOn(item: Item): string {
  const shelf = shelfOf(item.category)?.label ?? "";
  return [fullName(item), item.brand, item.pack, / and /.test(shelf) ? (/^Frozen/.exec(shelf)?.[0] ?? "") : shelf].join(" ");
}
/** "Juicy Drop" is a candy, and nothing to drop. */
const juicy = (text: string) => text.replace(/\bjuicy drop\b/gi, "juicydrop");
/** Does this row print something these words say no to? */
export const refusesRow = (text: string, item: Item, typing = false) => printsRefused(juicy(text), juicy(printedOn(item)), typing) || namedAside(text, item);
/** For the question box: they turn down the row they picked, or have moved on ("not this one"). */
export const turnsDown = (text: string, item: Item) => turnsAway(juicy(text), juicy(fullName(item)), juicy(printedOn(item))) || namedAside(text, item);
/** The shared last check, after everything here: a row that prints what they said no to never shows, whichever list it's in. */
function lastCheck(items: Item[], query: string, found: Found, typing = false): Found {
  if (refusals(juicy(query)).refused.length === 0 && setNamedAside(query).out.length === 0) return found;
  const seen = new Map<Item, boolean>();
  // "No lettuce, just romaine": the romaine is a lettuce, and that word in the no isn't about it.
  let own = query;
  const kinds = [...query.matchAll(NO_JUST)].flatMap((said) => (sameOrKind(items, said[2], said[3]) === "kind" ? [{ all: said[0], left: `${said[1]}${said[3]}`, is: new Set(allOf(answered(items, bareName(said[3])))) }] : []));
  for (const { all, left } of kinds) own = own.replace(all, left);
  const stays = (item: Item) => {
    const known = seen.get(item) ?? !refusesRow(kinds.some(({ is }) => is.has(item)) ? own : query, item, typing);
    seen.set(item, known);
    return known;
  };
  const near = (groups: Near[]) => groups.map((group) => ({ ...group, list: group.list.filter(stays) })).filter(({ list }) => list.length > 0);
  const check = (one: Found): Found => {
    // "Gum... no wait, cookies": a pellet pack that doesn't print "gum" was still found by that word, so the whole line goes.
    const lines = one.lines?.map((line) => (printsRefused(juicy(query), juicy(line.said), typing) ? { ...line, list: [], near: [] } : { ...line, list: line.list.filter(stays), near: near(line.near) }));
    // A line with nothing left is named, so it doesn't go missing from their order.
    const emptied = lines?.filter((line, i) => !some(line) && some(one.lines?.[i] ?? line)) ?? [];
    const next = { ...one, list: one.list.filter(stays), near: near(one.near), sure: one.sure?.filter(stays), lines: lines?.filter((line) => !emptied.includes(line)), also: emptied.length > 0 ? [...(one.also ?? []), ...emptied.map(({ said }) => said)] : one.also, doubt: one.doubt && check(one.doubt) };
    if ([...seen.values()].every(Boolean) && emptied.length === 0) return one;
    const cut = one.cut?.filter(({ name }) => !printsRefused(juicy(query), name, typing));
    // Nothing is left of it, so a person reads their words.
    return some(one) && !some(next) ? { request: one.request, ...NOTHING, unsure: true } : { ...next, cut: cut?.length ? cut : undefined };
  };
  return check(found);
}
/** While a word is being typed, every item with a word that starts that way is listed too, so nothing they're on the way to comes and goes. */
export function whileTyping(items: Item[], query: string, answers = ""): Found {
  const found = findSoFar(items, query, answers);
  const typed = folded(query).split(" ").filter(Boolean);
  const last = typed.pop() ?? "";
  if (!last || /[^a-z\d&'\u2019./ -]/i.test(query) || /\s$/.test(query) || saysNo(query) || refusals(juicy(query)).refused.length > 0 || (found.request.topic && typed.length > 0) || found.browse || (found.lines?.length ?? 0) > 0) return found;
  const shown = new Set([...found.list, ...found.near.flatMap(({ list }) => list)]);
  const begun = items.filter((item) => !shown.has(item) && typed.every((word) => has(item, word)) && folded(printedOn(item)).split(" ").some((word) => word.startsWith(last)));
  if (begun.length === 0) return found;
  return some(found) ? { ...found, list: [...found.list, ...begun] } : { request: { ...found.request, topic: undefined }, ...NOTHING, list: begun, guess: "start" };
}
/** What the search itself finds, before the last check. */
export function searched(items: Item[], query: string): Found {
  try {
    return find(items, query);
  } catch {
    // Whatever goes wrong in here, the page stays up with their words in the box and a way to ask.
    const raw = query.trim();
    return { request: { raw, text: raw, words: "", must: [], raws: false, sizes: [], diets: [] }, ...NOTHING, unsure: raw !== "" };
  }
}
/** "Drinks, no cans", "not in bottles" */
const NO_PACK = /\b(?:no|not(?: in)?|without|nothing in|don['\u2019]?t want) (?:any |the )?(?:(?:plastic|glass|tin|paper|big|small) )?(?:cans?|bottles?|jars?|bags?|box(?:es)?|cartons?|packets?|pouch(?:es)?|tubs?|sacks?|tins?)\b/i;
function find(items: Item[], query: string): Found {
  const { text, theirs } = asRead(items, query);
  const [, dry = ""] = RAN_DRY.exec(text) ?? [];
  const after = dry ? text.replace(RAN_DRY, "") : text;
  const goods = (said: string) => names(items, readRequest(said).words) || isThing(items, readRequest(said).words);
  const over = dry !== "" && goods(dry) && goods(after);
  const read = over ? after : text;
  // Only a PO number, or only a name: there's nothing in it to look for.
  if (query.trim() && !read.trim()) return { request: { ...readRequest(""), raw: query.trim() }, ...NOTHING, unsure: true };
  // The very thing they turned down, by its other name, or a swap they don't want: a person reads it.
  // No row says what country it's from, so "not Korean" can't be answered from here.
  if ((NOT_FROM.test(query) && !namedFor(items, query)) || NO_SWAP.test(query) || TWO_SWAPS.test(query) || [...read.matchAll(NO_JUST)].some((said) => sameOrKind(items, said[2], said[3]) === "same")) return { request: { ...readRequest(""), raw: query.trim() }, ...NOTHING, unsure: true };
  const found = answered(items, read);
  /** "2 lobster tails" isn't the turkey's: a drawing goes with something that's on the page. */
  const drawn = (one: Found) => {
    const rows = [one, ...(one.lines ?? [])].flatMap(({ list, near }) => [...list, ...near.flatMap((group) => group.list)]);
    return one.asked || rows.length === 0 ? one.cut : one.cut?.filter(({ name }) => !items.some((item) => cutBase(item) === name) || rows.some((item) => cutBase(item) === name));
  };
  const put = (one: Found): Found => {
    // Two lines that both come back as the same words, or as all of them, are named the way they were read.
    const typed = one.lines?.map((line) => theirs(line.said).trim()) ?? [];
    const lines = one.lines?.map((line, i) => {
      const said = asHeading(trimmed(typed[i] === query.trim() || typed.filter((one) => one === typed[i]).length > 1 ? line.said : (typed[i] ?? line.said)), query);
      // "Red, green, yellow bell pepper": "red" by itself isn't a thing, so its line is the red bell pepper.
      const full = asHeading(trimmed(line.said), query);
      return { ...line, said: full.length > said.length && /^[a-z]+$/i.test(said) && !goods(said) && full.toLowerCase().split(" ").includes(said.toLowerCase()) ? full : said };
    });
    // An amount, a day or a PO number isn't something else they asked about.
    const also = one.also?.map((said) => trimmed(theirs(said))).filter((said) => !onlyNumbers(said) && !ASKS_PRICE.test(said));
    if (over && some(one)) also?.push(dry);
    // The list prints sizes and counts, and hardly ever what it comes in.
    const packed = NO_PACK.test(query) && some(one);
    // "Not breaded" isn't about bread.
    const without = /\bbreaded\b/i.test(query) && !/\bbread\b/i.test(query) ? one.without?.map((said) => said.replace(/\bbread\b/i, "breaded")) : one.without;
    return {
      ...one,
      request: { ...one.request, raw: query.trim() },
      // The form gets every word as they typed it.
      cut: drawn(one)?.map((cut) => (read === query ? cut : { ...cut, to: withDraft(cut.to, query) })),
      lines,
      also: over && some(one) ? (also ?? [dry]) : also,
      without,
      going: packed ? "Ask us how this comes packed." : one.going,
      doubt: one.doubt && put(one.doubt),
    };
  };
  return put(found);
}
const answered = (items: Item[], query: string): Found => everyKind(items, query) ?? noneOf(items, query) ?? settled(items, query);
const US = "(?:u\\.?s\\.?a?\\.?|american)(?![a-z.])";
const NZ = "(?:n\\.?z\\.?|new zealand)(?![a-z])";
const PRINTS_US = /\bU\.?S\.?(?![a-z])/;
const PRINTS_FROM = /^(?:u\.?s\.?a?\.?|american|n\.?z\.?|new zealand)$/i;
const PRINTS_NZ = /\bNZ\b|new zealand/i;
/** "US not New Zealand", "not US", and "chuck roll US" at the end of a line. "Send us", "to us" is only them. */
const FROM = new RegExp(`[\\s,(]+(?:(?:(${US}|${NZ})(?: (?:only|ones?|beef))?[\\s,]+)?(?:and |but )?(?:not|no|instead of|rather than) (?:from )?(?:the )?(${US}|${NZ})(?: ones?)?|(?<=[a-z]{3}\\s+)(?<!\\b(?:to|for|with|send|give|get|tell|call|quote|from|let|text|email|contact|reach|help|show|ship|bring|sell|of|by|near|than)\\s+)(u\\.?s\\.?a?\\.?(?![a-z.]))(?: only)?)\\)?(?=\\s*(?:$|[,;.!?\\n+]))`, "gi");
/** "Leaner than 73", "80% or leaner". */
const LEAN = /[\s,(]+(?:that['\u2019]?s |thats |is )?(?:(leaner|higher|better|more) than (\d\d)|(fattier|lower|less(?: lean)?) than (\d\d)|(?:at least )?(\d\d) ?(?:%|percent)? (?:lean )?(?:or|and) (?:leaner|higher|better|up|above))(?: ?(?:%|percent|\/ ?\d\d))?(?: lean)?\)?(?=\s*(?:$|[,;.!?\n+]))/gi;
/**
 * What the names print about one line, read by itself: where it's from, and how lean. A row that prints what they asked for is
 * the answer, one that prints the other is off, and one that prints neither might be it.
 */
function byPrint(items: Item[], query: string): Found | undefined {
  const asks: { at: number; fits: (item: Item) => boolean | undefined }[] = [];
  let wanted = query.replace(LEAN, (_: string, up: string | undefined, over: string | undefined, down: string | undefined, under: string | undefined, least: string | undefined, at: number) => {
    const lean = (item: Item) => +(/(\d\d)%/.exec(item.name)?.[1] ?? 0);
    asks.push({ at, fits: (item) => lean(item) > 0 && (up ? lean(item) > +(over ?? 0) : down ? lean(item) < +(under ?? 0) : lean(item) >= +(least ?? 0)) });
    return "";
  });
  if (asks.length === 0) wanted = query.replace(FROM, (all: string, want: string | undefined, not: string | undefined, alone: string | undefined, at: number) => {
    const isUs = (said: string) => new RegExp(`^${US}`, "i").test(said);
    const refused = not ? (isUs(not) ? "us" : "nz") : "";
    // "Shrimp is a no from us" is who's saying it.
    if ((want && isUs(want) === (refused === "us")) || /\bfrom us\b/.test(all)) return all;
    const asked = want || alone ? (isUs(want ?? alone ?? "") ? "us" : "nz") : "";
    const gone = [...query.slice(0, at)].length - query.slice(0, at).replace(FROM, "").length;
    asks.push({ at: at - gone, fits: (item) => {
      const from = PRINTS_US.test(item.name) ? "us" : PRINTS_NZ.test(item.name) ? "nz" : "";
      return from === "" ? undefined : asked ? from === asked : from !== refused;
    } });
    return "";
  });
  if (asks.length === 0 || !/[a-z]{3}/i.test(wanted)) return undefined;
  const all = readPlainly(items, wanted);
  if (!some(all) || all.unsure || all.doubt) return undefined;
  const parts = splitOrder(wanted, { names: namesOf(items) });
  let from = 0;
  const ends = parts.map((part) => (from = Math.max(from, wanted.indexOf(part, from) + part.length)));
  const whole = splitOrder(query, { names: namesOf(items) });
  const askFor = (said: string) => asks.find(({ at }) => { const i = ends.findIndex((end) => at <= end); return folded(parts[i] ?? "") === folded(said) || folded(parts[i] ?? "").includes(folded(said)); });
  const sorted = (one: Pick<Found, "list" | "near">, fits: (item: Item) => boolean | undefined) => {
    const rows = [...one.list, ...one.near.filter(({ why }) => why !== "name").flatMap(({ list }) => list)];
    return { list: rows.filter((item) => fits(item)), near: apart("confirm", rows.filter((item) => fits(item) === undefined)) };
  };
  if (!all.lines) {
    const [one] = asks;
    const found = one && asks.length === 1 ? { ...all, ...sorted(all, one.fits), over: false } : undefined;
    return found && some(found) ? { ...lastLook(items, wanted, found), cut: found.cut?.map((cut) => ({ ...cut, to: withDraft(cut.to, query) })) } : { request: all.request, ...NOTHING, unsure: true };
  }
  const lines = all.lines.map((line) => { const ask = askFor(line.said); return ask ? { ...line, said: whole.length === parts.length ? (whole.find((part) => folded(part).startsWith(folded(line.said))) ?? line.said) : line.said, ...sorted(line, ask.fits), over: false, maybe: true } : line; });
  if (!lines.every(some)) return undefined;
  const rows = [...new Set(lines.flatMap(({ list }) => list))];
  const near = ORDER.flatMap((why) => apart(why, [...new Set(lines.flatMap((line) => line.near.filter((group) => group.why === why).flatMap(({ list }) => list)))].filter((item) => !rows.includes(item))));
  return { ...lastLook(items, wanted, { ...all, list: rows, near, lines, over: lines.some((line) => line.over || line.list.length === 0) }), cut: all.cut?.map((cut) => ({ ...cut, to: withDraft(cut.to, query) })) };
}
/** One reading after another. When a sentence is held, it may be one where they say what goes and what stays, or name something nobody here lists. */
function settled(items: Item[], query: string): Found {
  const off = checked(items, query, letOff(items, query) ?? besideIt(items, query));
  if (off) return off;
  const sold = checked(items, query, notSold(items, query));
  if (sold) return sold;
  const straight = (text: string) => byPrint(items, text) ?? withoutLine(items, text, setAside(text)) ?? lastLook(items, text, readPlainly(items, text));
  const found = straight(query);
  if ((some(found) && !found.doubt) || found.browse || found.request.topic || found.gone || found.only) return found;
  const clear = (one: Found | undefined) => (one && some(one) && !one.doubt && !one.unsure ? one : undefined);
  return clear(notInForm(items, query)) ?? clear(checked(items, query, notListed(items, query, straight))) ?? found;
}
/** The whole sentence once more: a row that any part of it rules out isn't an answer, however the rest was read. Then it's held. */
function checked(items: Item[], query: string, found: Found | undefined): Found | undefined {
  if (!found || !some(found)) return undefined;
  const no = noIn(items, plainly(sizesOf(items, query)));
  if (no.unread) return found;
  const stems = (said: string) => folded(said).split(" ").map(stem).sort().join(" ");
  // What they let go of has been taken off already.
  const others = no.out.filter(({ said }) => !found.without?.some((name) => stems(name) === stems(said)));
  const rows = [...found.list, ...found.near.flatMap(({ list }) => list), ...(found.lines ?? []).flatMap((line) => [...line.list, ...line.near.flatMap(({ list }) => list)])];
  return others.some(({ is }) => rows.some(is)) ? undefined : found;
}
/** "Cancel the oxtail keep the tripe", "ribeye or eggs but no eggs", "ribeye and brisket, just the second one". */
function letOff(items: Item[], query: string): Found | undefined {
  // "Topps Juicy Drop Pops" is a candy's name.
  const said = turnedNames(items).some((name) => query.search(name) >= 0) ? undefined : letGo(query);
  /** "Chicken thighs and wings, no thighs": the line has its last word, and all the rest of the no. */
  const same = (a: string, b: string) => {
    const [line, no] = [a, b].map((one) => folded(readRequest(one).words).split(" ").map(stem));
    return line !== undefined && no !== undefined && (line.join(" ") === no.join(" ") || (line.at(-1) === no.at(-1) && no.every((word) => line.includes(word))));
  };
  const cut = (text: string) => splitOrder(text, { names: namesOf(items) }).flatMap((one) => one.split(SPLIT)).map((one) => one.trim()).filter((one) => /[a-z]{3}/i.test(one));
  // "Snickers and eggs, scratch eggs": they asked for it and then took it back, so it's a line of the order and not something in their food.
  const back = said && cut(said.wanted).filter((part) => !said.names.some((name) => same(part, name)));
  if (said && back && back.length > 0 && back.length < cut(said.wanted).length) return withoutLine(items, query, { wanted: back.join(", "), names: said.names, told: true });
  if (said) {
    // "5 cs ice cream; cancel vanilla" is a flavor of it, and most names don't say. Without a "keep", that has its own way of being read.
    const flavors = said.names.map((name) => folded(name).split(" ")).filter((words) => words.every((word) => FLAVOR_STEMS.has(stem(word)) || word === "chocolate"));
    const flavor = flavors.length > 0 && readPlainly(items, said.wanted).list.some((item) => !isSingle(item) && flavors.some((words) => words.every((word) => has(item, word))));
    if (flavor && !/\b(?:keep|send|double)\b/i.test(query)) return undefined;
    const refused = said.names.some((name) => IN_FOOD.test(name));
    const found = withoutLine(items, query, { ...said, told: true });
    if (found && refused && !said.sure && ![...found.list, ...found.near.flatMap(({ list }) => list)].every(isSingle)) return undefined;
    return found && { ...found, foods: found.foods || refused || flavor || undefined, over: found.over || flavor };
  }
  const last = lastNo(query);
  if (last) {
    const parts = cut(last.wanted);
    const kept = parts.filter((part) => !same(part, last.no));
    return parts.length > 1 && kept.length > 0 && kept.length < parts.length ? withoutLine(items, query, { wanted: kept.join(", "), names: [last.no], told: true }) : undefined;
  }
  const which = WHICH_ONE.exec(query);
  const both = which ? cut(query.slice(0, which.index)) : [];
  const [first = "", second = ""] = both;
  if (!which || both.length !== 2) return undefined;
  return withoutLine(items, query, /first|1st/i.test(which[1] ?? "") ? { wanted: first, names: [second], told: true } : { wanted: second, names: [first], told: true });
}
/** "2 cs skittles, no chicken thighs, and 2 cs ketchup": a cut of meat is a line of its own, and not something in the candy. */
function besideIt(items: Item[], query: string): Found | undefined {
  const names: string[] = [];
  // "Rice + cilantro - chicken thighs": with a plus in front, that dash is a no.
  const wanted = query.replace(/^([^,;\n]*\S \+ [^,;\n]*\S) - (?=[a-z ]+$)/i, "$1 no ").replace(/(?:^|[\s,;(]+)(?:(?:and|but) )?(?:no|not|skip|without)(?: the| any)? ([a-z]+(?: [a-z]+){1,2})\)?(?=\s*(?:$|[;\n]|,\s*(?:(?:and|plus|also) )*\d|,?\s+(?:and|plus|also) \d))/gi, (all: string, name: string) => {
    const { list, guess, over } = findOne(items, readRequest(name), name);
    if (guess || over || list.length === 0 || !list.every((item) => RAW_MEAT.test(item.category) && isSingle(item) && folded(name).split(" ").every((word) => has(item, word)))) return all;
    names.push(name);
    return ", ";
  });
  const asked = wanted.replace(/^[\s,;]+|[\s,;]+$/g, "");
  if (names.length === 0 || saysNo(asked) || !/[a-z]{3}/i.test(asked)) return undefined;
  const all = readPlainly(items, asked);
  // "Pork, no pork belly" is about the pork, and that's read as it always was.
  const rows = [...all.list, ...all.near.filter(({ why }) => why !== "name").flatMap(({ list }) => list)];
  // "Wings, no chicken thighs", "mackerel, no salay batang": both are one plain cut or fish, so taking one off is clear.
  if (rows.some(({ category }) => RAW_MEAT.test(category)) && !all.lines && !(rows.every(isSingle) && !/^\W*(?:fish|isda|guihan|seafood|chicken|beef|pork|meat|poultry)\W*$/i.test(asked) && names.every((name) => rows.every((item) => !has(item, name.split(" ").at(-1) ?? "") || findOne(items, readRequest(name), name).list.includes(item))))) return undefined;
  return withoutLine(items, query, { wanted: asked, names, told: true });
}
/** Could it be in this item, without its name saying so? Never in one plain food, and no cucumber is in a candy bar. */
function mayHold(kind: Elsewhere | "cut", item: Item): boolean {
  if (isSingle(item) || kind === "cut" || kind === "goods") return false;
  if (kind === "pantry") return true;
  if (kind === "vegetable") return /^(?:drinks|juice|vegetables|frozen-veg)$/.test(item.category);
  if (kind === "starch") return /^(?:frozen-meals|sauces)$/.test(item.category);
  return RAW_MEAT.test(item.category) || /^(?:frozen-meals|sauces|chips)$/.test(item.category);
}
/** What kind of food a name is when nothing here has it, or nothing when something does. */
function nowhere(items: Item[], name: string): Elsewhere | "cut" | undefined {
  const words = folded(name).split(" ");
  const last = words[words.length - 1] ?? "";
  // The rice here is Calrose.
  if (/^(?:(?:spring|salad|mesclun|baby greens?) mix(?:es)?|mesclun|spring greens?)$/.test(words.join(" "))) return items.some((item) => words.every((word) => has(item, word))) ? undefined : "vegetable";
  if (/^(?:jasmine|basmati)(?: rice)?$/.test(words.join(" "))) return "starch";
  if (/^cuts?$/.test(last)) return words.length > 1 && !items.some((item) => words.every((word) => has(item, word.replace(/^cuts$/, "cut")))) ? "cut" : undefined;
  const kind = /^(?:nuts?|sesame)$/.test(last) || words.some(turns) ? undefined : elsewhere(last);
  if (!kind || items.some((item) => has(item, last))) return undefined;
  const { list, near } = findOne(items, readRequest(name), name);
  return list.length > 0 || near.some(({ why }) => why !== "dish") ? undefined : kind;
}
/** "2 cs iceberg, no cucumbers": there's no cucumber here, so the order reads as it does without it, and the cucumbers are left out, not missing. Where it could be in what they want, it's still a question. */
function notSold(items: Item[], query: string): Found | undefined {
  if (/allerg|intoleran|celiac|coeliac|\bdiet/i.test(query) || dietRequest(query)?.kind === "suitable") return undefined;
  const gone: { name: string; kind: Elsewhere | "cut" }[] = [];
  let open = false;
  const left = query.replace(NO_THING, (all: string, said: string, at: number) => {
    const names = eachOf(said);
    const out = names.flatMap((name) => { const kind = nowhere(items, name); return kind ? [{ name, kind }] : []; });
    if (out.length === 0) return all;
    gone.push(...out);
    // "No cucumbers, tomatoes": the tomatoes may be either.
    const next = /^\s*,\s*([^,;.\n]*)/.exec(query.slice(at + all.length))?.[1] ?? "";
    if (next && !/\(/.test(all) && !/\d|\b(?:need|send|want|keep|double|please|pls|just|only|no|not|also|plus|and)\b/i.test(next)) open = true;
    const kept = names.filter((name) => !out.some((one) => one.name === name));
    return kept.length > 0 ? `, no ${kept.join(" or ")}` : ", ";
  }).replace(/(?:\s*,)+\s*(?=[,;:.!\n)]|$)/g, "").replace(/^[\s,;:.]+/, "").trim().replace(/(^|[,;.]\s*)(?:just )?(?:keep|double) (?:the )?/gi, "$1");
  if (gone.length === 0 || open || !/[a-z]{3}/i.test(left)) return undefined;
  const found = answered(items, left);
  if (!some(found) || found.doubt || found.request.topic) return undefined;
  const holds = (item: Item) => gone.some(({ kind }) => mayHold(kind, item));
  const near = (groups: Near[]) => groups.filter(({ why, list }) => why !== "name" || !list.some(holds));
  const kept = { ...found, near: near(found.near), lines: found.lines?.map((line) => ({ ...line, near: near(line.near) })) };
  // "Brisket" is the plain ones, though one of them is corned.
  const sides = (kept.lines ?? [kept]).map((line) => [...line.list, ...line.near.flatMap(({ list }) => list)]);
  if (sides.some((rows) => rows.length === 0 || (rows.some(holds) && !rows.some(isSingle)))) return undefined;
  // "Anchovys" is said back as anchovies
  const names = [...new Set(gone.map(({ name }) => name.toLowerCase().replace(/([^aeiou])ys$/, "$1ies")))];
  return { ...kept, without: [...new Set([...(found.without ?? []), ...names])], cut: found.cut?.map((one) => ({ ...one, to: withDraft(one.to, query) })) };
}
/** "Cheddar, not shredded": a name that says it comes that way is off, one that says another way is it, and the rest might be. */
function notInForm(items: Item[], query: string): Found | undefined {
  const forms: string[] = [];
  const left = query.replace(NOT_FORM, (_: string, form: string, other = "") => (forms.push(form, other), "")).replace(UNFORMED, (_: string, form: string) => (forms.push(form), "")).trim();
  const said = forms.filter(Boolean).map((form) => stem(form.toLowerCase()));
  if (said.length === 0 || !/[a-z]{3}/i.test(left) || saysNo(left)) return undefined;
  const found = everyLine(items, query, left, (item) => {
    if (said.some((form) => has(item, form))) return false;
    if (!RAW_MEAT.test(item.category) && !/cheese|cheddar|\bjack\b/i.test(item.name)) return true;
    return SAYS_FORM.test(item.name) ? true : undefined;
  }, "confirm", 1);
  return found && some(found) ? found : undefined;
}
/** "Milk, no lactaid": nothing here has that name, so it takes nothing off, and it's left out by name. "Brisket or frobnitz" is the brisket, and the other is named. */
function notListed(items: Item[], query: string, read: (text: string) => Found): Found | undefined {
  if (/allerg|intoleran|celiac|coeliac|\bdiet/i.test(query)) return undefined;
  const nobody = (word: string) => !onList(items, word) && !knows(items, word) && !REAL_WORDS.has(word) && !DIET.test(`no ${word}`) && !DIET.test(`${word} free`) && !slip(word, COMMON) && !foodSlip(word) && !dietRequest(`no ${word.replace(/(.)\1/g, "$1")}`)?.foods.length && !dietRequest(`no ${word}`)?.foods.length && !(dietRequest(`${word} free`)?.foods.length);
  const said: string[] = [];
  const also: string[] = [];
  let described = "";
  const left = query.replace(AT_THE_END, (all: string, no = "", not = "", name: string, at: number) => {
    const words = folded(name).split(" ");
    if (TURNS_DOWN.test(name) || !words.every(nobody) || !/[a-z]{3}/i.test(query.slice(0, at))) return all;
    if (not) {
      if (words.length > 1) return all;
      described = name;
    }
    else (/^or$/i.test(no) ? also : said).push(name);
    return "";
  });
  if (left === query) return undefined;
  const found = read(left);
  return { ...found, over: found.over || also.length > 0 || described !== "", also: [...(found.also ?? []), ...also], without: said.length > 0 ? [...new Set([...(found.without ?? []), ...said.map((name) => name.toLowerCase())])] : found.without, going: described ? `The list doesn’t say whether it’s “${described}”.` : found.going, cut: found.cut?.map((one) => ({ ...one, to: withDraft(one.to, query) })) };
}

/* ---- One "only" or one "no" for every line ---- */

/** Each line has the rows it has by itself, less the ones that say they're something else. The ones that don't say might be it. */
function everyLine(items: Item[], query: string, rest: string, fits: (item: Item) => boolean | undefined, unsaid: Why = "confirm", least = 2): Found | undefined {
  const no = noIn(items, plainly(sizesOf(items, rest)));
  if (no.unread || no.open) return undefined;
  const all = no.out.length > 0 ? no.left : rest;
  const ok = (item: Item) => (no.out.some(({ is }) => is(item)) || (no.mild && isHot(printed(item))) ? false : fits(item));
  const parts: string[] = [];
  for (const piece of splitOrder(all, { names: [...namesOf(items), "M&Ms", "M&M's", "M & M"] }).flatMap((one) => one.split(SPLIT)).flatMap((one) => run(items, one))) {
    const part = piece.trim().replace(/^(?:only|just|and|also)\s+(?=[a-z\d])/i, "");
    if (!part || ONLY_ASKING.test(part)) continue;
    if (parts.length > 0 && (onlyNumbers(part) || HOW_IT_COMES.test(part))) parts[parts.length - 1] += ` ${part}`;
    else parts.push(part);
  }
  if (parts.length < least) return undefined;
  const each = parts.map((part) => findOne(items, readRequest(plainly(sizesOf(items, part))), part));
  if (each.some(({ unsure, request }) => unsure || request.topic)) return undefined;
  const said = asTyped(parts, rest);
  const lines = each.map((one, i): Line => {
    const near = one.near.filter(({ why }) => why !== "name");
    const list = one.list.filter((item) => ok(item));
    // Ground or corned is another thing, unless they asked for it.
    const other = (item: Item) => (/\b(?:ground|diced)\b/i.test(item.name) && !/\b(?:ground|diced|burger)\b/i.test(parts[i] ?? "")) || (/corned/i.test(item.name) && !/corned/i.test(parts[i] ?? ""));
    const silent = [...one.list, ...near.filter(({ why }) => why === "confirm").flatMap((group) => group.list)].filter((item) => ok(item) === undefined && !other(item));
    const others = near.flatMap(({ why, list: these }) => apart(why, these.filter((item) => ok(item) || (ok(item) === undefined && why !== "confirm"))));
    return { said: said[i] ?? "", list, near: [...apart(unsaid, [...new Set(silent)]), ...others], over: one.over || list.length === 0, maybe: list.length > 0 && silent.length > 0, request: one.request };
  });
  const list = [...new Set([...lines.flatMap((line) => line.list.slice(0, 3)), ...lines.flatMap((line) => line.list)])];
  const near = ORDER.flatMap((why) => apart(why, [...new Set(lines.flatMap((line) => line.near.filter((group) => group.why === why).flatMap((group) => group.list)))].filter((item) => !list.includes(item))));
  const cut = [...new Map(each.flatMap((one) => one.cut ?? []).map((one) => [one.to, one])).values()].filter(({ name }) => { const those = items.filter((item) => cutBase(item) === name); return those.length === 0 || those.some((item) => ok(item) !== false); });
  const kept = lines.filter(some);
  return {
    request: { ...readRequest(rest), topic: undefined }, list, near, several: parts.length > 1, lines: kept.length > 1 ? kept : undefined,
    // What has nothing left is still named.
    also: [...new Set(lines.flatMap((line) => (some(line) ? [] : [goodsIn(line.said) ?? line.said])))],
    sure: lines.flatMap((line) => (line.over ? [] : line.list)), over: kept.some((line) => line.over) || kept.length < lines.length,
    cut: cut.length > 0 && cut.length <= 6 ? cut.map((one) => ({ ...one, to: withDraft(one.to, query) })) : undefined, asked: each.some(({ asked }) => asked),
    without: leftOut(items, no, all), foods: no.out.some(({ food }) => food) || undefined,
  };
}
const RAW_MEAT = /^(?:beef|pork|poultry|seafood|philippine)$/;
const says = (yes: RegExp, no: RegExp) => ({ name, category }: Item) => (!RAW_MEAT.test(category) || yes.test(name) ? true : no.test(name) ? false : undefined);
/** Most names don't say where it's from. One that names another place isn't from there. */
const from = (yes: RegExp, other: RegExp) => ({ name }: Item) => (yes.test(name) ? true : other.test(name) || /\(Mexico\)|Philippines|Indonesian/i.test(name) ? false : undefined);
/** One kind each, and whether an item's name says it's that kind, says it isn't, or doesn't say. */
const EVERY: [said: string, is: (item: Item) => boolean | undefined][] = [
  ["frozen", (item) => inState(item, "frozen")],
  ["fresh", (item) => inState(item, "fresh")],
  ["chilled|refrigerated", (item) => inState(item, "chilled")],
  ["bone[ -]?in", says(/\bbone[- ]in\b/i, /\bboneless\b/i)],
  ["boneless", says(/\bboneless\b/i, /\bbone[- ]in\b/i)],
  ["skin[ -]?on", says(/\bskin[- ]on\b/i, /\bskinless\b/i)],
  ["skinless", says(/\bskinless\b/i, /\bskin[- ]on\b/i)],
  ["u\\.?s\\.?a?\\.?(?![a-z.])|american(?! cheese)", from(PRINTS_US, PRINTS_NZ)],
  ["n\\.?z\\.?(?![a-z.])|new zealand", from(PRINTS_NZ, PRINTS_US)],
  ["organic", (item) => proves(item, "organic") || undefined],
];
const MEATS: [said: string, is: RegExp][] = [["pork", /\bpork\b|\bham\b|\bbacon\b/i], ["beef", /\bbeef\b/i], ["chicken", /\bchicken\b|party wings|drumette/i], ["turkey", /\bturkey\b/i]];
/** "Frozen only: mango, strawberries, peas" is only the frozen ones, on every line. */
function everyKind(items: Item[], query: string): Found | undefined {
  const brands = brandsOf(items).filter((brand) => folded(brand) !== "prime" && folded(brand).length > 2);
  const plain = (said: string) => said.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]?");
  const kinds = `(?:${[...EVERY.map(([said]) => said), ...brands.map(plain).sort((a, b) => b.length - a.length)].join("|")})(?![a-z])`;
  const { kind, rest, clear } = onlyKind(query, kinds) ?? onlyKind(query, `(?:${MEATS.map(([said]) => said).join("|")})(?![a-z])`) ?? {};
  if (!kind || !rest) return undefined;
  const states = EVERY.filter(([said]) => new RegExp(`(?<![a-z])(?:${said})(?![a-z])`, "i").test(kind)).map(([, is]) => is);
  // "Only fresh mango, frozen peas": it isn't about both.
  if (states.length > 0 && EVERY.some(([said]) => new RegExp(`(?<![a-z])(?:${said})(?![a-z])`, "i").test(rest))) return undefined;
  const brand = brands.find((one) => folded(one) === folded(kind));
  const meat = MEATS.find(([said]) => said === kind.toLowerCase());
  if (states.length === 0 && !brand && !meat) return undefined;
  if (meat && (!clear || MEATS.some(([said]) => new RegExp(`\\b${said}\\b`, "i").test(rest)))) return undefined;
  const fits = (item: Item): boolean | undefined => {
    if (brand) return item.brand === brand;
    if (meat) return item.category === meat[0] || meat[1].test(item.name) || has(item, meat[0]);
    const all = states.map((is) => is(item));
    return all.includes(false) ? false : all.includes(undefined) ? undefined : true;
  };
  const found = everyLine(items, query, rest, fits, /organic/i.test(kind) ? "diet" : "confirm", PRINTS_FROM.test(kind) ? 1 : 2);
  if (!found) return undefined;
  // "Romaine, shrimp frozen only": with nothing left on one of them, it's about the one beside it.
  if (!clear && (found.also ?? []).length > 0 && !/^\W*(?:only|just|[a-z-]+ only)/i.test(query)) return undefined;
  return shownOnly(found);
}
const shownOnly = (found: Found): Found => (some(found) ? found : { request: found.request, ...NOTHING, unsure: true });
/** "No pork: ribs, ground, belly" is no pork on any line, and the rest of each. */
function noneOf(items: Item[], query: string): Found | undefined {
  const { no, rest } = noForAll(query) ?? {};
  if (!no || !rest) return undefined;
  // "No US: chuck roll, flank steak"
  const state = EVERY.find(([said]) => new RegExp(`^(?:${said})(?: ones?| stuff| items?)?$`, "i").test(no));
  if (state) {
    // Eggs have no bone or skin to say either way.
    const cuts = /bone|skin/.test(state[0]);
    const found = everyLine(items, query, rest, (item) => { const says = cuts && !RAW_MEAT.test(item.category) ? false : state[1](item); return says === undefined ? undefined : !says; });
    return found && shownOnly({ ...found, without: [...(found.without ?? []), no] });
  }
  const refused = noIn(items, `no ${no}`);
  if (refused.unread || refused.mild || refused.out.length === 0) return undefined;
  const meat = MEATS.find(([said]) => said === no.toLowerCase());
  const is = (item: Item) => refused.out.some((one) => one.is(item)) || Boolean(meat && (item.category === meat[0] || meat[1].test(item.name)));
  const found = everyLine(items, query, rest, (item) => !is(item));
  if (!found) return undefined;
  // What's in a bagel isn't on its label here, so that's still a question for the office.
  if (refused.out.some(({ food }) => food) && ![...found.list, ...found.near.flatMap(({ list }) => list)].every(isSingle)) return undefined;
  return shownOnly({ ...found, foods: found.foods || refused.out.some(({ food }) => food) || undefined, without: [...(found.without ?? []), no.toLowerCase()] });
}
/** "Ribeye (skip), brisket": the brisket has the rows it has by itself, and never one that's a ribeye. Nothing when it isn't that clear. */
function withoutLine(items: Item[], query: string, { wanted, names: lines, told }: { wanted?: string; names?: string[]; told?: boolean } = {}): Found | undefined {
  if (!wanted || !lines) return undefined;
  const nos = `${wanted}, ${lines.map((name) => `no ${name}`).join(", ")}`;
  const no = noIn(items, plainly(sizesOf(items, nos)));
  if (no.unread || no.open || lines.some((name) => noIn(items, plainly(`${wanted}, no ${name}`)).out.length === 0)) return undefined;
  const all = readPlainly(items, wanted);
  if (!some(all) || all.unsure || all.doubt) return undefined;
  // A line of ginger is the ginger, and not every candy that may have some in it.
  const isIt = lines.flatMap((name) => findOne(items, readRequest(name), name).list);
  const refused = (item: Item) => isIt.includes(item) || no.out.some(({ is, words }) => (words.length > 0 && words.every((word) => FLAVOR_STEMS.has(stem(word))) ? words.every((word) => has(item, word)) : is(item)));
  const keep = (list: Item[]) => list.filter((item) => !refused(item));
  // Raw food without one of its cuts brings no chips named after it either.
  const raw = [...all.list, ...(all.lines ?? []).flatMap((line) => line.list)].some(isSingle);
  const near = (groups: Near[]) => groups.map((group) => ({ ...group, list: keep(group.list).filter((item) => group.why !== "name" || !raw || isSingle(item)) })).filter(({ list }) => list.length > 0);
  const kept = all.lines?.map((line) => ({ ...line, list: keep(line.list), near: near(line.near) }));
  const found = lastLook(items, wanted, { ...all, list: keep(all.list), near: near(all.near), lines: kept });
  // "Ribeye I don't want. Frozen ribeye please": what's left of it isn't an answer.
  if (!some(found) || found.lines?.some((line) => !some(line))) return undefined;
  const shown = [...all.list, ...all.near.flatMap(({ list }) => list), ...(all.lines ?? []).flatMap((line) => [...line.list, ...line.near.flatMap(({ list }) => list)])];
  const without = told ? lines.map((name) => asPrinted(items, name.toLowerCase())) : no.out.filter(({ is }) => shown.some((item) => refused(item) && is(item))).map(({ said }) => asPrinted(items, said));
  // The form still gets every word they typed.
  return { ...found, cut: found.cut?.map((one) => ({ ...one, to: withDraft(one.to, query) })), without: [...(found.without ?? []), ...without] };
}
function readPlainly(items: Item[], query: string): Found {
  const found = readItems(items, query);
  const { left, open, ...shown } = found;
  if (!query.trim() || !(some(found) || found.cut)) return shown;
  // "Fruit, no apples, bananas": the bananas may be what they want, or what they don't.
  const text = turnedNames(items).reduce((said, name) => said.replace(name, " it "), left ?? "");
  const strange = (text: string, parts: string[]) => unsureWords(text, (word) => knows(items, word), parts, (part) => names(items, part) || brandsOf(items).some((brand) => ` ${folded(part)} `.includes(` ${folded(brand)} `)));
  // "2 cs eggs. sorry romaine", "romaine? not today, 2 cs eggs": each sentence and each line has to read plainly by itself too.
  const lines = splitOrder(text, { names: namesOf(items) });
  const sentences = text.split(/(?<=[a-z\d]{2}[.?!])\s+(?=[a-z])/i);
  const words = left === undefined ? [] : [...strange(text, lines), ...(sentences.length > 1 ? sentences.flatMap((one) => strange(one, [one])) : []), ...(saysNo(text) ? [] : lines.filter((line) => saysNo(line)))];
  if (words.length === 0 && !OTHER_SCRIPT.test(text)) return open ? { request: found.request, ...NOTHING, doubt: { ...shown, over: true, unsure: false } } : shown;
  const plain = (part: string) => strange(part, [part]).length === 0;
  const shows = plainPart(items, query, plain);
  // "4 cases coconut water, 2 cases OKF frobnitz": a line with an amount or a name in front is an order, whatever its last word is.
  // Its own rows stay off, it's named under the rest, and the other lines aren't held up by it.
  const odd = splitOrder(query, { names: namesOf(items) }).filter((part) => !plain(part));
  const isLine = (part: string) => ORDER_LINE.test(part) || names(items, folded(part).split(" ").slice(0, 1).join(" ")) || brandsOf(items).some((brand) => ` ${folded(part)} `.startsWith(` ${folded(brand)} `));
  if (some(shows) && odd.length > 0 && odd.every((part) => isLine(part) && !/[a-z]{2}[.?!]\s+[a-z]/i.test(part) && !saysNo(part) && !ABOUT_ALL.test(part))) return { ...shows, over: shows.lines ? shows.over : true };
  return { request: found.request, ...NOTHING, doubt: shows };
}
/** "2 cases", "and a bag of": the start of a line of an order. */
const ORDER_LINE = /^\W*(?:(?:and|also|plus|need|please|pls|then|we need|i need|send|get)\s+)*(?:\d+|an?|one|two|three|four|five|six|ten|half(?: a)?)\s*(?:cases?|cs|box(?:es)?|bags?|sacks?|lbs?|pounds?|#|dozen|pallets?|pcs?|packs?|trays?)\b/i;
/** It may be about the other lines too. */
const ABOUT_ALL = /\b(?:it|its|that|those|these|them|they|both|all|any|everything|every|rest|others?|instead|none|whole|order)\b/i;

const spans = new WeakMap<Item[], Set<string>>();
/** "16 to 20", "16-20" and "16 thru 20s" are 16/20, when that's how the list has it. */
function sizesOf(items: Item[], query: string): string {
  let known = spans.get(items);
  if (!known) spans.set(items, (known = new Set(items.flatMap((item) => printed(item).match(/\b\d+[/\u2013-]\d+\b/g) ?? []))));
  const pairs = known;
  return query
    .replace(/(?<![\d/.])(\d{1,3})\s?(?:to|thru|through|-|\u2013|\/)\s?(\d{1,3})(?:['’]?s\b)?(?![\d/]|\s?(?:cases?|cs|bags?|sacks?|boxe?s?|pallets?|people|guests|days?|weeks?|am|pm)\b)/gi, (all, a: string, b: string) => (pairs.has(`${a}/${b}`) ? `${a}/${b}` : pairs.has(`${a}\u2013${b}`) ? `${a}-${b}` : all));
}

/** What they ruled out, for the question box and the tests. What they haven't said either way counts. */
export function outOf(items: Item[], typed: string, answers = ""): { out: { is: (item: Item) => boolean }[] } {
  const query = inFull(typed);
  const order = cancelled(items, query, true);
  if (order && order !== "ask") return { out: [order] };
  const { left, out } = setNamedAside(saidOutright(query, middleOf(items, query), answers, "no"));
  return { out: [...ruledOutOf(items, left).out, ...out] };
}
const ruledOutOf = (items: Item[], query: string) => noIn(items, plainly(sizesOf(items, asRead(items, query).text)));
const noIn = (items: Item[], query: string) => ruledOut(query, { items, find: (word) => onList(items, word), has, names: namesOf(items), brands: brandsOf(items), isFood: (word) => nounsOf(items).has(stem(word)) });
function readItems(items: Item[], query: string): Found & { left?: string; open?: boolean } {
  const typed = query.trim();
  if (!typed) return { request: readRequest(""), ...NOTHING, list: items };
  if (BROWSING.test(folded(typed))) return { request: readRequest(typed), ...NOTHING, list: items, browse: true };
  if (ONLY_ASKING.test(typed)) return { request: readRequest(typed), ...NOTHING };
  const asked = plainly(sizesOf(items, typed));
  const exact = !/\(\s*-/.test(typed) && items.some((item) => folded(fullName(item)) === folded(typed) || folded(printed(item)) === folded(typed));
  if (exact) return { ...findOne(items, readRequest(typed), typed), over: false };
  // "If there's no nuts in it, brisket is ok" hangs on what's in it, and only the office can say. "If no ribeye, striploin" is only what's here.
  const hangs = /\bif (?:(?:there['’]?s|there (?:is|are)|it has|they have|it['’]?s got) )?(?:no|zero|without) (?:any )?([a-z]+)/i.exec(typed)?.[1];
  if (hangs && !listedAs(items, hangs.toLowerCase()) && dietRequest(`no ${hangs}`)?.foods.length) return { request: readRequest(typed), ...NOTHING, unsure: true };
  const no = noIn(items, asked);
  const { open } = no;
  // What they don't want is never the answer, near or not.
  const allowed = !no.mild && no.out.length === 0 ? items : items.filter((item) => !(no.mild && isHot(printed(item))) && !no.out.some(({ is }) => is(item)));
  /** What the results say was taken off, in the words of the list. */
  const without = [...new Set([...(no.out.length > 0 ? leftOut(items, no, typed) : []), ...(no.mild ? ["spicy flavors"] : [])])];
  // "Carrots, not the orange ones": no carrot here says its color, so we can't tell which those are. "Large eggs, no XL" is clear.
  const wanted = folded(no.left).split(" ").filter((word) => nounsOf(items).has(stem(word)));
  const told = items.some((item) => no.out.some(({ is }) => is(item)) && wanted.some((word) => has(item, word)));
  if (no.out.length > 0 && without.length === 0 && !told && no.left && no.out.every(({ words }) => words.length > 0 && words.every((word) => KINDS_OF.has(word) || /^(?:orange|pink|blue|gold)$/.test(word)))) return { request: readRequest(typed), ...NOTHING, unsure: true };
  // What's left of the sentence once a "no", a diet and how they want it have been read
  const left = plainMs(no.left)
    .replace(new RegExp(`${DIET.source}|\\bgluten[ -]?free\\b`, "gi"), " ")
    .replace(/\b(?:not|never) (?:raw|cooked|cut|sliced|chopped|frozen)\b|\b(?:tail|head|skin)s? off\b|\bbut(?=,)/gi, " ")
    // "No Skittles, any other candy is fine": the "no" is read, so this is only the rest of them
    .replace(no.out.length > 0 ? /\b(?:any|all)(?: the)? others?\b|\b(?:(?:is|are) )?(?:ok|okay|fine)[.!]?$/gi : /$^/, " ");
  const request = { ...readRequest(asked), raw: typed };
  // "Bagels (no blueberry), eggs": the bracket ends it.
  const wants = readDiet(items, no.fixed.replace(/\(([^()]*)\)\s*[,;]?\s*(?=\S)/g, "$1. need "), no) ?? readDiet(items, asked, no);
  if (wants) {
    const { list, near, ...more } = no.unread && wants.kind !== "contents" ? NOTHING : leaveOut(allowed, items, asked, wants, no, typed);
    // "Rice instead of pork" is only a change of mind.
    return { open, left: wants.kind === "contents" ? undefined : left, request, list, near, ...more, without: wants.kind === "avoid" ? [...new Set(no.out.map(({ said }) => said))] : [], unsure: list.length === 0 || !/\b(?:instead of|rather than)\b/i.test(asked) };
  }
  if (no.left !== asked && !readRequest(no.left).words) return { request, ...NOTHING, unsure: true };
  // "Chicken leg quarters, no Tyson": all we list by that name is Tyson's, so breasts and feet are no answer.
  if (no.out.length > 0 && !no.unread) {
    const all = search(items, no.left, typed);
    const theirs = all.list.filter((item) => no.out.some(({ is }) => is(item)));
    if (theirs.length > 0 && theirs.length === all.list.length && !all.over && !all.guess && !all.lines && !(no.left.split(/[,;\n]/).length > 1)) {
      const makers = [...new Set(theirs.map(({ brand }) => brand))];
      const brand = makers.length === 1 && no.out.some(({ words }) => words.length > 0 && folded(makers[0] ?? "").includes(words.join(" "))) ? makers[0] : undefined;
      return { request, ...NOTHING, open, left, without, gone: without.length > 0 && !no.out.some(({ food }) => food), only: brand ? { what: readRequest(no.left).text, brand } : undefined, unsure: true };
    }
  }
  const found = search(no.out.length > 0 ? ofBrand(allowed, items, no.left) : allowed, no.left, typed);
  // Any "no" we can't place: a question for the office, or nothing at all.
  if (no.unread) return { request: { ...found.request, raw: typed }, ...NOTHING, unsure: !found.request.topic };
  const { place } = readRequest(typed);
  if (place && GOING.test(typed) && some(found)) found.going = shipping(place).answer;
  // A listing that doesn't say it's hot may still be.
  if (no.mild) return { ...found, open, left, without, near: [], unsure: true };
  // With all of it ruled out there's nothing to show, and the office may still know of one.
  return no.out.length > 0 ? { ...found, open, left, without, gone: !some(found) && without.length > 0 && allNamed(items, no, typed), unsure: found.unsure || !some(found) } : { ...found, left };
}

/** Everything there is for it says the name of what they don't want. A bag of Skittles only may have cherry in it. */
function allNamed(items: Item[], no: RuledOut, typed: string): boolean {
  const { list, near } = search(items, no.left, typed);
  return [...list, ...near.flatMap((group) => group.list)].every((item) => no.out.some(({ words, is }) => words.length > 0 && is(item) && words.every((word) => has(item, word))));
}
/** What came off the list because of a "no", in the words of the list. Only what would have been there without it. */
function leftOut(items: Item[], no: RuledOut, typed: string): string[] {
  const all = search(items, no.left, typed);
  const there = [...all.list, ...all.near.flatMap(({ list }) => list)];
  // In an order of several lines, "no garlic" is about the whole order.
  return no.out.filter(({ is }) => all.lines || there.some(is)).map(({ said }) => asPrinted(items, said.replace(/\bkingsize\b/, "king size").replace(/\bmms\b/, "M&M's").replace(/\bxl\b/, "XL")));
}
/** "No apples" was read as "apple": it's named the way they said it. */
const plural = (typed: string, said: string) => (new RegExp(`\\b${said.replace(/[^\w\s]/g, "\\$&")}s\\b`, "i").test(typed) ? `${said}s` : said);
/** Brands and whole names keep their capitals: "We left out Dole by name." */
const asPrinted = (items: Item[], said: string) => [...brandsOf(items), ...namesOf(items)].find((name) => name.toLowerCase() === said.toLowerCase()) ?? said;

/** The word on the list for one a buyer typed, or nothing. */
function onList(items: Item[], word: string): string {
  const said = LOCAL.get(word) ?? word;
  const there = listedAs(items, said);
  if (there) return there;
  // Nuts aren't on the list, and the shared reader knows what they are.
  return slip(said, vocab(items)) || slip(said.replace(/ies$/, "y").replace(/(?<!s)s$/, ""), vocab(items)) || (dietRequest(`no ${said}`)?.foods.length ? said : "");
}

/** `typed` is the whole of it, when `query` is only the part to look for. */
function search(items: Item[], query: string, typed: string): Found {
  const request = { ...readRequest(query), raw: typed };
  const nothing: Found = { request, ...NOTHING };
  if ((request.topic && !(request.topic.gives && names(items, request.words))) || NOT_LISTED.test(folded(query))) return nothing;
  // "OKF, mango only" and "just romaine, hearts": the "only" is about the whole of it, so it's one thing and not two.
  const [first = "", second = "", ...more] = splitOrder(query, { names: namesOf(items) });
  if (second && more.length === 0 && /\b(?:only|just(?! (?:checking|wondering|asking|need|want|send|get)\b))\b/i.test(query) && !/\b(?:and|or|plus|also)\b|[&+]/i.test(query) && !readRequest(second).amount) {
    const both = [first, second].map((part) => part.replace(/\b(?:only|just)\b/gi, " ").replace(/\s+/g, " ").trim());
    const one = both.every((part) => /[a-z\d]{3}/i.test(part)) ? [both, [...both].reverse()].map((parts) => findOne(items, readRequest(parts.join(" ")), typed)) : [];
    const exact = one.find(({ list, over, guess }) => list.length > 0 && !over && !guess);
    if (exact) return { ...exact, near: [], request };
    // Two foods are two things. A brand or a food with a word for its kind isn't.
    if (!both.every((part) => names(items, part) || (isThing(items, readRequest(part).words) && !isBrand(items, readRequest(part).words)))) {
      const close = one.find(some);
      if (close) return { ...close, over: true, request };
    }
  }
  const { parts, aside } = partsOf(items, query);
  // A pasted order of forty lines is never one thing, and reading it as one takes long enough to stop the page.
  const whole = parts.length > 6 ? nothing : findOne(items, readRequest(parts.length === 1 ? (parts[0] ?? query) : query), typed);
  const found = parts.length > 1 ? together(items, parts, whole, typed) : whole;
  if (parts.length > 1 && found !== whole && some(found)) found.several = true;
  if (aside && some(found) && !found.going) found.going = aside.answer;
  if ((some(found) && !(found.guess && ABOUT_SERVICE.test(query))) || found.unsure) return { ...accounted(items, query, typed, found), request: { ...found.request, raw: typed, topic: undefined } };
  // "Any brisket left? Need 3 for a party": one sentence of it names the thing.
  const sentences = query.split(/(?<=[a-z][?!.])\s+(?=[a-z])/i);
  const named = sentences.length > 1 ? sentences.map((one) => findOne(items, readRequest(one), typed)).find(some) : undefined;
  if (named) return { ...named, over: true, request };
  // "Do you deliver to Yigo and is there a fee": the part with an answer gets it.
  const topic = [...query.split(SPLIT), ...sentences].map((part) => readRequest(part).topic).find(Boolean);
  if (topic) return { ...nothing, request: { ...request, topic: { ...topic, answer: topic.call ? topic.answer : `${topic.answer} ${/\b(?:fees?|charges?|cost)\b/i.test(query) ? "The fee" : "The rest"} is one for the office.`, call: true } } };
  return ABOUT_SERVICE.test(query) ? { ...nothing, request: { ...request, topic: { title: OFFICE_ONE, answer: "", call: true } } } : nothing;
}

/** What's in an order and not on the list, by its name: "salmon" for "2 cs salmon". Nothing, when it may be here or isn't a food. */
export function notHere(items: Item[], said: string): string | undefined {
  const { words } = readRequest(said);
  const name = goodsIn(words) ?? words;
  if (!folded(name).split(" ").some((word) => elsewhere(word))) return undefined;
  const found = searched(items, name);
  return some(found) || found.doubt ? undefined : name;
}

/** The last count of an order: each piece of it is on the page, or it's named under "Also in your question". Nothing goes missing without a word. */
function accounted(items: Item[], query: string, typed: string, found: Found): Found {
  const pieces = splitOrder(query, { names: [...namesOf(items), "M&Ms", "M&M's", "M & M"] });
  if (pieces.length < 2 || !some(found)) return found;
  const shown = new Set([found, ...(found.lines ?? [])].flatMap(({ list, near }) => [...list, ...near.flatMap((group) => group.list)]));
  const also = [...(found.also ?? [])];
  for (const whole of pieces) {
    // What's left of it once the lines on the page are off it
    const piece = (found.lines ?? []).reduce((left, { said }) => left.replace(said, " "), whole).replace(/^[\s:,.-]+|[\s:,-]+$/g, "");
    const request = readRequest(piece);
    const words = folded(request.words).split(" ").filter((word) => word && !FILLER.test(word));
    if (request.topic || words.length === 0 || HOW_IT_COMES.test(piece) || !(isThing(items, request.words) || isBrand(items, request.words))) continue;
    if ([...shown].some((item) => words.every((word) => has(item, word)))) continue;
    const { list, near } = findOne(items, request, typed);
    if ([...list, ...near.flatMap((group) => group.list)].some((item) => shown.has(item))) continue;
    if (!also.some((one) => ` ${folded(one)} `.includes(` ${words.join(" ")} `))) also.push(goodsIn(piece) ?? piece.trim());
  }
  return also.length > 0 ? { ...found, also } : found;
}

const nouns = new WeakMap<Item[], Set<string>>();
/** Fruit, vegetables and fish by their first word ("Apple", "Broccoli", "Galunggong"), and the other foods here. */
function nounsOf(items: Item[]): Set<string> {
  let known = nouns.get(items);
  if (!known) nouns.set(items, (known = new Set([...FOODS, ...[...foodsOf(items)].map(stem)])));
  return known;
}
/** Does this name a food on the list? */
const names = (items: Item[], words: string) => folded(words).split(" ").some((word) => nounsOf(items).has(stem(word)));

const describes = (word: string) => DESCRIBES.has(word) || DESCRIBES.has(word.replace(/s$/, ""));
const isThing = (items: Item[], words: string) => names(items, words) || Boolean(ofFlavor(items, folded(words))) || namesOf(items).some((name) => folded(name) === folded(words)) || (!folded(words).split(" ").every((word) => COMES_IN.test(word) || describes(word) || CHANGES.has(word) || KINDS_OF.has(word)) && !readWork(words) && byName(items, words).list.length > 0 && !byName(items, words).guess);

/** "Extra, no mint" is their gum, and not the Extra Sharp Cheddar. */
const ofBrand = (these: Item[], items: Item[], said: string) => {
  const brand = brandsOf(items).find((one) => folded(one) === folded(said));
  return brand ? these.filter((item) => item.brand === brand) : these;
};
/** "PRIME" on its own */
const isBrand = (items: Item[], words: string) => brandsOf(items).some((brand) => folded(brand) === folded(words));
const LINE = /(?<=[a-z])(?<! (?:to|or)|\d ?(?:cases?|cs|boxes|box|bxs?|bags?|sacks?|pallets?)(?: of)?)\s+(?:and\s+)?(?=\d+ ?(?:cases?|cs|boxes|box|bxs?|bags?|sacks?|pallets?|lbs?|pounds?|kilos?|kgs?) (?:of )?[a-z])/i;
/** A comma, a plus, an "and", or an amount that starts another line of the order. */
const SPLIT = new RegExp(`\\s*(?:(?<!\\d),|,(?!\\d{3})|[;\\n+]|(?<=[a-z]\\s?)/(?=\\s?[a-z]{2}))\\s*(?:and\\s+)?|\\s+(?:and|&|or|plus)\\s+(?=\\S*[a-z])|${LINE.source}`, "i");

/** "Fresh, not frozen", "must be chilled", "frozen is fine": never a request of its own. */
const HOW_IT_COMES = /^\s*(?:(?:must|should|needs? to|has to|have to|prefer(?:ably|red)?|ideally|only|just|please|pls|all|be|is|are|it|them|if possible|i|we|want|need|fine|ok|okay|or|and|but|not|un)\s+)*(?:(?:un)?frozen|fresh|chilled|refrigerated)(?:\s+(?:please|pls|only|if possible|is|are|fine|ok|okay|preferred|or|and|but|not|never|(?:un)?frozen|fresh|chilled|refrigerated))*[\s.!]*$/i;
/** Foods that are only a flavor or part of a name here. In an order they're a thing of their own, and it says so. */
const ONLY_FLAVORS = /^(?:bacon|butter|salt|sugar|honey|coconut|tortillas?|vinegar|peanuts?|almonds?|cinnamon)$/;
/** "Sat delivery" is only when. "When can you deliver" is a question. */
const ASKS = /\?|\b(?:do|does|can|could|is|are|will|when|where|how|what|who|fees?|cost|charge|minimum|hours?|invoice|account)\b/i;
/** "Hi, need" in front of "3 cases romaine" */
const ONLY_ASKING = /^\s*(?:(?:hi|hello|hey|i|we|need|want|please|pls|get|order|can|may|send|us|me|also|buy|give|just)\b[\s!.]*)+$/i;

const TALK = "set|aside|thru|through|thats|i|we|my|our|ours|you|your|u|ur|yall|it|its|it's|is|are|am|was|were|be|been|this|that|they|them|their|us|me|he|she|him|her|who|what|when|how|here|there|thanks|thank|thx|salamat|si|yu|us|maase|sorry|hope|let|know|call|text|email|see|talk|please|pls|asap|yes|yeah|no|not|ok|okay|sure|hold|holding|leave|ring|wait|bring|come|coming|came|running|run|substitute|substitutions?|swaps?|receipt|signature|going|gonna|doing|having|making|opening|cooking|feeding|checking|asking|wondering|whatever|party|wedding|fiesta";
/** What's left of a line once hello, who's asking, how many, where and when are off it, if that could be something to buy. */
function goodsIn(part: string): string | undefined {
  // "Our dishwasher quit so we're behind" is news, not a line of the order.
  if (/\s(?:so|because|since|cuz|bc|while)\s/i.test(part) && !/\d/.test(part)) return undefined;
  const before = part.replace(/(?<=\S)\s+\b(?:for|from|with|by|at|to|before|after|until|till|because|since|so|if|when|while|every|on|in) .*$/i, "");
  const said = before
    .replace(/^[\s,.!-]*(?:(?:hi|hey|hello|yo|buenas|good|morning|afternoon|evening|day|h[aå]fa|adai|there|everyone|all|team|pdc|guys|sir|maam|ma'am|ok|okay|so|and|also|plus|then|again|just|maybe|still|dear)\b[\s,.!]*)+/i, "")
    // "Just the salmon and tilapia": the salmon is what they want. In "the kitchen needs" it's who's asking.
    .replace(/^(?:our|my|the) (?=([a-z]+))/i, (the, next: string) => (FOODS.has(stem(folded(next))) || elsewhere(folded(next)) ? "" : the))
    .replace(/^(?:(?:do|did|can|could|would|will|may) (?:you|u|i|we|yall)|(?:i|we)(?:['’](?:m|re|d|ll))?|(?:our|my|the) [a-z]+|you|u|any|some|need|needs|want|wants|have|has|get|gets|got|give|send|order|buy|carry|sell|like|love|take|add|grab|bring|also|still|just|would|will|to|us|me|please|pls|looking|for|out|of|run|running|low|on|more|another|quote|price)\b\s*(?=(?:(?:i|we|you|u|any|some|need|needs|want|wants|have|has|get|gets|got|give|send|order|buy|carry|sell|like|love|take|add|grab|bring|also|still|just|would|will|to|us|me|please|pls|looking|for|out|of|run|running|low|on|more|another|quote|price)\b\s*)*)(?:(?:i|we|you|u|any|some|need|needs|want|wants|have|has|get|gets|got|give|send|order|buy|carry|sell|like|love|take|add|grab|bring|also|still|just|would|will|to|us|me|please|pls|looking|for|out|of|run|running|low|on|more|another|quote|price)\b\s*)*/i, "")
    .replace(/[\s,.!?]+(?:please|pls|thanks?|thank you|thx|too|also|asap|each|weekly|daily)?[\s,.!?]*$/i, "")
    .trim();
  const bare = folded(WHERE_ALONE.test(said) ? "" : said.replace(WHEN, " "))
    .split(" ")
    .filter((word) => word && !/^\d+$/.test(word) && !NO_GOODS.test(word));
  if (bare.length === 0 || bare.length > 6 || ABOUT_SERVICE.test(said) || bare.some((word) => new RegExp(`^(?:${TALK})$`).test(word))) return undefined;
  // "Proa," in front of an order is who it's for.
  return /^[A-Z][a-z]{2,}$/.test(part.trim()) && !REAL_WORDS.has(bare[0] ?? "") && !FOODS.has(stem(bare[0] ?? "")) ? undefined : said;
}
const NO_GOODS = /^(?:a|an|one|two|three|four|five|six|seven|eight|nine|ten|twelve|dozens?|half|few|couple|cases?|cs|box(?:es)?|bags?|packs?|pallets?|pieces?|pcs?|trays?|lbs?|pounds?|oz|kilos?|kgs?|each|total|of|the|some|any|more|extra|and|or|x|order|orders|quote|price|prices|usual|same|need|needs|want|have|get|like|everything|anything|something|nothing|else|list|stuff|things?|items?)$/;
const ONLY_KINDS = new RegExp(`^(?:${[...KINDS_OF].join("|")}| )+$`);

/**
 * The things in a search, each with its own amount and size. A part that names nothing belongs to the one before it:
 * "eggs, 30 dozen, large" is one thing, and "onions, red and white" are two.
 */
function partsOf(items: Item[], query: string): { parts: string[]; aside?: Topic } {
  const parts: string[] = [];
  /** A question for the office in the middle of an order. What's published about it goes above the list. */
  let aside: Topic | undefined;
  let waiting = "";
  const kinds = (text: string) => folded(text).split(" ").filter((word) => KINDS_OF.has(word));
  const without = (text: string) => text.split(" ").filter((word) => !KINDS_OF.has(folded(word))).join(" ");
  // The shared reader cuts pasted lists. What it leaves whole ("romaine or iceberg") is cut here.
  // "Restocking the snack bar: skittles, twix": what it's for, unless it names something here itself
  const intro = /^\s*([^:,;\n\d]{3,60}):\s*(?=[^\s:][^:]*(?:[,;\n]|\sand\s)[^:]*$)/i.exec(query);
  const order = intro?.[1] && !names(items, intro[1]) && !ASKS.test(intro[1]) ? query.slice(intro[0].length) : query;
  for (const piece of splitOrder(order, { names: [...namesOf(items), "M&Ms", "M&M's", "M & M"] }).flatMap((one) => one.split(SPLIT)).flatMap((one) => run(items, one))) {
    const part = piece.replace(/^[\s.!?]+(?=[a-z])/i, "").replace(/^\s*(?:only|just)\s+(?=[a-z])/i, "");
    if (ONLY_ASKING.test(part)) {
      waiting = part;
      continue;
    }
    // "60 lb ground beef, fresh not frozen" is one thing: how it comes belongs to the food beside it.
    // "Into chops, half inch" is how thick.
    if (HOW_IT_COMES.test(part) || (parts.length > 0 && /^\W*(?:about |around )?(?:an? |half(?: an?)? |quarter |\d[\d./-]* ?)+(?:inch(?:es)?|in|mm|cm|")(?: thick| cubes?| each| pieces?)?[\s.!]*$/i.test(part))) {
      if (parts.length > 0) parts[parts.length - 1] += ` ${part}`;
      else waiting = `${waiting} ${part}`.trim();
      continue;
    }
    const { words, topic, amount, sizes } = readRequest(part);
    const said = folded(words).split(" ").filter((word) => word && !FILLER.test(word));
    if (topic) {
      if (ASKS.test(part)) aside ??= topic;
      continue;
    }
    // "Our restaurant needs", "this is Ana from Proa", "thanks so much": none of it is a thing to find
    if (said.length > 0 && sizes.length === 0 && !goodsIn(part) && !isThing(items, words) && !said.every((word) => KINDS_OF.has(word) || DESCRIBES.has(word) || readWork(word))) {
      if (parts.length === 0 && ONLY_KINDS.test(folded(part))) waiting = `${waiting} ${part}`.trim();
      continue;
    }
    const before = parts[parts.length - 1];
    // "Orion Turtle Chips, and PRIME": a brand by itself is a thing of its own. "Ribeye, prime" is the ribeye.
    const brand = isBrand(items, words) && (amount !== undefined || /^\W*(?:\d+ ?(?:lbs?|#) )?[A-Z\d&' ]{3,}\W*$/.test(part) || (before !== undefined && byName(items, readRequest(before).words).list.every(({ category }) => category !== "beef")));
    // "Eggs, 2 cs St. Louis": every word only describes, and together they're one item's name. "Romaine, hearts" is the one thing.
    const own = before !== undefined && said.length > 0 && (said.length > 1 || amount !== undefined) && isNamed(items, words) && byName(items, `${readRequest(before).words} ${words}`).list.length === 0;
    // "Shiitake, maitake": one word that's the name of something here, and never of the thing before it.
    const [only = ""] = said;
    const apart = (before !== undefined || VARIETIES.includes(only)) && said.length === 1 && !FLAVOR_STEMS.has(stem(only)) && !describes(only) && (!CHANGES.has(only) || VARIETIES.includes(only)) && !KINDS_OF.has(only) && !COMES_IN.test(only) && !readWork(only) && isNamed(items, only) && !byName(items, only).guess && (before === undefined || byName(items, `${readRequest(before).words} ${only}`).list.length === 0);
    if (said.length > 0 && (brand || own || apart || isThing(items, words) || !said.every((word) => describes(word) || CHANGES.has(word) || KINDS_OF.has(word) || COMES_IN.test(word) || readWork(word) || (!amount && !ONLY_FLAVORS.test(word) && vocab(items).has(word))))) {
      // "Red and white onions"
      const both = waiting && !without(waiting) && kinds(part).length > 0;
      if (both) parts.push(`${waiting} ${without(part)}`);
      parts.push(waiting && !both ? `${waiting} ${part}` : part);
      waiting = "";
    } else if (before === undefined) waiting = `${waiting} ${part}`.trim();
    else if (said.length > 0 && said.every((word) => KINDS_OF.has(word)) && kinds(before).length > 0) parts.push(`${without(before)} ${part}`);
    else parts[parts.length - 1] = `${before} ${part}`;
  }
  return { parts: parts.length > 0 ? parts : [query], aside };
}

const sideBySide = (item: Item, words: string) => ` ${fold(printed(item))} `.includes(` ${folded(words).replace("kingsize", "king size")} `);
/** These words, side by side, are in a name here, and in no more than a few. */
const isNamed = (items: Item[], words: string) => {
  const those = items.filter((item) => sideBySide(item, words));
  return those.length > 0 && those.length <= 2;
};
/** "Chips n gummies", "skittles snickers nerds": things side by side with only an "n" or a space between them. */
function run(items: Item[], part: string): string[] {
  const sides = part.split(/\s+n\s+(?=[a-z\d])/i);
  if (sides.length > 1 && byName(items, part).list.length === 0) return sides.flatMap((one) => run(items, one));
  const lead = /^\W*(?:(?:we |i )?(?:need|want|get|send|order|like|have|some|any|the|for|also|us|me|please|pls)\s+)*/i.exec(part)?.[0] ?? "";
  const said = part.slice(lead.length).trim().split(/\s+/);
  const alone = (word: string) => isBrand(items, word) || foodsOf(items).has(word) || foodsOf(items).has(stem(folded(word))) || foodsOf(items).has(folded(word).replace(/s$/, ""));
  const together = (a: string, b: string) => items.some((item) => has(item, folded(a)) && has(item, folded(b)));
  // "Skittles lime" is a kind of Skittles.
  if (said.length > 1 && ofFlavor(items, folded(said.join(" ")))) return [part];
  return said.length > 1 && said.every((word, i) => alone(word) && (i === 0 || !together(said[i - 1] ?? "", word))) ? said : [part];
}

/** Each part in the buyer's own words, cut out of what they typed. Parts have been tidied for reading, so they're found by their words. */
function asTyped(parts: string[], typed: string): string[] {
  let from = 0;
  return parts.map((read) => {
    const part = read.replace(/\bMMs\b/g, "M&M's").replace(/\bkingsize\b/gi, "king size");
    const words = part.match(/[^\s,;()]+/g) ?? [];
    let [start, end] = [-1, from];
    for (const word of words) {
      const at = new RegExp(`(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").exec(typed.slice(end));
      // A word from further on belongs to another line.
      if (!at || (start >= 0 && at.index > 25)) continue;
      if (start < 0) start = end + at.index;
      end += at.index + word.length;
    }
    if (start < 0) return part.trim();
    from = end;
    return typed.slice(start, end).trim();
  });
}

/** The one item with all of these words side by side in its name. "Bacon" is only a flavor of chips here. */
function hasTheName({ list, near }: Found, part: string): Item[] {
  const said = folded(readRequest(part).words);
  if (list.length > 0 || near.some(({ why }) => why !== "name") || ONLY_FLAVORS.test(said)) return [];
  const those = near.flatMap((group) => group.list).filter((item) => sideBySide(item, said));
  return those.length === 1 ? those : [];
}
/** Every food in the list is found on its own, and one that isn't here doesn't hide the rest. */
function together(items: Item[], parts: string[], whole: Found, typed: string): Found {
  const each = parts.map((part) => findOne(items, readRequest(part), typed));
  const sure = each.some(({ list }) => list.some((item) => !FLAVORED.has(item.category)));
  // "Bagels and blueberries" are two things, each on the list by itself, though there's a blueberry bagel too.
  const apiece = !whole.list.some((item) => /&|\band\b/i.test(item.name)) && each.every(({ list, over, guess }, i) => list.length > 0 && !over && !guess && !isBrand(items, readRequest(parts[i] ?? "").words) && names(items, readRequest(parts[i] ?? "").words) && !each.some((other, j) => j !== i && other.list.some((item) => list.includes(item))));
  // "Peas and carrots" is one thing, when the catalog has it. "Strawberries and bananas" aren't a yogurt.
  if (whole.list.length > 0 && !whole.over && !whole.guess && !apiece && !(sure && whole.list.every((item) => FLAVORED.has(item.category)))) return whole;
  if (!each.some(some)) return each.find(({ unsure }) => unsure) ?? whole;
  // One of each first, so neither thing is buried under the other.
  const list = [...new Set([...each.flatMap((one) => one.list.slice(0, 3)), ...each.flatMap((one) => one.list)])];
  // "Eggs, 2 cs garlic bread": one name here has those words, so it's on its own line as it is when they look for it alone.
  const nears = each.map((one, i) => [...one.near.filter(({ why }) => why !== "name"), ...apart("name", hasTheName(one, parts[i] ?? ""))]);
  const near = ORDER.flatMap((why) => apart(why, [...new Set(nears.flatMap((groups) => groups.filter((group) => group.why === why).flatMap((group) => group.list)))].filter((item) => !list.includes(item))));
  const cut = [...new Map(each.flatMap((one) => one.cut ?? []).map((one) => [one.to, one])).values()];
  const { request } = whole;
  const also = parts.flatMap((part, i) => (each[i]?.list.length || nears[i]?.length ? [] : (goodsIn(part) ?? [])));
  const here = each.flatMap((one) => (one.over ? [] : one.list));
  const said = asTyped(parts, typed);
  const lines = each.map((one, i) => ({ said: said[i] ?? "", list: one.list, near: nears[i] ?? [], over: one.over, request: one.request })).filter(some);
  return { request, list, near, lines: lines.length > 1 ? lines : undefined, also: [...new Set(also)], sure: here, over: each.some((one) => one.over || one.list.length === 0), cut: cut.length > 0 && cut.length <= 6 ? cut : undefined, asked: each.some(({ asked }) => asked) };
}

/** The shared reader's answer first, on every search: a wrong match here could hurt someone. */
const readDiet = (items: Item[], query: string, { out }: RuledOut) => dietRequest(query.replace(/[a-z]+/gi, (word) => (out.some(({ words: [one] }) => one === word.toLowerCase()) && makersOf(items).has(word.toLowerCase()) ? "it" : word)), { names: namesOf(items), isFood: (word) => foodsOf(items).has(word) });
function leaveOut(items: Item[], all: Item[], query: string, wants: DietRequest, no: RuledOut, typed: string): Match & Pick<Found, "several" | "also" | "lines"> {
  if (wants.kind === "contents") {
    // "Does the wheat bread contain nuts?" may show the bread, never the nuts.
    const about = /\b(?:do|does|is|are)\s+(?:the |your |there )?(.+?)\s+(?:contain|have|made)/i.exec(query)?.[1] ?? /\bin (?:the |your |this |that )(.+?)\??$/i.exec(query)?.[1];
    const list = about && !wants.foods.some((food) => stem(fold(about)) === stem(food)) ? lookUp(all, readRequest(about).words).list : [];
    return { list: [], near: apart("confirm", list.filter((item) => !wants.foods.some((food) => has(item, food)))) };
  }
  // An allergy is never a question of names.
  const allergy = /allerg|react|hives|sick|intoleran|sensitiv|trigger|celiac|coeliac/i.test(query);
  // "Seafood, no shrimp" and "frozen vegetables, no corn": raw food that's only the one thing has nothing in it but itself.
  // "Bagels, no blueberry": a fruit is the kind of bagel.
  if (wants.kind === "avoid" && /[a-z]/i.test(no.left) && !allergy) {
    // "Mixed veg, no corn": the one bag there is doesn't say what's in the mix, so there's nothing to list and nothing close.
    const whole = no.out.length > 0 ? search(all, no.left, typed) : undefined;
    if (whole && !whole.lines && !whole.over && whole.list.length > 0 && whole.list.every((item) => !items.includes(item) && /\bmix(?:ed)?\b|\bblend\b/i.test(item.name))) return { list: [], near: [] };
    const { list, near, several, also, lines } = search(ofBrand(items, all, no.left), no.left, typed);
    const fruit = wants.foods.every((food) => !COMMON.has(food) || all.some((item) => FRUIT.test(item.category) && has(item, food)) && food !== "coconut");
    // "Lactose free milk": when what they don't want isn't on the list, only fresh food is sure to be without it.
    const sure = no.out.length > 0 ? isSingle : (item: Item) => isSingle(item) && FRESH.test(item.category);
    // "Cookies, no chocolate", "chips, no cream" and "hot sauce, not garlic": it's a flavor here, and the names say which one has it. Nuts only within
    // one brand ("Snickers, no almond"), since a name never says what else is in it.
    const refused = no.out.flatMap(({ said, words }) => (words.length > 0 ? words : [said]));
    const flavor = no.out.length > 0 && no.out.every(({ said, words, is }) => (words.length > 0 || FRUITS.test(said)) && words.every((word) => KIND_HERE.test(word) || (FLAVOR_STEMS.has(stem(word)) && !IN_MANY.test(word)) || (/^creams?$/.test(word) && /\b(?:chips?|crisps?|cookies?|biscuits?)\b/i.test(no.left)) || VARIETY.test(word) || SAUCE.test(word)) && (!/nut|almond|butter/.test(words.join(" ")) || oneBrand(all, no.left)) && all.some(is));
    // A name never says what nuts are in it, or that it's all the sour ones, so there it has to name another. A flavor that isn't printed stays, unless
    // it's an assortment.
    const named = refused.some((word) => word === "sour" || VARIETY.test(word) || /nut|almond/.test(word));
    const another = (item: Item) => flavor && (named ? namesAnother(item, refused) : !/assorted|variety|\bmix(?:ed)?\b|gift set/i.test(item.name) && !(/neapolitan/i.test(item.name) && /vanilla|chocolate|strawberry/.test(refused.join(" ")))) && !no.out.some(({ is }) => is(item)) && !wants.foods.some((food) => has(item, food) || belongs(item, stem(food), ""));
    const keep = (these: Item[]) => these.filter((item) => another(item) || (sure(item) || (fruit && !/assorted|mixed|variety|fruit|berry/i.test(item.name))) && !wants.foods.some((food) => has(item, food)));
    const only = (groups: Near[]) => groups.flatMap(({ why, list: these }) => (why === "name" ? [] : apart(why, keep(these))));
    const kept = lines?.map((line) => ({ ...line, list: keep(line.list), near: only(line.near) }));
    return { list: keep(list), near: only(near), several, also: [...(also ?? []), ...(kept ?? []).filter((line) => !some(line)).map(({ said }) => said)], lines: kept?.filter(some) };
  }
  const plain = readRequest(query.replace(/\b(?:gluten|celiac|coeliac|gf)\b(?:[ -]?(?:free|safe|friendly|disease))?/gi, " ")).words;
  const proven = items.filter((item) => proves(item, fold(query)));
  const also = proven.length > 0 && /[a-z]/.test(plain) ? lookUp(items, plain).list : proven;
  return { list: wants.kind === "suitable" && /gluten|celiac|coeliac|\bgf\b/i.test(query) ? proven.filter((item) => also.includes(item)) : [], near: [] };
}
/** Foods that are also what a snack or a sauce here is called by. */
/** These go into food without the name saying so, so what doesn't name them isn't sure to be without. */
const IN_MANY = /^(?:corn|wheat|milk|eggs?|soy|flour|sugar|salt|coconut|creams?|cheese|yogurt|pork|bacon|beef|fish|shrimps?|sesame|cheddar)$/;
/** "Skittles, no berry": a kind of fruit, and the names say which have it. */
const FRUITS = /^(?:berr(?:y|ies)|melons?|citrus)(?: flavou?r(?:s|ed)?| ones?)?$/;
/** "Ketchup packets, no mustard packets": each is a thing of its own. */
const SAUCE = /^(?:mustard|ketchup)$/;
const KIND_HERE = /^(?:dark|white|milk(?= chocolate)|chocolate|chip|garlic|onion|honey|almond|peanut|butter|hazelnut)$/;
/** "Snickers" and "M&M's" are one maker's, by name. */
const oneBrand = (items: Item[], left: string) => brandsOf(items).some((brand) => ` ${folded(plainMs(left))} `.includes(` ${folded(plainMs(brand))} `));
const FRUIT = /^(?:fruit|air-flown|bananas)$/;
const FRESH = /^(?:fruit|vegetables|air-flown|bananas|flowers|beef|pork|poultry|seafood|philippine)$/;
const makers = new WeakMap<Item[], Set<string>>();
/** Brands of one word that aren't also a food. "Chips except Orion" is about who makes them. */
const makersOf = (items: Item[]) => makers.get(items) ?? (makers.set(items, new Set(items.map(({ brand }) => brand.toLowerCase()).filter((brand) => /^[a-z]{4,}$/.test(brand) && !FOODS.has(stem(brand))))), makers.get(items) ?? new Set<string>());
/** Packed, and still only the one thing its name says. */
const ONE_THING = /\beggs$|\b(?:calrose|homogenized milk|reduced fat milk)\b/i;
/** Made of more than one thing, or cured, on a shelf where the rest is raw. */
const MADE_UP = /corned|patties|franks|links|\bham\b(?! hocks)|mix(?:ed)?\b|blend|&|juice|confetti/i;
const isSingle = ({ category, name }: Item) => ((FRESH.test(category) || category === "frozen-veg") && !MADE_UP.test(name)) || ONE_THING.test(name);
const printedNames = new WeakMap<Item[], string[]>();
const brandsOf = (items: Item[]) => [...new Set(items.map(({ brand }) => brand).filter(Boolean))];
const namesOf = (items: Item[]) => printedNames.get(items) ?? (printedNames.set(items, items.map(fullName)), printedNames.get(items) ?? []);
const foods = new WeakMap<Item[], Set<string>>();
const foodsOf = (items: Item[]) =>
  foods.get(items) ??
  (foods.set(items, new Set(items.filter(({ category }) => /^(fruit|vegetables|air-flown|philippine)$/.test(category)).map(({ name }) => fold(name).split(" ")[0] ?? "").filter((word) => word.length > 3 && !/^(baby|organic|green|sugar|white|gold|bell)$/.test(word)))), foods.get(items) ?? new Set<string>());

/* ---- One thing ---- */

/** An item's whole name, as printed, always finds that item, whatever else the words might mean. */
function findOne(items: Item[], request: Request, typed: string): Found {
  const found = findByRules(items, request, typed);
  const said = [folded(request.text), folded(request.raw)];
  const named = items.filter((item) => (folded(fullName(item)) === said[0] || folded(printed(item)) === said[1]) && !found.list.includes(item));
  return named.length > 0 ? { ...found, list: [...named, ...found.list], near: found.near.flatMap(({ why, list }) => apart(why, list.filter((item) => !named.includes(item)))), guess: undefined, over: false, unsure: false } : found;
}

const raws = new WeakMap<Item[], Item[]>();
const uncooked = (items: Item[]) => raws.get(items) ?? (raws.set(items, items.filter(({ name }) => !/\bcooked\b/i.test(name))), raws.get(items) ?? items);

/** Asked for one way, and the name says the other. Never shown, near or not. */
const OPPOSITES: [asked: RegExp, says: RegExp][] = [
  [/\bskin on\b/, /\bskinless\b/i],
  [/\bskinless\b/, /\bskin[- ]on\b/i],
  [/\bbone in\b/, /\bboneless\b/i],
  [/\bboneless\b/, /\bbone[- ]in\b/i],
  [/\bheadless\b/, /\bhead[- ]on\b|\bhofo\b/i],
  [/\bpeeled\b/, /\bhead[- ]on\b|\bshell[- ]on\b/i],
  [/\bheads? on\b/, /\bheadless\b/i],
  [/, (?:fresh|chilled|unfrozen)$/, /\bfrozen\b|\biqf\b/i],
  [/, frozen$/, /\bchill(?:ed)?\b|\bfresh\b/i],
  [/\bwhole\b(?! (?:wheat|grain|milk))/, /\b(?:sliced|diced|ground|chunks?|fillets?|portion|patties)\b/i],
  [/\bslice[ds]?\b/, /\b(?:whole|chunks?)\b/i],
  [/\b(?:chunks?|block)\b/, /\bsliced\b/i],
  [/\bfillets?\b/, /\bwhole\b/i],
  // One grade of beef is never another.
  [/\b(?:choice|usda prime|prime (?:ribeyes?|briskets?|beef|striploins?|sirloin))\b/, /^beef .*\bselect\b/i],
  [/\b(?:select|usda prime|prime (?:ribeyes?|briskets?|beef|striploins?|sirloin))\b/, /^beef .*\bchoice\b/i],
];
function findByRules(all: Item[], request: Request, typed: string): Found {
  // Raw is never one that's printed as cooked.
  const raw = request.raws ? uncooked(all) : all;
  // "Is the brisket choice or select" asks which it is.
  const which = /\b(?:choice|prime) or select\b|\bselect or (?:choice|prime)\b/i.test(typed);
  const either = Boolean(request.either);
  const clash = OPPOSITES.filter(([asked]) => !(either && /fresh|frozen\$/.test(asked.source)) && !(which && /select|choice/.test(asked.source)) && asked.test(`${request.words}, ${request.state ?? ""}`));
  const items = clash.length > 0 ? raw.filter(({ name }) => !clash.some(([, says]) => says.test(name))) : raw;
  const { sizes, diet, diets, text, must } = request;
  const words = request.words.replace(/\bnon driscolls?\b/, "nondriscolls");
  const nothing: Found = { request, ...NOTHING };
  if (NOT_LISTED.test(words) || namedBrand(text)) return nothing;
  if (!words) {
    // Only a size, or only a diet
    // "5+ cases" or "pallet": the offers at that volume, nearest first
    // "10 cases 70ct" is a size of something, and not the pork butt we list by the ten cases.
    const offers = items.filter((item) => sizes.length === 0 && atVolume(item, request.amount)).sort((a, b) => (b.volume?.cases ?? 0) - (a.volume?.cases ?? 0));
    if (offers.length > 0) return { ...nothing, list: offers };
    if (sizes.length === 0 && !diet) return nothing;
    const start = items.filter((item) => diets.every((one) => proves(item, one)));
    if (start.length === 0) return { ...nothing, unsure: true };
    const sized = bySize({ list: start, near: [] }, request);
    return { request, ...sized, near: sized.near.filter(({ why }) => why === "total" || why === "confirm") };
  }
  const work = readWork(words);
  // "Burger blend" is ground beef, made to order.
  if (work && /^((custom|burger|hamburger|beef|meat|house) )*(blend|grind)$/.test(words)) return { ...nothing, ...lookUp(items, "ground beef"), cut: cutLinks(["Ground beef"], typed), asked: true, over: true };
  let match = ofFlavor(items, words) ?? lookUp(items, words);
  if (/\bheadless\b/.test(words) && !some(match)) return { ...nothing, unsure: true };
  let [asked, cut]: [boolean, Found["cut"]] = [false, undefined];
  // "Ground beef" and "sliced cheese" are items. "Chopped romaine" is romaine, and some work.
  if (work?.rest && (match.guess || match.list.length === 0) && !(work.grind && some(match) && !match.guess)) {
    const plain = lookUp(items, work.rest);
    const found = some(plain) && !plain.guess ? plain : { ...inPieces(items, work.rest) };
    cut = cuts([...found.list, ...found.near.flatMap(({ why, list }) => (why === "confirm" ? list : []))], work, typed);
    asked = Boolean(cut);
    if (cut) match = { ...found, over: true };
    else if (plain.list.length > 0 && !plain.guess) match = { list: [], near: apart("close", plain.list) };
    else if (match.guess) match = NOTHING;
  }
  // "Tuna loin fresh": the one listed is frozen, so it's close and not the same. "Not frozen" never gets here.
  if (!some(match) && request.state === "fresh") {
    const frozen = lookUp(raw, words);
    if (frozen.list.length > 0 && !frozen.guess && !frozen.over) return { ...nothing, near: apart("close", frozen.list), over: true };
  }
  if (!some(match)) match = inPieces(items, words);
  if (!some(match)) match = byBrand(items, words);
  // "Wings for 300 people", "ribeye thick": found without a word of theirs
  else if (!match.guess && words.split(" ").some((word) => !FILLER.test(word) && !match.list.some((item) => has(item, word) || wordsOf(item).replaceAll(" ", "").includes(stem(word))))) match = { ...match, over: true };
  match = byState(match, request);
  match = byDiet(match, request);
  if (!asked) {
    const before = match.list;
    match = bySize(match, request);
    const [group] = match.near;
    // "Ribeye 10 oz" is a cut to make, not a pack to find.
    const portion = match.list.length === 0 && group?.why === "size" && sizes.some(({ unit }) => unit && /^(oz|ounce|in|inch)$/.test(unit));
    if (portion && (cut = cuts(before, work, typed))) asked = true;
  }
  match = byVolume(match, request);
  // Bones and skin: only a listing that says so itself. Nothing else is shown, not even as close.
  if (must.length > 0 && some(match)) {
    const says = (item: Item) => must.every((one) => ` ${fold(item.name)} `.includes(` ${one} `));
    const all = [...match.list, ...match.near.flatMap(({ list }) => list)];
    if (!all.some(says)) {
      // "Pork belly skin on": the list doesn't say either way, so the plain ones might be it. Those that say otherwise are off already.
      if (must.every((one) => / (?:on|in)$/.test(one)) && !match.guess) {
        const plain = [...match.list, ...match.near.flatMap(({ why, list }) => (why === "name" || why === "dish" ? [] : list))];
        const partly = plain.filter((item) => must.some((one) => ` ${fold(item.name)} `.includes(` ${one} `)));
        const maybe = [...new Set(partly.length > 0 ? partly : plain)].filter(({ name }) => work?.grind || !/\b(?:ground|diced)\b/i.test(name));
        if (maybe.length > 0) return { request, list: [], near: apart("confirm", maybe), cut: cuts(maybe, work, typed), asked: false };
      }
      // "Ribeye, no bone": none is printed boneless, and taking bones out is what the plant does.
      const off = must.every((one) => /less$/.test(one)) && !match.guess;
      cut ??= off ? cuts([...match.list, ...match.near.flatMap(({ why, list }) => (why === "name" || why === "dish" ? [] : list))], work, typed) : undefined;
      if (!off || !cut) return { ...nothing, unsure: true, cut, asked };
      return { request, list: match.list, near: match.near.filter(({ why }) => why !== "name"), over: true, cut, asked: true };
    }
    match = { ...match, list: match.list.filter(says), near: match.near.flatMap(({ why, list }) => apart(why, list.filter(says))) };
  }
  const near = ORDER.flatMap((why) => {
    const seen = new Set(ORDER.slice(0, ORDER.indexOf(why)).flatMap((one) => match.near.filter((group) => group.why === one).flatMap((group) => group.list)));
    return apart(why, [...new Set(match.near.filter((group) => group.why === why).flatMap((group) => group.list))].filter((item) => !match.list.includes(item) && !seen.has(item)));
  });
  // "Ice cream tubs, vanilla": no listing has every word, so the ones with most of them lead.
  if (match.over && !match.guess) {
    const said = words.split(" ").filter((word) => word.length > 2 && !FILLER.test(word));
    const score = (item: Item) => said.filter((word) => has(item, word)).length;
    match = { ...match, list: [...match.list].sort((a, b) => score(b) - score(a)) };
  }
  const maybe = near[0] && /confirm|size|total/.test(near[0].why) ? near[0].list : [];
  // "Sugar free chocolate": no listing says so, and that isn't something to guess at.
  if (diet && match.list.length + near.length === 0) return { ...nothing, unsure: true };
  // "Chicken breast without skin": one listing says skinless, and another doesn't say.
  const rest = must.includes("skinless") && match.list.length > 0 && lookUp(items, words.replace(/\bskinless\b/, "").trim()).list.some((item) => !match.list.includes(item));
  return { request, list: match.list, near, guess: match.guess, over: match.over, rest, cut: cut ?? (match.guess ? undefined : cuts(match.list.length > 0 ? match.list : maybe, work, typed)), asked };
}

/** What a shape or a cut is called. After another food it's only how that one comes: "tanigue steaks". */
const SHAPE = /^(?:steak|chip|juice|rib|cream|roll|gum|candi|mint|drink|bread|butt|loin|tenderloin|wing|tail)$/;
/** After a word nobody knows, these are another thing: "coconut milk" isn't milk. */
const OTHER_KIND = /^(?:milk|bean|bread|chees|butter)$/;
/** No listing has more words than this that a buyer would type in a row. */
const LONGEST = 8;
/**
 * No listing has every word. The foods that are there are shown, each on its own, in the order they were typed:
 * "beef short ribs korean cut", "milk eggs butter". The last word may make it another thing, and then nothing is.
 */
function inPieces(items: Item[], words: string): Match {
  const all = folded(words).split(" ").filter((word) => word && !FILLER.test(word));
  const last = all[all.length - 1] ?? "";
  const runs: { from: number; to: number; match: Match }[] = [];
  for (let from = 0; from < all.length; from += 1) {
    for (let to = Math.min(all.length, from + LONGEST); to > from; to -= 1) {
      const run = all.slice(from, to);
      if (!run.some((word) => names(items, word) || (!vocab(items).has(word) && names(items, slip(word, vocab(items)))))) continue;
      if (from > 0 && run.every((word) => SHAPE.test(stem(word)) || (OTHER_KIND.test(stem(word)) && runs[runs.length - 1]?.to !== from))) continue;
      const match = lookUpWhole(items, run.join(" "));
      const close = match.near.filter(({ why }) => why !== "name");
      if (match.guess === "start" || match.list.length + close.length === 0) continue;
      runs.push({ from, to, match: { list: match.list, near: close } });
      from = to - 1;
      break;
    }
  }
  const [end] = runs.slice(-1);
  if (!end || (all.length === 2 && end.from === 1 && MADE.test(last)) || (end.to < all.length && (REAL_WORDS.has(last) || MADE.test(last)))) return NOTHING;
  const list = [...new Set(runs.flatMap(({ match }) => match.list))];
  return { list, near: runs.flatMap(({ match }) => match.near.flatMap(({ why, list: these }) => apart(why, these.filter((item) => !list.includes(item))))), over: true };
}

/** "Lucerne strawberry": they make other flavors, and it's still Lucerne they want. Never someone else's, and never the fruit. */
const NO_FLAVOR = new Set("milk butter cream bread cake beef steak chicken vegetable fruit salad tortilla sugar salt vinegar soda tea fried".split(" ").map(stem));
const isFlavor = (word: string) => (FLAVOR_STEMS.has(stem(word)) || /^bananas?$/.test(word)) && !NO_FLAVOR.has(stem(word));
function ofFlavor(items: Item[], asked: string): Match | undefined {
  const words = asked.replace(/(?: in)? (?:cans?|bottles?)$/, "");
  const brand = brandsOf(items).filter((one) => `${words} `.startsWith(`${folded(one)} `) || (words.endsWith(` ${folded(one)}`) && !/^prime$/i.test(one))).sort((a, b) => b.length - a.length)[0];
  const theirs = items.filter((item) => item.brand === brand);
  const rest = brand ? ` ${words} `.replace(` ${folded(brand)} `, " ").trim().split(" ").filter((word) => word && !COMES_IN.test(word) && !FILLER.test(word) && !/^(?:in|cans?|bottles?)$/.test(word)) : [];
  if (!theirs.some(({ category }) => FLAVORED.has(category) || category === "bread") || !rest.some(isFlavor)) return undefined;
  if (!rest.every((word) => isFlavor(word) || theirs.some((item) => has(item, word))) || theirs.some((item) => rest.every((word) => has(item, word)))) return undefined;
  const said = (item: Item) => rest.filter((word) => has(item, word)).length;
  const most = Math.max(...theirs.map(said));
  const near = theirs.filter((item) => said(item) === most);
  const flavored = near.filter(({ category }) => FLAVORED.has(category));
  return { list: [], near: apart("close", flavored.length > 0 ? flavored : near), over: true };
}
/** "Orion choco pie" isn't listed, and other Orion things are. */
function byBrand(items: Item[], words: string): Match {
  const theirs = items.filter(({ brand }) => brand && !/^prime$/i.test(brand) && `${words} `.startsWith(`${folded(brand)} `));
  const said = (item: Item) => words.split(" ").filter((word) => has(item, word)).length;
  return { list: [], near: apart("close", theirs.sort((a, b) => said(b) - said(a))), over: true };
}

/* ---- Conditions: fresh or frozen, diet, size, how many ---- */

/** Does the listing say so itself? Undefined when it doesn't say. */
function inState(item: Item, state: NonNullable<Request["state"]>): boolean | undefined {
  const produce = /^(vegetables|fruit|air-flown|flowers|bananas)$/.test(item.category);
  const frozen = /\bfrozen\b|\biqf\b/i.test(item.name) || /^(frozen-veg|frozen-meals|ice-cream)$/.test(item.category);
  const chilled = /\bchill(ed)?\b/i.test(item.name);
  if (state === "frozen") return frozen ? true : produce || chilled || item.category === "philippine" ? false : undefined;
  if (frozen) return false;
  if (state === "unfrozen") return produce || chilled || item.category === "philippine" || /\bfresh\b/i.test(item.name) ? true : undefined;
  if (state === "chilled") return chilled ? true : undefined;
  return produce || item.category === "philippine" || /\bfresh\b/i.test(item.name) ? true : undefined;
}
function byState(match: Match, { state, words, text, either }: Request): Match {
  if (!state) return match;
  // "Beef, not frozen": the frozen ones are ruled out, near or not.
  if (state === "unfrozen") match = { ...match, list: match.list.filter((item) => inState(item, state) !== false), near: match.near.flatMap(({ why, list }) => apart(why, list.filter((item) => inState(item, state) !== false))) };
  if (match.list.length === 0) return match;
  const is = (want?: boolean) => match.list.filter((item) => inState(item, state) === want);
  if (words === "produce" && folded(text) === state) return { list: is(true), near: [] };
  // "Frozen vegetables" are here, so a hundred fresh ones aren't what's close.
  const other = is(false);
  // A corned brisket is another thing, and doesn't pass for one that hasn't said it's chilled.
  const raw = [...is(true), ...other].some(isSingle);
  const silent = is(undefined).filter((item) => !raw || isSingle(item) || !FRESH.test(item.category) || !/corned/i.test(item.name) || /corned/.test(words));
  // "Chilled preferred, frozen ok": both, and theirs first.
  if (either) return { ...match, list: [...is(true), ...other], near: [...apart("confirm", silent), ...match.near] };
  return { ...match, list: is(true), near: [...apart("confirm", silent), ...apart("close", is(true).length > 0 && other.length > 20 ? [] : other), ...match.near] };
}

export const proves = (item: Item, diet: string) => DIET_PROOF.some(([need, says]) => need.test(diet) && says.test(printed(item)));
/** How it was grown is worth asking about item by item. Sugar, salt and caffeine aren't something to guess at. */
const GROWN = /^(organic|grass|free range|pasture|cage|non|hormone|antibiotic|preservative)/;
/** Only a listing that says it itself counts. */
function byDiet(match: Match, { diets }: Request): Match {
  if (diets.length === 0) return match;
  const says = (item: Item) => diets.every((diet) => proves(item, diet));
  const left = diets.every((diet) => GROWN.test(diet)) ? match.list.filter((item) => !says(item)) : [];
  const near = match.near.flatMap(({ why, list }) => apart(why, list.filter(says)));
  return { ...match, list: match.list.filter(says), near: [...apart("diet", left), ...near] };
}

function bySize(match: Match, request: Request): Match {
  const [front] = request.sizes;
  // "40 lbs of ribeye" is how much they want. A pack of that weight comes first, and the rest still count.
  if (front?.order) {
    const packs = match.list.filter((item) => hasSize(printed(item), front));
    if (front.order === "of" || packs.length === 0) return bySize({ ...match, list: [...packs, ...match.list.filter((item) => !packs.includes(item))] }, { ...request, sizes: request.sizes.slice(1) });
  }
  const { sizes } = request;
  // "88 orange" is a count the catalog prints. "12 buns" is how many they want.
  if (front?.maybe) {
    const counted = match.list.filter((item) => /^\d+([–-]\d+)? ct$/.test(item.pack) && hasSize(item.pack, front));
    if (counted.length > 0) delete request.amount;
    else sizes.shift();
  }
  // "12/31" is a day, unless something here is packed that way. Shrimp always goes by two numbers.
  if (!/shrimp|prawn/.test(request.words) && sizes.some((size) => MAYBE_DAY.test(size.typed)) && !match.list.some((item) => sizes.every((size) => hasSize(printed(item), size)))) sizes.splice(0, sizes.length, ...sizes.filter((size) => !MAYBE_DAY.test(size.typed)));
  const listed = (size: Request["sizes"][number]) => match.list.some((item) => hasSize(printed(item), size) || (size.ratio && /%/.test(item.name)));
  // "Ribeye, 12 oz, 36": a bare number no listing has is how many. "Lapu lapu, 25 lb" is an order, since the fish has no pack.
  const drop = sizes.filter((size) => (!size.unit && !size.pair && !size.odd && !listed(size)) || (/^(?:lb|pound|kg|kilo)$/.test(size.unit ?? "") && match.list.every(({ category }) => category === "philippine")));
  sizes.splice(0, sizes.length, ...sizes.filter((size) => !drop.includes(size)));
  // One size is on the list and another isn't: the one that is decides, and the other is a word left over.
  const [on, off] = [sizes.filter(listed), sizes.filter((size) => !listed(size))];
  if (on.length > 0 && off.length > 0) return bySize({ ...match, over: true }, { ...request, sizes: on });
  if (sizes.length === 0) return match;
  // "70 or 90 ct": no row is both, so a row that's either one is what they asked for.
  const one = sizes.length > 1 && (sizes.every(({ pair }) => pair) || (sizes.every(({ pair }) => !pair) && new Set(sizes.flatMap(({ unit }) => unit ?? [])).size === 1)) && !match.list.some((item) => sizes.every((size) => hasSize(printed(item), size)));
  const fit = (item: Item) => {
    if (one) return sizes.some((size) => hasSize(printed(item), size) === "each") ? "each" : sizes.some((size) => hasSize(printed(item), size)) ? "total" : undefined;
    const how = sizes.map((size) => (size.whole && hasSize(printed(item), size) === "total" ? "each" : hasSize(printed(item), size)));
    return how.includes(undefined) ? undefined : how.includes("total") ? "total" : sizes.some(({ ratio }) => ratio) ? "ratio" : "each";
  };
  const is = (how?: string) => match.list.filter((item) => fit(item) === how);
  const [each, total, ratio] = [is("each"), is("total"), is("ratio")];
  const any = each.length + total.length + ratio.length > 0;
  // Nothing listed outright, and the size still says which to look at first: "shrimp 21/25 tail off".
  if (match.list.length === 0) return { ...match, near: match.near.map(({ why, list }) => ({ why, list: why === "confirm" && sizes.some(({ pair }) => pair) && list.some(fit) ? list.filter(fit) : [...list.filter(fit), ...list.filter((item) => !fit(item))] })) };
  // A size the catalog doesn't print shouldn't hide the item, and shouldn't pass for a match either.
  return {
    ...match,
    list: each,
    near: [...apart("confirm", ratio), ...apart("total", total), ...(any ? [] : apart("size", match.list)), ...(any ? match.near.flatMap(({ why, list }) => apart(why, list.filter(fit))) : match.near)],
  };
}

/** Is this one of the bigger orders the catalog lists for the item? */
export const atVolume = (item: Item, amount: Request["amount"]) =>
  Boolean(amount && !amount.less && item.volume && ((amount.unit === "pallet" && item.volume.pallet) || (amount.unit === "case" && item.volume.cases && (amount.n ?? 0) >= item.volume.cases)));
function byVolume(match: Match, { amount }: Request): Match {
  const offers = match.list.filter((item) => atVolume(item, amount));
  if (offers.length === 0) return match;
  return { ...match, list: offers, near: [...apart("volume", match.list.filter((item) => !offers.includes(item))), ...match.near] };
}

/* ---- Names ---- */

/** The dish a search names, on its own or in "chicken for kelaguen". */
export const dishIn = (words: string) => Object.keys(DISHES).find((dish) => ` ${words} `.includes(` ${dish} `));
/** What comes after says who it's for or how, not what it is: "wings for 300 people", "ribs without bones". */
const ASIDE = /^(.+?) (?:for|but|except|minus|without|with|that|which|who|to|if|not|no|by|from|until|because|so|we|i|and we|per|every|about|around|near|before|after|at|on|please|today|tomorrow) .*$/;

function lookUp(items: Item[], words: string): Match {
  const dish = dishIn(words);
  // "Chicken thighs for kelaguen" is thighs.
  const [, picked = ""] = dish ? (/^(.+?) for .*$/.exec(words) ?? []) : [];
  if (picked && !dishIn(picked)) {
    const theirs = lookUpWhole(items, picked);
    const said = picked.split(" ").filter((word) => !FILLER.test(word));
    const inDish = (DISHES[dish ?? ""] ?? []).some((part) => byName(items, part).list.slice(0, 1).some((item) => said.every((word) => has(item, word))));
    if (!inDish && !theirs.guess && theirs.list.length > 0) return { ...theirs, over: true };
  }
  if (dish) {
    const parts = (DISHES[dish] ?? []).flatMap((part) => byName(items, part).list.slice(0, 1));
    const named = ` ${words} `.replace(` ${dish} `, " ").split(" ").filter((word) => word && !FILLER.test(word));
    const said = (item: Item) => named.some((word) => has(item, word));
    return { list: [], near: apart("dish", [...new Set([...parts.filter(said), ...parts])]) };
  }
  const whole = lookUpWhole(items, words);
  const [, main] = ASIDE.exec(`${words} `) ?? [];
  if (!main || (!whole.guess && whole.list.length + whole.near.length > 0)) return whole;
  const without = lookUp(items, main);
  return without.list.length + without.near.length > 0 && without.guess !== "start" ? without : whole;
}
function lookUpWhole(items: Item[], words: string): Match {
  const nearest = NEAREST.find(([match]) => match.test(words));
  if (nearest) return { list: [], near: apart("close", [...new Set(nearest[1].flatMap((instead) => byName(items, instead).list))]) };

  const direct = byName(items, words);
  const might = MIGHT_BE.find(([match]) => match.test(words));
  if (might) {
    const maybe = byName(items, words.replace(might[0], might[1])).list;
    const [list, near] = direct.guess ? [[], []] : [direct.list, direct.near];
    if (maybe.length > 0) return { list, near: [...apart("confirm", maybe.filter((item) => !list.includes(item))), ...near] };
  }
  if (!direct.guess && direct.list.length + direct.near.length > 0) return direct;

  // "Hass avocado", "usda choice ribeye": the listing doesn't carry the extra word, so the plain item is shown to confirm.
  const all = words.split(" ");
  const extra = all.filter((word) => DESCRIBES.has(word) || CHANGES.has(word));
  if (extra.length > 0 && extra.length < all.length) {
    let keep = all.filter((word) => !extra.includes(word));
    let base = byName(items, keep.join(" "));
    for (const word of extra) {
      const more = byName(items, all.filter((one) => keep.includes(one) || one === word).join(" "));
      if (!more.guess && more.list.length > 0) [keep, base] = [all.filter((one) => keep.includes(one) || one === word), more];
    }
    if (base.list.length > 0 && base.guess !== "start") return { list: [], near: apart(extra.some((word) => CHANGES.has(word) && !keep.includes(word)) ? "close" : "confirm", base.list) };
  }
  if (direct.guess) return direct;
  // "Heinz ketchup": not that one, but ketchup is worth showing.
  const noun = [all.slice(-2), all.slice(-1)].map((end) => end.join(" ")).find((end) => end !== words && LAST_RESORT.test(end) && !words.slice(0, -end.length).split(" ").some((word) => FOODS.has(stem(word))));
  if (noun) return { list: [], near: apart("close", byName(items, noun).list) };
  return NOTHING;
}

const FILLER = /^(no|not|a|an|and|or|of|the|for|with|x|in|my|our|per|only|some|any)$/;
function byName(items: Item[], query: string): Match {
  if (NOT_LISTED.test(query)) return NOTHING;
  const known = vocab(items);
  let typed = folded(query).split(" ").filter((word) => word && !FILLER.test(word));
  // "Rib eye" is "ribeye", and "butter nut" is "butternut"
  for (let i = 0; i + 1 < typed.length; i += 1) {
    const [a = "", b = ""] = [typed[i], typed[i + 1]];
    if ((known.has(a + b) || known.has(`${a}${b}s`)) && !items.some((item) => ` ${wordsOf(item)} `.includes(` ${a} ${b} `))) typed = [...typed.slice(0, i), a + b, ...typed.slice(i + 2)];
  }
  // A lone letter is never a product: the "u" in "what beef u got" isn't U.S. beef. "Red B" and "K-chicken" are names.
  typed = typed.filter((word, i) => !/^[a-z]$/.test(word) || [`${typed[i - 1]} ${word}`, `${word} ${typed[i + 1]}`].some((pair) => items.some((item) => ` ${wordsOf(item)} `.includes(` ${pair} `))));
  if (typed.length === 0) return NOTHING;
  const words = typed.join(" ");
  const whole = (list: string[]) => items.filter((item) => list.every((word) => has(item, word)));

  // "Ham" is ham, not hamachi.
  const exact = whole(typed);
  if (exact.length > 0) return sort(exact, words);
  // "Mahimahi fillet": two words of the listing typed as one
  const split = typed.flatMap((word) => (word.length < 6 || known.has(word) ? [word] : (pairsOf(items).get(word) ?? [word])));
  if (split.length > typed.length) {
    const apart = whole(split);
    if (apart.length > 0) return sort(apart, split.join(" "));
  }
  // "Lapulapu" and "coldbrew": the same letters without the space
  if (typed.length === 1 && words.length > 5) {
    const run = items.filter((item) => {
      const tokens = wordsOf(item).split(" ");
      return tokens.some((_, i) => [tokens.slice(i, i + 2), tokens.slice(i, i + 3)].some((pair) => stem(pair.join("")) === stem(words)));
    });
    if (run.length > 0) return sort(run, words);
  }
  // The start of a word counts until it's finished.
  const last = typed[typed.length - 1] ?? "";
  if (last.length > 1 && !REAL_WORDS.has(last)) {
    const starts = items.filter((item) => typed.slice(0, -1).every((word) => has(item, word)) && wordsOf(item).split(" ").some((token) => token.startsWith(last)));
    if (starts.length > 0) return { list: searchItems(starts, words, textOf).filter((item) => starts.includes(item)).concat(starts).filter((item, i, all) => all.indexOf(item) === i), near: [], guess: "start" };
  }
  const meant = typed.map((word) => (items.some((item) => has(item, word)) ? word : slip(word, known) || (typed.length === 1 ? shortSlip(word, known) : "")));
  if (meant.includes("")) return NOTHING;
  const fixed = whole(meant);
  return fixed.length > 0 ? { ...sort(fixed, meant.join(" ")), guess: "spelling" } : NOTHING;
}

/** What they asked for, best first, and apart from it whatever only has the word in its name. */
function sort(found: Item[], words: string): Match {
  const order = searchItems(found, words, textOf);
  const all = order.length === found.length ? order : found;
  const lead = LEADS.find(([match]) => match.test(words));
  const name = (item: Item) => fold(`${item.brand} ${item.name}`);
  const onlyFlavors = !/^mints$|ice cream/.test(words) && words.split(" ").every((word) => FLAVOR_STEMS.has(stem(word)));
  const nameOnly = (item: Item) =>
    (onlyFlavors && FLAVORED.has(item.category) && !/nuggets/i.test(item.name)) || IN_NAME_ONLY.some(([query, shelf, match]) => query.test(words) && shelf.test(item.category) && match.test(name(item)));
  const rank = (item: Item) => (lead && lead[1].test(item.category) && lead[2].test(name(item)) ? 0 : FLAVORED.has(item.category) && !/chocolate/.test(words) ? 2 : 1);
  const list = all.filter((item) => !nameOnly(item)).map((item) => ({ item, at: rank(item) })).sort((a, b) => a.at - b.at).map((row) => row.item);
  return { list, near: apart("name", all.filter(nameOnly)) };
}
