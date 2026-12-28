import { decimal, flat, ITEMS, type Item } from "./lib";
import { oneWay, printed } from "./lastCheck";

/**
 * A no to something the list prints: a roll's length, a pack, a gauge, one size of several, a code. Each is held against
 * what every row prints, and the search can be run again without it: "bread knife 10 not 12" is a bread knife, less the 12.
 */
export interface PrintedNo {
  /** As a heading has it: "200 ft", "500 per box". */
  said: string;
  /** Read from the way it's written alone, or only a word that some listing has. */
  sure: boolean;
  /** A pack or a length has one meaning. The rest is tried when the search as typed finds nothing. */
  only: boolean;
  pack?: number;
  /** What it stands beside: "paper cups", in "paper cups no 12 oz and foam cups". */
  beside?: string;
  has: (line: Line) => boolean;
}
export interface Line {
  one: Item;
  code?: string;
  /** One size of several under one code. */
  size?: string;
  text: string;
}

const LINES = new Map<number, Line[]>();
/** Everything each code of an item prints, its pack too. */
export const linesOf = (one: Item): Line[] => {
  if (!LINES.has(one.id)) LINES.set(one.id, printed(one, true).map((line) => ({ ...line, one, text: `${line.text} ; ${packSaid(line.text)} ; ${packSaid(one.pack ?? "")}`.toLowerCase() })));
  return LINES.get(one.id)!;
};
const PER: Record<string, string> = { case: "case", cs: "case", carton: "case", ctn: "case", box: "box", bx: "box", boxe: "box", sleeve: "sleeve", slv: "sleeve", bag: "bag", pack: "pack", pk: "pack", roll: "roll" };
const PER_WHAT = "(cases?|cs|cartons?|ctns?|boxe?s?|bxs?|sleeves?|slvs?|bags?|packs?|pks?|rolls?)";
const unitIn = (word: string) => PER[word.toLowerCase().replace(/(?<=..)s$/, "")] ?? PER[word.toLowerCase()] ?? "case";
/** "1,000 per case (20 sleeves of 50)" is 1000percase and 50persleeve. */
function packSaid(pack: string): string {
  const text = pack.replace(/(\d),(?=\d{3})/g, "$1");
  const all: string[] = [];
  for (const [, n, unit] of text.matchAll(new RegExp(`(\\d+)(?: (?!dozen)[a-z]+)? per ${PER_WHAT}\\b`, "gi"))) all.push(`${n}per${unitIn(unit!)}`);
  for (const [, , unit, n] of text.matchAll(new RegExp(`(\\d+) ${PER_WHAT} of (\\d+)`, "gi"))) all.push(`${n}per${unitIn(unit!)}`);
  const total = /^(\d+)(?= \(| lids| kits|$)/.exec(text)?.[1];
  if (total) all.push(`${total}percase`);
  for (const [, , n] of text.matchAll(/(\d+) × (\d+)/g)) all.push(`${n}perpack`, `${n}persleeve`, `${n}perbag`);
  // "750/6/cs" is 750 of something, and it may be feet.
  const odd = /^(\d+)\/\d+\/cs/.exec(text)?.[1];
  if (odd) all.push(`${odd}ft`, `${odd}percase`);
  return all.join(" ; ");
}

const N = "\\d[\\d,]*(?:\\.\\d+)?(?:[½⅓⅔¼¾⅙⅑⅜⅞])?";
const THINGS = "(?:pcs?\\.?|pieces?|ct|counts?|cnt|units?|each|ea|lids?|cups?|gloves?|sheets?|forks?|spoons?|knives|plates?|bags?|rolls?|straws?|napkins?)";
interface Kind {
  /** What comes after the number. */
  unit: string;
  read: (n: string, unit: string) => { said: string; text: RegExp; pack?: number };
}
const edge = (text: string) => new RegExp(`(?<![\\w.])${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w.]\\w|\\w)`);
const comma = (n: string) => Number(n).toLocaleString("en-US");
const KINDS: Kind[] = [
  { unit: "(?:[ -]?(?:ft|feet|foot)\\b|['’](?![a-z]))", read: (n) => ({ said: `${comma(n)} ft`, text: edge(`${n}ft`) }) },
  { unit: "[ -]?(?:comp(?:t|artment)?s?|sections?)\\b", read: (n) => ({ said: `${n} compartment${n === "1" ? "" : "s"}`, text: edge(`${n}comp`) }) },
  { unit: "[ -]?(?:gauge|ga)\\b", read: (n) => ({ said: `${n} gauge`, text: edge(`${n} gauge`) }) },
  {
    unit: `(?: ?${THINGS})? ?(?:per|/|a|to an?|in an?|to the|each) ?${PER_WHAT}\\b`,
    read: (n, unit) => ({ said: `${comma(n)} per ${unitIn(unit)}`, text: edge(`${n}per${unitIn(unit)}`), pack: Number(n) }),
  },
  { unit: "[ -]?(oz|ounces?|″|\"|”|in(?:ch(?:es)?)?\\b(?! (?:a|the|stock)\\b)|mm|gal(?:lons?)?)(?![a-z])", read: (n, unit) => {
    const one = /^o/i.test(unit) ? "oz" : /^mm/i.test(unit) ? "mm" : /^g/i.test(unit) ? "gal" : "in";
    return { said: one === "in" ? `${n}″` : `${n} ${one}`, text: edge(`${n} ${one}`) };
  } },
];
const PACKS = KINDS.find((kind) => kind.unit.includes("per|"))!;
/** Before it, and after it. */
const NO = /(?:[\s,;.(–—-]+(?:(?:but|and|please|pls) )*|^)(?:no|not|without|w\/o|except(?: for)?|minus|skip|non|(?:i |we )?(?:do not|don['’]?t|dont) (?:want|need)(?: any)?)(?: (?:the|any|an?|in|with|at|those|these))* /gi;
const AFTER = /^(?: (?:ones?|rolls?|size|is|are))* (?:no good|not (?:needed|wanted|ok|okay|good)|won['’]?t work|(?:does|do)(?: not|n['’]?t) work|a no go)\b[,;.]?(?: (?:so|we|i|and))*/i;
const TAIL = /^(?: (?:ones?|rolls?|size[ds]?|long|lengths?|boxes|packs?|please|pls|plz|thanks))*(?=\s*(?:$|[,;.!?)\n]| (?:and|but) ))/i;
/** "No 12 oz or 16 oz", "not 216, 221 or 244". */
const MORE = /^(?:,? (?:or|nor|and|&) | ?\/ ?|, )(?:no |not |the )*/i;
/** "Item no 5112", "PO no 88002": a number of that name. */
/** "Disher no 6" is its number. "Disher no 4.67 oz" is a size. */
const SIZED = /^\s*[\d.,/½¼¾⅓⅔⅜⅞]+[\s-]*(?:oz|ounces?|in|inch|inches|″|"|mm|gal|gallons?|ft|feet|ply|mic|mil|lbs?|pounds?|qt|quarts?)(?![a-z])/i;
const NUMBERED = /\b(?:item|code|part|model|stock|cat(?:alog)?|sku|ref|style|product|scoop|disher|po|p\.?o\.?|order|invoice|account|acct|phone|tel|room|unit|store|table)s?\.?$/i;

/** Every code as the list prints it. */
const LISTED = new Map(ITEMS.flatMap((one) => (one.codes ?? []).flatMap(([, code]) => [code, ...code.split(/, | or |_/)].map((part) => [flat(part), part] as const))));
const saysIt = (line: Line, code: string) => line.code !== undefined && [line.code, ...line.code.split(/, | or |_/)].some((one) => flat(one) === code);
/** "Hamburger turner no 44": a short code counts beside the name of what has it. */
const named = (code: string, beside: string) => /^\d\d$/.test(code) && ITEMS.some((one) => one.codes?.some(([, each]) => each === code) && beside.toLowerCase().includes(one.title.split(",")[0]!.toLowerCase().split(" ").at(-1)!));
/** Every run of one to three words in what a listing says of the thing itself. */
const PHRASES = new Set<string>();
for (const one of ITEMS)
  for (const { text } of linesOf(one)) {
    for (const bit of text.split(/ ; |[,()]/)) {
      const words = bit.trim().split(/\s+/);
      words.forEach((_, at) => [1, 2, 3].forEach((many) => at + many <= words.length && PHRASES.add(words.slice(at, at + many).join(" "))));
    }
  }

/** Every length a roll comes in. */
const LONG = new Set(ITEMS.filter((one) => one.group === "wraps").flatMap((one) => linesOf(one).flatMap(({ text }) => [...text.matchAll(/(\d+)ft\b/g)].map(([, n]) => n!))));
const ROLLED = /\b(?:foil|film|wrap|rolls?|saran)\b/i;
const inTens = (text: string) => decimal(text.replace(/(?<![\d ])(?=[½¼¾⅓⅔⅛⅜⅝⅞])|(?<=[×x] ?)(?=[½¼¾⅓⅔⅛⅜⅝⅞])/g, "0").replace(/(?<=[x×] ?)(\d)\/(\d)(?!\d)/g, "0 $1/$2"));
/** "12 × 18 × ½″", in the size or beside the code. */
const sidesOf = ({ one, code }: Line): string[][] =>
  [one.size ?? "", ...(/^bags/.test(one.group) ? [one.detail ?? ""] : []), ...(one.codes ?? []).filter(([, each]) => each === code).map(([label]) => label)].filter((text) => text.includes("×")).map((text) => inTens(text.replace(/^4 × (?=18)/, "")).split("×").map((side) => /[\d.]+/.exec(side)?.[0] ?? ""));

interface Hit {
  length: number;
  nos: PrintedNo[];
}
/** The thing printed at the start of some text. `beside` is the rest of the line, for a number with no unit of its own. */
function printedAt(text: string, beside: string, thing: (word: string) => boolean): Hit | undefined {
  const words = text.match(/^\S+(?: \S+){0,3}/)?.[0].split(" ") ?? [];
  for (let many = words.length; many > 0; many -= 1) {
    const said = words.slice(0, many).join(" ").replace(/[,;.!?]+$/, "");
    const code = flat(said);
    // "Not 1000 ft" is a length, and a code that's all numbers has to stand alone.
    if ((code.length < 3 && !named(code, beside)) || !/\d|-/.test(said) || !LISTED.has(code) || (/^\d+$/.test(code) && (!(TAIL.test(text.slice(said.length)) || MORE.test(text.slice(said.length))) || (ROLLED.test(beside) && LONG.has(code))) && !AFTER.test(text.slice(said.length)))) continue;
    return { length: said.length, nos: [{ said: said.toUpperCase() === said ? said : (LISTED.get(code) ?? said), sure: true, only: false, has: (line) => saysIt(line, code) }] };
  }
  const sides = /^(\d+(?:\.\d+)?|\d*[½¼¾⅓⅔⅛⅜⅝⅞]) ?[″"]? ?[x×] ?(\d+(?:\.\d+)?|\d*[½¼¾⅓⅔⅛⅜⅝⅞]) ?[″"]?(?: ?[x×] ?(\d*(?:\.\d+)?|\d*[½¼¾⅓⅔⅛⅜⅝⅞])(?![\d/.½]))?[″"]?(?! ?[x×\d/])(?: ?(?:in(?:ch(?:es)?)?|ft)\b)?/i.exec(text);
  if (sides) {
    const mine = sides.slice(1).filter(Boolean).map((side) => inTens(side).replace(/^0(?=\d)/, ""));
    return { length: sides[0].length, nos: [{ said: mine.join(" × "), sure: true, only: false, has: (line) => sidesOf(line).some((one) => mine.every((n, i) => Number(one[i]) === Number(n))) }] };
  }
  // "1000 or 2000 ft" says its unit once.
  const list = new RegExp(`^${N}(?: ?(?:,|/|or|nor|and|&)+ ?(?:no |not )?${N})*`, "i").exec(text)?.[0];
  if (list) {
    const numbers = (list.replace(/(\d),(?=\d{3}(?!\d))/g, "$1").match(/\d+(?:\.\d+)?[½⅓⅔¼¾⅙⅑⅜⅞]?/g) ?? []).map((n) => (/[½⅓⅔¼¾⅙⅑⅜⅞]/.test(n) ? /[\d.]+/.exec(oneWay(n))![0] : n));
    const after = text.slice(list.length);
    for (const { unit, read } of KINDS) {
      const hit = new RegExp(`^${unit}`, "i").exec(after);
      if (!hit) continue;
      const nos = numbers.map((n) => read(n, hit[1] ?? "")).map(({ said, text: has, pack }): PrintedNo => ({ said, sure: true, only: unit.includes("gauge") || unit.includes("ft") || pack !== undefined, pack, has: (line) => has.test(line.text) }));
      return { length: list.length + hit[0].length, nos };
    }
    if (!(TAIL.test(after) || MORE.test(after)) || numbers.length > 3) return undefined;
    // "Gloves 100 per box not 500", "foil 12 not 200".
    const packed = new RegExp(`\\d${PACKS.unit}`, "i").exec(beside);
    const rolled = ROLLED.test(beside) && numbers.every((n) => LONG.has(n));
    const kind = packed && numbers.every((n) => Number(n) > 12) ? { ...PACKS, as: packed[1]! } : rolled ? { ...KINDS[0]!, as: "" } : undefined;
    const nos = numbers.map((n): PrintedNo => {
      if (!kind) {
        const any = new RegExp(`(?<![\\w.])${n.replace(".", "\\.")} (?:oz|in|mm|gal)\\b|#${n}(?!\\d)`);
        return { said: n, sure: false, only: false, has: (line) => any.test(line.text) };
      }
      const { said, text: has, pack } = kind.read(n, kind.as);
      return { said, sure: true, only: true, pack, has: (line) => has.test(line.text) };
    });
    return { length: list.length, nos };
  }
  for (let many = Math.min(words.length, 3); many > 0; many -= 1) {
    const said = words.slice(0, many).join(" ").replace(/[,;.!?]+$/, "");
    const spoken = oneWay(said).toLowerCase().trim();
    const one = PHRASES.has(spoken) ? spoken : spoken.replace(/s$/, "");
    if ((said.length < 3 && !/^xl$|^#\d$/i.test(said)) || !PHRASES.has(one) || said.split(" ").some(thing)) continue;
    const has = new RegExp(`(?<![\\w#])${one.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\w)`);
    return { length: said.length, nos: [{ said, sure: /^(?:roll|sheet)$/.test(one), only: false, has: (line) => has.test(line.text) }] };
  }
  return undefined;
}

/** One of them, or a list. Nothing when the list goes on to something else: "no paper or plastic". */
function allAt(text: string, beside: string, thing: (word: string) => boolean): Hit | undefined {
  const first = printedAt(text, beside, thing);
  if (!first) return undefined;
  const all: Hit = { length: first.length, nos: [...first.nos] };
  for (;;) {
    const more = MORE.exec(text.slice(all.length));
    const next = more && printedAt(text.slice(all.length + more[0].length), beside, thing);
    if (!next || (!next.nos.every((no) => no.sure) && !first.nos.every((no) => !no.sure && /^\d/.test(no.said)))) break;
    if (!TAIL.test(text.slice(all.length + more[0].length + next.length)) && !MORE.test(text.slice(all.length + more[0].length + next.length))) break;
    all.length += more[0].length + next.length;
    all.nos.push(...next.nos);
  }
  return all;
}
const READ = new Map<string, { rest: string; nos: PrintedNo[] }>();
/** Every no of that kind in a sentence, and the sentence without them. */
export function printedNos(typed: string, thing: (word: string) => boolean): { rest: string; nos: PrintedNo[] } {
  const known = READ.get(typed);
  if (known) return known;
  const nos: PrintedNo[] = [];
  let rest = typed.length > 1500 ? "" : typed.replace(/[ \t]+/g, " ").trim();
  if (rest && /\b(?:no|not|n['’]?t|dont|without|w\/o|except|minus|skip|non)\b/i.test(rest)) {
    // "200 ft no good, need foil", said before the thing or after it.
    for (const { index } of [...rest.matchAll(/(?<=^|[;\n] ?|[.,] )(?=\S)/g)].reverse()) {
      const said = rest.slice(index);
      if (/^(?:no|not)\b/i.test(said)) continue;
      const hit = printedAt(said, /^\d\d no good/.test(said) ? said : rest.slice(0, index), thing);
      const after = hit && AFTER.exec(said.slice(hit.length));
      if (!hit || !after) continue;
      nos.push(...hit.nos);
      rest = `${rest.slice(0, index)}${said.slice(hit.length + after[0].length).trimStart()}`;
    }
    for (let from = 0; ; ) {
      NO.lastIndex = from;
      const no = NO.exec(rest);
      if (!no) break;
      const at = no.index + no[0].length;
      const line = [...rest.slice(0, no.index).split(/[;\n]|,(?!\d{3})/)].at(-1)!;
      const hit = NUMBERED.test(rest.slice(0, no.index)) && !/,/.test(no[0]) && !SIZED.test(rest.slice(at)) ? undefined : allAt(rest.slice(at), line, thing);
      const tail = hit && TAIL.exec(rest.slice(at + hit.length));
      if (!hit || !tail) {
        from = at;
        continue;
      }
      const own = line.split(/\band\b|&/i).at(-1)!;
      nos.push(...hit.nos.map((one) => ({ ...one, beside: own.split(/\s+/).some(thing) ? own : line })));
      rest = `${rest.slice(0, no.index)}${rest.slice(at + hit.length + tail[0].length)}`;
      from = no.index;
    }
  }
  const next = { rest: rest.replace(/^[\s,;.]+/, "").trim(), nos };
  if (READ.size > 60) READ.clear();
  READ.set(typed, next);
  return next;
}
