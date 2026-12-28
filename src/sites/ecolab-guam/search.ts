import { ruledOut as saysNoTo, turnsAway } from "../../kit/guard.ts";
import { find as search, namedIn, OTHER_SIZE, type Found } from "./find.ts";
import { needs } from "./needs.ts";
import { askAboutProduct as ask, type AskAbout, type Pack } from "./questions.ts";
import { justHalf, ruledOut, sizesIn } from "./ruled-out.ts";
import { PADS, PRODUCTS, type Product } from "./data.ts";
import { withoutPreventing } from "./safety.ts";
import { onlyListedUses } from "./uses.ts";
import { STRIPS, WORDS } from "./words.ts";

/*
 * Everything that reads a search for products, in a file of its own that loads after the page. What reads a
 * search for danger is in safety.ts, which is part of the page and never waits for this one.
 */

/** If reading the words ever fails, the page says it can't tell. Their words stay in the box, and Ask still takes them. */
/** `typing` is while more letters may come: a "no" at the very end isn't about anything yet. */
export function find(query: string, typing = false): Found | null {
  try {
    const read = checked(query, typing);
    // Before anything else about it: what it's for has to be something these are listed for.
    const used = read && onlyListedUses(plainer(query), read, (rest) => checked(rest, typing));
    const found = used?.offUse ? lastCheck(besideFamily(plainer(query)), used, typing) : used;
    if (!found || found.offUse || !(found.unread || found.unsure.length > 0)) return found;
    // "Gloves so my staff don't get bleach on their hands" asks for gloves.
    const wanted = withoutPreventing(query);
    const instead = wanted && checked(wanted, typing);
    return instead && !instead.unread && instead.unsure.length === 0 && found.refused.size === 0 ? { ...lastCheck(query, instead, typing), asked: found.asked, needs: found.needs, routes: found.routes } : found;
  } catch {
    const asked = query.trim();
    return { asked, maybe: [], maybeStrips: false, rows: [], strips: false, unsure: [], needs: [], routes: [], without: new Set(), refused: new Set(), cant: [], notHere: [], both: [], none: [], others: false, softener: false, skin: false, leftNames: [], apart: [], aside: new Set(), inside: new Map(), exact: false, shared: false, unknown: [], also: [], unread: true, understood: false, all: false };
  }
}

function checked(query: string, typing: boolean): Found | null {
  const plain = plainer(query);
  const first = search(plain);
  if (!first) return first;
  // One of a family that they said no to is out by its whole name, so the last check reads the rest without it.
  const gone = FAMILY.map(([, , name]) => name).filter((name) => plain.includes(`, not the ${name}`));
  const isGone = (name: string) => gone.some((g) => oneName(name).startsWith(g));
  const less = (rows: Product[]) => (gone.length === 0 ? rows : rows.flatMap((p) => (isGone(p.name) ? [] : p.models?.some(isGone) ? { ...p, models: p.models.filter((m) => !isGone(m)) } : p)));
  const inside = gone.length === 0 ? first.inside : new Map([...first.inside].map(([id, says]) => [id, says.filter((name) => !isGone(name))] as const).filter(([, says]) => says.length > 0));
  const rest = besideFamily(plain);
  const found = lastCheck(justHalf(rest), { ...first, asked: query.trim(), rows: less(first.rows), maybe: less(first.maybe), inside }, typing);
  const read = oneOddWord(plain, found) ? { ...found, unsure: [] } : found;
  const count = COUNT_ONLY.exec(plain);
  return count ? { ...read, rows: read.rows.map((p) => ofCount(p, count[1] ?? count[2]!)) } : read;
}

/** "Four pack only": how many come together. */
const COUNT_ONLY = /\b(?:only|just)\s+(?:the\s+|a\s+|in\s+)*(\d+)[\s-]?(?:packs?|pk|count|ct)\b|\b(\d+)[\s-]?(?:packs?|pk|count|ct)\s+only\b/i;
function ofCount(p: Product, count: string): Product {
  if (!p.packs?.length) return p;
  const packs = p.packs.filter((k) => new RegExp(`^${count} (?!gal|oz|L\\b)`).test(k.size));
  if (packs.length === p.packs.length) return p;
  return { ...p, packs, which: undefined, packsNote: packs.length > 0 ? p.packsNote : `Only the ${new Intl.ListFormat("en").format(p.packs.map((k) => k.size))} ${p.packs.length > 1 ? "are" : "is"} listed. Ask Harmon about other sizes.` };
}

const IN_DIGITS: [RegExp, string][] = "one two three four five six seven eight nine ten eleven twelve".split(" ").map((word, i) => [new RegExp(String.raw`\b${word}(?=[\s-](?:packs?|pk|count|gal\w*|oz|ounces?|lit\w+)\b)`, "gi"), `${i + 1}`]);
/** Why they don't want it, or that they have plenty: said about the no, and nothing in it is being ordered. */
const A_REASON = [
  /(\b(?:no|not|without|skip|hold|dont want|don['’]t want|dont need|don['’]t need)\b[^,;.!?\n]*?)[\s,]+(?:because|bec|cause|coz|cuz|since|due to)\b([^,;.!?\n]*)/gi,
  /(\b(?:no|not|without|skip|hold|dont want|don['’]t want|dont need|don['’]t need)\b[^;.!?\n]*?)[\s,]+((?:(?:our|my|the|his|her)\s+)?(?:\w+\s+){1,2}?(?:hates?|dislikes?|dont like|don['’]t like|doesnt like|doesn['’]t like|cant stand|can['’]t stand|complain\w*|wont use|won['’]t use)\b[^,;.!?\n]*)/gi,
  /(\b(?:no|not|without|skip|hold|dont want|don['’]t want|dont need|don['’]t need)\b[^;.!?\n]*?)[\s,]+((?:(?:we|i)(?:['’]ve)?\s+)(?:still\s+|already\s+)?(?:have\s+|got\s+)?(?:plenty|enough|lots|tons|a lot|too much|too many)\b[^,;.!?\n]*)/gi,
];
/** Things nobody here sells. "Hand soap, no pizza boxes" still wants the hand soap. */
const NOT_OURS = /\b(?:and\s+|but\s+)?(?:no|not|without|dont (?:want|need)|don['’]t (?:want|need))\s+(?:any\s+|the\s+)?((?:[a-z'’-]+\s+){1,2}(?:rolls?|box(?:es)?|bags?|cups?|lids?|plates?|bowls?|trays?|containers?|buns?|forks?|spoons?|knives|straws?|napkins?|wraps?|foil|sticks?))\b(?:\s+(?:please|pls|thanks))?/gi;


/** Their words without the one of a family they said no to, which is already out by its whole name. */
const besideFamily = (plain: string) => FAMILY.reduce((text, [, , name]) => text.replace(`, not the ${name}`, ""), plain);

/** The names that are one part of a bigger family, and how that part is asked for alone. */
const FAMILY: [base: RegExp, part: string, name: string][] = [
  [/\baquanomic\b/i, String.raw`(?:2\.0\s+)?low[-\s]?temp(?:erature)?|2\.0`, "Aquanomic 2.0 Low-Temp Laundry"],
  [/\bes[-\s]?2000\b(?![-\s]?ht)/i, String.raw`ht|high[-\s]?temp(?:erature)?`, "ES-2000HT"],
  [/\blime[-\s]?a[-\s]?way\b/i, "solid", "Solid Lime-A-Way"],
  [/\bsmart ?power\b/i, "tsc", "SMARTPOWER TSC"],
  [/\boasis\b/i, "137", "Oasis 137"],
  [/\boasis\b/i, "146", "Oasis 146"],
];
const NOT_THE = String.raw`[,\s]*\b(?:(?:but|just)\s+)*(?:not|no|without|except|dont (?:want|need|send)|don['’]t (?:want|need|send)|minus|skip)\s+(?:the\s+)?`;
/** Something named here, in full or the way it's asked for. */
const aName = (said: string) => namedIn(said).length > 0;
const listed = (said: string) => {
  const found = search(`need ${said}`);
  return !!found && !found.unread && found.unsure.length === 0 && !found.needs.includes("repair") && found.rows.length > 0;
};
const THEY_OUT = /^(\s*(?:hi|hello|hey|hafa adai)?[\s,]*)(?:(?:we|i)(?:['’]?ve)?\s+(?:have\s+|got\s+|have got\s+)?|there(?:['’]?s| is)\s+)?no more\s+(?:of\s+)?(?:the\s+)?([^,;.!?\n]+?)(?=\s*(?:$|[!.]+\s*$|[,;.!\n]\s*(?:(?:so|and|please|pls|can|could|you|u|we|i)\s+)*(?:send|need|bring|get|order|want)\b([^\n]*)$))/i;
/**
 * Their words with a few ways of saying a thing put the plain way, for reading only: "not the HT" is a no to
 * the ES-2000HT, "no more Ultra San" on its own means they're out, and "if you don't have the 4 × 1 gal, send
 * the 2.5" would take either.
 */
function plainer(query: string): string {
  let text = IN_DIGITS.reduce((t, [word, digit]) => t.replace(word, digit), query)
    .replace(/\bhalf[\s-]gal(?:lon)?s?\b/gi, "64 oz")
    .replace(/\bquarts?\b/gi, "32 oz");
  for (const reason of A_REASON) text = text.replace(reason, (all: string, no: string, why: string) => (aName(why) ? all : no));
  text = text.replace(NOT_OURS, (all: string, what: string) => (sizesIn(what).size > 0 || aName(what) || listed(what) ? all : " ").replace(/^ $/, ""));
  // Shorthand for a no: "hand soap x", "cut the bleach", "!bleach", "no need bleach", "Ultra San > Oasis".
  text = text
    .replace(/(^|[\s,])!\s?(?=[a-z])/gi, "$1no ")
    .replace(/\bno need\s+(?:for\s+|the\s+|na\s+)?(?=[a-z])(?!to\b)/gi, "no ")
    .replace(/(^|[,;\n]\s*)([a-z][^,;\n]*?)\s+x(?=\s*(?:[,;\n]|$))/gi, (all: string, start: string, what: string) => (listed(what) && !SAYS.all.some((n) => n.words.join(" ").startsWith(bare(`${what} x`))) ? `${start}no ${what}` : all))
    .replace(/(^|[,;\n]\s*)cut\s+(?:out\s+)?the\s+([^,;\n]+?)(?=\s*(?:[,;\n]|$))/gi, (all: string, start: string, what: string) => (listed(what) ? `${start}no ${what}` : all))
    .replace(/\s+>\s+(?=[a-z])/gi, ", not ")
    .replace(/\s+lang\b/gi, "");
  for (const [base, part, name] of FAMILY) {
    if (!base.test(text)) continue;
    text = text.replace(new RegExp(String.raw`${NOT_THE}(?:${part})\b(?!\s*(?:gal|oz|ppm))(?:\s+(?:one|ones|version|model|kind|type)\b|\s+aquanomic\b(?:\s+laundry)?)?`, "gi"), `, not the ${name}`);
    // "Not low temp Aquanomic" named the family only inside the no.
    if (name.startsWith("Aquanomic") && text !== query && !/aquanomic(?! 2\.0 low-temp laundry)/i.test(text)) text = `aquanomic${text}`;
  }
  const out = THEY_OUT.exec(text);
  if (out && listed(out[2]!) && !/\b(?:please|pls|thanks|thank you|for (?:us|me|now)|until|from|ever)\b/i.test(out[2]!) && /^(?:\s*(?:\d+|more|some|another|a|an|us|me|it|them|cases?|cs|boxe?s?|pails?|packs?|bottles?|jugs?|gal(?:lons?)?|rolls?|asap|today|tomorrow|please|pls|thanks|thank you)\b[\s,.!]*)*$/i.test(out[3] ?? "")) text = `${out[1]}out of ${text.slice(out[0].length - out[2]!.length)}`;
  // "Floor cleaner without bleach and restroom cleaner" is two cleaners.
  text = text.replace(/\b(cleaner|soap|detergent|sanitizer|polish)(s?\s+(?:without|with no|no)\s+\w+)\s+and\s+(?=\w+\s+\1\b)/gi, "$1$2, and need ");
  return text.replace(/\bif\s+(?:u|you|ya|they|there)\s+(?:dont|don['’]t|do not|no|cant|can['’]t)\s+(?:have|got|get)\s+(?:the\s+|any\s+)?(\d[\d.x×\s]*(?:gal(?:lons?)?|oz|l|liters?))\b[\s,]*(?:then\s+)?(?:(?:just|please|pls|can|u|you)\s+)*(?:send|give|get|bring|do)\s+(?:me\s+|us\s+)?(.+)$/i, "$2 or $1");
}
/** One item named in full, its count or size, and a single word nobody here knows: "Solid Power XL capsules 4/9lb". A no isn't said between a name and its count. */
function oneOddWord(query: string, { unsure, rows, unread, refused }: Found): boolean {
  if (unread || unsure.length !== 1 || rows.length !== 1 || refused.size > 0) return false;
  const odd = unsure[0]!.toLowerCase();
  // "Dr. Cruz clinic hand soap": who it's for.
  if (/^(?:dr|mr|mrs|ms|atty)$/.test(odd)) return new RegExp(String.raw`\b${odd}\.?\s+\w`, "i").test(query);
  if (/\s/.test(odd) || new Set(namedIn(query).map((n) => n.p.id)).size !== 1) return false;
  const words = query.toLowerCase().split(/[\s,]+/).map((w) => w.replace(/[.!?]+$/, ""));
  const at = words.indexOf(odd);
  if (at < 0) return false;
  const before = words.slice(0, at).join(" ");
  return aName(before) && /^\d/.test(words[at + 1] ?? "");
}

/**
 * "Degreaser, no wipes, floor cleaner and hand soap" can be read two ways, so the page asks once. Either answer
 * is their own words with that part said plainly, for the box they can see.
 */
export function twoWays(query: string): { first: string; items: string; want: string; not: string } | undefined {
  const said = /^\s*([^;\n]+?),?\s+(?:no|without|not)\s+([^,;\n]+?),\s*((?:[^,;\n]+?(?:,\s*(?:and\s+)?|\s+(?:and|&|n)\s+))+[^,;\n]+?)\s*[.!]*$/i.exec(query);
  if (!said) return undefined;
  const [, head, no, items] = said as unknown as [string, string, string, string];
  // An amount, "also" or "plus" makes them wanted, and another no doesn't.
  if (/\d|\b(?:also|plus|need|send|want|get|order|add|no|not|without|only|just|instead|please|pls|\w+ dozen)\b/i.test(items)) return undefined;
  const each = items.split(/,\s*(?:and\s+)?|\s+(?:and|&|n)\s+/i).filter(Boolean);
  if (each.length < 2 || !each.every(listed) || !listed(head)) return undefined;
  const first = `${head}, no ${no}`;
  return { first, items, want: `${head}, ${items}, no ${no}`, not: `${first}, ${each.map((one) => `no ${one}`).join(", ")}` };
}

/* ---------- The last check ---------- */

/** "Sink & Surface" is one name, and "remove stains" and "stain remove" are jobs for something here, not a no. "Why not" only asks. */
const oneName = (text: string) => text.replace(/[™®]/g, "").replace(/\bsinks?\s*(?:&|and|n)\s*surfaces?\b/gi, "sinksurface");
const refusedBy = (typed: string, says: string, typing = false) =>
  saysNoTo(oneName(typed).replace(/\bwhy not\b/gi, " ").replace(/\bremov(?:e|es|ing)\b(?= (?:\w+ ){0,3}(?:stains?|spots?|grease|soil|lime|scale|calcium|buildup|fingerprints?|smoke|smells?|odou?rs?)\b)/gi, "clean off").replace(/\b(stains?|spots?|grease|lime|scale|calcium) remove\s*$/i, "$1 remover"), oneName(says), typing);

/** "Don't use it on silver", "never mix it with bleach": what a row warns about isn't what it is. */
const WARNS = /[^.]*\b(?:don['’]t|never|not for|do not)\b[^.]*\./gi;
/** What the row is, in its own words. Names inside it, models and packs are looked at one by one. */
function printed(p: Product) {
  const inside = [...(p.names ?? []), ...(p.models ?? [])];
  // One visit for all of them: "no ants" isn't a no to somebody for the rats.
  if (p.id === "pest-elimination") return p.name;
  // "Spray-and-wipe" is how it's used, and isn't a wipe.
  return `${p.name}. ${inside.reduce((t, name) => t.replaceAll(name, " "), (p.what ?? "").replace(WARNS, " ").replace("spray-and-wipe", "spraying"))}`;
}
/**
 * What each row is and what it's for, in a buyer's words, since not every row prints them: Orange Force is the
 * degreaser and never says so. Looked at one by one, so a no only counts when one of these has all of it.
 */
const KINDS: Record<string, string[]> = {
  "ultra-san": ["chlorine sanitizer", "bleach", "dish machine sanitizer"],
  smartpower: ["dish machine detergent", "rinse aid"],
  "solid-power-xl": ["dish machine detergent"],
  "solid-brilliance": ["rinse aid"],
  dishmachines: ["dishwasher", "dish machine"],
  "oasis-146": ["quaternary sanitizer", "surface sanitizer", "sink sanitizer"],
  "sink-surface": ["surface cleaner", "counter cleaner", "sink cleaner"],
  "hand-dishwashing": ["dish soap", "dish detergent"],
  "orange-force": ["degreaser", "grease cleaner", "all purpose cleaner"],
  stainless: ["stainless cleaner", "stainless polish", "metal polish"],
  "dry-wipe": ["dry wipes"],
  "blue-towel": ["blue towels", "wet wipes", "cleaning cloths", "rags"],
  "floor-care": ["floor cleaner", "mops"],
  restrooms: ["restroom cleaner", "bathroom cleaner", "toilet cleaner"],
  "bar-glass": ["bar glass cleaner", "glass soap"],
  "bar-mat": ["bar mats"],
  filtration: ["water filter"],
  aquanomic: ["laundry detergent", "laundry soap"],
  biocare: ["laundry detergent", "laundry soap"],
  stainblaster: ["laundry stain remover"],
  // Hand care prints its own: "hand sanitizer without the soap" is still this row.
  "pest-elimination": ["pest control"],
};
/** Asked for by its own name, one inside it or its code, outside of what they said no to. */
let wished = { typed: "", rest: "", ids: new Set<string>() };
const askedFor = (p: Product, typed: string) => {
  if (wished.typed !== typed) {
    const { rest } = ruledOut(typed);
    wished = { typed, rest, ids: new Set(namedIn(rest).map((n) => n.p.id)) };
  }
  const { rest, ids } = wished;
  return ids.has(p.id) || !!p.packs?.some((k) => k.code && rest.replace(/[\s-]/g, "").includes(k.code.replaceAll("-", "")));
};
/** A no to a word in the description, like the wipes in "spray-and-wipe", never takes out what they asked for by name. */
const refusesRow = (p: Product, typed: string, typing = false) => (askedFor(p, typed) ? refusedBy(typed, p.name, typing) : saysOut(p, typed, typing));
const saysOut = (p: Product, typed: string, typing: boolean) => refusedBy(typed, printed(p), typing) || !!KINDS[p.id]?.some((kind) => refusedBy(typed, kind, typing));
/** "1 × 2.5 gal" is one pail, not the 1 gal. */
const packSays = (pack: string) => pack.replace(/^1 × /, "");
/** The row without anything on it that they said no to, or nothing when that's the row itself. */
function allowed(p: Product, typed: string, typing = false): Product | null {
  if (refusesRow(p, typed, typing)) return null;
  const names = p.names?.filter((name) => !refusedBy(typed, name, typing));
  const models = p.models?.filter((name) => !refusedBy(typed, name, typing));
  const packs = p.packs?.filter((k) => !refusedBy(typed, `${packSays(k.size)} ${k.code ?? ""}`, typing));
  if (names?.length === p.names?.length && models?.length === p.models?.length && packs?.length === p.packs?.length) return p;
  const none = (now?: unknown[], then?: unknown[]) => !!then?.length && now?.length === 0;
  // A name left out of the list has to leave the sentence it's in, and that's for the row's own words to do.
  if (none(names, p.names) || none(models, p.models) || names?.length !== p.names?.length) return null;
  // "Ultra San smaller than 5 gallons": the item without that pack, and who to ask, as the search does it.
  if (none(packs, p.packs)) return { ...p, models, packs, packsNote: OTHER_SIZE };
  return { ...p, models, packs };
}
/**
 * After everything else has been read, safety first: no row, name or pack is shown that prints what they said
 * no to. It only takes away. When nothing is left, the page says it can't tell, and Ask has their words.
 */
export function lastCheck(typed: string, found: Found, typing = false): Found {
  // "Stainless polish, not a cleaner": it's both, and the page says so beside it.
  // "Towels, no wipes" named nothing of ours, so a towel that's called a wipe isn't it.
  const loosely = found.both.length > 0 && bare(ruledOut(typed).rest).split(" ").filter((w) => w && !LEAD_WORD.test(w) && !HOW_MUCH.test(w)).length < 2;
  const look = (rows: Product[]) => rows.flatMap((p) => (!loosely && found.both.some((b) => b.id === p.id) ? p : (allowed(p, typed, typing) ?? [])));
  const [rows, maybe, apart] = [look(found.rows), look(found.maybe), look(found.apart)];
  const noStrips = (found.strips || found.maybeStrips) && refusedBy(typed, "Test strips", typing);
  // A name they said no to is never read back to them.
  const inside = new Map([...found.inside].map(([id, says]) => [id, says.filter((name) => !refusedBy(typed, name, typing))] as const).filter(([, says]) => says.length > 0));
  found = { ...found, inside };
  const same = (a: Product[], b: Product[]) => a.length === b.length && a.every((p, i) => p === b[i]);
  if (!noStrips && same(rows, found.rows) && same(maybe, found.maybe) && same(apart, found.apart)) return found;
  const strips = found.strips && !noStrips;
  const gone = found.rows.filter((p) => !rows.some((r) => r.id === p.id)).map((p) => p.id);
  const nothing = (found.rows.length > 0 || found.strips) && rows.length === 0 && !strips;
  return { ...found, rows, maybe, apart, strips, both: found.both.filter((p) => rows.some((r) => r.id === p.id)), maybeStrips: found.maybeStrips && !noStrips, refused: new Set([...found.refused, ...gone]), unread: found.unread || (nothing && found.needs.length === 0), understood: false, exact: found.exact && !nothing };
}

/** "Not this one", said about the item they tapped. */
const NOT_THIS = /\b(?:not|dont (?:want|need)|don['’]t (?:want|need)|instead of|rather than|forget|skip|cancel|drop|remove|without) (?:this|that|the first) (?:one|item|product)\b|\b(?:not|instead of|rather than|forget) this(?=\s*(?:$|[,.;!?\n]))/gi;
/**
 * They tapped one item, then wrote about something else: "no bleach, just the towels", "actually I need
 * Lime-A-Way instead, not this one". Any other product named in it counts, unless theirs is in it too.
 * `pack` is the one they tapped, by its own size and code: "15 gal (6117718)".
 */
export function movedOn(item: string, typed: string, name = "", pack = ""): boolean {
  const text = plainer(typed.replace(NOT_THIS, " "));
  if (typed.replace(NOT_THIS, " ") !== typed) return true;
  if (pack && refusedBy(text, packSays(pack))) return true;
  // The 15 gal was tapped, and now it's "the 2.5 gal instead".
  if (pack && /\b(?:only|just|instead|rather|actually|make (?:that|it)|switch|swap|change)\b/i.test(text)) {
    const sizes = sizesIn(text);
    const others = PRODUCTS.find((p) => p.id === item)?.packs?.filter((k) => k.code && sizes.has(k.code)) ?? [];
    if (others.length > 0 && !others.some((k) => pack.includes(k.code!))) return true;
  }
  const away = turnsAway(oneName(text), oneName(name), oneName(name));
  const found = find(text);
  if (!found || found.all) return away;
  if (found.refused.has(item)) return true;
  // The row as this search leaves it: "bar mats, no strips" is still the mats.
  const on = [...found.rows, ...PRODUCTS].find((p) => p.id === item);
  if (on ? refusesRow(on, text) || (name !== on.name && refusedBy(text, name)) : item === "strips" && refusedBy(text, "Test strips")) return true;
  const listed = found.rows.length > 0 ? found.rows : found.maybe;
  const names = named(text);
  // Lime-A-Way was tapped, and now it's Scout: one row, two products.
  const inRow = names.filter((n) => n.p.id === item).map((n) => n.says);
  const tapped = PRODUCTS.find((p) => p.id === item);
  const inside = [...(tapped?.names ?? []), ...(tapped?.models ?? [])].find((says) => name === says || name === `${says} dish machine`);
  if (inside && inRow.length > 0 && !inRow.includes(inside) && !inRow.includes(tapped!.name)) return true;
  if (listed.some((p) => p.id === item) || inRow.length > 0 || ((found.strips || found.maybeStrips) && item === "strips")) return false;
  if (names.length > 0 || away) return true;
  // "I need hand soap" is about something else. "Need this for the stainless counters" isn't.
  if (listed.length > 0 && !found.unsure.length && !/\b(?:this|it|these|them|for|with)\b/i.test(text) && /\b(?:need|want|order|send|get|looking for|\d+ ?(?:cs|cases?))\b/i.test(text)) return true;
  return (listed.length > 0 || found.strips) && /\b(?:only|just|instead|rather|actually|make (?:that|it)|switch|swap|scratch that|never ?mind|nvm|chang(?:e|ed) (?:my|our|the) (?:minds?|order))\b/i.test(text);
}

/** The products named in it that they don't say no to. */
function named(text: string) {
  try {
    return namedIn(ruledOut(text).rest);
  } catch {
    return [];
  }
}

/** The Ask button on a row, or one of its packs, with what was typed. `closest` is a row shown because nothing fit all the words. */
export const askAboutProduct = (p: Product, typed = "", pack?: Pack, closest = false): AskAbout =>
  ask(p, typed, pack, closest, typed.trim() ? heard(p, typed) : undefined);

function heard(p: Product, typed: string) {
  try {
    return { names: namedIn(ruledOut(typed).rest).filter((n) => n.p.id === p.id).map((n) => n.says), silver: needs(typed).includes("silver") };
  } catch {
    return undefined;
  }
}

/* ---------- A name that isn't finished yet ---------- */

const bare = (text: string) => text.toLowerCase().replace(/[™®]/g, "").replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9ñ]+/g, " ").trim();
/** Every name on the page, and the words that find it, with the rows each one is for. */
const NAMES = (() => {
  const all = new Map<string, Set<string>>();
  const add = (says: string, id: string) => all.set(bare(says), (all.get(bare(says)) ?? new Set()).add(id));
  for (const p of PRODUCTS) for (const says of [p.name, ...(p.names ?? []), ...(p.models ?? []), ...WORDS[p.id]!.is, PADS.find((pad) => pad.id === p.pad)!.name, ...(p.packs ?? []).flatMap((k) => k.code ?? [])]) add(says, p.id);
  for (const says of STRIPS.is) add(says, "strips");
  return [...all].map(([says, ids]) => ({ says, joined: says.replaceAll(" ", ""), ids }));
})();
/** What an order starts with, and how many. */
const LEADS_IN = /^(?:(?:hi|hello|hey|hafa|adai|i|we|you|u|do|need|want|order|send|get|got|have|carry|sell|me|us|can|could|looking|for|please|pls|some|any|more|a|an|the|of|and|plus|also|cases?|cs|box(?:es)?|pails?|packs?|bottles?|gallons?|gal|x|\d{1,3}) ?)*$/;
const SAYS_NO = /\b(?:no|not|non|none|never|dont|don['’]t|without|w\/o|skip|except|minus|less|cancel\w*|remove|drop|hold|forget|leave|out|instead|swap|replace|wala|walang|hindi)\b/i;

/** After an item and before the next: how much, what size, and manners. */
const HOW_MUCH = /^(?:\d+(?:\.\d+)?|x|cases?|cs|ctns?|cartons?|boxe?s?|pails?|packs?|bottles?|jugs?|gal|gals|gallons?|oz|ounces?|l|liters?|each|ea|please|pls|plz|thanks|asap)$/;
const JOINS = /^(?:and|plus|also)$/;
const LEAD_WORD = /^(?:hi|hello|hey|hafa|adai|i|we|you|u|do|need|want|order|send|get|got|have|carry|sell|me|us|can|could|looking|please|pls|some|any|more|a|an|the|of|cases?|cs|boxe?s?|pails?|packs?|bottles?|gallons?|gal|x|\d{1,3})$/;
const one = (word: string) => word.replace(/(?<=[a-z]{3})s$/, "");
const SAYS = (() => {
  const all = NAMES.map(({ says, joined }) => ({ words: says.split(" ").map(one), joined }));
  return { all, whole: new Set(all.map(({ words }) => words.join(" "))), most: Math.max(...all.map(({ words }) => words.length)) };
})();
/**
 * Names and amounts, and at most one more name that's only begun: "2 cs oasis 146 and ora". While somebody is
 * typing, nothing can be tapped beside anything else, since "sanitizer for d" may be on its way to drinking
 * water. What they mean is read when they stop, and the list comes with it.
 */
export function plainSoFar(query: string): boolean {
  const words = bare(query.replace(/[,;\n+/]|\.(?!\d)/g, " and ")).split(" ").filter(Boolean).map(one);
  let named = false;
  for (let at = 0; at < words.length; ) {
    const left = words.slice(at);
    if (!named) {
      const rest = left.join(" ");
      if (SAYS.all.some((n) => n.words.some((_, i) => n.words.slice(i).join(" ").startsWith(rest)) || (rest.length > 3 && n.joined.startsWith(rest.replaceAll(" ", ""))))) return true;
      let size = Math.min(SAYS.most, left.length);
      while (size > 0 && !SAYS.whole.has(left.slice(0, size).join(" "))) size--;
      if (size > 0) {
        at += size;
        named = true;
        continue;
      }
      if (!LEAD_WORD.test(left[0]!) && !JOINS.test(left[0]!) && !(left[0] === "for" && words[at - 1] === "looking")) return false;
    } else if (JOINS.test(left[0]!)) named = false;
    else if (!HOW_MUCH.test(left[0]!)) return left.length === 1 && "and".startsWith(left[0]!);
    at++;
  }
  return true;
}

export interface Begun {
  rows: Product[];
  strips: boolean;
  /** Nothing but the beginning of a name was typed, so this answers it. Otherwise it's an order that's still being typed. */
  whole: boolean;
  /** It's also a whole name: "dish", with "dish machine" still possible. Its own answer comes when they stop. */
  done: boolean;
  /** Only the beginning of a name of two words or more: "mop he", "hotel she". Or "cloud", on the way to "cloudy glass". No one is meant by it. */
  aName: boolean;
}
/** What a name that's still being typed could be: "ul", "2 cs oasis 146 and ora". Nothing beside a no. */
export function begun(query: string, found: Found | null): Begun | null {
  if (!found || found.all || found.offUse || found.needs.length > 0 || (!/^\s*no r(?:i(?:n(?:se?)?)?)?\s*$/i.test(query) && (found.refused.size > 0 || SAYS_NO.test(query)))) return null;
  // Another script beside a name could say anything: "oasis 146 いりません".
  if (/[^\p{ASCII}ñÑ™®×‘’“”–—…]/u.test(query)) return null;
  const words = bare(query).split(" ").filter(Boolean);
  for (let at = 0; at < words.length; at++) {
    const head = words.slice(0, at).join(" ");
    const tail = words.slice(at).join(" ");
    const starts = NAMES.filter(({ says, joined }) => says.startsWith(tail) || says.includes(` ${tail}`) || (tail.length > 3 && joined.startsWith(tail.replaceAll(" ", ""))));
    if (starts.length === 0) continue;
    const ids = new Set(starts.flatMap((n) => [...n.ids]));
    const whole = LEADS_IN.test(head);
    const done = whole && NAMES.some(({ says }) => says === tail) && (found.rows.length > 0 || found.strips) && !found.unsure.length;
    const before = whole ? found : find(head);
    if (!before || (!whole && (before.unsure.length > 0 || before.unread || before.rows.length === 0))) return null;
    const sure = before.unsure.length === 0 && !before.unread;
    // What it already means comes first.
    const rows = new Set([...(sure ? before.rows : []), ...PRODUCTS.filter((p) => ids.has(p.id))]);
    return { rows: [...rows].flatMap((p) => allowed(p, query, true) ?? []), strips: ids.has("strips") || (sure && before.strips), whole, done, aName: whole && !head && (tail.includes(" ") || tail === "cloud") };
  }
  return null;
}

/** What the page shows for what's in the box now. The page and its tests both ask here, so what can be tapped is decided once. */
export interface Look {
  found: Found | null;
  begins: Begun | null;
  begun: Begun | null;
  /** The sentence may say no to something, and they haven't asked to see what matched. */
  held: boolean;
  /** Not read yet: only the question can be sent. */
  wait: boolean;
  /** Words after a no that could be wanted or not. */
  either: ReturnType<typeof twoWays>;
  /** They said no to something, so "everything" is everything but that. */
  limited: boolean;
  rows: Product[];
  strips: boolean;
}
export function look(query: string, { typing = false, shown = false, hurt = false, everything = false } = {}): Look {
  let found = find(query, typing);
  const either = !hurt && !typing && found && !found.offUse && (found.unread || found.unsure.length > 0) && found.needs.length === 0 ? twoWays(query) : undefined;
  if (either) found = { ...find(either.first)!, asked: found!.asked };
  const limited = !!found && !found.all && !found.others && (found.refused.size > 0 || found.leftNames.length > 0 || found.rows.some((p) => !PRODUCTS.includes(p)));
  if (everything && limited && !hurt && !typing) {
    const { refused, rows } = found!;
    const all = PRODUCTS.filter((p) => !refused.has(p.id)).map((p) => rows.find((r) => r.id === p.id) ?? p);
    const rest = lastCheck(besideFamily(plainer(query)), { ...found!, rows: all, strips: !refused.has("strips"), others: true, unread: false, unsure: [], needs: [], apart: [] });
    return { found: { ...rest, others: true }, begins: null, begun: null, held: false, wait: false, either: undefined, limited, rows: rest.rows, strips: rest.strips };
  }
  const held = !!found?.unsure.length && !shown;
  const begins = query.trim() && !shown ? begun(query, found) : null;
  const early = typing && !shown && !!found && !found.all && !plainSoFar(query);
  const now = !hurt && !early && begins && ((begins.whole && !begins.done) || typing) ? begins : null;
  // Nothing to show for it yet, and they're still typing.
  const wait = !hurt && (early || (typing && !now && !!found && !found.all && !shown && (held || (found.needs.length === 0 && (found.unread || (found.rows.length === 0 && !found.strips))))));
  const none = hurt || wait;
  return {
    found,
    begins,
    begun: now,
    held,
    wait,
    either,
    limited,
    rows: none ? [] : now ? now.rows : shown ? (found?.maybe ?? []) : held ? [] : (found?.rows ?? []),
    strips: none ? false : now ? now.strips : shown ? !!found?.maybeStrips : !held && !!found?.strips,
  };
}
