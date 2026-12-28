import { PRODUCTS, type Product } from "./data";
import { find } from "./find";
import type { Fail } from "./find.round11";

/** Round 19: how many are in the box whatever they're called, where an order goes, and why something isn't wanted. Run from find.test.ts. */
const ids = (list: Product[]) => list.map((p) => p.id).sort().join(" ");
const of = (is: (p: Product) => boolean) => ids(PRODUCTS.filter(is));
const iced = (...counts: number[]) => of((p) => p.layer === "tea" && /iced|pekoe/i.test(p.name) && counts.some((n) => p.pack.startsWith(`Box of ${n}`)));
const EACH = ["count", "ct", "pouches", "pouch", "bags", "tea bags", "packets", "packs", "sachets", "pieces", "pcs", "pkts", "envelopes"];
const ASKED: ((n: number, each: string) => string)[] = [(n, each) => `iced tea ${n} ${each} only`, (n, each) => `iced tea ${n} ${each}`, (n, each) => `iced tea, box of ${n} ${each}`, (n, each) => `only the ${n} ${each} iced tea`];
const REFUSED: ((n: number, each: string) => string)[] = [(n, each) => `iced tea no ${n} ${each}`, (n, each) => `no ${n} ${each}, iced tea`, (n, each) => `iced tea not the ${n} ${each}`, (n, each) => `iced tea, dont want ${n} ${each}`];

const MATCHAS = "aiya-matcha-zen-cafe-blend green-tea-matcha";
const COLOMBIAN = "colombian-supremo decaf-colombian-supremo";
/** Orders, and every item they list. Nothing they turned down is beside them. */
export const ORDERS: [items: string, ...said: string[]][] = [
  [iced(50), "iced tea fifty pouches", "iced tea 50 pouches per box", "iced tea 50-pouch box", "iced tea, the 50s only", "iced tea no 20 or 24 pouches", "iced tea no 20 pouches or 24 pouches", "iced tea no 20 pouches and 24 pouches", "iced tea no 20/24 count", "iced tea no 20 pcs no 24 pcs, thanks"],
  [iced(24, 50), "iced tea no 20s", "iced tea no 20 boxes", "no 20 pouch boxes, iced tea", "iced tea except the 20 pouch ones"],
  ["plain-black-pekoe-tea-1-gallon taro tropical-green-iced-tea-1-gallon-box-of-50 tropical-green-iced-tea-3-gallon-box-of-24", "iced tea no 20 pouches and 24 bags of taro"],
  ["plain-black-pekoe-tea-1-gallon taro tropical-green-iced-tea-1-gallon-box-of-50", "Hafa adai, 2 boxes iced tea 50 packets and 3 taro for our cafe in Dededo please", "20 bags taro, iced tea 50 sachets", "taro x 2 for the airport store, iced tea 50 count for the Tumon store"],
  // How many they want is no size.
  ["taro", "50 bags taro", "taro 20 bags"], ["organic-earl-grey", "50 bags earl grey"], ["lavazza-super-crema", "super crema, 20 bags"], ["kona-fancy", "20 bags of kona fancy for the hotel"],
  [`${COLOMBIAN} kona-fancy`, "two 5 lb Colombian Supremo, no Lavazza, and one Kona Fancy for Tumon", "two 5 lb Colombian Supremo, no Lavazza, and one Kona Fancy", "two 5 lb Colombian Supremo, no Lavazza, and one Kona Fancy for the airport store", "no lavazza due to the price, need kona fancy and colombian for Hagatna"],
  ["kona-fancy", "one kona fancy for Tumon", "kona fancy, no kona mocha"], ["kona-fancy kona-mocha", "kona fancy and kona mocha", "2 kona fancy and 1 kona mocha, no lavazza"], ["kona-fancy taro", "2 kona fancy, 1 taro, no lavazza"],
  [`${MATCHAS} tiger-spice-chai`, ...["because we have a case", "bc we have a case", "since we still have two bags", "cause it didn't sell", "cuz nobody buys it", "as we have plenty", "due to the price", "(still have a case)", "- didn't sell", ", we have a case"].flatMap((why) => [`no taro ${why}, need matcha and chai`, `no taro ${why}, matcha and chai please`]), "since we have a case, no taro, need matcha and chai", "we have a case of taro so no taro, need matcha and chai", "no taro because we have a case need matcha and chai for our hotel in Tumon", "matcha and chai (no taro, still have a case) for our Agana store"],
  ["tiger-spice-chai", "no torani because the last case leaked, need monin and chai", "no taro because we have matcha, need chai"],
  [MATCHAS, "matcha, no taro cause it didn't sell", "matcha because we ran out", "no taro cuz nobody buys it, just matcha", "no taro because customers want matcha"],
  ["honeydew-creme", "no taro because we want honeydew"],
  ["", "no taro because we have plenty, or matcha"],
  ["honeydew-creme red-velvet", "2 honeydew for Agat, no coconut because its a slow seller, 1 red velvet"],
  // "Sans" is without, "na" and "po" are nothing, and what's left after a no stays.
  [of((p) => p.brand === "Lavazza" && !/decaf/i.test(p.name)), "lavazza sans decaf", "lavazza but no decaf, nobody drinks it"],
  [of((p) => p.layer === "tea" && /iced|pekoe/i.test(p.name) && !/green/i.test(p.name)), "iced tea sans green"],
  [of((p) => p.brand === "Lavazza" && !/super crema/i.test(p.name)), "lavazza, anything besides super crema", "lavazza besides super crema"],
  ["caramel-syrup puremade-zero-sugar-caramel-syrup sugar-free-caramel-syrup", "we ran out of caramel, not the sauce the syrup"],
  ["black-label", "black label 5 lb not 1 lb", "black label, 1 lb not the 5 lb", "black label no 1 lb"],
  ["taro", "2 taro, no matcha na", "2 taro po, no matcha na", "2 taro na po", "2 taro, no milk tea please po"],
  ["", "no taro na"], [MATCHAS, "no taro na, matcha po"],
  ["lavazza-gran-espresso", "gran espresso, not the decaf, wrong one last time"],
  ["", "no taro, too sweet, or matcha", "taro, no milk, customer is allergic"],
];
/** Said right after a no, with a mark before it or none. The order is the same without it, and asking stays on top. */
const WHY = ["it's not selling", "it never sells", "nobody orders it", "customers hate it", "boss hates it", "my customers don't like it", "too strong", "too bitter", "way too expensive", "tastes weird", "it tastes funny", "expired last time", "wrong one last time", "have too much already", "we have too much", "it just sits there", "didn't do well", "the last case was sticky"];
const GIVEN: [before: string, after: string][] = [["1 case hot cocoa, no red velvet", "2 java chip"], ["2 taro, no honeydew", ""], ["caramel sauce, no sugar free", ""], ["black label no kona", "1 taro"]];
/** Where it's going never changes what's listed. */
const BASES = ["2 taro, no matcha, 1 chai", "two super crema, no torani, and one kona fancy", "3 vanilla syrup no sugar free", "iced tea no 20 pouches", "2 taro and 1 honeydew", "vanilla and caramel syrup, no sugar free", "vanilla and caramel syrup"];
const GOING = ["for Tumon", "to Dededo", "for our hotel in Tumon", "for the airport store", "to our shop in Santa Rita please", "for the Yigo branch"];

export function round19(note: Fail): void {
  for (const n of [20, 24, 50])
    for (const each of EACH) {
      for (const say of ASKED) {
        const found = find(say(n, each));
        if (found.unsure || ids(found.items) !== iced(n)) note(say(n, each), `lists ${ids(found.items) || "nothing"}`);
        if (found.related.some((p) => !p.pack.startsWith(`Box of ${n}`))) note(say(n, each), `offers ${ids(found.related)}`);
      }
      for (const say of REFUSED) {
        const found = find(say(n, each));
        if (found.unsure || ids(found.items) !== iced(...[20, 24, 50].filter((other) => other !== n))) note(say(n, each), `lists ${ids(found.items) || "nothing"}`);
        if (found.related.some((p) => p.pack.startsWith(`Box of ${n}`))) note(say(n, each), `offers ${ids(found.related)}`);
      }
    }
  for (const all of ["all products", "show me everything", "all teas"]) if ([...find(`${all} no 20 pouches`).items, ...find(`${all} no 20 pouches`).related].some((p) => p.pack.startsWith("Box of 20")) || find(`${all} no 20 pouches`).items.length < 5) note(all, "still has the 20s");
  for (const [items, ...said] of ORDERS)
    for (const q of said) {
      const found = find(q);
      if (found.unsure || ids(found.items) !== items) note(q, `lists ${found.unsure ? `unsure ${found.unsure.join()}` : ids(found.items) || "nothing"}`);
      if (found.related.length > 0) note(q, `offers ${ids(found.related)}`);
    }
  for (const [before, after] of GIVEN) {
    const plain = find(after ? `${before}, ${after}` : before);
    for (const why of WHY)
      for (const mark of [", ", " "]) {
        const q = `${before}${mark}${why}${after ? `, ${after}` : ""}`;
        const found = find(q);
        if (found.unsure || found.items.length === 0 || ids(found.items) !== ids(plain.items) || ids(found.related) !== ids(plain.related)) note(q, `lists ${found.unsure ? "unsure " : ""}${ids(found.items) || "nothing"}, not ${ids(plain.items)}`);
        if (!found.leads.some((lead) => lead.ask)) note(q, "has no way to ask on top");
      }
  }
  for (const q of ["syrups sans vanilla", "torani sans vanilla"]) if (find(q).items.length < 20 || [...find(q).items, ...find(q).related].some((p) => /vanilla/i.test(p.name)) || find(q).respelled?.length) note(q, "still has vanilla");
  for (const q of ["2 taro, 1 red velvet, no matcha its not selling", "2 taro, 1 red velvet, no matcha, blah"]) if (find(q).missing?.some((part) => /taro/i.test(part))) note(q, "asks about the taro that's listed");
  for (const base of BASES) {
    const alone = find(base);
    for (const going of GOING) {
      const found = find(`${base} ${going}`);
      if (found.unsure || ids(found.items) !== ids(alone.items) || ids(found.related) !== ids(alone.related)) note(`${base} ${going}`, `lists ${ids(found.items) || "nothing"}`);
      if (/tumon|dededo|santa|yigo/i.test(going) && !found.leads.some((lead) => lead.to)) note(`${base} ${going}`, "says nothing about delivery");
    }
  }
}
