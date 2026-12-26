import { saysNo } from "../../kit/diet";
import type { Item } from "./data";
import { assorted, groupFor } from "./groups";
import { hasSize, readSizes } from "./sizes";
import { COMES_IN, DIET, FLAVOR_STEMS, FLAVORED, folded, KINDS_OF, stem } from "./words";

/**
 * What a buyer says they don't want, in the words of this list: "chicken, omit Tyson", "lettuce, hold the iceberg",
 * "2 cases bagels (no blueberry), 3 cases romaine". Allergies and common foods are the shared reader's.
 */
export interface Unwanted {
  /** In the words of the list: "red onion", "16/20", "leafy greens". */
  said: string;
  words: string[];
  is: (item: Item) => boolean;
}
export interface RuledOut {
  /** The search without any of it. */
  left: string;
  /** The search with a misspelled word after a "no" put right, for the shared reader. */
  fixed: string;
  /** Each thing they don't want. There's at least one of it on the list, so "we left it out" is true. */
  out: Unwanted[];
  /** They don't want it hot, which few listings say. */
  mild: boolean;
  /** There's a "no" in it we can't place. Then nothing is listed. */
  unread: boolean;
}

/** After "no" or "not", these rule out nothing to eat. */
const NOT_A_THING = "(?!\\s*(?:\\.? ?#?\\d|(?:sure|rush|hurry|worries|problem|idea|clue|later|longer|yet|less|more than|if|only|too|so|very|overly|have|today|tomorrow|tonight|until|till|before|after|on|else|need to|substitut\\w*|subs|swaps?|replacements?|partials?|back ?orders?|exceptions?|receipts?|signature|invoices?)\\b))";
const DONT = "(?:do not|does not|did not|will not|don['’]?t|doesn['’]?t|won['’]?t|didn['’]?t)";
/** "Pass on the hearts", "we've had enough lamb", "hold the iceberg": a no without the word. */
const SOFTER = "(?:a )?(?:hard )?pass(?:ing)? on|(?:(?:(?:i|we)(?:['’]ve|ve)? )?(?:had|got)|(?:i|we) have) (?:more than )?enough(?: of)?|(?:sick|tired|done|fed up|over it) with|['’]?cept(?: for)?|nada|nt(?= )|(?<=(?:^|[,;(]|\\b(?:with|and|but))\\s*)zero(?= (?!sugar|carb|cal|fat|salt|sodium))|hold(?: off on)?(?= the| any)";
const LEAD = [
  SOFTER, `no more${NOT_A_THING}`, "no need (?:for|to (?:send|add|include|bring|put|pack))", "(?:you )?(?:don['’]?t|do not) (?:have|need) to (?:send|add|include|bring|put|pack)", `(?:no|not)\\b${NOT_A_THING}`, "without", "neither", "w\\/ ?o(?:ut)?", "n0(?= )", "(?<=[\\s(]|^)-(?=[a-z]{3})", "86(?= (?:the |any |all )?[a-z]{4})", "cancel", "remove", "scratch", "drop(?= (?:the|all|any))", "(?:stop|quit) (?:sending|ordering|buying)(?: us| me)?", "not interested in", "munga", "taya", "ti ya-?hu", "minus", "except(?:ing)?(?: for)?", "exclud(?:e|es|ing)", "omit(?:s|ting)?", "avoid(?:s|ing)?", "skip(?:ping)?", "(?:leave|leaving|take) (?:out|off)(?= )", "ditch", "nix",
  "other than", "apart from", "aside from", "(?<=\\S )besides", "instead of", "rather than", "(?<=\\b(?:any|every)(?:thing)? )but", "(?<=\\b(?:all|any|every)(?: [a-z]+)? )but", "never(?: (?:buy|want|use|eat|like|order|get|take|serve|sell))?", "sans", "nor", "hates?", "dislikes?", "can(?:['’]?t|not| not) (?:stand|do|use|sell|serve)",
  `${DONT} (?:want|like|need|eat|use|send|give|include|add|bring|put|take|buy|get|order|show|sell|serve)(?: me| us)?`, "(?<!(?:not|n['’]?t) )forget(?: about)?", "sick of", "tired of", "(?:that|which) (?:isn['’]?t|aren['’]?t|is not|are not)", "(?:is|are)n['’]?t from",
].join("|");
/** What ends it: a comma, or the start of what they do want. */
const STOP = "$|[,;.?!()\\n]|\\s+-(?=[a-z]{3})|\\s+(?:no|not|without|but|just|only|need|give|send|want|i|we|instead|for|with|please|pls|then|because|since|thanks?|thank you|delivered|by|to|here|and (?:\\d+|send|need|give|i|we))\\b|\\s+(?:and )?\\d+ ?(?:cases?|cs|box(?:es)?|bags?|sacks?|lbs?|pounds?|pallets?)\\b";
/** "No Skiba, Tyson and Vion" is no to all three. "No Skiba, 2 cases eggs and milk" and "no Skiba, just Vion and Tyson" aren't. */
const WANTS = "(?:\\d+|just|only|need|give|send|want|i|we|but|instead|then|please|pls|also|plus|add|with|can|do|have)";
const NEXT = `(?! ?${WANTS}\\b)(?:[^,;.?!()\\n\\d_]|_[\\w'’]+_(?!\\w))+`;
const SAID = new RegExp(`(?:[\\s,(]|^)(?:(?:but|and|just|with|or|i|we|they|that|which|please|pls) )*(?:${LEAD})(?:(?<=-)|(?![a-z-]))\\s*((?:[^,;.?!()\\n]+(?:, ?${NEXT})*,? (?:or|nor|and(?! ${WANTS}\\b)) [^,;.?!()\\n]+?|[^,;.?!()\\n]*?))(?=${STOP})`, "i");
/** "Tyson-free", "pork is banned here", "leave the iceberg out". */
const AROUND = [
  /\b(?:keep|leave|take|leaving|keeping) (?:the |any |all )?([a-z][a-z ]*?) (?:out|off)\b/i,
  /\b([a-z'’]+)[ -]free\b(?! (?:range|delivery|shipping|samples?|pickup|of)\b)/i,
  /\b(?:swap|replace|switch|trade) (?:out )?(?:the |my |our )?([a-z][a-z ]*?) (?:for|with)\b/i,
  /(?:^|[,.;\n]\s*)([a-z'’][a-z'’ ]*?)[?,:]? no(?= ?(?:$|[,.;!\n]))/i,
  /\b([a-z'’]+(?: [a-z'’]+)?) (?:is|are) (?:a |all )?(?:no[ -]?go|banned|forbidden|off (?:the table|limits)|not (?:wanted|allowed|ok|okay|needed|welcome))\b(?: here)?/i,
];
const SOFT = new RegExp(`(?:^|[\\s,(])(?:${SOFTER})(?![a-z-])|\\b(?:keep|leave) (?:the |any )?[a-z ]+? off\\b`, "i");
/** Last in "no thighs chicken", it's the food itself. */
const FOOD_LAST = /^(?:chicken|beef|pork|duck|turkey|lamb|fish|seafood|meat|shrimps?|prawns?|onions?|lettuces?|peppers?|cheeses?|potato(?:es)?|cabbages?|mushrooms?|squash|tomato(?:es)?|apples?|grapes?|carrots?|rice|yogurts?|gum|chips|cookies|candy|eggs?|juices?|drinks?|bread|bagels?|chocolates?|cream|berries|fruits?|vegetables)$/;
const SMALL = /^(?:the|a|an|any|ones?|from|of|kinds?|types?|that|those|these|this|your|my|our|added|extra|in|it|them|anything|brands?|stuff|things?|items?|really|single|out|made|by|me|us|all|more|some|other|like|x|for|named|called)$/;
const HOT = /\b(?:spicy|hot|spiced)\b/i;
/** How they want it, or how the order goes, where the shared reader hears a "no". None of these is a food to leave out. */
const HOW = /\b(?:not|never) (?:cut|overly [a-z]+)\b|\b(?:don['’]?t|do not) (?:substitute|drop)\b|\bno email\b/gi;

/**
 * "Sure Fresh" isn't "not sure", "Signature Select" isn't "no signature", and "5 Gum" isn't five of anything.
 * Names like these are held together with "_" while the rest is read.
 */
const HELD = /\d|[^\w\s'’-]|^(?:sure|signature)\b/i;
const letGo = (text: string) => text.replace(/_/g, " ").replace(/ {2,}/g, " ");
/** "No 16/20", "not 50 lb", "without the 4 packs": a size they don't want, read before any size is one they do. */
const SIZED = /(?<=\b(?:no|not|without|w\/o|except(?: for)?|minus|skip|omit|avoid|or|nor|and|than|of|but) (?:the |any |in )?)(?:\d+(?:\.\d+)?\s?[/x×]\s?\d+(?:\.\d+)?(?![\d/])(?:\s?(?:lbs?|oz|ct))?|\d+(?:\.\d+)?(?:\s?-\s?\d+)?\s?-?(?:#|%|(?:lbs?|pounds?|oz|ounces?|ct|count|pks?|packs?|kgs?|kilos?|gal|gallons?|liters?|l|ml|g|inch|in)\b\.?))(?:\s(?:bags?|sacks?|box(?:es)?|cases?|tubs?|packs?|sizes?)\b)?/gi;
function hold(query: string, names: string[]): string {
  const plain = (text: string) => text.toLowerCase().replace(/’/g, "'");
  const text = plain(query);
  return names
    .filter((name) => HELD.test(name) && text.includes(plain(name)))
    .sort((a, b) => b.length - a.length)
    .reduce((held, name) => held.replace(new RegExp(`(?<![\\w])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/['’]/g, "['’]")}(?!\\w)`, "gi"), (same) => `_${same.replace(/\band\b/gi, " ").replace(/[^a-z0-9'’]+/gi, " ").trim().replace(/ /g, "_")}_`), query);
}

interface List {
  items: Item[];
  /** The word on the list for one they typed, or nothing. */
  find: (word: string) => string;
  has: (item: Item, word: string) => boolean;
  names: string[];
  brands: string[];
}
/** Head on, feet on. */
const HOFO = /\bhofo\b/i;
export function ruledOut(query: string, { items, find, has, names, brands }: List): RuledOut {
  const none = { left: query, fixed: query, out: [], mild: false, unread: false };
  const sizes: string[] = [];
  const nos = /\b(?:no|not|without|w\/o|except|minus|skip|omit|avoid|nor|than|instead of|but)\b/i;
  // Only after a "no" of some kind: "16/20 or 21/25" is what they want.
  const held = hold(query, [...names, ...brands]).replace(SIZED, (size: string, at: number, all: string) => (nos.test(all.slice(0, at)) ? `_size${sizes.push(size.trim()) - 1}_` : size));
  /** Sizes go back as they were typed. */
  const free = (text: string) => letGo(text.replace(/_size(\d+)_/g, (_, at: string) => sizes[+at] ?? ""));
  const nay = (text: string) => saysNo(text.replace(/_[\w'’]+_(?!\w)/g, "it").replace(/\bsugar (?=snap|bab)/gi, "").replace(HOW, " ").replace(new RegExp(`${DIET.source}|\\bgluten[ -]?free\\b`, "gi"), " "), names);
  if (held === query && !nay(query) && !SOFT.test(query)) return none;
  // "Ginger, Turmeric & Lime" is one name, comma and all.
  let left = held;
  let fixed = left;
  const out: Unwanted[] = [];
  let [mild, unread, spoken] = [false, false, false];
  /** Reads one thing they said no to. False when it isn't a word on the list. */
  const read = (body: string): boolean => {
    let all = true;
    for (const one of body.split(/\s*(?:,|\/|&|\+|\b(?:or|and|nor)\b)\s*(?:no |not |any )?/i)) {
      if (HOT.test(one)) mild = true;
      const size = /_size(\d+)_/.exec(one);
      const plain = one.replace(/_size\d+_/g, " ");
      const add = (unwanted: Unwanted) => (items.some(unwanted.is) ? out.push(unwanted) > 0 : (all = false));
      if (size) {
        const typed = sizes[+(size[1] ?? 0)] ?? "";
        const not = readSizes(typed.replace(/\s(?:bags?|sacks?|box(?:es)?|cases?|tubs?|sizes?)$/i, "")).sizes;
        const on = folded(plain).split(" ").filter((part) => part && !SMALL.test(part) && !COMES_IN.test(part)).map(find);
        if (on.includes("") || not.length === 0) all = false;
        else add({ said: typed, words: on, is: (item) => on.every((word) => has(item, word)) && not.some((one) => hasSize(`${item.brand} ${item.name} ${item.pack}`, one)) });
        continue;
      }
      const group = groupFor(folded(one).split(" ").filter((part) => part && !SMALL.test(part)).join(" "));
      if (group) {
        add({ said: letGo(one).trim().toLowerCase().replace(/^(?:the|any|all|more) /, ""), words: [], is: group.has });
        continue;
      }
      const words = one.split(/[\s_-]+/).filter((word) => word && !HOT.test(word));
      const meant = words.map((word) => ({ word, on: folded(word).split(" ").filter((part) => part && !SMALL.test(part) && !COMES_IN.test(part)).map((part) => [part, find(part)] as const) }));
      const said = meant.flatMap(({ on }) => on);
      // "100% Wheat": the number isn't what they mind
      const missing = said.filter(([part, there]) => !there && !/^\d+$/.test(part));
      if (said.length === 0 && !HOT.test(one) && one.trim()) all = false;
      if (missing.length > 0) all = false;
      // Nuts and salmon aren't on the list at all, so there's nothing to leave out and nothing to say about it.
      else if (said.some(([, there]) => there) && said.every(([, there]) => !there || items.some((item) => has(item, there)))) {
        const on = said.flatMap(([, there]) => (there ? [there] : []));
        const flavor = on.every((word) => FLAVOR_STEMS.has(stem(word)));
        add({ said: on.join(" "), words: on, is: (item) => on.every((word) => has(item, word) || (HOFO.test(item.name) && /^(?:heads?|feet)$/.test(word))) || (flavor && (FLAVORED.has(item.category) || item.category === "dairy") && assorted(item)) });
      }
      for (const { word, on } of meant) {
        const [[part = "", there = ""] = []] = on;
        if (on.length === 1 && there && there !== part) fixed = fixed.replace(new RegExp(`(?<![a-z0-9])${word.replace(/[^\w]/g, "\\$&")}(?![a-z0-9])`, "gi"), there);
      }
    }
    return all && body.trim() !== "";
  };
  for (let turn = 0; turn < 40; turn += 1) {
    const around = AROUND.map((pattern) => pattern.exec(left.replace(new RegExp(`${DIET.source}|\\b(?:gluten|wheat|dairy|nut|peanut|egg|soy)[ -]?free\\b`, "gi"), (same) => "_".repeat(same.length)))).find(Boolean);
    const said = around ?? SAID.exec(left);
    if (!said) break;
    // "Hold the order until Friday" isn't about food.
    if (read(said[1] ?? "")) spoken = true;
    else if (!/^\W*(?:and |please )*hold\b/i.test(said[0])) unread = true;
    left = `${left.slice(0, said.index)} , ${left.slice(said.index + said[0].length)}`;
  }
  // "No thighs chicken", "no red onions": the cut or the color is what they don't want, and the food is.
  const last = out[out.length - 1];
  const food = last?.words[last.words.length - 1] ?? "";
  if (last && last.words.length > 1 && !unread && FOOD_LAST.test(food)) {
    const rest = left.replace(/\b(?:\d+ ?(?:cases?|cs|lbs?|bags?|boxes)|please|pls|only|just|ones?|is|are|the|fine|instead)\b/gi, " ");
    // "No red onions, white ones only"
    if (!/[a-z]{3}/i.test(rest)) left = `${food} ${left}`;
    else if ((rest.match(/[a-z]+/gi) ?? []).every((word) => KINDS_OF.has(word.toLowerCase()) || word.toLowerCase() === "regular")) left = `${rest.trim()} ${food}`;
  }
  left = left
    .replace(/\(\s*,?\s*\)?|\)/g, " ")
    .replace(/\bfor (?:me|us|him|her|them|my [a-z]+)\b/gi, " ")
    .replace(/\s*(?:,\s*)+/g, ", ")
    .replace(/^(?:[\s,]|(?:but|and|or|just)\b)+|(?:[\s,]|\b(?:but|and|or|just|with|i|we|are|am|def|definitely|anything|instead|please|pls))+$/gi, "")
    .trim();
  if (out.length === 0 && !mild && !unread && !spoken && !nay(left)) return none;
  return { left: free(left).trim(), fixed: free(fixed), out, mild, unread: unread || nay(left) };
}
