import { askMaker, askProduct, askThis, ANOTHER, LABEL, makerId, messageFor, NEEDS, type Ask } from "./ask";
import { MACHINE_BRANDS, PARTNERS, PRODUCTS, type Product } from "./data";
import { EVERYDAY } from "./everyday";
import { find, respelled } from "./find";
import { INGREDIENTS, MENTIONS } from "./ingredients";
import { askPrint, PRINTABLE } from "./print";
import { FRESH_11, mayStay, ROUND_11, round11 } from "./find.round11";
import { FRESH_12, ROUND_12, round12 } from "./find.round12";
import { FRESH_13, ROUND_13, round13 } from "./find.round13";
import { FRESH_14, ROUND_14, round14 } from "./find.round14";
import { FRESH_16, ROUND_16, round16 } from "./find.round16";
import { ROUND_17, round17 } from "./find.round17";
import { JUST, LONG as LONG_18, round18, SAME_AS, TOLD } from "./find.round18";
import { round19 } from "./find.round19";
import { FRESH_15, ROUND_15, round15 } from "./find.round15";
import kitCheck from "../../../scripts/plain-check.mjs?raw";

/**
 * What the search must find. The message it writes is always what they typed. Run with `npm run test:archway`.
 * Counts come from the business's own product pages, read 2026-12-26.
 */
interface Case {
  /** What they type. */
  q: string;
  /** How many items really are that. */
  n: number;
  /** Ids that must be among them. */
  has?: string[];
  /** Ids that must be under Related, or how many there are. */
  near?: string[] | number;
  /** Where the first link goes, without the search it carries along. */
  to?: string;
  /** The machine maker whose row it opens at, or "" for the machines page with none picked. */
  maker?: string;
  /** The item at the top. */
  first?: string;
  /** How many places to go. */
  lines?: number;
}

const c = (q: string, n: number, rest: Omit<Case, "q" | "n"> = {}): Case => ({ q, n, ...rest });

const LOTUS = ["mango-passion-lotus-fruit-fusion-concentrate", "strawberry-lotus-fruit-fusion-concentrate"];
const LAVAZZA = ["lavazza-dek-decaf-espresso", "lavazza-gran-espresso", "lavazza-filtro-classico", "lavazza-super-crema"];
const MATCHA = ["green-tea-matcha", "aiya-matcha-zen-cafe-blend"];
const CAPPUCCINE = ["extreme-toffee-coffee", "tart-culture", "red-velvet", "toasted-pistachio"];

/** Every search named in the round 4 reviews. */
const REVIEWS: Case[] = [
  // Spacing, plurals, units and spelling
  c("ice tea", 7), c("iced teas", 7), c("iced tea", 7), c("454g", 1, { has: ["pb2-original-powdered-peanut-butter"] }), c("454 g", 1), c("PB2 454g", 1),
  c("pure made", 12), c("puremade", 12), c("teazone", 0), c("teazone syrup", 0),
  c("macha", 2, { has: MATCHA }), c("6-8 oz", 2, { has: ["japanese-sencha-tea-box-of-50", "english-breakfast"] }), c("6–8 oz", 2), c("6–\u20608 oz", 2), c("3-gallon", 3), c("3‑gallon", 3),
  c("lavaza", 4), c("hazlenut", 4, { near: 0 }), c("expresso", 3), c("carmel", 6, { near: 0 }), c("rasberry", 3, { near: 0 }), c("cappucine", 4, { has: CAPPUCCINE }), c("cappucino", 0, { near: CAPPUCCINE }), c("cappuccino", 0, { near: [...CAPPUCCINE, "lavazza-super-crema"] }),
  // Bags, beans, roasts
  c("3 lb bag", 7, { has: ["taro", "green-tea-matcha"], near: CAPPUCCINE }), c("3.5 lb bag", 0, { near: ["hot-cocoa"] }), c("4 lb bag", 0, { near: ["tiger-spice-chai"] }), c("5 lb bag", 4), c("5lb", 4), c("50 lb", 0),
  c("whole bean", 10, { has: LAVAZZA }), c("whole beans", 10, { has: LAVAZZA }), c("lavazza whole bean", 4), c("arabica", 5, { near: ["lavazza-dek-decaf-espresso"] }), c("arabica coffee", 5, { has: ["kona-fancy"] }), c("medium roast", 4, { has: ["kona-fancy"] }), c("dark roast", 2),
  c("green tea", 7, { has: ["organic-spring-jasmine"] }), c("black tea", 8),
  // Diet
  c("vegan", 2, { has: LOTUS }), c("gluten free", 9, { has: LOTUS }), c("caffeine free", 4), c("halal", 0), c("halal syrup", 0),
  // Kinds
  c("syrups", 28, { near: 3 }), c("syrup", 28, { near: 3 }), c("caramel syrup", 3, { near: 1 }), c("chocolate syrup", 0, { near: ["puremade-dark-chocolate-sauce", "puremade-white-chocolate-sauce"] }),
  c("smoothies", 5, { near: ["vanilla-whey-protein", "cafe-caramel-latte"] }), c("coffees", 10, { near: 6 }), c("teas", 15, { near: 4 }), c("energy drink", 0, { near: LOTUS }), c("sauce", 3),
  // Prices
  c("Matcha price", 2), c("how much is taro", 1), c("torani price", 31), c("price", 0),
  // Machines
  c("Rancilio parts", 0, { maker: "rancilio" }),
  c("Egro service", 0, { maker: "egro" }),
  c("espresso machine repair", 0, { maker: "" }),
  c("grinder", 0), c("ice machine", 0), c("blender", 0), c("vitamix", 0), c("bunn", 0),
  c("rancilio", 0, { to: "/archway/machines#rancilio" }),
  // Cups and supplies keep the brand, the size and the thing
  c("Karat cups", 0), c("Karat", 0), c("Tea Zone boba", 0), c("16 oz cups", 0), c("24 oz cold cups", 0),
  c("cups and lids", 0), c("8oz hot cups with lids", 0), c("black label 5lb", 1, { has: ["black-label"] }),
  c("boba", 0), c("straws", 0), c("lids", 0), c("K-Cups", 0), c("water filter", 0), c("cup sealer", 0), c("cup carrier", 0),
  // Delivery and business
  c("delivery to Saipan", 0), c("palau delivery", 0), c("saipan", 0), c("delivery", 0),
  c("wholesale", 0), c("training", 0), c("jobs", 0), c("hours", 0, { to: "/archway/contact" }),
  // Nothing to read
  c("☕", 0), c("???", 0), c("---", 0), c("   ", 84), c("", 84),
  // Another item than the one asked for
  c("sugar free mango", 0, { near: 0 }), c("decaf tea", 0, { near: ["chamomile-citrus", "wild-berry-hibiscus"] }),
  c("ube", 0), c("lavender syrup", 0, { near: 0 }), c("pumpkin spice", 0),
  // Unchanged from round 4
  c("3 gallon", 3), c("1 gallon", 3), c("1.5 gallon", 1), c("matcha", 2), c("decaf", 2), c("earl gray", 1), c("sugar free", 7), c("zero sugar", 3), c("dr smoothie", 6), c("dr. smoothie", 6), c("creme", 11), c("whole bean espresso", 3), c("big train", 6), c("hot chocolate", 2), c("peanutbutter", 1),
];

/** Sizes, amounts and whole sentences, as a café would write them. */
const SENTENCES: Case[] = [
  c("1 case of taro", 1), c("2 cases vanilla syrup", 3, { near: 0 }), c("24 bottles of vanilla syrup", 3, { near: 0 }), c("12 pack", 1), c("box of 50", 4), c("50 ct", 4), c("a dozen strawberry syrup", 2), c("six per case", 7),
  c("matcha 5 lb", 0, { near: MATCHA }), c("16 oz matcha", 0, { near: MATCHA }), c("lavazza 1 kg", 0, { near: LAVAZZA }), c("vanilla syrup 750ml", 0, { near: 3 }),
  c("two pound taro", 0, { near: ["taro"] }), c("5 pound colombian", 2, { near: 0 }), c("half gallon", 2), c("1/2 gallon", 2),
  c("do you have treet?", 0), c("need rice by Friday", 0), c("do you carry oat milk?", 0), c("i'm looking for vanilla syrup", 3, { near: 0 }), c("what coffees do you have?", 10),
  c("taro, matcha", 3), c("taro and rice", 1), c("taro, straws", 1), c("can you fix my grinder?", 0), c("is taro gluten free?", 0, { near: 0 }),
  c("do you deliver to Dededo?", 0), c("where are you located?", 0, { to: "/archway/contact" }), c("what do you have?", 84),
];

/** Forty searches tried after the rest passed. The first three were wrong the first time. */
const LATER: Case[] = [
  c("what's the price of lavazza super crema", 1), c("vanilla and caramel syrup", 6, { near: 1 }), c("hello", 0),
  c("hazelnut syrup sugar-free", 2), c("colombian coffee 5lb", 2, { near: 0 }), c("blue berry syrup", 1), c("matcha powder 1kg", 1), c("earl grey tea bags", 0, { near: ["organic-earl-grey"] }), c("frozen bean", 4), c("david rio chai", 1), c("harney", 5), c("white peach", 1),
  c("peach tea", 0, { near: ["peach-syrup"] }), c("jasmine green tea", 1), c("vegan smoothie", 2), c("dairy free creamer", 0), c("espresso pods", 0), c("12oz cold cups with dome lids", 0), c("paper straws", 0),
  c("turbo chef service", 0, { maker: "turbo-chef" }), c("wilbur curtis brewer parts", 0, { maker: "wilbur-curtis" }), c("coffee grinder repair", 0), c("robot coupe blade", 0, { maker: "robot-coupe" }),
  c("how much does delivery cost to tinian?", 0), c("do you ship to palau", 0), c("cost of 16oz cups", 0), c("custom napkins", 0, { to: "/archway/printing" }),
  c("strawberry bannana", 1), c("kona cofee", 1), c("chamomille", 1), c("monster energy", 0), c("red velvet cake", 0), c("loose tea", 0), c("tea bags 50", 2), c("gluten-free chai", 0, { near: 0 }), c("refund policy", 0),
  c("can I visit your showroom?", 0), c("ceremonial matcha", 0, { near: MATCHA }), c("cinnamon powder", 0), c("3lb whey", 2),
  // A second forty, of which these four were wrong the first time
  c("machine installation", 0), c("minimum order for delivery", 0), c("mango and strawberry puree", 3), c("hot cups 12 oz 1000 count", 0),
  c("deliver to philippines", 0), c("italian espresso", 0, { near: ["lavazza-gran-espresso"] }), c("cold brew coffee", 0, { near: 10 }), c("service my turbo air fridge", 0, { maker: "turbo-air" }), c("50 bags english breakfast", 1), c("black coffee", 1),
];

const SUGAR_FREE = PRODUCTS.filter((p) => p.group === "Sugar Free Syrups" || p.group === "Puremade Zero Sugar").map((p) => p.id);

/** Every search named in the round 5 reviews. Whole questions go in as they were typed. */
const ROUND_5: Case[] = [
  // Something's wrong with a machine
  c("our espresso machine is not heating up", 0, { maker: "" }), c("coffee machine won't turn on", 0, { maker: "" }),
  c("our grinder is making a loud noise", 0, { maker: "" }), c("need someone to look at my espresso machine", 0, { maker: "" }),
  c("freezer stopped working", 0, { maker: "", lines: 2 }), c("steam wand clogged", 0, { maker: "" }), c("ice machine leaking", 0, { maker: "" }),
  c("our blender is down", 0, { maker: "" }), c("error on the coffee machine", 0, { maker: "" }), c("someone to fix our grinder", 0, { maker: "" }),
  c("turbo air freezer not cooling", 0, { maker: "turbo-air", to: "/archway/machines#turbo-air" }),
  c("my rancilio is leaking", 0, { maker: "rancilio" }), c("my blender is not working", 0),
  c("emergency repair", 0, { maker: "" }), c("preventive maintenance", 0, { maker: "" }),
  c("who can repair a La Marzocco in Tumon?", 0, { maker: "" }), c("do you install machines in Saipan", 0),
  c("robot coup blade", 0, { maker: "robot-coupe" }), c("robot coup", 0, { to: "/archway/machines#robot-coupe" }), c("need a new gasket for Rancilio", 0, { maker: "rancilio" }),
  c("do you service espresso machines", 0), c("Can you repair a La Marzocco espresso machine?", 0),
  c("Do you have a service technician in Saipan?", 0), c("can you fix my rancilio", 0, { maker: "rancilio" }),
  c("machine parts", 0),
  // Finding what's there
  c("3 cases of 100% crushed strawberry", 2, { first: "100-crushed-strawberry" }), c("3 cases of 100% crushed mango", 1, { first: "100-crushed-mango" }), c("100 percent crushed mango", 1),
  c("sugar-free syrup for diabetics", 0, { near: SUGAR_FREE }), c("for diabetics", 0, { near: SUGAR_FREE }),
  c("do you sell anything without caffeine", 4), c("no caffeine", 4), c("What's the best coffee for a hotel breakfast buffet?", 10),
  c("drip coffee", 1, { has: ["lavazza-filtro-classico"] }), c("drip", 1, { has: ["lavazza-filtro-classico"] }), c("chai tea latte", 1, { has: ["tiger-spice-chai"] }), c("cookies and cream frappe", 0, { near: 0 }),
  c("how much is a case of torani vanilla syrup", 3, { near: 0 }),
  c("ground coffee for drip machine", 6, { has: ["black-label", "kona-fancy"] }), c("capuccino", 0, { near: CAPPUCCINE }),
  c("6 bags per case", 2, { near: ["lavazza-filtro-classico"] }),
  // The need goes with the item
  c("Is the taro powder dairy free?", 0, { near: 0 }), c("is thai tea dairy free", 0, { near: 0 }), c("dairy free", 0), c("kosher", 0),
  // Places, hours, printing and whole questions
  c("Marshall Islands", 0), c("Are orders over $50 free to Saipan?", 0, { lines: 2 }),
  c("do you deliver to Honolulu free", 0), c("how much for free delivery", 0),
  c("are you open during lunch", 0, { to: "/archway/contact", lines: 2 }), c("noon", 0, { to: "/archway/contact" }), c("12pm", 0, { to: "/archway/contact" }), c("weekend", 0, { to: "/archway/contact" }), c("are you open on saturday", 0, { to: "/archway/contact" }),
  c("do you print custom cups", 0, { to: "/archway/printing", lines: 2 }), c("how do i order wholesale", 0),
  c("do you sell oat milk", 0), c("do you have oat milk or almond milk", 0),
  c("can you get lavender syrup", 0), c("do you carry monin syrup", 0), c("kirkland", 0),
  // Tried while fixing those
  c("we need 3 cases of taro by friday", 1), c("can I get 2 cases of super crema delivered to Saipan", 1), c("vanilla syrup for diabetics", 0, { near: 2 }),
  c("curtis brewer not brewing", 0, { maker: "wilbur-curtis" }), c("used espresso machine", 0), c("do you rent espresso machines", 0), c("do you have a discount for bulk orders", 0),
  c("beans for espresso machine", 3), c("cups for iced coffee", 0), c("creamer for coffee", 0, { near: 0 }), c("opening a new cafe need supplies", 0), c("water leaking from the machine", 0, { maker: "" }),
];

/** Sixty tried after all of that passed. 45 found the right thing the first time; no message lost a word. */
const FRESH: Case[] = [
  c("hi do u guys carry taro powder", 1, { first: "taro" }), c("need 5 cases vanilla syrup asap", 3, { near: 0 }), c("price list pls", 0), c("whats ur cheapest coffee", 10), c("caramel sauce 4 gallons", 0, { near: ["puremade-caramel-sauce"] }),
  c("matcha for 40 people event saturday", 2), c("do you have smaller bags of lavazza", 3, { near: 1 }), c("sugar free vanilla or caramel", 4, { near: 0 }), c("oat milk by the case", 0, { near: 0 }), c("is the peanut butter powder vegan", 0, { near: 0 }),
  c("our rancilio wont steam", 0, { maker: "rancilio" }), c("coffee machine making weird noise since yesterday", 0, { maker: "" }), c("egro touch screen dead", 0, { maker: "egro" }), c("need blade for robot coupe r2", 0, { maker: "robot-coupe" }), c("how much to rent an espresso machine", 0),
  c("turbo chef oven price", 0, { maker: "turbo-chef" }), c("can someone come clean our espresso machine every month", 0), c("ice machine for small cafe", 0), c("used grinder", 0), c("water filter for wilbur curtis brewer", 0, { maker: "wilbur-curtis" }),
  c("can you print our logo on 500 cups", 0, { to: "/archway/printing" }), c("napkins with our name", 0, { to: "/archway/printing" }), c("how long for printed cups", 0, { to: "/archway/printing" }), c("12 oz paper cups 2 cases", 0), c("boba straws", 0),
  c("free delivery to yigo?", 0, { lines: 2 }), c("do you ship to rota on fridays", 0), c("deliver to our hotel in tumon", 0), c("minimum for delivery", 0), c("can i pick up today", 0),
  c("what time do you close", 0, { to: "/archway/contact" }), c("are you open labor day", 0, { to: "/archway/contact" }), c("where is your store", 0, { to: "/archway/contact" }), c("open an account for my restaurant", 0), c("do you take credit card", 0),
  c("mango puree no sugar added", 0, { near: 0 }), c("nut free syrup", 0), c("is matcha caffeine free", 0, { near: 0 }), c("dairy free frappe powder", 0), c("halal certified syrups", 0),
  c("earl gray 2 boxes", 1), c("iced tea 3 gallon 4 boxes", 3), c("jasmine", 1), c("hibiscus tea", 1), c("breakfast tea for 100 rooms", 2),
  c("whole bean decaf 5lb", 1), c("kona coffe ground", 1), c("strongest coffee you have", 1, { first: "black-label" }), c("espresso beans not dark", 0, { near: 0 }), c("super crema x3", 1),
  c("coconut", 2), c("blueberry smoothie", 0), c("strawberry banana smoothie mix", 1), c("mint syrup", 1), c("white choc sauce", 1),
  c("chocolate protein", 1), c("honeydew powder 2 bags", 1), c("pistachio not cappuccino", 0, { near: 0 }), c("coffee samples before we order", 10), c("do you sell creamer or half and half", 0, { near: 0 }),
];

/** One word, a question, and days that look like sizes. */
const SHORT: Case[] = [
  c("rice", 0), c("Karat cups", 0), c("how much is taro", 1), c("need rice by Friday", 0), c("where can I park?", 0),
  // Something they can't have: never listed, and always in the message
  c("syrup w/o nuts", 22, { near: 3 }), c("syrup without coconut", 27, { near: 3 }), c("no peanut frappe powder", 0, { near: 0 }), c("allergic to coconut", 0, { near: 0 }), c("hazelnut allergy", 0, { near: 0 }), c("not coconut syrup", 27, { near: 3 }), c("coffee without chocolate", 9, { near: 1 }), c("pork free", 0, { near: 0 }), c("taro no nuts", 0, { near: 0 }), c("vanilla syrup no hazelnut", 3, { near: 0 }),
  c("taro by 1/5", 1), c("taro jan 15", 1), c("matcha by the 5th", 2), c("vanilla syrup 12/31", 3, { near: 0 }), c("1/2 gallon", 2), c("coffee by dec 20", 10),
];

/** Every search named in the round 6 reviews. */
const ROUND_6: Case[] = [
  c("2 bags of black label 5 lb ground", 1), c("2 bags of Kona Fancy ground", 1), c("2 bags of Kona Fancy whole bean", 1), c("kona fancy ground", 1), c("5 lb Black Label", 1), c("1 lb Black Label", 1), c("2 bags of 5 lb Black Label", 1), c("3 bags 5 lb Black Label ground", 1),
  c("decaf 5 lb ground", 1), c("french roast whole bean", 1), c("jamaican blue mountain ground", 1), c("2 bags ground Colombian Supremo", 2), c("2 bags whole bean Colombian Supremo", 2), c("10 bags of Lavazza Super Crema whole bean", 1),
  c("Rancilio quote 3 units", 0, { maker: "rancilio" }), c("Rancilio quote 3 units by May 6", 0, { maker: "rancilio" }), c("2 boxes Karat", 0), c("3 cases Tea Zone", 0),
  c("2 bags of Super Crema and 10 boxes of green tea", 8, { has: ["lavazza-super-crema", "japanese-sencha-tea-box-of-50"] }),
  c("a couple of cases of super crema", 1, { has: ["lavazza-super-crema"] }), c("couple cases of vanilla syrup", 3, { near: 0 }), c("can I get a couple bags of kona", 2), c("how many servings per bag of taro", 1, { has: ["taro"] }),
  c("Do you have taro?", 1), c("toranni vanila", 3, { near: 0 }), c("3 cases of 5 lb Colombian Supremo", 2, { first: "colombian-supremo" }),
  c("machta", 2, { has: MATCHA }), c("machaa", 2, { has: MATCHA }), c("tapoica", 0, { near: 0 }), c("sugar free chocolate", 0), c("2x caramel syrup", 3, { first: "caramel-syrup" }),
  c("milk White Chocolate Sauce", 0, { near: ["puremade-white-chocolate-sauce"] }), c("dairy free White Chocolate Sauce", 0, { near: 0 }), c("dairy free Caramel Sauce", 0, { near: 0 }),
  c("dairy free Thai Tea", 0, { near: 0 }), c("dairy free Java Chip", 0, { near: 0 }), c("does thai tea contain milk?", 0, { near: ["thai-tea"] }),
  c("2 cases of taro and 3 bags of matcha by 1/15", 3), c("2 cases taro and 4 bottles Torani caramel by Feb 1", 5), c("My Rancilio is broken, can you fix it by Friday?", 0, { maker: "rancilio" }), c("Is Thai tea dairy-free? My customer has a milk allergy.", 0, { near: 0 }),
  c("5-lb coffee", 4), c("Rancilio leaking steam", 0, { maker: "rancilio" }), c("Can we get 4 cases of Frozen Bean Taro delivered by Thursday?", 1), c("Do you deliver 5 cases of taro to Saipan by next Friday?", 1), c("12 bottles Torani vanilla and 3 cases Lavazza Gran Espresso", 4),
  c("oat milk", 0), c("dairy free", 0), c("lactose free", 1), c("toranni", 31), c("strowberry", 5), c("taroo", 1), c("rancillio", 0), c("2 boxes tropical passion 3-gallon", 1),
  // What they ruled out is never the answer
  c("coffee, no Lavazza", 6, { first: "black-label" }), c("all coffee except decaf", 8), c("caramel but not the syrup", 3), c("not Torani", 0, { near: 0 }), c("colombian not decaf", 1, { near: 0 }), c("vanilla syrup not sugar free", 1, { near: 0 }),
  // Amounts we don't touch
  c("5-6 cases of taro", 1), c("5 or 6 cases of taro", 1), c("2 1/2 cases taro", 1), c("1/2 case taro", 1), c("taro 3 cases @ $20", 1), c("a case of taro", 1), c("vanilla, vanilla bean", 5), c("taro matcha vanilla", 8),
];

/** Sixty more, tried after all of that passed. 49 were right the first time; none lost a word. */
const FRESH_7: Case[] = [
  c("couple jugs of lotus", 2), c("need a few bags of thai tea by monday", 1), c("gran espresso 6 per case how much", 1), c("do u have decaf in whole bean", 2), c("1 lb kona whole bean", 1), c("black label 1lb whole bean 4 bags", 1), c("half a case of java chip", 1), c("dozen bottles hazelnut syrup", 4), c("10-12 bags of taro a month", 1),
  c("peanut butter powder 16 oz", 1), c("torani pumps", 0, { near: 0 }), c("syrup pumps for 1 gallon jugs", 0, { near: 0 }), c("vanilla frappe", 1), c("vanilla frappe powder not sugar free", 1), c("chai for hotel buffet, 200 guests", 1), c("can you match $18 on super crema", 1, { near: 0 }), c("hot choclate mix", 2), c("bluberry syrup", 1), c("passionfruit syrup", 1),
  c("green tea no matcha", 5), c("what size bags does the colombian come in", 2), c("is the kona 100% kona", 0, { near: 1 }), c("iced tea for a wedding on jan 30", 7), c("english breakfast 3 boxes and earl grey 2 boxes", 2), c("sencha", 1), c("strawberry puree or syrup", 4), c("strawberry purée", 2), c("lotus energy strawberry 2 jugs", 1),
  c("dr smothie mango", 1), c("harney and sons tea", 5), c("where do your beans come from", 10), c("do your frappe powders have caffeine", 0), c("sugar free syrups that arent torani", 0, { near: 0 }), c("soy milk", 0, { near: 0 }), c("does the peanut butter have peanuts", 0), c("nut free frappes for a school", 0),
  c("cups with lids 16oz 1000", 0), c("karat 16oz cups 2 cases", 0), c("print our logo on 12 oz hot cups", 0, { to: "/archway/printing" }), c("napkin printing minimum", 0, { to: "/archway/printing" }), c("tea zone tapioca 6 bags", 0),
  c("rancillio classe 5 steam wand", 0, { maker: "rancilio" }), c("wilbur curtis g3 brewer leaking from bottom", 0, { maker: "wilbur-curtis" }), c("egro machine price", 0, { maker: "egro" }), c("our turbo chef says error f3", 0, { maker: "turbo-chef" }), c("robot coupe bowl for r2n", 0, { maker: "robot-coupe" }),
  c("do you service machines you didnt sell", 0, { maker: "" }), c("machine rental for event", 0), c("free delivery to dededo", 0, { lines: 2, to: "/archway/contact" }), c("deliver to agat on saturday", 0, { lines: 2, to: "/archway/contact" }), c("ship 4 cases to rota", 0, { lines: 2 }), c("are you open christmas eve", 0, { to: "/archway/contact" }),
  c("can i come by at 12:30", 0, { to: "/archway/contact" }), c("do you have a store", 0, { to: "/archway/contact" }), c("how to become a wholesale customer", 0), c("invoice from last month", 0), c("out of red velvet, need 2 more", 1), c("same order as last time", 0), c("whats new", 0), c("caramel macchiato stuff", 0),
];

/** Every search named in the round 7 reviews. */
const ROUND_8: Case[] = [
  // "Sugar free" covers every flavor after it
  c("sugar free vanilla & hazelnut", 4, { near: 0 }), c("sugar free vanilla & sugar free hazelnut", 4, { near: 0 }), c("sugar free chai", 0, { near: 0 }), c("sugar free vanilla & chai", 2, { near: 0 }), c("2 cases sugar free vanilla, 3 cases taro", 3, { has: ["taro"] }), c("vanilla & hazelnut sugar free", 4, { near: 0 }),
  // Things the business does sell, and doesn't list
  c("cups", 0, { to: "/archway/printing", lines: 1 }), c("napkins", 0, { to: "/archway/printing", lines: 2 }), c("tumbler", 0, { to: "/archway/printing", lines: 2 }), c("java jacket", 0, { to: "/archway/printing" }), c("java jackets", 0, { to: "/archway/printing" }), c("packaging", 0, { to: "/archway/printing" }), c("print logo on cups", 0, { to: "/archway/printing" }),
  c("Karat", 0), c("Tea Zone", 0), c("Ramar", 0), c("KAV", 0),
  // Everything with the word in its name
  c("vanilla", 5, { near: 0, first: "vanilla-bean" }), c("vanilla syrup", 3, { near: 0 }), c("hazelnut", 4, { near: 0 }), c("caramel", 6), c("nuts", 7, { has: ["toasted-pistachio", "pb2-original-powdered-peanut-butter", "macadamia-nut-syrup"] }),
  c("horchata", 0, { near: 0 }), c("crème brûlée", 0, { near: 0 }), c("lychee", 0, { near: 0 }), c("horchata syrup", 0, { near: 0 }),
  // Allergies
  c("coconut allergy Thai tea", 0, { near: 0 }), c("nut allergy java chip", 0, { near: 0 }), c("does the taro have milk", 0, { near: ["taro"] }), c("nut free", 0, { near: 0 }), c("peanut allergy", 0, { near: 0 }), c("keep the dairy out", 0, { near: 0 }), c("nothing with dairy", 0, { near: 0 }), c("nothing with nuts", 0, { near: 0 }), c("leave out the taro", 0, { near: 0 }),
  c("omit Torani", 0, { near: 0 }), c("avoid Torani vanilla", 0, { near: 0 }), c("Torani-free vanilla", 2),
  c("sick of lavazza", 0, { near: 0 }), c("not a fan of torani", 0, { near: 0 }), c("coffee, I don’t want Lavazza", 6), c("my wife hates coconut, any syrup", 27, { near: 3 }), c("coconut sensitivity frappe", 0, { near: 0 }), c("the", 0, { near: 0 }), c("hello", 0, { near: 0 }),
  c("strwberry", 5), c("robot coup", 0, { to: "/archway/machines#robot-coupe" }), c("46oz", 3),
  // The words go along to the page
  c("delivery to Saipan by Friday", 0, { to: "/archway/contact", lines: 2 }), c("delivery over $50 Guam", 0, { to: "/archway/contact", lines: 2 }),
  // A whole order
  c("5 cases taro 2 cases romaine", 1), c("taro\nmatcha\n3 cases eggs", 3), c("6 honeydew, 6 taro, 6 coconut", 4), c("5 cases vanilla, 2 cases vanilla bean", 5),
];

/** Sixty more. 51 were right the first time, before anything was changed for them; none lost a word. */
const FRESH_8: Case[] = [
  c("3 cs super crema, 2 cs gran espresso, 1 cs dek", 3), c("need 4 btls vanilla & 4 btls hazelnut for monday", 9), c("2 jugs strawberry lotus and 100 napkins", 1, { to: "/archway/printing" }), c("taro x2, thai tea x1, matcha x1", 4), c("whole order: 6 honeydew, 6 taro, 6 coconut", 4),
  c("sugar free vanilla, caramel and hazelnut syrups", 6, { near: 0 }), c("do you carry sugar free matcha", 0, { near: 0 }), c("zero sugar white chocolate", 0, { near: 0 }), c("decaf espresso pods", 0), c("kona whole beans 5 lb", 0, { near: 2 }),
  c("biscoff syrup", 0, { near: 0 }), c("salted egg flavor", 0, { near: 0 }), c("black sesame powder", 0, { near: 0 }), c("passion fruit boba", 0), c("brown sugar syrup for boba", 1),
  c("hot cup sleeves 1000", 0, { to: "/archway/printing" }), c("custom sleeves with our logo", 0, { to: "/archway/printing" }), c("branded napkins for wedding", 0, { to: "/archway/printing" }), c("takeout boxes with logo", 0, { to: "/archway/printing" }), c("plain white paper cups 8oz", 0, { to: "/archway/printing" }), c("do you have cup carriers", 0),
  c("karat lids", 0), c("is ramar ice cream available", 0), c("kav cups", 0, { to: "/archway/printing" }), c("tea zone and karat price list", 0),
  c("my son has a coconut allergy, is the thai tea ok", 0, { near: 0 }), c("any frappe without coconut oil", 0, { near: 0 }), c("does java chip have soy", 0, { near: ["java-chip"] }), c("peanut free syrups", 0, { near: 0 }), c("milk allergy vanilla syrup", 0, { near: 0 }), c("whey protein dairy free?", 0, { near: 0 }), c("treenut allergy, what frappes are safe", 0, { near: 0 }), c("egg free hot chocolate", 0, { near: 0 }), c("avoid nuts", 0, { near: 0 }),
  c("all syrups but no torani", 0, { near: 0 }), c("skip the lavazza, just black label", 1, { has: ["black-label"] }), c("lavazza-free espresso", 0, { near: 0 }),
  c("delivery to agana heights tomorrow", 0, { to: "/archway/contact" }), c("can you ship 2 cases taro to tinian by boat", 1, { to: "/archway/contact" }), c("do you deliver to pohnpei", 0, { to: "/archway/contact" }), c("open during christmas week?", 0, { to: "/archway/contact" }), c("what time is lunch break", 0, { to: "/archway/contact" }), c("phone number", 0, { to: "/archway/contact" }),
  c("can i pay with check", 0), c("do you give samples of tea", 15), c("egro one touch cleaning tablets", 0, { maker: "egro" }), c("replacement gaskets rancilio classe 7", 0, { maker: "rancilio" }), c("espresso machine lease", 0, { maker: "" }), c("blender jar cracked", 0, { maker: "" }), c("who fixes turbo air coolers", 0, { maker: "turbo-air" }),
  c("strawbery banana puree 6 bottles", 1), c("earl gray tea bags box", 0, { near: ["organic-earl-grey"] }), c("hibiscus", 1), c("chamomile tea caffeine free", 1), c("iced tea pouches 1 gallon", 2), c("macadamia", 1), c("vanilla frape powder", 1), c("house blend coffee", 0, { near: 10 }), c("french rost", 1), c("hafa adai, do you guys have matcha for my cafe in dededo", 2),
];

/** Ways to say no, and what must not be listed for each, in any layer. */
const RULED_OUT: [q: string, never: RegExp][] = [
  ["no tarro frappe powder", /taro/], ["without vanila syrup for us", /vanilla/], ["no hazlenut or carmel syrup for me", /hazelnut|caramel.syrup/], ["2 cases syrup (no blueberry), 3 cases frappe", /blueberry/], ["sirup, no strawbery", /strawberry/],
  ["torani syrups, nix the raspberry", /raspberry/], ["everything but matcha", /matcha/], ["frappes minus the java chip", /java/], ["no toranni syrup", /syrup|sauce/], ["coffee no lavaza", /lavazza/], ["coffee, keep lavazza off it", /lavazza/], ["syrup, leave off mango", /mango/],
  ["tea, none of the harney stuff", /sencha|pekoe|english/], ["never send me red velvet frappe", /velvet/], ["coffee that isn't decaf", /decaf/], ["any syrup rather than coconut", /coconut/], ["frappe powders aside from taro", /taro/], ["pass on the peach syrup", /peach/], ["not the kona, other coffee", /kona/],
  ["teas, ditch the hibiscus", /hibiscus/], ["we banned peanut butter powder", /peanut/], ["syrups, mango is out, just berry ones", /mango/], ["hold the vanilla, frappe powder", /vanilla/], ["don't send matcha again, tea please", /matcha/], ["frappe powders, nobody here likes taro", /taro/],
  // Twenty-five more. 21 kept it off the list the first time.
  ["powders for me, no honeydew", /honeydew/], ["frappe for me, anything besides cotton candy", /cotton/], ["syrup for me but leave the watermelon", /watermelon/], ["tea or coffee, just not kona", /kona/], ["syrups, hazelnut or vanilla is fine but no macadamia or coconut", /macadamia|coconut/],
  ["frappe or smoothie, never the mango", /mango/], ["smoothie base, strawberry is ok, banana isn't", /banana/], ["5 cases syrup no pineapple, 2 cases tea no hibiscus", /pineapple|hibiscus/], ["3 cs lavazza (not the dek), 2 cs taro", /dek/], ["2 cases frappe powder minus thai tea, 1 case super crema", /thai/],
  ["white peach syrup and whatever else, no passion fruit", /passion/], ["scratch the java chip, send frappe powders", /java/], ["frappe powder, we can't do pistachio", /pistachio/], ["skip matcha for me please, other teas", /matcha/], ["teas but i cant stand earl grey", /earl/],
  ["syrup, my customers complain about mint", /mint/], ["coffee, not feeling the french roast this time", /french/], ["no more red velvet, what other frappes", /velvet/], ["powders, sin coco", /coconut/], ["we're over honeydew, other powders", /honeydew/],
  ["torani w/o the zero sugar ones", /zero-sugar|sugar-free/], ["coffee thats not colombian", /colombian/], ["hot chocolate not white chocolate", /white-chocolate/], ["whey protein but definitely not chocolate", /chocolate/], ["iced tea, exclude tropical", /tropical/],
  ["smoothie base excluding mango", /mango/], ["no thanks on the taro", /taro/], ["no nuts, no tarro", /taro|nut|pistachio/], ["syrups except raspbery or blubery", /raspberry|blueberry/], ["hold off on the java chip", /java/], ["leave the kona off", /kona/], ["caffeine free but not berry", /berry/], ["teas, we're allergic to hibiscus", /hibiscus/],
];

/** Every search named in the round 8 reviews. */
const KONA = ["kona-fancy", "kona-mocha"];
const ROUND_9: Case[] = [
  c("matcha no milk", 0, { near: 0 }), c("java chip no soy", 0, { near: 0 }), c("java chip without milk", 0, { near: 0 }), c("coconut allergy thai tea", 0, { near: 0 }), c("no dairy white chocolate", 0, { near: 0 }),
  c("we need 2 cs of ea: vanilla, caramel, mocha", 12, { near: 1 }), c("syrup, everything but fruit flavors", 11, { near: 3 }),
  c("frappe no coffee", 14, { first: "thai-tea" }), c("frappe without coffee", 14), c("frappe powder no coffee", 14), c("kids frappe, no coffee", 14), c("frappe no tea", 16), c("powder without tea", 19), c("chocolate no coffee", 5, { near: 0 }),
  c("mango no banana", 3, { near: 0 }), c("mango no pineapple", 3, { near: 0 }), c("Torani vanilla, no sugar", 2, { near: 0 }), c("3 cases mango puree + Torani vanilla, no sugar", 2, { near: 0, has: ["sugar-free-vanilla-syrup"] }), c("sugar free chai", 0, { near: 0 }),
  c("syrup but not hazelnut", 24), c("syrups except caramel", 15), c("frappe not taro", 19), c("no taro, just matcha", 2, { has: MATCHA }),
  c("SF vanilla", 2, { near: 0 }), c("sf vanilla", 2, { near: 0 }), c("s/f caramel", 2, { near: 0 }), c("torrani sugar free vanila", 2, { near: 0 }), c("vanilla syrup regular only", 1, { has: ["puremade-vanilla-syrup"], near: 0 }),
  c("vanilla or hazelnut syrup, not sugar free", 3, { has: ["puremade-vanilla-syrup", "puremade-hazelnut-syrup", "hazelnut-syrup"], near: 0 }),
  c("chamoru", 0, { near: 0 }), c("chamoro", 0, { near: 0 }), c("chamorro", 0, { near: 0 }), c("jamaican blue mt", 1, { first: "jamaican-blue-mountain" }), c("ube", 0, { near: 0 }),
  c("super crema, robot coupe service", 1, { first: "lavazza-super-crema", maker: "robot-coupe" }), c("taro, rancilio parts", 1, { first: "taro", maker: "rancilio" }),
  c("2 cases thai tea, kona, earl grey, sf vanilla, logo napkins, rancilio repair", 6, { has: ["thai-tea", ...KONA, "organic-earl-grey", "sugar-free-vanilla-syrup"], lines: 3 }),
  c("Lavaza", 4), c("5 lbs ground", 4), c("3-gallon tea", 3), c("matcha 1kg", 1), c("plain cups no printing", 0, { near: 0, lines: 0 }), c("it", 0, { near: 0 }),
];

/** Sixty more. 51 were right the first time, before anything was changed for them; none lost a word. */
const FRESH_9: Case[] = [
  c("2 cs blk label 5lb, 1 cs kona", 3, { has: ["black-label", ...KONA] }), c("puremade vanilla 4 btls", 2), c("shangri la 3 gal", 2), c("sencha 50ct", 1), c("harney hot tea sampler", 5), c("earl grey n english breakfast", 2, { near: 0 }), c("do u have the lotus energy stuff", 2, { has: LOTUS }), c("strawberry lotus for italian sodas", 1),
  c("sf hazelnut & sf caramel 2 btls each", 4, { near: 0 }), c("SF raspberry syrup for a diabetic customer", 0, { near: ["sugar-free-raspberry-syrup"] }), c("sugarfree matcha", 0, { near: 0 }), c("no sugar added puree", 0, { near: 0 }), c("decaf whole bean espresso", 1), c("jamacan blue mountain 1lb", 1), c("worlds strongest coffee", 1), c("colombian 5 lb whole bean decaf", 1),
  c("super crema and gran espresso price per case", 2), c("vanilla powder for frappes", 1), c("peanut butter powder pb2", 1), c("cocoa for hot chocolate", 1, { near: 1 }), c("toasted pistachio big bag", 1, { near: 0 }), c("brown sugar cinnamon syrup x6", 1), c("mojito mint, passion fruit, watermelon", 4), c("taro thai tea matcha and honeydew 2 each", 5, { near: 0 }),
  c("matcha & ube", 2, { has: MATCHA }), c("ube, taro, pandan", 1, { first: "taro" }), c("durian", 0, { near: 0 }), c("calamansi syrup", 0, { near: 0 }), c("guava puree", 0, { near: 0 }), c("halo halo mix", 0, { near: 0 }), c("latiya powder", 0, { near: 0 }), c("chamorro coffee", 0, { near: 10 }), c("hafa adai do you have dark choc sauce", 1),
  c("white mocha sauce", 1), c("caramel drizzle", 1, { near: 3 }), c("2 gal strawberry puree", 0, { near: 2 }), c("does tiger spice chai have caffeine", 0, { near: 1 }), c("which syrups are kosher", 0, { near: 0 }), c("is pb2 gluten free", 0, { near: 0 }), c("gluten free frappe no coffee", 3), c("caffeine free tea no citrus", 1, { first: "wild-berry-hibiscus" }), c("peanut allergy, frappe powders?", 0, { near: 0 }),
  c("no peanuts please, java chip", 0, { near: 0 }), c("vegan frappe", 0, { near: 0 }), c("soy free white chocolate sauce", 0, { near: 0 }), c("lactose free frappe", 1), c("super crema plus rancilio cleaning", 1, { maker: "rancilio" }), c("taro, thai tea, fix our grinder", 2, { maker: "" }), c("black label, 1000 cups with logo", 1, { to: "/archway/printing" }), c("2 cases vanilla syrup, delivery to saipan", 3, { to: "/archway/contact" }), c("kona and karat cups", 2, { to: "/archway/printing" }),
  c("rancilio gasket and 3 bags dek", 1, { maker: "rancilio" }), c("taro, matcha, oat milk, tapioca", 3), c("turbo air fridge repair and napkins", 0, { maker: "turbo-air" }), c("wilbur curtis filters", 0, { maker: "wilbur-curtis" }), c("egro tablets, 2 cs gran espresso", 1, { maker: "egro" }), c("closed on thanksgiving?", 0, { to: "/archway/contact" }), c("pickup at your shop today", 0), c("cups 12oz white no logo", 0, { lines: 0 }), c("coffee for church, 100 people", 10),
];

/** Every search named in Neon's round 8 review that isn't above. */
const NEON_8: Case[] = [
  c("java chip no milk", 0, { near: 0 }), c("thai tea no milk", 0, { near: 0 }), c("chocolate sauce no milk", 1, { near: 0 }), c("matcha no coconut", 1, { near: 0 }), c("protein no milk", 0, { near: 0 }),
  c("coffee without caffeine", 2, { near: 0, has: ["lavazza-dek-decaf-espresso", "decaf-colombian-supremo"] }), c("no caffeine coffee", 2, { near: 0 }), c("tea no caffeine", 2, { near: 0 }),
  c("lavazza super crema, shangri-la 3 gallon iced tea, and rancilio service", 3, { has: ["lavazza-super-crema", "shangri-la-natural-black-iced-tea-3-gallon-box-of-20", "shangri-la-tropical-passion-iced-tea-3-gallon-box-of-20"], maker: "rancilio" }),
  c("3 cases dr smoothie mango, 2 bags taro, and custom 16oz cups", 2, { has: ["100-crushed-mango", "taro"], to: "/archway/printing" }), c("2 cases lavazza super crema whole bean for Tamuning cafe, need by Friday", 1, { first: "lavazza-super-crema" }),
  c("walang gatas", 0, { near: 0 }), c("sin azucar", 7, { near: 0 }), c("-hazelnut", 0, { near: 0 }), c("syrup -hazelnut", 24, { near: 3 }), c("milk allergy", 0, { near: 0 }), c("soy allergy", 0, { near: 0 }), c("coconut allergy", 0, { near: 0 }), c("tree nut free", 0, { near: 0 }), c("keto", 0, { near: 0 }),
  c("frappe no peanuts", 0, { near: 0 }), c("frappe without milk", 0, { near: 0 }), c("syrup no hazelnut", 24), c("coffee no sulfites", 1), c("syrup no red 40", 22, { near: 3 }),
  c("coffee not lavazza", 6), c("coffee no mountanos", 5), c("lavazza no decaf", 3, { near: 0 }), c("tea not shangri-la", 11), c("vanilla no sugar free", 3, { near: 0 }), c("caramel no sugar free", 4, { near: 0 }),
  c("toranni vanila", 3), c("frape", 20), c("capuccine", 4), c("columbian", 2), c("smothie", 5), c("cinnimon", 1), c("Wilbur Curtis", 0, { to: "/archway/machines#wilbur-curtis" }), c("Turbo Chef", 0, { to: "/archway/machines#turbo-chef" }), c("espresso grinder", 0, { maker: "" }),
  c("custom cups", 0, { to: "/archway/printing" }), c("tumblers", 0, { to: "/archway/printing" }), c("lavender", 0, { near: 0 }), c("deliver to dededo", 0, { to: "/archway/contact" }), c("deliver to saipan", 0, { to: "/archway/contact" }), c("deliver to tokyo", 0, { to: "/archway/contact", lines: 2 }),
];

/** Every search named in the three round 9 reviews that isn't above, then the ones they led to. */
const ROUND_10: Case[] = [
  c("vanilla but not the bean one", 4, { near: 0 }), c("vanilla not bean", 4, { near: 0 }), c("vanilla no bean", 4, { near: 0 }), c("tea no mint", 14, { near: 4 }),
  c("tea without mint", 14, { near: 4 }), c("herbal tea no mint", 1, { has: ["wild-berry-hibiscus"], near: 0 }), c("herbal tea without spearmint", 1, { has: ["wild-berry-hibiscus"], near: 0 }), c("hibiscus tea no strawberry", 0, { near: 0 }),
  c("berry tea no blueberry", 0, { near: 0 }), c("suger free vanilla", 2, { has: ["sugar-free-vanilla-syrup","puremade-zero-sugar-vanilla-syrup"], near: 0 }), c("suger free caramel syrup", 2, { has: ["sugar-free-caramel-syrup","puremade-zero-sugar-caramel-syrup"], near: 0 }), c("zero suger caramel", 1, { has: ["puremade-zero-sugar-caramel-syrup"], near: 1 }),
  c("rasberry sugar free", 1, { has: ["sugar-free-raspberry-syrup"], near: 0 }), c("black tea not green", 8, { near: 2 }), c("iced tea not green", 5, { near: 0 }), c("chocolate no white", 4, { near: 0 }),
  c("2 bottles sugar free vanilla, NOT zero sugar", 1, { has: ["sugar-free-vanilla-syrup"], near: 0 }), c("Hey, John here from Island Grind. Low on taro and matcha. 3 bags each pls", 3, { near: 0 }), c("rancillo parts", 0, { near: 0 }), c("turbo cheff oven", 0, { near: 0 }),
  c("honey dew", 1, { has: ["honeydew-creme"], near: 0 }), c("kona moca", 1, { has: ["kona-mocha"], near: 0 }), c("need 10 cs 16oz cups, 10 cs lids, 5 cs java jackets with our logo, and 2 cs gran espresso", 1, { has: ["lavazza-gran-espresso"], near: 0 }), c("gran espresso, super crema", 2, { has: ["lavazza-gran-espresso","lavazza-super-crema"], near: 0 }),
  c("how much is kona fancy", 1, { has: ["kona-fancy"], near: 0 }), c("tea no citrus", 12, { near: 4 }), c("syrup no sugar or stevia", 4, { near: 0 }), c("syrup no sugar or sweeteners", 0, { near: 0 }),
  c("mango smoothie except banana", 1, { near: 0 }), c("mango smoothie without banana", 1, { near: 0 }), c("toranni hazlenut", 4, { near: 0 }), c("lavaza super crema", 1, { has: ["lavazza-super-crema"], near: 0 }),
  c("3-gal iced tea", 3, { near: 0 }), c("PB2 16oz", 1, { has: ["pb2-original-powdered-peanut-butter"], near: 0 }), c("2 cases taro delivered to Yigo", 1, { has: ["taro"], near: 0 }), c("taro and ube", 1, { has: ["taro"], near: 0 }),
  c("no decaf coffee", 8, { near: 6 }), c("coffee no decaf", 8, { near: 6 }), c("strawberry smoothie -banana", 2, { has: ["100-crushed-strawberry"], near: 0 }), c("smoothie -banana", 3, { has: ["100-crushed-strawberry"], near: 4 }),
  c("smoothie without banana", 3, { has: ["100-crushed-strawberry"], near: 4 }), c("powder without whey", 0, { near: 0 }), c("honeydew, meh", 0, { near: 0 }), c("any fruit but super crema", 21, { near: 0 }),
  c("Hi, do you have 2 cases Lavazza Super Crema and any ube powder without coconut?", 1, { has: ["lavazza-super-crema"], near: 0 }), c("Do you carry Karat 16oz cups?", 0, { near: 0 }), c("Hi, can I get 2 cases of Lavazza Super Crema and 3 bags of Taro?", 2, { has: ["taro","lavazza-super-crema"], near: 0 }), c("Need 4 cases Dr Smoothie mango and 2 boxes Tropical Passion 3 gallon for Friday", 2, { has: ["100-crushed-mango","shangri-la-tropical-passion-iced-tea-3-gallon-box-of-20"], near: 0 }),
  c("Looking for 5 lb decaf coffee whole bean for our hotel in Tumon", 1, { has: ["decaf-colombian-supremo"], near: 0 }), c("Do you have sugar free vanilla and caramel syrup for a cafe in Tamuning?", 4, { near: 0 }), c("2 cases MoCafe Thai Tea, 1 case PB2, and custom printed 16oz cups", 2, { has: ["thai-tea","pb2-original-powdered-peanut-butter"], near: 0 }), c("Can you ship to Saipan?", 0, { near: 0 }),
  c("Do you deliver to Palau?", 0, { near: 0 }), c("Do you deliver to Hawaii?", 0, { near: 0 }), c("matcha without milk", 0, { near: 0 }), c("matcha dairy free", 0, { near: 0 }),
  c("thai tea no coconut", 0, { near: 0 }), c("frappe without coconut", 16, { near: 3 }), c("chai no milk", 0, { near: 0 }), c("cocoa no milk", 0, { near: 0 }),
  c("frappe no nuts", 0, { near: 0 }), c("no peanuts", 0, { near: 0 }), c("no soy", 0, { near: 0 }), c("no wheat", 0, { near: 0 }),
  c("allergy to milk and peanuts, what frappes are safe?", 0, { near: 0 }), c("strawberry no banana", 4, { near: 0 }), c("frappe no chocolate", 12, { has: ["thai-tea","green-tea-matcha"], near: 2 }), c("syrup without caramel", 15, { near: 2 }),
  c("syrup not raspberry", 25, { near: 3 }), c("syrup no vanilla no caramel", 12, { near: 2 }), c("coffee except lavazza", 6, { near: 6 }), c("matcha not mocafe", 1, { has: ["aiya-matcha-zen-cafe-blend"], near: 0 }),
  c("i don't want sugar free, just regular vanilla", 3, { near: 0 }), c("tea without caffeine", 2, { has: ["wild-berry-hibiscus","chamomile-citrus"], near: 0 }), c("hey can i get 2 of the chai and 1 of the red velvet for pickup friday", 2, { has: ["tiger-spice-chai","red-velvet"], near: 0 }), c("gonna need like 3 honeydew and 3 taro by the weekend", 2, { has: ["taro","honeydew-creme"], near: 0 }),
  c("lets do 4 pistachio 4 red velvet 4 tart culture", 3, { near: 0 }), c("its our grand opening next friday!! kona, taro and red velvet pls", 4, { near: 0 }), c("got a sweet tooth customer base lol so white chocolate and dark chocolate sauce", 1, { has: ["puremade-dark-chocolate-sauce"], near: 2 }), c("4 watermelon, 4 white peach, 4 passion fruit n thats it", 4, { has: ["puremade-white-peach-syrup","watermelon","passion-fruit-syrup"], near: 0 }),
  c("hi po, magkano po ang isang case ng java chip", 1, { has: ["java-chip"], near: 0 }), c("good am po, pabili ng vanilla syrup 3 bottles", 3, { near: 0 }), c("John here from Island Grind. Low on taro and matcha. 3 bags each pls", 3, { near: 0 }), c("Hi this is Tumon Bay Cafe, can we get 2 cases super crema and 1 case earl grey", 2, { has: ["organic-earl-grey","lavazza-super-crema"], near: 0 }),
  c("Can you help us out with 3 bags of taro", 1, { has: ["taro"], near: 0 }), c("can i get 2 of the chai and 1 of the red velvet", 2, { has: ["tiger-spice-chai","red-velvet"], near: 0 }), c("2 chai and 1 red velvet", 2, { has: ["tiger-spice-chai","red-velvet"], near: 0 }), c("2 of the chai and 1 of the red velvet", 2, { has: ["tiger-spice-chai","red-velvet"], near: 0 }),
  c("2 of the taro and 1 of the red velvet", 2, { has: ["taro","red-velvet"], near: 0 }), c("4 pistachio 4 red velvet 4 tart culture", 3, { near: 0 }), c("4 pistachio, 4 red velvet, 4 tart culture", 3, { near: 0 }), c("lets do 4 pistachio, 4 red velvet", 2, { has: ["red-velvet","toasted-pistachio"], near: 0 }),
  c("chai, red velvet", 2, { has: ["tiger-spice-chai","red-velvet"], near: 0 }), c("2 taro 1 red velvet", 2, { has: ["taro","red-velvet"], near: 0 }), c("taro, java chip po", 2, { has: ["java-chip","taro"], near: 0 }), c("sugar free vanilla and caramel syrup", 4, { near: 0 }),
  c("Do you have sugar free vanilla and caramel syrup", 4, { near: 0 }), c("Do you have sugar free vanilla and caramel syrup for a cafe", 4, { near: 0 }), c("sugar free vanilla and caramel syrup for a cafe in Tamuning", 4, { near: 0 }), c("sugar free vanilla and caramel syrup delivered to Tamuning", 4, { near: 0 }),
  c("vanilla and caramel syrup for a cafe in Tamuning", 6, { near: 1 }), c("taro and matcha for a cafe in Tamuning", 3, { near: 0 }), c("smoothie no tea", 5, { near: 4 }),
];

/** Twenty-five ways to leave something out, made up before any of this was changed. 9 were right the first time: none showed the thing outright, 2 showed an item whose page can't say, and 14 showed nothing at all. */
const NOES_10: Case[] = [
  c("syrups minus coconut", 27, { near: 3 }), c("decaf coffee, not colombian", 1, { has: ["lavazza-dek-decaf-espresso"], near: 0 }), c("frappe powder with zero coffee in it", 14, { near: 3 }), c("teas excluding black", 7, { near: 2 }),
  c("iced tea w/o pineapple", 5, { near: 0 }), c("smoothie base -strawberry", 2, { has: ["100-crushed-mango"], near: 0 }), c("nothing with stevia, vanilla syrup", 2, { has: ["puremade-vanilla-syrup","sugar-free-vanilla-syrup"], near: 0 }), c("sauce but no dairy", 1, { has: ["puremade-dark-chocolate-sauce"], near: 0 }),
  c("black tea without bergamot", 7, { near: 1 }), c("any syrup barring hazelnut", 24, { near: 3 }), c("syrups free of red 40", 22, { near: 3 }), c("coffee, hold the decaf", 8, { near: 6 }),
  c("torani syrup, none of the sugar free ones", 21, { near: 3 }), c("espresso that isn't decaf", 2, { has: ["lavazza-gran-espresso","lavazza-super-crema"], near: 0 }), c("chai w/out cinnamon", 0, { near: 0 }), c("matcha, but not the sweetened one", 0, { near: 0 }),
  c("anything fruity except mango", 17, { near: 0 }), c("non strawberry smoothie", 2, { has: ["100-crushed-mango"], near: 4 }), c("no lavazza please, whole bean coffee", 6, { near: 0 }), c("peach syrup not white peach", 1, { has: ["peach-syrup"], near: 0 }),
  c("caramel, no sauce", 5, { near: 0 }), c("hot chocolate - no dark", 1, { has: ["hot-cocoa"], near: 0 }), c("hibiscus tea without elderberry", 0, { near: 0 }), c("green tea with no jasmine", 6, { near: 0 }),
  c("syrup: no artificial sweetener", 24, { near: 3 }),
];

/** Sixty more. 49 were right the first time: 24 of 30 chatty ones, 11 of 15 about what's in it, and 14 of 15 plain ones. */
const FRESH_10: Case[] = [
  c("Hafa adai! Could you put us down for 4 btls of torani vanilla and 2 of hazelnut for Thursday?", 7, { near: 0 }), c("hey its Marie at the snack shack, we're almost out of taro again, 2 bags pls", 1, { has: ["taro"], near: 0 }), c("good morning, can we do 6 cases of filtro classico this month instead of our usual 4", 1, { has: ["lavazza-filtro-classico"], near: 0 }), c("Running on fumes here lol need super crema asap", 1, { has: ["lavazza-super-crema"], near: 0 }),
  c("hi there, just checking if the honeydew ever came back in stock", 1, { has: ["honeydew-creme"], near: 0 }), c("Can I swing by around 2 to grab a box of the earl grey?", 0, { near: ["organic-earl-grey"] }), c("Our espresso machine tech is coming Tues, do we need new gaskets?", 0, { near: 0 }), c("3 jugs crushed mango n 2 strawberry, same as last week", 6, { near: 0 }),
  c("Do u guys do java jackets with a logo? we need like 1000", 0, { near: 0 }), c("hi, opening a kiosk at the mall next month and need syrups, cups, and a grinder", 28, { near: 3 }), c("Pls add 1 case jasmine tea to Friday's drop", 1, { near: 0 }), c("whats the smallest amount of matcha i can get", 2, { has: ["green-tea-matcha","aiya-matcha-zen-cafe-blend"], near: 0 }),
  c("Is there someone who can look at our Hoshizaki, it's making a weird noise", 0, { near: 0 }), c("Hi! Do you carry anything for making thai iced tea at home?", 1, { has: ["thai-tea"], near: 0 }), c("need to restock: vanilla, caramel, hazelnut, all sugar free", 6, { near: 0 }), c("Buenas, can you deliver 5 lb black label to Yigo tomorrow?", 1, { has: ["black-label"], near: 0 }),
  c("trying to find a caramel sauce that drizzles nice", 1, { has: ["puremade-caramel-sauce"], near: 0 }), c("our staff loves the java chip, can we get double this time", 1, { has: ["java-chip"], near: 0 }), c("hey can u quote me 10 cases of english breakfast and 10 of chamomile", 2, { has: ["english-breakfast","chamomile-citrus"], near: 0 }), c("My wife wants the passion fruit syrup for a party on Saturday, 2 bottles", 1, { has: ["passion-fruit-syrup"], near: 0 }),
  c("Do you have kona in 5 pound bags?", 0, { near: 2 }), c("we're a food truck in Dededo, looking for iced tea bags that make 3 gallons", 3, { near: 0 }), c("Can someone call me about a Turbo Chef?", 0, { near: 0 }), c("morning! 2 white choc sauce, 1 dark choc sauce, thx", 2, { has: ["puremade-white-chocolate-sauce","puremade-dark-chocolate-sauce"], near: 0 }),
  c("Any chance the red velvet comes in a bigger size?", 1, { has: ["red-velvet"], near: 0 }), c("Hi I run a cafe in Hagatna and I'd like to try your pistachio powder", 1, { has: ["toasted-pistachio"], near: 0 }), c("is the cotton candy powder still a thing", 1, { has: ["cotton-candy"], near: 0 }), c("putting in an order for the week: 2 dek, 1 french roast, 3 peach syrup", 4, { near: 0 }),
  c("how long would 4 cases of colombian supremo take to get here", 2, { has: ["colombian-supremo","decaf-colombian-supremo"], near: 0 }), c("yo you got that blueberry syrup", 1, { has: ["blueberry-syrup"], near: 0 }), c("does the java chip have coffee in it", 1, { has: ["java-chip"], near: 0 }), c("which syrups have caramel color", 0, { near: 0 }),
  c("what's in the thai tea", 1, { has: ["thai-tea"], near: 0 }), c("tea with hibiscus", 1, { has: ["wild-berry-hibiscus"], near: 0 }), c("is there peanut in pb2", 0, { near: 1 }), c("syrup with stevia", 0, { near: 0 }),
  c("ingredients of vanilla bean", 0, { near: 1 }), c("frappe powder that lists whey", 0, { near: 2 }), c("does chamomile citrus have mint in it", 0, { near: 1 }), c("which teas have flowers", 0, { near: 0 }),
  c("does the caramel sauce have butter", 0, { near: 1 }), c("smoothie with banana in it", 1, { has: ["100-crushed-strawberry-banana"], near: 0 }), c("is there soy in java chip", 0, { near: 1 }), c("yellow 5 in mango syrup?", 0, { near: ["mango-syrup","puremade-mango-syrup"] }),
  c("syrup sweetened with monk fruit", 0, { near: 0 }), c("rasberry syrup", 3, { near: 0 }), c("coconut cream powder", 1, { has: ["coconut-creme"], near: 0 }), c("torani puremade vanila 750", 2, { has: ["puremade-vanilla-syrup","puremade-zero-sugar-vanilla-syrup"], near: 0 }),
  c("choclate sauce", 2, { has: ["puremade-white-chocolate-sauce","puremade-dark-chocolate-sauce"], near: 0 }), c("decaff espresso beans", 1, { has: ["lavazza-dek-decaf-espresso"], near: 0 }), c("shangri la 1.5 gal", 1, { has: ["shangri-la-natural-black-iced-tea-1-5-gallon-box-of-20"], near: 0 }), c("wilber curtis brewer", 0, { near: 0 }),
  c("lavaza gran expresso", 1, { has: ["lavazza-gran-espresso"], near: 0 }), c("peanutbutter powder", 1, { has: ["pb2-original-powdered-peanut-butter"], near: 0 }), c("hibiscus berry tea", 1, { has: ["wild-berry-hibiscus"], near: 0 }), c("tigerspice chai", 1, { has: ["tiger-spice-chai"], near: 0 }),
  c("mt blue jamaican coffee", 1, { has: ["jamaican-blue-mountain"], near: 0 }), c("black pekoe", 1, { has: ["plain-black-pekoe-tea-1-gallon"], near: 0 }), c("sencha teabags 50", 1, { has: ["japanese-sencha-tea-box-of-50"], near: 0 }), c("watermellon", 1, { has: ["watermelon"], near: 0 }),
];

/** What they named is here, so the page counts it. The rest of the sentence goes with the question. */
const COUNTED = "how much is kona fancy|yo you got that blueberry syrup|honey dew|is the cotton candy powder still a thing|2 cases taro delivered to Yigo|taro and matcha for a cafe in Tamuning|hey can i get 2 of the chai and 1 of the red velvet for pickup friday".split("|");
/** The reviewers were told we may have read these wrong. They're plain. */
const NOT_HELD = "suger free vanilla|zero suger caramel|Hey, John here from Island Grind. Low on taro and matcha. 3 bags each pls|Hi this is Tumon Bay Cafe, can we get 2 cases super crema and 1 case earl grey|Can you help us out with 3 bags of taro|hey its Marie at the snack shack, we're almost out of taro again, 2 bags pls|Hi, Mike with Pay-Less here. do you sell karat straws|rancillo parts|turbo cheff oven|honey dew|kona moca|rasberry syrup|pure made".split("|");
/** And these aren't, however they start. */
const STILL_HELD = "it's awful with milk, taro|this is the wrong store, taro|it's garbage at the end, taro".split("|");
/** "Only" covers the whole request, across commas. */
const ONLIES: [q: string, items: string][] = [
  ["coffee, decaf only", "decaf-colombian-supremo lavazza-dek-decaf-espresso"], ["only decaf, coffee", "decaf-colombian-supremo lavazza-dek-decaf-espresso"], ["coffee, strictly decaf", "decaf-colombian-supremo lavazza-dek-decaf-espresso"], ["lavazza, decaf only", "lavazza-dek-decaf-espresso"], ["coffee, no lavazza, decaf only", "decaf-colombian-supremo"], ["coffee, decaf only, no lavazza", "decaf-colombian-supremo"],
  ["mocafe, matcha only", "green-tea-matcha"], ["vanilla, puremade only", "puremade-vanilla-syrup puremade-zero-sugar-vanilla-syrup"], ["just sugar free, vanilla syrup", "puremade-zero-sugar-vanilla-syrup sugar-free-vanilla-syrup"], ["sauce, chocolate only", "puremade-dark-chocolate-sauce puremade-white-chocolate-sauce"],
  ["taro only, no java chip", "taro"], ["i only need taro, super crema", "lavazza-super-crema taro"], ["taro, matcha only", "aiya-matcha-zen-cafe-blend green-tea-matcha taro"],
];
/** Held back. What "Show what we matched" has, or nothing when it could bring back what they don't want. */
const AFTER_TAP: [q: string, items: string][] = [
  ["taro only, java chip can wait", "taro"], ["taro, java chip can wait", ""], ["only taro, java chip has to go", "taro"], ["2 cases taro, the super crema was awful", "taro"], ["2 cases taro and 1 kona, java chip stays home", "kona-fancy kona-mocha taro"],
  ["the taro has to go", ""], ["taro. it has to go", ""], ["taro and matcha, shrimp can wait", ""], ["no java chip, taro has to go", ""],
];
/** Here it's only the closest. */
const ONLY_CLOSE = "got any new flavors this month|whats ur cheapest coffee|taro and rice|matcha & ube|Do you have kona in 5 pound bags?|red velvet cake".split("|");

/** Refusals made up for this list before the kit had been tried on any of them. 39 of the 40 were held back the first time; "meh" wasn't. */
const REMARKS = `
our customers sent the java chip back twice
the taro is collecting cobwebs in our storeroom
earl grey turned everyone's stomach
we swore off the honeydew
matcha tastes like lawn clippings to our crowd
my partner vetoed the red velvet
kona got the boot
super crema flopped at our cafe
hazelnut syrup is on our naughty list
let the thai tea contract lapse
tiger spice chai bombed
wean us off the vanilla syrup
the pistachio can take a hike
nobody orders the sencha
we outgrew the french roast
java chip was a disaster at the fiesta
honeydew, meh
the peach syrup expired on us
boss shot down the taro
black label upset the regulars
retire the caramel syrup
i regret the coconut syrup
hibiscus tea tastes like medicine to us
the raspberry syrup leaked all over, forget about it
deduct the taro from our order
we have a mountain of matcha to burn through
strawberry puree spoiled last month
put the kibosh on hot cocoa
earl grey lost the vote
give the mango a rest
rancilio let us down
we ripped out the turbo air
ditching the robot coupe
the logo napkins looked awful
tumblers were a flop
our printed cups arrived smudged
cross off the java jackets
our account with torani is finished
lavazza dek rubbed us the wrong way
harney teas are dust to us
`.trim().split("\n");
/** Plain searches and orders, just as fresh. 12 of these 60 were held back the first time. */
const PLAINLY = `
Good morning, we're opening a small cafe in Tumon and need taro, matcha and vanilla syrup to start
can you bring 3 cases of java chip to our Yigo store on Thursday
how many teabags come in the earl grey box
looking for a quote on 5000 printed cups with our logo in two colors
what's the minimum for custom napkins
our Rancilio needs a new gasket, how soon can a technician come
wilbur curtis brewer tripping the breaker
turbo chef oven won't heat past 200 degrees
do you have a stronger espresso than gran espresso
whats the shelf life of the torani syrups
monthly standing order: 4 cs super crema, 2 cs dek
church bazaar needs iced tea for 200 people
which matcha is best for lattes
is kona fancy whole bean or ground
do you sell by the case or by the bottle
send a W9 and price list for lavazza
robot coupe r2 bowl and blade
sugar free syrups for our hospital coffee cart
PO 4471: taro 6, honeydew 4, red velvet 2
please add 2 more jugs of the mango lotus to last week's order
does the thai tea powder need milk added
strawberry banana puree for smoothies at the gym
tea bags for hotel rooms, individually wrapped
can i mix flavors in a case of syrup
hot chocolate for the kids at our school christmas party
java jackets that fit 16 oz cups
need a machine for a 40 seat restaurant
espresso machine lease or buy?
how do i make a frappe with the vanilla bean powder
can i pick up two bags of french roast at lunch
do you carry barista supplies
Need taro ASAP we ran out
pwede po ba mag order ng taro
hafa adai! do you deliver vanilla syrup to Inarajan
black tea that isn't too strong
coffee beans for cold brew, 5 lb
what kind of peanut butter powder do you have
our grinder makes a loud squeal when we start it
egro machine milk steamer clogged
pistachio frappe powder 2.5 lb? how much for 4
can we get same day delivery on 3 boxes of tropical iced tea
matcha tin price for retail
need vanilla frappe powder for our ice cream truck
do you have samples of the honeydew powder
we would like to try the red velvet
quote please for 10 cases caramel syrup and 10 cases hazelnut syrup, delivered to the Hyatt
is the sencha loose or in bags
raspberry and blueberry syrup for lemonade stand
whey protein chocolate for a gym in Harmon
need espresso machine for food truck, 110v
napkins with our restaurant name, 10,000 pieces
turbo air freezer repair in Dededo, urgent
what size are the shangri la pouches
looking to switch to kona for our gift shop
sugar free vanilla and sugar free caramel, 6 each
decaf for the office
tumblers for company giveaway
got any new flavors this month
chai for 50 guests saturday
passion fruit syrup and jasmine tea combo for bubble tea shop
`.trim().split("\n");
/** A hundred orders the way people text. 43 of them were held back the first time, over everyday words the kit hadn't heard. */
const TEXTED = `
hey its rosa from the bakery can u put me down for 2 boxes earl grey this week
omg we sold every single matcha latte yesterday need 2 more matcha
hiii do u guys still have the java chip powder
my auntie is throwing a bridal shower and wants thai tea for 80
good am po, pabili ng vanilla syrup 3 bottles
running super low on super crema can someone drop off a case
can i swing by after work and grab a jug of the strawberry banana
yo need caramel syrup like yesterday lol
its our grand opening next friday!! kona, taro and red velvet pls
same as usual, 4 bags black label ground
would u be able to squeeze us in for a delivery tmrw, just 1 case hazelnut syrup
hello maam how much po ang taro powder per bag
we got a big group of japanese tourists coming in, need more sencha
is the honeydew one any good for bubble tea?
heyy quick question whats in the tiger spice chai
pls send 2 dek and 3 gran espresso to the usual address
trying to put together a new drink menu, thinking pistachio and toffee frappe
my boss wants to know if you have sugar free vanilla in the big bottle
can we do half case of peach syrup or is that not a thing
just wondering if the peanut butter powder is back in stock
our little coffee truck in Mangilao needs cups with our logo asap
daughters cotillion is in june, want pink napkins with her name printed
do these tumblers come with lids and how many in a box
hoping to get 500 java jackets printed before the christmas rush
the ice machine at our bar is acting up again can someone look at it today
rancilio is making a funny noise when it steams, been like that since monday
whats a good starter espresso machine for a mom n pop place
who do i talk to about getting a robot coupe blender
turbo chef screen is frozen, tried turning it off and on
thank you so much for last time! need another 2 boxes of chamomile citrus
aight bet, 3 watermelon syrup and 1 blueberry
im at the shop now need raspberry syrup do you have any on the shelf
could you hook us up with some french roast samples
we do about 200 lattes a day, how much gran espresso should i order
getting ready for liberation day, 6 mango lotus and 6 strawberry lotus
kiddos love the cotton candy frappe so 2 more bags please
wats the cheapest coffee u got by the 5 lb bag
hi this is ben with the hotel, reorder jasmine and english breakfast for the rooms
need hot cocoa for a camp out, around 50 scouts
u got white peach? if so ill take 4
hey can i get 2 of the chai and 1 of the red velvet for pickup friday
we finally opened yay! need more vanilla syrup already
this is mark at the golf club, 5 boxes tropical green iced tea pls
sup, got any toffee coffee frappe left
gonna need like 3 honeydew and 3 taro by the weekend
do u guys do logo cups for small orders, theres only 2 of us lol
my daughter drank the thai tea at my friends place and wont stop talking about it, how do i buy some
pls add 1 wild berry hibiscus to my order thx
customers keep asking for hazelnut so give us 6 bottles
want to surprise my wife with that kona mocha for our anniversary
wassup, need a price on 10 cases super crema
could i maybe get the peach syrup and the mango one too
hi good afternoon, our store in Dededo is out of caramel sauce, how fast can you bring some
u know the matcha from japan, the 1kg one, need 3
whats good for a kids smoothie bar? strawberry banana?
our espresso machine started leaking this morning and we open at 6 tmrw help
finally ready to order the printed napkins we talked about
new here, how do i open an account and order lavazza
need 40 lbs of colombian for the retreat
hi po, magkano po ang isang case ng java chip
if its not too much trouble 2 jugs strawberry lotus
lets do 4 pistachio 4 red velvet 4 tart culture
sooo excited for the new menu, sending over the list: taro, matcha, chai
whichever caramel is cheapest, 3 bottles
any chance you have coconut syrup in stock rn
my mom swears by your earl grey, 2 boxes please
planning a tea party for my 6 year old, chamomile and jasmine maybe
we go thru about 5 cases of vanilla syrup a month whats the best price
wanna try the blueberry syrup in our lemonade, just one bottle
hey boss, 2 cs filtro classico deliver to Harmon warehouse
dunno which one, strong dark coffee for drip
black label whole bean this time not ground
hook me up with some whey protein, chocolate if u got it
could someone call me back about a fridge repair at our Yona store
the blender blade is dull, u guys sell robot coupe parts?
4 watermelon, 4 white peach, 4 passion fruit n thats it
yep same order as last month plus 1 mojito mint
for our lil cafe: hot cocoa, belgian hot chocolate, marshmallows
hafa! need tumblers w our school mascot on it before graduation
is anyone there today? need to grab decaf before noon
morning! we burned through the matcha faster than expected so 3 more pls
yall got tropical passion tea in the big pouches? hotel breakfast thing
im making tiramisu for a wedding, which espresso would u use
hey its kiko, usual two cases vanilla and throw in a caramel
gotta feed 150 at the fiesta, iced tea and what else do u suggest
need honeydew frappe powder like asap we're completely out
the brown sugar cinnamon syrup is amazing, 4 more bottles
could u set aside 2 bags kona for me ill come thursday
for the soccer moms fundraiser we want hot cocoa and cups with the team name
how r u, im opening a boba stand in tumon, need taro thai tea matcha to begin
what do ppl usually put in a java chip frappe
hows it going! price check on lavazza super crema
sencha please, enough for a month at a small restaurant
got a sweet tooth customer base lol so white chocolate and dark chocolate sauce
one bottle macadamia, one bottle coconut, will pay cash
we need somebody to install the new egro before the hotel opens
my grandpa only drinks decaf so whatever decaf u have
sending my cousin to pick up 3 raspberry and 3 blueberry syrups at noon
kindly advise availability of 10 cases mighty leaf earl grey
trying strawberry lotus for the first time, whats the smallest size
`.trim().split("\n");
/** The kit's own lists, with X for a listed item. */
const kitList = (name: string): string[] => [...(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\n\\];`).exec(kitCheck)?.[1] ?? "").matchAll(/"(?:[^"\\]|\\.)*"/g)].map((m) => JSON.parse(m[0]) as string);
const SIX = ["taro", "super crema", "java chip", "vanilla syrup", "earl grey", "100% crushed mango"];

/** What the page says, word for word. */
const SAYS: [q: string, says: string][] = [
  ["matcha no milk", "Our Green Tea Matcha lists milk and coconut. Ask us for one without milk."],
  ["java chip no soy", "Our Java Chip lists milk, coconut oil and soya lecithin. Ask us for one without soy."],
  ["coconut allergy thai tea", "Our Thai Tea lists milk and coconut. Ask us for one without coconut."],
  ["no dairy white chocolate", "Our Puremade White Chocolate Sauce lists milk. Ask us for one without dairy."],
  ["nut allergy java chip", "Our Java Chip is made in a facility that processes wheat, soy, eggs, peanuts and other tree nuts. Ask us for one without nuts."],
  ["sugar free chai", "We can’t confirm a sugar-free chai. Ask us to check."],
  ["gluten free taro", "We can’t confirm a gluten-free taro. Ask us to check."],
  ["ube", "We don’t see ube here. Ask us."],
  ["coconut allergy", "We can’t check for coconut from here. Ask us."],
];
/** What was left out, said back in our names for it. */
const LEFT: [q: string, says: string][] = [
  ["syrup but not hazelnut", "hazelnut"], ["syrups except caramel", "caramel and caramel color"], ["frappe not taro", "taro"], ["coffee, no Lavazza", "Lavazza"], ["frappe no coffee", "coffee"], ["syrup but not hazelnut or caramel", "hazelnut|caramel and caramel color"], ["vanilla syrup not sugar free", "sugar-free"], ["taro", ""],
  ["syrup, no vanilla, caramel or hazelnut", "vanilla|caramel and caramel color|hazelnut"], ["no taro, just matcha", ""], ["tea, no Harney, Shangri-La or Mighty Leaf", "Harney & Sons|Shangri-La|Mighty Leaf Tea"],
];
/** About one part of an order. */
const NOTES: [q: string, says: string][] = [
  ["3 cases mango puree + Torani vanilla, no sugar", "Our 100% Crushed Mango lists pear juice concentrate, white grape juice concentrate and pineapple juice concentrate. Ask us for a sugar-free one."],
  ["3 cases vanilla syrup, 2 cases java chip, no coconut", "Our Java Chip lists milk, coconut oil and soya lecithin. Ask us for one without coconut."], ["100% crushed mango no banana", ""],
  ["matcha & ube", "We don’t see ube here. Ask us."], ["taro, matcha", ""],
];

/** Text no search may trip over. */
const LONG = `${Array.from({ length: 40 }, (_, i) => `${i + 1} cases ${["taro", "vanilla syrup", "super crema", "eggs"][i % 4]}`).join(", ")}, ${"please ".repeat(60)}and leave it at the back door, the front is locked`;
const ODD = ["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\", "[", "*", "$&", "constructor", "__proto__", "toString", "hasOwnProperty", "valueOf taro", "taro 𩸽", "a".repeat(3000), "taro ".repeat(600), "<script>alert(1)</script>", "抹茶", "☕ taro", LONG];

/** Things they don't list. None may be turned into something they do. */
const UNLISTED: Case[] = [
  c("rice", 0, { near: 0 }), c("spam", 0, { near: 0 }), c("oat milk", 0, { near: 0 }), c("almond milk", 0, { near: 0 }), c("coffee creamer", 0, { near: 0 }),
  c("whipped cream", 0, { near: 0 }), c("coffee mugs", 0, { near: 0 }), c("gloves", 0, { near: 0 }), c("spoons", 0, { near: 0 }), c("bleach", 0, { near: 0 }),
  c("soda", 0, { near: 0 }), c("beer", 0, { near: 0 }), c("water", 0, { near: 0 }), c("orange juice", 0, { near: 0 }), c("kombucha", 0, { near: 0 }),
  c("red bull", 0, { near: 0 }), c("monin", 0, { near: 0 }), c("ghirardelli", 0, { near: 0 }), c("cookies", 0, { near: 0 }), c("croissants", 0, { near: 0 }),
  c("syrup pump", 0, { near: 0 }), c("french press", 0, { near: 0 }), c("descaler", 0, { near: 0 }), c("marshmallows", 0, { near: 0 }), c("ice", 0, { near: 0 }),
  c("maple syrup", 0, { near: 0 }), c("peppermint", 0, { near: 0 }), c("honey", 0, { near: 0 }), c("sugar packets", 0, { near: 0 }), c("paper bags", 0, { near: 0 }),
  c("napkin dispenser", 0, { near: 0 }), c("chicken", 0, { near: 0 }), c("towels", 0, { near: 0 }),
];

/** Searches the items account for word by word, and searches with something more in them. */
const UNDERSTOOD = "matcha|3 cases of taro|2 bags of black label 5 lb ground|2 cases vanilla syrup and 1 case taro|vanilla syrup|do you have taro|earl grey|torani|5 lb|green tea|decaf|lavaza|coffee, no Lavazza|3 gallon|vanilla, vanilla bean|sugar free".split("|");
const MORE = "how much is taro|taro by 1/5|taro and rice|matcha for 40 people|2 cases of 5 lb taro|taro @ $20|sugar free chocolate|taro, straws|coffee without caffeine|vanilla syrup asap|taro 🙏|5 cases taro 2 cases romaine|3 cases taro and eggs|2 cases taro and 100 straws".split("|");

/** The message as the sheet's preview writes it, down to the sender's line. */
const FROM = "Test Café · 671-555-0142";
const preview = (ask: Ask) => messageFor(ask, { question: ask.question, from: FROM });
/** What the rows may say. None of it is worked out from their words. */
const ROWS = new Set(["Item", "Brand", "Kind", "Size", "Maker", "Need", "Printing", "Supplier lists", "Facility", "Milk", "Closest item listed"]);

function faults(q: string, ask: Ask): string[] {
  const out: string[] = [];
  const text = preview(ask);
  const rows = ask.about.map(([label, value]) => `${label}: ${value}`).join("\n");
  // Their text to the letter, under the label, with nothing of ours beside it.
  if (ask.question !== q || text !== `${rows}\n\n${LABEL}\n${q}\n\n${FROM}`.trim()) out.push("isn't what they typed");
  if (/undefined|null|NaN/.test(rows + ask.title)) out.push("has a hole in it");
  if (ask.about.some(([label]) => !ROWS.has(label))) out.push("has a row they didn't pick");
  if (ask.suggest === q) out.push("suggests what they typed");
  if (!/^Ask (?:a question$|for |about )/.test(ask.title)) out.push(`is titled “${ask.title}”`);
  return out;
}

/** The page a line goes to, reached from a search: what each thing on it would send. */
function onward(to: string): Ask[] {
  const { pathname, searchParams } = new URL(to, "https://x.test");
  const typed = searchParams.get("for") ?? "";
  if (pathname === "/archway/machines") return [...MACHINE_BRANDS, ANOTHER].flatMap((maker) => [undefined, ...NEEDS.map((n) => n.label)].map((label) => askMaker(maker, label, typed)));
  if (pathname === "/archway/contact") return [askThis(typed)];
  if (pathname === "/archway/printing") return PRINTABLE.map(({ label }) => askPrint(label, "", typed));
  return [];
}

/** Every message a search can lead to: the search itself, each line, the page a line goes to, and each item. Enter on Home opens the same search. */
function messages(q: string): Ask[] {
  const { items, related, leads } = find(q);
  return [askThis(q), ...leads.flatMap((lead) => [...(lead.ask ? [lead.ask] : []), ...(lead.to ? onward(lead.to) : [])]), ...[...items, ...related].flatMap((p) => [askProduct(p, q), askProduct(p, q, true)])];
}

/** What people add to the name of a thing. */
const LEFTOVERS =
  "for 300 people|without shells|every week|by Friday|and rice|contain peanuts|no added salt|price|to Saipan|not the big one|for a wheat allergy|under $20|cheaper than Costco|open on Saturday|in bulk please|2%|with lids|for diabetics|broken bag last time|for my Rancilio|kosher|by Jan 15|12/31|by the 5th|🙏".split("|");

const CONFIRM = /^We can’t confirm an? [\p{L}\p{N} -]+\. Ask us to check\.$/u;
const LISTED = /^We don’t see [\p{L}\p{N}&%.’' -]+ here\. Ask us\.$/u;
/** Says what it is we can't answer, and never what the answer is. */
const UNKNOWN = [
  /^We’re not sure we read that right\. Send it to us as you wrote it\.$/, /^(?:These are decaf\. (?:Neither page confirms|Their pages don’t confirm)|This is decaf\. Its page doesn’t confirm) zero caffeine\.$/, /^Our site features Lavazza, Torani original syrups, tea and drink mixes\. Ask us what’s selling now\.$/, /^No bagged coffee matches\. (?:This one powder|These \p{L}+ powders) may help\.$/u, /^Nothing here is quite that\. (?:This one|These [\p{L}\d]+) may help\.$/u,
  /^We can’t (?:check that from here|tell what to leave out)\. Ask us\.$/, /^Add an item or a brand, or ask us\.$/, /^We can’t check (?:for [\p{L}\p{N}, ]+|what’s [\p{L}-]+|what suits diabetes|the (?:sugar|caffeine|ingredients|roast)|calories|allergens|nutrition) from here\. Ask us\.$/u, /^Now add what you do want, or ask us\.$/,
  /^That leaves nothing on this list\. Ask us\.$/, /^We can’t find one here without [\p{L}\p{N}, ]+\. Ask us to check\.$/u, /^The supplier doesn’t list ingredients for (?:this one|these)\. Ask us to check for [\p{L}\p{N}, ]+\.$/u,
  /^[\p{L} ]+’s page doesn’t say it’s 100% [\p{L} ]+\. Ask us\.$/u, /^Not on this list\. Ask what we carry from (?:Karat|Tea Zone)\.$/, /^We found [\p{L}\p{N} “”]+\. Ask us (?:which contain|if it contains) [\p{L}\p{N}, ]+\.$/u,
];
/** One of the few things a heading may say. A fact in it is on that item's own page, word for word. */
function plainly(heading: string): boolean {
  if (CONFIRM.test(heading) || LISTED.test(heading) || UNKNOWN.some((one) => one.test(heading))) return true;
  // What a pack is, in the words its own page prints.
  const [, whose = "", pack = ""] = /^(?:Our (.+)|Everything that matches) comes? in (?:an? )?([\p{L}\p{N}. -]+)\. Ask us about another pack\.$/u.exec(heading) ?? [];
  if (heading === "Ask us how this comes packed." || (pack && !whose)) return true;
  if (pack) return PRODUCTS.filter((p) => whose.split(/, | and /).includes(p.name) || whose === p.name).some((p) => pack.toLowerCase().split(/[ -]| and /).every((word) => p.pack.toLowerCase().includes(word.replace(/s$/, ""))));
  const facts = heading.split(/\. (?=Our |Ask us (?:for|about) )/);
  if (!/^Ask us (?:about (?:it|them)\.$|for (?:one without [\p{L} ]+|an? [\p{L} -]+ one)\.$)/u.test(facts.pop() ?? "")) return false;
  return facts.every((fact) =>
    PRODUCTS.some((p) => {
      if (fact === `Our ${p.name} lists ${p.warns.lists}` || fact === `Our ${p.name} is made in a facility that processes ${p.warns.facility}`) return true;
      const said = fact.startsWith(`Our ${p.name} lists `) ? fact.slice(`Our ${p.name} lists `.length) : "";
      if (fact.startsWith(`Our ${p.name} page mentions `)) return fact.slice(`Our ${p.name} page mentions `.length).split(/, | and /).every((one) => MENTIONS.get(p.id)?.includes(one));
      const page = (INGREDIENTS.get(p.id) ?? "").toLowerCase();
      return said !== "" && said.split(/, | and /).every((one) => page.includes(one.toLowerCase()));
    }),
  );
}

/** Every way to leave X out of a list of W. They all have to find the same things. */
const NOES = ["W no X", "W without X", "W except X", "W but not X", "W not X", "W minus X", "W -X", "W, no X", "W w/o X", "W excluding X", "W with no X", "no X W", "not X W", "without X, W"];
/** What can be in an item, and how its page would print it. Written out here, so the search isn't checked against itself. */
const FOOD: [x: string, printed: RegExp][] = [
  ["whey", /whey|milk|cream|casein|yogurt|butter/], ["milk", /whey|milk|cream|casein|yogurt|butter/], ["dairy", /whey|milk|cream|casein|yogurt|butter/], ["mint", /mint/], ["spearmint", /mint/], ["banana", /banana/], ["stevia", /stevia/], ["sucralose", /sucralose/],
  ["erythritol", /erythritol/], ["monk fruit", /monk fruit/], ["citrus", /citrus|orange|lemon|bergamot/], ["bergamot", /bergamot/], ["strawberry", /strawberr/], ["blueberry", /blueberr/], ["raspberry", /raspberr/], ["elderberry", /elderberr/], ["pineapple", /pineapple/],
  ["coconut", /coconut/], ["hazelnut", /hazelnut/], ["macadamia", /macadamia/], ["pistachio", /pistachio/], ["peanut", /peanut/], ["soy", /soy|lecithin/], ["vanilla", /vanilla/], ["caramel", /caramel/], ["chocolate", /chocolate|cocoa|mocha/], ["cocoa", /chocolate|cocoa|mocha/],
  ["cinnamon", /cinnamon/], ["cardamom", /cardamom/], ["clove", /clove/], ["mango", /mango/], ["peach", /peach/], ["passion fruit", /passion/], ["watermelon", /watermelon/], ["hibiscus", /hibiscus/], ["jasmine", /jasmine/], ["guava", /guava/], ["toffee", /toffee/], ["butterscotch", /butterscotch/], ["fruit", /fruit|juice|puree|berr|mango|peach|banana|melon|honeydew|passion|citrus|orange|lemon|bergamot|pineapple|guava/],
  ["brown sugar", /brown sugar/], ["corn syrup", /corn syrup/], ["red 40", /red #40?\b/], ["yellow 5", /yellow #5/], ["sodium benzoate", /sodium benzoate/], ["xanthan gum", /xanthan/], ["salt", /salt/], ["inulin", /inulin/], ["pectin", /pectin/], ["lecithin", /lecithin|soy/], ["carrageenan", /carrageenan/],
  ["natural flavors", /natural flavor/], ["caramel color", /caramel color/], ["honey", /\bhoney\b/], ["sugar", /(?<!zero )sugar(?! free)|cane|corn syrup|dextrose|juice (?:from )?concentrate/], ["sweeteners", /(?<!zero )sugar(?! free)|cane|stevia|sucralose|acesulfame|erythritol|monk fruit|inulin|corn syrup|dextrose|juice (?:from )?concentrate/],
];
/** Brands, kinds and items, and which items are that. */
const THING: [x: string, is: (p: Product) => boolean][] = [
  ...[...new Set(PRODUCTS.map((p) => p.brand))].map((brand): [string, (p: Product) => boolean] => [brand, (p) => p.brand === brand]),
  ["decaf", (p) => /decaf/i.test(p.name)], ["sugar free", (p) => /sugar free|zero sugar/i.test(p.name)], ["coffee", (p) => p.layer === "coffee" || p.group === "Blended Coffee"], ["tea", (p) => p.layer === "tea" || p.group === "Blended Tea"], ["sauce", (p) => /sauce/i.test(p.name)], ["syrup", (p) => /syrup/i.test(p.name)],
  ["frappe", (p) => p.layer === "frappe" && p.group !== "Add-ins"], ["espresso", (p) => /espresso|crema/i.test(p.name)], ["green", (p) => /green|sencha|jasmine|matcha/i.test(p.name)], ["black", (p) => /black|english|earl|passion iced/i.test(p.name)], ["taro", (p) => p.id === "taro"], ["matcha", (p) => /matcha/i.test(p.name)],
  ["java chip", (p) => p.id === "java-chip"], ["red velvet", (p) => p.id === "red-velvet"], ["cotton candy", (p) => p.id === "cotton-candy"], ["honeydew", (p) => /honeydew/i.test(p.name)], ["chai", (p) => /chai/i.test(p.name)], ["super crema", (p) => /super crema/i.test(p.name)], ["kona fancy", (p) => /kona fancy/i.test(p.name)],
  ["french roast", (p) => /french roast/i.test(p.name)], ["earl grey", (p) => /earl grey/i.test(p.name)], ["white chocolate", (p) => /white chocolate/i.test(p.name)], ["colombian", (p) => /colombian/i.test(p.name)], ["vanilla bean", (p) => /vanilla bean/i.test(p.name)],
];
const WANTED = ["syrup", "coffee", "tea", "iced tea", "frappe powder", "smoothie", "sauce", "taro, mango syrup, earl grey and kona fancy"];

export function leftOut(note: Fail): number {
  let tried = 0;
  const page = (p: Product) => [p.name, INGREDIENTS.get(p.id), MENTIONS.get(p.id), p.warns.lists].join(" , ").toLowerCase().replace(/(?:peanut|cocoa) butter/g, (all) => all.replace(" butter", ""));
  for (const [x, food, is] of [...FOOD.map(([x, printed]) => [x, true, (p: Product) => printed.test(page(p))] as const), ...THING.map(([x, is]) => [x, false, is] as const)])
    for (const want of WANTED) {
      if (want === x || (want.endsWith("tea") && x === "tea") || (want.startsWith("frappe") && x === "frappe")) continue;
      const lists = new Map<string, string>();
      for (const way of want.includes(",") ? NOES.filter((one) => /^W(?:, no| without)/.test(one)) : NOES) {
        const q = way.replace("W", want).replace("X", x);
        // "No green tea" is the same words as "no" and "green tea".
        if (way.endsWith("X W") && (x === "green" || x === "black" || x === "white chocolate" || x === "decaf") && want !== "coffee") continue;
        tried += 1;
        const found = find(q);
        const all = [...found.items, ...found.related];
        for (const p of all) {
          // "No caramel syrup" is those syrups. The ones with caramel color aren't caramel syrup.
          if (is(p) && !(food && mayStay(x, q, p, found, true)) && !(want === "syrup" && way.endsWith("X W") && !/caramel syrup/i.test(p.name))) note(q, `lists ${p.id}`);
          else if (!is(p) && food && !INGREDIENTS.has(p.id) && !mayStay(x, q, p, found, false)) note(q, `lists ${p.id}, whose page prints no ingredients`);
        }
        const gone = find(want);
        if (all.length === 0 && !(food ? /^(?:Our|The supplier|We can’t confirm an? .+ without )/.test(found.heading ?? "") : found.heading)) note(q, `says ${found.heading ?? "nothing"}`);
        if (food && all.length > 0 && !found.notes?.length && gone.items.some((p) => !INGREDIENTS.has(p.id) && !is(p)) !== (found.careful ?? false) && gone.related.length === 0) note(q, "doesn't say why the rest are gone");
        const key = `${found.items.map((p) => p.id).sort().join(" ")} | ${found.related.map((p) => p.id).sort().join(" ")} | ${want === "syrup" ? found.left?.join().toLowerCase().replace(/ syrup$| and caramel color$/, "") : found.left?.join()} | ${found.careful} | ${found.heading} | ${found.understood} | ${found.unsure}`;
        if (!(x === "caramel" && want === "syrup" && way.endsWith("X W"))) lists.set(key, q);
      }
      if (lists.size > 1) note(x, `finds ${lists.size} different lists: ${[...lists].map(([key, q]) => `${q} → ${key.slice(0, 160)}`).join(" /// ")}`);
    }
  return tried;
}

type Fail = (q: string, what: string) => void;
function lostWords(searches: string[], fail: Fail): { searches: number; messages: number; lost: number } {
  let count = 0;
  let bad = 0;
  for (const q of searches)
    for (const ask of messages(q)) {
      count += 1;
      for (const fault of faults(q, ask)) {
        bad += 1;
        fail(q, `a message ${fault}: ${preview(ask).replace(/\n+/g, " / ")}`);
      }
    }
  return { searches: searches.length, messages: count, lost: bad };
}

/** Searches made from the list itself, so no name, size or brand depends on someone thinking of it. */
function generated(fail: Fail): string[] {
  const made: string[] = [];
  let turn = 0;
  const run = (q: string, p: Product, whole = true) => {
    made.push(q);
    const { items, related } = find(q);
    if (!whole) {
      if (!items.includes(p) && !related.includes(p)) fail(q, `doesn't show ${p.id}`);
    } else if (!items.includes(p)) fail(q, `doesn't find ${p.id}`);
    else if (items[0]?.name !== p.name || items[0].brand !== p.brand) fail(q, `lists ${items[0]?.name} first`);
  };
  PRODUCTS.forEach((p, i) => {
    const plain = p.name.replace(/[“”]/g, "");
    const name = plain.toLowerCase();
    for (const q of [p.name, `${p.brand} ${p.name}`, name, `do you have ${plain}?`, `we need ${name} please`, `3 cases of ${plain}`, `${name} x 10`]) {
      run(q, p);
      if (!find(q).understood) fail(q, "is only close, though every word is the item's");
    }
    for (const q of [`how much is ${plain}`, `we need ${plain} by Friday`, `is ${plain} in stock`]) {
      run(q, p);
      if (find(q).understood) fail(q, "passes over what else they said");
    }
    if (p.pack) run(`${plain} ${/^Box/.test(p.pack) ? /[\d.]+-?\u2060?.gallon|\d+ gallon|Box of \d+/.exec(p.pack)![0] : /^[\d.]+\s(?:lb|oz|kg)/.exec(p.pack)![0]}`, p);
    for (const more of LEFTOVERS) {
      const q = `${name} ${more}`;
      made.push(q);
      const { understood, heading } = find(q);
      if (understood && !heading) fail(q, "passes over what else they said");
    }
    // Every amount, size, grind and day together. The search runs on every seventh, so each item meets every kind of ending.
    for (const amount of ["", "2 bags of ", "a couple of cases of ", "5-6 cases of ", "2 1/2 cases of ", "a dozen "])
      for (const size of ["", "1 lb ", "5 lb ", "3 gallon "])
        for (const grind of ["", " ground", " whole bean"])
          for (const day of ["", " by May 6"]) {
            turn += 1;
            if (turn % 7 > 0) continue;
            const q = `${amount}${size}${name}${grind}${day}`;
            made.push(q);
            const { items, related, understood } = find(q);
            // "3 gallon tropical green iced tea" is the 3-gallon one, not the 1-gallon one.
            if (!items.includes(p) && !related.includes(p) && !(size && items.length > 0)) fail(q, `doesn't show ${p.id}`);
            if (understood && day) fail(q, "passes over what else they said");
          }
    for (const more of ["for 300 people", "every week", "by Friday", "and rice", "price"]) run(`${name} ${more}`, p, false);
    // Asked to leave it out, it's never what we list.
    const flavor = name.replace(/ (?:syrup|sauce)$/, "");
    if (/ (?:Syrup|Sauce)$/.test(plain)) {
      const not = `syrup without ${flavor.split(" ").at(-1)}`;
      made.push(not);
      const got = find(not);
      if (got.items.includes(p) || got.related.includes(p)) fail(not, "lists the one they can't have");
    }
    // Whatever its own page prints is in it, or near it, or to ask about: without that, it's never listed.
    const printed = [INGREDIENTS.get(p.id), MENTIONS.get(p.id), p.warns.lists, p.warns.facility, p.warns.askMilk ? "milk" : ""].filter(Boolean).join(", ");
    for (const one of new Set(printed.toLowerCase().split(/[,()[\]]|\band\b/).map((w) => w.replace(/[^\p{L}\p{N}&#% -]/gu, "").trim()).filter((w) => /\p{L}{3}/u.test(w) && !w.startsWith("less than"))))
      for (const not of [`${name} no ${one}`, `${name} without ${one}`]) {
        made.push(not);
        const got = find(not);
        // Named by its whole name, with only a flavor turned down, it's here with what its page says.
        if ((got.items.includes(p) || got.related.includes(p)) && !mayStay(one, not, p, got, true)) fail(not, "lists it");
      }
    // Two things in one search: both are there, and either one takes the whole text.
    const other = PRODUCTS[(i + 17) % PRODUCTS.length]!;
    for (const two of [`${plain} and ${other.name}`, `2 cases of ${plain}, 5 cases of ${other.name}`, `2 bags of ${plain} and 10 boxes of ${other.name} by 1/15`]) made.push(two);
    const asked = `is ${plain} halal?`;
    made.push(asked);
    const { items, heading } = find(asked);
    if (items.length > 0 || !heading) fail(asked, "claims it is");
  });
  for (const pack of new Set(PRODUCTS.map((p) => p.pack).filter(Boolean))) {
    made.push(pack);
    const { items } = find(pack);
    for (const p of PRODUCTS) if (p.pack === pack && !items.includes(p)) fail(pack, `copied from the page, doesn't find ${p.id}`);
  }
  for (const brand of new Set(PRODUCTS.map((p) => p.brand))) {
    made.push(brand);
    const { items } = find(brand);
    if (PRODUCTS.some((p) => p.brand === brand && !items.includes(p))) fail(brand, "misses some of its own");
  }
  for (const maker of [...MACHINE_BRANDS, ...PARTNERS])
    for (const more of [maker, `${maker} 3 units`, `3 cases ${maker}`, `2 boxes ${maker} by May 6`, `${maker} quote 3 units`, `a couple of ${maker}`, `not ${maker}`]) {
      made.push(more);
      if (more.startsWith("not ") && find(more).leads.some((lead) => lead.to || lead.ask?.about.length)) fail(more, "is about the one they ruled out");
    }
  for (const maker of MACHINE_BRANDS)
    for (const q of [`${maker} not working`, `our ${maker} is leaking`, `${maker} gasket`, `${maker} quote`, `${maker} service every month`]) {
      made.push(q);
      if (!find(q).leads.some((lead) => lead.to?.endsWith(`#${makerId(maker)}`))) fail(q, `doesn't open at ${maker}`);
    }
  return made;
}

/** One line for each thing that's wrong. Empty when the search does what it should. */
export function check(): { cases: number; messages: number; lost: number; refused: number; wrong: string[] } {
  const wrong: string[] = [];
  const all = [...REVIEWS, ...SENTENCES, ...LATER, ...ROUND_5, ...FRESH, ...SHORT, ...ROUND_6, ...FRESH_7, ...ROUND_8, ...FRESH_8, ...ROUND_9, ...FRESH_9, ...NEON_8, ...ROUND_10, ...NOES_10, ...FRESH_10, ...UNLISTED];
  const note = (q: string, what: string) => wrong.push(`“${q}”: ${what}`);
  const made = generated(note);
  const refused = leftOut(note);
  const later = round11(note, [...RULED_OUT.map(([q]) => q), ...LEFT.map(([q]) => q), ...NOES_10.map(({ q }) => q)]);
  const latest = round12(note, FRESH_12);
  round14(note);
  round15(note);
  round16(note);
  round17(note);
  round18(note);
  round19(note);
  const newest = round13(note, [...FRESH_16.map(([q]) => q), ...ROUND_16.flatMap(([, ...said]) => said), ...FRESH_15.map(([q]) => q), ...ROUND_15.map(([q]) => q), ...FRESH_14.map(([q]) => q), ...ROUND_14.map(([q]) => q), ...FRESH_13, ...RULED_OUT.map(([q]) => q), ...LEFT.map(([q]) => q), ...FRESH_11, ...FRESH_12, ...ROUND_11.map(([q]) => q), ...ROUND_12.map(([q]) => q)]);
  // Everyday words are never a misspelling of something here.
  for (const word of EVERYDAY) {
    if (respelled(word)) note(word, "is read as another word");
    const page = find(`${word} of taro`).leads.find((lead) => lead.to?.includes("#"));
    if (page && !/^(?:parts?|services?)$/.test(word)) note(word, `goes to ${page.title}`);
  }
  const words = lostWords([...[...JUST, ...SAME_AS, ...TOLD, ...LONG_18.map(([items, q]): [string, string] => [items, q])].flatMap(([, ...said]) => said), ...ROUND_17.flatMap(([, ...said]) => said), ...ROUND_16.flatMap(([, ...said]) => said), ...FRESH_16.map(([q]) => q), ...ROUND_15.map(([q]) => q), ...FRESH_15.map(([q]) => q), ...ROUND_14.map(([q]) => q), ...FRESH_14.map(([q]) => q), ...ROUND_13.map(([q]) => q), ...FRESH_13, ...ROUND_12.map(([q]) => q), ...FRESH_12, ...ROUND_11.map(([q]) => q), ...FRESH_11, ...all.map(({ q }) => q).filter((q) => q.trim()), ...ODD, ...made], note);

  // With nothing typed, the box opens with a question of ours, or empty with a hint.
  for (const ask of [...PRODUCTS.map((p) => askProduct(p)), ...onward("/archway/machines"), ...onward("/archway/printing")])
    if (ask.suggest || !(ask.question.endsWith("?") || (ask.question === "" && (ask.hint || ask.fields)))) note(ask.title, `opens with “${ask.question}”`);
  for (const q of UNDERSTOOD) if (!find(q).understood) note(q, "is only close");
  for (const q of MORE) if (find(q).understood) note(q, "passes over what else they said");
  for (const q of COUNTED) if (!find(q).sure) note(q, "is found but only called close");
  for (const q of NOT_HELD) if (find(q).unsure) note(q, `is held back over “${find(q).unsure!.join(", ")}”`);
  for (const q of STILL_HELD) if (!find(q).unsure) note(q, "is taken for plain");
  const ids = (found?: { items: Product[]; related: Product[] }) => [...(found?.items ?? []), ...(found?.related ?? [])].map((p) => p.id).sort().join(" ");
  for (const [q, items] of ONLIES) if (ids(find(q)) !== items) note(q, `lists ${ids(find(q)) || "nothing"}`);
  for (const [q, items] of AFTER_TAP) {
    const { unsure, shown } = find(q);
    if (!unsure) note(q, "is taken for plain");
    else if (ids(shown) !== items) note(q, `shows ${ids(shown) || "nothing"} after a tap`);
  }
  // Nor does any refusal the kit knows, or made up for this list, whichever item it's about.
  for (const q of [...REMARKS, ...SIX.flatMap((item) => kitList("NOT_PLAIN").map((line) => line.replaceAll("X", item)))]) {
    const { shown } = find(q);
    if (shown) note(q, `shows ${ids(shown)} after a tap`);
  }
  for (const q of ONLY_CLOSE) if (find(q).sure || find(q).understood) note(q, "is counted as found");
  for (const [q, says] of [["frappe no coffee", true], ["syrup no tea", false], ["frappe no taro", false]] as const) if ((find(q).byName ?? false) !== says) note(q, "is wrong about pages that don't print ingredients");
  // What the 84 product pages print, read 2026-12-26, and nothing worked out from it.
  const on = (is: (p: Product) => unknown, ids: string, what: string) => {
    const got = PRODUCTS.filter(is).map((p) => p.id).sort().join(" ");
    if (got !== ids) note(what, `is on ${got || "nothing"}`);
  };
  on((p) => p.warns.foods.includes("milk"), "green-tea-matcha java-chip puremade-caramel-sauce puremade-white-chocolate-sauce thai-tea", "milk");
  on((p) => p.warns.foods.includes("coconut"), "green-tea-matcha java-chip thai-tea", "coconut");
  on((p) => p.warns.facility, "green-tea-matcha java-chip thai-tea", "the facility line");
  on((p) => p.warns.askMilk, "chocolate-whey-protein vanilla-whey-protein", "“Ask about milk”");
  // Asked about a food, nothing whose page lists it is put forward unless they named it, and never as "closest".
  for (const q of ["coconut allergy", "coconut allergy Thai tea", "allergic to coconut, frappes?", "nut allergy java chip", "tree nut allergy frappe", "milk allergy frappe powder", "no dairy frappe", "soy allergy java chip"]) {
    const { items, related, relatedTitle } = find(q);
    if (items.length > 0) note(q, "lists something as fine");
    if (related.length > 0 && relatedTitle !== "You asked about") note(q, "calls it closest");
    for (const p of related) if (Object.keys(p.warns).length > 1 && !/thai|java/i.test(q)) note(q, `puts ${p.id} forward`);
  }
  for (const brand of PARTNERS) for (const q of [brand, `${brand} price list`]) if (find(q).partners?.[0] !== brand) note(q, "doesn't say it's one of their brands");
  for (const q of ["horchata", "crème brûlée", "lychee", "horchata syrup", "biscoff syrup", "salted egg flavor"]) if (!find(q).source) note(q, "doesn't offer to source it");
  for (const q of ["open during christmas week?", "gloves", "cups", "Karat"]) if (find(q).source) note(q, "offers to source it");
  for (const [q, item] of [["napkins", "napkins"], ["tumbler", "tumblers"], ["java jacket", "jackets"], ["packaging", "packaging"], ["print logo on cups", "cups"], ["cups", "cups"]] as const)
    if (new URL(find(q).leads[0]?.to ?? "", "https://x.test").searchParams.get("item") !== item) note(q, `doesn't open printing on ${item}`);
  // Every part of an order that isn't here is named, so none goes missing.
  for (const [q, missing] of [["5 cases taro 2 cases romaine", "2 cases romaine"], ["taro\nmatcha\n3 cases eggs", "3 cases eggs"], ["taro, eggs, matcha, milk", "eggs|milk"], ["3 cases of taro", ""], ["2 cases taro and 100 straws", ""], ["taro, matcha (no dairy), 100 cups", "taro"], ["turbo air fridge repair and napkins", "napkins"], ["vegan lotus mango, taro", "taro"], ["no vanilla, 2 cases taro and matcha", ""], ["kona, super crema, no lavazza", "super crema"], ["2 cases thai tea, kona, earl grey, sf vanilla, logo napkins, rancilio repair", ""]] as const)
    if ((find(q).missing ?? []).join("|") !== missing) note(q, `leaves out ${(find(q).missing ?? []).join("|") || "nothing"}`);
  for (const [q, says] of SAYS) if (find(q).heading !== says) note(q, `is told “${find(q).heading ?? "nothing"}”`);
  for (const [q, says] of LEFT) if ((find(q).left ?? []).join("|") !== says) note(q, `says it left out ${(find(q).left ?? []).join("|") || "nothing"}`);
  for (const [q, says] of NOTES) if ((find(q).notes ?? []).join("|") !== says) note(q, `adds ${(find(q).notes ?? []).join("|") || "nothing"}`);
  const never = (q: string, ids: RegExp) => {
    const { items, related } = find(q);
    for (const p of [...items, ...related]) if (ids.test(p.id)) note(q, `lists ${p.id}`);
    for (const fault of messages(q).flatMap((ask) => faults(q, ask))) note(q, `a message ${fault}`);
  };
  for (const [q, ids] of RULED_OUT) never(q, ids);
  // Every brand against its own items, and every three items in a row.
  for (const brand of new Set(PRODUCTS.map((p) => p.brand))) {
    const theirs = PRODUCTS.filter((p) => p.brand === brand);
    for (const q of [...theirs.map((p) => `${p.name}, no ${brand}`), `coffee, tea, syrup or frappe, no ${brand}`, `anything but ${brand}, 2 cases taro`]) {
      const { items, related, heading } = find(q);
      for (const p of [...items, ...related]) if (p.brand === brand) note(q, `lists ${p.id}`);
      if (heading?.includes("Our ")) note(q, "talks about the one they ruled out");
    }
  }
  // A sentence that isn't a plain search shows nothing it matched. A plain one is never held back.
  const shows = (q: string) => {
    const { items, related, leads, partners = [], unsure } = find(q);
    return unsure ? [] : [...[...items, ...related].map((p) => p.name.toLowerCase()), ...partners, ...leads.filter((lead) => /machines|printing/.test(lead.to ?? "")).map((lead) => lead.title)];
  };
  for (const q of REMARKS) if (shows(q).length > 0) note(q, `shows ${shows(q)[0]}`);
  for (const q of PLAINLY) if (find(q).unsure) note(q, `is held back over “${find(q).unsure!.join(", ")}”`);
  const texted = TEXTED.filter((q) => find(q).unsure);
  if (texted.length > TEXTED.length / 10) note(`${texted.length} of ${TEXTED.length}`, `are held back: ${texted.map((q) => `${q} [${find(q).unsure!.join()}]`).join(" | ")}`);
  // Where to leave an order is part of it.
  const NOTE = "5 cases taro, 2 cases vanilla syrup";
  for (const q of [LONG, `${NOTE}, call when you are here, the front is locked`, `${NOTE}, leave it at the back door`, `${NOTE}. Ring the bell at the side gate`, `${NOTE}, loading dock is at the back of the building`, `${NOTE}, guard will open the gate`]) if (find(q).unsure) note(q, `is held back over “${find(q).unsure!.join(", ")}”`);
  // A symbol or Japanese beside the name says no as well as English does.
  for (const item of SIX) for (const no of ["👎", "❌", "なし", " なし", "いらない", " 抜き", "は不要です"]) if (shows(`${item}${no}`).some((name) => name.includes(item))) note(`${item}${no}`, "shows the one they turned down");
  for (const q of ["taro 抹茶", "taro 2ケースください", "super crema ありますか"]) if (find(q).unsure) note(q, "is held back");
  const [refusals, plain] = [kitList("NOT_PLAIN"), kitList("PLAIN")];
  if (refusals.length < 150 || plain.length < 25) note("scripts/plain-check.mjs", "can't be read");
  for (const item of SIX) {
    // "Taro no 6 per case" turns down a case of six, and taro comes five to a case. Round 12 checks who that leaves.
    // "If no nuts, earl grey is fine" is read as leaving out nuts, and what's listed was checked for them.
    for (const q of refusals.filter((line) => line !== "X no 6 per case").map((line) => line.replaceAll("X", item))) if (!(/\bno nuts\b/.test(q) && /\bnuts\b/.test([...(find(q).left ?? []), ...(find(q).none ?? [])].join())) && shows(q).some((name) => name.includes(item))) note(q, "shows the one they turned down");
    for (const q of plain.map((line) => line.replaceAll("X", item))) if (find(q).unsure) note(q, `is held back over “${find(q).unsure!.join(", ")}”`);
  }
  const held = all.filter(({ q }) => find(q).unsure);
  if (held.length > all.length / 100) note(`${held.length} of ${all.length}`, `are held back: ${held.map(({ q }) => q).join(" | ")}`);
  const over = made.filter((q) => find(q).unsure);
  if (over.length > made.length / 50) note(`${over.length} of ${made.length}`, `made from the list are held back: ${over.filter((_, i) => i % Math.ceil(over.length / 25) === 0).map((q) => `${q} [${find(q).unsure!.join()}]`).join(" | ")}`);
  for (const q of ["latex free gloves", "powder free gloves", "latex free powder free gloves"]) if (shows(q).length > 0) note(q, "shows something");

  const short = (p: Product) => p.name.replace(/[“”]/g, "").replace(/, .*$/, "").toLowerCase();
  PRODUCTS.forEach((p, i) => {
    const three = [p, PRODUCTS[(i + 11) % PRODUCTS.length]!, PRODUCTS[(i + 29) % PRODUCTS.length]!];
    for (const and of ["or", "and"]) {
      const q = `everything, no ${short(three[0]!)}, ${short(three[1]!)} ${and} ${short(three[2]!)}`;
      const { items, related } = find(q);
      for (const one of three) if (items.includes(one) || related.includes(one)) note(q, `lists ${one.id}`);
    }
  });
  // Every flavor, spelled right, a letter short and a letter doubled.
  for (const flavor of ["vanilla", "caramel", "hazelnut", "strawberry", "raspberry", "blueberry", "coconut", "mango", "matcha", "macadamia", "watermelon", "honeydew", "pistachio"])
    for (const word of [flavor, flavor.slice(0, 3) + flavor.slice(4), `${flavor.slice(0, 4)}${flavor[3]}${flavor.slice(4)}`])
      for (const q of [`no ${word}`, `syrup without ${word} for us`, `no ${word} or peach`, `2 cases taro (no ${word}), 3 cases syrup`]) never(q, new RegExp(flavor));
  for (const q of ODD) {
    // The best of ten, in the search's own processor time, since the machine running this may be busy.
    const took = Math.min(
      ...Array.from({ length: 10 }, () => {
        const start = process.cpuUsage();
        find(q);
        const { user, system } = process.cpuUsage(start);
        return (user + system) / 1000;
      }),
    );
    if (took > 300) note(q.slice(0, 40), `takes ${Math.round(took)} ms`);
  }
  if (!preview(askProduct(PRODUCTS[0]!, LONG)).includes("the front is locked")) note("a long order", "loses its last words");

  for (const { q, n, has, near, to, maker, first, lines } of all) {
    const { items, related, leads, heading } = find(q);
    const fail = (what: string) => note(q, what);
    if (items.length !== n) fail(`${items.length} items, not ${n}: ${items.slice(0, 6).map((p) => p.id).join(", ")}`);
    for (const id of has ?? []) if (!items.some((p) => p.id === id)) fail(`missing ${id}`);
    if (typeof near === "number" && related.length !== near) fail(`${related.length} related, not ${near}`);
    if (Array.isArray(near)) for (const id of near) if (!related.some((p) => p.id === id)) fail(`${id} isn't under Related`);
    if (first && items[0]?.id !== first) fail(`lists ${items[0]?.id} first`);
    const goes = leads.find((lead) => lead.to)?.to?.replace(/\?[^#]*/, "");
    const want = maker === undefined ? to : `/archway/machines${maker && `#${maker}`}`;
    if (want && goes !== want) fail(`goes to ${goes ?? "nowhere"}, not ${want}`);
    if (lines !== undefined && leads.length !== lines) fail(`${leads.length} lines, not ${lines}`);
    if (heading && !plainly(heading)) fail(`is headed “${heading}”`);
  }
  return { cases: words.searches, messages: words.messages, lost: words.lost, refused: refused + later.refused + latest.refused + newest.refused, wrong };
}
