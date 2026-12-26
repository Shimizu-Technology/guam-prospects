import { askPartner, askProduct, askMaker, ANOTHER, LABEL, makerId, messageFor, NEEDS, type Ask } from "./ask";
import { MACHINE_BRANDS, PARTNERS, PRODUCTS, type Product } from "./data";
import { EVERYDAY } from "./everyday";
import { find, respelled } from "./find";

/**
 * What the search must find, and the message it must write. Run with `npm run test:archway`.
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
  /** The question in the box. One of our own short ones, when nothing they typed is left over. */
  says?: string;
  /** Where the first link goes. */
  to?: string;
  /** Words that have to appear in the message's details. */
  keeps?: string;
  /** Said under Related. */
  note?: string;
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
  c("pure made", 12), c("puremade", 12), c("teazone", 0, { says: "Which Tea Zone items do you carry, and what sizes do they come in?" }), c("teazone syrup", 0),
  c("macha", 2, { has: MATCHA }), c("6-8 oz", 2, { has: ["japanese-sencha-tea-box-of-50", "english-breakfast"] }), c("6–8 oz", 2), c("6–\u20608 oz", 2), c("3-gallon", 3), c("3‑gallon", 3),
  c("lavaza", 4), c("hazlenut", 2, { near: 2 }), c("expresso", 3), c("carmel", 4, { near: 2 }), c("rasberry", 2, { near: 1 }), c("cappucine", 4, { has: CAPPUCCINE }), c("cappucino", 0, { near: CAPPUCCINE }), c("cappuccino", 0, { near: [...CAPPUCCINE, "lavazza-super-crema"] }),
  // Bags, beans, roasts
  c("3 lb bag", 7, { has: ["taro", "green-tea-matcha"], near: CAPPUCCINE }), c("3.5 lb bag", 0, { near: ["hot-cocoa"] }), c("4 lb bag", 0, { near: ["tiger-spice-chai"] }), c("5 lb bag", 4), c("5lb", 4), c("50 lb", 0),
  c("whole bean", 10, { has: LAVAZZA }), c("whole beans", 10, { has: LAVAZZA }), c("lavazza whole bean", 4), c("arabica", 5, { near: ["lavazza-dek-decaf-espresso"] }), c("arabica coffee", 5, { has: ["kona-fancy"] }), c("medium roast", 4, { has: ["kona-fancy"] }), c("dark roast", 2),
  c("green tea", 7, { has: ["organic-spring-jasmine"] }), c("black tea", 8),
  // Diet
  c("vegan", 2, { has: LOTUS }), c("gluten free", 9, { has: LOTUS }), c("caffeine free", 4), c("halal", 0), c("halal syrup", 0),
  // Kinds
  c("syrups", 28, { near: 3 }), c("syrup", 28, { near: 3 }), c("caramel syrup", 1, { near: 3 }), c("chocolate syrup", 0, { near: ["puremade-dark-chocolate-sauce", "puremade-white-chocolate-sauce"] }),
  c("smoothies", 5, { near: ["vanilla-whey-protein", "cafe-caramel-latte"] }), c("coffees", 10, { near: 6 }), c("teas", 15, { near: 4 }), c("energy drink", 0, { near: LOTUS }), c("sauce", 3),
  // Prices
  c("Matcha price", 2), c("how much is taro", 1), c("torani price", 31), c("price", 0, { says: "Can you send us your prices?" }),
  // Machines
  c("Rancilio parts", 0, { says: "", keeps: "Maker: Rancilio; Need: Parts" }),
  c("Egro service", 0, { says: "", keeps: "Maker: Egro; Need: Service" }),
  c("espresso machine repair", 0, { keeps: "Need: Service" }),
  c("grinder", 0), c("ice machine", 0), c("blender", 0), c("vitamix", 0), c("bunn", 0),
  c("rancilio", 0, { to: "/archway/machines#rancilio" }),
  // Cups and supplies keep the brand, the size and the thing
  c("Karat cups", 0), c("Karat", 0, { says: "Which Karat items do you carry, and what sizes do they come in?" }), c("Tea Zone boba", 0), c("16 oz cups", 0), c("24 oz cold cups", 0),
  c("cups and lids", 0), c("8oz hot cups with lids", 0), c("black label 5lb", 1, { has: ["black-label"] }),
  c("boba", 0), c("straws", 0), c("lids", 0), c("K-Cups", 0), c("water filter", 0), c("cup sealer", 0), c("cup carrier", 0),
  // Delivery and business
  c("delivery to Saipan", 0, { says: "Do you deliver to Saipan, and what does it cost?" }), c("palau delivery", 0, { says: "Do you deliver to Palau, and what does it cost?" }), c("saipan", 0, { says: "Do you deliver to Saipan, and what does it cost?" }), c("delivery", 0),
  c("wholesale", 0), c("training", 0), c("jobs", 0), c("hours", 0, { to: "/archway/contact" }),
  // Nothing to read
  c("☕", 0), c("???", 0), c("---", 0), c("   ", 84), c("", 84),
  // Another item than the one asked for
  c("sugar free mango", 0, { near: ["mango-syrup", "puremade-mango-syrup"] }), c("decaf tea", 0, { near: ["chamomile-citrus", "wild-berry-hibiscus"] }),
  c("ube", 0), c("lavender syrup", 0, { near: 0 }), c("pumpkin spice", 0),
  // Unchanged from round 4
  c("3 gallon", 3), c("1 gallon", 3), c("1.5 gallon", 1), c("matcha", 2), c("decaf", 2), c("earl gray", 1), c("sugar free", 7), c("zero sugar", 3), c("dr smoothie", 6), c("dr. smoothie", 6), c("creme", 11), c("whole bean espresso", 3), c("big train", 6), c("hot chocolate", 2), c("peanutbutter", 1),
];

/** Sizes, amounts and whole sentences, as a café would write them. */
const SENTENCES: Case[] = [
  c("1 case of taro", 1), c("2 cases vanilla syrup", 1, { near: 2 }), c("24 bottles of vanilla syrup", 1, { near: 2 }), c("12 pack", 1), c("box of 50", 4), c("50 ct", 4), c("a dozen strawberry syrup", 2), c("six per case", 7),
  c("matcha 5 lb", 0, { near: MATCHA }), c("16 oz matcha", 0, { near: MATCHA }), c("lavazza 1 kg", 0, { near: LAVAZZA }), c("vanilla syrup 750ml", 0, { near: 3 }),
  c("two pound taro", 0, { near: ["taro"] }), c("5 pound colombian", 1, { near: 1 }), c("half gallon", 2), c("1/2 gallon", 2),
  c("do you have treet?", 0), c("need rice by Friday", 0), c("do you carry oat milk?", 0), c("i'm looking for vanilla syrup", 1, { near: 2 }), c("what coffees do you have?", 10),
  c("taro, matcha", 3), c("taro and rice", 1), c("taro, straws", 1), c("can you fix my grinder?", 0), c("is taro gluten free?", 0, { near: ["taro"] }),
  c("do you deliver to Dededo?", 0), c("where are you located?", 0, { to: "/archway/contact" }), c("what do you have?", 84),
];

/** Forty searches tried after the rest passed. The first three were wrong the first time. */
const LATER: Case[] = [
  c("what's the price of lavazza super crema", 1), c("vanilla and caramel syrup", 2, { near: 5 }), c("hello", 0),
  c("hazelnut syrup sugar-free", 2), c("colombian coffee 5lb", 1, { near: 1 }), c("blue berry syrup", 1), c("matcha powder 1kg", 1), c("earl grey tea bags", 0, { near: ["organic-earl-grey"] }), c("frozen bean", 4), c("david rio chai", 1), c("harney", 5), c("white peach", 1),
  c("peach tea", 0, { near: ["peach-syrup"] }), c("jasmine green tea", 1), c("vegan smoothie", 2), c("dairy free creamer", 0), c("espresso pods", 0), c("12oz cold cups with dome lids", 0), c("paper straws", 0),
  c("turbo chef service", 0, { keeps: "Maker: Turbo Chef; Need: Service" }), c("wilbur curtis brewer parts", 0, { keeps: "Maker: Wilbur Curtis; Need: Parts" }), c("coffee grinder repair", 0), c("robot coupe blade", 0, { keeps: "Maker: Robot Coupe; Need: Parts" }),
  c("how much does delivery cost to tinian?", 0), c("do you ship to palau", 0), c("cost of 16oz cups", 0), c("custom napkins", 0, { to: "/archway/printing" }),
  c("strawberry bannana", 1), c("kona cofee", 1), c("chamomille", 1), c("monster energy", 0), c("red velvet cake", 0), c("loose tea", 0), c("tea bags 50", 2), c("gluten-free chai", 0, { near: ["tiger-spice-chai"] }), c("refund policy", 0),
  c("can I visit your showroom?", 0), c("ceremonial matcha", 0, { near: MATCHA }), c("cinnamon powder", 0), c("3lb whey", 2),
  // A second forty, of which these four were wrong the first time
  c("machine installation", 0), c("minimum order for delivery", 0), c("mango and strawberry puree", 3), c("hot cups 12 oz 1000 count", 0),
  c("deliver to philippines", 0, { says: "Do you deliver to the Philippines, and what does it cost?" }), c("italian espresso", 0, { near: ["lavazza-gran-espresso"] }), c("cold brew coffee", 0, { near: 10 }), c("service my turbo air fridge", 0, { keeps: "Maker: Turbo Air; Need: Service" }), c("50 bags english breakfast", 1), c("black coffee", 1),
];

const SUGAR_FREE = PRODUCTS.filter((p) => p.group === "Sugar Free Syrups" || p.group === "Puremade Zero Sugar").map((p) => p.id);

/** Every search named in the round 5 reviews. Whole questions go in as they were typed. */
const ROUND_5: Case[] = [
  // Something's wrong with a machine
  c("our espresso machine is not heating up", 0, { keeps: "Need: Service" }), c("coffee machine won't turn on", 0, { keeps: "Need: Service" }),
  c("our grinder is making a loud noise", 0, { keeps: "Need: Service" }), c("need someone to look at my espresso machine", 0, { keeps: "Need: Service" }),
  c("freezer stopped working", 0, { keeps: "Need: Service", lines: 2 }), c("steam wand clogged", 0, { keeps: "Need: Service" }), c("ice machine leaking", 0, { keeps: "Need: Service" }),
  c("our blender is down", 0, { keeps: "Need: Service" }), c("error on the coffee machine", 0, { keeps: "Need: Service" }), c("someone to fix our grinder", 0, { keeps: "Need: Service" }),
  c("turbo air freezer not cooling", 0, { keeps: "Maker: Turbo Air; Need: Service", to: "/archway/machines?need=service&for=turbo+air+freezer+not+cooling#turbo-air" }),
  c("my rancilio is leaking", 0, { keeps: "Maker: Rancilio; Need: Service" }), c("my blender is not working", 0),
  c("emergency repair", 0, { keeps: "Need: Service" }), c("preventive maintenance", 0, { keeps: "Need: Service" }),
  c("who can repair a La Marzocco in Tumon?", 0, { keeps: "Need: Service" }), c("do you install machines in Saipan", 0),
  c("robot coup blade", 0, { keeps: "Maker: Robot Coupe; Need: Parts" }), c("robot coup", 0, { to: "/archway/machines?for=robot+coup#robot-coupe" }), c("need a new gasket for Rancilio", 0, { keeps: "Maker: Rancilio; Need: Parts" }),
  c("do you service espresso machines", 0), c("Can you repair a La Marzocco espresso machine?", 0),
  c("Do you have a service technician in Saipan?", 0), c("can you fix my rancilio", 0, { keeps: "Maker: Rancilio; Need: Service" }),
  c("machine parts", 0),
  // Finding what's there
  c("3 cases of 100% crushed strawberry", 2, { first: "100-crushed-strawberry" }), c("3 cases of 100% crushed mango", 1, { first: "100-crushed-mango" }), c("100 percent crushed mango", 1),
  c("sugar-free syrup for diabetics", 0, { near: SUGAR_FREE }), c("for diabetics", 0, { near: SUGAR_FREE }),
  c("do you sell anything without caffeine", 4), c("no caffeine", 4), c("What's the best coffee for a hotel breakfast buffet?", 10),
  c("drip coffee", 1, { has: ["lavazza-filtro-classico"] }), c("drip", 1, { has: ["lavazza-filtro-classico"] }), c("chai tea latte", 1, { has: ["tiger-spice-chai"] }), c("cookies and cream frappe", 0, { near: 0 }),
  c("how much is a case of torani vanilla syrup", 1, { near: 2 }),
  c("ground coffee for drip machine", 6, { has: ["black-label", "kona-fancy"] }), c("capuccino", 0, { near: CAPPUCCINE }),
  c("6 bags per case", 2, { near: ["lavazza-filtro-classico"], note: "The page doesn’t say bags." }),
  // The need goes with the item
  c("Is the taro powder dairy free?", 0, { near: ["taro"] }), c("is thai tea dairy free", 0, { near: ["thai-tea"], note: "Its page lists milk." }), c("dairy free", 0), c("kosher", 0),
  // Places, hours, printing and whole questions
  c("Marshall Islands", 0, { says: "Do you deliver to the Marshall Islands, and what does it cost?" }), c("Are orders over $50 free to Saipan?", 0, { lines: 2 }),
  c("do you deliver to Honolulu free", 0), c("how much for free delivery", 0),
  c("are you open during lunch", 0, { to: "/archway/contact", lines: 2 }), c("noon", 0, { to: "/archway/contact" }), c("12pm", 0, { to: "/archway/contact" }), c("weekend", 0, { to: "/archway/contact" }), c("are you open on saturday", 0, { to: "/archway/contact" }),
  c("do you print custom cups", 0, { to: "/archway/printing", lines: 1 }), c("how do i order wholesale", 0),
  c("do you sell oat milk", 0), c("do you have oat milk or almond milk", 0),
  c("can you get lavender syrup", 0), c("do you carry monin syrup", 0), c("kirkland", 0),
  // Tried while fixing those
  c("we need 3 cases of taro by friday", 1), c("can I get 2 cases of super crema delivered to Saipan", 1), c("vanilla syrup for diabetics", 0, { near: 2 }),
  c("curtis brewer not brewing", 0, { keeps: "Maker: Wilbur Curtis; Need: Service" }), c("used espresso machine", 0), c("do you rent espresso machines", 0), c("do you have a discount for bulk orders", 0),
  c("beans for espresso machine", 3), c("cups for iced coffee", 0), c("creamer for coffee", 0, { near: 0 }), c("opening a new cafe need supplies", 0), c("water leaking from the machine", 0, { keeps: "Need: Service" }),
];

/** Sixty tried after all of that passed. 45 found the right thing the first time; no message lost a word. */
const FRESH: Case[] = [
  c("hi do u guys carry taro powder", 1, { first: "taro" }), c("need 5 cases vanilla syrup asap", 1, { near: 2 }), c("price list pls", 0), c("whats ur cheapest coffee", 10), c("caramel sauce 4 gallons", 0, { near: ["puremade-caramel-sauce"] }),
  c("matcha for 40 people event saturday", 2), c("do you have smaller bags of lavazza", 3, { near: 1 }), c("sugar free vanilla or caramel", 0, { near: 4 }), c("oat milk by the case", 0, { near: 0 }), c("is the peanut butter powder vegan", 0, { near: ["pb2-original-powdered-peanut-butter"] }),
  c("our rancilio wont steam", 0, { keeps: "Maker: Rancilio; Need: Service" }), c("coffee machine making weird noise since yesterday", 0, { keeps: "Need: Service" }), c("egro touch screen dead", 0, { keeps: "Maker: Egro; Need: Service" }), c("need blade for robot coupe r2", 0, { keeps: "Maker: Robot Coupe; Need: Parts" }), c("how much to rent an espresso machine", 0),
  c("turbo chef oven price", 0, { keeps: "Maker: Turbo Chef; Need: Quote" }), c("can someone come clean our espresso machine every month", 0), c("ice machine for small cafe", 0), c("used grinder", 0), c("water filter for wilbur curtis brewer", 0, { keeps: "Maker: Wilbur Curtis" }),
  c("can you print our logo on 500 cups", 0, { to: "/archway/printing" }), c("napkins with our name", 0, { to: "/archway/printing" }), c("how long for printed cups", 0, { to: "/archway/printing" }), c("12 oz paper cups 2 cases", 0), c("boba straws", 0),
  c("free delivery to yigo?", 0, { lines: 2 }), c("do you ship to rota on fridays", 0), c("deliver to our hotel in tumon", 0), c("minimum for delivery", 0), c("can i pick up today", 0),
  c("what time do you close", 0, { to: "/archway/contact" }), c("are you open labor day", 0, { to: "/archway/contact" }), c("where is your store", 0, { to: "/archway/contact" }), c("open an account for my restaurant", 0), c("do you take credit card", 0),
  c("mango puree no sugar added", 0, { near: ["100-crushed-mango"] }), c("nut free syrup", 0), c("is matcha caffeine free", 0, { near: MATCHA }), c("dairy free frappe powder", 0), c("halal certified syrups", 0),
  c("earl gray 2 boxes", 1), c("iced tea 3 gallon 4 boxes", 3), c("jasmine", 1), c("hibiscus tea", 1), c("breakfast tea for 100 rooms", 2),
  c("whole bean decaf 5lb", 1), c("kona coffe ground", 1), c("strongest coffee you have", 1, { first: "black-label" }), c("espresso beans not dark", 0, { near: 3 }), c("super crema x3", 1),
  c("coconut", 2), c("blueberry smoothie", 0), c("strawberry banana smoothie mix", 1), c("mint syrup", 1), c("white choc sauce", 1),
  c("chocolate protein", 1), c("honeydew powder 2 bags", 1), c("pistachio not cappuccino", 0, { near: ["toasted-pistachio"] }), c("coffee samples before we order", 10), c("do you sell creamer or half and half", 0, { near: 0 }),
];

/** One word, a question, and days that look like sizes. */
const SHORT: Case[] = [
  c("rice", 0, { says: "rice" }), c("Karat cups", 0, { says: "Karat cups" }), c("how much is taro", 1), c("need rice by Friday", 0, { says: "need rice by Friday" }), c("where can I park?", 0),
  // Something they can't have: never listed, and always in the message
  c("syrup w/o nuts", 0, { near: 0 }), c("syrup without coconut", 0, { near: 0 }), c("no peanut frappe powder", 0, { near: 0 }), c("allergic to coconut", 0, { near: 0 }), c("hazelnut allergy", 0, { near: 0 }), c("not coconut syrup", 0, { near: 0 }), c("coffee without chocolate", 0, { near: 0 }), c("pork free", 0, { near: 0 }), c("taro no nuts", 0, { near: ["taro"] }), c("vanilla syrup no hazelnut", 0, { near: 3 }),
  c("taro by 1/5", 1), c("taro jan 15", 1), c("matcha by the 5th", 2), c("vanilla syrup 12/31", 1, { near: 2 }), c("1/2 gallon", 2), c("coffee by dec 20", 10),
];

const PRICE = "What’s the price, and do you have it now?";
const SIZES = "What sizes does this come in, how many to a case, and what’s the price?";
/** Every search named in the round 6 reviews. */
const ROUND_6: Case[] = [
  c("2 bags of black label 5 lb ground", 1), c("2 bags of Kona Fancy ground", 1), c("2 bags of Kona Fancy whole bean", 1), c("kona fancy ground", 1), c("5 lb Black Label", 1), c("1 lb Black Label", 1), c("2 bags of 5 lb Black Label", 1), c("3 bags 5 lb Black Label ground", 1),
  c("decaf 5 lb ground", 1), c("french roast whole bean", 1), c("jamaican blue mountain ground", 1), c("2 bags ground Colombian Supremo", 1), c("2 bags whole bean Colombian Supremo", 1), c("10 bags of Lavazza Super Crema whole bean", 1),
  c("Rancilio quote 3 units", 0, { says: "Rancilio quote 3 units", keeps: "Maker: Rancilio; Need: Quote" }), c("Rancilio quote 3 units by May 6", 0, { keeps: "Maker: Rancilio; Need: Quote" }), c("2 boxes Karat", 0, { says: "2 boxes Karat", keeps: "Brand: Karat" }), c("3 cases Tea Zone", 0, { says: "3 cases Tea Zone", keeps: "Brand: Tea Zone" }),
  c("2 bags of Super Crema and 10 boxes of green tea", 8, { has: ["lavazza-super-crema", "japanese-sencha-tea-box-of-50"], says: "2 bags of Super Crema and 10 boxes of green tea" }),
  c("a couple of cases of super crema", 1, { has: ["lavazza-super-crema"] }), c("couple cases of vanilla syrup", 1, { near: 2 }), c("can I get a couple bags of kona", 2), c("how many servings per bag of taro", 1, { has: ["taro"] }),
  c("Do you have taro?", 1), c("toranni vanila", 1, { near: 2 }), c("3 cases of 5 lb Colombian Supremo", 1, { first: "colombian-supremo", near: ["decaf-colombian-supremo"] }),
  c("machta", 2, { has: MATCHA }), c("machaa", 2, { has: MATCHA }), c("tapoica", 0, { near: 0, says: "tapoica" }), c("sugar free chocolate", 0, { says: "sugar free chocolate" }), c("2x caramel syrup", 1, { first: "caramel-syrup" }),
  c("milk White Chocolate Sauce", 0, { near: ["puremade-white-chocolate-sauce"], note: "Its page lists milk." }), c("dairy free White Chocolate Sauce", 0, { near: ["puremade-white-chocolate-sauce"], note: "Its page lists milk." }), c("dairy free Caramel Sauce", 0, { near: ["puremade-caramel-sauce"], note: "Its page lists milk." }),
  c("dairy free Thai Tea", 0, { near: ["thai-tea"], note: "Its page lists milk." }), c("dairy free Java Chip", 0, { near: ["java-chip"], note: "Its page lists milk." }), c("does thai tea contain milk?", 0, { near: ["thai-tea"], note: "Its page lists milk." }),
  c("2 cases of taro and 3 bags of matcha by 1/15", 3), c("2 cases taro and 4 bottles Torani caramel by Feb 1", 3), c("My Rancilio is broken, can you fix it by Friday?", 0, { keeps: "Maker: Rancilio; Need: Service" }), c("Is Thai tea dairy-free? My customer has a milk allergy.", 0, { near: ["thai-tea"], note: "Its page lists milk." }),
  c("5-lb coffee", 4), c("Rancilio leaking steam", 0, { keeps: "Maker: Rancilio; Need: Service" }), c("Can we get 4 cases of Frozen Bean Taro delivered by Thursday?", 1), c("Do you deliver 5 cases of taro to Saipan by next Friday?", 1), c("12 bottles Torani vanilla and 3 cases Lavazza Gran Espresso", 2),
  c("oat milk", 0), c("dairy free", 0), c("lactose free", 1), c("toranni", 31), c("strowberry", 5), c("taroo", 1), c("rancillio", 0), c("2 boxes tropical passion 3-gallon", 1),
  // What they ruled out is never the answer
  c("coffee, no Lavazza", 6, { first: "black-label" }), c("all coffee except decaf", 8), c("caramel but not the syrup", 3), c("not Torani", 0, { near: 0, says: "not Torani" }), c("colombian not decaf", 1, { near: 0 }), c("vanilla syrup not sugar free", 1, { near: 0 }),
  // Amounts we don't touch
  c("5-6 cases of taro", 1), c("5 or 6 cases of taro", 1), c("2 1/2 cases taro", 1), c("1/2 case taro", 1), c("taro 3 cases @ $20", 1), c("a case of taro", 1), c("vanilla, vanilla bean", 1), c("taro matcha vanilla", 6),
];

/** The question an item opens with, for a search that names it and nothing else, and for one that says more. */
const PICKED: [q: string, id: string, question: string][] = [
  ["lavaza", "lavazza-super-crema", PRICE], ["toranni vanila", "puremade-vanilla-syrup", SIZES], ["machta", "green-tea-matcha", PRICE], ["earl gray", "organic-earl-grey", SIZES], ["3 cases of 5 lb Colombian Supremo", "colombian-supremo", PRICE], ["we need taro please", "taro", PRICE],
  ["lavaza ground", "lavazza-super-crema", "lavaza ground"], ["Do you have taro?", "taro", "Do you have taro?"], ["taro?", "taro", "taro?"], ["sugar free mango", "mango-syrup", "sugar free mango"], ["vanilla syrup", "vanilla-bean", "vanilla syrup"], ["cappuccino", "red-velvet", "cappuccino"],
];

/** Sixty more, tried after all of that passed. 49 were right the first time; none lost a word. */
const FRESH_7: Case[] = [
  c("couple jugs of lotus", 2), c("need a few bags of thai tea by monday", 1), c("gran espresso 6 per case how much", 1), c("do u have decaf in whole bean", 2), c("1 lb kona whole bean", 1), c("black label 1lb whole bean 4 bags", 1), c("half a case of java chip", 1), c("dozen bottles hazelnut syrup", 2), c("10-12 bags of taro a month", 1),
  c("peanut butter powder 16 oz", 1), c("torani pumps", 0, { near: 0 }), c("syrup pumps for 1 gallon jugs", 0, { near: 0 }), c("vanilla frappe", 1), c("vanilla frappe powder not sugar free", 1), c("chai for hotel buffet, 200 guests", 1), c("can you match $18 on super crema", 0, { near: 1 }), c("hot choclate mix", 2), c("bluberry syrup", 1), c("passionfruit syrup", 1),
  c("green tea no matcha", 0), c("what size bags does the colombian come in", 1), c("is the kona 100% kona", 0, { near: 2 }), c("iced tea for a wedding on jan 30", 7), c("english breakfast 3 boxes and earl grey 2 boxes", 2), c("sencha", 1), c("strawberry puree or syrup", 4), c("strawberry purée", 2), c("lotus energy strawberry 2 jugs", 1),
  c("dr smothie mango", 1), c("harney and sons tea", 5), c("where do your beans come from", 10), c("do your frappe powders have caffeine", 0), c("sugar free syrups that arent torani", 0, { near: 0 }), c("soy milk", 0, { near: 0 }), c("does the peanut butter have peanuts", 1), c("nut free frappes for a school", 0),
  c("cups with lids 16oz 1000", 0), c("karat 16oz cups 2 cases", 0, { keeps: "Brand: Karat" }), c("print our logo on 12 oz hot cups", 0, { to: "/archway/printing" }), c("napkin printing minimum", 0, { to: "/archway/printing" }), c("tea zone tapioca 6 bags", 0, { keeps: "Brand: Tea Zone" }),
  c("rancillio classe 5 steam wand", 0, { keeps: "Maker: Rancilio; Need: Parts" }), c("wilbur curtis g3 brewer leaking from bottom", 0, { keeps: "Maker: Wilbur Curtis; Need: Service" }), c("egro machine price", 0, { keeps: "Maker: Egro; Need: Quote" }), c("our turbo chef says error f3", 0, { keeps: "Maker: Turbo Chef; Need: Service" }), c("robot coupe bowl for r2n", 0, { keeps: "Maker: Robot Coupe" }),
  c("do you service machines you didnt sell", 0, { keeps: "Need: Service" }), c("machine rental for event", 0), c("free delivery to dededo", 0, { lines: 2, to: "/archway/contact" }), c("deliver to agat on saturday", 0, { lines: 2, to: "/archway/contact" }), c("ship 4 cases to rota", 0, { lines: 2 }), c("are you open christmas eve", 0, { to: "/archway/contact" }),
  c("can i come by at 12:30", 0, { to: "/archway/contact" }), c("do you have a store", 0, { to: "/archway/contact" }), c("how to become a wholesale customer", 0), c("invoice from last month", 0), c("out of red velvet, need 2 more", 1), c("same order as last time", 0), c("whats new", 0, { says: "whats new" }), c("caramel macchiato stuff", 0),
];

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

/** The message as the sheet's preview writes it, down to the sender's line. */
const FROM = "Test Café · 671-555-0142";
const preview = (ask: Ask) => messageFor(ask, { question: ask.question, from: FROM });

/** What the rows settle: everything but the sizes and grinds they leave open, and nothing of ours outside them. */
const settled = (ask: Ask) =>
  [...ask.about.map(([label, value]) => (label === "Delivery to" ? `delivery to ${value}` : label === "Size" ? value.split(/, |[()]/).filter((part) => !/ or /.test(part)).join(" ") : value)), ask.about.some(([label]) => label === "Need") ? ask.title : "", ask.question].join("\n");

/** Our own short questions. Any other message has to be their text, to the letter. */
const OURS = new Set([
  ...PRODUCTS.map((p) => askProduct(p).question),
  ...PARTNERS.map((name) => askPartner(name).question),
  ...[...MACHINE_BRANDS, ANOTHER].flatMap((maker) => NEEDS.map((need) => askMaker(maker, need.label).question)),
  "Can you send us your prices?",
  "What does delivery cost, and what day could you deliver?",
  "We’d like to order for our café. How do we start?",
]);

/** Written out here on purpose, so a word added to the site's own list still has to be argued for. */
const FILLER = new Set("a an the of any some need want i im we please thank thanks hi hello hey".split(" "));
const bare = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u00ad\u200b-\u200d\u2060'’]/g, "")
    .toLowerCase()
    .replace(/(\d)\.(\d)/g, "$1p$2")
    .replace(/%/g, " percent ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const stem = (word: string) => word.replace(/(smooth|cook)ies$/, "$1ie").replace(/ies$/, "y").replace(/(ch|sh|x|ss|z)es$/, "$1").replace(/s$/, "");

/** Misspellings that a row spells right. */
const SPELT: Record<string, string> = {
  lavaza: "lavazza", toranni: "torani", vanila: "vanilla", machta: "matcha", machaa: "matcha", macha: "matcha", tapoica: "tapioca", taroo: "taro", teazone: "tea",
  hazlenut: "hazelnut", expresso: "espresso", carmel: "caramel", rasberry: "raspberry", cappucine: "cappuccine", gray: "grey", bannana: "banana", cofee: "coffee", chamomille: "chamomile", strowberry: "strawberry", bluberry: "blueberry", smothie: "smoothie",
};

/** Words they typed that the message doesn't carry. */
function lost(q: string, ask: Ask): string[] {
  if (ask.question === q.trim() && preview(ask).includes(`${LABEL}\n${q.trim()}\n`)) return [];
  const text = bare(settled(ask));
  const there = new Set(text.split(" ").map(stem));
  const joined = text.replace(/ /g, "").replace(/gallons?/g, "gal").replace(/pounds?|lbs/g, "lb").replace(/ounces?/g, "oz");
  const has = (w: string) => there.has(stem(w)) || (SPELT[w] !== undefined && there.has(SPELT[w])) || (/\d/.test(w) && joined.includes(w)) || (/^(?:lbs?|pounds?|gal|gallons?|ounces?)$/.test(w) && /\d(?:lb|gal|oz)/.test(joined));
  const gone = bare(q).split(" ").filter((w) => w && !FILLER.has(w) && !has(w));
  // A question or a price is more than its words.
  if (/[?$@]/.test(q)) gone.push("the sign");
  return gone;
}

function faults(q: string, ask: Ask): string[] {
  const out: string[] = [];
  const text = preview(ask);
  if (/undefined|null|NaN/.test(text)) out.push("has a hole in it");
  if (text.replace(q.trim(), "").includes("…")) out.push("has a blank in it");
  if (!text.includes(`\n${LABEL}\n`) && !text.startsWith(LABEL)) out.push("has no label");
  const gone = lost(q, ask);
  if (gone.length > 0) out.push(`loses “${gone.join(" ")}”`);
  // Their text to the letter, or one whole question of ours. Never both.
  if (ask.question !== q.trim() && !OURS.has(ask.question) && !/^Do you deliver to [^,?]+, and what does it cost\?$/.test(ask.question)) out.push("isn't theirs or ours");
  if (!/^Ask (?:a question$|for |about )/.test(ask.title)) out.push(`is titled “${ask.title}”`);
  if (ask.about.some(([label]) => /Looking for|Where/.test(label))) out.push("has a row that says it again");
  return out;
}

/** The machines page, reached from a search: what each of its rows would send. */
function onMachines(to: string): Ask[] {
  const { hash, searchParams } = new URL(to, "https://x.test");
  const maker = MACHINE_BRANDS.find((name) => `#${makerId(name)}` === hash) ?? ANOTHER;
  return NEEDS.map(({ label }) => askMaker(maker, label, searchParams.get("for") ?? ""));
}

/** Every message a search can lead to: the search itself, each line, the page a line goes to, and each item. Enter on Home opens the same search. */
function messages(q: string): Ask[] {
  const { items, related, leads, ask } = find(q);
  const pages = leads.flatMap(({ to }) => (to?.startsWith("/archway/machines?") && to.includes("for=") ? onMachines(to) : []));
  return [ask, ...leads.map((lead) => lead.ask), ...pages, ...[...items, ...related].map((p) => askProduct(p, q))].filter((one) => one !== undefined);
}

const HEADING = /^(?:We can’t tell from here\. Ask us\.)$/;

/** What people add to the name of a thing. */
const LEFTOVERS =
  "for 300 people|without shells|every week|by Friday|and rice|contain peanuts|no added salt|price|to Saipan|not the big one|for a wheat allergy|under $20|cheaper than Costco|open on Saturday|in bulk please|x 10|2%|with lids|for diabetics|broken bag last time|for my Rancilio|kosher|抹茶|by Jan 15|12/31|by the 5th|🙏".split("|");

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
    run(p.name, p);
    run(`${p.brand} ${p.name}`, p);
    run(plain.toLowerCase(), p);
    run(`do you have ${plain}?`, p);
    run(`how much is ${plain}`, p);
    run(`3 cases of ${plain}`, p);
    run(`we need ${plain} by Friday`, p);
    run(`is ${plain} in stock`, p);
    if (p.pack) run(`${plain} ${/^Box/.test(p.pack) ? /[\d.]+-?\u2060?.gallon|\d+ gallon|Box of \d+/.exec(p.pack)![0] : /^[\d.]+\s(?:lb|oz|kg)/.exec(p.pack)![0]}`, p);
    // The short message is only for a search the rows cover, and a question is never one.
    for (const bareName of [plain, `${p.brand} ${plain}`, `we need ${plain}`, `${plain} please`]) if (askProduct(p, bareName).question !== askProduct(p).question) fail(bareName, "doesn't get the short message");
    if (askProduct(p, `do you have ${plain}?`).question !== `do you have ${plain}?`) fail(plain, "rewrites their question");
    if (!askProduct(p, `3 cases of ${plain}`).about.some(([label, value]) => label === "Quantity" && value === "3 cases")) fail(plain, "loses the quantity");
    for (const more of LEFTOVERS) {
      const q = `${plain.toLowerCase()} ${more}`;
      made.push(q);
      if (askProduct(p, q).question !== q) fail(q, "isn't sent as typed");
    }
    // Every amount, size, grind and day, alone and together.
    const name = plain.toLowerCase();
    const open = p.pack.split(", ").filter((part) => / or /.test(part)).join(" ");
    for (const amount of ["", "2 bags of ", "a couple of cases of ", "5-6 cases of ", "2 1/2 cases of ", "a dozen "])
      for (const size of ["", "1 lb ", "5 lb ", "3 gallon "])
        for (const grind of ["", " ground", " whole bean"])
          for (const day of ["", " by May 6"]) {
            const q = `${amount}${size}${name}${grind}${day}`;
            const { question, about } = askProduct(p, q);
            const chosen = (size && open.includes(size.trim().replace(" ", "\u00a0"))) || (grind && open.includes(grind.trim()));
            if ((chosen || day || /couple|-|\/|dozen/.test(amount)) && question !== q) fail(q, "isn't sent as typed");
            if (question === q && about.some(([label]) => label === "Quantity")) fail(q, "says the amount twice");
            for (const fault of faults(q, askProduct(p, q))) fail(q, `a message ${fault}`);
            // The search itself runs on every seventh, so each item meets every kind of ending.
            turn += 1;
            if (turn % 7 > 0) continue;
            made.push(q);
            const { items, related } = find(q);
            // "3 gallon tropical green iced tea" is the 3-gallon one, not the 1-gallon one.
            if (!items.includes(p) && !related.includes(p) && !(size && items.length > 0)) fail(q, `doesn't show ${p.id}`);
          }
    for (const more of ["for 300 people", "without shells", "every week", "by Friday", "and rice", "price"]) run(`${plain.toLowerCase()} ${more}`, p, false);
    // Asked to leave it out, it's never what we list.
    const flavor = plain.toLowerCase().replace(/ (?:syrup|sauce)$/, "");
    if (/ (?:Syrup|Sauce)$/.test(plain)) {
      const not = `syrup without ${flavor.split(" ").at(-1)}`;
      made.push(not);
      const got = find(not);
      if (got.items.length > 0 || got.related.includes(p)) fail(not, "lists the one they can't have");
    }
    // Two things, or two amounts, are never split up.
    const other = PRODUCTS[(i + 17) % PRODUCTS.length]!;
    for (const two of [`${plain} and ${other.name}`, `2 cases of ${plain}, 5 cases of ${other.name}`, `2 bags of ${plain} and 10 boxes of ${other.name} by 1/15`]) {
      made.push(two);
      if (askProduct(p, two).question !== two || askProduct(other, two).question !== two) fail(two, "isn't sent as typed");
      const { note } = find(two);
      for (const [, quoted = ""] of note?.matchAll(/“([^”]*)”/g) ?? []) if (!two.includes(quoted)) fail(two, `quotes “${quoted}”, which nobody typed`);
    }
    const asked = `is ${plain} halal?`;
    made.push(asked);
    const { items, heading } = find(asked);
    if (items.length > 0 || !heading) fail(asked, "claims a match");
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
    for (const q of [`${maker} 3 units`, `3 cases ${maker}`, `2 boxes ${maker} by May 6`, `${maker} quote 3 units`, `a couple of ${maker}`, `not ${maker}`]) {
      made.push(q);
      const all = messages(q);
      if (all.length === 0 || all.some((ask) => ask.question !== q)) fail(q, "isn't sent as typed");
      if (q.startsWith("not ") && all.some((ask) => ask.about.length > 0)) fail(q, "is about the one they ruled out");
    }
  for (const maker of MACHINE_BRANDS) {
    for (const [q, need] of [[`${maker} not working`, "Service"], [`our ${maker} is leaking`, "Service"], [`${maker} gasket`, "Parts"], [`${maker} quote`, "Quote"], [`${maker} service every month`, "Service"]] as const) {
      made.push(q);
      const ask = find(q).leads.find((lead) => lead.ask)?.ask;
      if (!ask?.about.some(([label, value]) => label === "Need" && value === need)) fail(q, `asks “${ask ? preview(ask) : "nothing"}”`);
    }
  }
  return made;
}

/** One line for each thing that's wrong. Empty when the search does what it should. */
export function check(): { cases: number; messages: number; lost: number; wrong: string[] } {
  const wrong: string[] = [];
  const all = [...REVIEWS, ...SENTENCES, ...LATER, ...ROUND_5, ...FRESH, ...SHORT, ...ROUND_6, ...FRESH_7, ...UNLISTED];
  const note = (q: string, what: string) => wrong.push(`“${q}”: ${what}`);
  const made = generated(note);
  // Everyday words are never a misspelling of something here.
  for (const word of EVERYDAY) {
    if (respelled(word)) note(word, "is read as another word");
    const maker = find(`${word} of taro`).leads.find((lead) => lead.ask?.about.some(([label]) => label === "Maker"));
    if (maker && !/^(?:parts?|services?)$/.test(word)) note(word, `goes to ${maker.title}`);
  }
  const words = lostWords([...all.map(({ q }) => q).filter((q) => q.trim()), ...made], note);

  for (const [q, id, question] of PICKED) {
    const got = askProduct(PRODUCTS.find((p) => p.id === id)!, q).question;
    if (got !== question) note(q, `opens ${id} with “${got}”`);
  }

  for (const { q, n, has, near, says, to, keeps, note: under, first, lines } of all) {
    const { items, related, leads, ask, heading, relatedAs } = find(q);
    const said = ask ?? leads.find((lead) => lead.ask)?.ask;
    const fail = (what: string) => note(q, what);
    if (items.length !== n) fail(`${items.length} items, not ${n}: ${items.slice(0, 6).map((p) => p.id).join(", ")}`);
    for (const id of has ?? []) if (!items.some((p) => p.id === id)) fail(`missing ${id}`);
    if (typeof near === "number" && related.length !== near) fail(`${related.length} related, not ${near}`);
    if (Array.isArray(near)) for (const id of near) if (!related.some((p) => p.id === id)) fail(`${id} isn't under Related`);
    if (first && items[0]?.id !== first) fail(`lists ${items[0]?.id} first`);
    if (says !== undefined && said?.question !== says) fail(`asks “${said?.question ?? "nothing"}”, not “${says}”`);
    if (to && leads.find((lead) => lead.to)?.to !== to) fail(`goes to ${leads.find((lead) => lead.to)?.to ?? "nowhere"}, not ${to}`);
    if (lines !== undefined && leads.length !== lines) fail(`${leads.length} lines, not ${lines}`);
    if (heading && !HEADING.test(heading)) fail(`is headed “${heading}”`);
    if (under && relatedAs?.note !== under) fail(`notes “${relatedAs?.note}”, not “${under}”`);
    const details = said?.about.map(([label, value]) => `${label}: ${value}`).join("; ") ?? "";
    if (keeps && !details.includes(keeps)) fail(`the message says “${details}”, without “${keeps}”`);
  }
  return { cases: words.searches, messages: words.messages, lost: words.lost, wrong };
}
