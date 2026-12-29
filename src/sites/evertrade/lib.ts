import { createContext, useContext } from "react";
import data from "./data/items.json";
import { ASK_WHICH, BY_NAME, covers, LID_NOTE, NO_LID, RIMS } from "./fit";
import site from "./site.json";

export const BASE = "/evertrade";
export const CONTACT = { ...site.contact, tel: `tel:${site.contact.phone}`, mail: `mailto:${site.contact.email}` };

export interface Item {
  id: number;
  group: string;
  title: string;
  size?: string;
  pack?: string;
  detail?: string;
  codes?: [label: string, code: string][];
  tags?: string[];
}

export const GROUPS = data.groups;

/** Same thing in different sizes sits together, smallest first. Trash bags go by gallons alone. */
export const ITEMS = (() => {
  const all = data.items as unknown as Item[];
  const place = new Map<string, number>();
  all.forEach((one, i) => {
    const family = one.group + one.title;
    if (!place.has(family)) place.set(family, i);
  });
  const amount = (one: Item) => {
    const [, whole, part] = /^(\d*\.?\d*)([½⅓⅔¼¾⅙⅜⅞])?/.exec(one.size ?? "") ?? [];
    return Number(whole || 0) + (part ? { "½": 1 / 2, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 1 / 4, "¾": 3 / 4, "⅙": 1 / 6, "⅜": 3 / 8, "⅞": 7 / 8 }[part]! : 0);
  };
  const rank = (one: Item) => (one.group === "bags" ? 0 : (place.get(one.group + one.title) ?? 0));
  // Of two bags at the same gallons, the one with dimensions comes first.
  const vague = (one: Item) => Number(one.group === "bags" && !one.detail);
  return [...all].sort((a, b) => rank(a) - rank(b) || amount(a) - amount(b) || vague(a) - vague(b));
})();
const BY_ID = new Map(ITEMS.map((item) => [item.id, item]));

export function item(id: number): Item {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`No item ${id}`);
  return found;
}

/** The code of an item that has only one. */
export const codeOf = (id: number) => item(id).codes?.[0]?.[1] ?? "";

/** What one question is about. */
export interface Subject {
  name: string;
  /** The sheet's title when it isn't about one item. */
  title?: string;
  rows: [string, string][];
  question?: string;
  /** A plain question to offer under what they typed. */
  suggest?: string;
  /** The question is the buyer's own search, so Remove never takes it out. */
  typed?: boolean;
  /** An item with many codes asks which one first. The likeliest are listed first. */
  pick?: { kind: "sizes" | "colors" | "versions"; of: { label: string; code: string; subject: Subject }[] };
}

/** "12–14 oz" and "98 mm" stay whole at the end of a line. For plain text, like a sheet's title. */
export const glue = (text: string) => text.replace(/(\d)–(?=\d)/g, "$1\u2060–\u2060").replace(/(\d) (?=(?:oz|mm|gal|in)\b)/g, "$1\u00a0");

/** The site's font has no sixth or ninth, so every share of a pan is written with a slash. */
export const shareSaid = (text: string) => text.replace(/^[½⅓¼⅙⅑](?=, |$)/, (sign) => ({ "½": "1/2", "⅓": "1/3", "¼": "1/4", "⅙": "1/6", "⅑": "1/9" })[sign]!);
export const codeText = (codes: Item["codes"] = []) => codes.map(([label, code]) => (label ? `${shareSaid(label)}: ${code}` : code)).join(", ");

/** Where all of this comes from, and when it was read. */
export const SOURCE = "Evertrade's online list, checked December 2026";

const lower = (text: string) => (/^(PVC|T-shirt|Fold|Philippine)/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1));

/** Two listings give one size in the title and another in the description. Both stay in sight, and the question asks which. */
const TWO_SIZES: Record<number, { size: string; note: string; rest?: string; ask: string }> = {
  82: { size: "4″, blade 4¾″", note: "Listed as 4″. Blade described as 4¾″. Confirm length.", rest: "Full wave cut, stainless steel", ask: "Is the SK16 blade 4″ or 4¾″ long?" },
  217: { size: "7.5″ or 7.75″", note: "Listed as 7.75″. Described as 7.5″. Confirm length.", ask: "Is C9100 7.5″ or 7.75″ long?" },
};
export const twoSizes = (one: Item) => TWO_SIZES[one.id];

/** "16 oz clear plastic cup", but never the same size or the same word twice. */
export function nameOf(one: Item, size = one.size): string {
  const said = one.title.toLowerCase();
  // Glass names are names: Old Fashioned, Super Mug.
  const name = one.group === "glass" ? one.title : lower(one.title);
  const plain = size && !twoSizes(one) && size.length < 14 && !size.includes(",") && !size.includes("overall") && !/^(full|half|2\/3|[½])/i.test(size) && !` ${said} `.includes(size.length < 4 ? ` ${size.toLowerCase()} ` : size.toLowerCase().replace(/ (tall|oz)$/, ""));
  return plain ? `${size} ${name}` : name;
}

/** A pack the list prints without saying what it means, like "1612/4". */
const unclear = (one: Item) => /^(.+)\. Ask about the case pack\.$/.exec(one.pack ?? "")?.[1];

/** The question when nothing was typed, and the one offered when something was. */
export const PLAIN = "What does this cost, and do you have it now?";
const PRICE = "What does it cost, and do you have it now?";

/** A bag the list gives gallons for, but no dimensions. */
export const bagGap = (one: Item) => (one.group !== "bags" || one.detail ? "" : "Dimensions not listed. Ask.");

/** Lids whose fit the list leaves open. The question starts there, and names no cup the buyer hasn't. */
const OPEN = new Map<number, string>([
  ...RIMS.flatMap((rim) => rim.lids.filter((lid) => lid.noRim || rim.cups.some((cup) => !covers(lid, cup))).flatMap((lid) => lid.ids.map((id) => [id, lid.noRim ? `What rim size is ${codeOf(id)}? ${PRICE}` : `Which cup sizes does ${codeOf(id)} fit? ${PRICE}`] as const))),
  ...ASK_WHICH.flatMap((set) => set.lids.map((id) => [id, `Which containers does ${codeOf(id)} fit? ${PRICE}`] as const)),
]);

/** Where the list leaves something open, the question asks that first. */
export function questionOf(one: Item): string | undefined {
  const two = twoSizes(one);
  if (two) return `${two.ask} ${PRICE}`;
  const odd = unclear(one);
  if (odd) return `The list says ${odd}. How many come in a case? ${PRICE}`;
  if (bagGap(one)) return `What are the dimensions of ${codeOf(one.id)}? ${PRICE}`;
  return OPEN.get(one.id);
}

const listedNote = (one: Item) => {
  const two = twoSizes(one);
  return two ? [two.note, two.rest].filter(Boolean).join(" ") : one.detail;
};

export function subjectOf(one: Item, size = one.size): Subject {
  const rows: [string, string][] = [["Item", one.title]];
  const odd = unclear(one);
  const codes = one.codes ?? [];
  const kind = kindOf(one);
  if (size && (codes.length < 2 || kind === "colors")) rows.push(["Size", twoSizes(one)?.size ?? size]);
  if (codes.length > 1) rows.push(["Comes in", `${codes.length} ${kind}`]);
  if (one.pack) rows.push(["Sold as", odd ? `${odd}, as listed` : one.pack]);
  if (codes.length === 1) rows.push(["Code", codeText(codes)]);
  const note = listedNote(one);
  if (note) rows.push(["Listed note", note]);
  if (codes.length < 2) return { name: nameOf(one, size), rows, question: questionOf(one) };
  return { name: nameOf(one, size), rows, question: `${twoSizes(one) ? `${twoSizes(one)!.ask} ` : ""}Which ${kind} do you have now, and what do they cost?`, pick: { kind, of: codes.map(([label, code]) => ({ label: shareSaid(label), code, subject: variantOf(one, label, code) })) } };
}

/** What sets the codes of one item apart. */
export const kindOf = (one: Item): "colors" | "sizes" => (/^(White|Black|Red|Blue|Green|Yellow|Tan|Beige|Clear)\b/.test(one.codes?.[0]?.[0] ?? "") ? "colors" : "sizes");

/** One size or color of an item that has several codes. */
export function variantOf(one: Item, label: string, code: string): Subject {
  const known = one.title.toLowerCase().includes(label.toLowerCase());
  const color = kindOf(one) === "colors";
  const name = color ? nameOf(one) : lower(one.title);
  const rows: [string, string][] = [["Item", one.title], [color ? "Color" : "Size", shareSaid(label)], ["Code", code]];
  const two = twoSizes(one);
  if (color && one.size) rows.splice(1, 0, ["Size", two?.size ?? one.size]);
  if (one.pack) rows.splice(-1, 0, ["Sold as", one.pack]);
  if (two) rows.push(["Listed note", two.note]);
  return { name: known ? name : `${name}, ${/^[A-Z][a-z]/.test(label) ? lower(label) : shareSaid(label)}`, rows, ...(two && { question: questionOf(one) }) };
}

/** What a row says about an item besides its name. The rest waits in the question. */
const TOLD = /(^|\. )(Lids sold separately|Compostable bagasse|Ice cream disher)/g;
export const noteOf = (one: Item) => twoSizes(one)?.note ?? LID_NOTE[one.id] ?? one.detail?.replace(TOLD, "").replace(/^(For .*oz) plastic cups$/, "$1 cups").trim() ?? "";
/** The size stands beside a lid's name in a row, so the name leaves it out. */
export const rowName = (one: Item) => (one.group === "lids" ? one.title.replace(/ for \d.*? oz (?!and )/, " for ") : one.title);
/** The case pack without its sleeves: "1,000 per case". A total the list prints with no unit keeps them, so it still says something. */
export const packOf = (one: Item) => (one.pack ?? "").replace(/(?<=[a-z]) \(.*\)/, "").replace(/^(\d+) (?:packs|boxes) of (\d+)/, "$1 × $2");

export const AskContext = createContext<(subject: Subject) => void>(() => {});
export const useAsk = () => useContext(AskContext);

const PARTS: Record<string, string> = { "½": ".5", "¼": ".25", "¾": ".75", "⅓": ".333", "⅔": ".667", "⅛": ".125", "⅜": ".375", "⅞": ".875" };
/** 1½ and 1 1/2 are both 1.5. */
export const decimal = (text: string) =>
  text.replace(/(\d+)\s?([½¼¾⅓⅔⅛⅜⅞])/g, (_, n: string, f: string) => n + PARTS[f]!).replace(/(\d+)[ -](\d)\/([248])(?!\d)/g, (_, n: string, a: string, b: string) => String(Number(n) + Number(a) / Number(b)));

/** One name for a code, however it's typed: "ckc16" is C-KC16. */
export const flat = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/* ---------- What's drawn ---------- */

const CHART = new Map<number, string>([
  ...RIMS.flatMap((rim) => [...rim.cups, ...rim.lids].flatMap((one) => one.ids.map((id) => [id, String(rim.mm)] as const))),
  ...BY_NAME.flatMap((set) => set.pairs.flatMap((pair) => [...pair.cups, ...pair.lids].map((id) => [id, set.id] as const))),
  ...ASK_WHICH.flatMap((set) => [...set.cups, ...set.lids].map((id) => [id, "ask"] as const)),
  ...NO_LID.map((id) => [id, "none"] as const),
]);

export const STEAM = 406;
/** Where an item is drawn or charted on this site. */
function drawing(one: Item): { at: string; to: string; say: string } | null {
  const set = CHART.get(one.id);
  if (set) return { at: "lids", to: `/lids?set=${set}`, say: "See which lid goes with which cup" };
  const to = (at: string, say: string, search = "") => ({ at, to: `/sizes${search}#${at}`, say });
  if (one.group === "bags") return to("bags", "See the bag sizes drawn to scale", `?gal=${/\d+/.exec(one.size!)![0]}`);
  if (one.title.startsWith("Hinged container")) return to("boxes", "See the box sizes drawn to scale", `?box=${parseInt(one.size!)}`);
  if (one.id === STEAM) return to("pans", "See the pan sizes and depths side by side");
  if (one.title.startsWith("Aluminum") && one.group === "pans") return { at: "pans", to: "/sizes#foil", say: "See the aluminum pans by size" };
  if (one.title.startsWith("Disher")) return to("dishers", "See the dishers side by side");
  if (/^Cutting board(?! rack)/.test(one.title)) return to("boards", "See the board sizes drawn to scale");
  if (one.group === "glass") return { at: "glasses", to: `?glass=${codeOf(one.id)}#glasses`, say: "See the glasses lined up by ounces" };
  return null;
}
/** The drawing a list of results is about, if it covers at least three of the first eight, or half of a short list. It opens at one size or section only when they share that too. */
export function drawnFor(found: Item[]): { to: string; say: string } | null {
  const all = found.slice(0, 8).flatMap((one) => drawing(one) ?? []);
  const count = (at: string) => all.filter((one) => one.at === at).length;
  const first = [...all].sort((a, b) => count(b.at) - count(a.at))[0];
  if (!first || (count(first.at) < 3 && count(first.at) * 2 <= Math.min(found.length, 8))) return null;
  if (first.at === "pans" || all.filter((one) => one.at === first.at).every((one) => one.to === first.to)) return first;
  return { to: first.to.replace(/\?[^#]*/, ""), say: first.say };
}
