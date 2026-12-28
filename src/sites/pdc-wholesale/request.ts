import { hasUnit, readSizes, type Size } from "./sizes";
import { DIET, folded, LOCAL, shipping, TOPICS, WHEN, WHERE, WHERE_ALONE, type Topic } from "./words";

/** How many they want. "10 cases" isn't a size, and "a pallet" isn't a name. */
export interface Amount {
  n?: number;
  /** "case", "pallet", "bag". Empty for a bare number in front ("12 buns"). */
  unit: string;
  /** "Fewer than 10 cases". */
  less?: boolean;
}

/** What a listing has to say itself, in its own name. */
const TRAITS = ["boneless", "skinless", "bone in", "skin on", "cooked"] as const;
export type Trait = (typeof TRAITS)[number];

/** How a search is read to find things. It never becomes the message: that's what they typed. */
export interface Request {
  /** Every word, as typed. */
  raw: string;
  /** What they asked for, in their words, without "do you have", the amount, the day or the island. */
  text: string;
  /** The same, ready to match: no sizes, no diet, no "fresh". */
  words: string;
  /** "Without bones", "no skin", "cooked": only a listing that says so itself will do. */
  must: Trait[];
  /** "Raw": never one that's printed as cooked. */
  raws: boolean;
  sizes: Size[];
  amount?: Amount;
  diet?: string;
  /** All of them, when there's more than one: "sugar free, caffeine free". */
  diets: string[];
  state?: "fresh" | "frozen" | "chilled" | "unfrozen";
  /** "Chilled preferred, frozen ok": both will do. */
  either?: boolean;
  topic?: Topic;
  /** "Yigo", in "do you deliver to Yigo". */
  place?: string;
}

const LEAD_IN = new RegExp(
  `^\\s*(?:${[
    "(?:hi|hello|hey|good (?:morning|afternoon)|h[aå]fa adai)\\b[ ,!.]*(?:there|pdc)?",
    "(?:do|did|does|can|could|would|will) (?:you|u|we|i|pdc|y'?all)(?: guys)?(?: please)?(?: (?:have|carry|sell|stock|supply|get|got|do|make|bring in|order|buy|offer|deliver|ship|source|find|quote|send|give|need|want|like))?(?: (?:me|us))?(?: a (?:quote|price))?(?: (?:for|on|to))?(?: any| some)?",
    "(?:i|we)(?:'m| am|'re| are|'d| would)? ?(?:like|need|want|prefer|looking for|after|trying to find|in need of|have to (?:get|find)|gotta get|am|are)(?: to (?:order|buy|get|find|ask about|know))?(?: any| some)?",
    "(?:what|which)(?= (?!is\\b|are\\b|do\\b|does\\b|can\\b|kinds?\\b|types?\\b|brands?\\b|sorts?\\b|sizes?\\b|flavou?rs?\\b|time\\b|day\\b)[a-z]{3,}(?: [a-z]+)?$)",
    "(?:what|which) (?:kinds?|types?|brands?|sorts?|sizes?|flavou?rs?) of",
    "(?:what(?:'s| is| are)|whats) in (?:the|your)",
    "how much (?:is|are|does|do|for|would)(?: (?:a|an|the|your|one))?",
    "(?:what(?:'s| is| are)|wh?ats) (?:the |your )?(?:price|cost|prices|(?:pack|case) (?:size|count)s?)(?: (?:of|for|on|in))?(?: (?:a|an|the|your))?",
    "(?:the )?(?:price|cost|quote|pricing|prices)(?: check)?(?: per (?:lb|pound|case|kilo|kg|piece))? (?:of|for|on)(?: (?:a|an|the|your))?",
    "(?:is|are) (?:there|the|your)(?: any| some)?",
    "(?:where|how) (?:can|do) (?:i|we) (?:get|buy|find|order)(?: some| any)?",
    "(?:looking for|need|want|get me|give me|got|any|have any|buy|order|show me|find|please|quote|i'?ll take|send(?: me| us)?)(?: any| some)?",
    "(?:just |only )?(?:checking|wondering|asking|seeing|curious)(?: (?:to see|to know|on|about))?(?: (?:if|whether))?(?: (?:you|u|yall)(?: guys)?(?: (?:have|got|carry|sell|stock|do))?)?(?: any| some)?",
    "(?:just )?do(?= \\d)",
    "(?:(?:i|we)(?:'m| am|'re| are)? )?(?:(?:looking|trying|wanting|want|need|hoping) to )?(?:stock(?:ing)? up|restock(?:ing)?|re-?up|load(?:ing)? up)(?: (?:on|with))?(?: some| more)?",
    "(?:you|u)(?: guys)? (?:have|got|carry|sell)(?: any| some)?",
  ].join("|")})(?=\\s|$)[ ,:]*`,
  "i",
);
const TAIL = /[\s,]*(?:\?+|!+|\.+|\bplease\b|\bpls\b|\bthank(?:s| you)\b|\b(?:in stock|available|for sale|on hand|right now|left)\b|\b(?:prices?|pricing|cost|quote|how much)(?: per (?:lb|pound|case|kilo|kg|piece))?\b|\bfor (?:my|our|a|the) (?:restaurant|store|hotel|cafe|café|kitchen|shop|business|party|event|fiesta)\b|\band delivery\b|\b(?:by|per) (?:the )?case\b|\b(?:do )?(?:you|u|yall)(?: guys)? (?:have|got|carry|sell|stock)\b|\bdelivered\b)$/i;

const NUMBERS: Record<string, number> = { half: 0.5, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, twenty: 20, fifty: 50 };
const CONTAINER: Record<string, string> = { cs: "case", cse: "case", case: "case", boxe: "box", box: "box", bx: "box", bag: "bag", sack: "sack", can: "can", bottle: "bottle", tray: "tray", carton: "carton", tub: "tub", jar: "jar", head: "head", bunch: "bunch", bunche: "bunch", crate: "crate", unit: "unit", piece: "piece", pc: "piece" };
const AMOUNT =
  /(?<![\d.,/x#]\s?|\w)(?:(fewer than|less than|under|below|up to|at least|over|more than)\s+)?(\d+|half(?= )|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|fifty)\s*\+?\s*(?:a |full |whole |big |small )?(cases?|cse?|boxe?s?|bxs?|bags?|sacks?|cans?|bottles?|trays?|cartons?|tubs?|jars?|heads?|bunch(?:e?s)?|crates?|units?|pieces?|pcs?)\b(?:\s*(?:of|or more|minimum))?/i;
/** "5-6 cases", "5 or 6 cases", "2 1/2 cases": an amount, though not one to do sums with. */
const ROUGH = /(?<![\d.,/x#]\s?|\w)(?:\d+\s*(?:-|–|to|or)\s*\d+|(?:\d+\s+)?\d\/\d|\d+\.\d+|(?:\d+\s*)?[½¼¾])\s*(?:of a |a )?(cases?|cse?|boxe?s?|bxs?|bags?|sacks?|cartons?|trays?|heads?|crates?|pallets?)\b(?:\s*of)?/i;
const PALLET = /\b(?:(half(?: a| an)?|\d+(?:\.\d+)?|by the|an?|one)\s+)?(?:full |whole )?pallets?\b(?:\s*of)?(?:\s*(?:quantity|price|pricing|load|deal))?/i;
const EVERY = /\s*\b(?:(?:(?:once|twice|two times|\d+ (?:times|x|days)) )?(?:a|per|each|every)\s?(?:other )?(?:week|month|day|morning|two weeks|\d+ (?:weeks|days))s?|(?:bi-?)?weekly|monthly|daily|on a regular basis|regularly)\b/i;

export function readRequest(query: string): Request {
  const raw = query.trim().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  // "10-lb bag" is a 10 lb bag.
  let text = raw.replace(/(\d)-(?=(?:lbs?|pounds?|oz|ounces?|kgs?|kilos?|g|grams?|ml|l|liters?|gal|gallons?|quarts?|pints?|ct|count|pks?|packs?|pcs?|pieces?|dozen|inch(?:es)?)\b)/gi, "$1 ");
  const take = (pattern: RegExp) => {
    const found = pattern.exec(text);
    if (found) text = `${text.slice(0, found.index)} ${text.slice(found.index + found[0].length)}`.replace(/\s+/g, " ").trim();
    return found;
  };

  take(EVERY);
  // "For 300 people" is how many are coming, not a count on a pack.
  take(/\b(?:for|to feed|feeds|serves) (?:about |around |up to |at least )?\d+(?:\s?-\s?\d+)? (?!(?:lbs?|oz|ct|kgs?|cases?|g)\b)[a-z]+$/i);
  const alone = WHERE_ALONE.exec(raw);
  const where = alone ?? take(WHERE);
  // "Next Friday May 15" is said twice.
  while (take(WHEN));
  const place = (where?.[1] ?? where?.[2])?.replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/^(Fsm|Cnmi|Rmi)$/, (all) => all.toUpperCase());
  for (let last = ""; last !== text; ) {
    last = text;
    text = text.replace(TAIL, "").trim();
    // "Order" on its own is all they typed, and "any" isn't the start of "anything".
    const cut = text.replace(LEAD_IN, "").trim();
    if (cut) text = cut;
  }
  text = text.replace(/^(?:the|some|any|an|a|your)\s+(?=\w{2,}(?! ?(?:case|box|bag|pallet|can|bottle|sack|tray)))/i, "").replace(/^(?:cs|bx|case|box|bag|tub|sack|carton)(?:e?s)? of\s+/i, "");

  // "50 lb bag of rice" is a size. The bag is only what it comes in, and a "40 lb case" weighs that in all.
  let packed = "";
  text = text.replace(/(\d ?(?:lbs?|pounds?|#|oz|ounces?|kgs?|g|l|ml|gal|gallons?|dozen)) (bags?|sacks?|box(?:es)?|cases?|tubs?|jars?|bottles?|cans?|cartons?|jugs?)\b(?: of)?/gi, (_, size: string, inside: string) => {
    packed = inside.toLowerCase();
    return size;
  });
  // "1 case each" and "x 12 bags" are 1 case and 12 bags.
  text = text.replace(/\s*\b(?:each|apiece|ea)\b\.?/gi, " ").replace(/(?<=[a-z]) x ?(?=\d+ ?(?:cases?|cs|bags?|sacks?|boxe?s?)\b)/gi, " ").replace(/\s+/g, " ").trim();
  // "2x romaine" is two of them.
  text = text.replace(/^(\d+) ?x (?=[a-z])/i, "$1 ");
  // "30 dozen x 4" is four of them.
  text = text.replace(/(?<=[a-z]) x ?\d+$/i, "");
  let amount: Amount | undefined;
  const rough = take(ROUGH);
  const pallet = rough ? null : take(PALLET);
  if (rough) amount = { unit: CONTAINER[(rough[1] ?? "").toLowerCase().replace(/s$/, "")] ?? "pallet" };
  else if (pallet) amount = { n: /^\d/.test(pallet[1] ?? "") ? +(pallet[1] ?? 1) : /^half/i.test(pallet[1] ?? "") ? 0.5 : undefined, unit: "pallet" };
  else {
    const some = /^#|#\s?10 can/i.test(text) ? null : take(AMOUNT);
    if (some) {
      const unit = (some[3] ?? "").toLowerCase().replace(/s$/, "");
      amount = { n: NUMBERS[(some[2] ?? "").toLowerCase()] ?? +(some[2] ?? 1), unit: CONTAINER[unit] ?? unit, less: /fewer|less|under|below/i.test(some[1] ?? "") || undefined };
    }
  }
  text = text.replace(/^of\s+/i, "").trim();

  const asked = folded(text);
  const onlyPlace = Boolean(alone) || (place && /^((do|does|can|could|will|would|is|are|how|much|what|whats|the|a|you|u|we|i|it|pdc|guys|to|for|cost|price|s|need|ship|send|deliver|delivery|shipping|minimum|order|smallest)( |$))*$/.test(asked));
  const topic = (TOPICS.find(([asks]) => asks.test(folded(raw)) || asks.test(asked))?.[1] ?? (onlyPlace ? shipping : undefined))?.(place);

  // Getting it there isn't part of its name.
  text = text.replace(/\b(?:for |with |and )?(?:deliver(?:y|ed|ies)?|pick ?up)(?: of)?\b/gi, " ").replace(/\s+/g, " ").trim() || text;
  const { sizes, rest } = readSizes(text.replace(/\b2 ?(?:%|percent)(?= )/i, "two percent"));
  const [front] = sizes;
  if (packed) sizes.forEach((size) => {
    size.packed = true;
    if (/^(case|box)/.test(packed)) size.whole = true;
  });
  // "40 lbs of ribeye", "25 lb galunggong": said first, a weight may be how much they want.
  if (front && !front.pair && !packed && !amount && /^(lb|pound|kg|kilo)$/.test(front.unit ?? "")) {
    const said = new RegExp(`^${front.n}\\s*(?:#|[a-z]+)(\\s+of)?(?=\\s+[a-z])`, "i").exec(text);
    if (said) front.order = said[1] ? "of" : "first";
  }
  // A number in front with no unit is how many: "12 buns" isn't a 12 oz pack.
  if (!amount && front && !front.pair && !front.unit && /^\d+ [a-z]/i.test(text) && !/^(3 musketeers|5 (gum|ptp|ascent))/i.test(text)) {
    amount = { n: front.n, unit: "" };
    front.maybe = true;
  }
  const diets: string[] = [];
  let left = rest;
  for (let said = DIET.exec(left); said; said = DIET.exec(left)) {
    diets.push(said[0].toLowerCase().replace(/-/g, " "));
    left = left.replace(said[0], " ");
  }
  const [diet] = diets;
  let words = folded(left)
    .replace(/\bdonn[ei]['’]? ?sali\b/g, "donne")
    .replace(/\b(?:uncooked|not cooked)\b/g, "raw")
    .replace(/\b(?:pre|fully )cooked\b|\bnot raw\b/g, "cooked")
    .replace(/\bking size\b/g, "kingsize")
    .replace(/\bmandarine?s? oranges?\b/g, "mandarin")
    .replace(/^(frozen )?(?:(?:mixed )?veg(?:gies?|s|etables?)? (?:mix|medley|blend)|mix(?:ed)? veg(?:gies?|s)?)( frozen)?$/, "$1mixed vegetables$2")
    .replace(/\bc20\b/g, "c2o")
    .split(" ")
    .map((word) => LOCAL.get(word) ?? word)
    .join(" ")
    .replace(/\bground (pork|beef|chicken) ground\b/, "ground $1")
    .replace(/^(pork|beef|chicken) ground$/, "ground $1")
    .replace(/^(ground (?:beef|pork|chicken|turkey)) (?:tubes?|chubs?|logs?|bricks?|bulk)$/, "$1")
    .replace(/^(beef|ox) tail$/, "oxtail")
    .replace(/^cole ?slaw( mix)?$/, "shredded cabbage");
  let state: Request["state"];
  let either = false;
  const prefers = /\b(?:fresh|chilled|frozen)\b[ ,]*(?:is |are )?(?:preferred|preferably|ideally|first|if possible)?[ ,;.]*(?:but |or |and )?\b(?:fresh|chilled|frozen)\b (?:is |are |would be )?(?:ok|okay|fine|works|acceptable)\b/i;
  if (prefers.test(raw)) {
    either = true;
    words = words.replace(/\b(?:preferred|preferably|ideally|first|if possible|is|are|but|would be|ok|okay|fine|works|acceptable)\b/g, " ").replace(/\s+/g, " ").trim();
  }
  if (!/\b(mity|sure|pure) fresh\b|fresh (feet|hocks|spearmint|watermelon)|watercress/.test(words)) {
    const said = /\b(unfrozen|fresh|frozen|chilled|refrigerated)(ly)?\b/.exec(words)?.[1];
    if (said) {
      state = /\bunfrozen\b/.test(words) ? "unfrozen" : said === "refrigerated" ? "chilled" : (said as Request["state"]);
      words = words.replace(/\b(unfrozen|fresh|frozen|chilled|refrigerated)(ly)?\b/g, " ").replace(/\s+/g, " ").trim() || "produce";
    }
  }
  // "Beef cuts", "snack items", "chicken options": the food is the search.
  words = words.replace(/^(beef|pork|meat|chicken|poultry|turkey|duck|lamb|fish|seafood) cuts(?= |$)/, "$1").replace(/^cuts of (?=[a-z]+$)/, "").replace(/^(.*[a-z]{3}) (?:items?|stuff|options?|choices|things)$/, "$1");
  words = words.replace(/\b(sizes?|count|per|dozens?|packs?|packages?)\b/g, " ").replace(/\s+/g, " ").trim();
  // "duck 5 ca" is on its way to "5 cases", so the duck stays on the page.
  if (/\d (c|cas?|b|ba|bo|p|pal{0,2}e?)$/i.test(text)) words = words.replace(/ ?[a-z]+$/, "");
  if (amount?.unit === "case" && sizes.some(hasUnit)) sizes.forEach((size) => (size.whole = true));
  return {
    raw: query.trim(),
    text: onlyPlace ? raw.replace(/\?+$/, "") : text || raw,
    words,
    must: TRAITS.filter((one) => new RegExp(`\\b${one}\\b`).test(words)),
    raws: /\braw\b/.test(words) && !/\braw energy\b/.test(words),
    sizes,
    amount,
    diet,
    diets,
    state,
    either,
    topic,
    place,
  };
}
