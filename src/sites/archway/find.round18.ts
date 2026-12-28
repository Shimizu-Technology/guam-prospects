import { PRODUCTS, type Product } from "./data";
import { find } from "./find";
import type { Fail } from "./find.round11";

/** Round 18: "only" on every row, a mark between an item and its trait, cases written any way, and whose shop it goes to. Run from find.test.ts. */
const ids = (list: Product[]) => list.map((p) => p.id).sort().join(" ");
const of = (is: (p: Product) => boolean) => ids(PRODUCTS.filter(is));
const COFFEE = of((p) => p.layer === "coffee");
const REGULAR = of((p) => p.layer === "coffee" && !/decaf/i.test(p.name));
const DECAF = of((p) => p.layer === "coffee" && /decaf/i.test(p.name));
const VANILLA = "puremade-vanilla-syrup puremade-zero-sugar-vanilla-syrup sugar-free-vanilla-syrup";

/** Items, and then nothing beside them. */
export const JUST: [items: string, ...said: string[]][] = [
  ["puremade-caramel-sauce", ...["Torani caramel sauce only, please", "torani caramel sauce only", "only torani caramel sauce", "just torani caramel sauce please", "torani caramel sauce, nothing else", "torani caramel sauce and nothing else please", "strictly torani caramel sauce", "torani caramel sauce that's it", "caramel sauce, no others", "caramel sauce (nothing else)", "caramel sauce, don't send anything else"]],
  [COFFEE, "only coffee", "coffee only please", "strictly coffee", "just coffee, nothing else"],
  [REGULAR, "coffee, regular only", "coffee regular only", "coffee - regular only", "coffee/regular only", "coffee\nregular only", "coffee (regular only)", "coffee. regular only", "regular only coffee", "regular coffee only"],
  [VANILLA, "vanilla syrup, no other syrups", "only vanilla syrup", "just vanilla syrup, nothing else"],
  ["", "strictly monin caramel syrup", "only monin caramel syrup"],
  ["puremade-caramel-sauce taro", "2 taro, torani caramel sauce only"],
];
/** One item, however it's written. */
export const SAME_AS: [items: string, ...said: string[]][] = [
  ["100-crushed-mango", "6 x 46 oz mango", "case of 6 x 46 oz mango", "case of 6 x 46 mango", "2 cases of 6 x 46 oz mango", "6/46oz mango", "6/46 mango", "46 oz case of 6 mango", "mango 46 oz (case of 6)", "mango, 46 oz x 6", "six 46 oz bottles mango", "six 46 oz bottles of mango"],
  ["taro", "5 x 3 lb taro", "case of 5 x 3 lb taro", "taro 5/3lb", "4 3 lb taro"],
  ["lavazza-dek-decaf-espresso", "12 x 1.1 lb dek", "dek case of 12 x 1.1 lb", "12/1.1 dek"],
  ["black-label", "3 x 5 lb black label"],
  ["taro", ...["Hafa adai! Can we get a case of 3lb Frozen Bean Taro sent to our coffee shop in Mangilao?", "case of Frozen Bean Taro 3 lb, sent to our coffee shop please", "1 case taro, deliver to Island Coffee in Tamuning", "taro. ship to: Tea Time Cafe, 123 Marine Drive", "this is Maria from Coffee Beanery, need 2 taro", "Island Coffee here, need 2 taro", "taro sent over to the coffee bar", "1 case taro for Java Hut Cafe"]],
  ["lavazza-super-crema", "Need Super Crema delivered to Java Junction in Tumon"],
  ["100-crushed-mango", "ship 6/46oz mango to Boba House, Tamuning"],
  ["kona-fancy", "Hi this is Ana from Mocha Cafe. 3 kona fancy"],
  [COFFEE, "send coffee to our shop"],
];
/** A trait, and the same answer with or without a mark before it. */
export const MARKED: [item: string, trait: string, items: string][] = [
  ["coffee", "decaf", DECAF], ["coffee", "lavazza", of((p) => p.layer === "coffee" && p.brand === "Lavazza")], ["espresso", "decaf", "lavazza-dek-decaf-espresso"], ["lavazza", "decaf", "lavazza-dek-decaf-espresso"],
  ["syrup", "vanilla", VANILLA], ["caramel sauce", "torani", "puremade-caramel-sauce"], ["taro", "frozen bean", "taro"], ["taro", "3 lb", "taro"], ["mango", "dr smoothie", "100-crushed-mango"], ["mango", "46 oz", "100-crushed-mango"],
  ["earl grey", "organic", "organic-earl-grey"], ["protein", "vanilla", "vanilla-whey-protein"], ["sencha", "tea bags", "japanese-sencha-tea-box-of-50"], ["colombian", "decaf", "decaf-colombian-supremo"], ["vanilla syrup", "sugar free", "puremade-zero-sugar-vanilla-syrup sugar-free-vanilla-syrup"],
];
/** Two things are still two. */
export const STILL_TWO: [both: string, one: string, other: string][] = [["taro, vanilla", "taro", "vanilla-bean"], ["coffee, tea", "black-label", "english-breakfast"], ["torani, lavazza", "caramel-syrup", "lavazza-super-crema"], ["taro, decaf", "taro", "lavazza-dek-decaf-espresso"], ["deliver taro and matcha to our tea shop in Dededo", "taro", "green-tea-matcha"]];

export function round18(note: Fail): void {
  for (const [items, ...said] of JUST)
    for (const q of said) {
      const found = find(q);
      if (ids(found.items) !== items) note(q, `lists ${ids(found.items) || "nothing"}`);
      if (found.related.length > 0) note(q, `offers ${ids(found.related)} beside it`);
    }
  for (const [items, ...said] of SAME_AS)
    for (const q of said) {
      const found = find(q);
      if (found.unsure || ids(found.items) !== items) note(q, `lists ${found.unsure ? `unsure ${found.unsure.join()}` : ids(found.items) || "nothing"}`);
    }
  for (const [item, trait, items] of MARKED)
    for (const mark of [" ", ", ", ",", " - ", " / ", "/", "\n", "; ", " — "]) {
      const q = `${item}${mark}${trait}`;
      const found = find(q);
      if (ids(found.items) !== items) note(q, `lists ${ids(found.items) || "nothing"}`);
    }
  for (const [q, ...both] of STILL_TWO) if (!both.every((id) => find(q).items.some((p) => p.id === id))) note(q, "lost one of the two");
}
