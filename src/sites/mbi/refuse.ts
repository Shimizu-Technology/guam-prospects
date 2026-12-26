import type { Product } from "./hours";
import { has, list } from "./words.ts";

/**
 * What a buyer turned down. One reader, word by word: find the "no", then everything it covers, then take that out
 * of the text before anything is looked up. The same answer is the last gate on every row (`allow`), so a thing
 * they turned down can't come back through a flavor, a family of brands or another word for it.
 */
export interface Refusal {
  /** What they typed without the things they turned down. Only for looking. */
  rest: string;
  /** What was left out, for the line that says so: "Doritos", "ube". */
  left: string[];
  /** A "no" we can't place. Then nothing is listed. */
  unread: boolean;
  /** One of them is a food people avoid for their health or religion. Then nothing is listed either. */
  health: boolean;
  /** The product, without the flavors they turned down. Undefined when it's what they turned down. */
  allow: (p: Product) => Product | undefined;
}

type Type = "brand" | "flavor" | "thing";
interface Term {
  type: Type;
  words: string[];
  /** How the page writes it. Undefined: as they typed it. */
  label?: string;
  /** Brands it stands for, for a brand. */
  brands?: Set<string>;
  /** Printed with an "and" or a comma of its own: "Kisses and Hugs". */
  joined?: boolean;
}

/** Brands under one roof, from their makers' own sites. "No Nestlé" leaves out all of its brands on our list. */
const FAMILIES: [name: string, brands: string[]][] = [
  ["Nestlé", ["Nestlé", "Nestlé Toll House", "Drumstick", "Coffee-mate", "Taster's Choice", "Carnation", "Stouffer's", "DiGiorno", "Hot Pockets", "Gerber", "Outshine"]],
  ["Hershey's", ["Hershey's", "Reese's", "Cadbury"]],
  ["Hershey", ["Hershey's", "Reese's", "Cadbury"]],
  ["Anchor", ["Anchor", "Anchor Food Professionals"]],
  ["Wrigley's", ["Wrigley's", "Eclipse"]],
  ["Abbott", ["Ensure", "Glucerna", "PediaSure", "Similac"]],
  ["Hawaiian Host", ["Hawaiian Host", "Mauna Loa"]],
  ["Fonterra", ["Anchor", "Anchor Food Professionals", "Kāpiti"]],
  ["Toll House", ["Nestlé Toll House"]],
  ["Magnolia", ["Magnolia Gold Label"]],
  ["Colgate Palmolive", ["Colgate", "Palmolive", "Ajax", "Fabuloso", "Softsoap", "Irish Spring"]],
  ["Frito-Lay", ["Lay's", "Doritos", "Cheetos"]],
  ["Frito", ["Lay's", "Doritos", "Cheetos"]],
  ["Coffeemate", ["Coffee-mate"]],
  ["Digiornos", ["DiGiorno"]],
  ["Softsoap", ["Softsoap"]],
  ["Soft Soap", ["Softsoap"]],
];
/** One brand's name inside another product: Kit Kat bars are printed on the Hershey's row. */
export const familyOf = (brand: string) => FAMILIES.filter(([, brands]) => brands.includes(brand)).map(([name]) => name);

/** A flavor's other names, and the brands that are made of it. */
const ALSO = new Map<string, { words: string[]; brands?: string[] }>(
  Object.entries({
    spicy: { words: ["hot spicy", "spicy", "flamin hot", "hot cheeto"] },
    chocolate: { words: ["chocolate", "cocoa", "mocha", "rocky road", "kit kat", "cookie creme", "cookie cream", "special dark", "royal dark", "crunch bar"], brands: ["Hershey's", "Reese's", "Cadbury", "Ferrero", "Oreo", "Drumstick", "Hawaiian Host", "Nestlé Toll House"] },
    cookie: { words: ["cookie"], brands: ["Oreo", "Nestlé Toll House"] },
    "cookie cream": { words: ["cookie cream", "cookie creme"], brands: ["Oreo"] },
    beef: { words: ["beef", "meat sauce", "meatball", "pepperoni", "steak"] },
    chicken: { words: ["chicken", "poultry"] },
    poultry: { words: ["chicken", "poultry"] },
    pasta: { words: ["pasta", "spaghetti", "macaroni", "lasagna"] },
    coffee: { words: ["coffee", "mocha"] },
    bbq: { words: ["bbq", "barbecue"] },
    soda: { words: ["soda"] },
  }),
);
for (const same of ["hot", "hot spicy", "flamin hot"]) ALSO.set(same, ALSO.get("spicy")!);
/** A mix that doesn't say which flavors are inside, or holds them all, can't be cleared of one. */
const MIXED = /variety|party pack|flavors? of|miniatures|minis|flavored/i;

/** Allergies, diets and religious rules turn on these, and a row can't say what's inside. Turning one down lists nothing. */
const HEALTH = new Set(
  ("nut peanut almond macadamia cashew walnut pecan pistachio hazelnut milk cheese cream dairy yogurt lactose whey casein mozzarella parmesan egg fish seafood shellfish shrimp prawn crab lobster clam squid pork ham bacon lard meat " +
    "wheat gluten flour soy soya sesame coconut macapuno onion garlic tomato mushroom pepper potato corn rice bread alcohol wine honey msg formula bleach ammonia").split(" "),
);
/** These are health words in any phrase: "macadamia nuts", "frozen fish". The others only alone: "no milk tea" is a choice of tea. */
const ALWAYS = new Set("nut peanut almond macadamia cashew egg fish seafood shellfish shrimp pork ham bacon gluten soy sesame bleach ammonia".split(" "));
const forHealth = ({ type, words }: Term) => type !== "brand" && (words.some((word) => ALWAYS.has(word)) || (words.length === 1 && HEALTH.has(words[0] ?? "")));
/** A "no" about the order, or a fact a pack prints. Neither names a thing on the list. */
const ORDER_NO = /^(?:sub(?:s|stitut\w*)?|replacements?|backorders?|back|lids?|straws?|exceptions?|preference|packets?|sachets?|shells?|skin|bones?|added|sugar|salt|salted|sodium|fat|caffeine|carbs?|cholesterol|fragrance|scents?|dyes?|preservatives?)$/;
/** Everyday words that are only a "no" when something we list follows: "hold until Friday", "enough for 300". */
const WEAK = new Set("non hold stop pause cancel remove 86 sin forget zero enough already plenty too swap replace refuse refuses ban drop scratch cut lose pass skip save quit stopped kill scrap done never spare discontinue discontinued".split(" "));

/** Words on our rows that don't name a thing or a flavor by themselves. */
const PLAIN = new Set(
  ("premium style mix mini miniature small large big party size pure new old more us food supply care personal professional american original gold label royal ultra complete advance grow gain fashioned fix total multi purpose thick crust rising " +
    "hand body dish wash triple action single serve cup jar tub flavor flavored drink double house host lil everyday ice light long life shelf stable dry canned bottled frozen liquid surface floor wash washing cleaning baking dental oral shower bath hair " +
    "chilled full traditional fresh spring water strength hawaiian sea roasted choice variety pack brand with and or of the in on ct oz ml l g kg sweet milky dessert snack beverage").split(" "),
);
/** Kinds that are printed as two or three words but are said as one. */
const FLAVOR_WORDS = "ube taro matcha chocolate strawberry vanilla mango apple orange peach lychee lemon lime raspberry watermelon cherry grape tangerine pomegranate caramel mocha oolong cinnamon truffle nori seaweed langka jackfruit pepperoni meatball cheddar smoked aged blackcurrant lavender charcoal unsalted evaporated powder powdered instant skim spicy hot cookie funfetti mint nacho bbq".split(" ");

const indexes = new WeakMap<readonly Product[], Map<string, Term>>();
function indexOf(products: readonly Product[]): Map<string, Term> {
  const known = indexes.get(products);
  if (known) return known;
  const index = new Map<string, Term>();
  const put = (text: string, term: Omit<Term, "words">) => {
    const words = list(text.replace("T.Grand", "tgrand"));
    const key = words.join(" ");
    if (words.length === 0 || (words.length === 1 && (PLAIN.has(key) || key.length < 3 || /^\d/.test(key))) || index.has(key)) return;
    index.set(key, { ...term, words, ...(/[,&]|\band\b|\bn\b/i.test(text) && { joined: true }) });
    // "Coffeemate", "hotpockets".
    if (words.length > 1 && term.type === "brand" && !index.has(words.join(""))) index.set(words.join(""), { ...term, words });
  };
  for (const [name, brands] of FAMILIES) put(name, { type: "brand", label: name === "Hershey" ? "Hershey's" : ({ Coffeemate: "Coffee-mate", Digiornos: "DiGiorno" })[name] ?? name, brands: new Set(brands) });
  for (const p of products) if (p.brand) put(p.brand, { type: "brand", label: p.brand, brands: new Set([p.brand]) });
  for (const p of products) if (p.maker) put(p.maker, { type: "brand", label: p.maker, brands: new Set(products.filter((q) => q.maker === p.maker).map((q) => q.brand)) });
  for (const word of FLAVOR_WORDS) put(word, { type: "flavor" });
  for (const same of ALSO.keys()) put(same, { type: ["beef", "chicken", "poultry", "pasta", "coffee", "soda"].includes(same) ? "thing" : "flavor" });
  for (const p of products) for (const kind of p.kinds ?? []) put(kind, { type: "flavor" });
  for (const p of products) for (const name of [p.name, ...p.is]) put(name, { type: "thing" });
  // The last word of a thing we list, and the health words, so "no nuts" is read and not passed over.
  for (const word of HEALTH) put(word, { type: "thing" });
  for (const p of products) for (const kind of p.kinds ?? []) for (const word of list(kind)) if (word.length > 4) put(word, { type: "flavor" });
  for (const p of products) for (const word of list(p.name)) if (word.length > 4) put(word, { type: "thing" });
  indexes.set(products, index);
  return index;
}

/** What each row prints, and what it is. */
const rows = new WeakMap<Product, { name: string[]; is: string[][]; kinds: string[][] }>();
function row(p: Product) {
  const known = rows.get(p);
  if (known) return known;
  const made = { name: list(`${p.brand.replace("T.Grand", "tgrand")} ${p.name}`), is: p.is.map((name) => list(name)), kinds: (p.kinds ?? []).map((kind) => list(kind)) };
  rows.set(p, made);
  return made;
}
/** "all": the row is this. A list: only these of its flavors are. */
function hit(p: Product, term: Term): "all" | string[] {
  const { name, is, kinds } = row(p);
  const also = ALSO.get(term.words.join(" "));
  const phrases = also ? also.words.map((words) => words.split(" ")) : [term.words];
  const kindsHit = (p.kinds ?? []).filter((_, i) => phrases.some((words) => has(kinds[i] ?? [], words)));
  if (term.brands) return term.brands.has(p.brand) || has(name, term.words) ? "all" : kindsHit;
  if (also?.brands?.includes(p.brand) || phrases.some((words) => has(name, words))) return "all";
  if (kindsHit.length > 0) return MIXED.test(p.name) && !/flavored/i.test(p.name) ? "all" : kindsHit;
  if (phrases.some((words) => is.some((one) => has(one, words)))) return "all";
  // "Party pack": chocolate, but not which. Turning down a flavor leaves it out.
  return term.type === "flavor" && !p.kinds && MIXED.test(p.name) && p.hour !== "after-closing" ? "all" : [];
}

/* ---------- reading ---------- */
interface Token {
  /** The word, folded: "Tåya'" is "taya". A mark stands for itself. */
  w: string;
  from: number;
  to: number;
  /** Typed right up against the token before it with a hyphen: "Coffee-mate". */
  glued?: boolean;
}
const flat = (word: string) => word.normalize("NFKD").replace(/\p{M}|['’‘`´ʼʻ]/gu, "").toLowerCase();

function tokensOf(text: string): Token[] {
  const tokens: Token[] = [];
  // Two lines or more that each open with a dash are a list, not a row of "no".
  const bullets = (text.match(/^\s*[-–—−]\s*\S/gmu) ?? []).length > 1;
  for (const m of text.matchAll(/t\s?\.\s?grand|\bw\s?\/\s?o(?:ut)?\b|[\p{L}\p{M}\p{N}'’‘`´ʼʻ]+|\n|[^\s]/giu)) {
    const [raw] = m;
    const from = m.index;
    const to = from + raw.length;
    const before = tokens.at(-1);
    const close = before !== undefined && before.to === from;
    if (/^[-–—−‐‑]$/u.test(raw)) {
      const next = text.slice(to).match(/^(?:\p{L}{2}|t\s?\.\s?grand)/iu);
      const opens = from === 0 || /[\s,;(&+/]/.test(text[from - 1] ?? "");
      const lineStart = /(?:^|\n)\s*$/.test(text.slice(0, from));
      if (next && opens && !(bullets && lineStart)) tokens.push({ w: "no", from, to });
      else if (close && next) tokens.push({ w: "-", from, to, glued: true });
      else tokens.push({ w: "-", from, to });
      continue;
    }
    if (/^w\s?\//i.test(raw)) tokens.push({ w: "without", from, to });
    else if (/^t\s?\./i.test(raw)) tokens.push({ w: "tgrand", from, to });
    else tokens.push({ w: raw === "\n" ? "\n" : flat(raw) || raw, from, to });
  }
  // The hyphen inside a name isn't a word: "Coffee-mate" reads as "coffee mate".
  return tokens.filter((t) => !(t.w === "-" && t.glued));
}

/** The "no" words. The longest that fits is read first. */
const FORWARD = [
  "no", "not", "non", "nope", "without", "minus", "except", "except for", "excepting", "excluding", "exclude", "excludes", "excl", "but not", "but no", "other than", "apart from", "aside from", "besides", "instead of", "rather than",
  "never", "nix", "ditch", "skip", "omit", "omitting", "avoid", "avoiding", "leave out", "leaving out", "leave off", "left out", "hold the", "hold off on", "hold", "stop", "stop sending", "pause", "cancel", "cancel the", "drop the", "scratch the", "cut the", "lose the", "remove", "remove the", "86", "86 the",
  "taya", "taya ni", "walang", "wala", "wala ng", "bawal", "bawal ang", "ayaw", "ayaw ng", "ayaw ko ng", "huwag", "hindi", "munga", "sin", "sans", "hate", "hates", "hated", "dislike", "dislikes", "tired of", "sick of", "bored of", "stay away from", "keep away from", "steer clear of", "pass on", "forget",
  "zero", "n0", "nothing with", "nothing from", "nothing by", "nothing containing", "nothing made by", "neither", "nor", "none of", "none from", "refuse", "refuses", "ban", "nobody likes", "nobody wants", "nobody buys", "no one likes", "no one wants", "no one buys", "enough", "enough of", "already have", "already got", "already carry", "plenty of", "too much", "swap", "swap the", "swap out", "replace", "replace the",
  "dont want", "dont need", "dont like", "dont send", "dont have", "dont do", "dont carry", "dont include", "dont give", "dont show", "dont list", "dont add", "dont use", "dont buy", "dont bring", "dont deliver", "dont ship", "dont", "doesnt want", "doesnt like", "doesnt need", "doesnt eat", "doesnt", "didnt like", "didnt want", "do not want", "do not need", "do not send", "do not", "does not", "wont eat", "wont take", "wont", "cant do", "cant have", "cant stand", "cant eat", "cant use", "cant sell", "cant take", "cannot", "can not", "cant",
  "isnt", "arent", "aint", "is not", "are not", "not a fan of", "not into", "not interested in", "no more", "no need for", "anything but", "everything but", "anything except", "everything except", "all but", "any brand but", "every brand but", "any kind but", "anyone but",
  "with the exception of", "the exception of", "exception of", "no love for", "wont touch", "dont touch", "quit buying", "quit", "stopped buying", "stopped carrying", "stopped selling", "stopped", "gone off", "went off", "kill", "kill the", "scrap", "scrap the", "hold off with", "hold off", "not if its", "not if theyre", "not when its",
  "wala nang", "save", "save for", "done with", "refrain from", "spare us", "spare us the", "never mind", "never mind the", "nevermind", "hard pass on", "discontinue", "discontinued", "nobody here drinks", "nobody here eats", "nobody here likes", "nobody here wants", "nobody here buys", "no one here likes", "no one here wants", "nobody drinks", "nobody eats", "no one drinks", "no one eats", "no call for", "no demand for", "no use for", "no interest in",
].map((phrase) => phrase.split(" ")).sort((a, b) => b.length - a.length);
/** Comes after the thing: "Doritos are out", "Lay's yes, Doritos no". */
const BACKWARD = [
  "free", "out", "off", "is out", "are out", "is a no go", "are a no go", "is no go", "are no go", "a no go", "no go", "is a no", "are a no", "off the table", "is off the table", "are off the table", "off the menu", "off the list", "not wanted", "unwanted", "not allowed", "not welcome", "not needed", "excluded", "banned", "is banned", "are banned", "left out", "aside", "need not apply",
  "didnt sell", "doesnt sell", "dont sell", "wont sell", "isnt selling", "arent selling", "no thanks", "no thank you", "no way", "no", "nope", "not", "too expensive", "is too expensive", "are too expensive", "already", "bawal", "wala",
  "need not come", "neednt come", "need not", "excepted", "exempted", "is a pass", "a pass", "behind", "discontinued", "been discontinued", "has been discontinued", "is discontinued", "was discontinued", "are discontinued", "doesnt work", "dont work", "wont work", "isnt for us", "arent for us", "is not for us", "not for us", "can stay home", "stay home", "0 cs", "0 case", "0 cases", "0 ctn", "0 box", "0 boxes", "0 bags",
].map((phrase) => phrase.split(" ")).sort((a, b) => b.length - a.length);
/** Skipped between the "no" and the thing. */
const FILLER = new Set("on any the a an more of to for from by me us your our that those these this brand brands kind kinds type types anything with want need send include please made stuff like either have ng ang na ni ko sa it other pls even some lang po nga anymore".split(" "));
/** What follows is wanted again. */
const WANTED = new Set("just only but need want send give get then also plus instead yes ok okay fine show bring add i we what which how can do does is are please thanks thank and_then if when because so though however per at each by on in for with to from who whos whats".split(" "));
/** A "no" about something else: "no rush", "do you not have", "can't find". */
const HARMLESS = /^(?:(?:no|not) (?:rush|hurry|problem|worries|later|longer|idea|charge|clue|sure|yet|today|tomorrow|tonight|until|till|before|after|on|this week|next week|urgent|only|too)\b|(?:no|not) (?:mon|tues?|wednes|thurs?|fri|satur|sun)(?:day)?s?\b|(?:dont|do not|didnt) (?:know|remember|see|mind|forget|find|you|have to|need to|hesitate)\b|(?:cant|cannot|can not|couldnt) (?:find|see|remember|wait|tell|you)\b|stop by\b|save (?:me|us|some|a|an|one|two|the date|money|on|time|space|room|up|\d)\b|hold off (?:until|till)\b|done with (?:my|the|our) (?:order|list)\b|quit (?:smoking|my)\b|not salted\b|no \d)/;
const AMOUNT_WORD = /^(?:\d+|cs|case|cases|ctn|ctns|carton|box|boxes|bag|bags|dozen|pallet|pallets|lb|lbs|half)$/;

function slips(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const now = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let best = Math.min((last[j] ?? 0) + 1, (now[j - 1] ?? 0) + 1, (last[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, (before[j - 2] ?? 0) + 1);
      now.push(best);
    }
    before = last;
    last = now;
  }
  return last[b.length] ?? 0;
}
/** After a "no", a near miss is enough: better to leave out one thing too many than to show what they turned down. */
function meant(index: Map<string, Term>, words: string): Term | undefined {
  if (words.length < 4 || /\d/.test(words)) return undefined;
  let best: Term | undefined;
  let least = words.length >= 7 ? 2.5 : 1.5;
  for (const [key, term] of index) {
    if (key.length < 4 || Math.abs(key.length - words.length) > 2 || (key[0] !== words[0] && words.length < 7)) continue;
    const many = slips(words, key) + (term.type === "brand" ? 0 : 0.25);
    if (many < least) [best, least] = [term, many];
  }
  return best;
}

interface Element {
  terms: Term[];
  /** First token, and the one after the last. */
  from: number;
  to: number;
}

export function refusals(products: readonly Product[], text: string): Refusal {
  const none: Refusal = { rest: text, left: [], unread: false, health: false, allow: (p) => p };
  const index = indexOf(products);
  const tokens = tokensOf(text);
  if (tokens.length === 0 || tokens.length > 1500) return none;
  const at = (i: number) => tokens[i]?.w ?? "";
  const reads = (i: number, phrase: string[]) => phrase.every((word, k) => at(i + k) === word);
  const isWord = (i: number) => /[\p{L}\p{N}]/u.test(at(i));

  /** The longest thing we know that starts here. Spans of "&" and "and" count only inside a printed name. */
  const oneTerm = (i: number, slipping: boolean): { term: Term; to: number } | undefined => {
    if (!isWord(i)) return undefined;
    for (let n = Math.min(6, tokens.length - i); n > 0; n -= 1) {
      const span = tokens.slice(i, i + n);
      if (!isWord(i + n - 1) || span.some((t) => !/^[\p{L}\p{N}]+$/u.test(t.w) && t.w !== "&" && t.w !== ",") || /^(?:and|n|or)$/.test(span.at(-1)?.w ?? "") || /^(?:and|n)$/.test(span[0]?.w ?? "")) continue;
      const term = index.get(list(span.map((t) => t.w).join(" ")).join(" "));
      // "No chocolate and mango" is two things, not our mango chocolate.
      if (term && (term.joined || !span.some((t) => /^(?:,|&|and|n|or)$/.test(t.w)))) return { term, to: i + n };
    }
    if (!slipping || FILLER.has(at(i)) || WANTED.has(at(i))) return undefined;
    for (const n of [2, 1]) {
      const span = tokens.slice(i, i + n);
      if (span.length < n || span.some((t) => !/^\p{L}+$/u.test(t.w) || WANTED.has(t.w))) continue;
      const term = meant(index, list(span.map((t) => t.w).join(" ")).join(n > 1 ? " " : ""));
      if (term) return { term, to: i + n };
    }
    return undefined;
  };
  /** "Dial bar soap" is one element: the brand, and which of its things. */
  const element = (i: number): Element | undefined => {
    const first = oneTerm(i, true);
    if (!first) return undefined;
    const terms = [first.term];
    let to = first.to;
    for (;;) {
      const next = oneTerm(to, false);
      if (!next || AMOUNT_WORD.test(at(to))) break;
      terms.push(next.term);
      to = next.to;
    }
    return { terms, from: i, to };
  };

  const taken: Element[] = [];
  const cut: [from: number, to: number][] = [];
  let missed = false;

  const joinsAt = (i: number): { to: number; or: boolean } | undefined => {
    let to = i;
    let or = false;
    while (/^(?:,|\/|&|\+|and|n|or|nor|;)$/.test(at(to))) {
      if (/^(?:or|nor)$/.test(at(to))) or = true;
      to += 1;
    }
    return to > i ? { to, or } : undefined;
  };
  const groups = (e: Element) => new Set(products.filter((p) => e.terms.some((t) => hit(p, t) === "all")).map((p) => p.group));

  for (let i = 0; i < tokens.length; i += 1) {
    if (cut.some(([from, to]) => i >= from && i < to)) continue;
    const back = isWord(i) ? BACKWARD.find((phrase) => reads(i, phrase)) : undefined;
    if (back && i > 0 && !(back[0] === "free" && /^(?:delivery|shipping|samples?|pickup|range|refills?|trial|gift|of)$/.test(at(i + 1)))) {
      // "Doritos free", "Doritos? no", "Doritos - 0": the thing stands right before it, and nothing it could cover stands right after.
      let end = i;
      while (/^[?:=(-]$/.test(at(end - 1))) end -= 1;
      while (/^(?:is|are|was|were|chip|chips|brand)$/.test(at(end - 1)) && end > 1) end -= 1;
      const after = i + back.length;
      // "Keep the Doritos out", "leave X off". "Out" by itself is what they've run out of.
      const verb = /^(?:out|off|behind)$/.test(back.join(" ")) ? [1, 2, 3, 4, 5, 6, 7].map((n) => i - n).find((n) => /^(?:keep|leave|take|keeping|leaving|taking)$/.test(at(n))) : undefined;
      if (/^(?:out|off|behind)$/.test(back.join(" ")) && verb === undefined) continue;
      const alone = /^(?:no|nope|not|already|wala|bawal)$/.test(back.join(" ")) ? !isWord(after) || /^(?:thanks|please|pls|for)$/.test(at(after)) : true;
      const before = (stop: number, slipping: boolean): Element | undefined => {
        for (let n = Math.min(5, stop); n > 0; n -= 1) {
          const got = oneTerm(stop - n, slipping && n <= 2);
          if (got?.to !== stop) continue;
          // "Hershey's chocolate is out": the brand in front says which.
          return { terms: [got.term], from: stop - n, to: stop };
        }
        return undefined;
      };
      let e = alone ? before(end, false) ?? (back[0] === "free" ? undefined : before(end, true)) : undefined;
      if (e) {
        const type = e.terms[0]?.type;
        let from = e.from;
        taken.push(e);
        while (e) {
          let j = from;
          while (/^(?:,|&|\+|\/|and|or|nor)$/.test(at(j - 1))) j -= 1;
          const wider: Element | undefined = j < from || type === "thing" ? before(j, false) : undefined;
          if (!wider || (j < from && wider.terms[0]?.type !== type)) break;
          taken.push(wider);
          from = wider.from;
          e = wider;
        }
        cut.push([verb ?? from, after]);
        i = after - 1;
        continue;
      }
    }

    const marker = isWord(i) ? FORWARD.find((phrase) => reads(i, phrase)) : undefined;
    if (!marker) continue;
    const ahead = tokens.slice(i, i + 5).map((t) => t.w).join(" ");
    if ((HARMLESS.test(ahead) && !(/^no \d/.test(ahead) && oneTerm(i + 1, false)) && !(at(i + 1) === "on" && oneTerm(i + 2, false))) || at(i - 1) === "why" || (marker[0] === "forget" && /^(?:don['’]?t|not|never)$/.test(at(i - 1))) || (at(i - 1) === "you" && at(i - 2) === "do")) continue;
    let j = i + marker.length;
    while (j < tokens.length && (FILLER.has(at(j)) || /^["“”(:]$/.test(at(j))) && !oneTerm(j, false)) j += 1;
    const first = element(j);
    if (!first) {
      if (!WEAK.has(marker[0] ?? "") && !ORDER_NO.test(at(j))) missed = true;
      continue;
    }
    // Everything the "no" covers: across commas, "and", "or", "&" and "/", until an amount or another sort of thing starts.
    const found: { e: Element; or: boolean; start: number }[] = [{ e: first, or: false, start: i }];
    let pos = first.to;
    for (;;) {
      const join = joinsAt(pos);
      if (!join) break;
      let k = join.to;
      while (FILLER.has(at(k)) && !oneTerm(k, false)) k += 1;
      // "No ketchup, any other sauce" wants the sauce. "No Doritos, need Lay's" wants the Lay's.
      if (!join.or && tokens.slice(join.to, k).some((t) => /^(?:other|need|want|send|include)$/.test(t.w))) break;
      // "No mocha, carton or lavender" names a pack. "No mocha, 2 cartons of milk" starts the next line.
      const named = oneTerm(k, false);
      const pack = named !== undefined && (!isWord(named.to) || joinsAt(named.to) !== undefined);
      if ((!pack && (AMOUNT_WORD.test(at(k)) || WANTED.has(at(k)))) || FORWARD.some((phrase) => phrase[0] !== "but" && reads(k, phrase))) break;
      let e = element(k);
      if (!e) {
        // A name we don't list, inside the same list: "no Lay's, Pringles or Doritos".
        let past = k;
        while (past < tokens.length && isWord(past) && !WANTED.has(at(past)) && !/^(?:and|or|nor)$/.test(at(past)) && past - k < 3) past += 1;
        if (past === k || !joinsAt(past)) break;
        e = { terms: [], from: k, to: past };
      }
      found.push({ e, or: join.or, start: pos });
      pos = e.to;
    }
    const lastOr = found.reduce((most, { or }, n) => (or ? n : most), -1);
    const type = first.terms[0]?.type;
    const near = groups(first);
    let last = 0;
    for (const [n, { e }] of found.entries()) {
      if (n === 0) continue;
      const kind = e.terms[0]?.type;
      const wanted = /^(?:instead|yes|ok|okay|fine|please|only)$/.test(at(e.to));
      const carries = !wanted && (n <= lastOr || (e.terms.length === 0 ? false : kind !== "thing" ? true : type === "thing" ? [...groups(e)].some((g) => near.has(g)) : false));
      // One that isn't on our list says nothing by itself. What follows it decides.
      if (e.terms.length === 0 && !wanted) continue;
      if (!carries) break;
      last = n;
    }
    for (const { e } of found.slice(0, last + 1)) if (e.terms.length > 0) taken.push(e);
    const to = found[last]?.e.to ?? first.to;
    cut.push([i, to]);
    i = to - 1;
  }

  if (taken.length === 0 && !missed) return none;

  let rest = "";
  let done = 0;
  for (const [from, to] of [...cut].sort((a, b) => a[0] - b[0])) {
    const start = tokens[from]?.from ?? 0;
    const end = tokens[to - 1]?.to ?? start;
    rest += `${text.slice(done, Math.max(done, start))}, `;
    done = Math.max(done, end);
  }
  rest += text.slice(done);

  // Each element is a brand and a thing together ("Dial bar soap"), or, when no row is both, each by itself.
  const tests = taken.flatMap(({ terms }) => (terms.length > 1 && !products.some((p) => terms.every((t) => hit(p, t).length > 0)) ? terms.map((t) => [t]) : [terms]));
  const allow = (p: Product): Product | undefined => {
    let kinds = p.kinds;
    for (const terms of tests) {
      const hits = terms.map((t) => hit(p, t));
      if (hits.every((one) => one === "all")) return undefined;
      if (hits.some((one) => one !== "all" && one.length === 0)) continue;
      const gone = new Set(hits.flatMap((one) => (one === "all" ? [] : one)));
      kinds = kinds?.filter((kind) => !gone.has(kind));
      if (kinds?.length === 0) return undefined;
    }
    return kinds === p.kinds ? p : { ...p, kinds };
  };
  const label = ({ terms, from, to }: Element) => {
    const [first] = terms;
    const typed = text.slice(tokens[from]?.from, tokens[to - 1]?.to);
    return terms.length === 1 && first?.label ? first.label : typed;
  };
  return {
    rest,
    left: [...new Set(taken.map(label))],
    unread: missed,
    health: taken.some(({ terms }) => terms.some(forHealth)),
    allow,
  };
}
