import { hasUnit, readSizes, type Size } from "./sizes";
import { DIET, folded, LOCAL, TOPICS, WHEN, WHERE } from "./words";

/** How many they want. "10 cases" isn't a size, and "a pallet" isn't a name. */
export interface Amount {
  n?: number;
  /** "case", "pallet", "bag". Empty for a bare number in front ("12 buns"). */
  unit: string;
  every?: string;
  /** "Fewer than 10 cases". */
  less?: boolean;
  typed: string;
}

export interface Request {
  /** What they asked for, in their words, without "do you have", the amount, the day or the island. */
  text: string;
  /** The same, ready to match: no sizes, no diet, no "fresh". */
  words: string;
  sizes: Size[];
  amount?: Amount;
  when?: string;
  where?: string;
  diet?: string;
  state?: "fresh" | "frozen" | "chilled";
  topic?: { title: string; question: string };
}

const LEAD_IN = new RegExp(
  `^\\s*(?:${[
    "(?:hi|hello|hey|good (?:morning|afternoon)|h[aå]fa adai)\\b[ ,!.]*(?:there|pdc)?",
    "(?:do|did|does|can|could|would|will) (?:you|u|we|i|pdc|y'?all)(?: guys)?(?: please)?(?: (?:have|carry|sell|stock|supply|get|got|do|make|bring in|order|buy|offer|deliver|ship|source|find|quote|send|give|need|want|like))?(?: (?:me|us))?(?: a (?:quote|price))?(?: (?:for|on|to))?(?: any| some)?",
    "(?:i|we)(?:'m| am|'re| are|'d| would)? ?(?:like|need|want|looking for|after|trying to find|in need of|have to (?:get|find)|gotta get|am|are)(?: to (?:order|buy|get|find|ask about|know))?(?: any| some)?",
    "(?:what|which) (?:kinds?|types?|brands?|sorts?|sizes?) of",
    "how much (?:is|are|does|do|for)(?: (?:a|an|the|your|one))?",
    "(?:what(?:'s| is| are)|whats) (?:the |your )?(?:price|cost|prices)(?: (?:of|for|on))?(?: (?:a|an|the|your))?",
    "(?:the )?(?:price|cost|quote|pricing|prices)(?: check)? (?:of|for|on)(?: (?:a|an|the|your))?",
    "(?:is|are) (?:there|the|your)(?: any| some)?",
    "(?:where|how) (?:can|do) (?:i|we) (?:get|buy|find|order)(?: some| any)?",
    "(?:looking for|need|want|get me|give me|got|any|have any|buy|order|show me|find|please|quote|i'?ll take|send(?: me| us)?)(?: any| some)?",
    "(?:you|u) (?:have|got|carry|sell)(?: any| some)?",
  ].join("|")})(?=\\s|$)[ ,:]*`,
  "i",
);
const TAIL = /[\s,]*(?:\?+|!+|\.+|\bplease\b|\bpls\b|\bthank(?:s| you)\b|\b(?:in stock|available|for sale|on hand|right now)\b|\b(?:prices?|pricing|cost|quote|how much)\b|\bfor (?:my|our|a|the) (?:restaurant|store|hotel|cafe|café|kitchen|shop|business|party|event|fiesta)\b|\band delivery\b|\b(?:by|per) (?:the )?case\b|\bdo (?:you|u)(?: guys)? (?:have|carry|sell|stock)\b|\bdelivered\b)$/i;

const NUMBERS: Record<string, number> = { half: 0.5, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, twenty: 20, fifty: 50 };
const CONTAINER: Record<string, string> = { cs: "case", cse: "case", case: "case", boxe: "box", box: "box", bag: "bag", sack: "sack", can: "can", bottle: "bottle", tray: "tray", carton: "carton", tub: "tub", jar: "jar", head: "head", bunch: "bunch", bunche: "bunch", crate: "crate", unit: "unit" };
const AMOUNT =
  /(?<![\d.,/x#]\s?|\w)(?:(fewer than|less than|under|below|up to|at least|over|more than)\s+)?(\d+|half(?= )|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|fifty)\s*\+?\s*(?:a |full |whole |big |small )?(cases?|cse?|boxe?s?|bags?|sacks?|cans?|bottles?|trays?|cartons?|tubs?|jars?|heads?|bunch(?:e?s)?|crates?|units?)\b(?:\s*(?:of|or more|minimum))?/i;
const PALLET = /\b(?:(?:by the|an?|one|(\d+))\s+)?(?:full |whole )?pallets?\b(?:\s*of)?(?:\s*(?:quantity|price|pricing|load|deal))?/i;
const EVERY = /\s*\b(?:(?:a|per|each|every)\s?(week|month|day)|(weekly|monthly|daily))\b/i;
const EACH: Record<string, string> = { weekly: "week", monthly: "month", daily: "day" };

export function readRequest(query: string): Request {
  const raw = query.trim().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  let text = raw;
  const take = (pattern: RegExp) => {
    const found = pattern.exec(text);
    if (found) text = `${text.slice(0, found.index)} ${text.slice(found.index + found[0].length)}`.replace(/\s+/g, " ").trim();
    return found;
  };

  const where = take(WHERE);
  const when = take(WHEN);
  const place = (where?.[1] ?? where?.[2])?.replace(/\b[a-z]/g, (c) => c.toUpperCase()).replace(/^(Fsm|Cnmi)$/, (all) => all.toUpperCase());
  for (let last = ""; last !== text; ) {
    last = text;
    text = text.replace(TAIL, "").trim();
    // "Order" on its own is all they typed, and "any" isn't the start of "anything".
    const cut = text.replace(LEAD_IN, "").trim();
    if (cut) text = cut;
  }
  text = text.replace(/^(?:the|some|any|an|a|your)\s+(?=\w{2,}(?! ?(?:case|box|bag|pallet|can|bottle|sack|tray)))/i, "").replace(/^(?:case|box|bag|tub|sack|carton)(?:e?s)? of\s+/i, "");

  const every = take(EVERY);
  // "50 lb bag of rice" is a size. The bag is only what it comes in.
  text = text.replace(/(\d ?(?:lbs?|pounds?|#|oz|ounces?|kgs?|g|l|ml|gal|gallons?|dozen)) (?:bags?|sacks?|box(?:es)?|tubs?|jars?|bottles?|cans?|cartons?|jugs?)\b(?: of)?/gi, "$1");
  let amount: Amount | undefined;
  const pallet = take(PALLET);
  if (pallet) amount = { n: pallet[1] ? +pallet[1] : undefined, unit: "pallet", typed: pallet[0].trim() };
  else {
    const some = /^#|#\s?10 can/i.test(text) ? null : take(AMOUNT);
    if (some) {
      const unit = (some[3] ?? "").toLowerCase().replace(/s$/, "");
      amount = { n: NUMBERS[(some[2] ?? "").toLowerCase()] ?? +(some[2] ?? 1), unit: CONTAINER[unit] ?? unit, less: /fewer|less|under|below/i.test(some[1] ?? "") || undefined, typed: some[0].trim() };
    }
  }
  if (amount && every) amount.every = every[1] ?? EACH[(every[2] ?? "").toLowerCase()];
  text = text.replace(/^of\s+/i, "").trim();

  const asked = folded(text);
  const onlyPlace = place && /^((do|does|can|could|will|would|is|are|how|much|what|whats|the|a|you|u|we|i|it|pdc|guys|to|for|cost|price|s|need)( |$))*$/.test(asked);
  const topic = TOPICS.find(([asks]) => asks.test(asked) || asks.test(folded(raw))) ?? (onlyPlace ? TOPICS[1] : undefined);

  const { sizes, rest } = readSizes(text.replace(/\b2 ?(?:%|percent)(?= )/i, "two percent"));
  // A number in front with no unit is how many: "12 buns" isn't a 12 oz pack.
  const [front] = sizes;
  if (!amount && front && !front.pair && !front.unit && /^\d+ [a-z]/i.test(text) && !/^(3 musketeers|5 (gum|ptp|ascent))/i.test(text)) {
    amount = { n: front.n, unit: "", typed: front.typed };
    front.maybe = true;
  }
  const dietAt = DIET.exec(rest);
  const diet = dietAt?.[0].toLowerCase().replace(/-/g, " ");
  let words = folded(dietAt ? rest.replace(dietAt[0], " ") : rest)
    .replace(/\bc20\b/g, "c2o")
    .split(" ")
    .map((word) => LOCAL[word] ?? word)
    .join(" ")
    .replace(/\bground (pork|beef|chicken) ground\b/, "ground $1")
    .replace(/^(pork|beef|chicken) ground$/, "ground $1")
    .replace(/^(beef|ox) tail$/, "oxtail")
    .replace(/^cole ?slaw( mix)?$/, "shredded cabbage");
  let state: Request["state"];
  if (!/\b(mity|sure|pure) fresh\b|fresh (feet|hocks|spearmint|watermelon)|watercress/.test(words)) {
    const said = /\b(fresh|frozen|chilled|refrigerated)(ly)?\b/.exec(words)?.[1];
    if (said) {
      state = said === "refrigerated" ? "chilled" : (said as Request["state"]);
      words = words.replace(/\b(fresh|frozen|chilled|refrigerated)(ly)?\b/g, " ").replace(/\s+/g, " ").trim() || "produce";
    }
  }
  words = words.replace(/\b(sizes?|count|per|dozens?|packs?|packages?)\b/g, " ").replace(/\s+/g, " ").trim();
  // "duck 5 ca" is on its way to "5 cases", so the duck stays on the page.
  if (/\d (c|cas?|b|ba|bo|p|pal{0,2}e?)$/i.test(text)) words = words.replace(/ ?[a-z]+$/, "");
  if (amount?.unit === "case" && sizes.some(hasUnit)) sizes.forEach((size) => (size.whole = true));
  return {
    text: onlyPlace ? raw.replace(/\?+$/, "") : text || raw,
    words,
    sizes,
    amount,
    when: when?.[0].trim().replace(/\b(mon|tues|wednes|thurs|fri|satur|sun)day\b/i, (day) => day.charAt(0).toUpperCase() + day.slice(1).toLowerCase()),
    where: place,
    diet,
    state,
    topic: topic && { title: topic[1], question: topic[2](onlyPlace ? raw : text || raw, place) },
  };
}
