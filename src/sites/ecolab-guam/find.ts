import { PRODUCTS, SHARED_CODE, type Product } from "./data.ts";
import { brokenRow, byHand, FOR_THE_OFFICE, highTemp, needs, reading, withoutQuestion, type Need } from "./needs.ts";
import { ruledOut } from "./ruled-out.ts";
import { fits, sized, type Size } from "./sizes.ts";
import { corrected, plain, single, tokens } from "./spelling.ts";
import { STRIPS, WORDS, type Words } from "./words.ts";

/*
 * The search. Each row lists the words that mean it, by hand. First a row has to account for every
 * word typed, so nothing is found through a warning, a description or half of a name ("bucket" isn't
 * "mop bucket"). Only when that finds nothing are the words the site doesn't know let go, and then
 * one of the words left has to be a real clue ("sunscreen"), not one that fits anything ("cleaner").
 *
 * This only decides what is shown. What the buyer sends is always what they typed (see questions.ts).
 */

/** Typed in full they're other things. They only start like something here. */
const NOT_A_START = new Set("man line large high hard cut war wait train soft speed count cloud single touch term bath bed bee blue bucket can car chemical deli dip drain dry egg fab food fruit gas hot ice kit kitchen low mac metal mini multi pant pep ramen rest rin san sheet sing small spa spot sun tow wash wet".split(" "));
/** Said around the thing, never the thing itself. */
const FILLER = new Set(
  ("a about actually again ago all also always am an and any anybody anyone anything are around as ask at away back bad badly be been before being best better between big both brand bring but buy by call came can cant case cheap cheaper check come coming commercial connect container cost could couple current currently customer " +
    "daily day deal did different do does doesnt done dont drum each ecolab effective either else even ever every everything few find first for found from full gal gallon get getting give go goes going good got great guam guy had handle happen harmon has have havent having heavy hello help here hey hi how hows i id if ill im in industrial inside instead into is isnt it its ive " +
    "jug just keep kind know large last left let lets like list little long look looking lot lots low made make making many maybe me mess might month more morning most much must my near need needed needs new next night not now of off office often ok okay old on one only onto open or order ordering other our out over " +
    "pack pail per place please pls possible price pricing product professional put quick quote ran really recommend recommended refill regular replace replacement restaurant right run running safe safely said same say see sell selling send set several shop should show some somebody someone something soon sort start still stock stocked stop store stuff such supplies supply supplier sure " +
    "take tell than thank thanks that thats the their them then there these they thing things think this those though through till to today together tomorrow tonight too try trying two type under until up urgent us use used using usually very via want wanted wants was way we week well went were weve what whats when where which while who why will with within without wont work working works would yes yesterday yet you your " +
    "asap bottle box carton carry cafe cafeteria clean dirty duty heres house kitchen kitchens lately offer place available availability guest guests hafa adai staffs stuffs tote table tables room storeroom storage lobby taste tastes tasting smell smells smelly stink stinks").split(" ").filter((w) => !["low", "large", "clean", "new"].includes(w))
    .flatMap((w) => [w, single(w)]),
);
/** Words that fit too many things to go on when something beside them isn't known here. */
const TOO_WIDE = new Set(
  ("automatic bar blue bowl bucket chemical cleaner cloth commercial concentrate control counter detergent disposable dispenser dish equipment filter floor foam food glass hand hotel hygiene ice kit laundry linen liquid machine manual mat metal mop pan paper polish pot powder problem rack rag resort rinse roll sink soap soda solid solution spray staff steel strip surface system test toilet towel wash water wipe yellow").split(" "),
);
/** What's wrong with it, which says nothing about what it is. */
const SIGNS = new Set("white cloudy spot spotty streak streaky film lipstick residue buildup ring mark haze hazy greasy sticky slimy".split(" "));
/** Not on this page, whatever is typed with them. "Coffee stains" are found before this is asked. */
const NOT_HERE =
  /\b(?:ovens?|griddle|smoker|grill|fryer|hood|vent|pool|jacuzzi|window|windshield|carpet|rug|wax|stripper|coffee|espresso|freshener|tablet|tab|pod|trash|garbage|napkin|glove|apron|hairnet|shampoo|lotion|conditioner|cooker|thermometer|mask|car|truck|boat|salt|rust|mold|drain|brush|broom|sponge|scrubber|uniform|disinfect\w*|ice machine|juice|necklace|jewelry|mosquito|gecko|spider)\b|\bgrease trap\b|\b(?:paper|bath|hand|beach) towel\b|\btoilet paper\b|\bsanitizer wipe\b|\bwater softener\b|\b(?:laundry|clothe) (?:\w+ )*(?:bleach|chlorine)\b|\b(?:bleach|chlorine) (?:\w+ )*(?:laundry|clothe|linen|sheet|bedding|uniform|apron|tablecloth|white(?! (?:residue|spot|film|scale|ring)))\b/;
/** A number after one of these is a model. A model that isn't listed isn't a slip for one that is. */
const NUMBERED = new Set("oasis omega es elt eht uht ult eclw u ec aquanomic code reg item sku".split(" ").map(single));
const NAMES_US = new Set(["ecolab", "product", "guam", "harmon"]);
/** Around the thing, when it's being asked for. They never decide what is found. */
const ASKING =
  /\b(?:how much (?:is|are|does|do|for)|prices?|pricing|costs?|quotes?|quotation|deliver(?:y|ies|s|ed|ing)?|ship(?:s|ping|ped)?|pick(?:ing)? ?(?:it |them )?ups?|pickups?|(?:spare |replacement )?parts?|spares?|mix(?:ing)? ratio|mix(?:ing)?(?! drink)|dilut(?:e|ion|ing)|ratio|dos(?:e|age|ing)|directions|instructions|how (?:much|many) (?:oz|ounces?|cups?|pumps?|caps?)|how much|salad bar|(?:in|at) (?:the |my |our |a )?(?:dish|wash|dining|prep|break|store|locker) ?(?:room|area|pit|station))\b/gi;
const AMOUNT = String.raw`(?:\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|couple|dozen)`;
/** "2 cases of", "a drum of". How many to buy isn't the size of one. */
export const QUANTITY = new RegExp(String.raw`\b${AMOUNT} (?:cases?|boxes|box|bottles?|jugs?|pails?|drums?|cartons?)\b(?: of\b)?`, "gi");
const GALLONS = String.raw`(?:\d+(?:\.\d+)?[ -]?|(?:an?|per|each|one|two|three|four|five|six|eight|ten|twelve|fifteen|twenty)[ -])(?:g|gal|gals|gallons?|l|liters?|litres?|qts?|quarts?)\.?`;
/** The size of a sink, or of the water in it, isn't a pack. */
const OF_WATER = new RegExp(String.raw`\b${GALLONS} (?:of )?(?:(?:hot|warm|cold|tap) )?(?:water|sinks?|tanks?|tubs?|basins?|compartments?|coolers?|solution)\b`, "gi");
const DATES = /\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?\b|\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b(?!\s*(?:oz|gal|l\b|in\b|"))|\b\d{1,2}(?:st|nd|th)\b|\b\d{1,2}(?::\d\d)? ?(?:am|pm)\b/gi;

const kept = (words: string[]) => words.filter((w) => !FILLER.has(w));

interface Row {
  id: string;
  is: string[][];
  also: string[][];
  with: string[];
  /** The same words as someone types them, for a word that isn't finished yet. */
  starts: string[];
}

const compile = (id: string, { is, also = [], with: along = "" }: Words, more: string[] = []): Row => ({
  id,
  is: [...is, ...more].map((t) => kept(tokens(t))).filter((t) => t.length > 0),
  also: also.map((t) => kept(tokens(t))).filter((t) => t.length > 0),
  with: along.split(" ").map(single),
  starts: [...is, ...more].map(plain),
});

const ROWS = PRODUCTS.map((p) => compile(p.id, WORDS[p.id]!, [p.name, ...(p.names ?? []), ...(p.models ?? [])]));
const STRIP_ROW = compile("strips", STRIPS);
const EVERY = [...ROWS, STRIP_ROW];

/** The pests on this page, by their one-word names. */
const PESTS = new Set(["cockroach", "roach", "rat", "mouse", "mice", "rodent", "fly", "ant", "termite"]);

/** The row's terms inside what was typed, longest first and no word used twice. */
function terms(row: Row, typed: string[]) {
  const left = [...typed];
  const found: { term: string[]; worth: number }[] = [];
  const all = [...row.is.map((term) => ({ term, worth: 10 })), ...row.also.map((term) => ({ term, worth: 3 }))];
  for (const t of all.sort((a, b) => b.term.length - a.term.length || b.worth - a.worth)) {
    const rest = [...left];
    if (!t.term.every((w) => rest.includes(w) && rest.splice(rest.indexOf(w), 1))) continue;
    left.splice(0, left.length, ...rest);
    found.push(t);
  }
  return { found, left, worth: found.reduce((sum, { term, worth }) => sum + worth * term.length + (term.length - 1) * 2, 0) };
}
const anyOrder = (row: Row, typed: string[]) => {
  const { left, worth } = terms(row, typed);
  return left.length > 0 ? 0 : worth - 1;
};

/** How well a row's own words account for everything typed. 0 when any word is left over. */
function score(row: Row, typed: string[]): number {
  if (typed.length === 0) return 0;
  const best: number[] = [0];
  for (let end = 1; end <= typed.length; end += 1) {
    best[end] = -1;
    for (const [terms, worth] of [[row.is, 10], [row.also, 3]] as const) {
      for (const term of terms) {
        const start = end - term.length;
        if (start < 0 || best[start]! < 0 || !term.every((w, i) => w === typed[start + i])) continue;
        const total = best[start]! + worth * term.length + (term.length - 1) * 2;
        if (total > best[end]!) best[end] = total;
      }
    }
  }
  // The same words the other way round: "soap for the dish machine".
  const total = best[typed.length]! > 0 ? best[typed.length]! : typed.length > 1 ? anyOrder(row, typed) : 0;
  const exact = row.is.some((term) => term.join() === typed.join());
  return total <= 0 ? 0 : total + (exact ? 50 : 0);
}

/** Any dish machine model, however it's spaced: "es 2000 ht". */
const MODELS = new RegExp(
  `\\b(?:${PRODUCTS.flatMap((p) => p.models ?? []).sort((a, b) => b.length - a.length).map((m) => plain(m).replace(/([a-z])(?=\d)|(\d)(?=[a-z])/g, "$1$2 ").split(" ").join(" ?")).join("|")})\\b`,
  "g",
);

const digits = (text: string) => text.replace(/\D/g, "");

/* ---------- Finding ---------- */

export interface Found {
  asked: string;
  rows: Product[];
  /** The test strips answer, which isn't a product. */
  strips: boolean;
  /** What has to be said first. */
  needs: Need[];
  /** The code typed is printed for two things. */
  shared?: boolean;
  /** Whole order codes, digits only. */
  codes: string[];
  /** Codes that aren't on this page, as typed. */
  unknown: string[];
  /** The size typed, whether or not it's a listed one. */
  size?: Size;
  /** Every word typed is one these rows are listed under. */
  exact: boolean;
}

type Match = Pick<Found, "rows" | "strips"> & { exact?: boolean };
const NONE: Match = { rows: [], strips: false };
const byId = (id: string) => PRODUCTS.find((p) => p.id === id)!;
const some = (found: Match | undefined): found is Match => !!found && (found.rows.length > 0 || found.strips);

function ranked(typed: string[]): Product[] {
  const by = (worth: (row: Row) => number) =>
    ROWS.map((row, order) => ({ row, order, score: worth(row) }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score || a.order - b.order)
      .map((r) => byId(r.row.id));
  const whole = by((row) => score(row, typed));
  // "rat traps" is about rats, though nothing here is a trap. "traps" alone is about nothing here.
  return whole.length > 0 ? whole : by((row) => score(row, typed.filter((w) => !row.with.includes(w))));
}

/** Rows that account for everything typed. */
function whole(typed: string[]): Match | undefined {
  if (typed.length === 0) return undefined;
  // "chlorine strips" is about strips. A bar mat strip only answers a plain "strips".
  const strips = score(STRIP_ROW, typed) > 0 && STRIP_ROW.is.some((term) => typed.some((_, i) => term.every((w, j) => w === typed[i + j])));
  const found = { rows: ranked(typed), strips };
  return some(found) ? found : undefined;
}

/** A sentence: go by the words the site knows, when at least one of them is a real clue. */
function partly(typed: string[]): Match | undefined {
  const text = typed.join(" ");
  // "Flies in the bar drain" is about the flies.
  if (typed.some((w) => PESTS.has(w))) return { rows: [byId("pest-elimination")], strips: false };
  if (NOT_HERE.test(text)) return undefined;
  if (typed.some((w, i) => /^\d+$/.test(w) && (w.length >= 4 || NUMBERED.has(typed[i - 1] ?? "")) && !EVERY.some((row) => row.is.some((term) => term.includes(w))))) return undefined;
  const near = EVERY.map((row) => {
    const { found, left, worth } = terms(row, typed);
    const names = found.filter((f) => f.worth === 10);
    return { row, clue: names.some(({ term }) => term.length > 1 || !TOO_WIDE.has(term[0]!)), worth: names.length > 0 ? worth + left.filter((w) => row.with.includes(w)).length : 0 };
  });
  const best = Math.max(...near.map((n) => n.worth));
  if (!near.some((n) => n.clue && n.worth >= best * 0.7)) return undefined;
  const close = near.filter((n) => n.worth >= best * 0.7).sort((a, b) => b.worth - a.worth);
  return { rows: close.filter((n) => n.row !== STRIP_ROW).map((n) => byId(n.row.id)), strips: close.some((n) => n.row === STRIP_ROW) };
}

/** Every whole order code and EPA number in the text, and what is left without them. */
function findCodes(query: string) {
  const rows: Product[] = [];
  const codes: string[] = [];
  let rest = query;
  for (const p of PRODUCTS) {
    const reg = p.reg && /(\d+)-(\d+)$/.exec(p.reg)!;
    const epa = !reg ? undefined : new RegExp(String.raw`(?:\bepa\W*)?(?:\breg\w*\W*)?(?:\bno\W*)?(?<![\d-])${reg[1]}[\s-]?${reg[2]}(?![\d]|-\d)`, "i");
    if (epa?.test(rest)) {
      rows.push(p);
      rest = rest.replace(epa, " ");
    }
  }
  for (const code of new Set([SHARED_CODE.code, ...PRODUCTS.flatMap((p) => p.packs?.flatMap((k) => (k.code ? [digits(k.code)] : [])) ?? [])])) {
    const printed = new RegExp(String.raw`#?(?<![\d-])${[...code].join("[\\s-]?")}(?![\d]|-\d)`);
    if (!printed.test(rest)) continue;
    codes.push(code);
    rest = rest.replace(printed, " ");
    rows.push(...(code === SHARED_CODE.code ? SHARED_CODE.items.map((i) => byId(i.id)) : PRODUCTS.filter((p) => p.packs?.some((k) => k.code && digits(k.code) === code))));
  }
  // The rest of the long numbers, except phone numbers.
  const unknown = (rest.replace(/\(?\b671\)?[\s.-]*\d{3}[\s.-]?\d{4}\b|\b\d{3}-\d{4}\b|\b(?:19|20)\d\d-\d{1,2}-\d{1,2}\b|\b969\d\d\b|\b1?-?800-\d{3}-\d{4}\b/g, " ").match(/(?<![\d.-])(?:\d{5,}(?:-\d+)*|\d{3,}(?:-\d+)+)(?![\d])/g) ?? []) as string[];
  return { rows: [...new Set(rows)], codes, unknown, rest: rest.replace(/#/g, " ").replace(/\s+/g, " ").trim() };
}

/** Still typing a code: 4 digits and up, and nothing else in the box. */
function startOfCode(query: string): Product[] {
  const code = digits(query);
  if (code.length < 4 || code !== query.replace(/[\s#-]/g, "")) return [];
  return PRODUCTS.filter((p) => p.packs?.some((k) => k.code && digits(k.code).startsWith(code)));
}

/** The product or the job in some text, without its size. */
function lookUp(text: string, deep = true): Match | undefined {
  const typed = kept(tokens(text));
  if (typed.length === 0) return undefined;
  // "Delimer for the ES-2000" is about the delimer.
  const plainly = plain(text).replace(MODELS, " dish machine ");
  const besides = plainly !== plain(text) && whole(kept(tokens(plainly)));
  if (besides && besides.rows[0]?.id !== "dishmachines") return besides;
  const every = whole(typed);
  if (every) {
    // "Bleach and test strips" is two things.
    const more = every.strips && /,|\s(?:and|&)\s/.test(text) ? text.split(/,|\s(?:and|&)\s/).flatMap((part) => whole(kept(tokens(part)))?.rows ?? []) : [];
    return { ...every, rows: [...new Set([...every.rows, ...more])], exact: typed.length === tokens(text).length };
  }

  // Run together: "solidpowerxl", "uht".
  const joined = typed.join("");
  const run = joined.length >= 3 ? EVERY.filter((row) => row.is.some((term) => term.join("") === joined)) : [];

  // The last word may not be finished: "oas", "pest eli".
  const start = plain(text);
  if (start.length >= 3 && !NOT_A_START.has(start)) {
    const near = [...new Set([...run, ...EVERY.filter((row) => row.starts.some((s) => s.startsWith(start)))])];
    if (near.length > 0) return { rows: near.filter((row) => row !== STRIP_ROW).map((row) => byId(row.id)), strips: near.includes(STRIP_ROW), exact: run.length > 0 };
  }

  const right = corrected(text);
  const fixed = kept(tokens(right));
  const spelled = right !== text ? whole(fixed) : undefined;
  if (spelled) return spelled;
  if (!deep) return undefined;

  // Two things at once: "bleach, bar mats", "gloves and roach spray".
  const parts = text.split(/[,;+/]|\s(?:and|or|&)\s/i).map((part) => part.trim()).filter(Boolean);
  const each = parts.length > 1 ? parts.map((part) => lookUp(part, false)).filter(some) : [];
  if (each.length > 0) return { rows: [...new Set(each.flatMap((f) => f.rows))], strips: each.some((f) => f.strips) };

  return whole(fixed.filter((w) => !SIGNS.has(w))) ?? partly(fixed);
}

/** Products typed by name, not by what they do. */
const typedByName = (query: string) => PRODUCTS.filter((p) => [p.name, ...(p.names ?? []), ...(SHORT[p.id] ?? [])].some((name) => includes(corrected(query), name)));
const SHORT: Record<string, string[]> = { "oasis-146": ["Oasis 146", "Multi-Quat"], "sink-surface": ["Sink & Surface"], "orange-force": ["Orange Force", "Oasis 137"], "dry-wipe": ["dry wipe"], "blue-towel": ["blue towel"], "bar-glass": ["bar glass detergent"] };

/** Null when nothing was asked, which shows everything. */
export function find(query: string): Found | null {
  const asked = query.trim().replace(/\s+/g, " ");
  if (!asked) return null;
  if (tokens(asked).every((w) => NAMES_US.has(w))) return null;

  const need = needs(asked);
  /** What they want, without what they said they don't. */
  const { ids: refused, rest: wish } = ruledOut(asked);
  const code = findCodes(wish);
  const base = { asked, needs: need, codes: code.codes, unknown: code.unknown };
  const result = (match: Match, more: Partial<Found> = {}): Found => ({ ...base, exact: false, ...match, ...more, rows: [...new Set(match.rows)].filter((p) => !refused.has(p.id)) });
  const named = () => [...new Set([...code.rows, ...typedByName(wish)])];
  const text = reading(asked);

  // Nothing is offered for a mixture. A list with two things in it still shows both.
  if (need.includes("mix") || need.includes("mix-other")) {
    const list = /\b(?:and|&)\b|[,&+]/.test(asked) && !/\b(?:mix|combin|together|blend|add|pour|can|with|safe)\w*\b/i.test(asked);
    const parts = list ? asked.split(/,|&|\+|\sand\s/i).map((part) => lookUp(part, false)) : [];
    return result(parts.length > 1 && parts.every(some) ? { rows: parts.flatMap((p) => p!.rows), strips: false } : NONE);
  }
  if (need.includes("repair")) {
    const row = brokenRow(text);
    return result({ rows: row ? [byId(row)] : [], strips: false });
  }
  if (need.includes("silver")) {
    // A name typed with it is shown too, under the warning. "Polish" for silver isn't steel polish.
    return result({ rows: [byId("hand-dishwashing"), ...named()], strips: /\btest|\bstrips\b/i.test(asked) && /\bstrips?\b/i.test(asked) });
  }
  if (need.includes("heat")) {
    return result({ rows: [byId("dishmachines"), ...named().filter((p) => p.id !== "ultra-san" && p.id !== "dishmachines")], strips: /\b(?:strips?|test)\b/.test(text) });
  }
  if (need.some((n) => FOR_THE_OFFICE.has(n)) || need.includes("reading")) return result({ rows: named(), strips: false });

  /** What fits: nothing low-temp for a high-temp machine, and nothing for a dispenser to wipe down a table. */
  const fitting = (rows: Product[]) => rows.filter((p) => p.id !== "ultra-san" || !(highTemp(text) || (byHand(text) && !code.rows.includes(p) && !typedByName(wish).includes(p))));

  if (code.rows.length > 0) {
    if (code.codes[0] !== SHARED_CODE.code || code.codes.length > 1) return result({ rows: fitting(code.rows), strips: false }, { exact: code.rest === "" });
    // "6102047 canisters" already says which.
    const meant = ranked(kept(tokens(code.rest))).filter((p) => code.rows.includes(p));
    return meant.length === 1 ? result({ rows: meant, strips: false }) : result({ rows: code.rows, strips: false }, { shared: true, exact: code.rest === "" });
  }
  const started = startOfCode(wish);
  if (started.length > 0) return result({ rows: started, strips: false }, { unknown: [] });

  if (wish !== asked && tokens(wish).length === 0) return result(NONE);

  const { size, rest } = sized(
    wish
      .replace(DATES, " ")
      .replace(OF_WATER, " ")
      .replace(QUANTITY, " ")
      .replace(/\b\d+\s*(?:-|to)?\s*\d*\s*(?=ppm\b)/gi, ""),
  );
  let wanted = (size ? rest.replace(/\b(?:buckets?|size|refills?)\b/gi, " ") : rest).replace(ASKING, " ").replace(/\s+/g, " ").trim();
  if (need.includes("sheets") || need.includes("ranges")) wanted = withoutQuestion(plain(wanted));
  // Ultra San isn't for a table, but the page may have a sanitizer that is.
  if (need.includes("automatic") && !typedByName(wish).some((p) => p.id === "ultra-san")) wanted = corrected(wanted).replace(/\b(?:bleach|chlorine)(?: sanitizers?)?\b/gi, "sanitizer");

  if (kept(tokens(wanted)).length === 0) {
    const rows = size ? PRODUCTS.filter((p) => p.packs?.some((k) => fits(k.size, size))) : [];
    return result({ rows: fitting(rows), strips: false }, { size, exact: wanted === "" });
  }

  // The size can say which thing it is: "12 rolls", "56 wipes".
  const found = lookUp(wanted) ?? (size?.things ? { rows: PRODUCTS.filter((p) => p.packs?.some((k) => fits(k.size, size))), strips: false } : NONE);
  const rows = fitting(found.rows);
  const right = size ? rows.filter((p) => p.packs?.some((k) => fits(k.size, size))) : [];
  return result({ ...found, rows: right.length > 0 ? right : rows }, { size, exact: !!found.exact && wanted === asked });
}

/** Does what was typed include this name? */
function includes(typed: string, name: string) {
  return ` ${tokens(typed).join(" ")} `.includes(` ${tokens(name).join(" ")} `);
}
/** The one pack that agrees with what was typed. Never the nearest. */
export const packOf = (p: Product, found: Found) => {
  if (found.codes.includes(SHARED_CODE.code)) {
    const shared = SHARED_CODE.items.find((i) => i.id === p.id);
    if (shared) return p.packs?.find((k) => k.size === shared.pack);
  }
  const coded = p.packs?.filter((k) => k.code && found.codes.includes(digits(k.code))) ?? [];
  if (coded.length > 0) return coded.length === 1 ? coded[0] : undefined;
  const right = found.size ? (p.packs?.filter((k) => fits(k.size, found.size!)) ?? []) : [];
  return right.length === 1 ? right[0] : undefined;
};
/** A size was typed that this product isn't listed in. */
export const notListed = (p: Product, found: Found | null) => (found?.size && p.packs && !p.packs.some((k) => fits(k.size, found.size!)) ? found.size.says : undefined);
