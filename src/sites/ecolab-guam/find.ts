import { splitOrder } from "../../kit/order.ts";
import { PRODUCTS, SHARED_CODE, type Product } from "./data.ts";
import { brokenRow, byHand, eachNumber, FOR_THE_OFFICE, highTemp, needs, type Need } from "./needs.ts";
import { ruledOut } from "./ruled-out.ts";
import { danger, reading, type Route } from "./safety.ts";
import { hasSize, withoutSize } from "./sizes.ts";
import { corrected, plain, single, tokens } from "./spelling.ts";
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
const AROUND = new Set(
  ("a about actually again ago all also always am an any anybody anyone anything are as ask available back bad badly be been before best better big both brand bring but buy by call came can cant case cheap cheaper check come coming commercial container cost could couple current currently customer daily day deal did different do does doesnt done dont drum each ecolab effective either else even ever every " +
    "few find first found full gal gallon get getting give go goes going good got great guam guy had happen harmon has have havent having heavy hello help here hey hi how id if ill im industrial instead into is isnt it its ive jug just keep kind know last left let lets like list little long look looking lot lots made make making many maybe me might month more morning most much must my " +
    "need needed needs next night not now of off offer office often ok okay old one only onto open option order ordering other our out oz pack pail per piece place please pls possible price pricing product products professional put quick quote ran really recommend refill regular replace replacement restaurant right run running safe safely said same say see sell selling send set several shop should show size some somebody someone something soon " +
    "sort start still stock stocked stop store stuff such supplies supply supplier sure take tell than thank thanks that thats the their them then there these they thing things think this those though through till today together tomorrow tonight too try trying two type until up urgent us use used using usually very via want wanted wants was way we week well went were weve what whats when where which while who why will within without wont work working works would x yes yesterday yet you your " +
    "asap bottle box carton carry dirty duty guest guests hafa adai kitchen kitchens staffs lb taste tasting smell smells smelly stink stinks white cloudy spotty streaky film residue ring mark haze hazy sticky slimy greasy new pit cartridge alcohol drinking lipstick spot washer table log appliance streak").split(" ").map(single),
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
      const model = run.every((r) => r.place) && NAMES.get(key)?.p.models?.includes(NAMES.get(key)!.says);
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
const parts = (text: string) =>
  splitOrder(alongWith(between(eachNumber(text.replace(/(?<=\d)\+(?=\p{L})/gu, " + ")))).replace(/\b(sink|pots?|spray) (?:&|and|n) (surface|pans?|wipe)\b/gi, "$1 $2").replace(/(?<=\s)n(?=\s)/gi, "and"), { names: PRODUCTS.map((p) => p.name) });

/** "3 cases of", "20 ctn", "2 boxes", "x3": how many, which is the buyer's to say. */
const COUNT =
  /(?<![\p{L}\p{N}.,/-])(?:\d{1,4}|a|an|one|two|three|four|five|six|seven|eight|nine|ten|half an?)\s?(?:cases?|cs|ctns?|cartons?|box(?:es)?|bx|ea|each|pcs|pieces?|packs?|pks?|pails?|buckets?|drums?|jugs?|bottles?|rolls?|dozens?|dz|doz)(?:\s+of)?(?![\p{L}\p{N}])|(?<![\p{L}\p{N}])x\s?\d{1,3}(?![\p{L}\p{N}])|^\s*\d{1,3}\s*x?\s+(?=\p{L}{3})(?!(?:comp|bay|basin|sink|rack|door|tank|gal|inch|liter)\p{L}*)/giu;

/** One item of the request: the codes in it, and the rows its words find. */
function readPart(part: string) {
  const code = findCodes(part);
  const words = cut(code.rest.replace(COUNT, " "));
  return { part, code, words, groups: partRows(words) };
}
type Part = ReturnType<typeof readPart>;

/** Set aside for tables, buckets and mops, where Ultra San isn't used. Another item in the order keeps it. */
const BY_HAND_OUT = new Set(["ultra-san"]);

function search(read: Part[], text: string): string[] {
  const groups = read.flatMap((r) => r.groups);
  for (const r of read) {
    const said = reading(r.part);
    const named = r.words.spans.some((s) => (s.rows.get("ultra-san") ?? 0) >= 20);
    if (!named && (byHand(said) || highTemp(said) || /\bsilver(?! ?fish)/.test(said))) for (const g of r.groups) if (g.size > 1 || !/\b(?:bleach|chlorine|clorox)\b/.test(said)) for (const id of BY_HAND_OUT) g.delete(id);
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

/** Set when nothing was typed but one thing's own name, or its code. */
export function onlyNames(query: string): Name | undefined {
  const asked = query.trim();
  if (/^#?[\d\s-]+$/.test(asked)) {
    const found = CODES.get(digits(asked));
    return found?.length === 1 ? { p: found[0]!, says: found[0]!.name } : undefined;
  }
  const key = keyOf(pieces(corrected(asked)));
  return NAMES.get(key) ?? NAMES.get(RUN_ON.get(key.replace(/ /g, "")) ?? "");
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
  /** Every word typed is accounted for. */
  understood: boolean;
}

/** The only words that can go by without changing the request. */
const PLAIN = new Set("a an the do does you u have got carry sell any some please pls i we need want can could get buy me us of hi hello and or for".split(" "));
/** Asking what it costs is asking about the item. */
const PRICED = /\b(?:what(?:['’]?s| is) the )?(?:prices?|cost)\s+(?:of|for|on)\b|\bhow much (?:is|are|for|does)\b(?=.*?)(?:\s+(?:the|a))?|\b(?:price|cost)\s*\??\s*$/gi;
/** Who, when and where. An order says these too, and they aren't something to look for. */
const AROUND_AN_ORDER = new Set(
  ("po ref account attn chef manager monday tuesday wednesday thursday friday saturday sunday mon tue wed thu fri sat sun weekend january february march april may june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec am pm noon morning afternoon " +
    "tumon tamuning dededo yigo hagatna agana barrigada mangilao yona talofofo inarajan merizo umatac agat piti asan sinajana ordot chalan pago mongmong toto maite saipan tinian rota deliver delivery pickup ship drop leave back door gate loading dock call text email").split(" ").map(single),
);
const nothingToFind = ({ part, code }: Part) =>
  (code.rows.length === 0 && code.unknown.length > 0) || (!/[^\p{Script=Latin}\p{N}\p{P}\p{S}\s]/u.test(part) && tokens(code.rest.replace(COUNT, " ")).every((w) => AROUND.has(w) || FOR.has(w) || PLAIN.has(w) || AROUND_AN_ORDER.has(w) || /^\d+$/.test(w))) || needs(part).length > 0;
/** The item as it was typed, without the amount. A long one is only the start of it: the whole of it is in the question. */
const short = (part: string) => {
  const says = part.replace(COUNT, " ").replace(/\s+/g, " ").replace(/^[\s,.;:-]+|[\s,.;:!?-]+$/g, "") || part;
  return says.length > 40 ? `${says.slice(0, 40).replace(/\s\S*$/, "")}…` : says;
};

/** Parts of the request that found nothing, as typed. */
const missed = (read: Part[]) => [...new Set(read.filter((r) => r.groups.every((g) => g.size === 0) && r.code.rows.length === 0 && !nothingToFind(r)).map((r) => short(r.part)))];
/** Each answers with the products that fit. */
const ADVICE = new Set<Need>(["silver", "heat", "counter", "sink"]);
const OFF_SKIN = new Set(["ultra-san", "oasis-146", "sink-surface"]);

/** Null when nothing was asked, which shows everything. Any mark at all is a question. */
export function find(query: string): Found | null {
  const asked = query.trim().replace(/[^\S\n]+/g, " ");
  if (!asked) return null;

  const need = needs(asked);
  const { ids: refused, packs: without, rest: wish, unread: no } = ruledOut(asked);
  // "Won't drain" is a fault, not a choice.
  const unread = no && !need.includes("repair");
  const read = parts(wish).map(readPart);
  const text = reading(asked);
  const named = namedIn(wish).map(({ p }) => p);
  const low = (p: Product) => p.id === "ultra-san";
  let unknown = [...new Set(read.flatMap((r) => r.code.unknown))];

  let rows = named;
  let strips = false;
  let shared = false;
  let also: string[] = [];
  let found = false;
  if (unread || need.some((n) => n === "hurt" || n === "spill" || n === "mix" || n === "emergency")) rows = [];
  else if (need.includes("repair")) rows = [...(brokenRow(text) ? [byId(brokenRow(text)!)] : []), ...named];
  else if (need.includes("silver")) rows = [byId("hand-dishwashing"), ...named];
  else if (need.includes("heat")) rows = [byId("dishmachines"), ...named];
  else if (need.includes("counter")) rows = [...named, byId("oasis-146"), byId("sink-surface")];
  else if (need.includes("sink")) rows = [...named, byId("oasis-146")];
  const advice = !unread && need.some((n) => ADVICE.has(n) || n === "repair");
  if (advice && read.length > 1) {
    // "Bleach for counters, hand soap, degreaser": the advice is for one item, and the others are listed too.
    const advised = new Set(rows);
    const others = read.filter((r) => (need.includes("repair") ? new RegExp(COUNT.source, "iu").test(r.part) || /\b(?:need|order|send|reorder)\b/i.test(r.part) : !needs(r.part).some((n) => ADVICE.has(n))));
    rows = [...advised, ...search(others, "").filter((id) => id !== "strips" && !(id === "ultra-san" && !named.some(low))).map(byId)];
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
    shared = !!both && meant.length !== 1;
    const codes = looking.flatMap((r) => (r === both && meant.length > 0 ? meant : r.code.rows));
    rows = [...new Set([...codes, ...ids.filter((id) => id !== "strips").map(byId)])];
    if (rows.length === 0 && !strips) {
      const start = digits(asked);
      const typing = start.length >= 4 && start === asked.replace(/[\s#-]/g, "");
      rows = PRODUCTS.filter((p) => p.packs?.some((k) => (typing ? k.code && digits(k.code).startsWith(start) : hasSize(asked, k.size))));
      if (typing && rows.length > 0) unknown = [];
    } else also = missed(looking);
  }
  if (need.includes("ranges") && !/\b(?:strips?|paper|kit)\b/.test(text)) strips = false;
  if (/\b(?:test|testing) (?:strips?|paper|kit)\b|\b(?:chlorine|quat) strips?\b/.test(text) && !unread && !need.some((n) => n === "reading" || n === "mix" || n === "hurt" || n === "spill")) strips = true;

  const hot = need.includes("heat") || (highTemp(text) && !/\blow ?temp/.test(text));
  // For an item of its own in a list, it stays. For "sanitizer" and a table in one breath, it doesn't.
  const hands = byHand(text) && read.length === 1 && !named.some(low);
  // Their labels say to keep them off skin, so they're no answer to what's for skin.
  const forSkin = /\b(?:on|for|to) (?:the |my |our |your )?(?:skin|hands?)\b(?! (?:soaps?|sanitizer|towels?|care|dish\w*|wash\w*|wip\w*|dryers?|lotion|held))/.test(text);
  if (forSkin && found && /\bsanitizer\b/.test(text)) rows.push(byId("hand-care"));
  rows = [...new Set(rows)].filter((p) => !refused.has(p.id) && !(low(p) && (hot || hands || need.includes("silver"))) && !(forSkin && OFF_SKIN.has(p.id)));
  // A size only decides the order. It never picks a pack.
  const fits = (p: Product) => Number(!!p.packs?.some((k) => hasSize(asked, k.size)));
  rows.sort((a, b) => fits(b) - fits(a));
  // All that was found is what they ruled out.
  const nothingLeft = refused.size > 0 && rows.length === 0 && !strips;

  const exact = rows.length > 0 && !strips && rows.every((p) => named.includes(p));
  const understood = found && need.length === 0 && refused.size === 0 && without.size === 0 && wish === asked && unknown.length === 0 && also.length === 0 && read.length > 0 && read.every((r) => allSaid(r, rows, strips));
  return { asked, rows, strips, needs: need, routes: need.includes("hurt") ? (danger(asked)?.routes ?? []) : [], without, exact, shared, unknown: unread ? [] : unknown, also, unread: unread || nothingLeft, understood };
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
const OTHER_BRANDS = /\b[ck]h?l[oae]r[oae]x\b/i;
