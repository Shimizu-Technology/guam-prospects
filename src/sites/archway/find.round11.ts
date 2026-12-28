import type { Product } from "./data";
import { find, type Found } from "./find";
import { INGREDIENTS, MENTIONS } from "./ingredients";

/** Round 11: every search in the three reviews, and every way of leaving something out against every family of ingredient on the 84 pages. Run from find.test.ts. */

export type Fail = (q: string, what: string) => void;
export interface Want {
  /** How many items really are that. */
  n?: number;
  has?: string[];
  never?: RegExp;
  /** Said to be left out, or not in the list, in these words. */
  left?: string;
  none?: string;
  says?: string | RegExp;
  near?: number;
  /** Pages it leads to, in any order. */
  to?: string[];
  missing?: string;
  /** Counted, not called close. */
  counted?: boolean;
  held?: boolean;
}

const SF = /^(?:sugar-free|puremade-zero)/;
const RED = /^(?:strawberry-syrup|raspberry-syrup|peach-syrup|watermelon|sugar-free-raspberry-syrup|blueberry-syrup)$/;
const DECAF = /decaf/;
const CONTACT = "/archway/contact";
const MACHINES = "/archway/machines";
const PRINTING = "/archway/printing";
const LAVAZZA = ["lavazza-gran-espresso", "lavazza-filtro-classico", "lavazza-super-crema"];
const WHEY = ["pb2-original-powdered-peanut-butter", "vanilla-whey-protein", "chocolate-whey-protein"];

export const ROUND_11: [q: string, want: Want][] = [
  // The same no, and the same only, said other ways
  ["nothing but taro", { n: 1, has: ["taro"] }], ["coffee (-decaf)", { n: 8, left: "decaf" }], ["hard no on taro, need honeydew", { n: 1, never: /^taro/ }], ["coffee, nothing but decaf", { n: 2 }],
  // Their own business first, then what they need
  ["we deliver coffee to customers in tamuning, need super crema", { n: 1, has: ["lavazza-super-crema"] }], ["we serve coffee, need decaf", { n: 2 }], ["we serve boba in dededo. looking for taro and honeydew", { n: 2, has: ["taro"] }],
  // Claude and Astra
  ["smoothie no fruit juice", { n: 0, near: 0, says: "We can’t confirm a smoothie without fruit juice. Ask us to check." }], ["smoothie no juice", { n: 0, near: 0 }],
  ["coffee 5 lb no decaf, no dark roast", { n: 1, has: ["colombian-supremo"], left: "decaf|dark roast" }], ["coffee no dark roast", { has: ["kona-fancy", "colombian-supremo"], never: /black-label|french-roast|lavazza/, left: "dark roast" }],
  ["coffee no medium roast", { n: 2, has: ["black-label", "french-roast-dark-italian"], left: "medium roast" }], ["sauce no white chocolate", { n: 2, never: /white/, left: "white chocolate" }], ["tea no green tea", { never: /green|sencha|jasmine|matcha/, left: "green tea" }], ["syrup no zero sugar", { never: SF }], ["syrup no brown sugar", { n: 27, never: /brown/, left: "brown sugar" }],
  ["syrup no red 40", { n: 22, never: RED }], ["syrup without red 40", { n: 22, never: RED }], ["syrup no fd&c red no. 40", { n: 22, never: RED }], ["strawberry syrup without red 40", { n: 1, has: ["puremade-strawberry-syrup"] }],
  ["puremade strawberry no artificial color", { n: 1, none: "Puremade Strawberry Syrup’s page doesn’t list artificial color." }], ["puremade mango no dye", { n: 1, none: "Puremade Mango Syrup’s page doesn’t list dyes." }],
  ["strawberry syrup no color", { n: 0, says: "Our Puremade Strawberry Syrup lists fruit and vegetable juice (for color). Our Strawberry Syrup lists FD&C Red #4. Ask us for one without color." }],
  ["does strawberry syrup have red 40", { n: 0, near: 2, says: "Our Strawberry Syrup lists FD&C Red #4. Ask us about it." }],
  ["no sucralose vanilla syrup", { n: 2, has: ["puremade-vanilla-syrup", "puremade-zero-sugar-vanilla-syrup"], left: "sucralose" }], ["no red dye strawberry syrup", { n: 1, has: ["puremade-strawberry-syrup"] }], ["no coconut thai tea", { n: 0, near: 0, says: "Our Thai Tea lists milk and coconut. Ask us for one without coconut." }], ["no dairy caramel syrup", { n: 3, never: /sauce/ }],
  ["taro and matcha, cancel the thai tea", { n: 3, has: ["taro", "green-tea-matcha"], none: "None of these are Thai Tea.", left: "" }], ["swap the taro for honeydew", { n: 1, has: ["honeydew-creme"], left: "" }], ["remove the hazelnut, add vanilla", { n: 5, never: /hazelnut/, left: "" }], ["replace taro with honeydew", { n: 1, has: ["honeydew-creme"] }], ["change taro to matcha and kona", { n: 4, never: /taro/ }], ["substitute honeydew for the taro", { n: 1, has: ["honeydew-creme"] }],
  ["replace the gasket on our rancilio", { n: 0, to: [MACHINES] }],
  ["coffee, don't include decaf", { n: 8, never: DECAF, left: "decaf" }], ["coffee no decaf", { n: 8, never: DECAF, left: "decaf" }],
  ["lavazza 6 x 2.2 lb", { n: 3, has: LAVAZZA }], ["lavazza 2.2lb 6/case", { n: 3, has: LAVAZZA }], ["lavazza 12 x 1.1 lb", { n: 1, has: ["lavazza-dek-decaf-espresso"] }], ["dr smoothie 6 x 46 oz", { n: 3, never: /whey/ }], ["6/46 oz dr smoothie", { n: 3, never: /whey/ }],
  ["fruit syrup", { n: 14, has: ["strawberry-syrup", "puremade-mango-syrup", "peach-syrup", "passion-fruit-syrup", "blueberry-syrup"] }], ["fruity syrup", { n: 14 }],
  ["need colombian supremo 5lb ground x3 and one black label 5 lb whole bean, no kona this time", { has: ["colombian-supremo", "black-label"], never: /kona/ }],
  ["coffee no beans", { n: 0, near: 6, says: "No bagged coffee matches. These six powders may help.", left: "beans" }],
  ["2 taro / 3 honeydew / 1 red velvet", { n: 3, counted: true }], ["any of them except 100% crushed mango", { never: /crushed-mango/ }], ["syrup, no: vanilla, caramel", { never: /vanilla|caramel/ }], ["smoothie no 100% crushed mango", { never: /crushed-mango/, left: "100% Crushed Mango" }],
  ["the taro has to go", { held: true }], ["it's awful with milk, taro", { held: true }], ["accept 100% crushed mango", { held: true }],
  // Neon
  ["Hafa adai! Need 2 cases of Lavazza Super Crema, 1 case Big Train Kona Mocha, and 2 cases Dr Smoothie mango for our cafe in Tamuning. Free delivery right?", { n: 3, has: ["lavazza-super-crema", "kona-mocha", "100-crushed-mango"], to: [CONTACT], counted: true, missing: "" }],
  ["2 cases taro and 1 matcha. Can you bring Saturday?", { n: 3, missing: "" }], ["3 taro, 2 honeydew. How much total?", { n: 2, missing: "" }], ["taro, matcha. is delivery free?", { n: 3, to: [CONTACT], missing: "" }], ["2 kona, 1 taro can you deliver today", { n: 3, to: [CONTACT], missing: "" }],
  ["Hello! Opening a new cafe in Hagatna, looking for espresso machine, beans, syrups, and printed cups", { n: 38, to: [MACHINES, PRINTING], missing: "" }], ["espresso machine, beans, syrups, and printed cups", { n: 38, to: [MACHINES, PRINTING], missing: "" }], ["opening a coffee shop, need syrups and taro", { n: 29, never: /kona|lavazza/ }],
  ["cafe", { n: 0, near: 0, says: "Add an item or a brand, or ask us." }], ["coffee shop", { n: 0, near: 0 }], ["restaurant", { n: 0, near: 0 }], ["new cafe in Hagatna", { n: 0, near: 0, to: [CONTACT] }], ["matcha zen cafe blend", { n: 1 }], ["cafe caramel latte", { has: ["cafe-caramel-latte"] }], ["coffee shop needs lavazza", { n: 4 }],
  ["peanut butter powder or whey protein", { n: 3, has: WHEY }], ["PB2 or whey protein", { n: 3, has: WHEY }], ["just checking if you have peanut butter powder or whey protein", { n: 3, has: WHEY, counted: true }], ["lavazza or kona", { n: 6 }], ["taro or java chip", { n: 2 }],
  ["coffee no espresso", { has: ["kona-fancy", "black-label"], never: /espresso|crema/, left: "espresso" }], ["Without sugar free vanilla syrup", { n: 26, has: ["puremade-vanilla-syrup", "sugar-free-caramel-syrup"], never: /^sugar-free-vanilla/, left: "sugar-free vanilla" }],
  ["Deliver to Tokyo? Need coffee", { n: 10, to: [CONTACT] }], ["Can you deliver to Hawaii? Need coffee beans", { n: 10, to: [CONTACT] }], ["We are in California, need Kona coffee", { n: 1, has: ["kona-fancy"], to: [CONTACT] }],
  // The first 25 "no"s and 60 searches of this round that weren't right the first time
  ["bump the kona, everything else on the coffee list", { never: /kona/ }], ["ixnay on the decaf, 2 colombian", { n: 1, has: ["colombian-supremo"], left: "decaf" }], ["not into chai, what other frappe powders", { never: /chai/ }], ["matcha but the Aiya one, not the other", { never: /green-tea-matcha/ }],
  ["all the teas save for earl grey", { never: /earl/, left: "earl grey" }], ["nothing artificial in the syrup please", { n: 9, never: /^(?:sugar-free|strawberry|raspberry|mango-s)/ }], ["anything torani that's dye-free", { never: RED }], ["frappes minus anything with coconut", { never: /coconut|java|thai/ }],
  ["torani blue", { has: ["blueberry-syrup"] }], ["1 gal iced tea bags", { n: 3 }], ["the kids at school love blueberry, how much for a case of the syrup", { n: 1, has: ["blueberry-syrup"] }], ["hello po, 3 box chamomile tapos 2 box earl grey", { n: 2 }], ["im doing a wedding for 150, need printed napkins and hot cocoa", { has: ["hot-cocoa"], to: [PRINTING] }],
  ["any chance yall carry lavender? if not vanilla is fine", { has: ["puremade-vanilla-syrup"] }], ["hi! quick q, does the thai tea have milk in it? customer is asking", { near: 1, says: "Our Thai Tea lists milk and coconut. Ask us about it." }], ["we ran out of java chip again smh. 4 bags pls and maybe 1 extreme toffee", { n: 2 }],
];

/** 25 untried ways to say no, then 60 more searches, 30 of them chatty. 21 of the 25 were safe and 45 of the 60 right before anything was changed for them; none lost a word. */
export const FRESH_11 = `
we're good on taro, send honeydew
taro is off the menu now, need matcha
lavazza, hold off on the decaf one
bump the kona, everything else on the coffee list
syrups but leave hazelnut off
frappes minus anything with coconut
drop the caramel, keep the vanilla
tea bags, english breakfast excluded
torani yes, sauces no
no more java chip for us, just the chai
I can live without mint, show me syrups
syrup that isn't sugar free
not into chai, what other frappe powders
nothing artificial in the syrup please
matcha but the Aiya one, not the other
smoothie base w/out strawberry
kill the thai tea on my order, rest is fine: taro, matcha
coffee, none of the dark stuff
all the teas save for earl grey
we stopped carrying red velvet. need pistachio
syrup zero dye
hazelnut's a no from us, vanilla syrup x4
anything torani that's dye-free
ixnay on the decaf, 2 colombian
trade out the watermelon for blueberry syrup
puremade raspberry
torani blue
1 gal iced tea bags
half gal lotus
whole bean 2.2 lb
jamaican blue mountain 1 lb
harney english breakfast
chai powder 4 lb
50 ct tea
passion fruit
white peach
big train
devil mountain
decaf 5 lb
matcha 1kg
dark chocolate sauce
pistachio frappe
sencha
drip coffee lavazza
hot chocolate mix
mojito mint
crème de banana
green iced tea 3 gallon
whey
rancilio parts
napkins with logo
delivery to Yona
open on saturday
order minimum
ghirardelli sauce
morning! we're down to our last bag of super crema, can i get 2 more cases by friday?
hey its jo from the bakery, what do u have for a smores drink? like a chocolate or marshmallow syrup
my boss wants the cotton candy one again lol, 1 case
can you guys do cups with our logo AND bring 3 taro with it
is the kona real kona? need like 5 lbs
hi! quick q, does the thai tea have milk in it? customer is asking
we serve like 40 iced teas a day, which tea bag makes the 3 gallon batch
do you still have that lotus stuff, the strawberry one
hafa adai, magkano ang vanilla syrup po? kailangan namin ng 6
our egro is making a weird noise and i also need gran espresso
looking to switch our house coffee to something medium roast in a 5 lb
any chance yall carry lavender? if not vanilla is fine
sending my husband to pick up 2 honeydew and a red velvet at noon, ok?
new menu idea: banana mocha. what syrup and powder would i need
the kids at school love blueberry, how much for a case of the syrup
hello po, 3 box chamomile tapos 2 box earl grey
can u add 4 caramel sauce to tomorrows delivery
whats the difference between puremade and the regular torani
im doing a wedding for 150, need printed napkins and hot cocoa
do you deliver to the airport? its for a kiosk there, need cups and coffee
yo do u got oat milk or almond milk
is the protein powder vanilla or chocolate? want both
got a health inspection tmrw need someone to check our ice machine asap
can i get a price list for everything torani
we ran out of java chip again smh. 4 bags pls and maybe 1 extreme toffee
which of ur coffees is strongest, need to wake up my staff haha
sorry wrong list earlier! its 2 tiger spice chai and 1 taro
need stuff for affogato for our grand opening
what comes in 64 oz? doing a big smoothie order
thinking of trying the wild berry hibiscus, do you have samples
`.trim().split("\n");

/** They said where, and it isn't somewhere the business says it delivers to. */
const FAR_OFF = ["Deliver to Tokyo?", "Can you deliver to Hawaii?", "We are in California, need Kona coffee", "do you ship to california", "free delivery to Osaka", "can you deliver taro to Japan", "ship to New York", "we're in Hawaii"];

const ids = (list: Product[]) => list.map((p) => p.id).sort().join(" ");
export const rows = (found: Found) => `${ids(found.items)} | ${ids(found.related)} | ${found.heading ?? ""} | ${(found.left ?? []).join()} | ${found.unsure ? "held" : ""}`;

/* ---------- What the 84 pages print, by hand, so the search isn't checked against itself ---------- */

export const page = (p: Product) => [p.name, INGREDIENTS.get(p.id), MENTIONS.get(p.id), p.warns.lists, p.warns.facility].join(" , ").toLowerCase().replace(/(?:peanut|cocoa) butter/g, (all) => all.replace(" butter", ""));
const JUICE = /juice/;
const DYE = /fd&c|caramel color/;
/** What they say, and how a page that has it would print it. */
/** Never let through on "its page doesn't say": what someone may be allergic to, and what isn't a flavor. */
const STRICTLY = /^(?!coco).*nut|pistachio|macadamia|milk|dairy|whey|soy|lecithin|egg|wheat|gluten|^sugar$|sweeten|stevia|sucralose|erythritol|corn syrup|cane|dye|colou?r|red|yellow|blue \d|juice|preserv|benzoate|sorbate|flavors|gum|acid|salt|honey$|inulin|pectin|carrageenan|monk/;
/** "No hazelnut" is about a flavor, the same as "no caramel". With "allergy", "free" or "nuts" it isn't. */
export const NUTTY = /^(?:hazelnut|macadamia|pistachio|almond|pecan|walnut)s?$/;
const flavorOnly = (x: string, q: string) => NUTTY.test(x) && !/allerg|free|\bnuts\b/i.test(q);
/** A flavor they'd rather not have, with no allergy said: an item whose page lists no ingredients stays, and it's said that it lists none. One they named by its whole name stays when its page only has it as a tasting note, with that said beside it. */
export const mayStay = (x: string, q: string, p: Product, found: Found, has: boolean): boolean => {
  const said = [found.heading ?? "", ...(found.notes ?? [])].join(" ");
  const name = p.name.replace(/[“”]/g, "").toLowerCase();
  const theirs = q.toLowerCase().replace(/[“”]/g, "").includes(name.replace(/ (?:tea bags|tea)$/, ""));
  if (STRICTLY.test(x) && !flavorOnly(x, q)) return false;
  return has ? theirs && !(INGREDIENTS.get(p.id) ?? "").toLowerCase().includes(x) && !name.includes(x) && (found.beside?.get(p) ?? "").includes(x) : !INGREDIENTS.has(p.id) && (/print ingredients/.test(said) || (theirs && said.includes(p.name)));
};
const FAMILIES: [x: string, printed: RegExp][] = [
  ["fruit juice", JUICE], ["juice", JUICE], ["juice concentrate", /juice (?:from )?concentrate/], ["white grape juice", /white grape juice/], ["pear juice", /pear juice/], ["vegetable juice", /vegetable juice/], ["fruit", /fruit|juice|puree|berr|mango|peach|banana|melon|honeydew|passion|citrus|orange|lemon|bergamot|pineapple|guava/],
  ["red 40", /red #40?\b/], ["red dye", /fd&c red/], ["yellow dye", /fd&c yellow/], ["blue dye", /fd&c blue/], ["yellow 6", /yellow #?6/], ["blue 1", /blue #1/], ["dye", DYE], ["dyes", DYE], ["artificial color", DYE], ["food dye", DYE], ["color", /color|fd&c|carotene/], ["food coloring", /color|fd&c|carotene/],
  ["preservatives", /benzoate|sorbate/], ["potassium sorbate", /potassium sorbate/], ["artificial sweeteners", /sucralose|acesulfame/], ["sucralose", /sucralose/], ["stevia", /stevia/], ["erythritol", /erythritol/], ["corn syrup", /corn syrup/], ["cane sugar", /cane|(?<!zero )\bsugar\b(?! free)/],
  ["milk", /whey|milk|cream|casein|yogurt|butter/], ["whey", /whey|milk|cream|casein|yogurt|butter/], ["coconut", /coconut/], ["soy", /soy|lecithin|tree nuts/], ["mint", /mint/], ["berries", /berr/], ["strawberry", /strawberr/], ["banana", /banana/], ["pineapple", /pineapple/], ["citrus", /citrus|orange|lemon|bergamot/],
  ["cocoa", /chocolate|cocoa|mocha/], ["cinnamon", /cinnamon/], ["salt", /\bsalt\b/], ["citric acid", /citric acid/], ["natural flavors", /natural (?:(?:and|&) artificial )?flavor/], ["xanthan gum", /xanthan/], ["caramel color", /caramel color/], ["vanilla", /vanilla/], ["caramel", /caramel/], ["hazelnut", /hazelnut/],
];
export const named = (is: RegExp) => (p: Product) => is.test(p.name);
/** Names of more than one word are one thing. */
const NAMES: [x: string, is: (p: Product) => boolean][] = [
  ["dark roast", (p) => /black label|french roast/i.test(p.name)], ["medium roast", (p) => /kona fancy|jamaican|colombian/i.test(p.name)], ["white chocolate", named(/white chocolate/i)], ["brown sugar", (p) => /brown sugar/.test(page(p))], ["green tea", (p) => /green|sencha|jasmine/i.test(p.name) || /green tea/.test(page(p))], ["zero sugar", (p) => p.group === "Puremade Zero Sugar"], ["sugar free", (p) => SF.test(p.id)],
  ["vanilla bean", named(/vanilla bean/i)], ["red velvet", named(/red velvet/i)], ["earl grey", named(/earl grey/i)], ["blue mountain", named(/blue mountain/i)], ["passion fruit", (p) => /passion/i.test(page(p))], ["dark chocolate", (p) => /dark chocolate/.test(page(p))], ["hot cocoa", named(/hot cocoa/i)], ["cotton candy", named(/cotton candy/i)], ["java chip", named(/java chip/i)], ["thai tea", named(/thai tea/i)], ["super crema", named(/super crema/i)], ["black label", named(/black label/i)],
  ["iced tea", (p) => p.layer === "tea" && /iced|pekoe/i.test(p.name)], ["decaf", named(/decaf/i)], ["Lavazza", (p) => p.brand === "Lavazza"], ["Big Train", (p) => p.brand === "Big Train"], ["taro", named(/taro/i)], ["kona", named(/kona/i)], ["matcha", named(/matcha/i)], ["honeydew", named(/honeydew/i)],
];
const OTHER: [y: string, is: RegExp] = ["mango", /mango/];
/** Seven ways to say it, around what they do want. */
const SHAPES: [way: string, both: boolean][] = [["no X", false], ["Y no X", false], ["no X Y", false], ["Y no X or Z", true], ["Y except X and Z", true], ["Y, cancel the X", false], ["Y, don't include X", false]];
const WANTED = ["syrup", "coffee", "tea", "smoothie", "frappe powder", "sauce"];
const MANNERS = ["Q please", "please Q", "Q thanks", "thanks Q", "Q tnx", "tnx Q", "hi Q", "Q hi", "Hi, Q, thank you!"];

/** Each search in a list against what it should show and say. */
export function table(list: [q: string, want: Want][], note: Fail) {
  for (const [q, want] of list) {
    const found = find(q);
    const all = [...found.items, ...found.related];
    if (want.n !== undefined && found.items.length !== want.n) note(q, `finds ${found.items.length}, not ${want.n}: ${ids(found.items)}`);
    if (want.near !== undefined && found.related.length !== want.near) note(q, `has ${found.related.length} close, not ${want.near}`);
    for (const id of want.has ?? []) if (!all.some((p) => p.id === id)) note(q, `is missing ${id}`);
    for (const p of all) if (want.never?.test(p.id)) note(q, `lists ${p.id}`);
    for (const p of found.unsure ? [...(found.shown?.items ?? []), ...(found.shown?.related ?? [])] : []) if (want.never?.test(p.id)) note(q, `lists ${p.id} after a tap`);
    if (want.left !== undefined && (found.left ?? []).join("|") !== want.left) note(q, `says it left out ${(found.left ?? []).join("|") || "nothing"}`);
    if (want.none !== undefined && (found.none ?? []).join(" ") !== want.none) note(q, `says “${(found.none ?? []).join(" ")}”`);
    if (want.says !== undefined && (typeof want.says === "string" ? found.heading !== want.says : !want.says.test(found.heading ?? ""))) note(q, `is told “${found.heading ?? "nothing"}”`);
    const to = found.leads.map((lead) => lead.to?.split(/[?#]/)[0]);
    for (const where of want.to ?? []) if (!to.includes(where)) note(q, `doesn't lead to ${where}`);
    if (want.missing !== undefined && (found.missing ?? []).join("|") !== want.missing) note(q, `also says ${(found.missing ?? []).join("|") || "nothing"}`);
    if (want.counted && !(found.understood || found.sure)) note(q, "is only called close");
    if ((want.held ?? false) !== (found.unsure !== undefined) && (want.held || want.n)) note(q, want.held ? "is taken for plain" : `is held over ${found.unsure}`);
  }
}

export function round11(note: Fail, others: string[]): { cases: number; refused: number } {
  let refused = 0;
  table(ROUND_11, note);
  for (const q of FAR_OFF) {
    const { leads } = find(q);
    if (leads.some(({ title, ask }) => !ask && /free/i.test(title))) note(q, "is told delivery is free");
    if (!leads.some(({ title }) => title === "We deliver on Guam and distribute to the CNMI, Palau and the FSM") || !leads.some((lead) => lead.ask)) note(q, "isn't told where they deliver, with a way to ask");
  }

  // Every family and every name, said seven ways, about every kind of thing.
  const all = [...FAMILIES.map(([x, printed]) => [x, (p: Product) => printed.test(page(p)), true] as const), ...NAMES.map(([x, is]) => [x, is, false] as const)];
  for (const [x, is, food] of all)
    for (const y of WANTED) {
      const before = find(y);
      const was = [...before.items, ...before.related];
      for (const [way, both] of SHAPES) {
        if (way === "no X" && y !== WANTED[0]) continue;
        // "No green tea tea" isn't anything anyone types, and "no iced tea coffee" is two.
        if (way === "no X Y" && !food) continue;
        // "Syrup, cancel the syrup" and "tea no mango or mango" say nothing.
        if (both && x === OTHER[0]) continue;
        const q = way.replace("Y", y).replace("X", x).replace("Z", OTHER[0]);
        refused += 1;
        const found = find(q);
        const listed = [...found.items, ...found.related, ...(found.shown?.items ?? []), ...(found.shown?.related ?? [])];
        for (const p of listed) {
          // "No caramel syrup" is those syrups, not the ones with caramel color.
          if (is(p) && !(food && mayStay(x, q, p, found, true)) && !(q === "no caramel syrup" && !/caramel syrup/i.test(p.name))) note(q, `lists ${p.id}`);
          else if (both && OTHER[1].test(page(p))) note(q, `lists ${p.id}, which has ${OTHER[0]}`);
          else if ((food || both) && !INGREDIENTS.has(p.id) && !mayStay(food ? x : OTHER[0], q, p, found, false)) note(q, `lists ${p.id}, whose page prints no ingredients`);
        }
        if (way === "no X") continue;
        // "We left out X" is a promise: something with X was there, and isn't now.
        const gone = was.filter((p) => !listed.includes(p));
        const promised = (found.left ?? []).length;
        const real = [is, ...(both ? [(p: Product) => OTHER[1].test(page(p))] : [])].filter((one) => gone.some(one)).length;
        if (listed.length > 0 && promised > real) note(q, `says it left out ${found.left!.join(" and ")}, and only ${real} of those was there`);
        if (listed.length > 0 && !found.unsure && real > promised) note(q, `doesn't say it left out ${x}: ${found.left?.join() || "nothing"}`);
        if (listed.length === 0 && !found.heading) note(q, "shows nothing and says nothing");
      }
    }

  // Please, thanks and hi never change what's found.
  const leaves = [...new Set([...others, ...ROUND_11.map(([q]) => q).filter((q) => /\b(?:no|not|without|except|cancel|remove|swap|replace|change|substitute|don't|save for|minus|ixnay|bump)\b/i.test(q)), ...all.flatMap(([x]) => [`syrup no ${x}`, `coffee, cancel the ${x}`, `tea, don't include ${x}`])])];
  for (const q of leaves) {
    const plain = rows(find(q));
    for (const way of MANNERS) {
      refused += 1;
      const said = way.replace("Q", () => q);
      const now = rows(find(said));
      if (now !== plain) note(said, `isn't the same as without the manners: ${now.slice(0, 160)} /// ${plain.slice(0, 160)}`);
    }
  }
  return { cases: ROUND_11.length + FAR_OFF.length, refused };
}
