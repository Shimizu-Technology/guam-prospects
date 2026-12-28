/*
 * What a buyer typed, made ready to read: a store's name is taken for a store and not a "no", "drinks for the cooler" is
 * cans and bottles, and "exact only" is set aside as a wish. Only the reading sees these words. The buyer keeps their own
 * on the page and in the message.
 */

import { withoutAsides } from "./asides";

export interface Ready {
  text: string;
  /** "No substitutes": only what matches, and nothing near it. */
  exact: boolean;
  /** For a cooler or a vending machine, so nothing that goes in a fountain. */
  cooler: boolean;
  /** Something they asked that no record of ours says, and what we say to that. */
  untold?: "colors" | "sweet";
  /** Regular Dr Pepper by the 12-pack: ours is by 24, and the diet one comes in 12-packs. */
  twelve?: boolean;
  /** "Just 20 oz bottles": one way of packing, for everything they asked for. */
  form?: Form;
  /** "No substitutes", or "not a huge order, just 2 cases": how they want it, and nothing yet of what. */
  bare?: boolean;
}

export type Form = "can" | "bottle" | "syrup";

export interface Words {
  /** Holds the name of a drink. */
  names: (text: string) => boolean;
  /** Holds a word off the list: a drink, a pack or a size. */
  ours: (text: string) => boolean;
  /** Holds something else to buy: food, cups, another company's drink. */
  goods: (text: string) => boolean;
  /** Only a drink another company sells: "Coke". */
  theirs: (text: string) => boolean;
}

const NEEDS = "(?:needs?|wants?|orders?|ordering|would like|is (?:ordering|asking for|looking for|requesting)|requests?|requesting|asking for|looking for|gets?)";
const TO = "(?:(?:deliver(?:y|ed|ing)?|drop(?:ped)? off|ship(?:ped)?|bring|send|going|bound)(?: (?:it|them|this|these|all))? (?:to|for|at)|(?:for|at|from|to))";
/** A "no" that a store may have in its name: "Never Forget Cafe", "Pay-Less", "Last Stop Grill". */
const A_NO = /\b(?:never|no|not|nothing|none|less|without|free|zero|minus|skip|except|but|cancel|drop|hold|cut|stop|enough|last|over|out|off|only|just|lost|leave|quit|nix|remove|instead|nada|nope)\b/i;
const PLACE = "(?:cafe|café|grill|bar|pub|market|mart|store|shop|restaurant|diner|kitchen|bakery|bistro|deli|hotel|resort|inn|lounge|club|bbq|catering|eatery|house|pizza|burgers?|gym|church|school|academy|motel|lodge|spa|salon)";
const PLACES = `${PLACE}s?|steakhouse|cove|plaza|regency|nikko|hilton|westin|sheraton|hyatt|dusit|marriott|outrigger|stores|foods|tavern|lanes|center|centre|mall|supermarket|express`;
/** Words in capitals, the way a name is written. */
const NAME = "(?:[A-Z][\\w'’.-]*|&|of|the|and|n|a|de)(?: (?:[A-Z\\d][\\w'’.-]*|&|of|the|and|n|a|de|cafe|café|grill|bar|market|mart|store|shop|restaurant|diner|kitchen|bakery|hotel|resort))*";

const HEADED = new RegExp(`^((?:(?:[Hh]i|[Hh]ello|[Hh]ey|[Hh]afa [Aa]dai|[Gg]ood (?:morning|afternoon))[ ,.!]+)?)((?:[Tt]his is|[Ii]t['’]?s|[Ff]rom) )?(${NAME}(?: (?:order|orders|po|delivery|restock|minibar|front desk|bar))*)( *[:,–—-] *| - )(\\S[\\s\\S]*)$`);

/** Whether a run of words is a name with a "no" in it, and holds nothing we list. */
const aName = (run: string, words: Words) => {
  const all = run.trim().split(/\s+/);
  const no = all.findIndex((w) => A_NO.test(w.replace(/[^\w]/g, " ")));
  if (no < 0 || words.ours(run) || /^(?:no ?one|nobody|none of|not (?:one|any))\b/i.test(run) || /\b(?:more|sugar|caffeine|diet|deliver(?:y|ies)|substitut\w*|subs|thanks)\b/i.test(run)) return false;
  // "Never Forget" is written like a name. "Never forget the ice" isn't.
  return all.filter((w) => /^[A-Z\d]/.test(w)).length > 1;
};

/** Stores by name, and names with a "no" in them, read as who is asking. */
function stores(typed: string, words: Words): string {
  return typed
    // "Lone Star Steakhouse: 3 Pepsi", "This is Jeff's Pirates Cove, 10 cases Pepsi", "ABC Stores Tumon, Brisk".
    .replace(HEADED, (whole, hello: string, is: string | undefined, run: string, mark: string, rest: string) => {
      const said = run.replace(/ (?:order|orders|po|delivery|restock)$/i, "");
      const known = is !== undefined || !mark.includes(",") || new RegExp(`\\b(?:${PLACES})\\b`, "i").test(said);
      return known && words.ours(rest) && !words.ours(said) && !words.goods(said.replace(new RegExp(`\\b(?:${PLACES})\\b`, "gi"), "")) && !A_NO.test(said) && said.split(" ").filter((w) => /^[A-Z]/.test(w)).length > 1 ? hello + rest : whole;
    })
    .replace(/\bcost[ -]?u[ -]?less\b/gi, "our store")
    .replace(/\bcircle[ -]?k\b(?:['’]?s)?(?: (?:store|tamuning|tumon|hagatna|hagåtña|dededo|harmon|yigo|mangilao|barrigada|maite|agat|sinajana|upper tumon))*/gi, "our store")
    .replace(/\bpay-?less\b(?: (?:super ?)?markets?)?|\bpay less (?:super ?)?markets?\b|\bPay Less\b|(?<=\b(?:to|at|for|from) )pay less\b/g, (name, at: number, all: string) => (/\b(?:to|can|could|we|i|you|should|would|will)$/i.test(all.slice(0, at).trimEnd()) && !/-|market|payless/i.test(name) && !/\bdeliver\w* to$/i.test(all.slice(0, at).trimEnd()) ? name : "our store"))
    .replace(/\bPAY-?LESS\b(?: (?:SUPER ?)?MARKETS?)?|\bPay-?[Ll]ess\b(?: (?:Super ?)?[Mm]arkets?)?/g, "our store")
    .replace(new RegExp(`(^|[.!?\\n;,] *|\\b(?:[Hh]i|[Hh]ello|[Hh]ey|[Hh]afa [Aa]dai),? (?:(?:from|this is) )?)(${NAME})(?= ${NEEDS}\\b)`, "g"), (whole, lead: string, run: string) => (aName(run, words) ? `${lead}our store` : whole))
    .replace(new RegExp(`\\b(${TO}) (${NAME})(?= *(?:$|[,;.!?\\n:)-]| (?:please|pls|thanks|by|on|this|tomorrow|today|in|at|need|needs)\\b))`, "gi"), (whole, to: string, run: string) => (/^[A-Z]/.test(run.replace(/^(?:the|a) /, "")) && aName(run, words) ? `${to} our store` : whole))
    .replace(new RegExp(`(^|\\b(?:to|for|at|from) |[.!?\\n;,] *)((?:never|nothing|less|no|last|lost|drop|just) (?!(?:${PLACE}|one|more|for|at|in|the|a|need|needs)\\b)[a-z']+(?: [a-z']+)? ${PLACE})(?= (?:${NEEDS}|in|on|at|by|please|pls|tomorrow|today)\\b| *(?:$|[,;.!?\\n]))`, "gi"), (whole, lead: string, run: string, at: number, all: string) => (words.ours(run) || (/^no /i.test(run) && !new RegExp(`^ ${NEEDS}\\b`).test(all.slice(at + whole.length))) ? whole : `${lead}our store`));
}

const WHERE = `(?:(?!no |not |just |only )[\\w'’&.-]+ ){0,3}(?:${PLACE}s?|office)(?: (?:(?:this|on|by|for|next) )?(?:mon|tues?|wed(?:nes)?|thurs?|fri|sat(?:ur)?|sun)(?:day)?| (?:today|tomorrow|this week))?`;
const SUBS = "(?:subs?|substitut(?:es?|ions?|ing)|subbing|alternatives?|alternates?|swaps?|swapping|replacements?|equivalents?|close ones|similar (?:ones|items|products))";
/** After a wish like this comes a stop, or a word of manners. "No substitute for Mug" and "no subs such as Mug" go on. */
const THEN = `(?=(?: for ${WHERE})?(?: (?:please|pls|plz|allowed|accepted|ok|thanks|thank you|this time|at all|needed|wanted|for (?:this|these|it|them|any(?:thing)?|either|both|us|me)|on (?:this|these|any|anything|either|the order)|of any kind|whatsoever))*(?: for ${WHERE})? *(?:$|[,;:.!?\\n)-]))(?: (?:please|pls|plz|allowed|accepted|ok|thanks|thank you|this time|at all|needed|wanted|for (?:this|these|it|them|any(?:thing)?|either|both|us|me)|on (?:this|these|any|anything|either|the order)|of any kind|whatsoever))*(?: for ${WHERE})?`;
const EXACT = new RegExp(
  `(?: ?[,;:.(–—-]+)? *\\b(?:(?:and |but |with |so )?(?:please |pls )?(?:(?:no|without|zero|not any|(?:don['’]?t|do not) (?:want|send|make|do|offer|give (?:me|us))(?: any)?) (?:any |other )?${SUBS}|(?:do not|don['’]?t|never|can(?:['’]?t|not)) (?:sub|substitute|swap|replace)(?: (?:it|them|this|these|anything|any of (?:it|them|this)|items?|products?|out))*|(?:the )?exact(?:ly)? (?:match(?:es)?|items?|products?|ones?|orders?|packs?)(?: only)?|exact only|only (?:the )?exact(?: (?:match(?:es)?|items?|products?|ones?))?|exactly (?:that|this|as (?:listed|written|ordered))(?: only)?))${THEN}\\)?`,
  "gi",
);

const PACK = "(?:(?:(?:12|20) ?oz )?(?:cans|bottles|btls)|12 ?oz|20 ?oz|syrups?|bibs?|bag[ -]in[ -]box(?:es)?)";
const formOf = (pack: string): Form => (/\b(?:cans?|12 ?oz)\b/i.test(pack) ? "can" : /\b(?:bottles?|btls?|20 ?oz)\b/i.test(pack) ? "bottle" : "syrup");
/** "Pepsi cans, not bottles, and Dr Pepper bottles, not cans": each "not" is about its own drink, and the other one says otherwise. */
function ownPacks(text: string, words: Words): string {
  const parts = text.split(/( *(?:[,;\n+]|\.(?!\d)|&(?! ?w\b)|\b(?:and|but|plus)\b(?! ?w\b)) *)/i);
  const has = new RegExp(`\\b${PACK}\\b`, "gi");
  const wants = (part: string) => [...part.replace(new RegExp(`\\b(?:not|no|without)(?: (?:the|in|any))* ${PACK}\\b`, "gi"), " ").matchAll(has)].map((m) => formOf(m[0]));
  const drinks = parts.map((part, i) => ({ i, forms: i % 2 === 0 && words.names(part) ? wants(part) : [] })).filter(({ forms }) => forms.length > 0);
  if (drinks.length < 2) return text;
  const gone = new Set<number>();
  for (let i = 0; i < parts.length; i += 2) {
    const alone = parts[i]!.trim().match(new RegExp(`^(?:not|no|without)(?: (?:the|in|any))* (${PACK})(?: (?:please|pls|thanks))*$`, "i"));
    const after = parts[i]!.match(new RegExp(`^(.*\\b${PACK}) (?:not|no|without)(?: (?:the|in|any))* (${PACK})( *(?:please|pls)? *)$`, "i"));
    const no = alone?.[1] ?? after?.[2];
    if (!no) continue;
    const own = alone ? drinks.filter((d) => d.i < i).at(-1)?.i : i;
    const mine = drinks.find((d) => d.i === own);
    if (!mine || mine.forms.includes(formOf(no)) || !drinks.some((d) => d.i !== own && d.forms.includes(formOf(no)))) continue;
    if (after) parts[i] = `${after[1]}${after[3]}`;
    else gone.add(i);
  }
  return parts.filter((_, i) => !gone.has(i) && !(i % 2 === 1 && gone.has(i + 1))).join("");
}

/** The one pack they want everything in. A second pack said as wanted belongs to its own drink, so then there isn't one. */
function onlyForm(text: string): Form | undefined {
  const wanted = text.replace(new RegExp(`\\b(?:no|not|without|skip|hold|minus|except|don['’]?t (?:want|need|send)|do not (?:want|need|send)|nothing in)(?: (?:more|any|the|in|of|big|small|plastic|glass))* ${PACK}(?:(?:,? (?:or|and|nor)|,) (?:no )?${PACK}(?! only\\b))*\\b`, "gi"), " ");
  const forms = new Set([...wanted.matchAll(new RegExp(`\\b${PACK}\\b`, "gi"))].map((m) => formOf(m[0])));
  if (forms.size !== 1) return undefined;
  const said = new RegExp(`(?<!\\bnot )\\b(?:just|only|strictly|all|everything)(?: (?:please|the|in|do|want|need|send|take|get|bring|give|me|us|it))* ${PACK}\\b(?! (?:left|of|we|you|i)\\b)|\\b${PACK},? (?:please |pls )?(?:only|just|for (?:all|everything)|for all of (?:them|it|these))(?= *(?:$|[,;:.!?\\n]| (?:please|pls|thanks|and|for|from|no|not)\\b))`, "i");
  return said.test(wanted) ? [...forms][0] : undefined;
}

/** "Do you have Pepsi or Dr Pepper in 20 oz": the size is for both. */
function inPack(text: string, words: Words): string {
  return text.replace(new RegExp(`([^;.!?\\n]+?) in (?:the |a )?(${PACK})(?=[ ,.!?]*$|[,;.!?\\n]| (?:please|pls|thanks|for|by|on|to|but|no|not)\\b)`, "gi"), (whole, said: string, pack: string) => {
    if (!/,|&|\b(?:and|or)\b/i.test(said) || new RegExp(`\\b${PACK}\\b`, "i").test(said) || said.search(A_NO) >= 0) return whole;
    const run = said.split(" ");
    const from = run.findIndex((_, i) => !words.names(run.slice(0, i).join(" ")) && each(run.slice(i).join(" "), words) && !/^(?:and|or|do|does|you|u|have|need|want|we|i|can|get|got|carry|sell|send|us|me|is|are|the|any|some|if|price|how|much|for|of|on)$/i.test(run[i]!));
    if (from < 0 || from > 8) return whole;
    const list = run.slice(from).join(" ").split(/( *(?:,|&(?! ?w\b)|\b(?:and|or)\b(?! ?w\b))+ *)/i);
    return `${run.slice(0, from).join(" ")}${from > 0 ? " " : ""}${list.map((one, i) => (i % 2 === 0 && one ? `${one} ${pack}` : one)).join("")}`;
  });
}

/** Marks a list whose pack was said first, until it is put after it. */
const ONLY = "\u27e6";
/** Whether a list is drinks and nothing more. */
const each = (list: string, words: Words) => list.split(/ *(?:[,+/\n]|&(?! ?w\b)|\b(?:and|or|plus)\b(?! ?w\b))+ */i).filter(Boolean).every((one) => words.names(one) && !/\b(?:for|to|at|by|on|please|pls|deliver\w*|no|not|just|only|but)\b/i.test(one));

/** What comes one way, whatever pack the rest of it is wanted in. */
const UNPACKED = /^(?:\d+ )?(?:(?:cs|cases?|bags?|tanks?) (?:of )?)?(?:some |the )?(?:ice|co ?2|water)$/i;

const COLD = "(?:(?:walk[ -]?in |reach[ -]?in |drinks? |beverage |display |beer |glass[ -]door |mini[ -]?)*(?:cooler|coolers|fridges?|refrigerators?|reach[ -]?ins?|walk[ -]?ins?|ice ?chests?|minibars?|vending machines?|vending))";
const THE = "(?:(?:the|our|my|a|an|your|this|some|store|office|break ?room|lunch ?room|front|new|big|little|small|school|church|gym|employee|hotel|lobby|shop) )*";
const SODAS = "(?:cold )?(?:something|anything|stuff|drinks?|sodas?|beverages?|soft drinks?|pop)";
/** What they want for a cooler, which is what comes in cans and bottles. */
const FOR_COLD: [RegExp, string][] = [
  [new RegExp(`\\b(?:(?:to |for )?(?:re)?(?:stock(?:ing)?|fill(?:ing)?|load(?:ing)?)(?: up)?) ${THE}${COLD}\\b(?: up)?(?: ?(?:with|:|for|-) ?)?`, "gi"), " "],
  [new RegExp(`\\b${THE}${COLD} ${SODAS}(?= *(?:[:,;.!?\\n-]|$| (?:for|please|pls|thanks|with|like|such|but|except|minus|without|no)\\b))`, "gi"), "cans and bottles"],
  [new RegExp(`\\b${SODAS} (?:(?:for|in|inside|to (?:go|put|fit|stock|fill)(?: in)?|that (?:go|fit) in|going in)(?:to)?) ${THE}${COLD}\\b`, "gi"), "cans and bottles"],
  [new RegExp(`(?<=[a-z\\d&] )(?:(?:for|in|into|inside|to (?:go|put|fit)(?: in)?|going in)(?:to)?) ${THE}${COLD}\\b`, "gi"), " "],
  [new RegExp(`^(?:(?:for|in) )?${THE}${COLD}(?: (?:order|restock|refill|list))? ?[:,-] ?`, "i"), ""],
];
/** The cooler itself, and not what goes in it. */
const THE_BOX = /\b(?:rent|lease|buy|repair|fix|broken?|install|borrow|loan|provide|supply|free|leak\w*|warm|not (?:cold|cooling|working)|service|branded|have|get|need|want|do you)\b[^,;.\n]*\b(?:a|an|new|used|the|our)? ?(?:cooler|fridge|vending machine|refrigerator)s?\b(?! (?:drinks?|sodas?|beverages?))/i;
function forCold(text: string, words: Words): { text: string; cooler: boolean } {
  if (/\b(?:syrups?|bibs?|bag[ -]in[ -]box|fountain|co ?2)\b/i.test(text) || new RegExp(`\\b(?:no|no more|out of|low on|empty|zero|0)\\b[^,;.!?\\n]*\\bin ${THE}${COLD}\\b`, "i").test(text) || !new RegExp(`\\b${COLD}\\b`, "i").test(text)) return { text, cooler: false };
  const packed = text.match(new RegExp(`\\b(canned|bottled)(?= ${SODAS}\\b)`, "i"))?.[1];
  const left = FOR_COLD.reduce((t, [said, plain]) => t.replace(said, plain), text);
  if (left === text) return { text, cooler: false };
  if (new RegExp(`^ *(?:(?:i|we)(?:['’]?d)? )?(?:(?:want|need|like|looking|trying|have|love)(?: to)? )* *(?:some |more |cold )*${SODAS}[.!? ]*$`, "i").test(left)) return { text: "cans and bottles", cooler: true };
  const only = left.match(/\b(?:just|only) (cans|bottles)\b(?! and)|(?<!and )\b(cans|bottles) (?:only|please only)\b/i);
  if (only && !words.names(left)) return { text: (only[1] ?? only[2])!, cooler: true };
  if (packed && !words.names(left)) return { text: /^c/i.test(packed) ? "cans" : "bottles", cooler: true };
  const named = words.names(left);
  // "We need a cooler" is about the cooler.
  if (!named && !/cans and bottles/.test(left)) return { text, cooler: false };
  if (THE_BOX.test(text) && !named && !/\bcans and bottles\b/.test(left)) return { text, cooler: false };
  // "Cooler drinks, no Gatorade" names only what stays out, so the rest is still cans and bottles.
  if (/^[^,;.\n]*\bcans and bottles *[,;:-]? *(?:but |and |with )?(?:no|not|nothing|without|except|minus|skip|hold)\b[^,;.\n]*(?:(?:,? (?:and|or)|,) (?:no|not) [^,;.\n]*)*[.!? ]*$/i.test(left) && !words.names(left.split(/\bcans and bottles/i)[0]!)) return { text: left.trim(), cooler: true };
  // With drinks named, "cooler drinks" only says how they come.
  return { text: (named ? left.replace(/(?:some )?cans and bottles(?: ?[:,-])? ?/, " ") : left).replace(/^(?: *(?:i|we)?(?:['’]?d| would)? ?(?:want|need|like|looking|trying|here|have|love)(?: to)?)? +(?=\S)/i, " ").replace(/ +/g, " ").trim(), cooler: true };
}

const SMALL = /^(?:(?:hi|hello|hey|hafa adai)[ ,.!]*)?/i;
const EVENT = "(?:fiesta|party|wedding|event|birthday|bbq|barbecue|baptism|graduation|picnic|reunion|funeral|rosary|potluck|cookout|gathering|festival|fundraiser|tournament|concert|conference|meeting|celebration|anniversary|shower|luncheon|dinner|lunch|retreat|camp|game|christening)";
/** "Drinks for our party, Pepsi and Mug": the first says what it's for, and the rest is the order. */
const HEADING = [
  new RegExp(`${SMALL.source}(?:(?:i|we)(?:['’]?(?:re|m|d)| are| am| would)? )?(?:(?:need|want|like|get|looking for|order(?:ing)?|please send|send|can (?:i|we) get|could (?:i|we) get) )?(?:some |a few |the )?(?:cold )?(?:drinks?|sodas?|soft drinks?|beverages?|refreshments?|pop)(?: order| list)? (?:for|to (?:serve|have) (?:at|for)) [^,;:.\\n]{2,60}? *[:,;.\\n–—-]+ *(?=(\\S[\\s\\S]*))`, "i"),
  new RegExp(`${SMALL.source}(?:(?:i|we)(?:['’]?(?:re|m|d)| are| am| would)? )?(?:(?:need|want|like|get|looking for|order(?:ing)?|please send|send|can (?:i|we) get|could (?:i|we) get) )?(?:some |a few |the )?(?:cold )?(?:drinks?|sodas?|soft drinks?|beverages?|refreshments?|pop)(?: order| list)? for (?:(?:our|my|the|a|an|this|his|her|their|\\w+['’]s|big|small|family|office|school|church|village|company|kids|birthday|wedding|graduation|christmas) )*${EVENT}(?: (?:(?:this|next|on|in|at) )?(?:weekend|week|month|saturday|sunday|friday|monday|tuesday|wednesday|thursday|tomorrow|tonight|today))? (?=(\\S[\\s\\S]*))`, "i"),
];
function heading(text: string, words: Words): string {
  for (const said of HEADING) {
    const m = text.match(said);
    if (!m) continue;
    const head = text.slice(0, m.index! + m[0].length).replace(/^.*?\b(?:drinks?|sodas?|beverages?|refreshments?|pop)\b/i, "");
    if (words.ours(head) || !words.names(m[1]!) || /\b(?:no|not|without|except|but|diet|sugar|allerg\w*|cooler|fridge|machine|fountain|cans|bottles)\b/i.test(head) || /^(?:for|on|at|by)\b/i.test(m[1]!) || /\b(?:no|not|nothing|none|exc\w*|but|without|minus|less|skip|hold)\b/i.test(m[1]!.split(/[,;.\n]/)[0]!)) continue;
    return text.slice(0, m.index) + m[1]!;
  }
  return text;
}

/** "Mug: no Pepsi: yes" and "Mug no Pepsi yes": each drink with its own answer. */
function answered(text: string, words: Words): string {
  const said = /\s*([^:=(),;?.\n]+?)\s*[:=(?-]?\s*\b(yes|yeah|yep|ok|no|nope|nah)\b\)?\s*[,;.\n]*/gi;
  const pairs: string[] = [];
  let at = 0;
  for (const m of text.matchAll(said)) {
    if (m.index !== at || !words.names(m[1]!) || /\b(?:no|not|without|yes|just|only|but|and|or|more)\b/i.test(m[1]!)) return text;
    at = m.index + m[0].length;
    pairs.push(/^y|^ok/i.test(m[2]!) ? m[1]! : `no ${m[1]!}`);
  }
  if (at !== text.length || pairs.length < 2 || !pairs.some((p) => p.startsWith("no ")) || pairs.every((p) => p.startsWith("no "))) return text;
  return [...pairs.filter((p) => p.startsWith("no ")), ...pairs.filter((p) => !p.startsWith("no "))].join("; ");
}

const DAY = "(?:mon|tues?|wed(?:nes)?|thurs?|fri|sat(?:ur)?|sun)(?:day)?|tomorrow|next (?:week|month|time)|later|the weekend|christmas|january|february|march|april|may|june|july|august|september|october|november|december";
const CROWD = "(?:(?:the|our|my) )?(?:kids|customers|guests|people|staff|crew|guys|students|employees|regulars|family|boys|girls|folks|they|team|nobody|no one|everyone|everybody|wife|husband|boss)";

const SPELLINGS: [RegExp, string][] = [
  [/\bh[aieu]{1,2}w+[aiy]{1,4}[aei]?n(?= *(?:punch|red\b|original))/gi, "Hawaiian"],
  [/\bba(?:j|h|hj|jh)a[ -]?blast\b/gi, "baja blast"],
  [/\bch(?:eery|erri|errie|ery|erry|eri|arry)(?= (?:pepsi|wild\b))/gi, "cherry"],
];

/** Flavors, and never a drink's whole name. */
const FLAVOR = "(?:frost )?(?:glacier )?(?:freeze|cherry)|(?:strawberry )?watermelon|orange|strawberry|raspberry|lemon[ -]?lime|lemon|(?:cool )?blue|fierce blue cherry|fruit punch|wild cherry|zero|baja blast|code red|original(?: red)?";
const BRANDED = "gatorades?|crush|(?:lipton )?brisk|(?:mountain |mtn |mt )?dew|pepsi|lipton|tropicana";
const AND = " *(?:,|&|\\+|\\/|\\band\\b|\\bor\\b|\\bplus\\b)+ *(?:the |and |or )?";
/** "Gatorade, no orange or blue, only fruit punch" is Gatorade Fruit Punch, and not everybody's fruit punch. */
const NARROWED = new RegExp(`^(.*?)\\b(${BRANDED})\\b(?: (?:please|pls))?[,;:. -]+(?:(?:but )?(?:no|not|without|except|skip|minus|hold)\\b[^;\\n]*?[,;. -]+)?(?:but |and |so )?(?:just|only)(?: (?:the|in|want|send|need|get))* ((?:${FLAVOR})(?:(?:${AND})(?:${FLAVOR}))*)(?: (?:ones?|flavou?rs?|kinds?|please|pls|thanks))*[.! ]*$`, "i");
/** Which flavors go by each brand. "Loaded with Pepsi, just the orange" is no orange Pepsi. */
const FLAVORS_OF: [RegExp, RegExp][] = [
  [/^gatorade/i, /./],
  [/^crush/i, /orange|strawberry/i],
  [/brisk|lipton/i, /lemon|raspberry/i],
  [/dew$/i, /baja blast|code red|zero/i],
  [/^pepsi/i, /cherry|zero/i],
  [/^tropicana/i, /punch/i],
];
/** Nothing before the brand but asking for it, so it isn't the one they turned down. */
const ASKED_FOR = /^(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon)|please|pls|can|could|may|i|we|get|need|want|send|bring|order|like|to|would|some|the|us|me|do|you|have|of|for|\d+|cs|cases?|box(?:es)?)\b[ ,.!]*)*$/i;
function keepBrand(text: string, words: Words): string {
  const m = text.match(NARROWED);
  if (m && (!ASKED_FOR.test(m[1]!) || !FLAVORS_OF.some(([brand, flavor]) => brand.test(m[2]!) && m[3]!.split(new RegExp(AND, "i")).filter(Boolean).every((one) => flavor.test(one))))) return text;
  if (!m || words.names(m[1]!) || new RegExp(`\\b(?:${BRANDED})\\b`, "i").test(text.slice(m[1]!.length + m[2]!.length))) return text;
  return `${m[1]!}${m[3]!.split(new RegExp(AND, "i")).filter(Boolean).map((one) => `${m[2]!} ${one}`).join(" and ")}`;
}

const LAST = "last (?:time|week|month|order|delivery|year)";
const NOW = "this (?:time|week|month|order|delivery|year|round)";
/** One drink of theirs isn't part of the other's name, so saying "no" to one leaves the other. */
const apart = (a: string, b: string) => !a.toLowerCase().match(/[a-z&]{3,}|\d+up/g)?.some((w) => !/^(?:cans?|bottles?|syrups?|cases?|the|and|box(?:es)?)$/.test(w) && b.toLowerCase().includes(w));
const HEADS = "(?:kids|children|people|guys|guests|persons?|pax|folks|adults|students|employees|staff|workers|heads|attendees|players|friends|family members|ppl|teens|customers|of us)";
/** "12 and 20 oz Pepsi" is both sizes, and "no 3 or 5 gallon" turns down both. "Mug 12 and 20 oz Dew" may be 12 of the Mug. */
const SIZES = /\b(?:(?:(?:8|12|16|20)(?: ?(?:oz|ounces?))?(?:, ?| ))*(?:8|12|16|20)(?: ?(?:oz|ounces?))?(?:,? (?:and|or|&) | ?[/&] ?)(?:8|12|16|20) ?-?(oz|ounces?)\b|[35](?: ?-?(?:gal|gallons?))?(?: (?:and|or|&) | ?[/&] ?)[35][ -]?(gal|gallons?)\b)/i;
function sizes(text: string, words: Words): string {
  const found = text.match(SIZES);
  if (!found) return text;
  const ahead = text.slice(0, found.index);
  const after = text.slice(found.index! + found[0].length);
  const each = found[0].match(/\d+/g)!.map((n) => `${n} ${found[1] ?? found[2]}`);
  const clause = ahead.split(/[;.!?\n]/).at(-1)!;
  if (clause.search(A_NO) >= 0) return `${ahead}${each.join(" or ")}${after}`;
  const [front, back] = [words.names(clause), words.names(after.split(/[;.!?\n]/)[0]!)];
  if (front && back) return text;
  // Each drink in each size, when that's all the order is.
  const drinks = (front ? clause : after).replace(/[ ,]+(?:in|please|pls|thanks)?[ .!]*$/i, "").trim().split(new RegExp(AND, "i")).filter(Boolean);
  if (drinks.length > 0 && !(front ? after : ahead).replace(/please|pls|thanks|\b\d+ ?(?:cs|cases?)(?: of)?\b|[ .!]/gi, "") && drinks.every((one) => /^[a-z7&' -]+$/i.test(one) && words.names(one) && one.search(A_NO) < 0)) return drinks.flatMap((one) => each.map((size) => `${one.trim()} ${size}`)).join(" and ");
  return `${ahead}${each.join(" and ")}${after}`;
}

/** How a buyer says two drinks at once, or how many it is for, said the short way. */
function plainly(text: string, words: Words): string {
  return sizes(text, words)
    .replace(/\b(\d{1,2}) ?z\b/gi, "$1 oz")
    // "Swap Mug in for the Pepsi", "sub in Mug for Pepsi" and "sub Pepsi with Mug" are all Mug, and no Pepsi.
    .replace(/(?<!\b(?:don['’]?t|not|never|no|won['’]?t|can['’]?t|cannot|without) (?:[a-z'’]+ ){0,3})\b(?:swap|sub|substitute|switch|trade) (?:in (?:the |some )?([^,;.!?\n]{2,40}?)|(?:the |some )?([^,;.!?\n]{2,40}?) in) for (?:the |my |our |any )?([^,;.!?\n]{2,40}?)(?= *(?:$|[,;.!?\n]| (?:please|pls|thanks)\b))/gi, (whole, a: string | undefined, b: string | undefined, gone: string) => (words.names((a ?? b)!) && words.names(gone) ? `no ${gone}; ${a ?? b}` : whole))
    .replace(/(?<!\b(?:don['’]?t|not|never|no|won['’]?t|can['’]?t|cannot|without) (?:[a-z'’]+ ){0,3})\b(?:sub|substitute) (?!in )(?:the |my |our )?([^,;.!?\n]{2,40}?) with (?=([^,;.!?\n]+))/gi, (whole, gone: string, b: string) => (words.names(gone) && words.names(b) ? `no ${gone}; ` : whole))
    .replace(/(^|[;.!\n] *)(?:(?:we['’]?re|we are|i['’]?m|i am) )?returning (?:the |my |our )?(?:\d+ (?:cs |cases? )?(?:of )?)?([^,;.!?\n]{2,40}?)[,;.] *(?=(?:need|want|send|get|we need|i need|please send)\b([^;.!?\n]+))/gi, (whole, lead: string, gone: string, b: string) => (words.names(gone) && words.names(b) ? `${lead}no ${gone}; ` : whole))
    .replace(/\bhow come (?:there(?:['’]?s| is| are) )?no (?=([^,;.!?\n]+))/gi, (whole, b: string) => (words.names(b) ? "why is there no " : whole))
    // "Pepsi please, don't be late" and "Pepsi cold, never warm" turn down no drink.
    .replace(/ *[,;.]? *(?:(?:and|but|please|pls) )?(?:(?:don['’]?t|do not) be late|never (?:been )?(?:frozen|warm|hot|flat|stale|old|expired|melted|late))(?= *(?:$|[,;.!?\n]| (?:please|pls|thanks)\b))/gi, "")
    .replace(/\bsum (?=([^,;.!?\n]+))/gi, (whole, b: string) => (words.names(b) ? "some " : whole))
    .replace(/ (?:4|for) da (?=weekend|week|party|fiesta|store|kids)/gi, " for the ")
    // "Pepsi no cans and Dr Pepper no bottles": each "no" is about its own drink.
    .replace(/^([^,;.!?\n]{2,40}?),? (?:no|without) (cans|bottles|syrups?|bibs?|bag in box|(?:12|20) ?oz|diet)(?: ?, ?(?:and )?| (?:and|&) )([^,;.!?\n]{2,40}?),? (?:no|without) (cans|bottles|syrups?|bibs?|bag in box|(?:12|20) ?oz|diet)(?=[.! ]*(?:$|(?:please|pls|thanks)\b))/i, (whole, x: string, less: string, y: string, off: string) => {
      const drink = (one: string) => one.replace(/^(?:(?:need|want|send|get|we|i|please) )*(?:\d+ ?(?:cs|cases?|boxe?s?|bibs?)? ?(?:of )?(?=[a-z]))?/i, "");
      const from = (one: string, what: string) => (/^diet$/i.test(what) ? `no diet ${drink(one)}` : `no ${drink(one)} ${what}`);
      return [x, y].every((one) => words.names(one) && one.search(A_NO) < 0 && !/\b(?:cans?|bottles?|syrups?|bibs?|oz|gal\w*)\b/i.test(one) && !new RegExp(`${AND}`, "i").test(one)) ? `${x} and ${y}, ${from(x, less)}, ${from(y, off)}` : whole;
    })
    // "Pepsi, Dew and Gatorade all non diet": the "no" is for every one of them.
    .replace(/^([\s\S]+?),? (?:all|both|each|everything)(?: of (?:them|it))? non[ -]?(diet|zero|sugar[ -]free)(?=[.! ]*(?:$|(?:please|pls|thanks)\b))/i, (whole, list: string, less: string) => (words.names(list) && list.search(A_NO) < 0 ? `${list}, no ${less}` : whole))
    .replace(/(^|[,;.!\n(-] *)(?:please |pls )?exclud(?:e|es|ing) (?:the |any )?/gi, "$1no ")
    .replace(/\bexclud(?:e|es) (?:the |any )?/gi, "except ")
    .replace(/(\b(?:no|except|not|without) [^,;.\n]{2,40}?) from (?:the|my|our|this) (?:order|list)\b/gi, "$1")
    // "The two cherry flavors".
    .replace(new RegExp(`\\b(?:the |both |all |any |either )*(?:(?:two|three|2|3|other) )?(?:of the )?(${FLAVOR}) (?:flavou?rs?|kinds?|types?|varieties)\\b`, "gi"), "$1")
    // "Besides Pepsi we also need Dew" is both of them.
    .replace(/(^|[.!\n,] *)(?:besides|aside from|other than|in addition to|on top of) (?:the |my |our |just )?([^,;.!?\n]{2,40}?),? (?:we|i)(?:['’]?d| would)? (?:also )?(?:need|want|like|take|order|get|have to have|could use) (?:some |to (?:get|order|add) )?([^;.!?\n]{2,60}?)(?: (?:too|as well|also))?(?= *(?:$|[;.!?\n]| (?:please|pls|thanks)\b))/gi, (whole, lead: string, a: string, b: string) => (words.names(a) && words.names(b) && b.search(A_NO) < 0 && a.search(A_NO) < 0 ? `${lead}${a} and ${b}` : whole))
    // "We got Crush, wanted Dew": it was the wrong one, so the Dew is what they're after.
    .replace(/(^|[;.!\n] *)(?:(?:hi|hey|hello|hafa adai|sorry)[ ,]+)?(?:(?:we|i)(?:['’]ve)? |you (?:guys )?|they )?(?:just |only )?(?:got|received|sent(?: us| me)?|delivered|was sent|were sent) (?:the |a |some )?([^,;.!?\n]{2,40}?)[,;.]? *(?:but |and |when |instead of what )?(?:we |i )?(?:actually |really )?(?:wanted|ordered|asked for|needed|meant)(?: to (?:get|order))? (?:the |a |some )?(?=([^;.!?\n]{2,60}))/gi, (whole, lead: string, a: string, b: string) => { const next = past("", a, b, words); return next === "" && !words.names(b) ? whole : words.names(a) && b.search(A_NO) < 0 ? `${lead}${next}` : whole; })
    // "Dew is no longer needed, send Pepsi".
    .replace(/(^|[;.!\n,] *)([^,;.!?\n]{2,40}?),? (?:(?:is|are) )?(?:no longer (?:needed|wanted|required)|not (?:needed|wanted|required) any ?more)(?= *(?:$|[,;.!?\n]))/gi, (whole, lead: string, a: string) => (words.names(a) && a.search(A_NO) < 0 ? `${lead}no ${a}` : whole))
    // "5 cases Mug, Brisk later": only the first is for now.
    .replace(/([,;.\n] *(?:and |but |then |the )?)((?:7[ -]?up|[a-z&])[^,;.!?\n\d]{0,30}?) (?:later(?! (?:today|this|on|tonight))|next (?:week|time|month|order|delivery))(?= *(?:$|[,;.!?\n]))/gi, (whole, lead: string, b: string, at: number, all: string) => (words.names(b) && b.search(A_NO) < 0 && /\d/.test(all.slice(0, at)) && words.names(all.slice(0, at)) && apart(b, all.slice(0, at)) ? `${lead.replace(/\b(?:and|but|then|the) /i, "")}no ${b}` : whole))
    .replace(/(?:^|(?<=[,;.!?\n] ?))(?:it['’]?s |its |this is )?not (?:a|that|such a|too) (?:very |too )?(?:huge|big|large|major) (?:of an? )?(?:order|rush|emergency|deal)\b[ ,;.!-]*/gi, "")
    // "No problem if you're out of cans, 20 oz bottles work".
    .replace(new RegExp(`\\b(?:no (?:problem|prob|worries|biggie)|(?:it['’]?s |its )?(?:ok|okay|fine)) if (?:(?:you['’]?re|you are|youre|ur|u r|its|it is) )?(?:all )?out of (?:the )?([^,;.!?\\n]*?)\\b(${PACK})[,;.]? *(?:then |so |the |any )?(${PACK}) (?:(?:will |would |can )?(?:work|works|do)|(?:is|are) (?:ok|okay|fine|good)|(?:is|are) just as good|ok|okay|fine)(?: (?:too|also|instead|fine|as well))?(?= *(?:$|[,;.!?\\n]))`, "gi"), (whole, name: string, no: string, yes: string, at: number, all: string) => (formOf(no) === formOf(yes) ? whole : name.trim() ? `${name.trim()} ${yes}` : words.names(all.slice(0, at)) ? `${yes}` : `${yes}, no ${no}`))
    // "We don't have any ice left for the weekend": they need some.
    .replace(new RegExp(`^((?:(?:hi|hey|hello|hafa adai|sorry|so)[ ,.!]+)*)(?:we|i)(?:['’]?re| are|['’]?m| am|['’]?ve| have)? ?(?:(?:just |already |completely |all )*(?:(?:ran|run|running) )?(?:out of|low on)|(?:don['’]?t|do not) have any(?: more)?|(?:have |got |have got )?no(?: more)?) ([^,;:.!?\\n]{2,40}?)( left)?(?: (?:at|in|for|here|over|this|until|before) ?[^,;:.!?\\n]{0,30})?[.! ]*$`, "i"), (whole, hi: string, what: string, left: string | undefined) => (words.names(what) && what.search(A_NO) < 0 && (left || /\b(?:out of|low on)\b/i.test(whole)) ? `${hi}need ${what}` : whole))
    .replace(/\b(?:snack|concession|food) (?:bar|shack|stand|booth|window|counter)s?\b/gi, "store")
    // "Pepsi and Dew, Dew only in cans": the cans are for the Dew.
    .replace(new RegExp(`^([^;.!?\\n]+?)(?:,? (?:and|&|\\+)|,) (?:the )?([^,;.!?\\n]{2,30}?)[,;.] ?(?:and |but )?(?:the )?\\2 (?:only |just )(?:in |as )?(?:the )?(${PACK})(?= *(?:$|[,;.!?\\n]| (?:please|pls|thanks)\\b))`, "i"), (whole, rest: string, b: string, pack: string) => (words.names(b) && words.names(rest) && apart(b, rest) ? `${rest}; ${b} ${pack}` : whole))
    // "Down to our last box of Dr Pepper bottles, send 3".
    .replace(/\b(?:(?:we|i)(?:['’]?re| are|['’]?m| am) )?(?:almost |nearly |just )?down to (?:our|my|the) last (?:(?:\d+|one|two|three|few|couple) )?(?:(?:cs|cases?|box(?:es)?|bibs?|bags?|packs?|bottles?|cans?|bit|tanks?) of |of )?(?:the |our )?(?=([^,;.!?\n]+))/gi, (whole, what: string) => (words.names(what) ? "low on " : whole))
    // "Gatorade in lemon lime and orange" is two of its flavors.
    .replace(new RegExp(`\\b(${BRANDED}) in (?:the )?((?:${FLAVOR})(?:(?:${AND})(?:${FLAVOR}))*)(?: flavou?rs?)?\\b`, "gi"), (_, brand: string, list: string) => list.split(new RegExp(AND, "i")).filter(Boolean).map((one) => `${brand} ${one}`).join(" and "))
    // "Chamorro Punch, not Chamorro Cha": they share a name, and only one of them goes.
    .replace(/^([^,;.!?\n]*\bchamor+[ou] punch)[,;]? *(?:but |and )?(?:not|no|never) (?:the )?(chamor+[ou] cha\b[^,;.!?\n]*?)[.! ]*$/i, "no $2; $1")
    // Hawaiian Punch is a fruit punch, so the one they don't want is the other.
    .replace(/(\bhawaiian punch\b.*\b(?:no|not|without|except) (?:the )?)(?=fruit punch\b)/i, "$1gatorade ")
    .replace(/(?<!\b(?:wild|glacier|blue|frost) )\bcherry\b(?= *,? *(?:but |and )?(?:no|not|without|except|minus) (?:the |any )?gatorade)/gi, "wild cherry")
    // "Last time Crush, this time Dew", either way round.
    .replace(new RegExp(`\\b${LAST} (?:(?:we|i) (?:had|got|ordered|took|bought) |it was |was )?([^;.!?\\n]{2,40}?)[,;.]? *(?:but |and |so )?${NOW} (?:(?:we|i)(?:['’]?ll| will| want| need)?(?: (?:do|take|have|get|want|need))? |just |only |let['’]?s do |make it )?(?=([^;.!?\\n]{2,60}))`, "gi"), (whole, a: string, b: string) => past(whole, a, b, words))
    .replace(new RegExp(`([^,;.!?\\n]{2,40}?) ${LAST}[,;.]? *(?:but |and |so )?(?:just |only )?(?=([^,;.!?\\n]{2,40}?) ${NOW}\\b)`, "gi"), (whole, a: string, b: string) => past(whole, a, b, words))
    // "Do not include Dr Pepper with my Pepsi".
    .replace(/\b(?:don['’]?t|do not|please don['’]?t|never) (?:include|send|put|add|bring|give me|mix)(?: any| the| in)? ([^,;.!?\n]{2,40}?) (?:with|in|on|to) (?:my |our |the |this )(?!order\b|delivery\b)([^,;.!?\n]{2,40}?)(?= *(?:$|[,;.!?\n]| (?:please|pls|thanks)\b))/gi, (whole, a: string, b: string) => (words.names(a) && words.names(b) && apart(a, b) ? `${b}; no ${a}` : whole))
    // "Pepsi if you have it, if not Dew", and "Dew if no Pepsi": either will do, so both are asked for.
    .replace(/([^,;.!?\n]{2,40}?),? if (?:you|u|yall|you guys) (?:have|got|carry)(?: (?:it|them|any|some|that))?[,;.]? *(?:and |or |but )?(?:if (?:not|you don['’]?t|none|no)|otherwise|or else|else|or)[,]? (?:then |just |get |send |some )*([^,;.!?\n]{2,40}?)(?= *(?:$|[,;.!?\n]| (?:please|pls|thanks|is fine|works|instead)\b))/gi, (whole, a: string, b: string) => (words.names(a) && words.names(b) && (a + b).search(A_NO) < 0 ? `${a} and ${b}` : whole))
    .replace(/([^,;.!?\n]{2,40}?),? if (?:there(?:['’]?s| is| are)? |you (?:have|got) |u (?:have|got) )?no ([^,;.!?\n]{2,30}?)(?= *(?:$|[,;.!?\n]| (?:please|pls|thanks)\b))/gi, (whole, b: string, a: string) => (words.names(a) && words.names(b) && (a + b).search(A_NO) < 0 && !/\b(?:and|or)\b/i.test(a) ? `${a} and ${b}` : whole))
    // "About 50 kids", "feeding 80 guys Friday": how many it's for, and nothing to buy.
    .replace(new RegExp(`(^|[,;.!\\n(-] *|\\b(?=(?:for|feeding|serving|expecting|having) ))(?:(?:we(?:['’]?re| are)?|i['’]?m|i am) )?(?:for |feeding |serving |expecting |having |about |around |roughly |maybe |like |approx\\.? |approximately |almost |over |up to |some |probably |party of |crowd of |a |group of )*(?:~ ?)?\\d+(?: ?(?:-|to) ?\\d+)? (?:hungry |thirsty |little |small |older )?${HEADS}\\b(?: (?:coming|total|there|expected|tops|max|attending|or so|on|this|next|at))*(?: (?:${DAY}|tonight|today|weekend))?\\)?(?= *(?:$|[,;:.!?\\n-]| (?:no|not|without|but|and|need|want|please|pls|thanks)\\b))`, "gi"), "$1")
    .replace(/^[ ,;:.!-]+(?=\S)/, "").replace(/([,;.]) *(?=[,;.])/g, "")
    // "Sugar-free drinks for my store": who they are doesn't change what they asked.
    .replace(new RegExp(` for (?:my|our|the|a) (?:(?:new|small|little|own|family) )*(?:${PLACE}s?|(?:food |lunch )?trucks?|(?:snack |food |concession )?stands?|kids|children|customers|guests|staff|crew|team|office|workers|employees)(?= *(?:$|[,;.!?\\n]| (?:please|pls|thanks|no|but|and)\\b))`, "gi"), (whole, at: number, all: string) => (/\b(?:drinks?|sodas?|beverages?|pop|sugar[ -]free|diet)$/i.test(all.slice(0, at)) ? "" : whole))
    .replace(/\b(?:no|non|not|nothing|without)[ -](?:any )?(?:fizzy|fizz|bubbly|carbonated|carbonation)\b(?: (?:drinks?|sodas?|stuff|beverages?|ones?))?/gi, "no carbonated drinks")
    .replace(new RegExp(`\\bnothing in (?:the )?(${PACK})\\b`, "gi"), "no $1")
    .replace(/^((?:do you have |got |have |need |want )?)(?:anything|something|stuff) (?:with|in) (?=([^,;.!?\n]{2,30}?),? (?:but )?(?:no|not|except)\b)/i, (whole, lead: string, what: string) => (words.names(what) ? lead : whole))
    // A tea in a flavor we don't list is still a tea first.
    .replace(/\b(?:peach|pineapple|grape|strawberry|orange|cherry|watermelon|blueberry|apple) (?=(?:ice |iced )?teas?\b)/gi, "mango ");
}
/** What they had last time isn't asked for, and isn't left without a word either. */
const past = (whole: string, a: string, b: string, words: Words) => (words.names(a) && words.names(b) && !/\b(?:same|again|repeat|more|another|usual)\b/i.test(whole + b) && b.search(A_NO) < 0 ? (apart(a, b) && a.search(A_NO) < 0 ? `no ${a.replace(/^(?:\d+ (?:cs|cases?|box(?:es)?|bibs?)? ?(?:of )?)/i, "")}; ` : "") : whole);

const BLUE = "(?:the |any |your )?blue(?: (?:ones?|flavou?rs?|kinds?|stuff|gatorades?))?(?! ?(?:dye|colou?ring|food|\\d|#|cherry))";
const NO_BLUE = new RegExp(`(?:,? ?\\b(?:but |and |just |please )*(?:no|not|without|except(?: for)?|minus|skip|hold|leave out|(?:don['’]?t|do not) (?:want|send|need)|besides|other than|but not|but)) ${BLUE}(?= *(?:$|[,;.!?\\n)]| (?:please|pls|thanks|and|for|this)\\b))`, "i");
const ANY_FLAVOR = /\b(?:any|every|all|whatever|other)(?: the| other| of the)? (?:flavou?rs?|kinds?|colou?rs?)\b/i;

/** Their words, ready to be read. Every rule is about how a thing is said, and none of them picks a drink. */
export function ready(typed: string, words: Words): Ready {
  let text = stores(withoutAsides(typed, words), words);
  let exact = false;
  let untold: Ready["untold"];
  let twelve = false;

  const strict = text.replace(EXACT, (_, at: number) => (at === 0 || /^\s*$/.test(text.slice(0, at)) ? "" : ", "));
  if (strict !== text) {
    exact = true;
    text = strict.replace(/^[ ,;:.!-]+|[ ,;:(-]+$/g, "").replace(/[ ,]*,(?= *[,;.!?])/g, "").replace(/, +,/g, ",").replace(/([;:.!?]) *,/g, "$1");
  }

  text = plainly(answered(text, words), words);
  if (!text.trim() || (/\bnot (?:a|that|such a|too) .*\border\b/i.test(typed) && /^(?:(?:just|only|maybe|about|like) )*(?:\d+|a few|a couple(?: of)?|one|two|three) ?(?:cases?|cs|boxe?s?|bags?|bibs?)?[.! ]*$/i.test(text.trim()))) return { text: typed, exact: false, cooler: false, bare: true };
  let form = onlyForm(text);
  // "No more diet stuff, just regular Pepsi" has said it already.
  if (/\bno (?:more )?diet\b/i.test(text)) text = text.replace(/\b(just|only) regular (?=\S)/gi, "$1 ");
  text = keepBrand(text, words);
  text = SPELLINGS.reduce((left, [said, right]) => left.replace(said, right), text);
  // "Water can be any brand" isn't a can, and "vending drinks" are for the machine.
  text = text.replace(/ can be (?=any (?:brand|flavou?r|kind|size|type)\b)/gi, ", ").replace(/\bvending (?=(?:drinks|sodas|beverages)\b)/gi, "vending machine ");
  const cold = forCold(text, words);
  text = heading(cold.text, words);

  text = text
    .replace(/\bget(?:ting)? rid of\b/gi, "remove")
    // "Get rid of all the syrup, cans only: …" is "no syrup, cans only: …".
    .replace(/\b(?:remove|ditch|drop|skip|cut|stop)(?: all)?(?: of)?(?: the| our| my)? (syrups?|bibs?|bottles?|cans?)(?=[,;.]? *(?:and )?(?:(?:just|only) (?:cans|bottles|syrup)|(?:cans|bottles|syrup) only)\b)/gi, "no $1")
    // "Take Mug off, put Pepsi on", and the same one the other way round.
    .replace(/\btake (?:the |our |my )?([^,;.!?\n]{2,30}?) off[,;]?(?: and| then)? put (?:the |some )?([^,;.!?\n]{2,30}?) on(?= *(?:$|[,;.!?\n]|(?:please|pls|thanks)\b))/gi, (whole, off: string, on: string) => (words.names(off) && words.names(on) ? `no ${off}; ${on}` : whole))
    .replace(/\bput (?:the |some )?([^,;.!?\n]{2,30}?) on[,;]?(?: and| then)? take (?:the |our |my )?([^,;.!?\n]{2,30}?) off(?= *(?:$|[,;.!?\n]|(?:please|pls|thanks)\b))/gi, (whole, on: string, off: string) => (words.names(off) && words.names(on) ? `${on}; no ${off}` : whole))
    .replace(/\b((?:just|only) [a-z]+|[a-z]+ only) from now on\b/gi, "$1")
    // "7UP isn't moving, swap it for A&W".
    .replace(/(^|[.;!?\n] ?)([^,;.!?\n]{2,30}?) (?:isn['’]?t|is not|aren['’]?t|ain['’]?t|not|never) (?:moving|selling)[^,;.!?\n]*[,;.]? ?(?:so |and |please |pls |can (?:you|we) |let['’]?s )*(swap|replace|switch|trade|exchange) (?:it|them|that|those)(?: out)? (for|with|to) /gi, (whole, lead: string, what: string, verb: string, to: string) => (words.names(what) ? `${lead}${verb} ${what} ${to} ` : whole))
    .replace(/^(?:nah|nope|naw|no)[ ,]+(?=(?:skip|cancel|remove|drop|hold|leave out|scratch)\b)/i, "")
    .replace(/^instead of (?:the |our |my )?([^,;.!?\n]{2,40}?), (?=(\S[\s\S]*))/i, (whole, what: string, rest: string) => (words.names(what) && words.names(rest) ? `no ${what}; ` : whole))
    .replace(/(\bno [^,;.!?\n]{2,40}[,;] ?[^,;.!?\n]{2,60}?) instead(?= *(?:$|[.!?\n]| (?:please|pls|thanks)\b))/gi, (_, both: string) => both.replace(/[,;] ?/, "; "))
    .replace(/\b(not (?:taking|getting|ordering|buying|carrying) [^,;.!?\n]{2,40}?) any ?more\b/gi, "$1")
    // "Send Brisk Lemon instead", once they've said what of.
    .replace(/([,;.] ?(?:please |pls )?(?:send|bring|get|give|need|want|add|do|take|we['’]?ll take|i['’]?ll take)(?: us| me)? [^,;.!?\n]{2,40}?) instead(?= *(?:$|[.!?\n]| (?:please|pls|thanks)\b))/gi, "$1")
    // "Syrup for 4 flavors: Pepsi, Dew, Mug".
    .replace(/ (?:for |in )?(?:\d+|two|three|four|five|six|seven|eight) (?:different )?(?:flavou?rs?|kinds?|types?|drinks?)\b ?[:,-]? ?(?=(\S[\s\S]*))/i, (whole, rest: string) => (words.names(rest) ? " for " : whole))
    // Who to ask for, once the order is done.
    .replace(/ *(?:[,;.]|-) *(?:please |pls )?(?:just )?ask for (?!(?:a|an|the|our|my|more|some|extra)\b)([a-z]+(?: [a-z]+)?)(?=[.! ]*$)/i, (whole, name: string) => (words.ours(name) ? whole : ""))
    .replace(/ *(?:[,;.]|-) *(?:please |pls )?(?:call|text|phone|ring)(?: (?:me|us|ahead|first))* (?:before|when|once|if|on) (?:you |u |the )?(?:deliver\w*|com(?:e|ing)|driv\w*|dropp?\w*|driver|arriv\w*|get(?:ting)? here|your way|way)(?: (?:off|over|by|it|here|comes))*(?=[.! ]*$|[,;.\n])/gi, "")
    // "I'm a private chef, need 2 Pepsi".
    .replace(new RegExp(`${SMALL.source}(?:i['’]?m|im|i am|we['’]?re|were|we are) (?:a|an|the|with|from|at) ([a-z' ]{3,40}?),? (?:and |who |so )?(?:i |we )?(?=(?:need|want|looking for|would like|ordering)s?\\b)`, "i"), (whole, who: string) => (words.ours(who) || /\b(?:no|not|never|without|allerg\w*|diabetic|vegan|keto|muslim|jewish|celiac|vegetarian|pregnant)\b/i.test(who) ? whole : ""))
    // "Pepsi, Mug not till Friday": the Mug isn't for now.
    .replace(new RegExp(`(^|[,;.\\n] ?(?:and |but )?)([a-z&][^,;.!?\\n\\d]{1,30}?) (?:not|no|isn['’]?t needed|not needed) (?:till|til|until|before|for (?:now|a while)|${DAY}|this (?:time|week|month))(?: (?:${DAY}))?(?= *(?:$|[,;.!?\\n]))`, "gi"), (whole, lead: string, what: string, at: number, all: string) => (words.names(what) && words.names(all.slice(0, at) + all.slice(at + whole.length)) ? `${lead}no ${what}` : whole))
    // "Dr Pepper only, the kids won't drink Pepsi".
    .replace(new RegExp(`(?:^(?:(?:hi|hey|hello|hafa adai|please|pls)\\b[ ,!]*)*|[,;.\\n(-]+|\\b(?:because|cause|cuz|since|as|but|and)\\b) *(?:(?:because|cause|cuz|since|as|but|and) )?${CROWD} (?:just |really |all )?(?:won['’]?t|don['’]?t|doesn['’]?t|do not|does not|will not|never|can['’]?t stand|refuse to|hates?|dislikes?|stopped|(?<=\\b(?:nobody|no one) )(?=(?:drink|buy|like|touch|want|need|order)s?\\b))(?: even| ever)?(?: ?(?:drink(?:s|ing)?|buy(?:s|ing)?|likes?|touch(?:es)?|wants?|needs?|order(?:s|ing)?|takes?|cares? for|goe?s? for))? (?:the |any |our )?([^,;.!?\\n)]{2,30}?)(?: any ?more| at all| here)?\\)?(?= *(?:$|[,;.!?\\n]))`, "gi"), (whole, what: string) => (words.names(what) && !/\b(?:and|or|but|with|for|in|unless|if|only)\b/i.test(what) ? `; no ${what}` : whole))
    // "No Crush: Gatorade, Pepsi" is no Crush, and then the order.
    .replace(/(^|[,;.\n] ?)(?:no|without|w ?\/ ?o|minus|skip(?: the)?|hold the) ([^,;:.!?\n]{2,40}?) ?: ?(?=([^;.!?\n]+))/gi, (whole, lead: string, what: string, list: string) => (words.names(what) && words.names(list) && !list.toLowerCase().includes(what.toLowerCase()) && !/^(?:orange|strawberry|cool blue|fruit punch|lemon|zero|diet|cherry|raspberry)\b/i.test(list) ? `${lead}no ${what}; ` : whole));

  // "No bottles please, just cans: Pepsi, Dew" is cans for all of them.
  text = text
    .replace(new RegExp(`\\bno (${PACK})(?: (?:please|pls|thanks|at all|this (?:week|time|month|order)|today|for now))*(?: ?[,;.-])? *(?:(?:but |and )?(?:just|only) (?:the )?(${PACK})|(${PACK})(?: only| just))(?: (?:please|pls))? ?[,:;.-]? *(?:of |for |in )?(?=([a-z\\d][\\s\\S]*))`, "gi"), (whole, no: string, a: string | undefined, b: string | undefined, list: string) => (words.names(list) && !new RegExp(`\\b${PACK}\\b`, "i").test(list) && formOf(no) !== formOf(a ?? b!) ? `${ONLY}${(a ?? b)!}: ` : whole))
    .replace(new RegExp(`${ONLY}(${PACK}): (.*?)([ .!]*)$`, "is"), (_, pack: string, list: string, end: string) => (each(list, words) ? `${list}, ${pack} only${end}` : `${pack} only: ${list}${end}`))
    // "Pepsi, Dew and Dr Pepper cans, no bottles" is cans for each of them, too.
    .replace(new RegExp(`^([^;.!?\\n]+?) (${PACK}),? (?:please,? )?(?:but |and )?(?:no|not|without) (?:any )?(${PACK})(?: please| pls| thanks)*[.! ]*$`, "i"), (whole, list: string, pack: string, no: string) => (formOf(pack) !== formOf(no) && /,|\band\b|&|\+/i.test(list) && !new RegExp(`\\b${PACK}\\b`, "i").test(list) && each(list, words) ? `${list}, ${pack} only` : whole))
    // "No soda just water and tea".
    .replace(/\b(no (?:more )?[^,;:.!?\n]{2,40}?) ((?:just|only) (?=\S))/gi, (whole, no: string, just: string) => (/\b(?:just|only|but|not|need|want)\b/i.test(no) ? whole : /\b(?:sodas?|pop|soft drinks?)$/i.test(no) ? `${no}; ` : `${no}; ${just}`));

  text = inPack(ownPacks(text, words), words);
  // "Just Pepsi and Dr Pepper cans": the pack is for each of them.
  const listed = text.replace(new RegExp(`\\b(just|only) ([^;.!?\\n]+?) (${PACK})((?: (?:please|pls|thanks))?[.! ]*)$`, "i"), (whole, just: string, list: string, pack: string, end: string) => (/,|\band\b|&|\+/i.test(list) && !new RegExp(`\\b${PACK}\\b`, "i").test(list) && each(list, words) ? `${just} ${list.split(/ *(?:,|\+|&(?! ?w\b)|\band\b(?! ?w\b))+ */i).filter(Boolean).map((one) => (UNPACKED.test(one) ? one : `${one} ${pack}`)).join(" and ")}${end}` : whole));
  if (listed !== text) {
    if (!listed.replace(/^.*?\b(?:just|only) /is, "").split(" and ").some((one) => UNPACKED.test(one.replace(/(?: (?:please|pls|thanks))?[.! ]*$/i, "")))) form ??= onlyForm(listed.replace(/\b(just|only) .*$/is, (list) => `only ${list.match(new RegExp(`\\b${PACK}\\b`, "i"))![0]}`));
    text = listed;
  }

  // The lemon-lime for a fountain is a base, whichever word they use for it.
  if (/\b(?:syrups?|bibs?|bag[ -]in[ -]box(?:es)?)\b/i.test(text)) text = text.replace(/(?<!\bgatorade )\blemon[ -]?lime\b(?: (?:syrups?|bibs?|bag[ -]in[ -]box(?:es)?))?(?! ?(?:base|soda|gatorade|flavou?r|cans?|bottles?|12|20|7 ?-?up))/gi, (whole, at: number) => (text.slice(0, at).split(/[;.!?\n]/).at(-1)!.replace(/\b(?:sugar|caffeine)[ -]free\b/gi, "").search(A_NO) >= 0 ? whole : "lemon-lime base"));

  const teas = text.replace(/\b(?:un-?sweet(?:ened)?|not sweet(?:ened)?|no sweetener) (?=[^,;.\n]*\btea)|(?<=\btea[^,;.\n]*?) ?[,-]? ?(?:un-?sweet(?:ened)?|not sweet(?:ened)?)\b/gi, "");
  if (teas !== text) [text, untold] = [teas, "sweet"];

  if ((/\bgatorades?\b/i.test(text) || ANY_FLAVOR.test(text)) && NO_BLUE.test(text) && !/\b(?:cool|fierce) blue\b/i.test(text)) {
    const left = text.replace(NO_BLUE, "").replace(ANY_FLAVOR, "").replace(/^[ ,;.]+|[ ,;.]+$/g, "");
    if (/\bgatorades?\b/i.test(text.replace(NO_BLUE, "")) || !left || !words.names(left)) {
      text = `${/\bgatorades?\b/i.test(left) ? left : `${left ? `${left}; ` : ""}gatorade`}; no cool blue or fierce blue cherry`;
      untold = "colors";
    } else if (/\bgatorades?\b/i.test(text)) {
      // "No blue Gatorade, 2 cases Pepsi" asks for the Pepsi.
      text = `no cool blue or fierce blue cherry; ${left}`;
      untold = "colors";
    }
  }

  const dozen = /\b(?:dr\.? ?|doctor )pepper(?: (?:cans?|soda))?,? (?:in )?(?:(?:a|\d+|one|two|three) )?(?:12|twelve)[ -]?(?:packs?|pks?)\b(?: cans?)?|\b(?:12|twelve)[ -]?(?:packs?|pks?) (?:cans? )?(?:of )?(?:cans of )?(?:dr\.? ?|doctor )pepper\b(?: cans?)?/i;
  if (dozen.test(text) && !/\b(?:diet|dt|zero|sugar|2 ?x|two 12)\b/i.test(text.replace(/\b(?:no|not|without|hold|minus|skip)(?: the)? diet\b/gi, ""))) {
    text = text.replace(dozen, "dr pepper 12 oz cans");
    twelve = true;
  }

  return { text: text.trim() ? text : typed, exact, cooler: cold.cooler, untold, twelve, form };
}
