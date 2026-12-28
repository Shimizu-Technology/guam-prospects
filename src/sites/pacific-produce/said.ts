/**
 * Turns a few ways of writing an order into the plain ones the rest of the search reads, before anything is looked up. It's for reading
 * only: what gets sent is always the buyer's own words. Each one leaves the text alone unless every food in it can be told.
 */
import { signature } from "../../kit/diet.ts";

type IsFood = (words: string) => boolean;

const JOINING = "and|but|then|also|please|pls|plz|just|instead|so|we|i|can you|could you|you can|ok|okay|hi|hey|hello|thanks|thank you|thx|tnx";
const TRAIL = new RegExp(`(?:[\\s,.;!&–—-]+|\\b(?:${JOINING})\\b)+$`, "iu");
const ARTICLE = /^(?:(?:the|our|my|those|these|that|all|any|of)\s+)+/i;

/** "Mosa's - 4 cs bananas": who it's for, and the dash isn't a minus. */
function withoutLetterhead(text: string, isGoods: IsFood): string {
  const found = /^\s*(\p{Lu}[\p{L}\d'’&.]*(?: [\p{Lu}&][\p{L}\d'’&.]*){0,3})\s+[-–—]\s+(?=\d+\s*[\p{L}#][^,;\n]*)/u.exec(text);
  if (!found || isGoods(found[1]!)) return text;
  const rest = text.slice(found[0].length);
  return isGoods(rest.split(/[,;\n]/)[0]!) ? rest : text;
}

const DO = /(?<![\p{L}\d'’-])(?:(cancel|hold(?: off on)?|drop|lose|nix|scratch|skip|remove|axe|ditch|forget)|(keep|double(?: up on)?|triple|send(?: me| us)?|add|give (?:us|me)|bring(?: us| me)?|get(?: us| me)?|need|want))\s+(?=[\p{L}\d])/giu;
/** "Hold 2 cases for me" and "drop the bacon off by Friday" turn nothing down. */
const NOT_A_NO = /\d|\b(?:for|until|till?|by|at|to|in|me|us|off|from|if|not|no|on(?! the cob)|two|three|an?|some)\b/i;

/** "Cancel the bananas keep the kiwi": each verb is about the food after it, up to the next verb. What they want is put first. */
function byVerb(text: string, isFood: IsFood): string {
  const verbs = [...text.matchAll(DO)];
  if (!verbs.some((verb) => verb[1]) || !verbs.some((verb) => verb[2])) return text;
  const wanted: string[] = [];
  const refused: string[] = [];
  const lead = text.slice(0, verbs[0]!.index).replace(TRAIL, "");
  if (/\b(?:no|not|without|don['’]?t|never|if)\b/i.test(lead)) return text;
  if (isFood(lead)) wanted.push(lead);
  for (const [i, verb] of verbs.entries()) {
    const said = text.slice(verb.index + verb[0].length, verbs[i + 1]?.index).replace(TRAIL, "").replace(ARTICLE, "");
    if (!isFood(said) || /\b(?:no|not|without|except)\b/i.test(said)) return text;
    if (verb[2]) {
      wanted.push(said);
      continue;
    }
    if (NOT_A_NO.test(said)) return text;
    const each = said.replace(/\bpork (?:and|&|n) beans\b/gi, "pork beans").split(/\s*(?:,|&|\band\b|\bor\b)\s*/i).map((food) => food.replace(ARTICLE, ""));
    if (!each.every(isFood)) return text;
    refused.push(...each);
  }
  return `${wanted.join(", ")}, ${refused.map((food) => `no ${food}`).join(", ")}`;
}

const NOT_A_KIND = /\b(?:no|not|but|except|without|minus|other|same|last|first|second|next|big|bigger|biggest|large|small|smaller|smallest|little|good|best|right|wrong|usual|regular|cheap|cheapest|new|only|like|for|than|from)\b/i;

/** "Oil the 5 gallon one", "peppers the red ones": the words between pick a size, a color, a cut or a pack of the food just named. */
const theOne = (text: string, isFood: IsFood) =>
  text.replace(/([^,.;:!?\n]*?[\p{L}'’]) the ((?:[\p{L}\d./#"-]+ ){1,4}?)ones?\b(?! (?:i|we|you|that|which)\b)/giu, (all: string, before: string, which: string) => {
    const [, start = "", food = ""] = /^((?:\s*(?:\d+\s*(?:cs|cases?|bx|box(?:es)?|lbs?|bags?|jugs?|cans?|ctns?)?\s*(?:of )?|(?:and|need|want|send|get|give me|give us|do you have|you have|i|we|can|please|pls|hi|hey|some|a|the|your|our|also|add)\b))*)\s*(.*)$/i.exec(before) ?? [];
    return !food || !isFood(food) || NOT_A_KIND.test(food) || NOT_A_KIND.test(which) ? all : `${start} ${which}${food}`;
  });

/** "No bacon left, send 4" and "no bacon on the shelf, need 3 cases": they're out of it, so it's what they want. */
function ranOut(text: string, isFood: IsFood): string {
  const found = /\bno (?:more )?([\p{L}'’ -]{3,40}?) (?:left|on (?:the|our) shel(?:f|ves)|in (?:the |our )?(?:back|store|stock|fridge|freezer|cooler|walk[- ]?in))\b[\s,.;:!-]*((?:(?:so|please|pls|and|we|i|can you|could you)\s+)*(?:send|need|get|order|bring|want|give|add|restock|\d)[^]*)$/iu.exec(text);
  if (!found || !isFood(found[1]!) || /\b(?:no|not|without|cancel|skip)\b/i.test(found[2]!)) return text;
  const [before, food, rest] = [text.slice(0, found.index), found[1]!, found[2]!];
  if (!isFood(rest)) return `${before}${food}, ${rest}`;
  return rest.toLowerCase().includes(food.toLowerCase().split(" ").at(-1)!) ? `${before}${rest}` : text;
}

/** "No thanks on the bacon, rice please". */
const noThanks = (text: string, isFood: IsFood) =>
  text.replace(/^\W*(?:no|nah|nope),? thanks? (?:you )?(?:on|to|for) (?:the |any )?([^,.;!\n]{3,48})[,.;!\n]+\s*([^]+)$/iu, (all: string, no: string, rest: string) => (isFood(no) && isFood(rest) ? `${rest.replace(/[\s,.;!]+$/, "")}, no ${no}` : all));

const ASKS = /^((?:(?:please|pls|can|could|may|we|i|you|u|just|do|let['’]?s|lets|send|get|give|have|try|want|need|take|make|it|us|me|['’]?d|would|like|some|the)\b\s*)+)/i;

/** "Instead of spam can we do corned beef" and "instead of bananas kiwi" get the comma they left out. */
const insteadOf = (text: string, isFood: IsFood, isListed: IsFood) =>
  text.replace(/^(\W*instead of (?:the |our |my |any )?)([\p{L}'’ -]+)(?=$|[^\p{L}'’ -])/iu, (all: string, start: string, said: string) => {
    const words = said.trim().split(/ +/);
    if (isListed(said.trim())) return all;
    const at = words.findIndex((_, n) => n > 0 && ASKS.test(words[n]!) && isFood(words.slice(n).join(" ").replace(ASKS, "")));
    if (at > 0) return isFood(words.slice(0, at).join(" ")) ? `${start}${words.slice(0, at).join(" ")}, ${words.slice(at).join(" ").replace(ASKS, "")}` : all;
    for (let n = words.length - 1; n > 0; n--) {
      const [food, wanted] = [words.slice(0, n).join(" "), words.slice(n).join(" ")];
      if (isListed(food) && isListed(wanted)) return `${start}${food}, ${wanted}`;
    }
    return all;
    // "Instead of chicken thighs, chicken wings" is one food for another, however alike the names.
  }).replace(/^\W*instead of (?:the |our |my |any )?([\p{L}'’ -]+), ([^,.;:!?\n]+?)[\s.!]*$/iu, (all: string, food: string, wanted: string) =>
    isFood(food) && isFood(wanted) && !A_NO.test(wanted) && !/\binstead\b/i.test(wanted) ? `${wanted.replace(ASKS, "")} instead of ${food}` : all);

/** "No frozen carrots, broccoli, potatoes": every one of them, some other way. Only when each of them comes another way. */
function noneOf(text: string, comesOther: (food: string, how: string) => boolean): string {
  const found = /^\W*(?:(?:hi|hello|hey|thanks|thank you|thx|tnx|please|pls|ok|okay)\b[\s,.!-]*)*no (frozen|canned|fresh) ([^.;:\n]+?)(?:[\s,.!]+(?:please|pls|thanks|thank you|thx|tnx))*[\s.!]*$/i.exec(text);
  const foods = found?.[2]!.split(/\s*(?:,|&|\band\b|\bor\b)\s*/i).filter(Boolean) ?? [];
  return found && foods.length > 1 && foods.every((food) => !/\b(?:frozen|canned|fresh|need|want|please|pls|send|just|only)\b/i.test(food) && comesOther(food, found[1]!.toLowerCase())) ? `no ${found[1]!}: ${foods.join(", ")}` : text;
}

/** "Can you drop 5 cases shortening tomorrow" is a delivery. "Can you drop 5 cases from my order" isn't. */
const DELIVER =
  /\b((?:can|could|will|would) (?:you|u|ya|yall|y['’]all) (?:please |pls )?)drop (?=\d+ [^,.;:!?\n]*\b(?:today|tonight|tomorrow|tmrw|asap|this (?:week|morning|afternoon)|next week|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b)(?!.*\b(?:from|off|out|instead|and(?! beans)|add|down|change|swap|keep|only|order|invoice)\b)/gi;

const NAMED = "\\p{Lu}[\\p{L}'’.&]*(?: (?:\\p{Lu}[\\p{L}'’.&]*|the|of|&|and)){0,4}";
const PLACE = /\b(?:grill|caf[eé]|kitchen|restaurant|bar|hotel|store|market|mart|diner|bistro|bakery|deli|catering|school|church|truck|shack|resort|club|pub|house|eatery|day ?care|academy|inn|lounge)\b/i;
/** "Thanks! Mia @ Blue Reef Cafe" and "- Ray, Harbor Grill": who it's from, when the name could pass for a food or a brand. */
function withoutName(text: string, isGoods: IsFood): string {
  const thanked = new RegExp(`^([^]*?\\b(?:thanks|thank you|thx|tnx|ty|cheers|regards)(?: so much| again| a lot)?)[\\s!.,–—-]+(${NAMED})(?:(?:,| @| at| from) ?(${NAMED}))?[\\s.!]*$`, "u").exec(text.replace(/\b(?:Thank(?:s| you)|Thx|Cheers|Regards)\b/g, (word) => word.toLowerCase()));
  if (thanked && (PLACE.test(thanked[3] ?? thanked[2]!) || !isGoods(`${thanked[2]} ${thanked[3] ?? ""}`))) return thanked[1]!;
  const signed = new RegExp(`^([^]*?)\\s[–—~-] ?(\\p{Lu}[\\p{L}'’]+)(?:(,)| @| at| from) ?(${NAMED})[\\s.!]*$`, "u").exec(text);
  return signed && (PLACE.test(signed[4]!) || (!signed[3] && !isGoods(signed[2]!) && !isGoods(signed[4]!))) ? signed[1]! : text;
}

const A_NO = /\b(?:no|not|never|without|except|stop|quit)\b|n['’]t\b|\b(?:dont|doesnt|didnt|wont|cant)\b/i;
/** "Hi" and "tnx" around an order say nothing about the food. "No thanks" does. */
export const greeted = (text: string) => {
  const own = text.replace(/^\W*(?:(?:hi|hello|hey|thanks|thank you|thx|tnx|please|pls)\b[\s,.!-]*)+/i, "").replace(/(?<!\b(?:no|nah|nope)[\s,]*)[\s,.!–—-]+(?:(?:hi|hello|thanks|thank you|thx|tnx)\b[\s,.!]*)+$/i, "");
  return /\p{L}{3}/u.test(own) ? own : text;
};

const VILLAGE = "tamuning|(?:upper )?tumon|maite|dededo|yigo|hag[aå]t[nñ]a|agana(?: heights)?|mangilao|barrigada|agat|harmon|mongmong|toto|sinajana|ordot|chalan pago|yona|talo['’]?fo['’]?fo|inalahan|inarajan|malesso|merizo|umatac|santa rita|piti|asan|anigua|guam";
/** Whether they deliver there is a question, so it stays in. */
const OFF_ISLAND = /\b(?:saipan|tinian|rota|cnmi|palau|koror|micronesia|chuuk|pohnpei|kosrae|yap|marshalls?|majuro|kwajalein|hawaii|honolulu|philippines|manila|cebu|japan|tokyo|okinawa|korea|taiwan|china|usa|states|mainland|california|overseas|islands?)\b/i;
const WHERE_TO: RegExp[] = [
  // "Circle K Tamuning bacon 2 cs"
  new RegExp(`^\\W*(?:circle k|7-?eleven|abc stores?|pay-?less)(?: (?:supermarkets?|markets?))?(?: (?:${VILLAGE})\\b)?[\\s,:–—-]+(?=\\p{L}|\\d)`, "giu"),
  // "Bacon deliver to Pay-Less Maite", "2 cs bacon. Invoice to Joe's Diner", "Call Mike."
  /[\s,.;–—-]+(?:(?:please|pls|and) )?(?:deliver(?:y)?|invoice|bill|receipt)(?: (?:it|this|goes))? to (?:the |our |my )?(?:(?!\b(?:and|also|plus|add|with|need|want|send|but|then)\b)[^,.;:!?\n\d]){2,40}(?=[\s.!]*$|[.\n])/giu,
  /[\s,.;–—-]+(?:(?:please|pls|and) )?(?:call|text) (?:me |us |first )?(?:before|when|upon|on|once) (?:the |you |your |it['’]?s? )?(?:deliver(?:y|ing)?|arriv\w+|drop ?off|coming|here|there|ready|unloading|outside|on the way|get here)(?:[\s,–—-]+ask for \p{L}+)?(?=[\s.!]*$|[.,;\n])/giu,
  /[.;\n–—-]\s*(?:[Pp]lease |[Pp]ls )?(?:[Cc]all|[Tt]ext|[Aa]sk for|[Cc]ontact) \p{Lu}\p{Ll}+(?=[\s.!]*$|[.\n])/gu,
];
const PACKING = "(?:(?:plastic|paper|foam|extra|disposable|shopping|price|ice) )?(?:bags?|lids?|straws?|labels?|stickers?|receipts?|napkins?|utensils?|cutlery|forks?|spoons?|knives|chopsticks|sleeves|stirrers?|carriers?|trays?|box(?:es)?|ice|condiments|(?:gift )?wrap(?:ping)?|tape|pallets?|styrofoam|plastic)";
/** "Bacon and kiwi, no lids": how to pack it. None of those is on this list, so it says nothing about the food. */
const PACKED = [new RegExp(`[\\s,.;–—-]*(?:(?:and|but|with|please|pls) )*\\b(?:no|without|skip the|hold the|(?:we |i )?(?:don['’]?t|do not) (?:need|want|send|include)) (?:the |any |more )*${PACKING}(?:(?:,| or| and|,? no) (?:no )?${PACKING})*(?: (?:please|pls|thanks|needed))*(?=[\\s.!]*$|[.,;\\n]|\\s+and (?:no|not)\\b)`, "giu"), new RegExp(`^\\W*(?:no|without|skip the|hold the) ${PACKING}(?:(?:,| or| and) ${PACKING})*[\\s,.;:–—-]*(?=(?:just|only|need|send)\\b|\\d)`, "iu")];
/** Where it goes, who to bill and who to call name no food. They come off only when an order is still there without them. */
function withoutNotes(text: string, isFood: IsFood, isListed: IsFood): string {
  let plain = text;
  for (const note of WHERE_TO) {
    const next = plain.replace(note, (all: string) => (A_NO.test(all) || OFF_ISLAND.test(all) ? all : " "));
    if (next !== plain && isFood(next)) plain = next.trim();
  }
  // "No milk this week" is about the order, and with no milk on the list there's nothing to leave out.
  plain = plain.replace(/[\s,.;–—-]+(?:(?:and|but) )?no ([^,.;:!?\n\d]{3,30}?) (?:this (?:week|month|time|order|round)|today|for now)(?=[\s.!]*$|[,.;\n])/giu, (all: string, food: string) => (isListed(food) || /\b(?:nuts?|peanuts?|gluten|wheat|shellfish|sesame|pork|allerg\w*)\b/i.test(food) ? all : ""));
  for (const note of PACKED) {
    const next = plain.replace(note, " ");
    if (next !== plain && isFood(next)) plain = next.replace(/^\s*just /i, "").trim();
  }
  return plain;
}

/** "Bacon, no substitutes": only what they named, and nothing close to it. */
const NO_OTHERS = /[\s,.;(–—-]*\b(?:(?:with )?no|without)(?: any)? (?:substitut\w*|subs|alternatives?|alternates?|equivalents?|replacements?|swaps)(?: (?:please|pls|thanks|ok|okay))*[\s.!)]*(?=$|[\n,.;])/gi;

const PAIR = /\s*((?:(?!\b(?:yes|no|yep|nope|nah)\b)[^\n:=();])+?)\s*(?:[:=(]|[,–—-](?= ?\p{L}))?\s*\b(yes|yep|yeah|no|nope|nah)\b\s*\)?(?:[\s,;.!|/]|and\b|but\b)*/giuy;
/** "Taro: no, pita: yes" and "taro (no) pita (yes)": each answer belongs to the food in front of it. */
function answeredEach(text: string, isFood: IsFood): Told {
  const [yes, no]: [string[], string[]] = [[], []];
  const said = text.replace(/[\s,.!]+(?:please|pls)[\s.!]*$/i, "");
  PAIR.lastIndex = 0;
  for (let at = 0; at < said.length; at = PAIR.lastIndex) {
    const found = PAIR.exec(said);
    if (!found || !isFood(found[1]!)) return { text, no: [] };
    (/^y/i.test(found[2]!) ? yes : no).push(found[1]!.trim());
  }
  if (yes.length === 0 || no.length === 0) return { text, no: [] };
  return { text: `${yes.join(", ")}, ${no.map((food) => `no ${food}`).join(", ")}`, no };
}

const AMOUNT = "(?:\\d+ ?(?:cs|cases?|bx|box(?:es)?|bags?|lbs?)? ?(?:of )?)?";
const FOOD = "([^,.;:!?\\n\\d]{3,40}?)";
const ROUND = "(?:time|week|month|year|order|round|delivery|shipment)";
const NEED = "(?:(?:we|i)(?:['’]?d| would)? )?(?:also |still |will |just )*(?:need|want|like|take|get|send|give us|give me)";
const CLAUSE = "(?<=^|[,.;\\n])(\\s*(?:(?:please|pls|and|also|then|can you|could you|can we|lets|let['’]s|i want to|we want to) )*)";
const CLAUSE_END = "(?=(?: (?:please|pls|thanks|thx|tnx|this week|today|this time))*\\s*(?:$|[,.;!?\\n]))";
const ONE = "([^,.;:!?\\n\\d]{3,40}?)";
/** What goes in is the group named first or second. Each becomes "pita instead of taro". */
const TRADES: { read: RegExp; want: 1 | 2 }[] = [
  // "Swap 2 cs pita in for the taro"
  { read: new RegExp(`${CLAUSE}(?:swap|switch|trade|sub|substitute|exchange|change|put|bring)(?: in)? (?:the |some )?(${AMOUNT})${ONE} in (?:for|instead of|in place of) (?:the |my |our )?(${AMOUNT})${ONE}${CLAUSE_END}`, "giu"), want: 1 },
  // "Substitute 2 cs taro with 3 cs pita"
  { read: new RegExp(`${CLAUSE}(?:swap|switch|trade|sub|substitute|exchange|change|replace)(?: out)? (?:the |my |our )?(${AMOUNT})${ONE} (?:with|by) (?:the |some )?(${AMOUNT})${ONE}${CLAUSE_END}`, "giu"), want: 2 },
  { read: new RegExp(`${CLAUSE}(?:not|no) (?:the |any )?(${AMOUNT})${ONE},? but (?:the |some |just |rather )*(${AMOUNT})${ONE}${CLAUSE_END}`, "giu"), want: 2 },
  { read: new RegExp(`${CLAUSE}(?:(?:we|i)(?:['’]?(?:re|m)| are| am) )?(?:returning|sending back) (?:the |our |my )?(${AMOUNT})${ONE}[,.;]? (?:(?:but|and|so) )?${NEED} (?:the |some )?(${AMOUNT})${ONE}${CLAUSE_END}`, "giu"), want: 2 },
];
function traded(typed: string, isFood: IsFood): string {
  // The "with" in "chili with beans" swaps nothing.
  const text = /\b(?:swap|switch|trade|sub|substitute|exchange|change|replace)\b/i.test(typed) ? typed.replace(/\bchili with beans\b/gi, "chili beans") : typed;
  return TRADES.reduce(
    (said, { read, want }) =>
      said.replace(read, (all: string, lead: string, amount1: string, first: string, amount2: string, second: string) => {
        if (!isFood(first) || !isFood(second) || A_NO.test(`${first} ${second}`)) return all;
        return want === 1 ? `${lead}${amount1}${first} instead of ${second}` : `${lead}${amount2}${second} instead of ${first}`;
      }),
    text,
  );
}
/** "Why is there no taro", "you have no taro?": they want it. */
const WHERE_IS = /^\W*(?:(?:why|how come)(?: (?:is|are) there| there(?:['’]?s| is| are)| (?:do )?you(?: guys)? have)? no(?: more)?|why (?:don['’]?t|do) you(?: guys)? (?:not )?have(?: any)?|how come you(?: guys)? don['’]?t have(?: any)?|(?:so )?you(?: guys)? (?:have no|don['’]?t have(?: any)?)(?=[^,.;:!?\n]*\?)) ([^,.;:!?\n]{3,40})(?:[\s,?!.]*(?:please|pls))?[\s?!.]*$/iu;

/** Both of them are wanted, one of them maybe only when the other runs out. */
const BOTH: RegExp[] = [
  new RegExp(`^\\W*(?:besides|aside from|apart from|on top of|in addition to) (?:the |our |my )?${AMOUNT}${FOOD},? ${NEED} (?:some |the )?([^.;:!?\\n]+?)(?: too| also| as well)?[\\s.!]*$`, "iu"),
  new RegExp(`^\\W*([^,.;:!?\\n]{3,48}?),? if (?:(?:you|u|yall)(?: guys)? (?:have|got|do)(?: it| any| some| them)?|available|in stock|there['’]?s any)[,.;]* (?:(?:and |but )?if not|otherwise|or else|else|or)[, ]+(?:then |just |send |give us )*([^.;:!?\\n]+?)(?: instead)?[\\s.!]*$`, "iu"),
  new RegExp(`^\\W*(?:([^,.;:!?\\n]{3,48}?),? or )?([^,.;:!?\\n]{3,48}?),? if (?:there['’]?s |you have |you got |theres |(?:you['’]?re|youre|your|ur) out of )?(?:no |the )?${FOOD}(?: left)?[\\s.!]*$`, "iu"),
];
/** "Besides taro we also need pita", "taro if you have it, if not pita", "pita if no taro". */
function wantsBoth(text: string, isFood: IsFood): string {
  for (const read of BOTH) {
    const each = read.exec(text)?.slice(1).filter(Boolean) ?? [];
    // "Crackers if no nuts" may be about what's in the crackers.
    if (each.length < 2 || !each.every(isFood) || each.some((food) => NOT_ANY_MORE.test(food)) || (read === BOTH[2] && IN_FOOD.test(each.at(-1)!) && !/ /.test(each.at(-1)!.trim()))) continue;
    if (read === BOTH[2] && !/\bif\b[^]*\b(?:no|out of)\b/i.test(text)) continue;
    return [...new Set(each.map((food) => food.trim()))].join(", ");
  }
  return text;
}

const TOO_MUCH = "too (?:expensive|pricey|costly|much|high|dear)";
const OVER_IT: RegExp[] = [
  // "Last time taro, this time pita"
  new RegExp(`^\\W*(?:the |my |our )?(?:last|previous) ${ROUND}[:,]?(?: (?:was|it was|(?:we|i) (?:got|had|ordered|took)))? ${AMOUNT}${FOOD}[,.;]? (?:(?:but|and|so) )?this ${ROUND}[:,]? (?:(?:it['’]?s|is|make it|lets do|${NEED}) )?([^.;:!?\\n]+?)[\\s.!]*$`, "iu"),
  new RegExp(`^\\W*${AMOUNT}${FOOD} last ${ROUND}[,.;]? (?:(?:but|and|so) )?([^.;:!?\\n]+?) this ${ROUND}[\\s.!]*$`, "iu"),
  // "Nobody buys taro, send pita", "got taro, wanted pita", "do not include taro with my pita"
  new RegExp(`^\\W*(?:nobody|no ?one|hardly anyone|(?:no|none of (?:the|our|my)) (?:customers?|guests?|kids)) (?:here )?(?:buys?|wants?|eats?|likes?|orders?|touches)(?: the| our)? ${FOOD}(?: here| anymore)?[,.;] (?:so )?(?:(?:please|pls|just) )?(?:${NEED}) ([^.;:!?\\n]+?)(?: instead)?[\\s.!]*$`, "iu"),
  new RegExp(`^\\W*(?:(?:we|i) )?(?:got|received) (?:the )?${AMOUNT}${FOOD},? (?:but )?(?:(?:we|i) )?(?:wanted|ordered|asked for) ([^.;:!?\\n]+?)[\\s.!]*$`, "iu"),
  new RegExp(`^\\W*(?:please |pls )?(?:do not|don['’]?t) (?:include|send|put|add|give us) (?:any |the )?${FOOD} with (?:my|our|the) ([^.;:!?\\n]+?)[\\s.!]*$`, "iu"),
  new RegExp(`^\\W*(?:no|not|skip|forget)(?: more)? (?:the |any )?([^,.;:!?\\n\\d]{3,40}?)[,.;]\\s*([^.;:!?\\n]+?),? instead[\\s.!]*$`, "iu"),
  new RegExp(`^\\W*(?:the |your )?([^,.;:!?\\n\\d]{3,40}?)(?:['’]s| is| are| got| cost)?(?: way| getting| just)* ${TOO_MUCH}(?: now| for us)?[,.;]\\s*(?:so )?([^.;:!?\\n]+?),? instead[\\s.!]*$`, "iu"),
  /^\W*(?:please |pls |can you |can we |lets |let['’]s )*get(?:ting)? rid of (?:the |our |my |all (?:the )?)*([^,.;:!?\n\d]{3,60}?)(?:[,.;]+\s*(?:and |then )?|\s+(?:and|then)\s+)(?:(?:just|please|pls|then) )*(?:add|send|get|give(?: me| us)?|bring|put|need|want|we want|we need)(?: in)?(?: (?:me|us))? ([^.;:!?\n]+?)(?: instead)?[\s.!]*$/iu,
  /^\W*(?:we|i) (?:never|dont|don['’]t|do not) (?:ever |really )?use (?:the |any )?([^,.;:!?\n\d]{3,40}?)[,.;]\s*(?:so )?(?:what|which|any) (?:kinds? of |types? of |other )?([^.;:!?\n]+?) (?:do|have) (?:you|u)(?: guys)?(?: have| got| carry| sell)?[\s.!?]*$/iu,
];
/** "No taro, pita instead", "taro is too expensive, pita instead", "get rid of the taro, add pita". */
function overIt(text: string, isFood: IsFood, isGoods: IsFood): Told {
  // "No red or yellow onions, white onions 2 bags"
  const color = /^\W*no (?:(?:red|yellow|green|white|orange|purple|brown)(?:,? (?:or|and) |, ?| ))+([\p{L}]{3,})[,.;]\s*((?:\d[^,;]*? )?(red|yellow|green|white|orange|purple|brown) \1\b[^,;]*)$/iu.exec(text);
  if (color && !new RegExp(`\\b${color[3]!}\\b`, "i").test(text.slice(0, text.length - color[2]!.length))) return { text: color[2]!, no: [] };
  for (const read of OVER_IT) {
    const found = read.exec(text);
    if (!found) continue;
    // "Last time we got canned pineapple, this time fresh" is still about pineapple.
    const way = /^(fresh|frozen|canned)(?: ones?)?$/i.exec(found[2]!.trim())?.[1];
    if (way && isFood(found[1]!)) return { text: `${way} ${found[1]!.replace(/\b(?:fresh|frozen|canned) /gi, "")}`, no: [] };
    const [no, wanted] = [foodsIn(found[1]!), found[2]!.replace(ASKS, "").replace(TRAIL, "")];
    if (no.length === 0 || !no.every(isFood) || !foodsIn(wanted).every(isGoods) || !foodsIn(wanted).length || NOT_ANY_MORE.test(wanted)) continue;
    return { text: no.length === 1 && !/,|\band\b/.test(wanted) ? `${wanted} instead of ${no[0]!}` : `${wanted}, ${no.map((food) => `no ${food}`).join(", ")}`, no };
  }
  return { text, no: [] };
}

/** Talk around an order that names no food and changes nothing about one. */
function lessTalk(text: string): string {
  const plain = text
    // "Carrots, peas all non frozen" is a no over every one of them.
    .replace(/[\s,]+(?:(?:and )?(?:all|both|each|everything)(?: of (?:them|it))?(?: is| are)?) (?:non[- ]?|not |without |no )(frozen|canned|fresh)[\s.!]*$/i, ", no $1")
    .replace(/(?<=\p{L}),? but (?:please |pls )?(?:do not|don['’]?t) (?:include|send|add|bring|give (?:us|me))(?: any| the)? (?=\p{L})/giu, ", no ")
    .replace(/\bsum (?=\p{L})/giu, "some ")
    .replace(/\b4 (?:da|the) /gi, "for the ")
    .replace(/\s+(?:these days|lately|nowadays)\b/gi, "")
    .replace(/^\W*(?:(?:it['’]?s |just |only )*(?:not|a) (?:a )?(?:huge|big|large|small|little|tiny|quick) (?:order|one)(?: this (?:time|week))?)[\s,.:;–—-]+(?=\S)/i, "")
    .replace(/[?,.]? *(?:\band )?\bhow big (?:is|are) (?:the |each |a |an |one )?(?:jars?|cans?|box(?:es)?|cases?|bags?|jugs?|tubs?)\b/gi, "")
    .replace(/ (?:to|on) (?:my |our |the )?(?:p\.?o\.?|order|invoice) ?(?:#|no\.?|number)? ?\d[\w-]*/gi, "")
    .replace(/\b(?:(?:my|our|the) )?(?:last |latest |yesterday['’]?s |today['’]?s )?(?:order|delivery|shipment) (?:was |is |came )?(?:missing|short(?: on)?)\b|^\W*(?:we (?:are|were) |we['’]re )?missing\b/gi, "need")
    .replace(/\b(?:(?:the|our|my) )?(?:kids|customers|guests|students|staff|people|everyone|everybody) (?:want|like|love|prefer|(?:are |keep )?asking for|asked for)\b/gi, "we want");
  if (A_NO.test(plain.replace(/^\W*no more [^,.;]+/i, ""))) return plain;
  return plain
    .replace(/\b(give us|give me|send(?: us| me)?|bring(?: us| me)?|need|want|add|get|some|a few|\d+ ?(?:cs|cases?|bags?|box(?:es)?)?) more (?=\p{L})(?!than\b)/giu, "$1 ")
    .replace(/\b(we want [^,.;]+?) instead(?=\s*[.!?]*$)/i, "$1")
    .replace(/(\d ?-?(?:gal(?:lons?)?|oz|lbs?|ct)\.?) ones?\b/gi, "$1");
}

const LINKS = /^(?:[\s,.;!&–—-]+|\b(?:so|but|and|just|only|then|the|we|i|need|want|send|give|please|pls)\b(?!['’]))+/i;
const DONE_WITH = new RegExp(
  "(^|[\\n,.;!]\\s*|\\b(?:and|but|so|hi|hey|hello|ok|thanks) )(?:(?:we|i)(?:['’]?(?:re|m|ve)| are| am| have)? |im |were )?(?:(?:all|already|still|pretty|really|got|just|totally|now) )*" +
    "(?:(?:good|set|fine|okay|ok|covered|stocked|loaded|overstocked)(?: up)? (?:on|for)|(?:loaded|stocked|overloaded|overstocked)(?: up)? with|(?:have|got) (?:plenty|enough|too much|too many|tons|loads)(?: of)?) (?:the |our |any )?" +
    "([\\p{L}'’&, -]{3,60}?)(?=\\s*(?:[,.;!\\n]|\\b(?:so|but|just|only|need|send|give|gimme|want|please|pls|thanks|we|i|let|for now|right now|now|today|this week)\\b|\\band (?:just|only|need|send|give|want|we|i)\\b|$))",
  "giu",
);
/** "I'm good on bananas just the kiwi", "we're loaded with rice": they have plenty of it, so it's a no. */
function doneWith(text: string, isFood: IsFood, isGoods: IsFood): Told {
  const no: string[] = [];
  const left = text.replace(DONE_WITH, (all: string, before: string, foods: string) => {
    // "We're good on time" is about the delivery.
    if (/^(?:the )?(?:prices?|pricing|time|delivery|dates?|samples?|paperwork|credit|everything else)$/i.test(foods.trim())) return `${before}\n`;
    const each = foodsIn(foods);
    if (!each.length || !each.every(isGoods)) return all;
    no.push(...each);
    return `${before.replace(/\b(?:and|but|so)\b\s*$/i, "")}\n`;
  });
  if (left === text) return { text, no };
  const wanted = left.split("\n").map((bit) => bit.replace(LINKS, "").replace(/^(?:for now|right now|now|today|this week)\b/i, "").replace(LINKS, "").replace(TRAIL, "")).filter((bit) => /\p{L}/u.test(bit)).join(", ");
  if (no.length === 0) return { text: isFood(wanted) ? wanted : text, no };
  return { text: `${isFood(wanted) ? `${wanted}, ` : ""}${no.map((food) => `no ${food}`).join(", ")}`, no };
}

const foodsIn = (text: string) =>
  text
    .replace(/\bpork (?:and|&|n) beans\b/gi, "pork beans")
    .split(/\s*(?:,|&|\band\b|\bor\b)\s*/i)
    .map((food) => food.replace(ARTICLE, "").trim())
    .filter((food) => /\p{L}/u.test(food));

const THEN = "(?:january|february|march|april|may|june|july|august|september|october|november|december)";
const LATE = new RegExp(`^(?:(?:maybe|and|but|hold|save|push|do) )*(.+?)[ ,]+(?:can (?:wait|come) )?(?:(?:for|until|till?|to|in) )?(?:(?:the )?next (?:month|week|time|order|year|delivery|round)|later(?: on)?|(?:some )?(?:an)?other (?:time|day|week)|after (?:new years?|christmas|the holidays?)|(?<=in )${THEN})$`, "i");
const LATE_FIRST = /^(?:maybe )?(?:next (?:month|week|time|order|year)|later(?: on)?)[: ]+(?:we(?:['’]?ll)? |i(?:['’]?ll)? |do |need |want |the )*(.+)$/i;
const NOT_TILL = /^(.+?)[ ]+(?:not|dont need (?:it|them)|no) (?:till?|until|before) .+$/i;
const NOW = /^(.+?)[ ]+(?:right now|now|today|this (?:week|month|time|order|round|delivery)|for now|asap|tonight|first)$/i;
const NOW_FIRST = /^(?:(?:right |for )?now|today|this (?:week|month|time|order))[: ]+(?:just |only |we need |i need |need |want |send |the )*(.+)$/i;
/** "Onions next month, potatoes now": the later one isn't in this order. */
function notYet(text: string, isFood: IsFood): Told {
  const same = { text, no: [] };
  const whole = text.replace(TRAIL, "");
  if (NOT_ANY_MORE.test(whole.replace(/\b(?:not|no) (?:till?|until|before)\b/gi, ""))) return same;
  const pieces = whole.split(/\s*(?:[,;\n]|[.!](?=\s|$)|\s[-–—]\s|\bbut\b|(?<=\b(?:month|week|time|order|year|later|now|today|asap|friday|monday)) (?:and|&) )\s*/i).filter((piece) => /\p{L}/u.test(piece));
  if (pieces.length < 2) return same;
  const read = pieces.map((piece) => {
    const notTill = NOT_TILL.exec(piece)?.[1];
    if (notTill !== undefined) return { food: notTill, when: "not till" };
    const late = LATE_FIRST.exec(piece)?.[1] ?? LATE.exec(piece)?.[1];
    const now = late === undefined ? (NOW_FIRST.exec(piece)?.[1] ?? NOW.exec(piece)?.[1]) : undefined;
    return { food: late ?? now ?? piece, when: late !== undefined ? "late" : now !== undefined ? "now" : "" };
  });
  const sure = read.some(({ when }) => when === "now");
  if (!read.some(({ when }) => when === "late" || when === "not till") || !read.every(({ food }) => foodsIn(food).length > 0 && foodsIn(food).every(isFood))) return same;
  // "5 cs onions next week" by itself is when to bring them.
  if (!sure && read.some(({ food, when }) => when === "late" && /\d/.test(food))) return same;
  // "Onions, carrots next month, potatoes now": a food with no time said goes with the next one that has it.
  // "Kiwi, bananas not till Friday" only puts off the bananas.
  // "2 cs bacon, corn later" has an amount for now.
  const amounts = !sure && read.every(({ food, when }) => /\d/.test(food) !== (when === "late"));
  const said = read.map(({ when }, i) => when || (amounts ? "now" : "") || (read.slice(i).find((later) => later.when)?.when === "late" ? "late" : "now"));
  if (!sure && read.some(({ when }, i) => !when && said[i] === "late")) return same;
  const now = read.filter((_, i) => said[i] === "now").map(({ food }) => food);
  if (now.length === 0) return same;
  const no = read.filter((_, i) => said[i] !== "now").flatMap(({ food }) => foodsIn(food.replace(/^\s*\d+ ?(?:cs|cases?|bx|box(?:es)?|bags?|lbs?)? ?(?:of )?/i, "")));
  return { text: `${now.join(", ")}, ${no.map((food) => `no ${food}`).join(", ")}`, no };
}
const NOT_ANY_MORE = /\b(?:no|not|never|without|except|cancel|skip|hold)\b|n['’]t\b/i;

/** What may be about an allergy, a diet or a faith. "No pork:" over a list stays a question for the supplier. */
const IN_FOOD = /\b(?:pork|beef|meats?|fish|seafood|shellfish|shrimps?|eggs?|milk|dairy|cheese|wheat|gluten|flour|soy|nuts?|peanuts?|sesame|sugar|salt|msg|oil|onions?|garlic|corn|alcohol|lactose|mustard|spicy?|additives?)\s*$/i;
/** "No spam: corned beef, tuna": the one in front comes off the list after it. "No Hormel: chili, ham" is any other brand of them. */
function listUnder(text: string, isFood: IsFood, isGoods: IsFood, isBrand: IsFood, isListed: IsFood): Told {
  const found = /^\W*(?:(?:hi|hello|hey|thanks|please|pls|ok|okay)\b[\s,.!-]*)*(?:no|not|skip|minus|without|w\/o) (?:the |any |more )?([^:,;\n]{3,40}?)\s*:\s*([^:]+)$/iu.exec(text);
  if (!found) return { text, no: [] };
  const [, food, list] = found as unknown as [string, string, string];
  const wanted = list.replace(TRAIL, "");
  if (!foodsIn(wanted).every(isGoods) || !isFood(wanted) || NOT_ANY_MORE.test(wanted)) return { text, no: [] };
  if (isBrand(food)) return { text: `${food} ${wanted}`, no: [] };
  if (!isFood(food) || (IN_FOOD.test(food) && !(/ /.test(food.trim()) && isListed(food)))) return { text, no: [] };
  return { text: `${wanted}, no ${food}`, no: [food] };
}

interface Told {
  text: string;
  /** The foods it says no to. */
  no: string[];
  /** Nothing close to it either: "no substitutes". */
  strict?: boolean;
}

/** All of the above, in order. `isGoods` is any food at all, on this list or not, and `isExact` is one of ours with nothing misspelled. */
export function plainly(typed: string, { isFood, isExact, isGoods, isBrand, isListed, hasRow, comesOther }: { isFood: IsFood; isExact: IsFood; isGoods: IsFood; isBrand: IsFood; isListed: IsFood; hasRow: IsFood; comesOther: (food: string, how: string) => boolean }): Told {
  const tail = signature(typed);
  // "Bananas - Kiwi from New Zealand" could be an order for both. "- Olive from Reef Hotel" is somebody's name.
  const name = isExact(tail.split(/,|@|\b(?:at|from)\b/)[0]!) && !PLACE.test(tail) ? "" : tail;
  const all = withoutNotes(greeted(withoutLetterhead(withoutName(name ? typed.slice(0, typed.length - name.length) : typed, isGoods), isGoods)), isFood, hasRow);
  const alone = all.replace(NO_OTHERS, "\n").trim();
  const strict = alone !== all && isGoods(alone);
  const asked = WHERE_IS.exec(all)?.[1];
  if (asked && isFood(asked)) return { text: `do you have ${asked}`, no: [], strict };
  const text = wantsBoth(insteadOf(lessTalk(traded(strict ? alone : all, isFood)).replace(/(?<![\p{L}])['’]?cept(?: for)?(?= )/giu, "except").replace(/(?<=\p{L},? )(?:but )?exclud(?:e|es|ed)(?= )/giu, "except").replace(DELIVER, "$1send "), isFood, isListed), isFood);
  for (const read of [answeredEach(text, isFood), overIt(text, isFood, isGoods), doneWith(text, isFood, isGoods), notYet(text, isFood), listUnder(text, isFood, isGoods, isBrand, isListed)]) if (read.text !== text) return { ...read, strict };
  return { text: noneOf(theOne(byVerb(ranOut(noThanks(text, isFood), isFood), isFood), isFood), comesOther), no: [], strict };
}
