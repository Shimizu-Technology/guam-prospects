import { onlyDescribed } from "./contents";
import { PRODUCTS, type Product } from "./data";
import { find, type Found } from "./find";
import type { Fail } from "./find.round11";
import { listed, plain, told } from "./find.round12";
import { INGREDIENTS, MENTIONS } from "./ingredients";

/** Round 16: nothing they ruled out is ever a row, what's passed on is said back, and coffee is coffee. Run from find.test.ts. */

interface See {
  /** Exactly these are counted, or this many. */
  items?: string | number;
  /** Exactly these come after them. */
  related?: string | number;
  /** In a list or not, as a pattern over the ids. */
  never?: RegExp;
  heading?: string | RegExp;
  /** One of the notes, word for word. */
  note?: string;
  left?: string;
  /** Items with a way to ask, and no row. */
  asks?: string;
}
type Case = [see: See, ...said: string[]];

const MATCHAS = "aiya-matcha-zen-cafe-blend green-tea-matcha";
const TEN = PRODUCTS.filter((p) => p.layer === "coffee").map((p) => p.id).sort().join(" ");
const ARABICA = "colombian-supremo decaf-colombian-supremo french-roast-dark-italian jamaican-blue-mountain kona-fancy";
const LABELED = 9;
const pass = (what: string) => `We’ll pass on “${what}”.`;
const FLAVORED = /latte|toffee|mocha|java-chip/;

export const ROUND_16: Case[] = [
  // 1. What's in it is out of every list
  [{ items: "", related: "", heading: "Our 100% Crushed Mango lists banana puree. Ask us for one without banana." }, "Dr Smoothie mango no bananas", "dr smoothie mango but no banana", "100% crushed mango without banana", "crushed mango, no bananas please", "100% crushed mango, hold the banana", "crushed mango w/o banana", "dr. smoothie mango w/o banana", "no banana, dr smoothie mango", "2 cases dr smoothie mango, no banana"],
  [{ items: "", related: "", heading: "Our 100% Crushed Mango lists pineapple juice concentrate. Ask us for one without pineapple." }, "Dr Smoothie mango without pineapple", "crushed mango no pineapple", "100% crushed mango, no pineapple please", "dr smoothie mango w/o pineapple", "dr smoothie mango but no pineapple", "100% crushed mango hold the pineapple", "no pineapple, 100% crushed mango", "crushed mango without any pineapple", "3 cs crushed mango, no pineapple"],
  [{ items: "", related: "", heading: "Our Thai Tea lists milk and coconut. Ask us for one without coconut.", asks: "" }, "thai tea no coconut", "no coconut thai tea", "hold the coconut, send thai tea", "thai tea without coconut", "thai tea, coconut free", "thai tea, coconut allergy", "2 bags thai tea, no coconut please", "thai tea w/o coconut", "thai tea but no coconut"],
  [{ items: "aiya-matcha-zen-cafe-blend", related: "", never: /^green-tea-matcha/, note: "Matcha Zen Café Blend’s page doesn’t print ingredients. Ask us to check for coconut.", asks: "" }, "green tea matcha no coconut", "green tea matcha without coconut", "green tea matcha, no coconut please", "green tea matcha w/o coconut", "matcha no coconut", "matcha, hold the coconut", "2 bags green tea matcha, no coconut", "no coconut, green tea matcha", "green tea matcha but no coconut"],
  // 2. Nothing named for a flavor
  [{ items: TEN, never: FLAVORED, related: 0 }, "plain coffee only", "coffee, just plain"],
  [{ items: "", related: TEN, heading: "Nothing here is quite that. These coffees aren’t flavored.", left: "" }, "unflavored coffee powder", "coffee powder, not flavored", "coffee powder, nothing flavored", "coffee powder that isn't flavored"],
  [{ never: FLAVORED }, "latte powder, not flavored", "regular coffee not flavored", "unflavored coffee", "coffee, nothing flavored", "coffee, not flavored", "non-flavored coffee", "coffee that isn't flavored", "flavorless coffee", "no flavored coffee please", "espresso beans, not flavored", "latte mix, nothing flavored", "latte powder unflavored", "just plain coffee", "ground coffee, don't want flavored", "coffee with no flavoring", "2 bags coffee, unflavored", "plain espresso beans"],
  // 3. The percentage belongs to the coffee
  [{ items: ARABICA, related: "" }, "100% arabica coffee", "100% arabica", "100 percent arabica coffee", "pure arabica beans", "arabica 100%", "all arabica coffee", "100% arabica beans please", "100% arabica coffee beans", "do you have 100% arabica coffee"],
  [{ items: ARABICA.replace("decaf-colombian-supremo ", ""), related: "" }, "100% arabica coffee no decaf", "100% arabica, not decaf", "100% arabica beans, no decaf", "pure arabica coffee without decaf"],
  [{ never: /crushed|smoothie/, items: TEN }, "100% coffee", "100% coffee beans", "100% pure coffee", "100% real coffee"],
  [{ items: "", related: "kona-fancy", heading: "Kona Fancy’s page doesn’t say it’s 100% Kona. Ask us." }, "100% Kona coffee", "100% kona", "100 percent kona coffee", "100% pure kona", "pure kona coffee", "100% kona beans", "do you have 100% kona coffee", "100% kona coffee please"],
  // 4. Nothing here is called that
  [{ items: "", related: TEN, heading: /^We don’t see a house (?:coffee|blend|roast|espresso) here\. Ask us\.$/ }, "House coffee", "house blend", "house roast", "house blend coffee", "your house coffee please", "do you have a house blend?", "2 bags house coffee", "house espresso"],
  // 5. What they pass on is said back, and the rest is read without it
  [{ items: "lavazza-super-crema taro", note: pass("no lids") }, "super crema and taro, no lids", "no lids, super crema and taro", "super crema, no lids, taro", "super crema and taro. no lids", "super crema and taro (no lids)", "super crema & taro no lids", "taro and super crema, no lids please", "2 cs super crema, 1 taro, no lids"],
  [{ items: "taro thai-tea", note: pass("no straws") }, "taro and thai tea, no straws", "no straws, taro and thai tea", "taro, no straws, thai tea", "taro and thai tea. no straws", "taro and thai tea (no straws)", "2 taro and 1 thai tea, no straws", "taro and thai tea, no straws please", "taro + thai tea no straws"],
  [{ never: /decaf/, left: "decaf" }, "coffee and tea, nothing decaf", "tea and coffee, nothing decaf", "coffee, nothing decaf", "coffee and tea, no decaf", "coffee and tea but nothing decaf", "coffee & tea, nothing decaf please", "need coffee and tea, nothing decaf", "beans and tea bags, nothing decaf"],
  [{ items: "puremade-vanilla-syrup", never: /sugar-free|zero/ }, "we don't use sugar free. need vanilla syrup", "we never use sugar free. need vanilla syrup", "we don't use sugar free, need vanilla syrup", "we don't use sugar free. vanilla syrup please", "need vanilla syrup, we don't use sugar free", "we never carry sugar free. need vanilla syrup", "we do not use sugar free. need vanilla syrup", "i don't use sugar free. need vanilla syrup"],
  [{ never: /lavazza/, items: "black-label colombian-supremo decaf-colombian-supremo french-roast-dark-italian jamaican-blue-mountain kona-fancy", left: "Lavazza" }, "we never use lavazza. what coffee do you have", "we don't use lavazza. what coffee do you have", "what coffee do you have, we never use lavazza", "we never use lavazza, what coffee do you have?", "coffee, no lavazza", "we never buy lavazza. what coffee do you have", "we never use lavazza. what coffees do you have", "coffee but not lavazza"],
  [{ never: /raspberry/ }, "vanilla syrup and caramel syrup, no need for raspberry", "vanilla syrup and caramel syrup, no need of raspberry", "vanilla syrup, no need for raspberry", "no need for raspberry, vanilla syrup and caramel syrup", "caramel and vanilla syrup, no need for raspberry", "2 vanilla syrup, no need for raspberry", "hazelnut syrup, no need for raspberry please", "vanilla syrup and caramel syrup, there's no need for raspberry"],
  [{ never: /syrup/, items: PRODUCTS.filter((p) => !/syrup/i.test(p.name)).length }, "everything but syrups", "anything but syrup", "everything except syrups", "everything but the syrups", "all but syrups", "everything, no syrups", "everything but syrup please", "anything but syrups"],
  // 6. It's only a note on the page: no row, one way to ask
  [{ items: "taro", related: "", asks: "lavazza-super-crema", never: /super-crema/, note: "Taro’s page doesn’t print ingredients. Ask us to check for hazelnut." }, "super crema, taro, no hazelnut", "taro, super crema, no hazelnut", "super crema and taro, no hazelnut", "no hazelnut, super crema, taro", "super crema and taro, hold the hazelnut", "super crema and taro without hazelnut", "2 cs super crema, 1 taro, no hazelnut please", "super crema, taro, not hazelnut", "need super crema and taro, no hazelnut"],
  [{ items: "", related: "", asks: "lavazza-super-crema", heading: /^Our Super Crema page mentions roasted hazelnut as a tasting note\. Ask us for one without hazelnuts?\.$/ }, "super crema no hazelnut", "super crema without hazelnut", "super crema, hold the hazelnut", "no hazelnut, super crema", "super crema with no hazelnut please", "lavazza super crema no hazelnut", "2 cases super crema, no hazelnut", "super crema but no hazelnut"],
  [{ items: "", related: "", asks: "taro", heading: "Our Taro page mentions vanilla. Ask us for one without vanilla." }, "taro no vanilla", "vanilla (skip), taro", "2 taro, hold the vanilla", "taro without vanilla", "no vanilla, taro", "taro, no vanilla please", "taro but no vanilla", "taro w/o vanilla"],
  [{ items: "", related: "", asks: "wild-berry-hibiscus", heading: "Our Wild Berry Hibiscus page mentions strawberry. Ask us for one without strawberry." }, "wild berry hibiscus no strawberry", "wild berry hibiscus without strawberry", "wild berry hibiscus, hold the strawberry", "no strawberry, wild berry hibiscus", "wild berry hibiscus w/o strawberry", "2 wild berry hibiscus, no strawberry", "wild berry hibiscus but no strawberry", "wild berry hibiscus tea no strawberry"],
  [{ items: MATCHAS, asks: "taro", never: /^taro/, left: "vanilla" }, "taro and matcha, no vanilla", "matcha and taro, no vanilla", "taro and matcha without vanilla", "taro, matcha, hold the vanilla", "taro + matcha, no vanilla", "2 taro and 1 matcha, no vanilla please", "taro and matcha but no vanilla", "need taro and matcha, no vanilla"],
  [{ items: "puremade-caramel-sauce taro thai-tea", asks: "" }, "2 cases of thai tea, 1 case taro and 3 bottles of caramel sauce, no hazelnut please", "thai tea, taro, caramel sauce, no hazelnut", "no hazelnut, 2 thai tea, 1 taro, 3 caramel sauce", "2 thai tea, 1 taro, 3 caramel sauce, without hazelnut", "thai tea, taro and caramel sauce, hold the hazelnut", "I need thai tea, taro and caramel sauce, no hazelnut", "2 cs thai tea, 1 cs taro, 3 caramel sauce, not hazelnut", "thai tea x2, taro x1, caramel sauce x3, no hazelnut"],
  // An allergy, "free" and "nuts" keep the careful reading
  [{ items: "", asks: "", never: /super-crema|^taro/ }, "super crema and taro, nut allergy", "super crema, taro, no nuts", "super crema, taro, hazelnut free", "super crema and taro, allergic to hazelnut", "super crema and taro, hazelnut allergy", "super crema and taro, nut free", "taro and super crema without nuts", "super crema, taro, no tree nuts"],
  // 7. "In my frappe" is the frappe
  [{ never: /java-chip|coffee|latte|mocha/, items: 14 }, "No coffee in my frappe", "no coffee in the frappe", "no coffee in our frappe", "no coffee in my frappes", "frappe, no coffee", "no coffee in our frappes please", "frappe powder no coffee", "frappe without coffee"],
  [{ items: "chamomile-citrus wild-berry-hibiscus" }, "Tea but no caffeine", "tea no caffeine", "tea but without caffeine", "tea, no caffeine", "tea but no caffeine please", "caffeine free tea", "teas but no caffeine", "tea without caffeine"],
  // 8. Sold by a brand we carry, and not on this list
  [{ items: "", related: "", heading: "Not on this list. Ask what we carry from Tea Zone." }, "boba", "tapioca", "bubble tea supplies", "tapioca pearls", "boba pearls", "bubble tea", "popping boba", "do you have boba?", "tapioca pearls 6 bags"],
  [{ items: "", related: "", heading: "Not on this list. Ask what we carry from Karat." }, "straws", "lids", "cup lids", "boba straws", "paper straws", "dome lids", "do you have straws?", "2 cases lids", "plastic cups with lids"],
  [{ items: "taro", note: "“boba”: not on this list. Ask what we carry from Tea Zone." }, "taro and boba", "boba and taro", "taro, boba", "2 taro and boba", "taro + boba", "boba, taro", "taro & boba", "need taro and boba"],
  // 9. From our own list
  [{ items: "hot-cocoa", never: /belgian/ }, "hot chocolate not belgian -Vic", "hot chocolate not belgian - Vic", "hot chocolate, not belgian. -Vic", "hot chocolate not belgian", "hot chocolate, no belgian", "hot chocolate but not belgian", "hot chocolate not the belgian one", "hot chocolate not belgian please -Vic"],
  [{ items: "honeydew-creme", never: /^taro/ }, "taro no, honeydew", "taro no, honeydew yes", "taro: no, honeydew", "no taro, honeydew", "taro no. honeydew please", "taro no, honeydew please", "not taro, honeydew", "taro no, 2 honeydew"],
  [{ items: "" }, "blue raspberry", "blue raspberry syrup", "2 cs blue raspberry syrup", "blue raspberries", "blueraspberry", "blue raspberry flavor", "do you have blue raspberry", "torani blue raspberry"],
  // 10. The kind is known, so what's left to check is said
  [{ items: "", related: "", heading: "We found frappe powders. Ask us which contain blorp." }, "frappe no blorp", "frappe powder no blorp", "no blorp in my frappe", "frappe without blorp", "frappe powders, no blorp", "frappe powder without blorp", "frappe, no blorp please", "no blorp in the frappe"],
  // 11. What isn't about an item
  [{ items: "taro", note: pass("no straws needed") }, "taro, no straws needed", "no straws needed, taro", "taro. no straws needed", "taro (no straws needed)", "taro no straws needed", "2 taro, no straws needed", "taro - no straws needed", "taro, no straws needed please"],
  [{ items: "taro", note: pass("not urgent") }, "taro, not urgent", "taro. not urgent", "not urgent, taro", "2 taro, not urgent", "taro, not urgent thanks", "2 cs taro, not urgent", "need taro, not urgent", "taro; not urgent"],
  // 12. In their word
  [{ never: /berry|hibiscus/, left: "berries" }, "syrup, no berries", "syrups no berries", "no berries, syrup", "syrup without berries", "syrup but no berries", "syrup, hold the berries", "syrup, no berries please", "syrups except berries"],
  // 13. A product word we don't carry
  [{ items: "", related: "", heading: /^We don’t see (?:pizza|whole milk|oat milk|umbrellas|sugar packets|napkin rings|chicken wings) here\. Ask us\.$/ }, "pizza", "whole milk", "oat milk", "umbrellas", "sugar packets", "do you have oat milk", "napkin rings", "chicken wings"],
  // 17. Celiac is a question for the business
  [{ items: "", related: LABELED, heading: "We can’t check what suits celiac from here. Ask us." }, "celiac", "coeliac", "celiacs", "celiac disease", "celiac friendly", "celiac safe", "good for celiac", "anything for celiac", "Coeliac disease"],
  [{ items: "", heading: "We can’t check what suits celiac from here. Ask us.", never: /^(?:taro|java-chip)$/ }, "celiac frappe powder", "taro, celiac customer", "is the java chip ok for celiacs", "2 cases red velvet, 1 taro, one customer is celiac", "celiac syrup", "tart culture for a celiac guest", "what frappe powder can a celiac have", "my son has celiac disease, what powder can he drink"],
  // 18. Some of these are good over ice
  [{ items: "english-breakfast japanese-sencha-tea-box-of-50", never: /iced|pekoe/, left: "iced tea" }, "tea bags not iced tea", "tea bags, not iced tea", "tea bags no iced tea", "tea bags but not iced tea", "tea bags, no iced tea please", "tea bags except iced tea", "tea bags without iced tea", "tea bags (not iced tea)"],
  // 20. How it's spelled here
  [{ items: "", related: "", heading: "We don’t see kalamansi here. Ask us." }, "kalamansi", "kalamansi syrup", "kalamansi flavor", "do you have kalamansi", "kalamansi puree", "Kalamansi", "kalamansi tea", "need kalamansi syrup"],
];

/** 19. Every maker they name. */
const MAKERS: [q: string, ids: string][] = [
  ["quote on a turbo chef oven and turbo air fridge", "turbo-air turbo-chef"], ["turbo chef oven and turbo air freezer quote", "turbo-air turbo-chef"], ["turbo air fridge and rancilio espresso machine quote", "rancilio turbo-air"], ["fix our rancilio and egro", "egro rancilio"], ["curtis brewer and robot coupe blender", "robot-coupe wilbur-curtis"],
  ["parts for wilbur curtis and rancilio", "rancilio wilbur-curtis"], ["service for egro, rancilio and turbo chef", "egro rancilio turbo-chef"], ["rancilio or egro?", "egro rancilio"], ["turbo chef oven and an air fryer", "turbo-chef"], ["turbo air", "turbo-air"], ["rancilio not working", "rancilio"],
];

const ids = (list: Product[]) => list.map((p) => p.id).sort().join(" ");
const same = (got: Product[], want: string | number) => (typeof want === "number" ? got.length === want : ids(got) === [...want.split(" ")].sort().join(" "));
const SYRUPS = ["vanilla", "caramel", "hazelnut", "mango", "strawberry", "banana", "pineapple", "coconut", "chocolate", "cinnamon", "cocoa", "citrus", "coffee", "raspberry", "macadamia", "butterscotch", "bergamot", "black tea"];

export function round16(note: Fail): void {
  for (const [see, ...said] of ROUND_16)
    for (const q of said) {
      const found = find(q);
      if (found.unsure) note(q, `is held back over ${found.unsure.join()}`);
      if (see.items !== undefined && !same(found.items, see.items)) note(q, `lists ${ids(found.items) || "nothing"}, not ${see.items || "nothing"}`);
      if (see.related !== undefined && !same(found.related, see.related)) note(q, `puts ${ids(found.related) || "nothing"} after it, not ${see.related || "nothing"}`);
      for (const p of listed(found)) if (see.never?.test(p.id)) note(q, `lists ${p.id}`);
      if (see.heading !== undefined && (typeof see.heading === "string" ? found.heading !== see.heading : !see.heading.test(found.heading ?? ""))) note(q, `is told “${found.heading ?? "nothing"}”`);
      if (see.note !== undefined && !found.notes?.includes(see.note)) note(q, `adds “${found.notes?.join(" / ") ?? "nothing"}”, not “${see.note}”`);
      if (see.left !== undefined && (found.left ?? []).join("|") !== see.left) note(q, `says it left out ${found.left?.join("|") || "nothing"}`);
      if (see.asks !== undefined && (found.described ?? []).map(([p]) => p.id).sort().join(" ") !== see.asks) note(q, `has a way to ask about ${(found.described ?? []).map(([p]) => p.id).join(" ") || "nothing"}`);
    }
  for (const [q, makers] of MAKERS) {
    const to = find(q).leads.flatMap((lead) => lead.to?.split("#")[1] ?? []).sort().join(" ");
    if (to !== makers) note(q, `leads to ${to || "nobody"}, not ${makers}`);
  }

  // Every item, asked for without each of these, five ways. What its page prints decides, read here and not taken from the search.
  const names = PRODUCTS.map((p) => [p, plain(p.name).toLowerCase()] as const);
  const prints = (p: Product, food: string) => [p.name, INGREDIENTS.get(p.id), MENTIONS.get(p.id), p.warns.lists].join(" , ").toLowerCase().replace(/caramel color/g, "caramel color").includes(food);
  names.forEach(([p, name], i) =>
    SYRUPS.forEach((food, j) => {
      if (name.includes(food)) return;
      const [, other] = names[(i * 5 + j * 11 + 3) % names.length]!;
      const q = [`${name} no ${food}`, `${name}, hold the ${food}`, `2 cases ${name}, 1 case ${other}, no ${food}`, `no ${food}, ${name}`, `${other} and ${name} without ${food}`][(i + j) % 5]!;
      const found: Found = find(q);
      const all = listed(found);
      for (const one of all) if (prints(one, food)) note(q, `lists ${one.id}, whose page prints ${food}`);
      for (const [one, line] of found.described ?? []) {
        if (all.includes(one)) note(q, `lists ${one.id} and says why it isn't listed`);
        if (onlyDescribed(one, food) === undefined || food === "coconut") note(q, `offers ${one.id}, which has ${food} in it`);
        if (!line.startsWith(`Our ${one.name} page mentions `)) note(q, `says “${line}”`);
      }
      if (prints(p, food) && !new RegExp(`${plain(p.name).split(/ (?:tea bags|tea)$/)[0]!.replace(/[^\p{L}\p{N} ]/gu, ".")}|left|leaves|${food}|confirm|ingredients`, "iu").test(told(found) + (found.described ?? []).map(([, line]) => line).join(" "))) note(q, `drops ${p.id} without a word`);
    }),
  );
  // "No lids" and the rest, over pairs of items: both are there, and it's said back once.
  const NOT = ["no lids", "no straws", "no napkins", "no bags", "without lids", "no ice", "no lids or straws", "no straws needed", "don't need lids", "no cups"];
  names.forEach(([, name], i) => {
    const [, other] = names[(i * 13 + 7) % names.length]!;
    const no = NOT[i % NOT.length]!;
    const q = [`${name} and ${other}, ${no}`, `${no}, ${name} and ${other}`, `2 cases ${name}, ${no}, 3 cases ${other}`][i % 3]!;
    const plainly = find([`${name} and ${other}`, `${name} and ${other}`, `2 cases ${name}, 3 cases ${other}`][i % 3]!);
    const found = find(q);
    if (ids(found.items) !== ids(plainly.items) || ids(found.related) !== ids(plainly.related)) note(q, `lists ${ids(found.items) || "nothing"} | ${ids(found.related)}, not ${ids(plainly.items)} | ${ids(plainly.related)}`);
    if (!found.notes?.includes(pass(no))) note(q, `adds “${found.notes?.join(" / ") ?? "nothing"}”`);
  });
}
