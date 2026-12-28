import { PRODUCTS, type Product } from "./data";
import { find, type Found } from "./find";
import type { Fail } from "./find.round11";

/** Round 17: names spelled by ear, orders that say no in the middle, and each no with its own item. Run from find.test.ts. */
const ids = (list: Product[]) => list.map((p) => p.id).sort().join(" ");
const of = (is: (p: Product) => boolean) => ids(PRODUCTS.filter(is));
const LEAF = of((p) => p.brand === "Mighty Leaf Tea");
const SYRUP = of((p) => p.layer === "syrup" && /syrup/i.test(p.name));
const VANILLA = "puremade-vanilla-syrup puremade-zero-sugar-vanilla-syrup sugar-free-vanilla-syrup";
const MEDIUM = "black-label colombian-supremo decaf-colombian-supremo jamaican-blue-mountain kona-fancy";
const SELLERS = "Our site features Lavazza, Torani original syrups, tea and drink mixes. Ask us what’s selling now.";
const DECAF = "These are decaf. Neither page confirms zero caffeine.";

interface See {
  items?: string;
  related?: string;
  read?: string;
  heading?: string;
  note?: string;
  /** Listed as the closest, with no count. */
  close?: boolean;
}
export const ROUND_17: [see: See, ...said: string[]][] = [
  [{ items: "", heading: SELLERS }, "best seller", "top sellers", "what sells best", "what's your best seller?", "bestsellers"],
  [{ items: SYRUP, note: SELLERS, close: true }, "whats your best selling syrup", "most popular syrup"],
  [{ items: "taro" }, "our best seller is taro, need 3 cases", "taro", "2 taro please"],
  [{ items: LEAF, read: "leef>Leaf" }, "mighty leef tea"],
  [{ items: LEAF, read: "mitey>Mighty" }, "mitey leaf tea"],
  [{ items: "lavazza-dek-decaf-espresso", read: "lavassa>Lavazza" }, "lavassa decaf"],
  [{ related: "taro", read: "trane>Train" }, "big trane taro"],
  [{ items: "lavazza-super-crema", read: "creme>crema" }, "super creme"],
  [{ items: "macadamia-nut-syrup" }, "macnut syrup", "macnut", "mac nut syrup"],
  [{ items: SYRUP, close: true }, "snow cone syrup", "shaved ice syrup", "syrup for shave ice"],
  [{ items: "honeydew-creme" }, "pls remove the taro and put honeydew", "we dont have any more honeydew can we get 3 cases", "we're out of honeydew, send 2 bags"],
  [{ items: "java-chip" }, "no longer need the taro just the java chip", "please cancel the taro and add java chip"],
  [{ items: VANILLA }, "i said no coconut! just vanilla syrup"],
  [{ items: "caramel-syrup", close: true }, "da vinci caramel syrup", "monin caramel syrup"],
  [{ items: "", related: "coconut-creme coconut-syrup", close: true }, "coconut milk"],
  [{ items: MEDIUM }, "coffee no Italian roast", "coffee, not italian roast"],
  [{ items: "decaf-colombian-supremo lavazza-dek-decaf-espresso", heading: DECAF }, "coffee no caffeine", "coffee without caffeine"],
  [{ items: "kona-fancy" }, "Kona Fancy 1lb WB", "2 bags kona fancy wb"],
];

/** Pairs of things to ask for, each with a no that takes something from it, and the ids that leaves. */
const EACH: [item: string, no: string, left: (p: Product) => boolean][] = [
  ["coffee", "decaf", (p) => p.layer === "coffee" && !/decaf/i.test(p.name)],
  ["coffee", "lavazza", (p) => p.layer === "coffee" && p.brand !== "Lavazza"],
  ["tea", "green", (p) => p.layer === "tea" && !/green|sencha|jasmine/i.test(p.name)],
  ["vanilla syrup", "sugar free", (p) => p.id === "puremade-vanilla-syrup"],
  ["taro", "matcha", (p) => p.id === "taro"],
  ["java chip", "taro", (p) => p.id === "java-chip"],
];

export function round17(note: Fail): void {
  const all = (found: Found) => [...found.items, ...found.related];
  for (const [see, ...said] of ROUND_17)
    for (const q of said) {
      const found = find(q);
      if (found.unsure) note(q, `is held back over ${found.unsure.join()}`);
      if (see.items !== undefined && ids(found.items) !== see.items.split(" ").sort().join(" ")) note(q, `lists ${ids(found.items) || "nothing"}`);
      if (see.related !== undefined && ids(found.related) !== see.related) note(q, `puts ${ids(found.related) || "nothing"} after it`);
      if (see.read !== undefined && found.respelled?.map((one) => one.join(">")).join() !== see.read) note(q, `reads ${found.respelled?.map((one) => one.join(">")).join() ?? "nothing"}`);
      if (see.heading !== undefined && found.heading !== see.heading) note(q, `is told “${found.heading ?? "nothing"}”`);
      if (see.note !== undefined && !found.notes?.includes(see.note)) note(q, `adds “${found.notes?.join(" / ") ?? "nothing"}”`);
      if (see.close && (found.understood || found.sure || found.relatedTitle !== undefined)) note(q, "is counted as found");
    }
  // Two items at a time, both ways round, with a no on each and with only the first or the last.
  for (const [a, noA, leftA] of EACH)
    for (const [b, noB, leftB] of EACH) {
      if (a === b || noA === b || noB === a) continue;
      const own = (p: Product) => leftA(p) || leftB(p);
      for (const q of [`${a}, not ${noA}, and ${b}, not ${noB}`, `${a} not ${noA}, and ${b} not ${noB}`, `${a}, no ${noA}, ${b}, no ${noB}`]) {
        const found = find(q);
        const want = of(own);
        if (found.unsure || ids(found.items) !== want) note(q, `lists ${ids(found.items) || "nothing"}, not ${want}`);
      }
      for (const q of [`${a}, not ${noA}, and ${b}`, `${a} and ${b}, not ${noB}`]) {
        const found = find(q);
        const [gone, kept, other] = q.endsWith(noB) ? [noB, leftB, a] : [noA, leftA, b];
        const refused = ids(find(gone).items).split(" ");
        for (const p of PRODUCTS.filter(kept)) if (!found.items.includes(p)) note(q, `is missing ${p.id}`);
        const plain = find(other).items;
        if (!plain.some((p) => found.items.includes(p))) note(q, `drops the ${other}`);
        for (const p of all(found)) if (refused.includes(p.id) && !plain.includes(p)) note(q, `lists ${p.id}`);
      }
    }
  // An order that says no in the middle, with and without a second no.
  for (const [out, id] of [["taro", "taro"], ["honeydew", "honeydew-creme"], ["java chip", "java-chip"]] as const)
    for (const [want, other] of [["thai tea", "thai-tea"], ["red velvet", "red-velvet"], ["super crema", "lavazza-super-crema"]] as const)
      for (const no of ["", ", no decaf"])
        for (const q of [`pls remove the ${out} and put ${want}${no}`, `no longer need the ${out} just the ${want}${no}`, `i said no ${out}! just ${want}${no}`]) {
          const found = find(q);
          if (all(found).some((p) => p.id === id)) note(q, `lists ${id}`);
          if (found.unsure || !found.items.some((p) => p.id === other)) note(q, `doesn't list ${other}`);
        }
  const usual = "we usually order 6 bags super crema, 2 bags dek, 4 vanilla syrup and 2 caramel syrup. same again pls";
  for (const [q, never, asks] of [[usual, /(?!)/, ""], [`${usual} but no hazelnut this time`, /hazelnut|super-crema/, "lavazza-super-crema"]] as const) {
    const found = find(q);
    for (const id of ["puremade-vanilla-syrup", "caramel-syrup", ...(asks ? [] : ["lavazza-super-crema", "lavazza-dek-decaf-espresso"])]) if (!found.items.some((p) => p.id === id)) note(q, `is missing ${id}`);
    for (const p of all(found)) if (never.test(p.id)) note(q, `lists ${p.id}`);
    if (asks && !found.described?.some(([p]) => p.id === asks)) note(q, `has no way to ask about ${asks}`);
  }
}
