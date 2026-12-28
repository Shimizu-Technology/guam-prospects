/**
 * The last look before anything is drawn. It reads every "no" again, on its own, straight from what was typed, and hands back the words
 * each one turns down. find.ts holds every row up against them, whichever reading let the row in.
 */

const COURTESY = "please|pls|plz|hi|hello|hey|thanks|thank|thx|tnx|thnx|tnks|tks|ty|salamat|po";
const NO =
  "(?:no more|not interested in|no|not|without|w\\/o|except(?: for)?|excluding|exclude|minus|hold the|skip|leave (?:out|off)|omit|avoid|cancel|drop|remove|scratch|nix|nothing|sans|other than|instead of|rather than|(?:do not|don['’]?t) (?:send|want|need|include|add|bring|give|get|put)(?: me| us)?)";
const SMALL = `(?:(?:any|of|the|a|an|my|our|your|those|these|that|more|them|in|${COURTESY})\\s+)*`;
/** Where the words it turns down stop. "Pork and beans" is one food. */
const STOP = `(?=\\s*(?:$|[\\n.;,!?()+&/:]|\\b(?:but|and(?! beans\\b)|or|nor|n(?! beans\\b)|just|only|instead|for|on(?! the cob)|this|today|tomorrow|until|till|because|cause|so|we|i|need|want|send|give|get|also|plus|if|is|are|though|tho|again|either|at all|anymore|now|${COURTESY})\\b))`;
/** "No shrimp or beef": the second one is turned down too. */
const OR = new RegExp(`^\\s*,?\\s*(?:or|nor)\\s+${SMALL}([^\\n.;,!?()+&/:]{2,48}?)${STOP}`, "iu");
const SAID = new RegExp(`(?<![\\p{L}\\d'’])${NO}\\s+${SMALL}([^\\n.;,!?()+&/:]{2,48}?)${STOP}`, "giu");

export interface TurnedDown {
  /** The words after the "no". */
  text: string;
  /** What stood between the last "no", or the last full stop, and this one: the foods it could be about. */
  beside: string;
  /** "Not the pork ones": some of the food beside it, and nothing else. */
  ones: boolean;
}

/** Every "no" with words after it, and the rest of the text without any of them. */
export function turnedDownIn(typed: string): { noes: TurnedDown[]; rest: string } {
  const noes: TurnedDown[] = [];
  let from = 0;
  for (const found of typed.matchAll(SAID)) {
    const text = found[1]!.replace(/\bones?\b/gi, " ").trim();
    if (!text) continue;
    const before = typed.slice(from, found.index);
    const own = before.split(/[.;\n]/).at(-1)!;
    noes.push({ text, beside: own.trim().length > 1 ? own : before, ones: /\bones?\b/i.test(found[1]!) });
    from = found.index + found[0].length;
    for (let next = OR.exec(typed.slice(from)); next; next = OR.exec(typed.slice(from))) {
      noes.push({ ...noes.at(-1)!, text: next[1]!.replace(/\bones?\b/gi, " ").trim() });
      from += next[0].length;
    }
  }
  return { noes, rest: typed.replace(SAID, "\n") };
}

/* ---------- "not the big one" ---------- */

const BIG = "big|bigger|biggest|large|larger|largest|huge|giant|jumbo|xl";
const LITTLE = "small|smaller|smallest|little|littler|littlest|tiny|tiniest";
const PACK = "ones?|packs?|packages?|packets?|pkgs?|pks?|sizes?|sized|box(?:es)?|bags?|cans?|tins?|jugs?|containers?|cases?|bottles?|tubs?|sacks?|buckets?|pails?|cartons?|jars?";
const BY_SIZE = new RegExp(
  `(?:[,(]?\\s*\\b(?:but|and|just|please|pls)\\b)*[,(]?\\s*(?<![\\p{L}\\d'’])${NO}\\s+${SMALL}(?:really |super |extra |very )?(${BIG}|${LITTLE})(?![\\p{L}'’-])((?:\\s+(?!(?:and|or|nor|but|${PACK}|${COURTESY})\\b)[\\p{L}-]+){0,3}?)((?:\\s+(?:${PACK}))*)${STOP}\\)?`,
  "iu",
);

export interface BySize {
  big: boolean;
  /** Other words between the size and "one": "whole" in "the big whole ones", or the food itself. */
  words: string;
  before: string;
  after: string;
}

/** The first "no" that's about a bigger or smaller size, or null. */
export function turnedDownSize(text: string): BySize | null {
  const found = BY_SIZE.exec(text);
  if (!found) return null;
  return { big: new RegExp(`^(?:${BIG})$`, "i").test(found[1]!), words: found[2]!.trim(), before: text.slice(0, found.index), after: text.slice(found.index + found[0].length) };
}

/* ---------- what they're making ---------- */

/** Dishes. As a heading, or after "for" and "making", they say what the food is for. */
const DISH =
  "(?:(?:chicken|beef|pork|fish|tuna|turkey|vegetable|veggie|fruit|green|garden|house|macaroni|mac|potato|pasta|fried|breakfast|bean|tomato|corn|noodle|egg) )?(?:soups?|chil+i(?:e?s)?|salads?|stews?|burgers?|hamburgers?|cheeseburgers?|sandwich(?:es)?|sandos?|sliders?|spaghetti|pastas?|lasagna|tacos?|burritos?|nachos|pizzas?|casseroles?|curry|curries|ramen|pancit|lumpia|adobo|kelaguen|kadon \\p{L}+|estufao|sushi|stir[ -]?fry|fried rice|rice|pies?|pancakes|smoothies?|kebabs?|kabobs?|skewers|gumbo|goulash|chowder|meatloaf|omelets?|omelettes?|wraps?|subs?|sauce|gravy|salsa|dip|slaw|coleslaw|bbq|barbecue|breakfast|lunch|dinner|brunch|supper|dessert)";
const FOR_WHOM = "(?: (?:tonight|tomorrow|today|(?:this|next) \\w+|(?:for|on|at) [^,.;:\\n]{1,30}|night|day|bar|special|party|plates?|bowls?))*";
const THE = "(?:(?:the|a|an|our|my|some|big|large|huge|batch|pot|of|more|homemade) )*";
const START = "(^|[\\n.;,!]\\s*|\\b(?:stuff|things|ingredients|items|food|everything|need|order)\\s+)";
/** "For chili:", "for the burgers -", "for the soup we need". */
const FOR = new RegExp(`${START}(?:for|to make) ${THE}${DISH}${FOR_WHOM}\\s*(?::|\\s[-–—]+(?=\\s)|\\n|,?\\s+(?=(?:i|we) (?:will |ll |['’]ll )?(?:need|want)\\b|(?:need|send|get)\\b))`, "giu");
/** "Making chili tonight, need beans". */
const MAKING = new RegExp(`(^|[\\n.;,!]\\s*|\\b(?:we['’]?re|we are|i['’]?m|i am|gonna be|be)\\s+)(?:making|make|cooking|cooking up|doing|serving|prepping) ${THE}${DISH}${FOR_WHOM}\\s*(?::|\\s[-–—]+(?=\\s)|[\\n.,;]|\\s+(?=(?:so|and)? ?(?:i |we )?(?:need|want|send|get)\\b))`, "giu");
/** "Soup night, chicken base and carrots". */
const NIGHT = new RegExp(`(^|[\\n.;]\\s*)(?:the |our )?${DISH} (?:night|day|party|special)\\s*,(?=\\s*\\p{L}|\\s*\\d)`, "giu");
const HEAD = new RegExp(`(^|[\\n.;]\\s*)(?:the )?(${DISH})${FOR_WHOM}\\s*:(?=\\s*\\p{L})(?=([^\\n.;]*))`, "giu");

/**
 * A heading that names a dish says what they're making, not what they're buying. It's no line of the order, and it never joins the word after it.
 * `isKind` says the list after it is only kinds of that very food: "chicken: wings, thighs".
 */
export function withoutDishes(text: string, isKind: (label: string, after: string) => boolean): string {
  const left = text
    .replace(FOR, (_, start: string) => (/\b(?:stuff|things|ingredients|items|food|everything|need|order)\s+$/i.test(start) ? "\n" : `${start}\n`))
    .replace(MAKING, "$1\n")
    .replace(NIGHT, "$1\n")
    .replace(HEAD, (all, start: string, label: string, after: string) => (isKind(label, after) ? all : `${start}\n`));
  return /\p{L}{3}/u.test(left) ? left : text;
}

/* ---------- the "no" first, and then what they do want ---------- */

const NAY =
  "(?:no more|not interested in|no|not|without|w\\/o|skip|leave (?:out|off)|omit|cancel|drop|remove|scratch|nix|nothing|(?:(?:we|i) )?(?:do not|don['’]?t) (?:send|want|need|include|add|bring|give|get|put|like)(?: me| us)?)";
const HELLO = "(?:(?:hi+|hello|hey+|hafa adai|good (?:morning|afternoon|evening)|please|pls|plz|thanks|thx|tnx|ok|okay|so)[\\s,.!]+)*";
/** The start of a clear ask. "Chicken thighs please" has its asking word at the end, so that one is read apart. */
const ASKING =
  "(?:(?:and|but|so|then|instead|just|only|maybe|pls|please)[ ,]+)*(?:how much|how about|what about|what['’]?s? (?:is )?(?:the |your )?(?:price|cost)|price|quote|cost|(?:can|could|may) (?:i|we|you|u)|do (?:you|u|ya)|(?:you|u) (?:have|got)|got any|have any|looking for|(?:i|we)['’]?(?:ll| will) (?:take|have|get|go with)|(?:i|we)(?:['’]?d| would)? (?:like|love|want|need|take)|need|want|send|give|gimme|get|bring|order|add|let me (?:get|have)|let['’]?s (?:do|get|go with)|let us (?:do|get)|rather|prefer|instead|just|only|yes to|\\d|x ?\\d)(?![\\p{L}])";
const NO_THEN = new RegExp(`^(\\W*${HELLO})((?:${NAY}\\s+[^\\n.;,!?]{2,48}?)(?:\\s*(?:,|,?\\s*\\b(?:and|or|nor)\\b)\\s*(?:${NAY})\\s+[^\\n.;,!?]{2,48}?)*)(?:\\s*[,.;!\\n]\\s*|\\s+[-–—]+\\s+|\\s+(?=(?:but|just|only|instead)\\b))(?=\\S)([^]+)$`, "iu");

export interface NoFirst {
  hello: string;
  /** "No wings", word for word. */
  no: string;
  /** What comes after it. */
  then: string;
  /** The rest starts the way an order does. Otherwise it's only an ask if it's another kind of the same food. */
  asks: boolean;
}

/** "No wings, how much for chicken thighs": the "no" and what they ask for after it, or null. */
export function noThenAsk(text: string): NoFirst | null {
  const found = NO_THEN.exec(text);
  if (!found) return null;
  const then = found[3]!.trim();
  return { hello: found[1]!, no: found[2]!.trim(), then, asks: new RegExp(`^${ASKING}`, "iu").test(then) };
}

/* ---------- a change of mind ---------- */

const SORRY = /(?:^|[\n.;,!?]|\s[-–—]+)\s*(?:oh |oops |ah |ugh )?(?:so )?(?:sorry|oops|my bad|my mistake|i mean|i meant|correction|make that)\b[\s,.:!-]*(?:i (?:mean|meant) |make (?:that|it) |should be |it['’]?s )?((?:(?!not\b)[\p{L}\d'’-]+ ){0,5}?(?:(?!not\b)[\p{L}\d'’-]+)),? (?:not|instead of) (?:the )?([\p{L}'’ -]{3,30}?)[\s.!]*$/iu;

/** "2 cs beef patties. Sorry, chicken patties not beef": what came before, what they want now, and what it takes the place of. */
export function corrected(text: string): { before: string; now: string; not: string } | null {
  const found = SORRY.exec(text);
  return found && found.index > 0 ? { before: text.slice(0, found.index), now: found[1]!, not: found[2]! } : null;
}

/* ---------- words that are never goods ---------- */

/** Greetings, thanks, and the small words that join a sentence: English, CHamoru, Tagalog, and the Spanish and Japanese people use here. */
const NOT_GOODS = new Set(
  (
    "a an the this these those that some any all each every both another more extra please pls plz thanks thank thx tnx thnx tnks tks thanx ty tysm salamat arigato gracias mahalo hi hello hey hiya yo sup greetings welcome aloha hafa adai buenas dias tardes noches good morning afternoon evening day night sir maam team guys there here dear cheers regards sincerely best " +
    "matter matters search shop most sure doesnt dont didnt isnt arent brand brands ask asking true theyre hes shes thats i im id ill ive we were weve wed well us our ours my mine me you your yours u ur ya yall it its he she they them their someone somebody anyone anybody everyone who whose do does did is are be am was can cud could would will may might should have has having had got get need want wanna gotta let lets " +
    "and or but plus also with without for of to in on at by from near around about per into inside than as if so then too same such eg ie etc vs versus between only just maybe probably possibly actually really very quite either neither nor yet though although tho however because cause since while unless until till before after again anyway otherwise instead still already ever never not no nope nah yes yeah yep yup ok okay sure fine cool great nice alright right problem problems prob worries issue issues rush sorry oops hope wait " +
    "how what whats which where wheres when whens why si yuus yuos yu os us maase maasi maåse mase ma ase saina agradesi put fabot fabor kao guaha guahu guaguan hu un yan pat lao ya gi para taya hunggan ahe ahi adios asta despues " +
    "pa yung mag paki pakisuyo pwede puwede bukas ngayon kailangan nyo ninyo inyo dito namin natin kami lang ulit may ba kayo po ho opo ng ang mga sa si ni at o na pero tsaka saka kasi din rin naman nga maraming marami magandang umaga hapon gabi kumusta kamusta ate kuya tita tito meron mayroon kayong gusto bili bibili pabili sana wala walang hindi huwag oo " +
    "con de la el los las del y e que quiero necesito tiene tienen cuanto cuesta por favor hola bien pero sin onegaishimasu kudasai sumimasen konnichiwa domo arigatou gozaimasu"
  ).split(/\s+/),
);
NOT_GOODS.delete("ahi");

/** Whether a word they typed could be something to buy. "But", "no problem" and "Si Yu'os Ma'åse" never are. */
export const couldBeGoods = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’‘`]/g, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .some((word) => word.length > 1 && !NOT_GOODS.has(word));
