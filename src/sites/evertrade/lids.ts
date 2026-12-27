import { LID_NOTE } from "./fit";
import { codeOf, decimal, flat, item, ITEMS, type Item } from "./lib";
import { refusedIn } from "./numbers";
import { LID_KIND, openingOf, PAIRS, type CupLids, type Family } from "./pairs";

/**
 * A search about cups or containers and their lids. It never says what fits. It works out which cups were named
 * and shows those rows of the lid chart: each cup, then the lids listed for that cup and no others.
 */
export interface Chart {
  cups: CupLids[];
  /** Containers that come with their lids. */
  sold: Item[];
  /** Lids typed by code that none of these cups list. */
  lids: Item[];
  /** No cup has everything that was typed, so these are the nearest. */
  closest: boolean;
}

/* ---------- Words ---------- */

const MATERIAL: [RegExp, Family][] = [
  [/^(?:paper|hot|coffee|espresso|latte|cappuccino|tea|cocoa)$/, "hot"],
  [/^(?:clear|plastic|cold|iced|ice|brew|soda|smoothie|boba|milkshake|shake|juice|frappe|pet)$/, "clear"],
  [/^(?:foam|styrofoam|styro)$/, "foam"],
  [/^(?:portion|sauce|souffle|ramekins?|condiment|dipping|dip|dressing|finadene|jello)$/, "portion"],
  [/^gourmet$/, "tub"],
];
const MICRO = /^(?:microwavable|microwaveable|microwave)$/;
const NOUN: [RegExp, "cup" | "container" | "bowl"][] = [
  [/^(?:cups?|shots?)$/, "cup"],
  [/^(?:containers?|tubs?|deli|food|soup|saimin|noodle|ramen)$/, "container"],
  [/^bowls?$/, "bowl"],
];
const LID = /^(?:lids?|tops?|covers?)$/;
type Kind = "flat" | "nohole" | "sipper" | "dome" | "domeclosed" | "hot" | "straw" | "plain";
/** Word lists with no built-in names, so "constructor" is only a word. */
const list = <T,>(words: Record<string, T>): Record<string, T | undefined> => Object.assign(Object.create(null) as Record<string, T>, words);
const STYLE = list<(kind: Kind) => boolean>({
  dome: (k) => k === "dome" || k === "domeclosed" || k === "hot",
  flat: (k) => k === "flat" || k === "nohole",
  nohole: (k) => k === "nohole" || k === "domeclosed",
  sipper: (k) => k === "sipper" || k === "hot",
  strawless: (k) => k === "sipper",
  straw: (k) => k === "straw" || k === "flat" || k === "dome",
});
const SAID_AS = list<string>({ domed: "dome", domes: "dome", sippy: "sipper", sip: "sipper", hole: "straw", holes: "straw", slot: "straw", slots: "straw" });
/** Makers printed in a name. */
const BRAND = /^(?:karat|dart|convermex)$/;
/** Words that say nothing about which cup or lid. */
const QUIET = new Set(
  ("for the a an of my our your to go takeaway takeout with and or that which what whats fit fits fitting goes on oz mm in size sized rim rims disposable drink drinks beverage use used please kind type types need needs i we it its this these those " +
    "does do will would can could is are there any one ones same match matching matches compatible also only both you have has work works take takes get want looking some come comes together my me if than then correct right proper listed white black generic ounce ounces millimeter " +
    "interchangeable swap but as well each every all other different either how about know tell put lid them they not no pls hi hello from hey just like between okay ok sleeve sleeves case cases know price prices pricing cost costs quote stock").split(" "),
);
/** A question about what goes with what, not a list of things to buy. */
export const FIT = /\b(?:fits?|fitting|works?|goes|go (?:on|with)|compatible|match(?:es|ing)?|interchang\w*|swap|same (?:lid|rim|size|top|cover)s?|one (?:lid|top) for|do i need|which (?:lid|cup)|what (?:lid|cup)|what goes)/i;

/* ---------- Codes ---------- */

const CUP_CODES = PAIRS.flatMap((cup) => cup.ids).map((id): [number, string] => [id, flat(codeOf(id))]);
function cupByCode(word: string): number | undefined {
  const typed = flat(word);
  if (typed.length < 3 || !/\d/.test(typed) || !/[a-z]/.test(typed)) return undefined;
  const exact = CUP_CODES.find(([, code]) => code === typed || code === `c${typed}`);
  if (exact) return exact[0];
  const start = CUP_CODES.filter(([, code]) => typed.length > 3 && code.startsWith(typed) && !code.startsWith("ck"));
  return start.length === 1 ? start[0]![0] : undefined;
}
/** Each lid's code: whole, without its "C-", or the short code before or inside a bracket. */
const LID_CODES = new Map<string, number[]>();
for (const id of LID_KIND.keys()) {
  const code = codeOf(id);
  for (const name of new Set([flat(code), ...code.split(/[()]/).map(flat), flat(code.replace(/^C-/, ""))])) if (name) LID_CODES.set(name, [...(LID_CODES.get(name) ?? []), id]);
}
function lidByCode(word: string): number[] | undefined {
  const typed = flat(word);
  if (typed.length < 3 || !/\d/.test(typed) || !/[a-z]/.test(typed)) return undefined;
  const exact = LID_CODES.get(typed);
  if (exact || typed.length < 6) return exact;
  // "C-KDL96" is the start of one lid's code only.
  const starts = new Set([...LID_CODES].filter(([code]) => code.startsWith(typed)).map(([, ids]) => codeOf(ids[0]!)));
  return starts.size === 1 ? LID_CODES.get(flat([...starts][0]!)) : undefined;
}

/* ---------- Reading ---------- */

/** One cup as it was described: "12 oz hot cup". */
interface Clause {
  cups: number[];
  oz: [number, number][];
  mm: number[];
  /** The rim was said of the lid: "a 98 mm lid". */
  ofLid: boolean;
  families: Family[];
  micro: boolean;
  noun?: "cup" | "container" | "bowl";
  shape?: "tall" | "squat";
}
interface Reading {
  clauses: Clause[];
  lidCodes: number[][];
  style: string[];
  color?: "white" | "black";
  /** Rims said of a lid: "98mm flat lids". */
  rims: number[];
  /** Styles, colors, materials and codes ruled out: "not dome". */
  anti: string[];
  banned: number[];
  /** Words the cups and lids don't answer to. */
  odd: string[];
  lidWord: boolean;
  fit: boolean;
}
const RIM_SIZES = new Set(PAIRS.flatMap((cup) => cup.mm ?? []));

/** Whether a lid has the shape a word names: "dome", "flat", "sipper". */
export const shapeOf = (word: string, id: number) => /^(?:domed?|flat|sipper)$/.test(word) && LID_KIND.has(id) && STYLE[SAID_AS[word] ?? word]!(LID_KIND.get(id)!);

/** A material they ruled out, by the name the list prints: "no foam" is also the styrofoam container and the lid for it. */
const madeOf = (words: string[], id: number) => words.some((word) => /^(?:foam|styrofoam|styro|plastic|paper)$/.test(word) && new RegExp(/^(?:foam|styro)/.test(word) ? "foam" : `\\b${word}\\b`, "i").test(item(id).title));

/** Takes a search apart. Each cup described is a clause of its own. */
function read(query: string): Reading {
  let text = decimal(query.replace(/(\d),(?=\d{3}\b)/g, "$1")).toLowerCase().replace(/souffl[eé]/g, "souffle").replace(/fi[nñ]adene/g, "finadene").replace(/[’']/g, "");
  text = text
    .replace(/\b(?:no|not|non|without|w\/o|minus|zero)[- ]+(?:(?:a|the|any|with|have) )*(?:straw[- ])?(?:holes?|slots?|openings?)\b(?: for (?:a |the )?straws?\b)?|\b(?:hole|slot)[- ]?less\b|\bhole[- ]free\b|\bsolid\b|\bclosed\b/g, " nohole ")
    .replace(/\bstraw[- ]?less\b/g, " strawless ")
    // "Lids for straws" have a hole for one. "Lids and straws" is two things.
    .replace(/\b(?:for|with)[- ]+(?:a |the )?straws\b/g, " straw ")
    .replace(/\bto[- ]go\b/g, " ")
    // Milk tea and iced tea go in a cold cup. "Hot tea" and "tea" don't.
    .replace(/\b(?<!hot )(?:milk|bubble|boba|iced?|cold|thai|fruit)[- ]?teas?\b/g, "boba")
    .replace(/\bmicrowave[- ](?:safe|able)\b/g, "microwavable");
  const out: Reading = { clauses: [], lidCodes: [], style: [], rims: [], anti: [], banned: [], odd: [], lidWord: /\b(?:lids?|tops?|covers?)\b/.test(text), fit: FIT.test(text) };
  // What's ruled out never comes back.
  text = text.replace(/\b(?:not|no|without|except)\s+(?:the\s+|a\s+|any\s+)?([\w-]+)((?:\s+or\s+[\w-]+)*)/g, (all, first: string, more: string) => {
    for (const name of [first, ...more.split(/\s+or\s+/).filter(Boolean)]) {
      const cup = cupByCode(name);
      const ids = lidByCode(name) ?? (cup === undefined ? undefined : [cup]);
      const word = SAID_AS[name] ?? name;
      // A number ruled out is dealt with once every row is in.
      if (refusedIn(name)) continue;
      if (ids) out.banned.push(...ids);
      else if (STYLE[word] || /^(?:white|black)$/.test(word) || BRAND.test(word) || MATERIAL.some(([test]) => test.test(word))) out.anti.push(word);
      else return all;
    }
    return " ";
  });
  // Numbers and units become one token each, and a list shares the unit at its end: "8, 12 and 16 oz".
  const UNIT = "(?:oz|ounces?|mm|millimet(?:er|re)s?)";
  text = text
    .replace(new RegExp(`((?:\\d+(?:\\.\\d+)?\\s*(?:,\\s*(?:and|or)?|\\/|&|\\+|\\band\\b|\\bor\\b)\\s*)+)(\\d+(?:\\.\\d+)?)\\s*-?\\s*(${UNIT})\\b`, "g"), (_, list: string, last: string, unit: string) => `${[...list.match(/\d+(?:\.\d+)?/g)!, last].map((n) => `${n} ${unit}`).join(" ; ")} `)
    .replace(/(\d+(?:\.\d+)?)\s*(?:oz|ounces?)?\s*(?:-|–|\bto\b)\s*(\d+(?:\.\d+)?)\s*-?\s*(?:oz|ounces?)\b\.?/g, " $1~$2oz ")
    .replace(/(\d+(?:\.\d+)?)\s*-?\s*(?:oz|ounces?)\b\.?/g, " $1~$1oz ")
    .replace(/(\d+(?:\.\d+)?)\s*-?\s*(?:mm|millimet(?:er|re)s?)\b/g, " $1mm ");
  const words = text.replace(/[,&+;/]/g, " ; ").split(/[\s?!:"“”]+/).map((word) => word.replace(/^[-.(]+(?=[a-z\d])|(?<![\w]\([\w]*)\)$|[-.;]+$/g, (cut) => (cut === ";" ? ";" : ""))).filter(Boolean);
  const blank = (): Clause => ({ cups: [], oz: [], mm: [], ofLid: false, families: [], micro: false });
  let now = blank();
  const next = () => {
    out.clauses.push(now);
    now = blank();
  };
  /** Materials of a lid, kept apart from the cup's: "a plastic lid for a paper cup". */
  const lidMaterials: { clause: Clause; family: Family }[] = [];
  for (let i = 0; i < words.length; i += 1) {
    const word = words[i]!;
    if (/^(?:;|fits?|fitting|works?|goes|go|for|with|and|or|on|vs|versus|plus|in|than|does|will|do|is)$/.test(word)) {
      next();
      continue;
    }
    // "C-KDL516" may be typed as two words.
    const pair = words[i + 1] && lidByCode(word) === undefined && cupByCode(word) === undefined ? `${word}-${words[i + 1]}` : "";
    const whole = pair && (lidByCode(pair) ?? cupByCode(pair)) !== undefined && !/^\d/.test(word) ? pair : word;
    const lid = lidByCode(whole);
    const cup = lid ? undefined : cupByCode(whole);
    if (lid || cup !== undefined) {
      if (lid && !out.lidCodes.some((ids) => ids[0] === lid[0])) out.lidCodes.push(lid);
      if (cup !== undefined) now.cups.push(cup);
      if (whole === pair) i += 1;
      continue;
    }
    const oz = /^([\d.]+)~([\d.]+)oz$/.exec(word);
    if (oz) {
      now.oz.push([Number(oz[1]), Number(oz[2])]);
      continue;
    }
    const bare = /^(\d+(?:\.\d+)?)(mm)?$/.exec(word);
    if (bare) {
      const n = Number(bare[1]);
      if (bare[2] || RIM_SIZES.has(n)) {
        now.mm.push(n);
        let at = i + 1;
        while (words[at] && !LID.test(words[at]!) && (STYLE[SAID_AS[words[at]!] ?? words[at]!] || /^(?:black|white|clear|plastic|rim)$/.test(words[at]!))) at += 1;
        if (LID.test(words[at] ?? "")) now.ofLid = true;
      } else if (!words.some((one) => one.endsWith("oz")) && n <= 64) now.oz.push([n, n]);
      else if (n < 20 || n % 5) out.odd.push(word);
      continue;
    }
    const style = SAID_AS[word] ?? word;
    if (STYLE[style]) {
      if (!out.style.includes(style)) out.style.push(style);
      continue;
    }
    if (LID.test(word)) continue;
    const family = MATERIAL.find(([test]) => test.test(word))?.[1];
    if (family) {
      let at = i + 1;
      while (words[at] && !LID.test(words[at]!) && (STYLE[SAID_AS[words[at]!] ?? words[at]!] || /^(?:black|white)$/.test(words[at]!) || MATERIAL.some(([test]) => test.test(words[at]!)))) at += 1;
      if (LID.test(words[at] ?? "")) lidMaterials.push({ clause: now, family });
      else now.families.push(family);
      continue;
    }
    if (MICRO.test(word)) now.micro = true;
    else if (/^(?:tall|squat)$/.test(word)) now.shape = word as "tall" | "squat";
    else {
      const noun = NOUN.find(([test]) => test.test(word))?.[1];
      if (noun) now.noun = now.noun === "bowl" ? "bowl" : noun === "cup" && now.noun ? now.noun : noun;
      else if (!QUIET.has(word) && word !== "karat") out.odd.push(word);
      else if (word === "karat") out.odd.push(word);
      if (/^(?:white|black)$/.test(word) && LID.test(words[i + 1] ?? "")) out.color = word as "white" | "black";
    }
  }
  next();
  // An iced coffee goes in a cold cup.
  for (const clause of out.clauses) if (clause.families.includes("hot") && clause.families.includes("clear") && /\b(?:iced?|cold)[- ](?:brew[- ])?(?:coffee|tea|latte)/.test(text) && !/\b(?:paper|hot)\b/.test(text)) clause.families = ["clear"];
  // A foam coffee cup is a foam cup.
  for (const clause of out.clauses) if (clause.families.includes("foam") && !/\bpaper\b/.test(text)) clause.families = clause.families.filter((one) => one !== "hot");
  // What the lid is made of says which cup only when nothing else does.
  if (!out.clauses.some((clause) => clause.families.length)) for (const { clause, family } of lidMaterials) clause.families.push(family);
  // "Does a 98mm lid fit a 92mm cup" is about the cup it names, and "will a 98mm lid fit a 12 oz cup" about every 12 oz cup.
  if (!out.fit && !out.clauses.some((one) => !one.ofLid && one.mm.length)) out.rims = out.clauses.flatMap((one) => one.mm);
  out.clauses = settle(out.clauses);
  return out;
}

const sized = (clause: Clause) => clause.oz.length > 0;
const typed = (clause: Clause) => clause.families.length > 0 || clause.micro || clause.shape !== undefined;
/** Parts of one description that were said apart come together: "8 oz and 12 oz paper cups", "12 oz lid for a hot cup". */
function settle(all: Clause[]): Clause[] {
  let clauses = all.filter((one) => one.cups.length || sized(one) || one.mm.length || typed(one) || one.noun);
  const described = clauses.some((one) => one.cups.length || sized(one) || typed(one));
  // "Or do I need 92mm" is about the lid once a cup has been named.
  if (described) clauses = clauses.filter((one) => one.cups.length || sized(one) || typed(one) || (one.noun && !one.ofLid));
  const ozOnly = (one: Clause) => sized(one) && !typed(one) && !one.noun && !one.cups.length;
  const near = (at: number, test: (one: Clause) => boolean) => clauses.slice(at + 1).find(test) ?? clauses.slice(0, at).reverse().find(test);
  // "12 oz soup cups with lids, foam": a material said last is about the cup before it.
  for (const one of clauses.filter((each) => typed(each) && !each.noun && !sized(each) && !each.cups.length && !each.mm.length)) {
    const cup = clauses.slice(0, clauses.indexOf(one)).reverse().find((each) => sized(each) && each.noun && !typed(each));
    if (!cup) continue;
    Object.assign(cup, { families: one.families, micro: one.micro, shape: one.shape });
    clauses = clauses.filter((each) => each !== one);
  }
  // A description with no size takes the sizes said on their own.
  const loose = clauses.filter((one) => ozOnly(one));
  const waiting = clauses.filter((one) => !sized(one) && !one.cups.length);
  if (loose.length && waiting.length && !clauses.some((one) => sized(one) && !loose.includes(one))) {
    for (const one of waiting) {
      one.oz = loose.flatMap((other) => other.oz);
      if (!one.mm.length) one.mm = loose.flatMap((other) => (other.ofLid ? [] : other.mm));
    }
    clauses = clauses.filter((one) => !loose.includes(one));
  }
  for (const [at, one] of clauses.entries()) {
    if (one.cups.length) continue;
    if (!typed(one) && !one.noun) {
      const from = near(at, (other) => typed(other) && !other.cups.length);
      if (from) Object.assign(one, { families: from.families, micro: from.micro, shape: from.shape });
    }
    // "Foam or paper 12 oz cups" says the size once.
    if (typed(one) && !one.noun && !sized(one) && !one.mm.length) one.oz = near(at, (other) => sized(other) && typed(other))?.oz ?? [];
    if (!one.noun) one.noun = near(at, (other) => other.noun !== undefined)?.noun;
  }
  // "Paper cups with lids" says cups once.
  const plain = (one: Clause) => !sized(one) && !typed(one) && !one.cups.length && !one.mm.length;
  return clauses.length > 1 && clauses.some((one) => !plain(one)) ? clauses.filter((one) => !plain(one)) : clauses;
}

/* ---------- The rows ---------- */

const CUPS: Family[] = ["clear", "hot", "foam", "squat", "portion"];
function families(one: Clause): Family[] {
  if (one.micro) return [];
  const all = one.families.flatMap((family): Family[] => (family === "clear" ? ["clear", "squat"] : [family]));
  if (one.noun === "bowl") return ["bowl"];
  if (all.includes("tub")) return ["tub"];
  if (one.noun === "container") return all.includes("foam") ? ["container"] : all.includes("portion") ? ["portion"] : ["tub", "container"];
  if (all.length) return one.noun || !all.includes("foam") ? all : [...all, "container", "bowl"];
  if (one.shape === "tall") return ["portion"];
  if (one.shape === "squat") return ["squat", "portion"];
  return one.noun === "cup" ? CUPS : [...CUPS, "tub", "container", "bowl"];
}
const inside = (cup: CupLids, [low, high]: [number, number]) => (low === high ? cup.low <= low && low <= cup.high : low <= cup.low && cup.high <= high);
const shaped = (cup: CupLids, shape?: string) => !shape || new RegExp(shape, "i").test(item(cup.ids[0]!).title);
const MICROWAVABLE = ITEMS.filter((one) => /^Microwavable/.test(one.title));
const holds = (one: Item, [low, high]: [number, number]) => one.codes!.some(([label]) => low <= parseInt(label) && parseInt(label) <= high);

/** The cups one description names, or the nearest ones on the list. */
function named(one: Clause, round: string | undefined): { cups: CupLids[]; sold: Item[]; closest: boolean } {
  const kinds = families(one);
  let pool = PAIRS.filter((cup) => kinds.includes(cup.family) && shaped(cup, one.shape)).sort((a, b) => kinds.indexOf(a.family) - kinds.indexOf(b.family) || a.low - b.low);
  let closest = false;
  if (!pool.length && !one.micro) pool = PAIRS.filter((cup) => kinds.includes(cup.family));
  const sold = one.micro || (one.noun === "container" && !one.families.length) ? MICROWAVABLE.filter((each) => !round || each.title.includes(round)) : [];
  const rightSold = sold.filter((each) => !one.oz.length || one.oz.some((oz) => holds(each, oz)));
  if (one.micro) return { cups: [], sold: rightSold.length ? rightSold : sold, closest: !rightSold.length };
  // The size first. Cups come in the order they were asked for.
  let cups = one.oz.length ? one.oz.flatMap((oz) => pool.filter((cup) => inside(cup, oz))) : pool;
  if (one.oz.some((oz) => !pool.some((cup) => inside(cup, oz))) && !(rightSold.length && !cups.length)) {
    closest = true;
    // A foam cup that isn't there may be a foam container that is.
    const kin: Family[] = kinds.includes("foam") || kinds.includes("container") || kinds.includes("bowl") ? ["foam", "container", "bowl"] : [];
    for (const oz of one.oz.filter((each) => !pool.some((cup) => inside(cup, each)))) {
      const same = PAIRS.filter((cup) => kin.includes(cup.family) && inside(cup, oz));
      const far = (cup: CupLids) => Math.max(0, cup.low - oz[0], oz[0] - cup.high);
      const below = Math.min(...pool.filter((cup) => cup.high < oz[0]).map(far));
      const above = Math.min(...pool.filter((cup) => cup.low > oz[0]).map(far));
      cups.push(...(same.length ? same : pool.filter((cup) => (cup.high < oz[0] ? far(cup) === below : far(cup) === above))));
    }
  }
  // Some container lids are called cup lids in their own text, so those containers follow the foam cups.
  if (one.oz.length && kinds.includes("foam") && !kinds.includes("container") && one.families.length) cups.push(...PAIRS.filter((cup) => cup.family === "container" && !cups.includes(cup) && one.oz.some((oz) => inside(cup, oz)) && cup.lids.some(([id]) => /^Listed two ways|4J6/.test(LID_NOTE[id!] ?? ""))));
  if (one.mm.length) {
    const right = cups.filter((cup) => one.mm.includes(cup.mm!));
    if (!right.length && !one.oz.length) {
      closest = true;
      const far = (cup: CupLids) => Math.min(...one.mm.map((mm) => Math.abs((cup.mm ?? 999) - mm)));
      const best = Math.min(...PAIRS.map(far));
      cups = PAIRS.filter((cup) => far(cup) === best);
    } else if (!right.length) closest = true;
    else cups = one.ofLid && one.oz.length ? [...right, ...cups.filter((cup) => !right.includes(cup))] : right;
  }
  return { cups, sold: rightSold, closest };
}

/** The lid they asked for, the way it's said out loud: "black dome lid without a hole". */
const lidSaid = (style: string[]) =>
  `${style.filter((word) => word && !/^(?:nohole|straw)$/.test(word)).map((word) => (word === "strawless" ? "sipper" : word)).concat("lid").join(" ")}${style.includes("nohole") ? " without a hole" : style.includes("straw") ? " with a straw hole" : ""}`;
/** The rows of the chart a search is about, or null when it's about something else. */
export function chartFor(query: string): Chart | null {
  const ask = read(query);
  const { lidCodes } = ask;
  const bare = (one: Clause) => !one.cups.length && !sized(one) && !typed(one) && !one.mm.length;
  // "Which cups does C-KDL626 fit" names no cup.
  const clauses = (lidCodes.length && ask.clauses.every(bare) ? [] : ask.clauses).sort((a, b) => Number(a.ofLid) - Number(b.ofLid));
  const cupTyped = clauses.some((one) => one.cups.length);
  const about = ask.clauses.length > 0;
  // Cups alone are cups to buy. "What goes on C-KC16" is about its lid.
  // So is "C-KC24 dome or flat".
  if (!ask.lidWord && !((cupTyped || clauses.some((one) => one.noun === "cup")) && ask.style.some((word) => word !== "straw")) && !(ask.fit && (cupTyped || lidCodes.length || clauses.some((one) => one.noun === "cup"))) && !(lidCodes.length && about)) return null;
  if (!about && !(lidCodes.length && ask.fit)) return null;
  // "A pot lid" and "half pans with lids" are about something else.
  if (ask.odd.some((word) => word !== "karat") && !cupTyped && !lidCodes.length && !clauses.some((one) => sized(one) && (typed(one) || one.noun)) && !clauses.some((one) => one.noun === "cup")) return null;
  const said = query.toLowerCase();
  const round = /\bround\b/.test(said) ? "round" : /\brect/.test(said) ? "rectangular" : undefined;
  const cups: CupLids[] = [];
  const sold: Item[] = [];
  let closest = ask.odd.filter((word) => !(round && /^(?:round|rect)/.test(word))).length > 0;
  const add = (cup: CupLids) => {
    const had = cups.findIndex((one) => one.lids === cup.lids && one.low === cup.low && one.mm === cup.mm && one.family === cup.family && one.ids[0] === cup.ids[0]);
    if (had < 0) cups.push(cup);
  };
  for (const one of clauses) {
    for (const id of one.cups) {
      const cup = PAIRS.find((each) => each.ids.includes(id))!;
      const had = cups.findIndex((each) => each.lids === cup.lids && each.low === cup.low && each.family === cup.family && each.mm === cup.mm && each.ids.some((mine) => cup.ids.includes(mine)));
      const ids = [...new Set([...(had < 0 ? [] : cups[had]!.ids), id])];
      if (had < 0) cups.push({ ...cup, ids });
      else cups[had] = { ...cup, ids: cup.ids.filter((each) => ids.includes(each)) };
    }
    const rest = sized(one) || typed(one) || (one.mm.length > 0 && !one.ofLid);
    if (one.cups.length && !rest) continue;
    // A size or a kind that agrees with the code beside it adds nothing.
    const agrees = (id: number) => {
      const cup = PAIRS.find((each) => each.ids.includes(id))!;
      return (!one.oz.length || one.oz.some((oz) => inside(cup, oz))) && (!typed(one) || one.micro || families(one).includes(cup.family)) && (!one.mm.length || one.mm.includes(cup.mm!));
    };
    if (one.cups.length && one.cups.some(agrees)) continue;
    const got = named(one, round);
    got.cups.forEach(add);
    sold.push(...got.sold.filter((each) => !sold.includes(each)));
    closest ||= got.closest;
  }
  // "Which cups does C-KDL626 fit" is the chart from the lid's side.
  if (!cups.length && !sold.length) PAIRS.filter((cup) => cup.lids.some((ids) => lidCodes.some((lid) => lid.includes(ids[0]!)))).forEach(add);
  const out = (id: number) => ask.banned.includes(id) || madeOf(ask.anti, id) || ask.anti.some((word) => (STYLE[word] ? STYLE[word]!(LID_KIND.get(id)!) : new RegExp(`, ${word}$`, "i").test(item(id).title)));
  /** "Without holes" and "with holes" keep the lids that say so. A lid that says nothing about it is one to ask about. */
  const opening = openingAsked(ask.style);
  const styles = ask.style.filter((word) => !/^(?:nohole|straw)$/.test(word));
  const barred = ask.anti.flatMap((word) => MATERIAL.find(([test]) => test.test(word))?.[1] ?? []);
  const brands = ask.anti.filter((word) => BRAND.test(word));
  /** The lid they typed by its code comes first. All the others listed for the cup stay. */
  const first = (ids: number[]) => Number(!lidCodes.some((lid) => lid.includes(ids[0]!)));
  const either = /\bor\b/.test(said);
  /** "Flat lids" is only the flat ones, and "black lids" only the black. */
  const wanted = (id: number) => (!styles.length || (either ? styles.some.bind(styles) : styles.every.bind(styles))((word) => STYLE[word]!(LID_KIND.get(id)!))) && (!ask.color || new RegExp(`, ${ask.color}$`, "i").test(item(id).title));
  const narrow = styles.length > 0 || ask.color !== undefined;
  const all: CupLids[] = cups
    .filter((cup) => !barred.includes(cup.family) && !madeOf(ask.anti, cup.ids[0]!) && !brands.some((word) => new RegExp(`\\b${word}\\b`, "i").test(item(cup.ids[0]!).title)) && cup.ids.some((id) => !ask.banned.includes(id)))
    .map((cup) => {
      const listed = cup.lids.map((ids) => ids.filter((id) => !out(id))).filter((ids) => ids.length).sort((a, b) => first(a) - first(b));
      const mine = { ...cup, ids: cup.ids.filter((id) => !ask.banned.includes(id)), lids: listed };
      if (!opening) return mine;
      const lids = listed.filter((ids) => openingOf(ids[0]!) === opening || lidCodes.some((lid) => lid.includes(ids[0]!)));
      const unsaid = listed.filter((ids) => openingOf(ids[0]!) === undefined && !lids.includes(ids) && wanted(ids[0]!));
      return { ...mine, lids, wants: lidSaid([opening === "none" ? "nohole" : "straw"]), ...(unsaid.length && { unsaid: "opening" as const, ...(!lids.length && { ask: unsaid }) }) };
    });
  // "16 oz cups, 98mm flat lids" is about the cups with that rim.
  const rimmed = all.filter((cup) => cup.mm !== undefined && ask.rims.includes(cup.mm));
  closest ||= ask.rims.length > 0 && all.length > 0 && !rimmed.length;
  const ofRim = rimmed.length ? rimmed : all;
  const fits = narrow && ofRim.some((cup) => [...cup.lids, ...(cup.ask ?? [])].some((ids) => ids.some(wanted)));
  const rows: CupLids[] = !fits ? [...ofRim] : ofRim.map((cup) => ({ ...cup, lids: cup.lids.map((ids) => ids.filter((id) => wanted(id) || lidCodes.some((lid) => lid.includes(id)))).filter((ids) => ids.length), wants: lidSaid([ask.color ?? "", ...ask.style]) }));
  // Cups with a lid listed for what they asked come first, then the ones to ask about.
  if (fits || opening) rows.sort((a, b) => Number(!a.lids.length) - Number(!b.lids.length) || Number(!a.ask) - Number(!b.ask));
  // A size alone ("C-KDL516 24 oz") brings the kind of cup that lid is for first.
  const byCode = clauses.flatMap((one) => one.cups);
  const kin = new Set(PAIRS.filter((cup) => cup.lids.some((ids) => lidCodes.some((lid) => lid.includes(ids[0]!)))).map((cup) => cup.family));
  const place = (cup: CupLids) => (cup.ids.some((id) => byCode.includes(id)) ? 0 : kin.has(cup.family) ? 1 : 2);
  if (kin.size) rows.sort((a, b) => place(a) - place(b));
  // A shape or color none of these lids come in.
  closest ||= rows.length > 0 && narrow && !fits;
  const shown = new Set(rows.flatMap((cup) => cup.lids.flat()));
  const lids = lidCodes.filter((ids) => !ids.some((id) => shown.has(id))).flat().map(item);
  const left = sold.filter((one) => !madeOf(ask.anti, one.id));
  if (!rows.length && !left.length) return null;
  return { cups: rows, sold: left, lids, closest };
}

/** What they asked of the opening: a lid without a hole, or one with a hole for a straw. */
const openingAsked = (style: string[]) => (style.includes("nohole") ? "none" : style.includes("straw") ? "straw" : undefined);
/** Lids asked for by their shape alone: "dome lid no hole", "black lids". The ones whose listing leaves out the opening stand apart. */
export function lidsOf(query: string): { found: Item[]; unsaid: Item[] } | null {
  const ask = read(query);
  if (!ask.lidWord || ask.clauses.length || ask.lidCodes.length || ask.odd.length || !(ask.style.length || ask.color || ask.anti.length)) return null;
  const right = (id: number) => !madeOf(ask.anti, id) && ask.style.every((word) => /^(?:nohole|straw)$/.test(word) || STYLE[word]!(LID_KIND.get(id)!)) && !ask.anti.some((word) => (STYLE[word] ? STYLE[word]!(LID_KIND.get(id)!) : new RegExp(`, ${word}$`, "i").test(item(id).title))) && (!ask.color || new RegExp(`, ${ask.color}$`, "i").test(item(id).title));
  const all = ITEMS.filter((one) => LID_KIND.has(one.id) && right(one.id));
  const opening = openingAsked(ask.style);
  if (!opening) return all.length ? { found: all, unsaid: [] } : null;
  const [found, unsaid] = [all.filter((one) => openingOf(one.id) === opening), all.filter((one) => openingOf(one.id) === undefined)];
  return found.length || unsaid.length ? { found, unsaid } : null;
}
