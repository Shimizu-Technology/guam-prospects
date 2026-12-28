import { onlyDescribed } from "./contents";
import { PRODUCTS, type Product } from "./data";
import { find, type Found } from "./find";
import type { Fail } from "./find.round11";
import { listed, plain, told } from "./find.round12";
import { INGREDIENTS, MENTIONS } from "./ingredients";
import { refuses } from "./last";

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
  [{ items: "", related: "", heading: "" }, "print our logo on 12 oz hot cups", "cups with our logo", "print logo on cups", "lids with our logo", "custom printed cups", "can you print on napkins", "logo cups", "branded cups"],
  [{ items: "", heading: "We can’t check that from here. Ask us." }, "whats the shelf life of the torani syrups", "what's the shelf life of the torani syrups", "can i pay with check", "do you speak chamoru"],
  [{ items: "taro thai-tea", note: pass("no water") }, "taro and thai tea, no water", "taro and thai tea, no water hi", "thai tea, taro, no water please", "2 taro and 1 thai tea, no water"],
  [{ items: "", never: /syrup/, heading: /lists water\. Ask us for one without water\.$/ }, "mango syrup no water", "mojito mint syrup without water", "coconut syrup no water"],
  // The lead's afternoon list: last time, besides, and a second choice
  [{ items: "honeydew-creme", left: "Taro" }, "last time taro, this time honeydew", "last week 2 cs taro, this week 3 cs honeydew", "taro last time, honeydew this time", "this time honeydew, last time taro", "last time was taro this time honeydew", "last month taro, this month honeydew", "hi, last time taro, this time honeydew", "last week we got taro, this week honeydew"],
  [{ items: "honeydew-creme taro", left: "" }, "besides taro we also need honeydew", "besides taro we need honeydew too", "aside from taro we also need honeydew", "hi, besides taro we also need honeydew", "taro if you have it, if not honeydew", "honeydew if no taro", "taro if you have it, otherwise honeydew", "honeydew if you’re out of taro"],
  [{ never: /^taro$/ }, "besides taro what do you have", "besides taro, what do you have", "last week we ordered taro. what else do you have besides taro"],
  [{ items: "", related: "taro" }, "5 cs taro 20z", "5 cs taro 20 oz"],
  [{ items: "puremade-vanilla-syrup puremade-zero-sugar-vanilla-syrup sugar-free-vanilla-syrup" }, "torani but just the vanilla", "torani, but only the vanilla", "torani vanilla"],
  [{ items: "lavazza-dek-decaf-espresso" }, "lavazza but only the decaf", "lavazza decaf"],
  [{ items: "honeydew-creme", left: "Taro" }, "taro no longer needed, 2 honeydew", "taro not needed. 5 cs honeydew", "5 cs honeydew. taro later", "5 cs honeydew, taro next week", "got taro, wanted honeydew", "you sent taro, we ordered honeydew", "switch from taro to honeydew", "we got taro last week so this week only honeydew"],
  [{ items: "", related: "" }, "100% Crushed Mango, Belgian Hot Chocolate and Sugar Free Caramel Syrup aren't needed", "Pineapple Syrup, Chocolate Whey Protein/Black Label aren't needed", "taro, java chip and thai tea not needed", "taro, java chip no longer needed"],
  [{ items: "honeydew-creme java-chip taro", never: /thai/ }, "taro, no thai tea, plus honeydew and java chip", "2 cs taro, no thai tea, plus honeydew and java chip"],
  [{ items: "puremade-dark-chocolate-sauce puremade-white-chocolate-sauce" }, "anything but caramel sauce", "sauces, no caramel"],
  [{ never: /vanilla|taro|coffee/, items: 25 }, "anything but vanilla syrup"],
  [{ items: "", related: "mango-passion-lotus-fruit-fusion-concentrate strawberry-lotus-fruit-fusion-concentrate" }, "gallon lotus", "a gallon of lotus", "1 gallon lotus"],
  [{ items: "mango-passion-lotus-fruit-fusion-concentrate strawberry-lotus-fruit-fusion-concentrate" }, "1/2 gallon lotus", "half gallon lotus", "½ gallon lotus"],
  [{ items: "taro" }, "dont want to run out of taro this weekend", "we dont have any taro left for the weekend", "taro, no honeydew please", "4 cs taro no subs for Tumon cafe Friday"],
  // What's under a heading like these isn't an order
  [{ items: "", related: "", heading: "We’re not sure we read that right. Send it to us as you wrote it." }, "not this week: tea", "not this week: taro", "not today: tea", "not today: taro", "86 list: taro, java chip", "86 list: tea", "cancelled items: taro", "canceled items: tea", "removed: tea", "banned items: taro", "out: taro", "out: tea", "5 cs taro\nnot this week: tea", "Hi, not this week: tea, coffee"],
  [{ items: "gran-espresso super-crema".replace(/(\S+)/g, "lavazza-$1"), left: "decaf" }, "decaf not today, 2 cs espresso", "decaf is a no this week, espresso 2 cs"],
  [{ items: "honeydew-creme", left: "Taro" }, "taro not today, 2 cs honeydew", "taro is a no this week, honeydew 2 cs"],
  [{ items: "java-chip taro", left: "honeydew" }, "taro - 2, honeydew - 0, java chip - 3"],
  [{ items: "", related: "" }, "sugar packets - 2, creamer - 0, stirrers - 3"],
  // A no at the end covers every line
  [{ items: "japanese-sencha-tea-box-of-50", left: "organic" }, "earl grey and sencha all non organic", "earl grey, sencha both without organic", "earl grey and sencha (no organic)"],
  [{ items: "lavazza-gran-espresso lavazza-super-crema", left: "decaf" }, "super crema, dek and gran espresso all non decaf", "super crema, dek and gran espresso, everything non decaf", "super crema, dek and gran espresso (no decaf)"],
  [{ never: /java|thai/, items: "" }, "java chip and thai tea both without coconut", "java chip and thai tea, everything non dairy"],
  // The word on a label, asked for and refused
  [{ items: "cafe-caramel-latte extreme-toffee-coffee red-velvet tart-culture toasted-pistachio" }, "gluten free frappe"],
  [{ items: 15, never: /^(?:cafe-caramel-latte|extreme-toffee-coffee|red-velvet|tart-culture|toasted-pistachio)$/, left: "gluten free" }, "frappe no gluten free", "frappe not gluten free", "frappe, non gluten free"],
  [{ items: 4 }, "organic tea"], [{ items: 11, left: "organic" }, "tea no organic"], [{ items: 7 }, "iced tea"], [{ items: 8, left: "iced" }, "tea no iced"],
  [{ items: 6 }, "1 and 5 lb coffee", "1 lb and 5 lb coffee", "coffee, 1 and 5 lb", "1 and 3 gallon iced tea"],
  [{ items: 1, left: "the 1 gallon size|the 3 gallon size" }, "iced tea no 1 gallon or 3 gallon"],
  [{ items: 4, left: "the 1 lb size|the 5 lb size", never: /kona|black-label|supremo|french|jamaican/ }, "coffee no 1 lb or 5 lb"],
  // Swaps all ways round, and two names for one thing
  [{ items: "honeydew-creme", never: /^taro$/ }, "swap honeydew in for the taro", "swap in honeydew for taro", "sub in honeydew for taro", "switch honeydew in for taro", "substitute taro with honeydew", "sub taro with honeydew", "swap taro for honeydew", "replace taro with honeydew", "please swap 2 cs honeydew in for the taro", "not taro but honeydew", "2 cs taro, scratch the taro, get honeydew instead", "already have taro. looking for honeydew", "taro is a no this week, 3 cs honeydew", "returning 2 cs taro, need honeydew"],
  [{ never: /^taro$/ }, "substitute honeydew for taro", "sub honeydew for taro"],
  [{ items: "taro" }, "why is there no taro", "how come no taro", "you have no taro?", "you don't have any taro?"],
  [{ items: "100-crushed-mango" }, "why is there no 100% crushed mango", "how come no 100% crushed mango"],
  [{ items: "", related: "", heading: "We’re not sure we read that right. Send it to us as you wrote it.", left: "" }, "no decaf espresso, just dek", "no dek, just decaf espresso", "no pb2, just peanut butter powder", "no dark italian, just french roast", "no dr smoothie mango, just crushed mango", "no chai, just tiger spice"],
  [{ items: "kona-fancy", related: "", left: "" }, "no coffee, just kona fancy", "no coffee, only kona fancy please"], [{ items: "organic-earl-grey", related: "", left: "" }, "no tea, just earl grey"], [{ items: "hot-cocoa", related: "", left: "" }, "no hot chocolate, just hot cocoa"],
  [{ items: "honeydew-creme taro" }, "2 cs taro, 3 cs honeydew, no chicken", "need sum taro n honeydew 4 da weekend"],
  [{ items: "taro" }, "taro, skip the fries", "taro, no milk this week", "taro please, don't be late", "taro fresh, never frozen"],
  [{ items: "", never: /thai/ }, "thai tea, no milk this week", "thai tea, no milk"],
  // R14. A no in adjective form, a no about the pack, and a no that's about one item
  [{ items: "chamomile-citrus wild-berry-hibiscus", related: "" }, "no caffeinated teas please", "tea, not caffeinated", "any teas that aren't caffeinated?", "non caffeinated tea", "tea no caffeine", "no caffinated tea for my hotel"],
  [{ items: "red-velvet tart-culture", related: "" }, "no caffeinated frappes", "powder, not caffeinated", "frappe no caffeine"],
  [{ items: "decaf-colombian-supremo lavazza-dek-decaf-espresso" }, "coffee, not caffeinated", "no caffeinated coffee please", "coffee no caffeine"],
  [{ items: "lavazza-super-crema", related: "" }, "super crema, no caffeinated teas"],
  [{ items: "sugar-free-vanilla-syrup", left: "puremade" }, "vanilla syrup no pure made", "vanilla syrup no pure-made", "vanilla syrup, no puremade"],
  [{ items: 7, never: /pb2|chocolate-whey/, left: "jars" }, "powder no jars", "powders not in jars", "any powders that don't come in jars?", "no jars, just powder"],
  [{ items: 7, never: /english|sencha|thai/, left: "bags" }, "tea no bags", "tea, not bagged", "need tea but not the bagged kind"],
  [{ items: 7, never: /english|sencha|thai/, left: "tea bags" }, "tea no tea bags", "tea without tea bags"], [{ items: 7, never: /english|sencha/ }, "iced tea no tea bags"],
  [{ items: 7, never: /pb2|chocolate-whey/, left: "jars" }, "frappe no jars"],
  [{ items: 8, never: /filtro|dek/, left: "robusta", note: "Some of these pages don’t say if there’s robusta. Ask us to check." }, "coffee no robusta", "coffee without robusta"],
  [{ items: "lavazza-super-crema taro" }, "same order as last week: 2 cases Super Crema and 1 case Taro", "Hey team, same order as last week: 2 cases Super Crema and 1 case Taro"],
  [{ items: "shangri-la-natural-black-iced-tea-3-gallon-box-of-20 shangri-la-tropical-passion-iced-tea-3-gallon-box-of-20 tropical-green-iced-tea-3-gallon-box-of-24" }, "Need iced tea 3 gallon pouches", "Need iced tea 3 gallon pouches for a restaurant in Tamuning"],
  [{ items: 7, never: /hazelnut|caramel/, left: "caramel and caramel color" }, "don't want hazelnut or caramel, just vanilla and berry syrups"],
  [{ items: "lavazza-super-crema" }, "We have a Rancilio espresso machine that needs service and also need Super Crema beans"],
  [{ items: "english-breakfast japanese-sencha-tea-box-of-50", never: /pekoe|tropical-green/, left: "pouches" }, "tea no pouches"],
  [{ items: "", related: 6, heading: "Ask us how this comes packed.", left: "boxes" }, "tea no boxes"],
  [{ items: "mango-passion-lotus-fruit-fusion-concentrate strawberry-lotus-fruit-fusion-concentrate", note: "These come in half-gallon jugs.", left: "bottles" }, "smoothies no bottles", "smoothies that aren't in bottles", "no bottled smoothies please"],
  [{ items: "100-crushed-mango 100-crushed-strawberry 100-crushed-strawberry-banana", note: "These come in 46 oz bottles.", left: "jugs" }, "smoothie no jugs"],
  [{ items: "", related: 28, heading: "Ask us how this comes packed." }, "syrup no bottles"],
  [{ items: "", related: "lavazza-filtro-classico", left: "bags" }, "coffee no bags"],
  [{ items: "", related: "", heading: "Our Taro comes in a 3 lb bag. Ask us about another pack." }, "taro, no bags"],
  [{ items: "taro", note: pass("no tubs") }, "taro no tubs"],
  [{ items: "shangri-la-natural-black-iced-tea-1-5-gallon-box-of-20" }, "Shangri La black tea 1 1/2 gallon", "Shangri La black tea 1½ gallon", "Shangri La black tea one and a half gallon", "black tea 1-1/2 gal"],
  [{ items: 20, never: /pb2/, left: "peanut butter", note: "If it has to be free of peanuts, ask us to check." }, "frappe powder no peanut butter"],
  [{ items: 22, never: /pb2/ }, "powder without peanut butter", "no peanut butter powders", "powders, no pb2"],
  [{ items: "", related: "", heading: /^We can’t confirm a (?:peanut-free|nut-free) frappe powder|^We can’t confirm a frappe powder without/ }, "frappe powder peanut free", "frappe powder, peanut allergy", "frappe powder nut free", "frappe powder no peanuts"],
  [{ items: "hazelnut-syrup puremade-caramel-sauce sugar-free-hazelnut-syrup", left: "" }, "4 hazelnut syrup no puremade and 2 caramel sauce", "we want 4 hazelnut syrup no puremade and 2 caramel sauce", "4 hazelnut syrup (no puremade), 2 caramel sauce"],
  [{ items: "caramel-syrup puremade-zero-sugar-caramel-syrup sugar-free-caramel-syrup", never: /vanilla/ }, "please remove vanilla from our order and add caramel syrup", "please remove vanilla from our order, add caramel syrup"],
  [{ items: "puremade-raspberry-syrup raspberry-syrup" }, "dont send me raspberry sugarfree again, regular raspberry only"],
  [{ items: "black-label lavazza-dek-decaf-espresso lavazza-super-crema" }, "4x super crema 2x dek 3x blk label 5lb", "4x super crema, 2x dek, 3x blk label 5lb"],
  [{ items: "lavazza-super-crema thai-tea vanilla-whey-protein" }, "2 case super crema 1 case vanilla whey 3 thai tea"],
  [{ items: 19, never: /^taro$/, left: "taro" }, "all frappe flavors except taro"],
  [{ items: 10, never: /green/, left: "green" }, "all tea flavors except green"],
  [{ items: TEN }, "gimme all your coffee", "all your coffee"],
  [{ items: 28 }, "gimme all your syrups"],
  [{ items: 3, never: /decaf/, left: "decaf" }, "rather not have decaf, 5lb whole bean"],
  [{ items: 7 }, "diet syrup", "no sweetened syrup, sugar free only"],
  [{ items: "", related: "", heading: "Our Thai Tea lists milk and coconut. Ask us for one without milk." }, "I need thai tea but the customer can't have milk"],
  [{ items: "", related: "" }, "paper bags", "kraft paper bags", "brown paper bags"],
  [{ items: 6, never: /decaf|espresso|crema/, left: "decaf|espresso" }, "coffee except decaf or any other espresso", "coffee except decaf or any espresso"],
  [{ items: "aiya-matcha-zen-cafe-blend green-tea-matcha honeydew-creme" }, "5 honeydew no taro and 4 matcha"],
  [{ items: "decaf-colombian-supremo lavazza-dek-decaf-espresso" }, "any decaffeinated coffee thats not in ground form"],
  [{ items: "", related: "aiya-matcha-zen-cafe-blend", left: "bags" }, "matcha thats not in a bag"],
  [{ never: /vanilla|sugar-free|zero/ }, "syrup no vanilla or any other sugar free"],
  [{ never: /green|berry|berries/ }, "tea without green or anything with berry"],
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

/** Forty orders written before any of this was tried on them: 25 with a no, ten of those about something that isn't sold here. */
export const FRESH_16: [q: string, must: string, may: string, said: string][] = [
  ["3 bags java chip and 2 cotton candy, no whipped cream", "java-chip cotton-candy", "", "whipped cream"],
  ["honeydew x2, taro x2, dont need any cups this time", "honeydew-creme taro", "", "cups"],
  ["jamaican blue mountain 5 lb and french roast, no filters needed", "french-roast-dark-italian", "", "filters"],
  ["Hi, 4 raspberry syrup and 4 peach syrup. No pumps please.", "raspberry-syrup peach-syrup", "puremade-raspberry-syrup sugar-free-raspberry-syrup puremade-white-peach-syrup", "pumps"],
  ["we make our own boba so skip the boba, just thai tea and taro", "thai-tea taro", "", "boba"],
  ["tart culture 2 cases, no spoons no napkins", "tart-culture", "", "spoons"],
  ["earl grey, sencha, no sugar packets", "organic-earl-grey japanese-sencha-tea-box-of-50", "", "sugar packets"],
  ["1 case mango lotus and 1 case strawberry lotus without the straws", "mango-passion-lotus-fruit-fusion-concentrate strawberry-lotus-fruit-fusion-concentrate", "", "straws"],
  ["red velvet for valentines, 6 bags. no gift wrap lol", "red-velvet", "", "gift wrap"],
  ["Gran espresso 4 bags, dek 1 bag. We don't need a grinder.", "lavazza-gran-espresso lavazza-dek-decaf-espresso", "", "grinder"],
  ["chai and matcha, no taro this month", "tiger-spice-chai green-tea-matcha aiya-matcha-zen-cafe-blend", "", "taro"],
  ["caramel sauce but not the white chocolate one", "puremade-caramel-sauce", "", "white chocolate"],
  ["any smoothie base without banana?", "strawberry-lotus-fruit-fusion-concentrate mango-passion-lotus-fruit-fusion-concentrate", "100-crushed-strawberry", "banana"],
  ["2 cotton candy 2 vanilla bean, leave out the java chip we ordered last time", "cotton-candy vanilla-bean", "", "java chip"],
  ["kona fancy, no kona mocha", "kona-fancy", "", "kona mocha"],
  ["4 btl coconut syrup, no pineapple", "coconut-syrup", "", "pineapple"],
  ["black label ground only, no whole bean", "black-label", "", ""],
  ["white chocolate sauce no milk", "", "", "milk"],
  ["jamaican blue mountain and gran espresso, no cocoa", "jamaican-blue-mountain", "", "gran espresso"],
  ["french roast, but nothing with brown sugar", "", "", "french roast"],
  ["green iced tea, no pineapple", "", "", "pineapple"],
  ["watermelon syrup and passion fruit syrup, never mind the blueberry", "watermelon passion-fruit-syrup", "mango-passion-lotus-fruit-fusion-concentrate", ""],
  ["decaf please, but not lavazza", "decaf-colombian-supremo", "", "lavazza"],
  ["toffee frappe, mocha frappe, no caramel ones", "extreme-toffee-coffee kona-mocha", "java-chip", "caramel"],
  ["everything harney except the english breakfast", "japanese-sencha-tea-box-of-50 plain-black-pekoe-tea-1-gallon tropical-green-iced-tea-1-gallon-box-of-50 tropical-green-iced-tea-3-gallon-box-of-24", "", "english breakfast"],
  ["two cases of filtro classico and a bag of jamaican blue mountain pls", "lavazza-filtro-classico jamaican-blue-mountain", "", ""],
  ["Buenas! 3 bags cotton candy, 1 bag vanilla bean, pickup thursday", "cotton-candy vanilla-bean", "", ""],
  ["whats the difference between puremade and the regular torani vanilla", "puremade-vanilla-syrup", "puremade-zero-sugar-vanilla-syrup sugar-free-vanilla-syrup", ""],
  ["peanut butter powder 2 jars and chocolate whey", "pb2-original-powdered-peanut-butter chocolate-whey-protein", "", ""],
  ["pure arabica dark roast", "french-roast-dark-italian", "", ""],
  ["do you have lychee or watermelon syrup", "watermelon", "", "lychee"],
  ["robot coupe and wilbur curtis parts list", "", "", "robot-coupe wilbur-curtis"],
  ["jasmine tea 2 boxes, chamomile 1 box, tropical green iced tea 1 gallon", "organic-spring-jasmine chamomile-citrus tropical-green-iced-tea-1-gallon-box-of-50", "", ""],
  ["zero sugar caramel and hazelnut, 6 each", "puremade-zero-sugar-caramel-syrup puremade-zero-sugar-hazelnut-syrup", "sugar-free-caramel-syrup sugar-free-hazelnut-syrup", ""],
  ["hot cocoa for the school fundraiser, maybe 4 bags", "hot-cocoa", "belgian-hot-chocolate", ""],
  ["coeliac guest, is the red velvet ok", "", "", "celiac"],
  ["tapioca pearls and 2 bags taro", "taro", "", "tapioca"],
  ["1 cs 100% crushed strawberry banana 1 cs 100% crushed mango", "100-crushed-strawberry-banana 100-crushed-mango", "", ""],
  ["our cafe is out of lids and java chip", "java-chip", "", "lids"],
  ["mojito mint 1, macadamia 1, creme de banana 1", "mojito-mint-syrup macadamia-nut-syrup creme-de-banana-syrup", "", ""],
];

/** 19. Every maker they name. */
const MAKERS: [q: string, ids: string][] = [
  ["quote on a turbo chef oven and turbo air fridge", "turbo-air turbo-chef"], ["turbo chef oven and turbo air freezer quote", "turbo-air turbo-chef"], ["turbo air fridge and rancilio espresso machine quote", "rancilio turbo-air"], ["fix our rancilio and egro", "egro rancilio"], ["curtis brewer and robot coupe blender", "robot-coupe wilbur-curtis"],
  ["parts for wilbur curtis and rancilio", "rancilio wilbur-curtis"], ["service for egro, rancilio and turbo chef", "egro rancilio turbo-chef"], ["rancilio or egro?", "egro rancilio"], ["turbo chef oven and an air fryer", "turbo-chef"], ["turbo air", "turbo-air"], ["rancilio not working", "rancilio"],
];

const ids = (list: Product[]) => list.map((p) => p.id).sort().join(" ");
const same = (got: Product[], want: string | number) => (typeof want === "number" ? got.length === want : ids(got) === [...want.split(" ")].sort().join(" "));
const SYRUPS = ["vanilla", "caramel", "hazelnut", "mango", "strawberry", "banana", "pineapple", "coconut", "chocolate", "cinnamon", "cocoa", "citrus", "coffee", "raspberry", "macadamia", "butterscotch", "bergamot", "black tea"];

/** What the last check takes away by itself, whatever the search made of the words. */
const LAST: [q: string, gone: string][] = [
  ["tea, no medium caffeine", "organic-breakfast organic-earl-grey"],
  ["tea, no low caffeine", "green-tea-tropical organic-spring-jasmine"],
  ["not the 1 gallon size", "plain-black-pekoe-tea-1-gallon shangri-la-tropical-passion-iced-tea-1-gallon-box-of-20 tropical-green-iced-tea-1-gallon-box-of-50"],
  ["taro and thai tea, no 5 lb bags", "colombian-supremo decaf-colombian-supremo french-roast-dark-italian"],
  ["powder, no beans", "lavazza-dek-decaf-espresso lavazza-filtro-classico lavazza-gran-espresso lavazza-super-crema vanilla-bean"],
  ["taro fresh, never frozen", ""],
  ["taro, no lids", ""],
];

export function round16(note: Fail): void {
  for (const [q, gone] of LAST) {
    const out = ids(PRODUCTS.filter((p) => refuses(q, p)));
    if (out !== gone) note(q, `is checked last and loses ${out || "nothing"}, not ${gone || "nothing"}`);
  }
  const names = PRODUCTS.map((p) => [p, plain(p.name).toLowerCase()] as const);
  for (const [see, ...said] of ROUND_16)
    for (const q of said) {
      const found = find(q);
      if (found.unsure) note(q, `is held back over ${found.unsure.join()}`);
      if (see.items !== undefined && !same(found.items, see.items)) note(q, `lists ${ids(found.items) || "nothing"}, not ${see.items || "nothing"}`);
      if (see.related !== undefined && !same(found.related, see.related)) note(q, `puts ${ids(found.related) || "nothing"} after it, not ${see.related || "nothing"}`);
      for (const p of listed(found)) if (see.never?.test(p.id)) note(q, `lists ${p.id}`);
      if (see.heading !== undefined && (typeof see.heading === "string" ? (found.heading ?? "") !== see.heading : !see.heading.test(found.heading ?? ""))) note(q, `is told “${found.heading ?? "nothing"}”`);
      if (see.note !== undefined && !found.notes?.includes(see.note)) note(q, `adds “${found.notes?.join(" / ") ?? "nothing"}”, not “${see.note}”`);
      if (see.left !== undefined && (found.left ?? []).join("|") !== see.left) note(q, `says it left out ${found.left?.join("|") || "nothing"}`);
      if (see.asks !== undefined && (found.described ?? []).map(([p]) => p.id).sort().join(" ") !== see.asks) note(q, `has a way to ask about ${(found.described ?? []).map(([p]) => p.id).join(" ") || "nothing"}`);
    }
  for (const [q, makers] of MAKERS) {
    const to = find(q).leads.flatMap((lead) => lead.to?.split("#")[1] ?? []).sort().join(" ");
    if (to !== makers) note(q, `leads to ${to || "nobody"}, not ${makers}`);
  }

  for (const [q, must, may, said] of FRESH_16) {
    const found = find(q);
    const got = found.items.map((p) => p.id);
    for (const id of must.split(" ").filter(Boolean)) if (!got.includes(id)) note(q, `is missing ${id}`);
    for (const id of got) if (!`${must} ${may}`.split(" ").includes(id)) note(q, `lists ${id}`);
    const all = [told(found), ...(found.described ?? []).map(([, line]) => line), ...found.leads.map((lead) => lead.to ?? "")].join(" ").toLowerCase();
    for (const word of said.startsWith("robot-coupe ") ? said.split(" ") : [said]) if (!all.includes(word)) note(q, `says nothing about ${word}`);
    if (found.unsure || (must && found.heading)) note(q, `isn't read as an order: ${found.unsure?.join() ?? found.heading}`);
  }

  // Two items at a time, along the list: one wanted and one not, however it's put.
  const pair = (i: number) => [names[i]![1], names[(i * 17 + 23) % names.length]![1]] as const;
  const APART = ["cancel A. keep B", "A, no longer needed. 5 cs B", "A not needed. 5 cs B", "5 cs B. A later", "5 cs B, A next week", "we got A last week so this week only B", "got A, wanted B", "you sent A, we ordered B", "yes to B, no to A", "switch from A to B", "send B. not the A one", "last time A, this time B", "last week 2 cs A, this week 3 cs B", "A last time, B this time", "do not include A with my B", "the customers dont like A, send B", "nobody buys A, send B", "B exclude A", "2 cs B. no A", "I need B. Please leave out A", "B. skip the A", "A(no) B(yes)", "A: no B: yes", "A=no B=yes", "A no B yes", "minus A: 2 cs B", "w/o A: B 2", "B instead of A", "instead of A, B", "swap A for B", "replace A with B", "no A, B instead", "A is too expensive, B instead", "get rid of the A, add B", "never mind the A, B please", "2 cs B, never mind the A"];
  const PLAIN = ["2 cs B before Friday", "2 cs B, call before delivery - ask for Joe", "5 cs B. Invoice to Joe's Diner", "im a private chef need 2 B", "circle k tamuning B 2 cs", "B deliver to Pay-Less Maite", "no pizzas just B", "3 cs B for Friday. Call Mike.", "2 cs B, no substitutes"];
  names.forEach((_, i) => {
    const [a, b] = pair(i);
    const [mine, other] = [find(b), find(a)];
    if ([...mine.items, ...mine.related].some((p) => other.items.includes(p)) || other.related.some((p) => mine.items.includes(p))) return;
    const top = mine.items[0]!;
    for (const way of [APART[i % APART.length]!, APART[(i * 4 + 7) % APART.length]!, PLAIN[i % PLAIN.length]!]) {
      const q = way.replace(/\bA\b/, a).replace(/\bB\b/, b);
      const found = find(q);
      if (found.unsure || !found.items.includes(top)) note(q, `doesn't list ${top.id}`);
      for (const p of listed(found)) if (way.includes("A") && other.items.includes(p)) note(q, `lists ${p.id}`);
      if (/substitutes/.test(way) && found.related.length > 0) note(q, `suggests ${ids(found.related)}`);
    }
    for (const q of [`don't swap ${a} for ${b}`, `you sent ${b} instead of ${a}`]) {
      const found = find(q);
      if (!found.unsure && found.items.length + found.related.length > 0) note(q, `lists ${ids([...found.items, ...found.related])}`);
    }
  });

  // Every item, asked for without each of these, five ways. What its page prints decides, read here and not taken from the search.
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
  const NOT = ["no lids", "no straws", "no napkins", "no shopping bags", "without lids", "no ice", "no lids or straws", "no straws needed", "don't need lids", "no cups"];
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
