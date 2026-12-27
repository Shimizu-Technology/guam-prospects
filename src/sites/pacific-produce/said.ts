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
const PLACE = /\b(?:grill|caf[eé]|kitchen|restaurant|bar|hotel|store|market|mart|diner|bistro|bakery|deli|catering|school|church|truck|shack|resort|club|pub|house|eatery)\b/i;
/** "Thanks! Mia @ Blue Reef Cafe" and "- Ray, Harbor Grill": who it's from, when the name could pass for a food or a brand. */
function withoutName(text: string, isGoods: IsFood): string {
  const thanked = new RegExp(`^([^]*?\\b(?:thanks|thank you|thx|tnx|ty|cheers|regards)(?: so much| again| a lot)?)[\\s!.,–—-]+(${NAMED})(?:(?:,| @| at| from) ?(${NAMED}))?[\\s.!]*$`, "u").exec(text.replace(/\b(?:Thank(?:s| you)|Thx|Cheers|Regards)\b/g, (word) => word.toLowerCase()));
  if (thanked && (PLACE.test(thanked[3] ?? thanked[2]!) || !isGoods(`${thanked[2]} ${thanked[3] ?? ""}`))) return thanked[1]!;
  const signed = new RegExp(`^([^]*?)\\s[–—~-] ?(\\p{Lu}[\\p{L}'’]+)(?:(,)| @| at| from) ?(${NAMED})[\\s.!]*$`, "u").exec(text);
  return signed && (PLACE.test(signed[4]!) || (!signed[3] && !isGoods(signed[2]!) && !isGoods(signed[4]!))) ? signed[1]! : text;
}

const A_NO = /\b(?:no|not|never|without|except|stop|quit)\b|n['’]t\b|\b(?:dont|doesnt|didnt|wont|cant)\b/i;
/** Talk around an order that names no food and changes nothing about one. */
function lessTalk(text: string): string {
  const plain = text
    .replace(/\s+(?:these days|lately|nowadays)\b/gi, "")
    .replace(/\b(?:(?:my|our|the) )?(?:last |latest |yesterday['’]?s |today['’]?s )?(?:order|delivery|shipment) (?:was |is |came )?(?:missing|short(?: on)?)\b|^\W*(?:we (?:are|were) |we['’]re )?missing\b/gi, "need")
    .replace(/\b(?:(?:the|our|my) )?(?:kids|customers|guests|students|staff|people|everyone|everybody) (?:want|like|love|prefer|(?:are |keep )?asking for|asked for)\b/gi, "we want");
  if (A_NO.test(plain.replace(/^\W*no more [^,.;]+/i, ""))) return plain;
  return plain
    .replace(/\b(give us|give me|send(?: us| me)?|bring(?: us| me)?|need|want|add|get|some|a few|\d+ ?(?:cs|cases?|bags?|box(?:es)?)?) more (?=\p{L})(?!than\b)/giu, "$1 ")
    .replace(/\b(we want [^,.;]+?) instead(?=\s*[.!?]*$)/i, "$1")
    .replace(/(\d ?-?(?:gal(?:lons?)?|oz|lbs?|ct)\.?) ones?\b/gi, "$1");
}

/** All of the above, in order. `isGoods` is any food at all, on this list or not, and `isExact` is one of ours with nothing misspelled. */
export function plainly(typed: string, { isFood, isExact, isGoods, comesOther }: { isFood: IsFood; isExact: IsFood; isGoods: IsFood; comesOther: (food: string, how: string) => boolean }): string {
  const tail = signature(typed);
  // "Bananas - Kiwi from New Zealand" could be an order for both. "- Olive from Reef Hotel" is somebody's name.
  const name = isExact(tail.split(/,|@|\b(?:at|from)\b/)[0]!) && !PLACE.test(tail) ? "" : tail;
  const text = lessTalk(withoutLetterhead(withoutName(name ? typed.slice(0, typed.length - name.length) : typed, isGoods), isGoods)).replace(/(?<![\p{L}])['’]?cept(?: for)?(?= )/giu, "except").replace(DELIVER, "$1send ");
  return noneOf(theOne(byVerb(ranOut(noThanks(text, isFood), isFood), isFood), isFood), comesOther);
}
