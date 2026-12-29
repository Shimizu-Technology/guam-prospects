/** What the search shows while a name is still being typed. Any beginning of a listed name or word is a match, and nothing says it failed until they stop. */
import { GROUPS, PRODUCTS, type Product } from "./data";
import { lastCheck, reading, searchProducts, type Found } from "./find";

const simple = (text: string) =>
  text.normalize("NFKD").replace(/[\u0300-\u036f’‘`´']/g, "").toLowerCase().replace(/&/g, " and ").replace(/(?<!\d)\.|\.(?!\d)|[^a-z0-9.]+/g, " ").trim();

/** Each row by the words it's listed under. */
const ROWS = PRODUCTS.map((p) => {
  const texts = [p.name, p.full ?? "", p.also ?? "", p.kind ?? "", p.pack].map(simple).filter(Boolean);
  const words = new Set(texts.flatMap((text) => text.split(" ")));
  const starts = [p.name, p.full ?? ""].map(simple).filter(Boolean).flatMap((text) => text.split(" ").map((_, i, all) => all.slice(i).join("")));
  return { p, words: [...words], starts };
});

/** Kinds and other names, as buyers say them. Each one shows what the finished word shows. */
const KINDS = [
  ...GROUPS.flatMap((g) => [g.short, g.title]), "coke", "coca cola", "foremost", "indulgence", "f’real", "blend", "minute maid", "soda", "soft drinks", "pop", "sports drinks", "drinking water", "purified water", "juice", "orange juice", "lemonade",
  "tea", "iced tea", "sweet tea", "unsweetened tea", "coffee", "milkshakes", "shakes", "smoothies", "whole milk", "low fat milk", "chocolate milk", "shelf stable milk", "root beer", "ginger ale", "cans", "bottles", "syrup", "bag in box", "concentrate", "dispensers", "zero sugar",
].map((name) => ({ name, key: simple(name).replace(/ /g, "") }));
const kindRows = new Map<string, Product[]>();
function rowsOf(kind: string): Product[] {
  const known = kindRows.get(kind);
  if (known) return known;
  const f = searchProducts(kind);
  const rows = f.held ? [] : [...f.items, ...f.close];
  kindRows.set(kind, rows);
  return rows;
}

const HELLO = /^\s*(?:(?:hi|hello|hey|please|pls|can|could|you|u|we|i|need|want|get|send|give|do|have|got|any|some|the|me|us|a|an|of|\d+|cases?|cs|box(?:es)?|x)\b[\s,.!]*)+(?=\S)/i;
/** The rows a half-typed name may be about. Every finished word has to be one of the row's own. */
function beginnings(typed: string): Product[] {
  const read = (text: string): Product[] => {
    const words = simple(text).split(" ").filter(Boolean);
    const run = words.join("");
    const last = words.pop();
    if (!last) return [];
    const own = ROWS.filter((row) => row.starts.some((start) => start.startsWith(run)) || (words.every((word) => row.words.includes(word)) && row.words.some((word) => word.startsWith(last))));
    const first = own.filter((row) => row.starts[0]?.startsWith(run));
    const kinds = KINDS.filter(({ key }) => key.startsWith(run)).flatMap(({ name }) => rowsOf(name));
    return [...new Set([...first.map((row) => row.p), ...own.map((row) => row.p), ...kinds])];
  };
  const whole = read(typed);
  return whole.length > 0 ? whole : read(typed.replace(HELLO, ""));
}

/** With any of these in the text, only the full reading counts: a beginning must never bring back what they said no to. */
const A_NO = /\b(?:no|not|non|nor|neither|never|without|w\/o|except|besides|minus|skip|hold|avoid|instead|rather|last|later|next|enough|plenty|sick|tired|remove|cancel|stop|drop|scratch|leave|out|only|just|but(?=\s)|dont|wont|cant|doesnt|hate|86|allerg\w*|banned|swap|sub|substitute|switch|replace|returning|already)\b|n[’']t\b|[❌✖✗✘👎🚫⛔🙅]/iu;

const show = (f: Found, items: Product[]): Found => ({ kind: items.length > 0 ? "items" : "none", items, close: [], places: f.places, parts: f.parts, missing: [], gone: f.gone, named: f.named });

/** While they type: rows, or one neutral line. What we don't list and what we can't tell wait until they stop. */
export const whileTyping = (typed: string): Found => lastCheck(typed.trimEnd(), begun(typed), true);
function begun(sofar: string): Found {
  // "Coke no" may be on its way to anything, so the Coke stays until they've said what.
  const typed = sofar.replace(/(?<=\S)\s+(?:n|no|not|non)\s*$/i, "");
  const f = reading(typed);
  const rows = f.held ? [] : [...f.items, ...f.close];
  if (A_NO.test(typed) || f.gone.length > 0) return { ...show(f, rows), head: f.items.length > 0 ? f.head : undefined };
  const start = beginnings(typed);
  if (rows.length === 0 && start.length === 0) {
    if (f.kind === "place" || f.kind === "service" || f.cow || f.offices) return f;
    // "2 cs Coke and spr": the Coke stays while the next one is typed.
    const [, before = "", next = ""] = /^(.*\S)\s*(?:[,;\n+&]|\b(?:and|plus)\b)\s*([^,;\n+&]*)$/is.exec(typed) ?? [];
    // Each thing before it has to be a plain name too: "taking a break from Sprite, coke" isn't.
    const had = before && before.split(/\s*(?:[,;\n+&]|\b(?:and|plus)\b)\s*/i).filter(Boolean).every((part) => beginnings(part).length > 0) ? searchProducts(before) : undefined;
    // "Soda, zero sprite" and "Fanta, caffeine free" may be a no, so those wait for the full reading.
    const more = /^\s*(?:0|zero|caff\w*|low|less|sugar)\b/i.test(next) ? [] : beginnings(next);
    return show(f, had && !had.held && (!next.trim() || more.length > 0) ? [...new Set([...had.items, ...more])] : []);
  }
  return show(f, [...new Set([...f.items, ...start, ...rows])]);
}

/** Once they stop. A beginning of a name we list still counts: "snick" is Snickers. */
export function onceTyped(typed: string): Found {
  const f = searchProducts(typed);
  if (f.kind !== "none" || f.say || f.held || f.gone.length > 0 || f.missing.length > 0 || f.places.length > 0 || A_NO.test(typed) || simple(typed).length < 2) return f;
  const begun = beginnings(typed);
  return begun.length > 0 ? lastCheck(typed, { ...f, kind: "items", items: begun }) : f;
}
