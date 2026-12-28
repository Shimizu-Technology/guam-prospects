import { PRODUCTS, type Product } from "./data";
import { find, turnsDown } from "./find";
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

/** A misspelled name beside a word that isn't, and what it's read as. */
export const MISSPELT: [typed: string, as: string, right: string][] = [["vannila", "vanilla", "vanilla"], ["strawberi", "strawberry", "strawberry"], ["pinaple", "pineapple", "pineapple"], ["cinammon", "cinnamon", "cinnamon"], ["machademia", "macadamia", "macadamia"], ["hazlnutt", "hazelnut", "hazelnut"], ["carmell", "caramel", "caramel"], ["lavaza", "Lavazza", "lavazza"], ["toranni", "Torani", "torani"]];
const BESIDE: ((word: string) => string)[] = [(w) => w, (w) => `${w} syrup`, (w) => `${w} powder`, (w) => `${w} tea`, (w) => `${w} coffee`, (w) => `torani ${w}`, (w) => `2 ${w}`];
/** Long orders, and all of what's plainly asked for. */
export const LONG: [items: string, said: string][] = [
  ["aiya-matcha-zen-cafe-blend green-tea-matcha lavazza-gran-espresso red-velvet thai-tea", "Hi good morning, can you send our usual: 2 lavazza gran espresso, 1 thai tea, 1 matcha. No java chip this week we still have plenty. Also whats the price on red velvet?"],
  ["100-crushed-mango taro thai-tea", "Hello! This is Joe from the snack bar. For this week please send 3 bags of taro, 2 thai tea and 1 case of 46 oz mango. The strawberry is still good so skip that one. How soon can you deliver?"],
  ["caramel-syrup puremade-vanilla-syrup puremade-zero-sugar-caramel-syrup puremade-zero-sugar-vanilla-syrup sugar-free-caramel-syrup sugar-free-vanilla-syrup", "Hey guys hope you had a good weekend. We need 4 vanilla syrup, 2 caramel syrup, and 1 super crema. Dont send any hazelnut, nobody buys it. Thanks!"],
  ["cotton-candy honeydew-creme", "Hi can I get 2 honeydew and 3 cotton candy. We got a new blender so we will try the cookies and cream too if you have it. No taro please we have too much."],
  ["honeydew-creme", "We have too much of these already: taro, matcha. Send 2 honeydew."],
  ["", "5 taro and 2 thai tea please. Actually cancel that."],
  ["", "Send 5 taro. We hate it."],
  ["", "no more taro on the order, send 2 cases"],
  ["taro", "no more taro, need 2 cases thanks"],
];
const ICED_BLACK = of((p) => p.layer === "tea" && /natural black iced|tropical passion iced|plain black pekoe/i.test(p.name));
export const TOLD: [items: string, ...said: string[]][] = [
  ["aiya-matcha-zen-cafe-blend green-tea-matcha", "walang taro, matcha na lang", "matcha lang po"],
  ["taro", "hindi matcha, taro", "taro na lang", "walang matcha, taro lang"],
  [ICED_BLACK, "black tea bags for iced tea", "black tea for iced tea"],
];
/** Round 17's fresh orders: what's listed, what the heading says, and what may be read two ways. */
const GRINDABLE = of((p) => p.layer === "coffee" && p.brand !== "Lavazza");
const LAVAZZA = of((p) => p.brand === "Lavazza");
const ALL_BEANS = "All the Lavazza coffee we list comes as beans. Ask us.";
const COCOA = "hot-cocoa";
export const FRESH_18: [items: string, heading: string | undefined, ...said: string[]][] = [
  ["", ALL_BEANS, "lavazza no whole bean", "lavazza no beans", "lavazza ground only", "lavazza ground", "lavazza, no espresso beans", "2 cs lavazza, not whole bean, thanks"],
  [LAVAZZA, undefined, "lavazza whole bean only", "lavazza not ground"],
  [GRINDABLE, undefined, "coffee no whole bean", "coffee no beans", "coffee ground only"],
  ["", "Our Super Crema comes as beans. Ask us.", "super crema no whole bean", "super crema ground"],
  ["taro", undefined, "taro > matcha", "is there no more taro?", "do you have no more taro?", "you out of taro?"],
  ["aiya-matcha-zen-cafe-blend green-tea-matcha", undefined, "swap taro > matcha"],
  [of((p) => p.brand === "Torani" && !/vanilla/i.test(p.name)), undefined, "torani !vanilla"],
  ["vanilla-bean", undefined, "cut the java chip, 3 cs vanilla frappe"],
  [of((p) => /mango/i.test(p.name)), undefined, "strawberry x, mango 2 cs"],
  ["", "We don’t see lychee here. Ask us.", "no need peach, lychee lang"],
  ["", "We don’t see almond here. Ask us.", "take off the hazelnut, add almond"],
  [COCOA, undefined, "forget the whipped cream chargers, need cocoa", "forget the java chip, need cocoa"],
  ["puremade-zero-sugar-vanilla-syrup sugar-free-vanilla-syrup", undefined, "sugar free vanilla no regular", "vanilla syrup no regular"],
  ["java-chip taro", undefined, "taro powder, no matcha, java chip"],
];
/** Sent from the Taro row: these no longer want it, and these do. */
const NOT_TARO = ["I dont want taro anymore", "forget taro. I need 2 honeydew", "never mind the taro, 2 cases honeydew", "Actually I want the matcha instead", "not this one, do you have ube?", "no taro, just matcha please", "scratch the taro", "matcha not taro", "cancel taro", "walang taro, matcha na lang", "matcha instead of taro", "wrong item, I want honeydew", "I don't need it anymore"];
const TARO = ["2 cases of taro please", "do you deliver on Saturday?", "taro instead of matcha", "I want the taro, not matcha", "dont forget the taro", "forget the matcha, taro is fine", "I need 3 taro. no matcha", "can it be delivered instead of pickup", "can you deliver Friday instead?", "not in a hurry"];

export function round18(note: Fail): void {
  const same = (q: string) => ((found) => `${found.unsure?.join() ?? ""}:${ids(found.items)}|${ids(found.related)}`)(find(q));
  for (const [typed, as, right] of MISSPELT)
    for (const beside of BESIDE) {
      const q = beside(typed);
      if (same(q) !== same(beside(right))) note(q, `lists ${same(q)}, not ${same(beside(right))}`);
      if (!find(q).respelled?.some(([from, to]) => from === typed && to === as)) note(q, `doesn't say it read ${typed} as ${as}`);
    }
  for (const [items, q] of LONG) {
    const found = find(q);
    if (ids(found.items) !== items) note(q, `lists ${ids(found.items) || "nothing"}`);
    // "Caramel syrup" offers the caramel sauce beside it, here too.
    if (found.related.some((p) => p.id !== "puremade-caramel-sauce")) note(q, `offers ${ids(found.related)}`);
  }
  for (const [items, heading, ...said] of FRESH_18)
    for (const q of said) {
      const found = find(q);
      if (found.unsure || ids(found.items) !== items) note(q, `lists ${ids(found.items) || "nothing"}`);
      if (heading !== undefined && found.heading !== heading) note(q, `is told “${found.heading ?? "nothing"}”`);
      if (found.twoWays) note(q, "is asked about");
    }
  if (find("tea bags not loose leaf").items.length === 0) note("tea bags not loose leaf", "lists nothing");
  // A list after a no is asked about once, and each answer settles it.
  for (const [q, items, wanted, never] of [["vanilla syrup, no caramel, hazelnut and almond", VANILLA, "puremade-zero-sugar-hazelnut-syrup", /hazelnut|caramel/], ["coffee, no decaf, taro and matcha please", REGULAR, "taro", /taro|matcha|decaf|dek/]] as const) {
    const found = find(q);
    if (ids(found.items) !== items || found.related.some((p) => never.test(p.id))) note(q, `lists ${ids(found.items)}`);
    if (!found.twoWays) note(q, "isn't asked about");
    const [yes, no] = [find(found.twoWays?.want ?? ""), find(found.twoWays?.not ?? "")];
    if (yes.twoWays || no.twoWays) note(q, "is asked about twice");
    if (!yes.items.some((p) => p.id === wanted)) note(q, `doesn't add ${wanted}`);
    if (no.items.length === 0 || [...no.items, ...no.related].some((p) => never.test(p.id))) note(q, "lists what the second button turns down");
  }
  for (const q of ["vanilla syrup, no caramel, also hazelnut and almond", "vanilla syrup, no caramel, 2 hazelnut and 1 almond", "vanilla syrup, no caramel, plus hazelnut and almond", "vanilla syrup, no caramel, hazelnut or almond", "taro, no matcha, please and thank you"]) if (find(q).twoWays) note(q, "is asked about");
  const taro = PRODUCTS.find((p) => p.id === "taro")!;
  for (const q of NOT_TARO) if (!turnsDown(q, taro.name, taro)) note(q, "doesn't ask if it's still about taro");
  for (const q of TARO) if (turnsDown(q, taro.name, taro)) note(q, "asks if it's still about taro");
  for (const [items, ...said] of JUST)
    for (const q of said) {
      const found = find(q);
      if (ids(found.items) !== items) note(q, `lists ${ids(found.items) || "nothing"}`);
      if (found.related.length > 0) note(q, `offers ${ids(found.related)} beside it`);
    }
  for (const [items, ...said] of [...SAME_AS, ...TOLD])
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
