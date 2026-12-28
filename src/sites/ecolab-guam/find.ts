import { sounds } from "./accident-words.ts";
import { splitOrder } from "../../kit/order.ts";
import { partsToShow, unsureWords } from "../../kit/plain.ts";
import { PRODUCTS, SHARED_CODE, type Product } from "./data.ts";
import { aboutPaid, brokenRow, byHand, eachNumber, FOR_THE_OFFICE, highTemp, needs, type Need } from "./needs.ts";
import { about as couldMean, FINE, namesLeft, namesOut, ruledOut, tidy } from "./ruled-out.ts";
import { couldBe, danger, inTheWash, reading, type Route } from "./safety.ts";
import { hasSize, sameSize, withoutSize } from "./sizes.ts";
import { corrected, LONG_NAMES, plain, single, spell, tokens, BURNED_ON } from "./spelling.ts";
import { FIRST_NAMES } from "../../kit/diet.ts";
import { REAL_WORDS } from "./real-words.ts";
import { STRIPS, WORDS } from "./words.ts";

/*
 * The search. Each row lists the words that mean it, by hand. What was typed is cut into the longest
 * of those it has, and each thing named finds its rows. It only decides what is shown: what the buyer
 * sends is what they typed (see questions.ts).
 */

const digits = (text: string) => text.replace(/\D/g, "");
const byId = (id: string) => PRODUCTS.find((p) => p.id === id)!;

/* ---------- The words ---------- */

/** Said around a thing, never the thing itself. */
export const AROUND = new Set(
  ("a about actually again ago all also always am an any anybody anyone anything are as ask available back bad badly be been before best better big both brand bring but buy by call came can cant case cheap cheaper check come coming commercial container cost could couple current currently customer daily day deal did different do does doesnt done dont drum each ecolab effective either else even ever every " +
    "few find first found full gal gallon get getting give go goes going good got great guam guy had happen harmon has have havent having heavy hello help here hey hi how id if ill im industrial instead into is isnt it its ive jug just keep kind know last left let lets like list little long look looking lot lots made make making many maybe me might month more morning most much must my " +
    "need needed needs next night not now of off offer office often ok okay old one only onto open option order ordering other our out oz pack pail per piece place please pls possible price pricing product products professional put quick quote ran really recommend refill regular replace replacement restaurant right run running safe safely said same say see sell selling send set several shop should show size some somebody someone something smth sth buenas soon " +
    "sort start still stock stocked stop store stuff such supplies supply supplier sure take tell than thank thanks that thats the their them then there these they thing things think this those though through till today together tomorrow tonight too try trying two type until up urgent us use used using usually very via want wanted wants was way we week well went were weve what whats when where which while who why will within without wont work working works would x yes yesterday yet you your " +
    "asap bottle box carton carry dirty duty guest guests hafa adai kitchen kitchens staffs lb taste tasting smell smells smelly stink stinks white item items cloudy spotty streaky film residue ring mark haze hazy sticky slimy greasy new pit cartridge alcohol drinking lipstick spot washer table log appliance streak").split(" ").map(single),
);
const JOINS = new Set(["and", "or", "plus", "n"]);
/** What comes after these says where it's for, not what it is. */
const FOR = new Set("for in on at near by behind under from around inside with to".split(" "));
/** Fits too many things to go on when nothing else typed is known here. */
const WIDE = new Set("automatic bar blue bowl bucket chemical cleaner cloth concentrate control counter detergent disposable dispenser dish equipment foam foodservice hand hotel hygiene kit liquid machine manual metal paper polish powder problem resort rinse sink soap solid spray staff strip surface system test wash water".split(" "));

const pieces = (text: string) => tokens(text).filter((w) => !["and", "for", "the", "of", "in"].includes(w));
const keyOf = (words: string[]) => [...words].sort().join(" ");

/** How a product is named, short or long. */
const SHORT: Record<string, string[]> = { "oasis-146": ["Oasis 146", "Multi-Quat"], "sink-surface": ["Sink & Surface"], "orange-force": ["Orange Force", "Oasis 137"], "dry-wipe": ["dry wipe"], "blue-towel": ["blue towel"], "bar-glass": ["bar glass detergent"], aquanomic: ["Aquanomic 2.0", "Aquanomic 2.0 Low-Temp"], biocare: ["BioCare", "Aquanomic BioCare"], "solid-power-xl": ["Solid Power"] };
interface Name {
  p: Product;
  says: string;
  /** A kind of thing, like "Dish machines", that several rows can be about. */
  kind?: boolean;
}
const NAMES = new Map<string, Name>();
for (const p of PRODUCTS) {
  for (const says of [...(p.models ?? []), ...(p.names ?? [])]) NAMES.set(keyOf(pieces(says)), { p, says });
  for (const says of [p.name, ...(SHORT[p.id] ?? [])]) NAMES.set(keyOf(pieces(says)), { p, says: p.name, kind: !!p.inAsk });
}

/** Every term, whatever order its words are typed in, and how well it fits each row. */
const TERMS = new Map<string, Map<string, number>>();
for (const [id, { is, also = [] }] of [...PRODUCTS.map((p) => [p.id, WORDS[p.id]!] as const), ["strips", STRIPS] as const]) {
  for (const [terms, worth] of [[also, 3], [is, 10]] as const) {
    for (const term of terms) {
      const key = keyOf(pieces(term));
      if (!key || (NAMES.has(key) && !NAMES.get(key)!.kind)) continue;
      if (!TERMS.has(key)) TERMS.set(key, new Map());
      TERMS.get(key)!.set(id, worth);
    }
  }
}
for (const [key, { p, kind }] of NAMES) if (!kind || !TERMS.has(key)) TERMS.set(key, new Map([[p.id, 20]]));
/** "ultrasan", "solidpowerxl", "es2000ht": run together. */
const RUN_ON = new Map([...NAMES.keys(), ...TERMS.keys()].filter((k) => k.includes(" ")).map((k) => [k, k]));
for (const { p } of NAMES.values()) for (const says of [p.name, ...(p.names ?? []), ...(p.models ?? []), ...(SHORT[p.id] ?? [])]) RUN_ON.set(pieces(says).join(""), keyOf(pieces(says)));
const KNOWN = new Set([...TERMS.keys()].flatMap((k) => k.split(" ")));

/* ---------- Finding ---------- */

interface Span {
  key: string;
  rows: Map<string, number>;
  /** Nothing vague about it. */
  strong: boolean;
  /** After "for" or "in": where it's going. */
  place: boolean;
}

/** With a machine's model, these are what goes in it: "ES-4000 detergent". */
const GOES_IN = new Set(["detergent", "soap", "rinse", "additive", "delimer", "presoak"]);

/** Nothing listed says it's for any of these, so nothing is suggested for them. */
const USE = String.raw`(?:(?:drinking|well|tap|potable|rain|city) ?water|water (?:tanks?|coolers?|jugs?)|cisterns?|(?:swimming )?pools?(?! (?:towels?|side|bars?|decks?|chairs?|areas?|guy|tables?|linens?))|hot tubs?(?! decks?)|jacuzzis?|vegetables?|veggies|veggie|fruits?|produce|lettuce|salads?(?! bars?)|(?:raw )?(?:meats?|chicken|poultry|fish)|skin|wounds?|faces?|dogs?|cats?|pets?|pupp(?:y|ies)|kennels?|fish tanks?|aquariums?|livestock)\b(?! (?:boards?|prep|stations?|counters?|tables?|rooms?|slicers?|cases?|bars?|fat|grease|juice|blood|shields?|friendly|area|fryers?|cooler|market))`;
const NOT_FOR = new RegExp(String.raw`\b(?:sanitizer|disinfect\w*|bleach|chlorine|clorox|quat|oasis(?: 146)?|ultrasan|sink (?:and )?surface|cleaner|clean(?:ing)?|wash|shampoo|soap)\b (?:(?!hand\b)\w+ ){0,3}?(?:for|in|on|to|into|of) (?:\w+ ){0,2}?${USE}|\b${USE} (?:water )?(?:sanitizer|disinfect\w*|cleaner|bleach|chlorine|wash|shampoo|soap)\b`);
/** The same for a person, a child's things, what goes in a mouth or an eye, and care that isn't a kitchen's. */
const ON_A_PERSON = new RegExp(
  String.raw`\b(?:sanitizer|disinfect\w*|bleach|chlorine|clorox|quat|oasis(?: 146)?|ultrasan|sink (?:and )?surface|degreaser|cleaner)\b (?:(?!hand\b)\w+ ){0,3}?for (?:(?:the|my|our|your|his|her|a|an|some|cleaning|washing|sanitizer|treating) )*` +
    String.raw`(?:drinks?$|drinking(?! (?:glass\w*|fountains?|cups?|straws?))|(?:well|water|ice|food|air|cuts?|body)$|bab(?:y|ys|ies)|infants?|newborns?|kids?|child|children|toddlers?|mouth|teeth|gums|hair|feet|foot|eyes?|ears?|nose|contact lens(?:es)?|contacts$|dentures?|retainers?|mouth ?guards?|(?:face )?masks?|cpap|humidifiers?|nebulizers?|medical|surgical|dental|tattoo\w*|needles?|plants|garden\w*)\b(?! (?:tables?|chairs?|high|seats?|menus?|areas?|rooms?|restrooms?|bathrooms?|sections?|clubs?|salons?|shops?|nets?|dryers?|schools?|clinics?|offices?|level|showers?|(?:\w+ )?(?:teams?|part(?:y|ies)|birthdays?|class(?:es)?|events?|camps?|leagues?)|dining|play\w*|day ?cares?|parks?|museums?|corners?|meals?|cent(?:er|re)s?))`,
);
/** "Sanitizer for", "bleach for my", "quat for drin": what it's for isn't finished, and it could be one of those. */
const UNSAID_USE = /\bfor(?: (?:the|my|our|your|his|her|their|a|an|some))*(?: (?:th?|m|o|ou|yo?|you))?\s*$/i;
const COULD_BECOME = "drinking water well skin hands face body baby babies infant bottles pets dogs cats fish aquarium pool vegetables veggies fruit produce lettuce meat chicken food mouth teeth hair eyes kids children toddler wounds cuts contact dentures humidifier medical surgical plants silver ice".split(" ");
export function unfinishedUse(query: string): boolean {
  if (/^\W*(?:whats?|which|who|where|how)\b/i.test(query) || !/\b(?:sani\w*|disinf\w*|bleach|chlor\w*|quat\w*|oasis|ultra ?san|cleaner|degreaser|sink (?:and|&) surface)\b/i.test(query)) return false;
  if (UNSAID_USE.test(query)) return !/\b(?:looking|go(?:es)?|going|asking|what|price|cost) for\s*$/i.test(query);
  const last = /\bfor (?:(?:the|my|our|your|his|her|their|a|an|some|cleaning|washing|sanitizing|drinking) )*([a-z]{1,9})$/i.exec(query)?.[1]?.toLowerCase();
  return !!last && !OURS.has(last) && !/^(?:me|us|him|them|it|now|his|her)$/.test(last) && COULD_BECOME.some((w) => w.startsWith(last) && w !== last);
}
const forSomebody = (part: string) => ON_A_PERSON.test(reading(part)) && !/\bhand (?:soap|sanitizer|wash|care)\b/.test(reading(part));
const notFor = (part: string) => {
  const said = reading(part);
  if (forSomebody(part)) return true;
  return NOT_FOR.test(said) && !/\bhand (?:soap|sanitizer|wash)|\bfilt|\bfoam\b/.test(said);
};

/** One part of a request, cut into the longest terms it has. */
function cut(part: string): { spans: Span[]; strange: string[] } {
  let place = false;
  const words: { w: string; place: boolean }[] = [];
  for (const w of tokens(corrected(part))) {
    if (JOINS.has(w)) continue;
    if (FOR.has(w) && !KNOWN.has(w)) place = words.length > 0;
    else if (KNOWN.has(w) || !AROUND.has(w)) words.push({ w, place });
  }
  const whole = RUN_ON.get(words.map(({ w }) => w).join(""));
  if (whole && !TERMS.has(keyOf(words.map(({ w }) => w)))) return { spans: [{ key: whole, rows: TERMS.get(whole)!, strong: true, place: false }], strange: [] };

  const spans: (Span & { at: number })[] = [];
  const used = words.map(() => false);
  for (let size = Math.min(7, words.length); size > 0; size -= 1) {
    for (let at = 0; at + size <= words.length; at += 1) {
      if (used.slice(at, at + size).includes(true)) continue;
      const run = words.slice(at, at + size);
      const key = keyOf(run.map(({ w }) => w));
      const model = (run.every((r) => r.place) || words.some(({ w }) => GOES_IN.has(w))) && NAMES.get(key)?.p.models?.includes(NAMES.get(key)!.says);
      // "Detergent for the ES-4000" is detergent for a dish machine.
      const rows = TERMS.get(model ? "dish machine" : key) ?? (size === 1 && RUN_ON.has(key) ? TERMS.get(RUN_ON.get(key)!) : undefined);
      if (!rows) continue;
      used.fill(true, at, at + size);
      spans.push({ key, rows, at, strong: size > 1 || (!WIDE.has(key) && Math.max(...rows.values()) > 3), place: run.every((r) => r.place) });
    }
  }
  return { spans: spans.sort((a, b) => a.at - b.at), strange: words.filter((_, i) => !used[i]).map(({ w }) => w).filter((w) => !AROUND.has(w)) };
}

type Group = Map<string, number>;
const both = (a: Group, b: Map<string, number>, size: number) => new Map([...a].flatMap(([id, score]) => (b.has(id) ? [[id, score + b.get(id)! * size] as const] : [])));

/** Only the strips in common is nothing in common: every sanitizer has a strip. */
const alike = (a: Group, b: Map<string, number>, size: number) => {
  const shared = both(a, b, size);
  return shared.size > 1 || (shared.size === 1 && (!shared.has("strips") || a.get("strips")! >= 10 || b.get("strips")! >= 10));
};

/** The rows for one part: each thing named, narrowed by whatever else is said about it. */
function partRows({ spans, strange }: ReturnType<typeof cut>): Group[] {
  const named = spans.filter((s) => !s.place);
  const main = named.some((s) => s.strong) || strange.length === 0 ? named : [];
  let groups: { rows: Group; strong: boolean }[] = [];
  for (const s of main.length > 0 ? main : spans) {
    const size = s.key.split(" ").length;
    const near = groups.find((g) => alike(g.rows, s.rows, size));
    if (near) {
      near.rows = both(near.rows, s.rows, size);
      near.strong ||= s.strong;
    } else groups.push({ rows: new Map([...s.rows].map(([id, worth]) => [id, worth * size])), strong: s.strong });
  }
  // "Chemical for the third sink" is about the sink.
  const going = spans.filter((s) => s.place && s.strong);
  if (going.length > 0 && !groups.some((g) => g.strong || going.some((s) => both(g.rows, s.rows, 1).size > 0))) groups = going.map((s) => ({ rows: new Map(s.rows), strong: true }));
  if (groups.some((g) => g.strong)) groups = groups.filter((g) => g.strong);
  else if (strange.length > 0) return [];
  for (const s of main.length > 0 ? spans.filter((x) => x.place) : []) {
    for (const g of groups) {
      const narrower = both(g.rows, s.rows, s.key.split(" ").length);
      if (narrower.size > 0) g.rows = narrower;
    }
  }
  // "Sanitizer" alone lists everything called that. With more to go on, the weaker ones drop out.
  if (spans.length > 1 || strange.length > 0) {
    for (const g of groups) {
      const best = Math.max(...g.rows.values());
      g.rows = new Map([...g.rows].filter(([, score]) => score >= best / 2));
    }
  }
  const best = (g: { rows: Group }) => Math.max(...g.rows.values());
  return groups.sort((a, b) => best(b) - best(a)).map((g) => g.rows);
}

/** "Chlorine or quat", "is chlorine cheaper than quat" and "add bleach to my order of degreaser" name two things. */
const between = (text: string) =>
  text
    .replace(/\s+(?:or|vs\.?|versus|(?<=\b(?:cheaper|better|stronger|safer|different|more|same)\s+)(?:than|as))\s+(?!(?:so|not|something|what|low|high|a|the|is|are|it)\b)/gi, ", ")
    // "Rinse aid with my bleach order", "add oasis to our usual ultra san order".
    .replace(/\s+(?:with|to|on)\s+(?:my|our|the)\s+(?:next\s+|last\s+|monthly\s+|usual\s+|regular\s+)?(?=[^,;.\n]{3,30}\sorder\b)/gi, ", ")
    .replace(/\s+to\s+(?:my|our|the|that|this)\s+(?:next\s+|last\s+|monthly\s+|usual\s+)?order(?:\s+of)?\s+/gi, ", ");
/** "Sanitizer with hand soap", when it's shopping. */
const alongWith = (text: string) => (/\b(?:buy|need|order|price|want|quote|get|send)\b/i.test(text) ? text.replace(/\s+with\s+(?=(?:hand soap|dish soap|bleach|chlorine|quat|sanitizer|degreaser|detergent|delimer|rinse|towels?|wipes|test|strips))/gi, ", ") : text);

/** A whole order, one item at a time. Names with an "and" in them aren't two things. */
export const parts = (text: string) =>
  splitOrder(alongWith(between(eachNumber(text.replace(/\b(oasis)\s+(?=1(?:46|37)\b)/gi, "$1").replace(/\s+(?:compared (?:to|with)|versus|vs\.?)\s+/gi, " and ").replace(/(?<=\d)\+(?=\p{L})/gu, " + ")))).replace(/\b(sink|pots?|spray) (?:&|and|n) (surface|pans?|wipe)\b/gi, "$1 $2").replace(/(?<=\s)n(?=\s)/gi, "and"), { names: PRODUCTS.map((p) => p.name) })
    // Kept in one piece while it was cut, so "2 oasis 146" doesn't come apart at the 146.
    .map((part) => part.replace(/\boasis(?=1(?:46|37)\b)/gi, "$& "));

/** "3 cases of", "20 ctn", "2 boxes", "x3": how many, which is the buyer's to say. */
const COUNT =
  /(?<![\p{L}\p{N}.,/-])(?:\d{1,4}|a|an|one|two|three|four|five|six|seven|eight|nine|ten|half an?)\s?(?:cases?|cs|ctns?|cartons?|box(?:es)?|bx|ea|each|pcs|pieces?|packs?|pks?|pails?|buckets?|drums?|jugs?|bottles?|rolls?|dozens?|dz|doz)(?:\s+of)?(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])x\s?\d{1,3}(?![\p{L}\p{N}])|^\s*\d{1,3}\s*x?\s+(?=\p{L}{3})(?!(?:comp|bay|basin|sink|rack|door|tank|gal|inch|liter)\p{L}*)/giu;

/** One item of the request: the codes in it, and the rows its words find. */
function readPart(part: string) {
  const code = findCodes(part);
  const words = cut(code.rest.replace(COUNT, " "));
  return { part, code, words, groups: notFor(part) ? [] : partRows(words), notFor: notFor(part) };
}
type Part = ReturnType<typeof readPart>;

/** Set aside for tables, buckets and mops, where Ultra San isn't used. Another item in the order keeps it. */
const BY_HAND_OUT = new Set(["ultra-san"]);

function search(read: Part[], text: string): string[] {
  const groups = read.flatMap((r) => r.groups);
  for (const r of read) {
    const said = reading(r.part);
    const named = r.words.spans.some((s) => (s.rows.get("ultra-san") ?? 0) >= 20);
    // Their labels say nothing about laundry.
    if (!named && /\b(?:laundry|linens?|bed ?sheets?|bath towels?)\b/.test(said)) if (r.groups.some((g) => [...g.keys()].some((id) => byId(id)?.pad === "laundry"))) for (const g of r.groups) for (const id of g.keys()) if (OFF_SKIN.has(id) || byId(id)?.pad === "dish-machine") g.delete(id);
    // "Bar sink detergent" isn't a sanitizer.
    if (!named && /\b(?:detergent|dish soap)\b/.test(said) && !/\b(?:sanitizer|bleach\w*|chlorin\w*|clorox|quats?|quaternary|disinfect\w*|destainer|oasis|surface)\b/.test(said)) for (const g of r.groups) for (const id of OFF_SKIN) g.delete(id);
    if (!named && (byHand(said) || highTemp(said) || /\bsilver(?! ?fish)/.test(said))) for (const g of r.groups) if (g.size > 1 || !/\b(?:bleach|chlorine|clorox)\b/.test(said)) for (const id of BY_HAND_OUT) g.delete(id);
  }
  // "Sanitizer, quat only": the one kind they want narrows the rest of the request, whatever the punctuation.
  for (const o of read) {
    if (read.length < 2 || !/\b(?:only|strictly)\b|^\s*just\b(?! (?:need|want|order|send|get|a|an|the|\d))/i.test(o.part)) continue;
    for (const r of read) {
      if (r === o) continue;
      for (const g of r.groups) {
        const fit = [...g.keys()].filter((id) => id !== "strips" && o.groups.some((x) => x.has(id)));
        if (fit.length > 0) for (const id of g.keys()) if (!fit.includes(id)) g.delete(id);
      }
    }
    const others = new Set(read.filter((r) => r !== o).flatMap((r) => r.groups.flatMap((g) => [...g.keys()])).filter((id) => id !== "strips"));
    for (const g of o.groups) if ([...g.keys()].some((id) => others.has(id))) for (const id of g.keys()) if (!others.has(id)) g.delete(id);
  }
  const order = [...PRODUCTS.map((p) => p.id), "strips"];
  // "Bleach" goes with a test strip. It isn't one.
  for (const g of groups) if ((g.get("strips") ?? 0) < 10) g.delete("strips");
  // "Is the ES-2000 high temp or low temp" is about the ES-2000 all the way through. The next item in an order isn't.
  for (const r of read) {
    const named = r.groups.find((g) => Math.max(...g.values()) >= 20);
    for (const g of r.groups) if (named && g !== named && [...g.keys()].some((id) => named.has(id))) for (const id of g.keys()) if (!named.has(id)) g.delete(id);
  }
  const ids = groups.flatMap((g) => [...g].sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0])).map(([id]) => id));
  if (ids.length > 0) return [...new Set(ids)];
  // Still typing: "oas", "pest eli".
  const start = plain(text);
  if (start.length < 3 || start.length > 40 || AROUND.has(start) || FOR.has(start) || NOT_A_START.has(start)) return [];
  return PRODUCTS.filter((p) => [p.name, ...(p.names ?? []), ...(p.models ?? []), ...WORDS[p.id]!.is].some((t) => plain(t).startsWith(start))).map((p) => p.id);
}
/** Whole words of their own that only start like something here. */
const NOT_A_START = new Set("man mix mixed line large high hard cut war wait train soft speed count cloud single touch term bath bed bee blue can car deli dip drain dry egg fab food fruit gas hot kit low mac metal mini multi pant pep pool guest beach ramen rest rin san sheet sing small spa spot sun tow wash wet".split(" "));

/** Every whole order code and EPA number in the text, and what is left without them. */
function findCodes(query: string) {
  const rows: Product[] = [];
  let rest = query;
  const take = (code: RegExp, found: Product[]) => {
    if (!code.test(rest)) return;
    rest = rest.replace(code, " ");
    rows.push(...found);
  };
  for (const p of PRODUCTS) {
    const reg = p.reg && /(\d+)-(\d+)$/.exec(p.reg);
    if (reg) take(new RegExp(String.raw`(?:\bepa\W*)?(?:\breg\w*\W*)?(?:\bno\W*)?(?<![\d-])${reg[1]}[\s-]?${reg[2]}(?![\d]|-\d)`, "i"), [p]);
  }
  for (const code of CODES.keys()) take(new RegExp(String.raw`#?(?<![\d-])${[...code].join("[\\s-]?")}(?![\d]|-\d)`), CODES.get(code)!);
  // The rest of the long numbers, except phone numbers, dates and the postal code.
  const unknown = (rest.replace(/\(?\b671\)?[\s.-]*\d{3}[\s.-]?\d{4}\b|\b\d{3}-\d{4}\b|\b(?:19|20)\d\d-\d{1,2}-\d{1,2}\b|\b969\d\d\b|\b1?-?800-\d{3}-\d{4}\b/g, " ").match(/(?<![\d.-])(?:\d{5,}(?:-\d+)*|\d{3,}(?:-\d+)+)(?![\d])/g) ?? []) as string[];
  return { rows: [...new Set(rows)], unknown, rest: rest.replace(/#/g, " ").replace(/[^\S\n]+/g, " ").trim() };
}
const CODES = new Map<string, Product[]>([[SHARED_CODE.code, SHARED_CODE.items.map((i) => byId(i.id))]]);
for (const p of PRODUCTS) for (const { code } of p.packs ?? []) if (code && code !== SHARED_CODE.code) CODES.set(digits(code), [p]);

/** The things named outright, whatever else was typed. */
export function namedIn(text: string): Name[] {
  const { rest, rows } = findCodes(text);
  const found: Name[] = rows.map((p) => ({ p, says: p.name }));
  for (const part of parts(rest)) for (const { key } of cut(part).spans) if (NAMES.has(key) && !NAMES.get(key)!.kind) found.push(NAMES.get(key)!);
  return found.filter((a, i) => found.findIndex((b) => b.says === a.says) === i);
}

export interface Found {
  asked: string;
  rows: Product[];
  /** The test strips answer, which isn't a product. */
  strips: boolean;
  /** What to say first. */
  needs: Need[];
  /** For someone hurt: how it reached them, when they said. */
  routes: Route[];
  /** Codes of the packs they said no to, which aren't shown on their row. */
  without: Set<string>;
  /** The items they said no to, so no advice names one. */
  refused: Set<string>;
  /** Every dish machine sanitizer here is a chlorine product, and they said no chlorine. */
  chlorine?: boolean;
  /** What they said no to that no row says either way, as typed: "spray". */
  cant: string[];
  /** Things they said no to that aren't here anyway, as typed. */
  notHere: string[];
  /** Products that are both what they asked for and what they said no to. */
  both: Product[];
  /** Goods we don't list, when nothing they asked for is here. */
  none: string[];
  /** "Everything except laundry": every other row is here. */
  others: boolean;
  /** It's for hands or skin, so nothing for a counter or a dish is here. */
  skin: boolean;
  /** They named what it's for, and it isn't something the product is listed for. See uses.ts. */
  offUse?: true;
  /** What to say about that. */
  instead?: string;
  /** Names inside a row that they said no to: "Scout", on a row that's still here or that went for it. */
  leftNames: string[];
  /** Rows whose page doesn't say if they're solid or liquid, when they said no to one of those. */
  apart: Product[];
  /** Left out by a no, and nothing to do with what they asked for: Ultra San, on "laundry, no liquid". */
  aside: Set<string>;
  /** They said no softener, and the laundry programs have it. */
  softener: boolean;
  /** The names inside a row that the words were about, by the row's id. */
  inside: Map<string, string[]>;
  /** Every row was typed by its name, model or code, whatever else was said. */
  exact: boolean;
  /** The code printed for two things was typed. */
  shared: boolean;
  /** Codes that aren't on this page, as typed. */
  unknown: string[];
  /** Items in the request that found nothing, as typed, when others did. */
  also: string[];
  /** They said no to something the search couldn't read, so nothing is listed. */
  unread: boolean;
  /** When it's unread or unsure: what the items that read plainly on their own matched, for when they ask to see it. */
  maybe: Product[];
  /** The same, for the test strips. */
  maybeStrips: boolean;
  /** Words that aren't plain searching or ordering, beside something that matched. Any of them could turn the sentence around. */
  unsure: string[];
  /** Every word typed is accounted for. */
  understood: boolean;
  /** "What do you sell?": the whole list, with a way to ask above it. */
  all: boolean;
}

/** The only words that can go by without changing the request. */
const PLAIN = new Set("a an the do does you u have got carry sell any some please pls i we need want can could get buy me us of hi hello and or for yall are r your ur out send".split(" "));
/** Asking what it costs is asking about the item. */
const PRICED = /\b(?:what(?:['’]?s| is) the )?(?:prices?|cost)\s+(?:of|for|on)\b|\bhow much (?:is|are|for|does)\b(?=.*?)(?:\s+(?:the|a))?|\b(?:price|cost)\s*\??\s*$/gi;
/** Who, when and where. An order says these too, and they aren't something to look for. */
const AROUND_AN_ORDER = new Set(
  ("po ref account attn chef manager monday tuesday wednesday thursday friday saturday sunday mon tue wed thu fri sat sun weekend january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec am pm noon morning afternoon " +
    "tumon tamuning dededo yigo hagatna agana barrigada mangilao yona talofofo inarajan merizo umatac agat piti asan sinajana ordot chalan pago mongmong toto maite saipan tinian rota deliver delivery pickup ship drop leave back door gate loading dock call text email").split(" ").map(single),
);
/** "Maria at the Fern Cafe": who's asking. */
const PLACE = String.raw`(?:cafe|café|restaurant|hotel|grill|bakery|diner|resort|deli|catering|bistro|pizzeria|lounge|pub|inn|school|church|salon|spa|clinic|hospital|market|store|shop|kitchen|bar)`;
const NOBODY = String.raw`(?!(?:we|i|you|they|he|she|it|our|my|no|not|dont|the|a|an|for|to|in|on|and|or|with|without|need|needs|want|send)\b)`;
const FROM_A_PLACE = new RegExp(String.raw`(^|[.,;!\n]\s*|\b(?:from|at|is|for)\s+)(?:the\s+)?(?:${NOBODY}[\p{L}'’&-]+\s+){1,3}${PLACE}\b(?! (?:glass|mats?|towels?|soap|cleaner|supplies|sinks?|was|were|is|are|had|has|ran|said|told|uses?)\b)`, "giu");
const WHO_ASKS = new RegExp(String.raw`^(?:(?:hi|hello|hey|this is|its|it's|im|i'm)\W+)*(?:${NOBODY}[\p{L}'’&-]+\s+){0,2}(?:from|at|with)\s+(?:the\s+)?(?:${NOBODY}[\p{L}'’&-]+\s+){0,3}${PLACE}\W*(?:here|in \w+)?\W*$`, "iu");
/** "Is there no bleach in Oasis 146?" */
const WHATS_IN = /\b(?:is|are|isnt|arent) there (?:no |any |some )?(?:\w+ ){1,2}in (?:the |your )?(?:ultrasan|oasis|sink|orange|smartpower|solid|lime|hand)\b/;
const nothingToFind = ({ part, code }: Part) =>
  WHO_ASKS.test(part.trim()) || /^(?:(?:hot|warm|cold|tap) )?water\W*$/i.test(part.trim()) ||
  (code.rows.length === 0 && code.unknown.length > 0) || (!/[^\p{Script=Latin}\p{N}\p{P}\p{S}\s]/u.test(part) && tokens(code.rest.replace(COUNT, " ")).every((w) => AROUND.has(w) || FOR.has(w) || PLAIN.has(w) || AROUND_AN_ORDER.has(w) || /^\d+$/.test(w))) || needs(part).length > 0;
/** The item as it was typed, without the amount. A long one is only the start of it: the whole of it is in the question. */
const short = (part: string) => {
  const says = part.replace(COUNT, " ").replace(/\s+/g, " ").replace(/^[\s,.;:-]+|[\s,.;:!?-]+$/g, "") || part;
  return says.length > 40 ? `${says.slice(0, 40).replace(/\s\S*$/, "")}…` : says;
};

/** Only the goods: "Need eye-level wall chart" is a wall chart, and a day, a place or a thank you isn't anything to find. */
const goods = (part: string) =>
  /^(?:not|no|without)\b/i.test(part) ? "" : itself(part
    .replace(/^(?:(?:hi|hello|hey|hafa adai|buenas|good (?:morning|afternoon|evening|day)|please|pls|also|and|i|we|you|u|need|want|get|some|a|an|the|order|send|looking|for|do|have|got|sell|carry|can|could|would|like|to|any|our|my|us|me|1|one)\b[\s,!.]*)+(?=\S)/i, "")
    .replace(/\s+(?:for|to|by|on|in|at)\s+(?:(?:the|our|my)\s+)?(?:tumon|tamuning|dededo|yigo|hagatna|agana|barrigada|mangilao|yona|talofofo|inarajan|merizo|umatac|agat|piti|asan|sinajana|ordot|harmon|guam|saipan|tinian|rota|today|tomorrow|tonight|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b.*$/i, "")
    .replace(/^(?:thanks?(?: you)?|thx|salamat|si yu'?us ma'?[aå]se)\b.*$/i, "")
    .replace(/^\d+ (?:rooms|seats|tables|units|beds|people|guests|covers)$/i, "")
    .replace(/^(?:\d+ of (?:em|them|those|these)|(?:and )?(?:nothing|not?thing|no one) else|thats (?:it|all))\b.*$/i, "")
    .replace(/^(?:(?:good )?morning\W+)?\p{Lu}\p{L}+ here\b.*$/u, "")
    .replace(/^(?:something|anything|stuff) (?:for|to clean) (?:the |our |my )?/i, "")
    .trim()
    .replace(/^["'“‘(](.+)["'”’)]$/, "$1"));
/** Something being said isn't something to buy: "we go through it fast", "storage is tight". */
const SAYING = /\b(?:i|im|ive|we|were|you|he|she|they|it|its|is|are|was|be|do|does|did|can|will|if|that|this|what|whats|which|who|how|when|why|has|had|have|got|goes|go|went|runs?|ran|takes?|keeps?|leaves?|left|need|needs|want|wants|said|says|never|always|already|so|lol|haha|same|coming|mix|mixed|match|mad|moving|ate|opened|opening|wondering|hoping|thinking|hurry|asap|sure|sorry|ideas?|question|questions|combined|together|spill|spilled)\b/i;
const itself = (said: string) => (SAYING.test(said.replace(/['’]/g, "")) || said.split(/\s+/).length > 6 || tokens(said).every((w) => AROUND.has(w) || FOR.has(w) || PLAIN.has(w) || /^\d+$/.test(w)) || /^(?:fresh|unopened|low suds|asap)$/i.test(said) ? "" : said);

/** Parts of the request that found nothing, as typed. */
const missed = (read: Part[]) => [...new Set(read.filter((r) => r.groups.every((g) => g.size === 0) && r.code.rows.length === 0 && !nothingToFind(r)).map((r) => short(r.part)))];
/** Each answers with the products that fit. */
const ADVICE = new Set<Need>(["silver", "heat", "counter", "sink"]);
/** "Bleach, 10 cases": how many, after it. */
const BY_TEN = /\b\d{1,3}\s*(?:x\b|cases?|cs|box(?:es)?|pails?|bottles?|jugs?|packs?)\b/i;
const ANSWERED_FIRST = new Set<Need>(["jobs", "hours", "address", "contact"]);
/** What they want clean is hands or skin, theirs or somebody's. Not "gentle on hands", "by hand" or "hand dishwashing". */
const BODY = String.raw`(?:skin|hands?|fingers?|fingernails|nails|arms?|forearms?|faces?|necks?|legs?|feet|body|hair)`;
const ON_SKIN = [
  new RegExp(String.raw`\b(?:off|from|out of|under|wash|washing|clean|cleans|cleaning|scrub|scrubbing|degrease|degreasing) (?:of )?(?:(?:the|my|our|your|his|her|their|your|cooks?|chefs?|workers?|staff|employees?|mechanics?|someones|peoples?|dirty|greasy|oily|sticky) )*${BODY}\b(?! (?:soaps?|sanitizer|towels?|care|dish\w*|wash\w*|wip\w*|dryers?|lotion|held|tools?|rails?))`),
  new RegExp(String.raw`\b(?:hands?|skin|face|body) (?:cleaners?|cleansers?|degreasers?|scrubs?|cleaning)\b`),
  new RegExp(String.raw`\b(?:dirty|greasy|oily|sticky|stained|grimy) (?:${BODY})\b(?! (?:tools?|rails?|dryers?))`),
  new RegExp(String.raw`\b(?:cleaners?|degreasers?|remover|something|anything|soap|products?|wash) (?:\w+ ){0,3}(?:for|on) (?:(?:the|my|our|your|his|her|their|cooks?|chefs?|workers?|staff|employees?|mechanics?|dirty|greasy|oily) )*(?:skin|hands?|face|body)\b(?! (?:soaps?|sanitizer|towels?|care|dish\w*|wash\w*|wip\w*|dryers?|lotion|held|tools?|rails?))`),
];
const onSkin = (text: string) => {
  const said = text.replace(/\b(?:gentle|safe|soft|good|easy|kind|ok|okay|mild|harsh|rough|tough|hard|bad) (?:enough )?(?:on|for|to) (?:\w+ )?(?:hands?|skin)\b|\b(?:by|on|off|second) hand\b|\bhand (?:dish\w*|wash\w* (?:dishes|pots|pans|glass\w*))\b|\b(?:sensitive|dry) (?:skin|hands)\b|\bhand ?prints?\b/g, " ");
  return ON_SKIN.some((words) => words.test(said));
};
/** For counters, floors, machines, dishes and laundry. */
const CLEANS_THINGS = new Set(["ultra-san", "oasis-146", "sink-surface", "orange-force", "stainless", "floor-care", "restrooms", "smartpower", "solid-power-xl", "solid-brilliance", "hand-dishwashing", "dishmachines", "bar-glass", "aquanomic", "biocare", "stainblaster", "dry-wipe", "blue-towel"]);
const OFF_SKIN = new Set(["ultra-san", "oasis-146", "sink-surface"]);

/* ---------- When it may have been read wrong ---------- */

/** On our rows or in our search words, and able to turn a sentence around all the same. */
const COULD_TURN = new Set("against away back barrier bring brings change cutting dont easily fix free hold holds leave leaves less never no not off out problem remove saving take takes toxic wait waits way whether work works".split(" "));
/**
 * Our own words: names, search words, what the rows say, and what goes on around a sink, a dish machine, a
 * laundry or a pest call. None of these can turn a sentence around, so there's no "go", "still", "used" or "bad".
 */
const OURS = new Set([
  ...[...PRODUCTS.flatMap((p) => [p.name, ...(p.names ?? []), ...(p.models ?? []), p.what ?? "", ...WORDS[p.id]!.is, ...(WORDS[p.id]!.also ?? [])]), ...STRIPS.is, ...(STRIPS.also ?? [])]
    .flatMap((says) => [...plain(says).split(" "), ...tokens(corrected(says))])
    .filter((w) => !COULD_TURN.has(w)),
  ...("something smart epa reg solution pit poison poisoning german cartridge silverware flatware bay comp compartment storeroom storage hood hoods vent vents exhaust oven stove fryer makeup lipstick blood rust berry berries tablecloth tablecloths uniform uniforms linen linens inspection dilute dilution ratio dose bait maker parts hose gasket log burnt soak soaking msds sds safety data daga wall mounted marble tile grout " +
    "gm gn omg btw fyi lmk idk tho tbh ok k hmm um oh ah wow so chance chances luck candle candles loading private handle handles covers cover prob smthing pantry dude bro sis bruh fam yall smth sth folks buddy friend friends uncle " +
    "wheres hows whos whens thats theres heres whats lets somehow kinda sorta gonna gotta wanna prolly maybe honestly basically literally seriously super pretty totally definitely especially mostly mainly almost nearly about roughly currently recently lately finally newly right now asap soonish later tonight weekdays weekday weeknight noon lunchtime " +
    "busy crowded messy stubborn tough heavy light heavyduty thick tiny huge giant bulk backup emergency urgent important necessary required require requires requirement requirements legal approved approval certified license licensed registered compliant code codes violation score grade grades passing visit " +
    "sauce spaghetti rice noodles seafood chicken beef pork fish kelaguen soot ash smoke smoky ice icecream espresso boba matcha smoothie juice bar wine beer lipstick crayon marker pen pencil glue tape sticker stickers residue wallpaper bandage " +
    "truck van pickup dock forklift pallet pallets shelf storage closet basement attic upstairs downstairs corner nearby close closest nearest near walking drive driving parking map directions address suite unit floor level gate hangar pier wharf " +
    "job jobs shift crew worker workers dishwashers dishies prep line cook server host hostess maid maids housekeeper housekeepers janitor janitors custodian custodians cleaner cleaners tenant tenants landlord landlady neighbor renter renters customer supervisor foreman receptionist accountant bookkeeper purchaser purchasing procurement purchases " +
    "email mail text texting whatsapp messenger message messages voicemail phone calling called calls reply respond response follow following followup talk talking chat meet meeting visit receipt receipts invoice statement balance account tax taxes gst exempt deposit payment payments paid pay card venmo paypal zelle " +
    "tarnish tarnished teach yesterday washable shiny slick eco friendly ecofriendly biodegradable expiring loyalty fuzz unscented hazmat program web page sparkly coupon coupons link links website hii heyy hiii jaja engine rust pic picture pictures photo tuesday name names yo lol haha hehe hey boba checking opened opening hosting she he her his him sippy install mopping painted sign signs mechanic mechanics pastry pastries lasagna memorial cma jackson champion ads insinger noble meiko winterhalter okay door doors motor motors elevator approach spot spots spotting mark marks shine finish wax stripper trap tab tabs tablet tablets espresso hardness prep formulated printed automatic disinfecting temperature temp brush dropping droppings live eucalyptus gentle sensitive face shield shields spill mat mats compare pump pumps hobart fixes repair repairs service pine sol grey gray strip strips ring rings teststrips scales table washer carpet replacement " +
    "spotty streaky cloudy greasy grimy sticky slippery dirty dusty stinky smelly rusty moldy mildew mold soap scum scuff scuffs mark limescale calcium buildup build fingerprint fingerprints handprint handprints crumbs residue film algae slime gunk " +
    "demo demos trial training inspector permit license apartment apartments condo condos building buildings garage patio hallway hall stairs elevator lanai gazebo barracks dorm dorms airport plane bus buses van vans car cars golf course villa villas airbnb rental rentals nursing nurse dental dentist gas station factory plant site jobsite yard garden outdoor outdoors indoor indoors " +
    "basket baskets blender blenders mixer mixers grill grills griddle griddles hotplate wok woks pan pans pot pots skillet sheetpan sheetpans keg kegs tap taps faucet faucets pipe pipes toilet toilets urinal urinals tub tubs shower showers mirror mirrors window windows wall walls ceiling floor floors counter counters countertop countertops shelf shelves cabinet cabinets drawer drawers chair chairs seat seats booth booths highchair highchairs menu tabletop tabletops steamer kettle carafe carafes mug mugs pitcher pitchers wineglass wineglasses stemware goblet goblets tumbler tumblers chopsticks ware dishware glassware cookware bakeware smallwares slicer slicers scoop scoops tong tongs ladle rack racks conveyor undercounter hood door single tank flight pass thru passthrough " +
    "sheet sheets pillowcase pillowcases blanket blankets comforter curtain curtains robe robes apron aprons rag rags cloth cloths mop mops mophead mopheads bucket buckets broom brooms sponge sponges scrubber scrubbers squeegee squeegees sprayer sprayers bottle bottles dispenser dispensers nozzle trigger funnel lotion tshirt tshirts shirt shirts jacket jackets chefcoat scrubs whites colors softener starch bleaching washing drying ironing folding " +
    "ant ants fly flies fruitfly mosquito mosquitoes spider spiders gnat gnats termite termites roach roaches cockroach cockroaches rat rats mouse mice rodent rodents bug bugs bedbug bedbugs wasp wasps bees gecko geckos lizard lizards centipede flea fleas tick ticks crawling flying nest nests droppings trap traps " +
    "dining guestroom guestrooms breakroom nurse teachers teacher landlord inspector inspectors health sanitation safe safety safer department dumpster dumpsters trash garbage recycling sewage sewer drain drains septic parking lot terrace balcony rooftop sidewalk entrance entry exit doorway aisle corner corners edge edges surface surfaces seam seams crack cracks joint joints handle handles knob knobs rail rails railing button buttons keyboard phones screen screens computer desks tables tabletops furniture couch sofa upholstery leather vinyl rubber wood hardwood laminate ceramic porcelain granite quartz concrete cement asphalt copper brass chrome silverplate iron enamel stoneware china crystal melamine acrylic plexiglass fabric cotton polyester wool silk spandex microfiber terry " +
    "typhoon storm rain rainy humid humidity weather holiday grand expansion remodel renovation inventory everything whole everyday routine schedule scheduled appointment visit visits visited technician technicians tech rep reps representative salesman salesperson manual instructions instruction label labels chart poster guide guidelines rules rule regulation regulations fda osha haccp nsf certification training class permit contact time times gallon gph ppm ph degrees degree fahrenheit celsius psi volt volts voltage watt watts amp amps plug outlet electric electrical gas propane plumbing plumber installer installation installed installing connect connection hookup dimensions height width length depth footprint capacity rack racks per loads load cycle cycles rinse wash prewash prerinse " +
    "nice nicer fancy pretty strong stronger strongest powerful effective efficient natural neutral mild gentle fragrance fragrances scent scents scented lavender citrus lemon pine mint floral smell smells smelling odor odors sour musty mildewy yellowed yellowing faded dull dingy hazy foggy filmy chalky crusty caked oily waxy wet damp moist fast faster quick quickly quicker cheaply easily easy easier simple steam steamy steamer iced icy boiling lukewarm room overnight nightly morning mornings evenings nights shift shifts rush busy slow season dirt mud sand salt sunscreen sweat grease ketchup sauce curry soy lotion ink tar tomato egg protein starch milk fat fats oil oils food burnt carbon " +
    "gets become becomes yellow under underneath above below beside inside outside along throughout until while where once twice also using use uses useful used usable user users says said called named title question questions answer answers wonder wondering curious idea ideas advice suggestion suggestions suggest recommend recommended recommendation recommendations compare compared comparison difference differences differ similar equivalent compatible compatibility fit fits fitting work").split(" ").flatMap((w) => [w, single(w)]),
]);
/** The words above, together with one that would be a doubt by itself. */
const TOGETHER_FINE = new RegExp(
  [
    String.raw`(?:what|which) (?:\w+ ){1,3}goes in(?:to)?`,
    String.raw`burn(?:t|ed|ing|s)?(?: on| off| up)?(?: to| the| our| my)? ${BURNED_ON}|burn(?:t|ed) on|burning smells?|smell(?:s|ing)? (?:like )?(?:something )?burn(?:ing|t)|what takes (?:it|them|that|this) off|(?:at|on|in) the bottom`,
    String.raw`burn(?:s|ing)? (?:through|off)|hot water burn|eye level|acid(?:ic)? (?=cleaner|descaler|delimer|limeaway|lime|based)|(?:ant|roach|cockroach|fly|rat|pest|bug|insect|germ|weed|termite) killers?`,
    String.raw`(?:do you|do u|you|got|have|need|want|is there) (?:have |got |sell |carry )?anything (?:for|to|that)`,
    String.raw`behind (?:the |our |a )?(?:(?:fry|cook|hot|dish|prep) (?=line))?(?:bar|counter|walk ?in|fryer|dry|sink|machine|line|stove)`,
    String.raw`walk ?ins?`,
    String.raw`(?:smells?|tastes?) (?:(?:really |so )?(?:bad|funny|weird|off)|like (?:rotten eggs|sewage|lipstick|soap|chlorine))`,
    String.raw`low fumes?`,
    String.raw`we go through`,
    String.raw`can (?:\w+ ){1,3}go in(?:to)?`,
    String.raw`(?:keeps? )?(?:coming|come|comes|came) out (?:grey|gray|greas[ey]|cloudy|dirty|spotty|of the (?:bar )?(?:washer|machine|dish machine))`,
    String.raw`turning (?:grey|gray|yellow)`,
    String.raw`still (?:available|in stock|carry|sell|use)`,
    String.raw`how long (?:before it )?expires`,
    String.raw`what jobs does`,
    String.raw`wip(?:e|es|ing) down`,
    String.raw`(?:get|gets|clean|scrub|take|takes) (?:the )?(?:(?:burnt|burned|baked|dried|old|on|grease|grime|gunk|lime|rust|soil|wax|gum|stains?|and) )+off`,
    String.raw`leaves? (?:a |any )?(?:smell|taste|streaks?|spots?|film|residue)`,
    String.raw`stops? (?:water )?(?:spots?|streaks?|stains?|spotting)`,
    String.raw`(?:how often (?:to|do we|should we)|when (?:to|do we|should we)) change`,
    String.raw`anything for`,
    String.raw`cutting boards?`,
    String.raw`wait stations?`,
    String.raw`sneeze guards?`,
    String.raw`(?:can|could) you put (?=(?!(?:a|an|the|it|this|that|down|off|away|out|back|aside)\b)[a-z])`,
    String.raw`get(?:ting)? rid of (?:the |these |all the )?(?:ants?|roach(?:es)?|cockroach(?:es)?|flies|rats?|mice|bugs?|bed bugs?|termites?|gnats?|grease|lime|scale|rust|smells?|odou?rs?|stains?|spots?|streaks?)`,
    String.raw`i forgot the name(?: of it)?(?: but)?`,
    String.raw`who else`,
    String.raw`nothing (?:too )?(?:harsh|fancy|crazy|special|strong|serious|big|major)`,
    String.raw`(?:drop(?:ped|ping)?|deliver(?:ed)?) off (?:at|to|in|by)`,
    String.raw`(?:burnt|burned|baked on|dried|stuck on|old) (?:sugar|food|rice|egg|cheese|milk) off`,
    String.raw`(?:that|which) (?:doesnt|dont|wont) (?:smell|stink|sting|itch|irritate|foam|leave)|smells? like nothing`,
    String.raw`dry(?:s|ing)? out|going green|sent to|lost (?:our|my|the) (?:\w+ ){0,3}(?:label|manual|sheet|chart|password|receipt|invoice)`,
    String.raw`(?:freaking|stressing|stressed) out`,
    String.raw`keeps? (?:getting|burning|smelling|coming back)`,
    String.raw`upgrad(?:e|ing) (?:our|my|the|to)`,
    String.raw`(?:training|safety|demo) videos?`,
    String.raw`do (?:(?:these|the|those|your) )?(?:\w+ ){1,3}expire`,
    String.raw`switch(?:ing)? (?:over )?to`,
    String.raw`whatever (?:you|u|yall) (?:guys )?(?:use|have|recommend|suggest)`,
    String.raw`(?:is|are|r) (?:all )?(?:shot|worn(?: out)?|falling apart|beat up)`,
    String.raw`(?:idk|i dont know|not sure of|forgot|i forget|dont remember|cant remember) (?:the |its |what the )?(?:name|code|number)(?: of it)?(?: but)?`,
    String.raw`leave (?:it |them |everything )?(?:at|by|with|in) (?:the |our )?(?:loading|back|front|side|dock|gate|guard|lobby|reception|security|door|office)`,
    String.raw`(?:rush|night|week|weekend|day|shift|season|lunch|dinner|breakfast) (?:was|is|has been|been) (?:so |super |really )?(?:nuts|crazy|busy|insane|wild|rough|slow|packed)`,
    String.raw`(?:you|u|guys|yall) still (?:doing|have|having|got|carry|carrying|sell|selling|stock|stocking)`,
    String.raw`making (?:a |an )?(?:loud |weird |strange |funny |grinding |rattling )*noises?`,
    String.raw`that (?:turned|went|came out) (?:gray|grey|yellow|dingy|pink)`,
    String.raw`(?:swing|stop|drop|come|pass|drive|roll) by`,
    String.raw`(?:usually |normally |typically )?go through (?:in|per|a|each|every)`,
    String.raw`following up on|follow up on`,
    String.raw`(?:can|could|would|will|please|pls) (?:you |u |you guys |yall )?(?:please |pls )?(?:send|get) (?:me |us )?(?:someone|somebody|a guy|a tech|your guy) (?:for|to|out|over)`,
    String.raw`b 4`,
    String.raw`figur(?:e|ing) (?:it |this )?out`,
    String.raw`(?:i |we )?keeps? running (?:low|out)(?: (?:of|on))?`,
    String.raw`hold (?=(?:\d+|an?|some|one|two|three) .*\b(?:for (?:me|us)|until|till)\b)`,
    String.raw`auto(?:matic)? (?:delivery|deliveries|ship(?:ping|ments?)?|orders?|reorders?)`,
    String.raw`happy (?:new year|holidays|birthday|monday|friday|weekend|liberation day)`,
    String.raw`sorry to (?:bother|bug|ask|trouble)(?: you)?(?: guys)?(?: again)?(?:,? but)?`,
    String.raw`all over (?:guam|the island|town|island)`,
    String.raw`(?:the|your|a) go to`,
    String.raw`(?:is|are|were|was|be|re|m) back(?= |$)(?! (?:to|order|out|off)\b)`,
    String.raw`(?:grease|grime|gunk|lime|scale|rust|smells?|odou?rs?|soil|dirt|stains?|flies|roaches|ants|rats|buildup)(?: \w+){0,4} (?:is|are|got|getting|gets) (?:so |really |pretty |super )?(?:terrible|horrible|awful|nasty|bad|crazy|insane|gross|disgusting|worse|out of hand|out of control)`,
    String.raw`(?:smells?|stinks?|looks?) (?:so |really |pretty |super )?(?:terrible|horrible|awful|nasty|bad|gross|disgusting)`,
    String.raw`full of (?:scale|lime|grease|rust|soap scum|gunk|buildup|calcium|dirt|soil)`,
    String.raw`before (?:the |this )?(?:storm|typhoon|rush|weekend|holidays?|rain) (?:hits?|comes?|starts?)`,
    String.raw`any (?:\w+ ){1,4}left(?= (?:for|before|in|at|on|today|this)|$)`,
    String.raw`(?:i |we )?saw (?:\w+ ){1,5}(?:on|in) your (?:site|website|page|list|catalog|menu)`,
    String.raw`(?:who|that) (?:works?|worked) (?:here|there)(?: before)?`,
    String.raw`(?:we|were|we re|im|i m|i|they|are|re) (?:are |am )?doing (?=(?:a|an|our|the|some|big) )`,
    String.raw`what (?:do|does|should|can) (?:i|we|you|it) (?:put|use|need)`,
    String.raw`just (?:bought|opened|took over) (?:a|an|our) (?:\w+ )?(?:hotel|restaurant|cafe|bar|building|laundromat|bakery|place|store|shop)`,
    String.raw`grease off`,
    String.raw`(?:go|goes|used) on`,
    String.raw`(?:left|leaves?|leaving) (?:streaks?|spots?|film|residue|marks?|rings?)`,
    String.raw`dust (?:mops?|pans?|cloths?|on)`,
    String.raw`(?:but )?(?:(?:the|our|my) )?(?:\w+ )?(?:is|are|keeps?|looks?|comes?) still (?:dirty|greasy|cloudy|spotty|sticky|wet|smelly|gray|grey|yellow|stained)`,
    String.raw`(?:does|do|will|can|would|how does|how do) (?:the |this |that |your )?(?:\w+ ){1,4}work (?:on|for|with|in|against)`,
    String.raw`(?:what|which|something|anything) (?:\w+ ){0,2}works? (?:best )?(?:on|for|with|in|against)`,
    String.raw`how long (?:do|should|can|must) (?:i|we|you) (?:leave|keep|soak)`,
    String.raw`(?:pest|bug|roach|cockroach|ant|rat|rodent|fly|termite|bed bug|insect|grease|lime|scale|odor|stain) (?:problems?|issues?)`,
    String.raw`free (?:delivery|shipping|samples?|quotes?|estimates?)`,
    String.raw`mixing ratios?`,
    String.raw`(?:bar|floor|sink) drains?|drain (?:mats?|fl(?:y|ies))`,
    String.raw`pan tastic`,
    // "5 oasis 146 ko": my five.
    String.raw`(?<=\d )ko`,
    String.raw`errors? e ?\d+`,
    String.raw`yu ?os ma ?ase`,
  ].map((s) => `\\b${s}\\b`).join("|"),
  "g",
);
/** "Get the wine out" is the job. "Take the bleach out" isn't. */
const SOIL = /\b(?:stains?|grease|wine|blood|rust|smells?|odou?rs?|lime|scale|soil|dirt|sunscreen|makeup|coffee|spots?|gum)\b(?!.*\b(?:blaster|a ?way)\b)/i;
/** Said of a machine, these are what's wrong with it. */
const FAULTS = new Set("wont not isnt doesnt cant down broken broke died dead clogged stuck jammed leaking leak error alarm beeping fill filling drain draining start starting heat heating hot spray spraying dispensing working works stopped keeps enough no turn on spinning code".split(" "));
/** Other writing beside a match: names of amounts and asking politely are fine, the rest could say anything. */
const ASKING = /ください|下さい|お願いします|お願い|注文|見積もり?|在庫|価格|値段|いくら|ありますか|あります|欲しい|ほしい|と|を|の|が|は|個|箱|本|ケース|パック|オアシス|ウルトラサン|です|오아시스|이에요|예요|입니다|주세요|있어요|있나요|주문|가격|재고|얼마|박스|개|통|请|請|要|有|吗|嗎|价格|價格|多少|箱|瓶|桶/g;

/** Does this piece name anything we list? */
const isListed = (said: string) => parts(said).map(readPart).some((r) => r.groups.some((g) => g.size > 0) || r.code.rows.length > 0);
/** "Thanks! - Ben", "Thank you. Maria from Jeff's": who's writing, by the capital. Never one of our words, or a no. */
const SIGNED = /(?<=\b(?:[Tt]hanks?|THANKS|[Tt]hank [Yy]ou|[Tt]hx|[Tt]nx|[Tt]y|[Ss]alamat|[Rr]egards|[Cc]heers)(?: (?:so much|again|a lot|very much|po))?[\s.!,]*)(?:[\s.!,]|[-–—~]\s)[-–—~]?\s*(?!(?:No|Not|None|Nothing|Nada|Never|Nix|Skip|Cancel|Hold|Stop|Minus|Without|Less|Except|But|Instead|Wait|Forget|Scratch|Drop|Remove|Leave|Avoid|Ditch|Refrain|Abstain|Stay|Free|Only|Just|Actually)\b)\p{Lu}[\p{L}'’.]+(?: \p{Lu}[\p{L}'’.]*)?(?:,? (?:from|at|with|of) (?:the )?\p{Lu}[\p{L}'’&. -]{1,40})?[\s.!]*$/u;
const ASK_FOR = new RegExp(String.raw`\b(?:and )?[Aa]sk for (?:${FIRST_NAMES})\b`, "g");
const DELIVER_TO = /\b([Dd]eliver(?:y|ed)?|[Ss]hip|[Bb]ring|[Dd]rop(?: off)?) to (?:the )?(?:(?!(?:No|Not|None|Never|Skip|Cancel|Hold|Without|Less|Except|But|Instead|And|Only|Just)\b)\p{Lu}[\p{L}'’&-]*\s?)+/gu;
const NOT_A_NAME = /^(?:done|over|finished|through|bad|gone|off|out|not|never|no|ok|okay|good|fine|back|stuck|dead|broken|free|banned|expired|recalled|away|missing|leaking|old|new|late|early|still|only|just|all|here|there|now|too|so)$/i;
/** What isn't plain searching or ordering. Beside a match, it means nothing is listed until they ask to see it. */
function doubts(asked: string, repair: boolean): string[] {
  // One combined order is still an order.
  // "This is Ana.", "attn Maria" and "S&W" are names, by how they're written.
  const signed = SIGNED.exec(asked)?.[0] ?? "";
  const unnamed = (signed && !isListed(signed) && !tokens(signed).some((w) => OURS.has(w)) ? asked.slice(0, -signed.length) : asked)
    .replace(FROM_A_PLACE, "$1")
    // "Ask for Joe", "deliver to Pay-Less Maite".
    .replace(ASK_FOR, " ")
    .replace(DELIVER_TO, "$1")
    // "Hey its joe at the pool": a name is a word nobody else uses.
    .replace(/^(\W*(?:(?:hi|hello|hey|yo|good|morning|afternoon|evening|hafa adai)\W+)*)(?:this is|it['’]?s|i['’]?m) ([a-z]+)(?= (?:at|from|over at) )/i, (all, hello: string, name: string) => (REAL_WORDS.has(name.toLowerCase()) || OURS.has(name.toLowerCase()) || NOT_A_NAME.test(name) ? all : hello))
    .replace(/\b([Tt]his is|[Mm]y name is|[Ii] am|[Ii]['’]?m|[Ii]t['’]?s) (?:Chef )?[A-Z][a-zñ]+(?: [A-Z][a-zñ]+)?(?=[.,!;\n]| (?:from|with|here|at)\b)/g, "$1")
    .replace(/(?<=^|[.,!\n]\s*)[A-Z][a-zñ]+(?: [A-Z][a-zñ]+)? here\b/g, " ")
    .replace(/\b(?:attn|c\/o)[: ]+(?:(?:ms|mr|mrs|chef)\.? )?[a-z]+(?: [a-z]+)?(?= ?(?:[.,!;\n]|$))|(?<![a-z\d])[a-z] ?& ?[a-z]s?(?![a-z\d])/gi, " ");
  const wish = unnamed.replace(/\bstrictly\b/gi, "only").replace(/(?<=\b\d{2,3})s\b/gi, "").replace(/\b(?:(?:i|we) )?(?:do ?n['’]?t|do not) need (?:a |the |any )?(?:quote|receipt|invoice)s?\b(?=\s*[,.;])/gi, "").replace(/,? ?\bor no deal\b(?=\s*(?:$|[,.;!?]))|\bwhatever (?=(?:[\w&]+ ){1,3}(?:you|u|yall) (?:guys )?(?:have|got|get|carry|sell)\b)/gi, "").replace(/\b(?:combin(?:e|ing)|consolidat(?:e|ing)|bundl(?:e|ing))\b(?=.*\b(?:orders?|deliver(?:y|ies)|shipments?|invoices?)\b)/gi, " ");
  const read = parts(wish).map(readPart);
  const other = wish.replace(ASKING, " ").match(/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]+/gu);
  if (other) return other;
  // "Bleach in the trash". Not "flies in the trash", which is a job for something.
  const binned = /\b(?:in|into|to) the (?:trash|garbage|dumpster)\b(?! \w)/i.exec(wish)?.[0];
  const changed = /\b(?:chang(?:e|ed|ing) (?:my|our|his|her|their|the) minds?|on second thoughts?)\b/i.exec(wish)?.[0];
  if (changed) return [changed];
  if (binned && !/\b(?:smells?|smelly|stinks?|odou?rs?|flies|fly|gnats?|maggots?|roach\w*|cockroach\w*|ants?|rats?|mice|pests?|bugs?)\b/i.test(wish)) return [binned];
  // Problems and jobs that only sound like a no: "a stain that won't come out".
  const plainly = (piece: string) => spell(corrected(FINE.reduce((t, fine) => t.replace(fine, (all) => (/\bout\b/i.test(all) && !SOIL.test(all) && !(/t come out$/i.test(all) && SOIL.test(piece)) ? all : " ")), piece))).replace(TOGETHER_FINE, " ").replace(repair ? /\benough\b/g : /$^/, " ").replace(/\s+/g, " ").trim();
  // Two sentences stay two: "it's Chef Tony from Nikko. Can I get 2 cases?"
  const said = read.map((r) => ({ r, text: r.part.split(/([.!?]+)(?=\s|$)/).map((piece, i) => (i % 2 ? `${piece[0]} ` : plainly(piece))).join("").trim() }));
  const text = said.map((s) => s.text).join(/\band\b/i.test(wish) ? " and " : " , ");
  const typed = new Set(text.split(/[^a-z]+/));
  // "Pest eli", still being typed.
  const typing = /^\S+(?: \S+)? ([a-z]{3,})$/.exec(text)?.[1];
  if (typing && !OURS.has(typing) && [...NAMES.values()].some(({ says }) => plain(says).startsWith(text))) return [];
  const known = (w: string) => OURS.has(w) || OURS.has(single(w)) || RUN_ON.has(w) || (repair && FAULTS.has(w));
  // The kit tries each word with a letter changed. Ours are spelled right by now, so only what was typed counts.
  const knows = (w: string) => (typed.has(w) || typed.has(`${w}s`) || typed.has(`${w}es`)) && known(w);
  // "Bleach and I are finished", "tried it once, regretted it": that's about what they named, not an item we don't list.
  const aboutIt = said.some((s) => !isListed(s.text) && /\b(?:i|im|ive|we|were|weve|they|he|she|it|its|us|them|what a|dont|doesnt|didnt|cant|wont)\b/.test(s.text));
  // "Force" by itself is nothing we list. In "Orange Force" it's part of the name.
  const inName = new Set(namedIn(wish).flatMap(({ says }) => plain(says).split(" ")));
  const listed = new Map<string, boolean>();
  const holds = (part: string) => {
    if (!listed.has(part)) listed.set(part, inName.has(part) || isListed(part));
    return listed.get(part)!;
  };
  const found = unsureWords(text, knows, aboutIt ? [text] : said.map((s) => s.text), holds);
  if (found.length > 0) return found;
  // "Got burned on hand soap last time" reads the same as "got burned on bleach last time".
  const short = text.replace(LONG_NAMES, "item");
  return short === text ? [] : unsureWords(short, (w) => knows(w) || typed.has(w), [short], (part) => /\bitem\b/.test(part) || holds(part)).filter((w) => w.includes(" "));
}

/** "What do you sell", "menu", "show me everything you got". */
const BROWSING = new RegExp(
  String.raw`^(?:(?:hi|hello|hey|hafa adai|buenas|good (?:morning|afternoon|evening|day)|please|pls|can|could|would|you|u|i|we|just|to|want|like|see|look|looking|browse|at|show|send|give|get|view|tell|me|us|list|let|through) )*` +
    String.raw`(?:what (?:all |else |kinds? of (?:stuff|things|products|items) |products |items |stuff |things )?(?:do|does|can|did|all do|have) ?(?:you|u|yall|ecolab|yous)?(?: guys| all)?(?: all)?(?: sell| have| carry| got| offer| stock| supply| provide)+|whats (?:available|in stock|for sale|on (?:your|the) (?:list|menu|site))|what is (?:available|for sale)|what (?:products|items)|` +
    String.raw`(?:(?:the|your|ur|a|an|all|full|whole|entire|complete|product|products|item|of) )*(?:menu|catalog(?:ue)?s?|everything|every ?thing|anything|lists?|products?|items?|inventory|brochures?|line ?up|selection|options)(?: (?:that )?(?:you|u|yall)(?: guys| all)?(?: have| got| sell| carry| offer)+| list| lists)?)` +
    String.raw`(?: (?:here|there|on guam|in guam|for sale|available|in stock|right now|today|please|pls|thanks|thank you))*$`,
);

/** The shorter ways to ask for a name inside a row, and the job Lime-A-Way is for. */
const GOES_BY: [RegExp, string][] = [
  [/\b(?:delimer|descaler|lime (?:scale )?remover|scale remover|lime scale|lime)\b/, "Lime-A-Way"],
  [/\bdipit\b/, "Dip-It XP"],
  [/\bsilver power\b/, "Solid Silver Power"],
];

/** "Oven cleaner", "ice machine cleaner": ends in what kind of goods it is, and every word is a real one. Never what goes on a person or an animal, or near what's eaten or drunk. */
const GOODS = /^(?:[a-z]+[ -]){1,3}(?:cleaners?|removers?|polish|soaps?|sanitizers?|disinfectants?|shampoos?|wash|detergents?|deodorizers?|strippers?|sealers?|fresheners?|openers?|conditioners?)$/i;
const isGoods = (said: string) => GOODS.test(said) && !/\b(?:skin|wounds?|faces?|eyes?|body|hair|mouth|teeth|human|people|person|dogs?|cats?|pets?|pupp(?:y|ies)|animals?|aquariums?|fish|vegetables?|veggies?|fruits?|produce|lettuce|salads?|meats?|chicken|poultry|food|drinking|water|wells?|cisterns?|tanks?|pools?|hot tubs?|jacuzzis?|spas?)\b/i.test(said) && !SOMEONE.test(plain(said)) && plain(said).split(" ").every((w) => OURS.has(w) || OURS.has(single(w)) || REAL_WORDS.has(w) || THEIRS.has(w));
/** What gets cleaned that isn't in our own words. */
const THEIRS = new Set("ice oven pizza fryer grill griddle microwave window windows carpet rug car truck boat fridge freezer cooler refrigerator drain grout brick deck driveway tire wheel engine brass copper silver jewelry leather upholstery couch furniture wood marble granite keyboard screen lens coffee espresso machine maker brewer kettle bbq barbecue hood vent chimney stove jug mold mildew rust paint glue sticker graffiti gum wax tar ink odor pressure washer gutter roof concrete patio".split(" "));
const SOMEONE = /\b(?:wife|husband|sons?|daughters?|kids?|child|children|baby|babies|mom|dad|nana|tata|dogs?|cats?|pets?|toddlers?|boys?|girls?)\b/;

/** Null when nothing was asked, which shows everything. Any mark at all is a question. */
export function find(query: string): Found | null {
  const asked = query.trim().replace(/[^\S\n]+/g, " ");
  if (!asked) return null;

  // "Ultra San for baby bottles": which sanitizer goes on a counter is no answer to that.
  const need = needs(asked).filter((n) => !((n === "counter" || n === "sink") && parts(asked).some(forSomebody)));
  if (need.length === 0 && BROWSING.test(plain(asked))) return { asked, maybe: [], maybeStrips: false, rows: [], strips: false, unsure: [], needs: [], routes: [], without: new Set(), refused: new Set(), cant: [], notHere: [], both: [], none: [], others: false, softener: false, skin: false, leftNames: [], apart: [], aside: new Set(), inside: new Map(), exact: false, shared: false, unknown: [], also: [], unread: false, understood: false, all: true };
  const { ids: refused, packs: without, only, outs, unproven, rest: wish, unread: no, cant: said, notHere, both, others } = ruledOut(asked);
  const cant = [...said];
  if (others && !no && need.length === 0) {
    const rows = PRODUCTS.filter((p) => !refused.has(p.id)).map((p) => partsOnly(leftOf(p, refused, without, only), outs, asked));
    return { asked, maybe: [], maybeStrips: false, rows, strips: false, unsure: [], needs: [], routes: [], without, refused, cant: [], notHere, both: [], none: [], others: true, softener: false, skin: false, leftNames: namesOut(outs).names, apart: [], aside: new Set(), inside: new Map(), exact: false, shared: false, unknown: [], also: [], unread: false, understood: false, all: false };
  }
  // "We use a Hobart, which rinse aid fits": the machine is where it goes.
  const items = parts(wish);
  const where = items.length > 1 ? items.filter((part) => /^(?:(?:hi|hello|so) )?(?:we|i)(?: have| use| got| run| own|ve got)(?: got)? (?:a|an|the|our|one)?\s*(?:\S+ )?dish machine$/.test(spell(corrected(part)))) : [];
  const read = (where.length > 0 && where.length < items.length ? items.filter((part) => !where.includes(part)).map((part) => `${part} for dish machine`) : items).map(readPart);
  const text = reading(asked);
  // "Won't drain" is a fault, not a choice. What's in a product, and a use its label doesn't have, aren't ours to say.
  const unread = (no && !need.includes("repair")) || (need.length === 0 && (WHATS_IN.test(text) || unfinishedUse(asked) || (read.some((r) => r.notFor) && read.every((r) => r.groups.length === 0))));
  const named = (read.some((r) => r.notFor) ? read.filter((r) => !r.notFor).flatMap((r) => namedIn(r.part)) : namedIn(wish)).map(({ p }) => p);
  const low = (p: Product) => p.id === "ultra-san";
  let unknown = [...new Set(read.flatMap((r) => r.code.unknown))];

  let rows = aboutPaid(asked) ? [] : named;
  let strips = false;
  let shared = false;
  let also: string[] = [];
  let lost: string[] = [];
  let found = false;
  let stain = false;
  if (unread || need.some((n) => n === "hurt" || n === "spill" || n === "mix" || n === "emergency")) rows = [];
  else if (need.includes("repair")) rows = [...(brokenRow(text) ? [byId(brokenRow(text)!)] : []), ...named];
  else if (need.includes("silver")) rows = [byId("hand-dishwashing"), ...named];
  else if (need.includes("heat")) rows = [byId("dishmachines"), ...named];
  else if (need.includes("counter")) rows = [...named, byId("oasis-146"), byId("sink-surface")];
  else if (need.includes("sink")) rows = [...named, byId("oasis-146")];
  // "Are you open Saturday? Need bleach": the question gets its answer, and the order is listed under it.
  if (!unread && !aboutPaid(asked) && need.some((n) => ANSWERED_FIRST.has(n)) && !need.some((n) => ["hurt", "spill", "mix", "emergency", "reading"].includes(n))) {
    const orders = wish.split(/[?!;\n]+|\.(?!\d)|\bso\b/).flatMap((said) => parts(said)).filter((said) => (/\b(?:need|order(?:ing)?|send|want|reorder|bring|get (?:me|us))\b/i.test(said) || new RegExp(COUNT.source, "iu").test(said) || BY_TEN.test(said)) && needs(said).length === 0).map(readPart);
    rows = [...new Set([...rows, ...search(orders, "").filter((id) => id !== "strips").map(byId)])];
  }
  const advice = !unread && need.some((n) => ADVICE.has(n) || n === "repair");
  if (advice && read.length > 1) {
    // "Bleach for counters, hand soap, degreaser": the advice is for one item, and the others are listed too.
    const advised = new Set(rows);
    const others = read.filter((r) => (need.includes("repair") ? new RegExp(COUNT.source, "iu").test(r.part) || /\b(?:need|order|send|reorder)\b/i.test(r.part) : !needs(r.part).some((n) => ADVICE.has(n))));
    rows = [...advised, ...search(others, "").filter((id) => id !== "strips" && !(id === "ultra-san" && !named.some(low) && !others.some((r) => /\b(?:bleach|chlorine)\b/i.test(r.part)))).map(byId)];
    also = missed(others);
  } else if (!advice && !unread && !need.some((n) => FOR_THE_OFFICE.has(n))) {
    // "Safety data sheet" isn't a bed sheet.
    const looking = need.includes("sheets") ? parts(wish.replace(/\b(?:m?sds|(?:safety|spec|tech|technical|data|product|info)(?: data)? (?:sheets?|info\w*))\b/gi, " ")).map(readPart) : read;
    const ids = search(looking, looking.map((r) => r.code.rest).join(" "));
    found = true;
    strips = ids.includes("strips");
    // "6102047 canisters" says which of the two.
    const both = looking.find((r) => r.code.rows.length > 1 && digits(r.part).includes(SHARED_CODE.code));
    const meant = both ? both.code.rows.filter((p) => ids.includes(p.id)) : [];
    shared = !!both && meant.length !== 1 && !SHARED_CODE.items.some((i) => refused.has(i.id));
    const codes = looking.flatMap((r) => (r === both && meant.length > 0 ? meant : r.code.rows));
    rows = [...new Set([...codes, ...ids.filter((id) => id !== "strips").map(byId)])];
    lost = missed(looking);
    if (rows.length === 0 && !strips) {
      const start = digits(asked);
      const typing = start.length >= 4 && start === asked.replace(/[\s#-]/g, "");
      rows = PRODUCTS.filter((p) => p.packs?.some((k) => (typing ? k.code && digits(k.code).startsWith(start) : hasSize(asked, k.size) || (/^\s*\d+\s*(?:(?:per|a|in a) )?(?:packs?|pk|count|ct|pcs)?\s*$/i.test(asked) && k.size === `${Number.parseInt(asked, 10)} per pack`))));
      if (typing && rows.length > 0) unknown = [];
      // "Got wine on my shirt": what's here for a stain.
      if (rows.length === 0 && unknown.length === 0 && refused.size === 0 && inTheWash(asked)) {
        rows = [byId("stainblaster")];
        lost = [];
        stain = true;
      }
    } else also = lost;
  }
  if (need.includes("ranges") && !/\b(?:strips?|paper|kit)\b|^ppm$/.test(text)) strips = false;
  if (/\bstrips?\b.*\btest(?:ing)?\b|\b(?:test|testing) (?:strips?|paper|kit)\b|\b(?:chlorine|quat) strips?\b/.test(text) && !unread && !need.some((n) => n === "reading" || n === "mix" || n === "hurt" || n === "spill")) strips = true;

  const hot = need.includes("heat") || (highTemp(text) && !/\blow ?temp/.test(text));
  // For an item of its own in a list, it stays. For "sanitizer" and a table in one breath, it doesn't.
  const hands = byHand(refused.size > 0 || cant.length > 0 ? reading(wish) : text) && read.length === 1 && !named.some(low);
  // Their labels say to keep them off skin, so they're no answer to what's for skin.
  const forSkin = /\b(?:on|for|to) (?:the |my |our |your )?(?:skin|hands?)\b(?! (?:soaps?|sanitizer|towels?|care|dish\w*|wash\w*|wip\w*|dryers?|lotion|held))/.test(text) && !/\bany (?:\w+ ){1,5}on hand\b/.test(text);
  // "Get grease off my skin", "hand cleaner": what cleans a counter is no answer to it.
  const skin = !unread && need.length === 0 && onSkin(text);
  // "Degreaser and hand cleaner": two things, and the first isn't for hands.
  const besides = skin && read.length > 1 && !onSkin(text.replace(new RegExp(ON_SKIN[1]!.source, "g"), " ")) ? search(read.filter((r) => !onSkin(reading(r.part)) && /\b(?:degreasers?|cleaners?|polish|detergents?|sanitizers?|towels?|wipes?|soap)\b/i.test(r.part)), "") : [];
  if ((skin || (forSkin && /\bsanitizer\b/.test(text))) && found) rows.push(byId("hand-care"));
  if (skin) also = [];
  const before = rows;
  rows = [...new Set(rows)].filter((p) => !refused.has(p.id) && !(low(p) && (hot || hands || need.includes("silver"))) && !(forSkin && OFF_SKIN.has(p.id)) && !(skin && CLEANS_THINGS.has(p.id) && !named.includes(p) && !besides.includes(p.id)));
  // A size only decides the order. It never picks a pack.
  const fits = (p: Product) => Number(!!p.packs?.some((k) => hasSize(asked, k.size)));
  rows.sort((a, b) => fits(b) - fits(a));
  // "64 ounce bottles only": a row that comes in it, when there is one.
  const unit = UNIT_ONLY.exec(wish.replace(/\b(?:146|137|\d{6,})\b/g, " "));
  if (unit) only.push((unit[1] ?? unit[2])!);
  // "5 gal ultra san, oasis 146 64 oz only": the only is about the Oasis. With no item beside it, it's about all of them.
  const pieces = only.length > 0 ? asked.split(/[,;\n+]|\band\b/i).filter((piece) => piece.trim()) : [];
  const limited = pieces.filter((piece) => ONLY_THAT.test(piece));
  const idsIn = (some: string[]) => new Set(some.flatMap((piece) => search([readPart(piece.replace(ONLY_THAT, " "))], "")));
  const itsOwn = idsIn(limited);
  const elsewhere = itsOwn.size > 0 ? idsIn(pieces.filter((piece) => !limited.includes(piece))) : new Set<string>();
  const onlyFor = (p: Product) => (elsewhere.has(p.id) && !itsOwn.has(p.id) ? [] : only);
  const comes = (p: Product) => !!p.packs?.some((k) => onlyFor(p).some((size) => fitsOnly(size, k.size) || (k.also && fitsOnly(size, k.also))));
  if (only.length > 0 && rows.some(comes)) rows = rows.filter((p) => comes(p) || !p.packs || onlyFor(p).length === 0);
  if (refused.has("strips")) strips = false;
  // "Towels, not blue": there's only the blue one, and the dry wipes are what comes closest.
  if (rows.length === 0 && need.length === 0 && refused.has("blue-towel") && !refused.has("dry-wipe") && /\btowels?\b/i.test(wish)) rows = [byId("dry-wipe")];
  const chlorine = rows.length === 0 && need.length === 0 && refused.has("ultra-san") && outs.some((o) => /\b(?:bleach|chlorin\w*|clorox)\b/.test(o)) && /\bsanitiz\w*|\bdestain/.test(plain(corrected(wish))) && /\b(?:dish ?(?:wash(?:er|ing)? )?machine|dishwasher|low temp|final rinse)\b/.test(spell(corrected(wish)));
  // All that was found is what they ruled out.
  const nothingLeft = refused.size > 0 && rows.length === 0 && !strips;

  // "Grill cleaner or fryer boil out": two things, and neither is here.
  const goodsOnly = !unread && need.length === 0 && rows.length === 0 && !strips && refused.size === 0 && unknown.length === 0 && !SOMEONE.test(text) ? [...new Set(lost.map(goods))].filter(Boolean) : [];
  // "Ice machine cleaner", "oven cleaner not caustic": plainly goods, and not ours.
  const askedFor = (part: string) => goods(part.replace(COUNT, " ").replace(/^\W*(?:(?:do|does|can|could|would|did) )?(?:you|u|yall|ecolab) (?:guys |all )?(?:have|carry|sell|got|get|stock|offer)\s+(?:any |an? |the |some )?/i, "").replace(/\s+(?:in stock|here|on guam|available|please|pls)\W*$/i, "").replace(/\W+$/, "").trim());
  const plainGoods = rows.length === 0 && !strips && need.length === 0 && unknown.length === 0 && !couldBe(asked) && !SOMEONE.test(text) && read.length > 0 && read.every((r) => r.code.rows.length === 0 && (r.notFor || r.groups.every((g) => g.size === 0)) && isGoods(askedFor(r.part)));
  const none = plainGoods ? [...new Set(read.map((r) => askedFor(r.part)))] : goodsOnly.length > 1 ? goodsOnly : [];
  // A form or a color that some rows print and the ones they asked for don't.
  if (rows.length > 0) for (const o of new Set(outs)) if (/^(?:solid|liquid|blue|wet|dry|orange)$/.test(o) && !before.some((p) => refused.has(p.id)) && both.size === 0 && !(/^(?:solid|liquid)$/.test(o) && /\b(?:solid|liquid)s?\b/i.test(wish))) cant.push(`not ${o}`);
  const softener = outs.some((o) => /\bsoftener$/.test(o)) && rows.some((p) => p.id === "aquanomic" || p.id === "biocare");
  const exact = cant.length === 0 && !softener && both.size === 0 && rows.length > 0 && !strips && rows.every((p) => named.includes(p));
  const understood = found && need.length === 0 && refused.size === 0 && without.size === 0 && wish === tidy(asked) && unknown.length === 0 && also.length === 0 && read.length > 0 && read.every((r) => allSaid(r, rows, strips));
  // "Does Ultra San give off fumes?" has the first aid open above it, and the row is what it's about.
  const asks = couldBe(asked) && /^(?:does|do|is|are|can|will|how|what|whats)\b/.test(text);
  const unsure = (rows.length > 0 || strips) && !unread && !stain ? doubts(asks ? wish.replace(/\bgiv(?:e|es|ing) off\b/gi, " ") : wish, need.includes("repair")).filter((w) => !asks || !sounds(plain(w))) : [];
  also = [...new Set([...also.map(goods), ...(unread ? [] : unproven)])].filter(Boolean);
  // The last look at everything, just before it's drawn: nothing they said no to is on a row, in a pack or beside one.
  const inRow = wantedParts(wish, asked, cant, outs);
  const inner = namesOut(outs);
  const kept = (list: Product[]) => list.filter((p) => !refused.has(p.id) && inRow.fits(p)).map((p) => partsOnly(leftOf(p, refused, without, onlyFor(p), wish), [...outs, ...inRow.out(p)], asked));
  // "Liquid detergent, no solid": SMARTPOWER is both, so what is only liquid comes first.
  if (outs.some((o) => /^(?:solid|liquid)$/.test(o))) rows.sort((a, b) => Number(a.id === "smartpower") - Number(b.id === "smartpower"));
  rows = kept(rows);
  // StainBlaster's page doesn't say what it is, so it's never listed as an answer to "no liquid".
  const form = outs.find((o) => /^(?:solid|liquid)$/.test(o)) ?? inRow.other;
  const apart = form ? rows.filter((p) => p.id === "stainblaster" && !named.some((n) => n.id === p.id)) : [];
  rows = rows.filter((p) => !apart.includes(p));
  const laundry = rows.length > 0 && rows.every((p) => p.pad === "laundry");
  // Both laundry programs say what they come in.
  if (laundry && form && !rows.some((p) => p.id === "stainblaster")) cant.splice(0, cant.length, ...cant.filter((c) => c !== `not ${form}`));
  const onlyForms = outs.length > 0 && outs.every((o) => /^(?:solid|liquid)$/.test(o));
  const aside = new Set(PRODUCTS.filter((p) => refused.has(p.id) && ((onlyForms && !before.includes(p)) || (laundry && p.pad !== "laundry" && !outs.some((o) => namedIn(o).some((n) => n.p === p))))).map((p) => p.id));
  // "Lime away" is on the row called "Hand dishwashing", so that row says so.
  const inside = new Map<string, string[]>();
  const about = new Set([...namedIn(wish).filter(({ p, says }) => says !== p.name).map(({ says }) => says), ...GOES_BY.filter(([words]) => words.test(spell(corrected(wish)))).map(([, name]) => name)]);
  for (const p of PRODUCTS) {
    const says = [...(p.names ?? []), ...(p.models ?? [])].filter((name) => about.has(name));
    if (says.length > 0) inside.set(p.id, says);
  }
  const held = unsure.length > 0 || (unread && !nothingLeft && need.length === 0) ? plainMatches(wish, unsure) : [];
  return { asked, maybe: kept(held.filter((id) => id !== "strips").map(byId)), maybeStrips: held.includes("strips") && !refused.has("strips"), rows, strips, unsure, needs: need, routes: need.includes("hurt") ? (danger(asked)?.routes ?? []) : [], without, refused, chlorine, cant: rows.length > 0 ? cant : [], notHere, both: rows.filter((p) => both.has(p.id)), none, others: false, softener, skin: skin && rows.some((p) => p.id === "hand-care"), leftNames: inner.names, apart, aside, inside, exact, shared: shared && SHARED_CODE.items.every((i) => rows.some((p) => p.id === i.id)), unknown: unread ? [] : unknown, also, unread: none.length === 0 && (unread || nothingLeft), understood: understood && unsure.length === 0, all: false };
}

const listed = (items: string[]) => new Intl.ListFormat("en-GB").format(items);
const start = (text: string) => `${text[0]!.toUpperCase()}${text.slice(1)}`;
/** "Hand soap, no sanitizer": what a row with several things on it says when some of them were ruled out. */
const IN_PARTS: Record<string, { parts: [says: string, out: RegExp][]; say: (left: string[]) => Partial<Product> }> = {
  "hand-care": {
    // "No dish soap" is another soap, and leaves this one.
    parts: [["hand soap", /(?<!\b(?:dish|dishwashing|machine|laundry|glass|sink|floor) )\bsoap\b/], ["foam hand sanitizer", /\b(?:sanitizer|gel|foam)\b/], ["touch-free dispensers", /\bdispens/]],
    say: (left) => (left.length === 1 ? { name: start(left[0]!), inAsk: left[0]!, what: undefined } : { what: `${start(listed(left))}.` }),
  },
  smartpower: {
    parts: [["detergents", /\b(?:detergent|soap)\b/], ["presoaks", /\bpresoak\b/], ["rinse additives", /\brinse (?:additive|aid|agent)\b/], ["solid sanitizers", /\bsanitizer\b/]],
    say: (left) => ({ what: `Dishwashing program: ${listed(left)}.` }),
  },
  "hand-dishwashing": {
    parts: [["detergents", /\b(?:detergent|soap|liquid)\b/], ["presoaks", /\bpresoak\b/], ["delimers", /\b(?:lime|delimer|scale|descaler)\b/]],
    say: (left) => ({ what: `${start(listed(left))} for hand dishwashing.`, names: [] }),
  },
  "floor-care": { parts: [["cleaners", /\b(?:cleaner|soap)\b/], ["tools", /\b(?:tool|mop)\b/]], say: (left) => ({ what: `${start(listed(left))} for commercial floors.` }) },
  restrooms: { parts: [["cleaners", /\bcleaner\b/], ["supplies", /\bsuppl/]], say: (left) => ({ what: `${start(listed(left))} for commercial restrooms.` }) },
  aquanomic: { parts: [["solid", /\bsolid\b/], ["liquid", /\bliquid\b/]], say: ([left]) => ({ what: `Commercial laundry program, ${left}.` }) },
  "bar-mat": {
    parts: [["mats", /\bmat(?:ting)?$/], ["strips", /\bstrip$/]],
    say: ([left]) =>
      left === "mats"
        ? { name: "Interlocking Bar Mat", be: "Is the", what: "For larger areas like beverage and wait stations, safe in the dish machine." }
        : { name: "Interlocking Strips", be: "Are the", what: "For speed rails, under beer taps and in bar-top troughs." },
  },
  "dry-wipe": {
    parts: [["wipes", /\b(?:wipe|roll|refill)$/], ["canisters", /\bcanister$/]],
    say: ([left]) =>
      left === "wipes"
        ? { what: "Rolls of dry wipes, to use with your own cleaner, sanitizer or disinfectant." }
        : { name: "Reusable canisters", be: "Are the", what: "To use with your own cleaner, sanitizer or disinfectant." },
  },
  dishmachines: {
    parts: [["low-temp", /\blow temp\b/], ["high-temp", /\bhigh temp\b/], ["single-rack", /^(?:single )?rack\b/], ["double-rack", /^(?:double )?rack\b/], ["conveyor", /\bconveyor\b/], ["undercounter", /\bundercounter\b/]],
    say: (left) => {
      const temps = left.filter((says) => says.endsWith("temp"));
      const types = left.filter((says) => !says.endsWith("temp"));
      // The sources give the temperatures and the types, and not which goes with which.
      const about = [temps.length === 1 ? `${start(temps[0]!)} models.` : "", types.length > 0 && types.length < 4 ? `${start(listed(types))} types.` : ""].filter(Boolean).join(" ");
      return { what: `${about || "Dish machines."} Ask Harmon which ${temps.length === 1 ? `${temps[0]} ` : ""}models are available on Guam.`, models: [] };
    },
  },
  "pest-elimination": {
    parts: [["cockroaches", /\b(?:cock)?roach\b|\bipis\b/], ["rodents", /\b(?:rat|mouse|mice|rodent|daga)\b/], ["large and small flies", /fly\b|\blangaw\b/], ["bed bugs", /\bbed bug\b|\bsurot\b/], ["ants", /\bant\b|\blanggam\b/], ["termites", /\btermite\b|\banay\b/]],
    say: (left) => ({ what: `Food Protect, Hotel Protect and Ecolab Pest Intelligence, for ${listed(left)}. Ask whether they run on Guam.` }),
  },
};
/** How each part is asked for, where that isn't how it's turned down. */
const ASKED_AS: Record<string, RegExp> = {
  "single-rack": /\bsingle rack\b/,
  "double-rack": /\bdouble rack\b/,
  "foam hand sanitizer": /\bhand sanitizer\b|\bsanitizer foam\b/,
  "large and small flies": /\b(?:\w*fly|flies|langaw)\b/,
  mats: /\bmat(?:ting)?\b(?! strip)/,
  strips: /\bstrip\b/,
  wipes: /\b(?:wipe|refill)\b(?! canister)/,
  canisters: /\bcanister\b/,
  supplies: /\bsupplie?s?\b/,
  "hand soap": /\bsoap\b(?! dispens)/,
};
const ONLY_THAT = /\b(?:only|just|strictly|solely|exclusively|nothing (?:but|except))\b/i;
/** "Low temp dish machines only": what they'd take is read against what's inside each row, not only its name. */
function wantedParts(wish: string, asked: string, cant: string[], outs: string[]) {
  const said = tokens(wish.replace(/-/g, " ")).join(" ");
  const strict = ONLY_THAT.test(asked);
  const form = strict && !/\bsolid\b.*\bliquid\b|\bliquid\b.*\bsolid\b/.test(said) ? /\b(?:solid|liquid)\b(?! (?:power|brilliance|lime|silver))/.exec(said)?.[0] : undefined;
  const other = form === "solid" ? "liquid" : "solid";
  const machines = strict && /\bdish machine$|\b(?:dish )?machine only\b/.test(said.replace(/\b(?:please|pl|for|in|on) .*$/, "").trim()) && !/\b(?:sanitizer|detergent|soap|chemical|rinse|presoak|delimer|cleaner|dispenser)\b/.test(said);
  const noFoam = cant.some((o) => /\bfoam/.test(o)) && /\bsoap\b/.test(said);
  return {
    /** "Liquid only": the one they don't want. */
    other: form && other,
    fits: (p: Product) => {
      const printed = `${p.name} ${p.what ?? ""}`.toLowerCase();
      if (form && printed.includes(other) && !printed.includes(form)) return false;
      return !(machines && p.id !== "dishmachines" && IN_PARTS.dishmachines);
    },
    /** Words that take the rest of the row out. */
    out: (p: Product): string[] => {
      const more = noFoam && p.id === "hand-care" && !outs.includes("foam hand sanitizer") ? ["foam hand sanitizer"] : [];
      if (!strict) return more;
      if (form && (p.id === "aquanomic" || p.id === "smartpower" || (p.id === "hand-dishwashing" && other === "solid"))) return [...more, other];
      const parts = IN_PARTS[p.id]?.parts ?? [];
      const groups = p.id === "dishmachines" ? [parts.slice(0, 2), parts.slice(2)] : [parts];
      return [...more, ...groups.flatMap((group) => {
        const wanted = group.filter(([says, words]) => (ASKED_AS[says] ?? words).test(said) && !outs.some((o) => words.test(o)));
        return wanted.length > 0 && wanted.length < group.length ? group.filter((part) => !wanted.includes(part)).map(([says]) => `\uE000${says}`) : [];
      })];
    },
  };
}
const NOT_PAID = /\b(?:no|not|without|don['’]?t (?:need|want)|do not (?:need|want)|skip)\s+(?:(?:to|a|an|any|the|staff)\s+)*(leas|rent|training)/gi;
function partsOnly(row: Product, outs: string[], asked: string): Product {
  const p = lessOf(row, outs);
  if (p.id !== "dishmachines") return p;
  const no = [...asked.matchAll(NOT_PAID)].map((m) => m[1]!.toLowerCase());
  const [lease, training] = [!no.some((n) => n !== "training"), !no.includes("training")];
  const about = lease ? "leasing" : "staff training";
  return lease && training ? p : { ...p, what: p.what!.replace(" Ask Harmon about leasing and staff training on Guam.", lease || training ? ` Ask Harmon about ${about} on Guam.` : "") };
}
/** Without the names they said no to: "dish machines except ES-2000". */
function unnamed(p: Product, outs: string[]): Product {
  const all = [...(p.names ?? []), ...(p.models ?? [])];
  const left = namesLeft(p, outs);
  if (!p.inAsk || p.id === "pest-elimination" || left.size === all.length || left.size === 0) return p;
  if (p.models) return { ...p, models: p.models.filter((name) => left.has(name)) };
  const names = p.names!.filter((name) => left.has(name));
  const kinds = ["detergents", names.some((n) => /^Dip/.test(n)) ? "presoaks" : "", names.some((n) => /Lime/.test(n)) ? "delimers" : ""].filter(Boolean);
  return { ...p, what: `${start(listed(kinds))}: ${listed(names)}.`, names };
}
function lessOf(row: Product, outs: string[]): Product {
  const p = unnamed(row, outs);
  if (p.id === "hand-dishwashing" && p !== row && outs.some((o) => /^solid$/.test(o))) return { ...p, what: p.what!.replace(/: .*$/, `: ${listed(p.names!.filter((n) => !/^Solid/.test(n)))}.`), names: p.names!.filter((n) => !/^Solid/.test(n)) };
  return lessParts(p, outs);
}
function lessParts(p: Product, outs: string[]): Product {
  const no = (words: RegExp) => outs.some((o) => words.test(o));
  if (no(/\bsanitizer$/) && p.id === "blue-towel") return { ...p, what: p.what!.replace(" and works well with sanitizer", "").replace("use, rinses", "use and rinses") };
  if (no(/\bsanitizer$/) && p.id === "dry-wipe") return lessOf({ ...p, what: p.what!.replace("cleaner, sanitizer or", "cleaner or") }, outs.filter((o) => !/\bsanitizer$/.test(o)));
  if (no(/^solid$/) && p.id === "hand-dishwashing") return { ...p, what: "Detergents, presoaks and delimers: PanTastic, Lime-A-Way, Dip-It XP and Scout.", names: p.names!.filter((n) => !/^Solid/.test(n)) };
  const row = IN_PARTS[p.id];
  if (!row || outs.length === 0) return p;
  // SMARTPOWER is solid and liquid, and nothing says which of its products are which.
  const solid = outs.some((o) => /\bsolid$/.test(o));
  if (p.id === "smartpower" && (solid || outs.some((o) => /\bliquid$/.test(o)))) return { ...p, what: `Dishwashing program with ${solid ? "liquid" : "solid"} products. Ask Harmon which ones.` };
  const left = row.parts.flatMap(([says, out]) => (outs.some((o) => (o.startsWith("\uE000") ? o.slice(1) === says : out.test(o))) ? [] : [says]));
  return left.length === row.parts.length || left.length === 0 ? p : { ...p, ...row.say(left) };
}

/** "Gallons only", "just the oz", with no number. */
const A_UNIT = String.raw`(gallons?|gals?|ounces?|oz|lit(?:er|re)s?)`;
const UNIT_ONLY = new RegExp(String.raw`(?<!\d\s*)\b${A_UNIT}\s+(?:(?:jugs?|sizes?|packs?|bottles?|ones?)\s+)?only\b|\b(?:only|just)\s+(?:(?:want|need|in|the|a)\s+)*${A_UNIT}\b`, "i");
const JUST_A_UNIT = new RegExp(`^${A_UNIT}$`, "i");
const fitsOnly = (only: string, size: string) => (JUST_A_UNIT.test(only) ? (/^g/i.test(only) ? /\bgal\b/ : /^o/i.test(only) ? /\boz\b/ : /\bL\b/).test(size) : sameSize(only, size));
export const OTHER_SIZE = "The size we list is the one you don’t want. Ask Harmon about other sizes.";
/** A row with only the packs they'd take, and what to say about them. A pack they said no to isn't named. */
function leftOf(p: Product, refused: Set<string>, without: Set<string>, only: string[], wish = ""): Product {
  if (!p.packs) return p;
  // "Not 6 x 64 oz, need 2 x 64 oz": one code, printed for both. The size they turned down goes, and the other keeps the code.
  const whole = (size?: string) => !!size && withoutSize(wish, size) !== wish;
  const twin = without.size > 0 ? p.packs.find((k) => k.also && without.has(k.code!) && (whole(k.size) || whole(k.also))) : undefined;
  const pick = twin && (whole(twin.size) ? twin.size : twin.also);
  const wants = (size?: string) => !!size && (twin ? size === pick : only.some((o) => fitsOnly(o, size)));
  const some = p.packs.some((k) => wants(k.size) || wants(k.also));
  let note: string | undefined;
  const packs = p.packs.flatMap((k) => {
    const code = k.code ?? SHARED_CODE.code;
    // "2 x 64 oz only": the code is printed for that pack too, so the count is what to confirm.
    if (some && wants(k.also) && !wants(k.size)) {
      note = `Ecolab prints more than one pack for ${code}. Confirm the ${k.also} with Harmon before you order.`;
      return [{ size: k.also!, code }];
    }
    if (some ? !wants(k.size) : without.has(code) || only.length > 0) return [];
    if (some && k.also && !wants(k.also)) note = `Ecolab prints more than one pack for ${code}. Confirm the ${k.size} with Harmon before you order.`;
    return [some && k.also && !wants(k.also) ? { size: k.size, code } : k];
  });
  // The size they turned down isn't said back to them.
  if (packs.length === 0 && only.length === 0) note = OTHER_SIZE;
  else if (packs.length === 0) note = `Only the ${new Intl.ListFormat("en").format([...new Set(p.packs.map((k) => k.size))])} ${p.packs.length > 1 ? "are" : "is"} listed. Ask Harmon about other sizes.`;
  // "6102047, no wipes": the code is printed for something else, and that isn't named again.
  else if (packs.some((k) => (k.code ?? SHARED_CODE.code) === SHARED_CODE.code) && SHARED_CODE.items.some((i) => i.id !== p.id && refused.has(i.id))) note = `${SHARED_CODE.code} is also printed for another item. Say this is the one you want.`;
  // "Gallons only", and it comes in three of them: which one is theirs to say.
  const which = packs.length > 1 && some && only.every((o) => JUST_A_UNIT.test(o));
  return packs.length === p.packs.length && !note && !which ? p : { ...p, packs, packsNote: note, ...(which && { which: "Which size?" }) };
}

/** What the items that read plainly by themselves match. Anything another part of the request names is left out, since that part may be a no. */
function plainMatches(wish: string, unsure: string[]): string[] {
  const all = parts(wish);
  // "Maybe Oasis 146 next time" has to read like "maybe bleach next time".
  const short = (part: string) => part.replace(LONG_NAMES, "item");
  const listed = new Set(all.filter(isListed).map(short));
  const plainly = new Set(partsToShow(all.map(short), (part) => listed.has(part)));
  // "We outgrew Smartpower": a word we don't know, said about it.
  const strange = (part: string) => (all.length > 1 || /\b(?:i|we|they|he|she|you|u|it|my|our)\b/i.test(part)) && unsure.some((w) => ` ${plain(part)} `.includes(` ${w.trim()} `));
  const clear = all.filter((part) => plainly.has(short(part)) && !strange(part));
  const others = all.filter((part) => !clear.includes(part));
  // An "only" in a part that isn't clear is about all of them.
  if (others.some((part) => /\b(?:only|just|strictly)\b/i.test(part))) return [];
  const named = [...search(others.map(readPart), ""), ...others.flatMap((part) => [...couldMean(part)])];
  // SMARTPOWER's sanitizer is chlorine too.
  return clear.length === 0 ? [] : search(clear.map(readPart), "").filter((id) => !named.includes(id) && !(id === "smartpower" && named.includes("ultra-san")));
}

/** Is every word one these rows are listed under? How many, and a pack printed on the row, are fine too. A size or a brand that isn't there is not. */
function allSaid({ code, words, groups }: Part, rows: Product[], strips: boolean) {
  if (groups.length > 1 || (groups.length === 0 && code.rows.length === 0) || OTHER_BRANDS.test(code.rest)) return false;
  const shown = new Set([...rows.map((p) => p.id), ...(strips ? ["strips"] : [])]);
  const said = new Set(words.spans.filter((s) => [...s.rows.keys()].some((id) => shown.has(id))).flatMap((s) => s.key.split(" ")));
  const mine = rows.filter((p) => code.rows.includes(p) || groups.some((g) => g.has(p.id)));
  const rest = mine.flatMap((p) => p.packs ?? []).reduce((t, k) => withoutSize(t, k.size), code.rest).replace(COUNT, " ").replace(PRICED, " ");
  return tokens(corrected(rest)).every((w) => PLAIN.has(w) || said.has(w) || words.spans.some((s) => RUN_ON.has(w) && s.key === RUN_ON.get(w)));
}
/** Found as what it is, but not what's on the row. */
const OTHER_BRANDS = /\b(?:[ck]h?l[oae]r[oae]x|purell|gojo|hobart|insinger|meiko|winterhalter|moyer diebel)\b/i;
