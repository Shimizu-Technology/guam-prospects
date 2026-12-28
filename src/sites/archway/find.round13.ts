import { FOODS } from "../../kit/diet";
import { inEnglish } from "./contents";
import { MACHINE_BRANDS, PRODUCTS, type Product } from "./data";
import { find, type Found } from "./find";
import { page, rows, table, type Fail, type Want } from "./find.round11";
import { FLAVORS, listed, packed, plain, prints, SIZES, told } from "./find.round12";
import { makerId } from "./ask";
import { INGREDIENTS } from "./ingredients";

/** Round 13: every search in the three reviews, every claim checked against the rows under it, every kind against every flavor, and the lead's own list. Run from find.test.ts. */

const COLOR = "Do you mean the color or the dye?";
const CONTACT = "/archway/contact";
const MACHINES = "/archway/machines";
const DECAF = /decaf/;
const ZERO = /^(?:sugar-free|puremade-zero)/;
const NOW_ADD = "Now add what you do want, or ask us.";
const NO_COCONUT = /^(?:thai-tea|green-tea-matcha|java-chip|coconut)/;

export const ROUND_13: [q: string, want: Want][] = [
  // Colors and dyes
  ["Torani no red or blue dye", { n: 25, near: 0, left: "red dye|blue dye", never: /^(?:blueberry|raspberry|strawberry|watermelon|peach)-syrup$/ }], ["Torani no red dye", { n: 25, left: "red dye" }], ["torani no blue dye", { n: 30, left: "blue dye" }],
  ["no red dye or yellow dye torani", { n: 22, left: "red dye|yellow dye" }], ["torani no red, blue or yellow dye", { n: 22, left: "red dye|blue dye|yellow dye" }], ["Syrups no red dye", { n: 22, near: 3, left: "red dye" }],
  ...["Torani no red", "syrups no blue", "syrups no yellow", "syrup without red", "torani, not blue"].map((q): [string, Want] => [q, { n: 0, near: 0, says: COLOR, left: "", none: "" }]),
  // The kind they ruled out, and only that
  ["mango syrup not mango smoothie", { n: 2, near: 0, has: ["mango-syrup", "puremade-mango-syrup"], none: "None of these are mango smoothies." }],
  // A flavor isn't an allergy
  ["big train no coconut", { n: 5, near: 0, never: NO_COCONUT, left: "coconut" }], ["big train except coconut", { n: 5, near: 0, never: NO_COCONUT, left: "coconut" }], ["whey no chocolate", { n: 1, near: 0, has: ["vanilla-whey-protein"], left: "chocolate" }],
  ["big train no caramel", { n: 5, never: /caramel|java-chip/ }], ["taro and honeydew, no coconut", { n: 2, has: ["taro", "honeydew-creme"], never: NO_COCONUT }], ["frappe powder no coconut", { n: 16, never: NO_COCONUT, left: "coconut" }],
  ["powder no peanuts", { n: 0, near: 0, says: "We can’t confirm a powder without peanuts. Ask us to check." }], ["powder no nuts", { n: 0, near: 0, says: "We can’t confirm a powder without nuts. Ask us to check." }], ["frappe no dairy", { n: 0, near: 0, says: "We can’t confirm a frappe without dairy. Ask us to check." }],
  ["coconut allergy frappe powder", { n: 0, near: 0, says: "We can’t confirm a coconut-free frappe powder. Ask us to check." }], ["peanut free powder", { n: 0, near: 0, says: "We can’t confirm a peanut-free powder. Ask us to check." }],
  ["tea with no caffeine for my mom, not hibiscus", { n: 0, near: 0, says: "Our Chamomile Citrus lists hibiscus flowers. Ask us for one without hibiscus." }], ["tea without caffeine", { n: 2, has: ["chamomile-citrus"] }],
  // Spellings and languages
  ["blubery syrup", { n: 1, has: ["blueberry-syrup"] }], ["thai tee", { n: 1, has: ["thai-tea"] }], ["coco syrup", { n: 1, has: ["coconut-syrup"] }], ["piña syrup", { n: 1, has: ["pineapple-syrup"] }], ["kape", { n: 10 }], ["抹茶", { n: 2, has: ["green-tea-matcha"] }],
  ["vanila bean frape 3 cases n sum caramel sauce", { n: 2, has: ["vanilla-bean", "puremade-caramel-sauce"], missing: "" }], ["turbo chief", { n: 0, near: 0, to: [MACHINES] }],
  // Orders
  ["coffee-free frappe", { n: 14, left: "coffee" }], ["frappe no coffee", { n: 14, left: "coffee" }], ["need an espresso machine and beans", { n: 10, to: [MACHINES] }], ["hi, opening a cafe, need an espresso machine and beans", { n: 10, to: [MACHINES] }],
  ["6 btl hazelnut (no sugar free)", { n: 2, never: ZERO, left: "sugar-free", counted: true }], ["2 cases caramel latte, 6 btl hazelnut (no sugar free), 1 case taro", { n: 5, has: ["taro", "caramel-latte", "hazelnut-syrup"], never: ZERO, left: "sugar-free", missing: "" }],
  ["caramel syrup 4 bottles each no sugar free, 2 cases taro", { n: 2, has: ["caramel-syrup", "taro"], never: ZERO, left: "sugar-free" }], ["beans for espresso", { n: 3, has: ["lavazza-super-crema"] }], ["original syrups only", { n: 15, near: 0, counted: true }],
  ...["Can I get a case of Torani vanilla and 2 bags of coffee but no decaf please?", "Can I get a case of Torani vanilla and 2 bags of coffee, no decaf please?", "Can I get a case of Torani vanilla and 2 bags of coffee but no decaf", "Can I get a case of Torani vanilla and 2 bags of coffee, no decaf"].map((q): [string, Want] => [q, { n: 11, never: DECAF, left: "decaf", missing: "", has: ["puremade-vanilla-syrup", "lavazza-super-crema", "kona-fancy"] }]),
  ["Dr Smoothie strawberry only", { n: 1, near: 0 }], ["Hot tea only", { near: 0, never: /iced/ }], ["iced tea only", { n: 7, never: /sencha|hibiscus/ }], ["Good afternoon, do you ship Lavazza and Torani to Saipan?", { n: 35, to: [CONTACT] }],
  ["Do you sell wholesale coffee beans and syrups for a new restaurant?", { n: 38, counted: true }], ["Just checking prices on Kona Fancy and Jamaican Blue Mountain, 1 lb whole bean", { n: 2, near: 0, has: ["kona-fancy", "jamaican-blue-mountain"], missing: "" }],
  ["Do you have sugar free vanilla and caramel syrup, plus decaf espresso?", { n: 5, has: ["lavazza-dek-decaf-espresso"], missing: "", counted: true }], ["coffee beans, not 5 lb, prefer 1 lb or 2.2 lb", { n: 5, left: "the 5 lb size", never: /colombian/ }],
  ["diabetic friendly syrup", { n: 0, near: 7 }], ["diabetic syrup", { n: 0, near: 7 }], ["2 cases super crema and 1 decaf, wait actually no decaf", { n: 1, near: 0, has: ["lavazza-super-crema"], left: "decaf", missing: "" }],
  ["Hey need 2 boxes Harney tropical green 1 gal and 1 case Frozen Bean vanilla bean, no milk in the frappe if possible", { n: 1, near: 0, none: "Tropical Green Iced Tea’s page doesn’t list milk.", missing: "" }], ["2 jugs of Lotus strawberry? and 3 cases ube", { n: 1, missing: "" }],
  // The lead's list, with ours in it
  ["taro and matcha are off the list", { n: 0, near: 0, says: NOW_ADD }], ["taro, matcha and chai are a no go, need honeydew", { n: 1, has: ["honeydew-creme"], none: "This one isn’t taro, matcha or chai." }], ["taro & matcha didn't sell", { n: 0, near: 0 }], ["taro/matcha are out", { n: 0, near: 0 }],
  ["vanilla (skip), taro", { n: 0, near: 0, says: "Our Taro page mentions vanilla. Ask us for one without vanilla." }], ["taro is the one I don't want. honeydew please", { n: 1, near: 0, has: ["honeydew-creme"] }], ["taro and matcha are sold out here, send 2 cs", { n: 3, has: ["taro", "green-tea-matcha"] }],
  ["make that 2 cs matcha only", { n: 2, near: 0 }], ["any syrup but vanilla", { never: /vanilla/ }], ["syrup besides peach", { never: /peach/ }], ["2 cs taro, 1 cs java chip for our new place in Tumon. Opening Jan 15. Thanks! - Ben", { n: 2, missing: "", counted: true }],
  ["2 taro. Thanks! Ben from Jeff's", { n: 1, missing: "" }], ["2 taro. Thank you! Ben", { n: 1, missing: "" }], ["Hi Ben, need taro", { n: 1, missing: "", counted: true }], ["we have no more taro, please send two cases", { n: 1 }],
  // These took the search down, until this round's own test found them
  ["trade out the watermelon for blueberry syrup", { never: /watermelon/, has: ["blueberry-syrup"] }], ["fresh out of love for toffee, any caramel latte?", { n: 2, never: /toffee/ }], ["we have enough caramel, send hazelnut syrup", { n: 4, never: /caramel/ }], ["no more blueberry for the shop, raspberry instead", { n: 3, never: /blueberry/ }],
  // The first of this round's fresh ones that weren't right the first time
  ["taro? nah. java chip yes", { n: 1, near: 0, has: ["java-chip"] }], ["send earl grey, leave jasmine at the warehouse", { n: 1, has: ["organic-earl-grey"] }], ["hold off on super crema until we finish what we have, need gran espresso", { n: 1, has: ["lavazza-gran-espresso"] }],
  ["no longer carrying honeydew, what about taro", { n: 1, has: ["taro"] }], ["iced tea but the green one isn't for us", { n: 5, never: /green/, left: "green" }], ["don't bother with decaf, just kona", { n: 2, never: DECAF }], ["we're over red velvet. what else in frappe", { never: /red-velvet/ }],
  ["smoothie mix, strawberry is a nope", { never: /strawberry/, left: "strawberry" }], ["neither taro nor honeydew, just matcha", { n: 2, never: /taro|honeydew/ }], ["not interested in whey protein, just PB2", { n: 1, never: /whey/ }], ["coffee pero walang decaf", { n: 8, never: DECAF, left: "decaf" }],
  ["can u leave off the pineapple, send coconut syrup instead", { n: 1, has: ["coconut-syrup"] }], ["our kids are allergic to tree nuts, which syrups are ok", { n: 0, near: 0, missing: "" }], ["hi sorry quick question, is colombian supremo available in decaf", { n: 1, has: ["decaf-colombian-supremo"] }],
  ["hafa adai, opening a boba shop in hagatna, what powders do you recommend", { n: 23 }], ["taro didn't sell", { n: 0, near: 0, says: NOW_ADD }],
];

/** 25 untried ways to say no, then 60 more searches, 30 of them chatty. Before anything was changed for them, none of the 25 listed what was turned down, 12 also showed what was wanted, and 56 of the 60 were right. */
export const FRESH_13 = `
taro? nah. java chip yes
syrup lineup w/out the puremade ones
send earl grey, leave jasmine at the warehouse
frappe powders, our customers hate cotton candy
hold off on super crema until we finish what we have, need gran espresso
no longer carrying honeydew, what about taro
syrup - anything except peach, mango or watermelon
iced tea but the green one isn't for us
swap the java chip for thai tea
coffee, whatever isn't dark roast
don't bother with decaf, just kona
caramel sauce, not the syrup
matcha without any sweetener
scratch the vanilla bean, 3 cs hot cocoa
syrups excluding zero sugar
we're over red velvet. what else in frappe
smoothie mix, strawberry is a nope
tea that's not black tea
neither taro nor honeydew, just matcha
everything torani besides sauces
please remove chamomile from my order, add english breakfast
not interested in whey protein, just PB2
our kids are allergic to tree nuts, which syrups are ok
coffee pero walang decaf
can u leave off the pineapple, send coconut syrup instead
lavazza 2.2 lb
torani 750ml
frozen bean
crushed mango
hibiscus
jasmine tea bags
white peach
pb2
whole bean kona 1 lb
dark choc sauce
mojito
brown sugar
banana syrup
sencha
tumblers
sugar free raspberry
harney
pekoe
protein powder
decaf whole bean
hot chocolate
green iced tea 3 gallon
chai latte
ice machine
printed cups
passionfruit
zero sugar vanila
worlds strongest coffee
coffee grinder repair
cinnamon
hey do u guys have that purple taro powder my sister gets
we're a small bakery in yigo, looking for something to go with croissants, maybe a nice breakfast tea
whats the difference between gran espresso and super crema
can you tell me if the black label comes ground
running low on hazelnut and macadamia syrup, can u drop off 4 each on monday
need a quote for 20 boxes tropical passion iced tea for a wedding
my boss wants cups with our logo by valentines day, possible?
is the whey protein good for smoothies
hi sorry quick question, is colombian supremo available in decaf
how many servings in a bag of java chip
looking to replace our davinci vanilla with something cheaper
thinking about adding matcha lattes to our menu, what do i need
our wilbur curtis is dripping all over the counter
2 bags cotton candy, 1 bag belgian hot chocolate and whatever tea is popular
do you carry compostable cups or only plastic
can i pay with a po for the school order, need 5 cases taro
hello po, magkano yung brown sugar cinnamon syrup
any samples of the lotus stuff?
we have a shave ice stand, what syrups would work
customer asked for a peanut butter smoothie, what would i need
is your tea organic
my last order was missing a bottle of strawberry
r the sencha tea bags individually wrapped
do you rent espresso machines
need 3 bottles of coconut for pina coladas and 2 pineapple
which coffee is strongest
i want to make a mocha, whats the best chocolate sauce
hafa adai, opening a boba shop in hagatna, what powders do you recommend
do u have anything w/o sugar for my dad, hes diabetic
send me your catalog please
`.trim().split("\n");

const MACHINE = `rancilio won't heat up|our rancilio has no pressure|Rancilio keeps tripping the breaker|need a group gasket for a rancilio classe 7|rancilio portafilter|rancilio steam wand is dripping|Our Rancilio espresso machine is leaking from the steam wand, need a tech to check it|how much to fix a rancilio
Egro milk system needs cleaning, can someone come out|egro touch screen is frozen|Egro machine error 45|the egro is not grinding the beans|egro needs descaling
wilbur curtis brewer not heating|Wilbur Curtis brewer leaks from the bottom|curtis coffee maker spray head|wilbur curtis won't turn on after the power outage|thermostat for wilbur curtis brewer
Robot Coupe won't spin|robot coupe bowl lid cracked, need a new one|robot coupe r2 blade is dull|robot coupe motor smells like burning|my robot coupe is making a loud noise|Robot Coupe blade replacement
turbo chef oven door won't close|TurboChef not reaching temperature|turbo chef tornado filter|turbo chef fan is loud|Turbo Chef oven error code, need service tech
turbo air fridge not cold|Turbo Air freezer is icing up|turbo air door gasket|turbo air compressor keeps running|Turbo Air reach-in is beeping and showing hI`.split("\n").map((line) => line.split("|"));
const MAKERS = [/^rancilio/, /^egro/, /curtis/, /^robot/, /^turbo-?chef/, /^turbo-?air/];

const PLACES = ["Saipan", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei", "Yap", "Kosrae"];
const ASKED: [string, string[]][] = [["do u deliver to P", []], ["can you ship taro to P", ["taro"]], ["Do you ship Lavazza and Torani to P?", ["lavazza-super-crema", "peach-syrup"]], ["hafa adai, 2 cases taro and 1 case java chip delivered to P please", ["taro", "java-chip"]], ["free delivery to P?", []], ["Good morning! 3 super crema for my cafe in P", ["lavazza-super-crema"]]];

const NAMED = [...new Set(PRODUCTS.map((p) => plain(p.name)))];
const BRANDS = [...new Set(PRODUCTS.map((p) => p.brand))];
const KIND: [word: string, layer: string, one: string][] = [["syrup", "syrup", "syrup"], ["coffee", "coffee", "coffee"], ["tea", "tea", "tea"], ["frappe powder", "frappe", "frappe powder"], ["smoothie", "smoothie", "smoothie"]];
/** A chai mix is a tea and a latte mix is a coffee, by their own pages. */
const isKind = (p: Product, kind: string, layer: string) =>
  p.layer === layer ||
  (kind === "coffee" && /coffee|latte|mocha|espresso/.test(`${page(p)} ${p.brand}`.toLowerCase())) ||
  (kind === "tea" && /\btea|matcha|chai/.test(page(p))) ||
  (kind === "smoothie" && (p.brand === "Dr. Smoothie" || p.brand === "Lotus" || /^(?:tart-culture|.*whey-protein|.*lotus.*)$/.test(p.id)));
const has = (p: Product, flavor: string) => p.name.toLowerCase().includes(flavor);

/**
 * Every claim, true of every row under it. What a claim says is taken from the words on the screen, and whether it's true from the names, sizes and pages themselves, never from the search.
 */
function claims(q: string, found: Found, note: Fail): void {
  const all = [found, ...(found.shown ? [found.shown] : [])];
  for (const one of all) {
    const list = [...one.items, ...one.related];
    const is = (label: string): ((p: Product) => boolean) | undefined => {
      const x = label.toLowerCase().replace(/^(?:the|any) /, "").replace(/ size$/, "").replace(/^“|”$/g, "");
      const size = SIZES.find(([s]) => s === x);
      if (size) return (p) => size[1].test(packed(p));
      const brand = BRANDS.find((b) => b.toLowerCase() === x);
      if (brand) return (p) => p.brand === brand;
      if (/original (?:syrups|line)/.test(x)) return (p) => p.group === "Original Syrups";
      if (x === "decaf") return (p) => /decaf/i.test(p.name);
      if (x === "sugar-free") return (p) => /sugar free|zero sugar/i.test(`${p.name} ${p.group}`);
      const dye = /^(red|blue|yellow) dye$/.exec(x);
      if (dye) return (p) => new RegExp(`fd&c ${dye[1]}`).test(page(p));
      const called = x.replace(/^sugar-free /, "sugar free ");
      if (NAMED.some((name) => name.toLowerCase() === called)) return (p) => plain(p.name).toLowerCase() === called;
      // "Mango smoothies": both words.
      const kind = KIND.find(([word]) => x.endsWith(` ${word}s`) || x.endsWith(` ${word}`));
      const flavor = kind && x.replace(new RegExp(` ${kind[0]}s?$`), "");
      if (kind) return (p) => isKind(p, kind[0], kind[1]) && (/^sugar-free /.test(flavor!) ? /sugar free|zero sugar/i.test(p.name) : true) && has(p, flavor!.replace(/^sugar-free /, ""));
      if (FLAVORS.includes(x)) return (p) => has(p, x) || prints(x).test(page(p));
      return undefined;
    };
    for (const line of one.none ?? []) {
      const [, first] = /^(?:None of these are|This one isn[’']t|Neither of these is) (.+)\.$/.exec(line) ?? [];
      for (const label of first?.split(/, (?:or )?| or /) ?? []) {
        const test = is(label);
        for (const p of list) if (test?.(p)) note(q, `says “${line}” over ${p.id}`);
      }
      const [, food] = /(?:page doesn[’']t|pages don[’']t) (?:list|mention) (.+)\.$/.exec(line) ?? [];
      for (const label of food?.split(/, (?:or )?| or /) ?? []) for (const p of list) if (!/^ingredients$/.test(label) && prints(label.replace(/s$/, "")).test(page(p)) && !(label === "corn" && /corn syrup/.test(page(p)))) note(q, `says “${line}” over ${p.id}`);
    }
    for (const label of one.left ?? []) {
      const test = is(label);
      if (!test) continue;
      for (const p of list) if (test(p)) note(q, `says it left out ${label}, and lists ${p.id}`);
      if (!PRODUCTS.some(test)) note(q, `says it left out ${label}, and there is none`);
    }
  }
}

export function round13(note: Fail, others: string[]): { cases: number; refused: number } {
  let refused = 0;
  const seen: string[] = [];
  const say = (q: string) => {
    refused += 1;
    seen.push(q);
    const found = find(q);
    claims(q, found, note);
    return found;
  };
  table(ROUND_13, note);
  for (const q of [...others, ...ROUND_13.map(([one]) => one)]) claims(q, find(q), note);

  // Bare colors lead both ways.
  for (const color of ["red", "blue", "yellow"])
    for (const q of [`torani no ${color}`, `syrup without ${color}`]) {
      const { leads } = find(q);
      if (!leads.some((lead) => lead.to?.includes(`${color}+dye`)) || !leads.some((lead) => lead.ask)) note(q, "doesn't ask which they mean, with a way to see each");
    }
  // Delivery is answered from the whole question.
  for (const place of PLACES)
    for (const [way, ids] of ASKED) {
      const q = way.replace("P", place);
      const found = find(q);
      if (found.leads.some(({ title, ask }) => /free/i.test(title) && !ask)) note(q, "is told delivery is free");
      if (!found.leads.some(({ title }) => title === "We distribute to the CNMI, Palau and the FSM")) note(q, `isn't told we distribute there: ${found.leads.map(({ title }) => title).join(" / ")}`);
      for (const id of ids) if (!found.items.some((p) => p.id === id)) note(q, `doesn't list ${id}`);
      if (ids.length === 0 && listed(found).length > 0) note(q, "lists items nobody asked for");
    }
  // A fault or a part goes to that maker, and a way to ask.
  MACHINE.forEach((line, i) => {
    const maker = MACHINE_BRANDS.find((one) => MAKERS[i]!.test(makerId(one)) || (i === 2 && /curtis/i.test(one)));
    for (const q of line) {
      const found = find(q);
      if (!maker || !found.leads.some((lead) => lead.to?.endsWith(`#${makerId(maker)}`)) || !found.leads.some((lead) => lead.ask)) note(q, `doesn't lead to ${maker}`);
      if (listed(found).length > 0 || found.unsure || found.source) note(q, "lists something, or is held");
    }
  });
  if (find("asdfghjkl").source || find("qwerty").source) note("asdfghjkl", "offers to source it");

  // The same claims over every food in every language, every name, brand, flavor and size.
  const words = [...new Set([...[...FOODS].map((food) => inEnglish(food)), ...NAMED, ...BRANDS, ...FLAVORS, ...SIZES.map(([size]) => size), ...KIND.map(([word]) => word), "decaf", "sugar free", "red dye", "blue dye", "yellow dye"])];
  words.forEach((x, i) => {
    for (const [want] of KIND) {
      if (want === x) continue;
      say(`${want} no ${x}`);
      say(`${want}, not ${x}${i % 2 ? "" : ` or ${words[(i + 5) % words.length]}`}`);
    }
    say(`everything but ${x}`);
  });

  // Every kind and every flavor, both ways round.
  for (const flavor of FLAVORS)
    for (const [kind, layer] of KIND) {
      if (flavor === "chai" && kind === "tea") continue;
      const theirs = PRODUCTS.filter((p) => p.layer === layer);
      // No allergy said: out by name or by its page, and the rest are here with what their pages don't say.
      const q = `${kind} no ${flavor}`;
      const found = say(q);
      for (const p of listed(found)) if (has(p, flavor) || prints(flavor).test(page(p))) note(q, `lists ${p.id}`);
      const rest = theirs.filter((p) => !has(p, flavor) && !page(p).includes(flavor) && !(flavor === "peppermint" && /mint/.test(`${p.id} ${page(p)}`)) && !(flavor === "chocolate" && /cocoa/.test(page(p))) && !prints(flavor).test(page(p)) && !(kind === "tea" && /matcha|chai/.test(p.id)));
      const nut = /hazelnut|pistachio|macadamia/.test(flavor);
      if (!nut) for (const p of rest) if (!listed(found).includes(p)) note(q, `drops ${p.id}, which says nothing about ${flavor}`);
      if (!nut && !/taro|honeydew|matcha|chai/.test(flavor) && !found.heading && rest.some((p) => !INGREDIENTS.has(p.id)) && !told(found).includes("print ingredients")) note(q, "doesn't say some pages print no ingredients");
      // An allergy: only what its own page answers for.
      for (const strict of [`${flavor} allergy, ${kind}`, `${kind}, ${flavor} free`, `${flavor}-free ${kind}`]) {
        const careful = say(strict);
        for (const p of listed(careful)) if (has(p, flavor) || prints(flavor).test(page(p)) || !INGREDIENTS.has(p.id)) if (careful.relatedTitle !== "You asked about") note(strict, `lists ${p.id}`);
      }
      // "Mango syrup, not mango smoothie": the kind goes, and nothing else does.
      const mine = theirs.filter((p) => has(p, flavor));
      if (mine.length === 0) continue;
      for (const [other, otherLayer] of KIND) {
        if (other === kind) continue;
        for (const q2 of [`${flavor} ${kind} not ${flavor} ${other}`, `${flavor} ${kind}, no ${other}`]) {
          const both = say(q2);
          for (const p of mine) if (!listed(both).includes(p) && !isKind(p, other, otherLayer)) note(q2, `drops ${p.id}`);
          for (const p of listed(both)) if (p.layer === otherLayer && has(p, flavor) && !mine.includes(p)) note(q2, `lists ${p.id}`);
        }
      }
    }

  // Two and three names turned down together, joined every way, before or after a real ask.
  const three = NAMED.map((name, i) => [name, NAMED[(i + 13) % NAMED.length]!, NAMED[(i + 31) % NAMED.length]!] as const);
  const called = (name: string) => (p: Product) => plain(p.name) === name;
  three.forEach(([a, b, c], i) => {
    const and = [" and ", " or ", " & ", "/"][i % 4]!;
    const no = ["are a no go", "are off the list", "are out", "didn't sell", "aren't needed"][i % 5]!;
    for (const q of [`${a}${and}${b} ${no}`, `${a}, ${b}${and}${c} ${no}`, `${c}, no ${a}${and}${b}`, `${a} (skip), ${b}${and === "/" ? " and " : and}${c}`]) {
      const found = say(q);
      const out = q.includes("(skip)") ? [a] : q.startsWith(`${c}, no`) ? [a, b] : q.startsWith(`${a}, ${b}`) ? [a, b, c] : [a, b];
      for (const p of listed(found)) if (out.some((name) => called(name)(p))) note(q, `lists ${p.id}`);
      if (listed(found).length === 0 && !found.heading && !found.unsure) note(q, "shows nothing and says nothing");
    }
  });

  // Manners change nothing.
  const no = /\b(?:no|not|without|except|free|skip|out|off|besides|other than|any \w+ but)\b/;
  for (const q of new Set([...ROUND_13.map(([one]) => one), ...others, ...seen.filter((_, i) => i % 23 === 0)].filter((one) => no.test(one)))) {
    const before = rows(find(q));
    for (const way of ["Q please", "please Q", "Q thanks", "thanks Q", "Q tnx", "tnx Q", "hi Q", "Q hi"]) {
      const said = way.replace("Q", () => q);
      refused += 1;
      const now = rows(find(said));
      if (now !== before) note(said, `isn't the same as without the manners: ${now.slice(0, 140)} /// ${before.slice(0, 140)}`);
    }
  }
  return { cases: ROUND_13.length, refused };
}
