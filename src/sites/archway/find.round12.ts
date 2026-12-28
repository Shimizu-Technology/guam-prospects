import { FOODS } from "../../kit/diet";
import { inEnglish } from "./contents";
import { PARTNERS, PRODUCTS, type Product } from "./data";
import { find, type Found } from "./find";
import { NUTTY, page, rows, table, type Fail, type Want } from "./find.round11";
import { INGREDIENTS } from "./ingredients";

/** Round 12: every search in the two reviews, every food word in every language, every brand however it's spaced, and every name, brand, flavor and size said no to. Run from find.test.ts. */

const HAZELNUTS = "We can’t confirm these hazelnut syrups are nut-free. Ask us to check.";
const UNKNOWN = "We can’t tell from here. Ask us.";
/** The kind of thing is known, and what's left to check is said in their words. */
const toCheck = (word: string) => new RegExp(`^We found (?:\\d+ matches for “)?[\\p{L} ]+”?\\. Ask us (?:which contain|if it contains) ${word}\\.$`, "u");
const NO_WINTERMELON = "We don’t see wintermelon here. Ask us.";
const DECAF = /decaf/;
const MILKY = /^(?:thai-tea|green-tea-matcha|java-chip|puremade-caramel-sauce|puremade-white-chocolate-sauce)$/;
const PRINTING = "/archway/printing";

export const ROUND_12: [q: string, want: Want][] = [
  // Another language's word for it
  ["matcha sin leche", { n: 0, near: 0, left: "milk", says: "Our Green Tea Matcha lists milk and coconut. Ask us for one without milk." }], ["frappe powder no leche", { n: 0, near: 0, left: "milk" }], ["caramel sauce no leche", { n: 0, near: 3, never: MILKY, left: "milk" }],
  ["frappe powder no mani", { n: 0, near: 0, left: "peanuts" }], ["frappe powder no huevos", { n: 0, near: 0 }], ["matcha no blorp", { n: 0, near: 0, says: toCheck("blorp") }], ["gatas", { n: 0, near: 0 }], ["soja", { n: 0, near: 0 }], ["cacahuate", { n: 0, near: 0 }], ["walang gatas matcha", { n: 0, never: MILKY }],
  ["hazelnut syrup no nuts", { n: 0, near: 0, says: HAZELNUTS }], ["hazelnut syrup, no tree nuts", { n: 0, near: 0, left: "tree nuts" }], ["mango no banana", { n: 3, never: /crushed/, left: "banana" }],
  // What's left out is left out everywhere
  ["only caffeinated coffee", { n: 8, never: DECAF, left: "decaf" }], ["coffee no decaf", { n: 8, never: DECAF, left: "decaf" }], ["mango syrup and coffee but no decaf", { n: 10, has: ["mango-syrup", "puremade-mango-syrup", "kona-fancy", "lavazza-super-crema"], never: DECAF, left: "decaf", missing: "" }],
  ["iced tea no 3 gallon", { n: 4, left: "the 3 gallon size" }], ["iced tea, not the 3 gallon size", { n: 4, left: "the 3 gallon size" }], ["coffee not 5 lb", { n: 6, never: /colombian|black-label|french/, left: "the 5 lb size" }], ["coffee except 5lb bags", { n: 6, never: /colombian|black-label|french/, left: "the 5 lb size" }],
  ["already got matcha, need chai", { n: 1, has: ["tiger-spice-chai"], never: /matcha/ }], ["we have enough caramel, send hazelnut syrup", { n: 4, never: /caramel/ }], ["not taro but honeydew", { n: 1, has: ["honeydew-creme"] }], ["taro? pass. how about honeydew?", { n: 1, has: ["honeydew-creme"] }], ["instead of taro send me honeydew", { n: 1, has: ["honeydew-creme"] }],
  // Ordinary orders
  ["wintermelon", { n: 0, near: 0, says: NO_WINTERMELON }], ["winter melon", { n: 0, near: 0, says: NO_WINTERMELON }], ["wintermelon syrup", { n: 0, near: 0, says: NO_WINTERMELON }],
  ["Mo Cafe Java Chip", { n: 1, has: ["java-chip"] }], ["Mo-Cafe Java Chip", { n: 1, has: ["java-chip"] }], ["mocafe", { n: 3 }], ["Mo Cafe", { n: 3 }],
  ["big train vanilla", { n: 0, near: 5 }], ["lilikoi syrup", { n: 1, has: ["passion-fruit-syrup"] }], ["lilikoi", { n: 2, has: ["passion-fruit-syrup"] }],
  ["pls send price for java chip 5 bags and taro 2 bags tnx", { n: 2, has: ["java-chip", "taro"], counted: true, missing: "" }],
  ["we're opening a cafe in Tumon next month and need syrups, matcha, espresso beans and cups", { n: 33, has: ["green-tea-matcha", "matcha-zen-cafe-blend", "vanilla-syrup", "lavazza-super-crema"].filter((id) => PRODUCTS.some((p) => p.id === id)), to: [PRINTING], missing: "" }],
  ["wholesale price list", { n: 0, near: 0 }], ["in hawaii we used to get kona coffee, need some", { n: 1, has: ["kona-fancy"] }],
  // The first 25 "no"s and 60 searches of this round that weren't right the first time
  ["torani syrup but hazelnut can stay home", { n: 24, never: /hazelnut/, left: "hazelnut" }], ["iced tea bags other than tropical passion", { near: 5, never: /passion/ }], ["we don't do pistachio. any other nut syrups?", { n: 5, never: /pistachio/ }], ["sauce, but white chocolate is a hard pass", { n: 2, never: /white/ }],
  ["matcha, anything not made by Aiya", { n: 1, has: ["green-tea-matcha"] }], ["no more blueberry for the shop, raspberry instead", { n: 3, never: /blueberry/ }], ["fresh out of love for toffee, any caramel latte?", { n: 2, never: /toffee/ }], ["lose the coconut creme from last order, keep honeydew", { n: 1, has: ["honeydew-creme"] }],
  ["earl grey is fine but not chamomile", { n: 1, has: ["organic-earl-grey"] }], ["all torani apart from the original line", { n: 16, has: ["puremade-vanilla-syrup", "sugar-free-vanilla-syrup"], never: /^(?:vanilla|peach|hazelnut|caramel)-syrup/, left: "the original syrups" }], ["taro ayaw ko, honeydew na lang", { n: 1, has: ["honeydew-creme"] }], ["coffee nobody wants the dark italian, what else is there", { never: /italian/, left: "dark Italian" }],
  ["super crema 2.2", { n: 1 }], ["puremade zero", { n: 3 }], ["good pm po, meron ba kayong matcha powder? 2 bags sana", { never: /melon|honeydew/ }], ["is the white chocolate sauce the same as the latte powder", { has: ["puremade-white-chocolate-sauce", "white-chocolate-latte"] }], ["which one tastes more like coconut, the powder or syrup", { n: 2 }],
  ["hello we are switching from starbucks beans, whats closest to a dark roast", { near: 2, has: ["black-label"] }], ["i have a food truck, need frappe base that doesnt need milk", { n: 0, near: 0, says: UNKNOWN }], ["got any new flavors for summer? thinking watermelon or honeydew", { n: 2 }], ["sorry for the late msg, need 4 super crema and 2 gran espresso by thurs", { n: 2, missing: "" }],
  ["coffee no 5 lb colombian", { n: 8, never: /colombian/, left: "5 lb Colombian" }], ["no 3 lb taro, send honeydew", { n: 1, has: ["honeydew-creme"] }], ["syrup sin azucar", { n: 7 }],
  // A no with a colon goes with everything after it, to the end of its sentence.
  ...["NO: celery, java chip", "NO - celery, java chip", "Don't need: celery, eggs, java chip", "not needed: celery, java chip", "skip: celery, java chip", "avoid: celery, java chip", "Exclude: taro, java chip", "NO: zorp, java chip", "NO:celery,java chip", "NO: celery, java chip, please"].map((q): [string, Want] => [q, { n: 0, near: 0 }]),
  ["taro. NO: celery, java chip", { never: /java-chip/ }], ["NO: celery, java chip / YES: taro", { never: /java-chip/ }], ["Need: matcha, taro. Don't need: celery, java chip", { never: /java-chip/ }], ["out: java chip. need taro", { n: 1, has: ["taro"] }], ["Order no: 55, taro", { n: 1, has: ["taro"] }],
  ["taro no 6 per case", { n: 1, has: ["taro"] }], ["super crema no 6 per case", { n: 0, near: 0 }], ["100% crushed mango no 6 per case", { n: 0, near: 0 }],
  // Out of it is asking for it, unless they ask for something else.
  ...["taro is out, need 3 cases for the weekend", "taro is all out, please send 5 cs", "no more taro on my shelf, need 5 cases", "we don't have any taro left", "the taro is all gone and we need 4 cs asap", "we usually get taro from Cost-U-Less but they're out, can we get 4 cases today?", "taro, not after the 15th", "Can you bring 5 cases taro? not today, tomorrow", "double our taro order", "no more taro in the cooler, send 2 boxes", "hi, no more taro, can you send 3 cs please", "no more taro, need 2 cases", "Andersen Air Force Base needs taro", "do you still make taro? my kids used to love those", "can you hold 3 cases of taro for me until saturday"].map((q): [string, Want] => [q, { n: 1, has: ["taro"] }]),
  ...["no more taro", "no more taro in the cooler", "no more taro on my shelf", "no more taro on the order, send 2 cases", "no more taro for us, send 2 cases", "no more taro, send 2 pallets of eggs", "taro is out, need 3 cs eggs", "no more taro, send 2 cases rice", "no more taro, need 2 cases of matcha", "no more taro, send something else", "no more taro please", "taro is out", "taro not today", "taro not today thanks", "taro? not today. milk", "do you still make taro? we used to love those, not now", "taro is out of the question", "taro is out, no thanks", "taro is out, need matcha", "taro is out, finally", "taro is finished, we don't need more", "can you hold the taro", "taro is out, send something else"].map((q): [string, Want] => [q, { never: /^taro/ }]),
  // Already right, and staying so
  ["lavaza super crema", { n: 1 }], ["toranni hazlenut", { n: 4 }], ["5-lb coffee", { n: 4 }], ["Need espresso beans (not decaf) and regular vanilla syrup (not sugar free)", { n: 3, left: "decaf", none: "None of these are sugar-free." }], ["peanut free", { n: 0, near: 0, says: "We can’t check for peanuts from here. Ask us." }], ["peanut-free", { n: 0, near: 0, says: "We can’t check for peanuts from here. Ask us." }], ["espresso or filter coffee", { n: 4 }], ["sugar free or regular vanilla syrup", { n: 3 }],
   ["PB2 454g", { n: 1 }], ["need super crema and taro by friday, we're in tumon", { n: 2, counted: true }],
];

/** 25 untried ways to say no, then 60 more searches, 30 of them chatty. 24 of the 25 were safe and 48 of the 60 right before anything was changed for them; none lost a word. */
export const FRESH_12 = `
frappe powders, skip anything with chocolate
got plenty of kona, just send colombian
syrups besides the sugar free ones
the 3 lb frappes, 86 the red velvet
torani syrup but hazelnut can stay home
coffee that isn't espresso
iced tea bags other than tropical passion
we don't do pistachio. any other nut syrups?
pass on the peach, two watermelon please
sauce, but white chocolate is a hard pass
matcha, anything not made by Aiya
don't need decaf, need super crema 4 cases
no more blueberry for the shop, raspberry instead
tea, avoid hibiscus
coffee nobody wants the dark italian, what else is there
smoothie base sans banana
vanilla frappe not syrup
fresh out of love for toffee, any caramel latte?
lose the coconut creme from last order, keep honeydew
hold the java chip, send thai tea
syrup with zero artificial flavors
earl grey is fine but not chamomile
all torani apart from the original line
powder without caffeine
taro ayaw ko, honeydew na lang
super crema 2.2
gran espresso case price
puremade zero
caramel sauce
thai tea powder
peach tea
black tea 3 gal
jasmine
cotton candy
honeydew bubble tea
cold brew
sugar free caramel
chocolate protein
strawberry banana
lotus
nescafe
ground coffee 5lb
english breakfast 50
tart yogurt powder
macadamia
toffee
java jackets printed
turbo air cooler service
wilbur curtis brewer
espresso grinder
passion iced tea 1.5 gallon
kids drink
pumpkin spice
cups 16 oz
free delivery minimum
hey can i add 2 more taro to the order from this morning
good pm po, meron ba kayong matcha powder? 2 bags sana
we go through a ton of vanilla, do u do bulk pricing on syrup
my espresso machine wont heat up and i open at 6 tmrw help
what's a good powder for a purple drink
is the white chocolate sauce the same as the latte powder
hi this is the snack bar at the high school, looking for slushy stuff
can someone call me about a rancilio for my new shop in dededo
do your chai powders have black tea in them
need: 1 black label 5lb ground, 1 kona whole bean, 2 mojito mint
hoping to get printed tumblers for our 10th anniversary, how many minimum
boss says get the same coffee as last time, i think it was colombian
u guys got anything w pistachio for xmas
yo need brown sugar syrup for boba asap
we r a hotel in tumon, 300 rooms, need tea bags for the rooms
which one tastes more like coconut, the powder or syrup
can i swing by at 1230 to grab a bag of french roast
hello we are switching from starbucks beans, whats closest to a dark roast
do i need an account to buy just one bottle of raspberry syrup
looking 4 mango anything, syrup puree powder whatever u have
pls quote 10 cs crushed strawberry deliver to saipan
is the matcha ceremonial grade or for blending
our blender broke, do you sell those too
need napkins w logo + java jackets + 3 cs hot cocoa for xmas market
how long do the lotus concentrates last once open
hafa! whats ur cheapest coffee per lb
i have a food truck, need frappe base that doesnt need milk
got any new flavors for summer? thinking watermelon or honeydew
sorry for the late msg, need 4 super crema and 2 gran espresso by thurs
can you match the price i get for davinci caramel
`.trim().split("\n");

const MADE_UP = ["blorp", "zindle", "frobnak", "quastel", "mivvet", "trundic", "yoglar", "sneppit", "vorgal", "plimsy"];
/** Two words, one food. */
const PAIRS = ["tree nuts", "peanut butter", "corn syrup", "cane sugar", "citric acid", "whey protein", "xanthan gum", "natural flavors", "artificial flavors", "artificial colors", "caramel color", "food coloring", "fruit juice", "vegetable juice", "white chocolate", "dark chocolate", "brown sugar", "passion fruit", "green tea", "black tea", "potassium sorbate", "sodium benzoate", "red 40", "blue 1", "yellow 6", "soy lecithin", "coconut oil", "palm oil", "maple syrup", "sea salt", "ice cream", "cream cheese", "soy sauce", "oat milk", "almond milk", "red dye"];
export const FLAVORS = ["vanilla", "caramel", "hazelnut", "strawberry", "raspberry", "blueberry", "coconut", "mango", "matcha", "macadamia", "watermelon", "honeydew", "pistachio", "peach", "banana", "chocolate", "mocha", "chai", "taro", "cinnamon", "toffee", "peppermint"];
export const SIZES: [x: string, is: RegExp][] = [["3 lb", /(?:^|[^.\d])3 lb/], ["3.5 lb", /3\.5 lb/], ["5 lb", /(?:^|[^.\d])5 lb/], ["2.2 lb", /2\.2 lb/], ["1.1 lb", /1\.1 lb/], ["3 gallon", /\b3.?gal/], ["1 gallon", /(?:^|[^.\d])1.?gal/], ["46 oz", /46 oz/], ["64 oz", /64 oz/]];
export const packed = (p: Product) => p.pack.replace(/\u2060/g, "").replace(/\u00a0/g, " ").replace(/-/g, " ");
export const plain = (name: string) => name.replace(/[“”]/g, "").replace(/, .*$/, "");

export const listed = (found: Found) => [...found.items, ...found.related, ...(found.shown?.items ?? []), ...(found.shown?.related ?? [])];
const ids = (found: Found) => listed(found).map((p) => p.id).sort().join(" ");
export const told = (found: Found) => [found.heading, ...(found.left ?? []), ...(found.none ?? []), ...(found.notes ?? []), ...(found.missing ?? [])].filter(Boolean).join(" ").toLowerCase();
/** How a page would print a food, worked out here and not taken from the search. */
export const prints = (food: string) => {
  const milk = /^(?:milk|dairy|lactose|whey|casein|cheese|butter|cream)$/.test(food);
  if (food === "cream" || food === "butter" || food === "cheese") return new RegExp(`\\b${food}\\b`);
  if (milk) return /\b(?:milk|whey|casein|yogurt|cream|butter)\b/;
  // "No walnut" is about a flavor. "No nuts" and "no peanuts" aren't.
  if (NUTTY.test(food)) return new RegExp(`\\b${food.replace(/s$/, "")}`);
  if (/nut$/.test(food) && food !== "coconut") return food === "nut" ? /\bnuts?\b|hazelnut|pistachio|macadamia|almond|peanut/ : new RegExp(`${food}|tree nuts`);
  if (food === "cashew") return new RegExp(`\\b${food}`);
  if (/^soy/.test(food)) return /\bsoy/;
  return new RegExp(`\\b${food.replace(/y$/, "(?:y|ies)")}(?:s|es)?\\b`);
};
const NOT_THIS = /^(?:no|preservative|additive|colorant|dye|meat|poultry|seafood|fish|shellfish|alcohol|barley|flour|gluten|mustard|rye)$/;

export function round12(note: Fail, others: string[]): { cases: number; refused: number } {
  let refused = 0;
  const seen: string[] = [];
  const say = (q: string) => {
    refused += 1;
    seen.push(q);
    return find(q);
  };
  table(ROUND_12, note);
  for (const [q, pair] of [["lavaza super crema", "lavaza Lavazza"], ["toranni hazlenut", "toranni Torani,hazlenut hazelnut"], ["super crema", ""]] as const) if ((find(q).respelled ?? []).map((one) => one.join(" ")).join() !== pair) note(q, `says it read ${(find(q).respelled ?? []).join() || "nothing"}`);
  if (find("wholesale price list").leads.some((lead) => !lead.ask)) note("wholesale price list", "leads somewhere");

  // A bare container: the ones whose size says so, and how many don't say.
  for (const [word, n] of [["jar", 2], ["jars", 2], ["jug", 2], ["bottle", 3], ["bottles", 3], ["pouches", 3], ["box", 9], ["case", 29], ["bag", 16], ["bags please", 16]] as const) {
    const found = find(word);
    if (found.items.length !== n || found.related.length > 0 || found.unsized?.length !== 37) note(word, `finds ${found.items.length}, ${found.related.length} close, and ${found.unsized?.length ?? 0} without a size`);
  }
  // Lavazza's pages print no roast, and the search says so whichever roast they want.
  const roast = (q: string) => (find(q).notes ?? []).some((line) => line === "Lavazza’s pages don’t print a roast. Ask us which fits.");
  for (const q of ["dark roast", "medium roast", "light roast", "roast", "roasts", "dark roast coffee", "medium roast coffee", "dark roasted beans", "coffee, medium roast", "dark roast espresso", "taro and dark roast coffee", "Dark Roast please", "need 2 cases medium roast"]) if (!roast(q)) note(q, "says nothing about Lavazza");
  for (const q of ["coffee no dark roast", "coffee", "toasted pistachio", "taro", "kona dark roast", "dark roast no lavazza", "roast beef", "roasted almond syrup"]) if (roast(q)) note(q, "talks about a roast");
  // An allergy, said three ways, is one answer.
  for (const food of ["peanut", "nut", "tree nut", "milk", "dairy", "egg", "soy", "wheat", "almond", "walnut", "pecan", "pistachio", "cashew", "hazelnut", "macadamia", "coconut", "sesame", "shellfish", "shrimp", "crab", "fish", "corn", "mustard", "celery", "sulfite", "msg", "casein", "whey", "gluten", "lactose"])
    for (const of of ["", " syrup", " frappe powder"]) {
      const same = (q: string) => `${ids(find(q))} | ${find(q).heading ?? ""}`;
      const [one, ...more] = [`${food} free${of}`, `${food}-free${of}`];
      const free = `${of.trim()} free of ${food}`.trim();
      for (const q of [...more, free]) if (same(q) !== same(one!)) note(q, `isn't the same as “${one}”: ${same(q).slice(0, 150)} /// ${same(one!).slice(0, 150)}`);
      if (!/^(?:gluten|lactose)$/.test(food) && (ids(find(one!)) !== "" || !/^We can’t (?:check for|confirm)/.test(find(one!).heading ?? ""))) note(one!, `lists ${ids(find(one!)) || "nothing"} and says “${find(one!).heading ?? ""}”`);
    }
  // "Or" asks for both, so the one that isn't here is named.
  for (const [q, here, not] of [["Do you have ube powder or taro powder?", "taro", "ube"], ["ube or taro", "taro", "ube"], ["taro powder or ube powder", "taro", "ube"], ["lavender syrup or vanilla syrup", "puremade-vanilla-syrup", "lavender"], ["any horchata or chai?", "tiger-spice-chai", "horchata"], ["iced tea or lemonade", "natural-black-iced-tea-3-gallon", "lemonade"], ["macapuno syrup or vanilla syrup", "puremade-vanilla-syrup", "macapuno"], ["frobnak powder or taro powder", "taro", "frobnak"]] as const) {
    const found = find(q);
    if (PRODUCTS.some((p) => p.id === here) && !found.items.some((p) => p.id === here)) note(q, `doesn't list ${here}`);
    if (!told(found).includes(not)) note(q, `drops ${not} without a word`);
  }

  // Every food word the kit knows, in every language, and ten that aren't words.
  const WANTED = ["syrup", "coffee", "frappe powder", "matcha", "caramel sauce", "smoothie"];
  const foods = [...FOODS, "mantequilla", "maní", "nuez", "trigo", "azúcar", "牛乳", "卵", "大豆", "gyunyu", "tamago", "落花生"];
  for (const word of foods)
    for (const want of WANTED)
      for (const q of [`${want} no ${word}`, `${want} without ${word}`]) {
        const found = say(q);
        const english = inEnglish(word);
        const text = told(found);
        if (english !== word && new RegExp(`(?:^|[^\\p{L}])${word}(?:$|[^\\p{L}])`, "iu").test(text)) note(q, `prints “${word}”: ${text}`);
        if (NOT_THIS.test(english)) continue;
        for (const p of listed(found)) if (prints(english).test(page(p)) && !(word === "lactose" && p.id === "tart-culture") && !(english === "corn" && /corn syrup/.test(page(p)))) note(q, `lists ${p.id}`);
      }
  for (const word of MADE_UP)
    for (const want of [...WANTED, ""]) {
      const q = `${want} no ${word}`.trim();
      const found = say(q);
      if (listed(found).length > 0 || !(want ? toCheck(word).test(found.heading ?? "") : found.heading === UNKNOWN)) note(q, `lists ${listed(found).length} and says “${found.heading ?? told(found)}”`);
    }
  // "Its page doesn’t list X" is only ever about a word they'd know, and only over pages that don't.
  for (const pair of PAIRS)
    for (const want of WANTED) {
      const q = `${want} no ${pair}`;
      const found = say(q);
      const whole = told(found);
      if (/\b(?:tree|cane|citric|xanthan|natural|artificial|white|dark|brown|passion|potassium|sodium|palm|maple|sea|ice|oat) (?:and|or)\b/.test(whole)) note(q, `splits it: ${whole}`);
      const is = new RegExp(pair.replace(/s$/, "s?").replace("artificial colors?", "(?:fd&c|caramel color)"));
      for (const p of listed(found)) if (is.test(page(p))) note(q, `lists ${p.id}`);
    }
  // Each of the 84, asked for without something: "doesn't list ingredients" is said only of a page that prints none.
  for (const p of PRODUCTS)
    for (const food of ["nuts", "peanuts", "milk", "gluten"]) {
      const q = `${plain(p.name)}, no ${food}`;
      const found = say(q);
      const text = told(found);
      if (/doesn’t (?:list|print) ingredients|don’t (?:list|print) ingredients/.test(text) && INGREDIENTS.has(p.id) && !PRODUCTS.some((one) => !INGREDIENTS.has(one.id) && plain(one.name).split(" ").some((w) => p.name.includes(w)))) note(q, `says “${text}”, and its page prints them`);
      for (const one of listed(found)) if (prints(food.replace(/s$/, "")).test(page(one)) || (food !== "gluten" && !INGREDIENTS.has(one.id))) note(q, `lists ${one.id}`);
    }

  // Every brand, joined, spaced, dotted and dashed.
  for (const brand of [...new Set(PRODUCTS.map((p) => p.brand)), ...PARTNERS]) {
    const parts = brand.replace(/([a-z])(?=[A-Z])/g, "$1 ").split(/[\s.&-]+/).filter(Boolean);
    const says = (found: Found) => `${rows(found)} | ${found.partners?.join() ?? ""}`.toLowerCase();
    for (const tail of ["", " syrup", " coffee, 2 cases"])
      for (const by of parts.length > 1 ? [" ", "", "-", "."] : [" "])
        for (const said of [parts.join(by), parts.join(by).toLowerCase(), parts.join(by).toUpperCase()]) if (says(find(said + tail)) !== says(find(brand + tail))) note(said + tail, `isn't the same as “${brand + tail}”: ${says(find(said + tail)).slice(0, 120)} /// ${says(find(brand + tail)).slice(0, 120)}`);
  }

  // Every name, brand, flavor and size, five ways. Nothing with it is on the list, before a tap or after.
  const called = (name: string) => (p: Product) => plain(p.name).toLowerCase() === name.toLowerCase();
  const all: [x: string, is: (p: Product) => boolean, wants: string[]][] = [
    ...[...new Set(PRODUCTS.map((p) => plain(p.name)))].map((name): [string, (p: Product) => boolean, string[]] => [name, called(name), [PRODUCTS.find(called(name))!.layer === "frappe" ? "frappe powder" : PRODUCTS.find(called(name))!.layer]]),
    ...[...new Set(PRODUCTS.map((p) => p.brand))].map((brand): [string, (p: Product) => boolean, string[]] => [brand, (p) => p.brand === brand, ["coffee", "syrup", "tea", "frappe powder"]]),
    ...FLAVORS.map((flavor): [string, (p: Product) => boolean, string[]] => [flavor, (p) => p.name.toLowerCase().includes(flavor), ["syrup", "coffee", "frappe powder"]]),
    ...SIZES.map(([size, is]): [string, (p: Product) => boolean, string[]] => [size, (p) => is.test(packed(p)), ["coffee", "tea", "frappe powder", "smoothie"]]),
  ];
  all.forEach(([x, is, wants], i) => {
    // The other one is the next of the same kind: two sizes, two names, two flavors.
    const [y, isY] = all[i + 1] ?? all[i - 1]!;
    for (const want of wants)
      for (const [q, both] of [[`${want} no ${x}`, false], [`${want} no ${x} or ${y}`, true], [`${want} no ${y} or ${x}`, true], [`${want} except ${x} and ${y}`, true], [`${want}, not the ${x}`, false], [`everything but ${x}`, false]] as const) {
        const found = say(q);
        for (const p of listed(found)) if (is(p) || (both && isY(p))) note(q, `lists ${p.id}`);
        if (listed(found).length === 0 && !found.heading && !found.unsure) note(q, "shows nothing and says nothing");
        // What's left was asked for, so it's still there.
        if (q.startsWith("everything")) continue;
        const rest = PRODUCTS.filter((p) => (want === "frappe powder" ? "frappe" : want) === p.layer && !is(p) && !(both && isY(p)));
        if (listed(found).length === 0 && rest.length > 0 && !/^(?:We can’t find|We can’t confirm|That leaves)/.test(found.heading ?? "") && INGREDIENTS.size > 0 && SIZES.some(([size]) => size === x)) note(q, `shows none of ${rest.length} others: ${found.heading ?? ""}`);
      }
  });

  // A kind they asked for is on the list, leads somewhere or is named.
  const KINDS: [word: string, layer: string][] = [["syrups", "syrup"], ["coffee", "coffee"], ["tea bags", "tea"], ["frappe powder", "frappe"], ["smoothie base", "smoothie"], ["matcha", "frappe"], ["taro", "frappe"], ["vanilla syrup", "syrup"], ["espresso beans", "coffee"], ["lavender syrup", ""], ["100 straws", ""], ["oat milk", ""]];
  for (const [a, is] of KINDS)
    for (const [b, isB] of KINDS)
      for (const [c, isC] of KINDS) {
        if (a === b || b === c || a === c || (a > c && b.length % 2 === 0)) continue;
        for (const q of [`${a}, ${b} and ${c}`, `we need ${a}, ${b} and ${c} for the new cafe`]) {
          const found = find(q);
          if (listed(found).length === 0) continue;
          for (const [word, layer] of [[a, is], [b, isB], [c, isC]] as const) {
            const named = [found, ...(found.shown ? [found.shown] : [])].every((one) => [...one.items, ...one.related].some((p) => p.layer === layer) || told(one).includes(word.replace(/^100 /, "").split(" ")[0]!));
            if (!named) note(q, `drops ${word} without a word`);
          }
        }
      }

  // Manners, once more, over this round's own.
  const no = /\b(?:no|not|without|except|sin|walang|but|enough|already got|pass|instead)\b/;
  const some = [...others, ...ROUND_12.map(([q]) => q), ...seen.filter((_, i) => i % 9 === 0)].filter((q) => no.test(q));
  for (const q of new Set(some)) {
    const before = rows(find(q));
    for (const way of ["Q please", "please Q", "Q thanks", "thanks Q", "Q tnx", "tnx Q", "hi Q", "Q hi"]) {
      const said = way.replace("Q", () => q);
      refused += 1;
      const now = rows(find(said));
      if (now !== before) note(said, `isn't the same as without the manners: ${now.slice(0, 140)} /// ${before.slice(0, 140)}`);
    }
  }
  return { cases: ROUND_12.length, refused };
}
