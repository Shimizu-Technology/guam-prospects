import { PRODUCTS, type Product } from "./data";
import { find, type Found } from "./find";
import { table, type Fail, type Want } from "./find.round11";
import { listed, packed, plain } from "./find.round12";

/** Round 14: an "only" with a list, amounts after the name, "reg", and a no to a thing that isn't here. Run from find.test.ts. */

const ZERO = /^(?:sugar-free|puremade-zero)/;
const NOT_PUREMADE = /^(?!puremade)/;
const LEAF = ["organic-earl-grey", "green-tea-tropical"];

export const ROUND_14: [q: string, want: Want][] = [
  // "Only" is about every line of the list
  ...["puremade only: vanilla, mango", "puremade only vanilla, mango", "only puremade: vanilla, mango", "only puremade vanilla, mango", "only puremade vanilla mango", "vanilla, mango, puremade only", "vanilla, mango (puremade only)", "vanilla and mango, only the puremade ones please", "we only use puremade, vanilla and mango", "puremade only:\n- vanilla\n- mango", "puremade only: vanilla, mango. deliver friday to tumon", "deliver friday, puremade only: vanilla, mango"].map((q): [string, Want] => [q, { n: 3, near: 0, never: NOT_PUREMADE, has: ["puremade-vanilla-syrup", "puremade-mango-syrup"], missing: "", counted: true }]),
  ...["mighty leaf only: earl grey, green", "only mighty leaf: earl grey, green", "earl grey, green, mighty leaf only"].map((q): [string, Want] => [q, { n: 3, near: 0, has: LEAF, missing: "", counted: true }]),
  ...["sugar free only: vanilla, caramel", "only sugar free: vanilla, caramel", "vanilla, caramel, sugar free only"].map((q): [string, Want] => [q, { n: 4, never: /^(?!sugar-free|puremade-zero)/, missing: "" }]),
  ["puremade only: vanilla, watermelon", { n: 2, never: NOT_PUREMADE, missing: "watermelon" }], ["big train only: honeydew, taro", { n: 1, has: ["honeydew-creme"], missing: "taro" }], ["taro, lavazza only", { n: 0, near: 4, never: /^(?!lavazza)/, missing: "taro" }],
  ["puremade only: 2 vanilla, 3 mango, no zero sugar", { n: 2, never: ZERO, left: "sugar-free" }], ["puremade only: vanilla, mango, gluten free", { n: 0, near: 0 }], ["regular only: caramel, vanilla", { n: 2, has: ["caramel-syrup", "puremade-vanilla-syrup"] }],
  ["torani only: vanilla, mango", { n: 5, never: /crushed|bean|whey/ }], ["lavazza only: decaf, super crema", { n: 2 }], ["mango syrup only", { n: 2 }], ["taro, mango syrup only", { n: 3, has: ["taro"] }], ["only coffee, tea and taro", { has: ["taro", "kona-fancy", "organic-earl-grey"], missing: "" }],
  ["only syrup, taro, matcha", { n: 31, has: ["taro"] }], ["just lavazza, taro and matcha", { n: 7, has: ["taro", "lavazza-super-crema"] }],
  // How many, after the name
  ["caramel 3 vanilla 2 syrups", { n: 6, never: /latte|bean/ }], ["hazelnut syrup, 6 qty, sugar free", { n: 2, missing: "" }], ["vanilla 2 caramel 3 hazelnut 1 sugar free", { n: 6, never: /^(?!sugar-free|puremade-zero)/ }],
  ["taro 3 honeydew 2 matcha 1", { n: 4, near: 0, has: ["taro", "honeydew-creme", "green-tea-matcha"], missing: "", counted: true }], ["honeydew 2 taro 3 java chip 1", { n: 3, near: 0, has: ["taro", "honeydew-creme", "java-chip"] }], ["vanilla syrup 3 taro 2 kona fancy 1", { n: 5, near: 0, has: ["taro", "kona-fancy", "puremade-vanilla-syrup"] }],
  ["taro 3 oat milk 2 matcha 1", { n: 3, missing: "oat milk 2" }], ["colombian 5 lb 2 bags kona fancy 1 lb 3 bags", { n: 3, has: ["colombian-supremo", "kona-fancy"] }], ["jamaican blue mountain (2) kona fancy (4)", { n: 2 }],
  ...["hazelnut syrup qty 6 sugar free", "sugar free hazelnut syrup", "sugar free hazelnut syrup qty 6", "hazelnut syrup 6 sugar free", "hazelnut syrup x6 sugar free", "hazelnut syrup 6 btls sugar free"].map((q): [string, Want] => [q, { n: 2, near: 0, has: ["sugar-free-hazelnut-syrup", "puremade-zero-sugar-hazelnut-syrup"] }]),
  ...["earl grey 2 boxes chamomile 1 box", "earl grey 2 boxes, chamomile 1 box"].map((q): [string, Want] => [q, { n: 2, near: 0, has: ["organic-earl-grey", "chamomile-citrus"], missing: "" }]), ["shangri-la box of 20", { n: 4 }], ["tea box of 50", { n: 4 }],
  // The regular one
  ["sugarfree caramel 1 btl & reg caramel 1 btl", { n: 3, near: 0, has: ["caramel-syrup", "sugar-free-caramel-syrup", "puremade-zero-sugar-caramel-syrup"], missing: "" }], ["regular vanilla syrup", { n: 1, has: ["puremade-vanilla-syrup"] }], ["regular coffee", { n: 8, never: /decaf/ }], ["regular caramel, hazelnut and strawberry syrups", { n: 3, has: ["caramel-syrup", "hazelnut-syrup", "strawberry-syrup"] }],
  ["reg or sugar free caramel", { has: ["caramel-syrup", "sugar-free-caramel-syrup"] }], ["sugar free or regular vanilla", { has: ["sugar-free-vanilla-syrup", "puremade-vanilla-syrup"] }],
  // Coconut water isn't coconut syrup
  ["coconut syrup no coconut water", { n: 1, near: 0, has: ["coconut-syrup"], left: "", none: "This one isn’t coconut water." }], ["coconut syrup, not coconut water", { n: 1 }], ["syrups no strawberry ice cream", { n: 28, near: 3, left: "" }], ["coconut syrup no coconut milk", { n: 0, near: 0, says: "We can’t confirm this coconut syrup has no coconut milk. Ask us to check." }], ["syrup no coconut", { never: /^coconut/, left: "coconut" }],
  ["coconut syrup, allergic to coconut water", { n: 0, near: 0 }],
  // The rest of them
  ...["syrup lineup w/out the puremade ones", "syrups except the puremade", "your syrup range without puremade", "syrup assortment minus the puremade"].map((q): [string, Want] => [q, { n: 19, near: 0, never: /^puremade/, left: "puremade" }]),
  // The first of the fresh ones that weren't right
  ["iced tea for 200 people, 3 gallon size", { n: 3, never: /1-gallon|1-5-gallon/ }], ["restock: crushed mango, crushed strawberry, 2 cs ea", { n: 3, never: /earl/ }],
];

/** 40 ordinary orders, the first 20 with the amount after the name. The items each must list, and any others it may. 35 of the 40 were right the first time, and 19 of the first 20. */
export const FRESH_14: [q: string, must: string, may: string][] = [
  ["coconut syrup 4 pineapple syrup 4 taro 2", "coconut-syrup pineapple-syrup taro", ""],
  ["super crema x6 dek x2", "lavazza-super-crema lavazza-dek-decaf-espresso", ""],
  ["hot cocoa 2 cases, red velvet 1 case, cotton candy 1 case", "hot-cocoa red-velvet cotton-candy", ""],
  ["earl grey 3 boxes organic breakfast 2 boxes", "organic-earl-grey organic-breakfast", ""],
  ["thai tea qty 5 tiger spice chai qty 2", "thai-tea tiger-spice-chai", ""],
  ["peach syrup 3 watermelon syrup 3 blueberry syrup 2 pls", "peach-syrup watermelon blueberry-syrup", "puremade-white-peach-syrup"],
  ["need black label 2 kona fancy 2 by friday", "black-label kona-fancy", ""],
  ["French roast 5 lb 2 bags, Colombian supremo 5 lb 1 bag", "french-roast-dark-italian colombian-supremo", "decaf-colombian-supremo"],
  ["strawberry smoothie 2 cases mango smoothie 1 case", "100-crushed-strawberry 100-crushed-mango", "100-crushed-strawberry-banana strawberry-lotus-fruit-fusion-concentrate mango-passion-lotus-fruit-fusion-concentrate"],
  ["reg hazelnut 2 btls, sugar free hazelnut 2 btls", "hazelnut-syrup sugar-free-hazelnut-syrup puremade-zero-sugar-hazelnut-syrup", ""],
  ["caramel latte 3 white chocolate latte 2", "caramel-latte white-chocolate-latte", "cafe-caramel-latte"],
  ["pb2 2 jars vanilla whey 1 jar", "pb2-original-powdered-peanut-butter vanilla-whey-protein", ""],
  ["english breakfast 4 sencha 2 pekoe 1", "english-breakfast japanese-sencha-tea-box-of-50 plain-black-pekoe-tea-1-gallon", ""],
  ["macadamia syrup 2, brown sugar cinnamon 2, passion fruit 1", "macadamia-nut-syrup brown-sugar-cinnamon-syrup passion-fruit-syrup", "mango-passion-lotus-fruit-fusion-concentrate"],
  ["gran espresso 2 bags + filtro classico 1 bag", "lavazza-gran-espresso lavazza-filtro-classico", ""],
  ["Taro – 3, Honeydew – 2, Coconut crème – 1", "taro honeydew-creme coconut-creme", ""],
  ["toasted pistachio: 2\ntart culture: 1\njava chip: 4", "toasted-pistachio tart-culture java-chip", ""],
  ["jamaican blue mountain (2) kona fancy (4)", "jamaican-blue-mountain kona-fancy", ""],
  ["puremade raspberry 2 puremade mango 2 please", "puremade-raspberry-syrup puremade-mango-syrup", ""],
  ["lotus mango passion 1 jug lotus strawberry 2 jugs", "mango-passion-lotus-fruit-fusion-concentrate strawberry-lotus-fruit-fusion-concentrate", ""],
  ["3 cs thai tea, 2 cs vanilla bean", "thai-tea vanilla-bean", ""],
  ["hi can i order 2 boxes chamomile and 2 boxes wild berry hibiscus for our spa", "chamomile-citrus wild-berry-hibiscus", ""],
  ["restock: crushed mango, crushed strawberry, 2 cs ea", "100-crushed-mango 100-crushed-strawberry", "100-crushed-strawberry-banana"],
  ["only sugar free please, caramel raspberry and vanilla", "sugar-free-caramel-syrup sugar-free-raspberry-syrup sugar-free-vanilla-syrup puremade-zero-sugar-caramel-syrup puremade-zero-sugar-vanilla-syrup", ""],
  ["lavazza only: gran espresso, filtro", "lavazza-gran-espresso lavazza-filtro-classico", ""],
  ["we need 10 bags colombian for the hotel lobby and 4 decaf", "colombian-supremo decaf-colombian-supremo lavazza-dek-decaf-espresso", ""],
  ["1 gallon green iced tea x2 boxes", "tropical-green-iced-tea-1-gallon-box-of-50", ""],
  ["syrups w/out the zero sugar ones", "caramel-syrup puremade-vanilla-syrup peach-syrup", "*nosf"],
  ["mojito mint syrup + coconut syrup, no coconut powder", "mojito-mint-syrup coconut-syrup", ""],
  ["6 regular strawberry syrups and 6 regular raspberry", "strawberry-syrup raspberry-syrup", ""],
  ["extreme toffee coffee n java chip, 1 case each", "extreme-toffee-coffee java-chip", ""],
  ["kona mocha for the food truck, 2 bags asap", "kona-mocha", ""],
  ["dozen btls caramel, half of them sugar free", "caramel-syrup sugar-free-caramel-syrup", "puremade-zero-sugar-caramel-syrup puremade-caramel-sauce caramel-latte cafe-caramel-latte"],
  ["belgian hot chocolate and hot cocoa, which one comes in 3 lb", "belgian-hot-chocolate", ""],
  ["refill on the usual: taro, matcha, chai", "taro green-tea-matcha aiya-matcha-zen-cafe-blend tiger-spice-chai", ""],
  ["just puremade: strawberry, white peach, hazelnut", "puremade-strawberry-syrup puremade-white-peach-syrup puremade-hazelnut-syrup puremade-zero-sugar-hazelnut-syrup", ""],
  ["black label whole bean 5 lb x2 and ground 1 lb x1", "black-label", ""],
  ["iced tea for 200 people, 3 gallon size", "shangri-la-tropical-passion-iced-tea-3-gallon-box-of-20 shangri-la-natural-black-iced-tea-3-gallon-box-of-20 tropical-green-iced-tea-3-gallon-box-of-24", ""],
  ["1 dark chocolate sauce, 1 white chocolate sauce and 2 caramel sauce", "puremade-dark-chocolate-sauce puremade-white-chocolate-sauce puremade-caramel-sauce", ""],
  ["chocolate whey but not the vanilla one, 2 jars", "chocolate-whey-protein", ""],
];

const X: [names: string[], is: (p: Product) => boolean][] = [
  [["lavazza"], (p) => p.brand === "Lavazza"], [["mountanos"], (p) => p.brand === "Mountanos"], [["torani"], (p) => p.brand === "Torani"], [["mighty leaf", "mighty leaf tea"], (p) => p.brand === "Mighty Leaf Tea"], [["harney", "harney & sons"], (p) => p.brand === "Harney & Sons"],
  [["shangri-la", "shangri la"], (p) => p.brand === "Shangri-La"], [["big train"], (p) => p.brand === "Big Train"], [["dr. smoothie", "dr smoothie"], (p) => p.brand === "Dr. Smoothie"], [["frozen bean"], (p) => p.brand === "Frozen Bean"], [["mocafe"], (p) => p.brand === "MoCafe"], [["cappuccine"], (p) => p.brand === "Cappuccine"], [["lotus", "lotus energy"], (p) => p.brand === "Lotus Energy"],
  [["puremade"], (p) => p.name.startsWith("Puremade")], [["puremade zero sugar"], (p) => p.name.startsWith("Puremade Zero")], [["puremade syrups"], (p) => /^Puremade.*Syrup$/.test(p.name)], [["puremade sauces", "sauce"], (p) => /^Puremade.*Sauce$/.test(p.name)], [["sugar free", "sugar-free", "zero sugar", "sf"], (p) => /Sugar Free|Zero Sugar/.test(p.name)], [["original", "original syrups"], (p) => p.group === "Original Syrups"],
  [["regular syrups"], (p) => p.layer === "syrup" && !/Sugar Free|Zero Sugar/.test(p.name)], [["decaf"], (p) => /Decaf/.test(p.name)],
  [["syrup", "syrups"], (p) => p.layer === "syrup"], [["coffee"], (p) => p.layer === "coffee" || p.group === "Blended Coffee"], [["espresso"], (p) => /espresso/i.test(`${p.name} ${p.pack}`)], [["tea", "teas"], (p) => p.layer === "tea" || p.group === "Blended Tea"], [["iced tea"], (p) => p.layer === "tea" && /Iced|gallon/.test(`${p.name} ${p.pack}`)], [["frappe", "powder"], (p) => p.layer === "frappe"], [["smoothie", "smoothies"], (p) => p.layer === "smoothie" || p.brand === "Dr. Smoothie" || p.id === "tart-culture"], [["concentrate"], (p) => /Concentrate/.test(p.name)],
  ...(["1 lb", "5 lb", "3 lb", "3.5 lb", "2.2 lb", "1.1 lb", "46 oz", "64 oz"] as const).map((size): [string[], (p: Product) => boolean] => [[size, `${size} bags`].slice(0, /lb/.test(size) ? 2 : 1), (p) => new RegExp(`(?:^|[^.\\d])${size.replace(".", "\\.")}`).test(packed(p))]),
  [["3 gallon", "3 gallon size"], (p) => /(?:^|[^.\d])3 gallon/.test(packed(p))], [["1 gallon"], (p) => /(?:^|[^.\d])1 gallon/.test(packed(p))],
];
const ONLY = ["X only: A, B", "X only A, B", "only X: A, B", "just X: A, B", "only X, A and B", "A, B, X only", "A and B, only X", "A, B (X only)", "A, B - X only please"];
/** How they'd say each one: "earl grey", "crushed mango", "vanilla". */
const short = (p: Product) => plain(p.name).replace(/^(?:Puremade Zero Sugar|Puremade|Sugar Free|100%|Organic) /, "").replace(/ (?:Syrup|Sauce|Tea Bags|Crème|Lotus Fruit Fusion Concentrate|Whey Protein|Iced Tea|\(Decaf\) Espresso)$/, "").toLowerCase();
const shows = (found: Found, name: string) => listed(found).some((p) => plain(p.name).toLowerCase().includes(name));
const ids = (list: Product[]) => list.map((p) => p.id).sort().join(" ");
/** "Caramel latte" is enough of "café caramel latte". */
const last = (name: string) => name.split(" ").slice(-1)[0]!;
/** The same sets every time. */
const next = (n: number) => (n * 1103515245 + 12345) % 2147483648;

export function round14(note: Fail): { cases: number; refused: number } {
  table(ROUND_14, note);
  let cases = ROUND_14.length;
  for (const [q, must, may] of FRESH_14) {
    cases += 1;
    const found = find(q);
    const got = found.items.map((p) => p.id);
    for (const id of must.split(" ")) if (!got.includes(id)) note(q, `is missing ${id}`);
    for (const id of got) if (may === "*nosf" ? ZERO.test(id) : ![...must.split(" "), ...may.split(" ")].includes(id)) note(q, `lists ${id}`);
    if (found.unsure || found.heading || found.missing?.length) note(q, `isn't read as an order: ${found.unsure ?? found.heading ?? found.missing!.join()}`);
  }

  // Nothing outside what it's only
  const all = [...new Set(PRODUCTS.map(short))];
  for (const [names, is] of X) {
    const inside = [...new Set(PRODUCTS.filter(is).map(short))];
    names.forEach((x, k) => {
      ONLY.forEach((shape, i) => {
        for (const [a, b] of [[inside[(i + k) % inside.length]!, inside[(i + k + 1) % inside.length]!], [inside[(i * 3 + k + 2) % inside.length]!, all[(i * 7 + k * 11 + x.length) % all.length]!]] as const) {
          if (a === b) continue;
          cases += 1;
          const q = shape.replace("X", x).replace("A", a).replace("B", b);
          const found = find(q);
          for (const p of listed(found)) if (!is(p)) note(q, `lists ${p.id}, which isn't ${x}`);
          for (const name of [a, b]) if (inside.includes(name) ? !found.items.some((p) => plain(p.name).toLowerCase().includes(name)) : !shows(found, last(name)) && !(found.missing ?? []).some((one) => one.toLowerCase().includes(last(name)))) note(q, `says nothing of ${name}`);
        }
      });
    });
  }

  // Three things, with how many after each and no commas
  const named = [...new Set(PRODUCTS.map((p) => plain(p.name)))];
  let seed = 7;
  const take = (n: number) => (seed = next(seed)) % n;
  const counts: ((n: number) => string)[] = [(n) => `${n}`, (n) => `x${n}`, (n) => `${n} cases`, (n) => `qty ${n}`, (n) => `${n} bags`];
  for (let i = 0; i < 200; i += 1) {
    const three = [take(named.length), take(named.length), take(named.length)].map((n) => (i % 2 ? named[n]! : named[n]!.toLowerCase()));
    if (new Set(three).size < 3) continue;
    const say = counts[i % counts.length]!;
    const parts = three.map((name) => `${name} ${say(1 + take(6))}`);
    const [q, commas] = [parts.join(" "), parts.join(", ")];
    cases += 2;
    const found = find(q);
    for (const name of three) if (!found.items.some((p) => plain(p.name).toLowerCase() === name.toLowerCase())) note(q, `doesn't list ${name}`);
    if (found.missing?.length || found.unsure) note(q, `also says ${found.missing?.join() ?? "it isn't sure"}`);
    if (ids(found.items) !== ids(find(commas).items)) note(q, `isn't what it is with commas: ${ids(found.items)} / ${ids(find(commas).items)}`);
  }

  // How many never changes what's found
  for (const name of named) {
    const bare = ids(find(name).items);
    for (const count of ["1 box", "2 boxes", "3 cases", "qty 6", "x4", "2 bags", "5"]) {
      cases += 1;
      const q = `${name} ${count}`;
      if (ids(find(q).items) !== bare) note(q, `lists ${ids(find(q).items) || "nothing"}, and without the amount ${bare}`);
    }
  }
  for (const flavor of ["vanilla", "caramel", "hazelnut", "raspberry"]) {
    const bare = ids(find(`sugar free ${flavor} syrup`).items);
    for (const count of ["qty 6", "6", "x6", "6 btls", "2 cases", "a dozen", "6 bottles"]) for (const q of [`${flavor} syrup ${count} sugar free`, `sugar free ${flavor} syrup ${count}`, `${count} sugar free ${flavor} syrup`]) {
      cases += 1;
      if (ids(find(q).items) !== bare) note(q, `lists ${ids(find(q).items) || "nothing"}, and without the amount ${bare}`);
    }
  }

  // The regular one is the original syrup
  for (const p of PRODUCTS.filter((one) => one.group === "Original Syrups")) {
    const flavor = short(p);
    for (const q of [`reg ${flavor}`, `reg. ${flavor} syrup`, `regular ${flavor} syrup`, `original ${flavor}`, `${flavor} syrup regular`, `reg ${flavor} 2 btls`, `need 3 regular ${flavor} syrups pls`]) {
      cases += 1;
      if (ids(find(q).items) !== p.id) note(q, `lists ${ids(find(q).items) || "nothing"}`);
    }
    const both = `sugar free vanilla 1 btl & reg ${flavor} 1 btl`;
    if (!find(both).items.some((one) => one.id === p.id)) note(both, `doesn't list ${p.id}`);
    // A no to something else with that flavor in it
    // A nut stays strict, whatever comes after it.
    if (!/nut$/.test(flavor) || flavor === "hazelnut" || flavor === "coconut") for (const other of ["water", "juice", "soda", "cake", "boba", "ice cream"]) for (const q of [`${flavor} syrup no ${flavor} ${other}`, `${flavor} syrup, not ${flavor} ${other}`]) {
      cases += 1;
      const found = find(q);
      if (!found.items.some((one) => one.id === p.id)) note(q, `doesn't list ${p.id}: ${found.heading ?? ""}`);
      if (found.left?.length) note(q, `says it left out ${found.left.join()}`);
    }
  }
  return { cases, refused: 0 };
}
