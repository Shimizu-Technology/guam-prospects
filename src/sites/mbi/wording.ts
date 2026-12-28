import { KINDS } from "./kinds.ts";
import type { Found } from "./find.ts";
import type { Product } from "./hours";
import { list, sizesIn } from "./words.ts";
import { refusals, ruledOut } from "../../kit/guard.ts";
import { mayBeInside } from "./either.ts";
import { familyOf } from "./refuse.ts";

/** A few words read before the search. What they typed is never changed: this is only for looking. */

/** Every name on the list that a "no" could be about. */
const names = new WeakMap<readonly Product[], Set<string>>();
const firstWords = (products: readonly Product[]) => {
  const known = names.get(products);
  if (known) return known;
  const own = new Set(products.flatMap((p) => [p.brand, p.name, ...p.is, ...(p.kinds ?? [])]).flatMap((name) => list(name).slice(0, 1)).filter((word) => word.length > 2));
  names.set(products, own);
  return own;
};
/** After these a "nut" is a nut: "mac nut", "fruit and nut". */
const NUTTY = /\b(?:mac|macadamia|macadamias|pea|fruit|fruit and|fruit &|mixed|tree|hazel|dough|coco|wal|any|no|with|and|the|of|for)$/i;
/** "5 cs x ketchup" is an amount. */
const COUNTED = /(?:\d|\b(?:cs|cases?|box(?:es)?|bx|bags?|packs?|pcs|ct|cans?|bottles?|trays?|cartons?|dozen|qty))\s*$/i;
/** "Chips nut Doritos", "chips x Doritos": a slip for "not", or a cross. Either way the next thing may be the one they don't want. */
function slipOfNot(products: readonly Product[], text: string): string {
  return text.replace(/(?<=[\p{L}’'][\s,]+)(nut|nto|nott|noy|mot|knot|nit|x|✗|✘|❌)\s+(?=(?:the |any |your )?([\p{L}’']+))/giu, (all, word: string, next: string, at: number) => {
    const before = text.slice(0, at).trimEnd().replace(/,$/, "");
    if (COUNTED.test(before) || (/^nut$/i.test(word) && NUTTY.test(before))) return all;
    const [name = ""] = list(next);
    // Nuts go with chocolate and butter, so there only a brand counts.
    const own = /^nut$/i.test(word) ? products.some((p) => list(p.brand)[0] === name) || /^(?:chips?|gum|ketchup|soap|pizza|cookies?)$/.test(name) : firstWords(products).has(name);
    return own ? "not " : all;
  });
}
const BAKING = /\bbaking[\s-]+(?:suppl(?:y|ies)|goods?|stuffs?|ingredients?|needs?|items?|things?|products?|essentials?|materials?)\b/gi;
export const reworded = (products: readonly Product[], text: string) => slipOfNot(products, text).replace(BAKING, "baking");

/** "Food", "party food", "food for fiesta": all of it, and never the brand with "Food" in its name. */
const ASKING = "(?:what|which|any|all|all of|your|the|some|got|show|me|us|see|do|you|have|u|we|i|need|want|looking|for|kinds?|types?|of|sell|carry|order|buy|get|is|there|please|pls|hi|hello)";
const WHO = "(?:fiestas?|part(?:y|ies)|kids?|child(?:ren)?|school|restaurant|hotel|store|office|family|event|wedding|christening|baptism|graduation|birthday|funeral|rosary|novena|bbq|barbecue|picnic|beach|catering|camp|church|guests?|people|resale|holidays?|christmas|thanksgiving|weekend)";
const FOOD = new RegExp(String.raw`^\W*(?:${ASKING}\W+)*(?:(?:${WHO}|local|good|bulk|wholesale|island|cheap)(?:['’]?s)?\s+)*foods?(?:\s+(?:items?|list|stuff|suppl(?:y|ies)|products?|things?))?(?:\s+(?:for|at)\s+(?:(?:a|an|the|my|our|his|her|this|\d+)\s+)*(?:${WHO}(?:['’]?s)?\s*)+)?(?:\s*${ASKING})*\W*$`, "i");
const CARE = new Set(KINDS.find(({ id }) => id === "care")?.groups);
export const allFood = (products: readonly Product[], text: string) => (FOOD.test(text) ? products.filter((p) => !CARE.has(p.group)) : undefined);
const NAMED = /\b(?:anchor|professionals?|fonterra)\b/i;
/** "Food" on its own never means Anchor Food Professionals. */
export const notTheBrand = (text: string, found: Found, search: (text: string) => Found): Found => {
  if (!/\bfoods?\b/i.test(text) || NAMED.test(text) || ![...found.items, ...found.like].some((p) => /\bFood\b/.test(p.brand))) return found;
  const rest = text.replace(/\bfoods?\b/gi, " ").trim();
  const real = /\p{L}{3}/u.test(rest) ? search(rest) : undefined;
  const ids = new Set(real ? [...real.items, ...real.like].map(({ id }) => id) : []);
  const [items, like] = [found.items, found.like].map((rows) => rows.filter((p) => !/\bFood\b/.test(p.brand) || ids.has(p.id))) as [Product[], Product[]];
  return { ...found, items, like, ...(items.length + like.length === 0 && { whole: false, known: false }) };
};

type Search = (text: string) => Found;
const plain = (found: Found) => !found.unsure && !found.untold && !found.browse && !found.service;
const rowsOf = ({ items, like }: Found) => [...items, ...like];

/** "10 cs low fat milk, 2 cs cheddar": the low fat is about the milk, so each line is looked up by itself. */
export function lineByLine(text: string, search: Search): Found | undefined {
  if (!/\b(?:low|reduced)[\s-]?fat\b/i.test(text) || refusals(text).refused.length > 0) return undefined;
  const lines = text.split(/[,;\n]|\s+(?:and|&|plus|\+)\s+/i).map((line) => line.trim()).filter((line) => /\p{L}{3}/u.test(line));
  if (lines.length < 2 || lines.length > 30) return undefined;
  const found = lines.map(search);
  // The milk line has to find a milk that prints it.
  if (!found.every(plain) || !lines.every((line, i) => !/fat\b/i.test(line) || rowsOf(found[i] as Found).some((p) => /low fat/i.test([p.name, ...(p.kinds ?? [])].join())))) return undefined;
  const merge = (key: "items" | "like") => {
    const rows = new Map<string, Product>();
    for (const p of found.flatMap((one) => one[key])) {
      const was = rows.get(p.id);
      rows.set(p.id, was?.kinds && p.kinds ? { ...p, kinds: [...new Set([...was.kinds, ...p.kinds])] } : p);
    }
    return [...rows.values()];
  };
  const items = merge("items");
  const like = merge("like").filter(({ id }) => !items.some((p) => p.id === id));
  if (items.length === 0) return undefined;
  const missing = lines.filter((_, i) => rowsOf(found[i] as Found).length === 0).map((line) => line.replace(/^\W*\d+\s*(?:(?:cs|cases?|bx|boxe?s?|bags?|packs?|ct|pcs|x)\b\s*)?(?:of\s+)?/i, ""));
  return { ...(found[0] as Found), text, items, like, missing, whole: missing.length === 0 && found.every(({ whole }) => whole), known: false, started: false, respelled: found.some(({ respelled }) => respelled), left: [] };
}

/** "All your drinks except the milk teas": the one list without the other, when both are things we list. */
export function allBut(text: string, search: Search): Found | undefined {
  const { want, no } = /^\W*(?:(?:i|we)(?:['’]ll| will)? (?:want|need|take|like) )?(?:all|any|every|everything in|show me)(?: of)?(?: (?:the|your|you have in))*\s+(?<want>[^,;.!?]+?),?\s+(?:except(?: for)?|but(?: not)?|minus|besides|other than|apart from|excluding|without|not)\s+(?:(?:the|your|any|all)\s+)*(?<no>[^,;.!?]+?)[\s.!?]*$/i.exec(text)?.groups ?? {};
  if (!want || !no || mayBeInside(text, no) || /^(?:milk|dairy|nuts?|chocolate|sugar|cream|cheese|butter)$/i.test(no.trim()) || /\b(?:no|not|only|just|except|with|without|and|or)\b/i.test(`${want} ${no}`) || sizesIn(text).length > 0) return undefined;
  const [all, theirs] = [search(want), search(no)];
  if (!plain(all) || !plain(theirs) || !all.whole || !theirs.whole || theirs.respelled || theirs.items.length === 0) return undefined;
  const gone = new Map(theirs.items.map((p) => [p.id, p]));
  // "All your candy except Hershey": the other names Hershey makes go too.
  const makers = new Set(theirs.items.map(({ brand }) => brand).filter((brand) => brand && list(no).join(" ") === list(brand).join(" ").replace(/ s$/, "")));
  const items = all.items.flatMap((p) => {
    if ([p.brand, ...familyOf(p.brand)].some((name) => makers.has(name))) return [];
    const out = gone.get(p.id);
    if (!out) return ruledOut(text, `${p.brand} ${p.name}`) ? [] : [p];
    const kinds = p.kinds && out.kinds ? p.kinds.filter((kind) => !out.kinds?.includes(kind)) : [];
    return kinds.length > 0 ? [{ ...p, kinds }] : [];
  });
  return items.length > 0 && items.length < all.items.length + 1 ? { ...all, text, items, like: [], whole: false, refused: true, left: [[...makers][0] ?? no.trim()] } : undefined;
}

const SEND = "(?:(?:just|only|please|pls|so|but|and|then|we|i|can|you|could)\\s+)*(?:send|need|want|get|give|gimme|bring|take|order|have|just|only|do|switch to|go with|use)(?:\\s+(?:us|me|some|the|only|just|more))*";
const NOT_ONE = [
  new RegExp(String.raw`^\W*(?:no more|no|skip(?: the)?|stop(?: sending)?(?: the)?|(?:we |i )?(?:do not|don['’]?t) (?:want|need)(?: any)?(?: more)?|cancel(?: the)?|done with)\s+(?<no>[^,;.!?]+?)\s*(?:[,;.!–-]+|\s(?=(?:just|only|but|send)\b))\s*(?:${SEND}\s+)(?<want>[^,;.!?]+?)[\s.!]*$`, "i"),
  new RegExp(String.raw`^\W*(?:${SEND}\s+)?(?<want>[^,;.!?]+?)\s*,?\s+(?:but |and )?(?:no|not|no more|without|except|instead of|rather than)\s+(?:the |any |more )*(?<no>[^,;.!?]+?)[\s.!]*$`, "i"),
];
/** "No more Hershey, send Cadbury": they name the one they want, so it stays though the other company makes it. */
export function otherBrand(products: readonly Product[], text: string, search: Search): Found | undefined {
  const brandOf = (name: string) => {
    const said = list(name.replace(/\b(?:chocolates?|candy|candies|bars?|products?|stuff|please|pls|instead|brand|cups?|\d+|cs|cases?|of)\b/gi, " ")).join("");
    const near = (brand: string) => {
      const own = list(brand).join("");
      return said.length > 3 && (own === said || own === `${said}y` || `${own}s` === said || own.replace(/s$/, "") === said.replace(/s$/, ""));
    };
    return products.find((p) => p.brand && near(p.brand))?.brand;
  };
  for (const form of NOT_ONE) {
    const { want, no } = form.exec(text)?.groups ?? {};
    if (!want || !no) continue;
    const [wants, turned] = [brandOf(want), brandOf(no)];
    if (!wants || !turned || wants === turned) continue;
    const found = search(want);
    const items = found.items.filter((p) => p.brand === wants && !ruledOut(text, [p.brand, p.name, ...(p.kinds ?? [])].join(" ")));
    if (!plain(found) || items.length === 0) continue;
    return { ...found, text, items, like: [], whole: false, refused: true, left: [turned] };
  }
  return undefined;
}
