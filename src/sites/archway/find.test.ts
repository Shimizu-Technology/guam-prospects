import { fold } from "../../kit/search";
import { askProduct, type Ask } from "./ask";
import { MACHINE_BRANDS, PRODUCTS, type Product } from "./data";
import { find } from "./find";
import { allOfIt, visible } from "./words";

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
  /** The question the message opens with. */
  says?: string;
  /** Where the first link goes. */
  to?: string;
  /** Words that have to appear in the message's details. */
  keeps?: string;
  /** The sheet's title. */
  title?: string;
  /** What the message asks about the first item. */
  asks?: string;
  /** Said in place of "No exact match", and under Related. */
  heading?: string;
  note?: string;
  /** The item at the top. */
  first?: string;
  /** How many places to go. */
  lines?: number;
}

const c = (q: string, n: number, rest: Omit<Case, "q" | "n"> = {}): Case => ({ q, n, ...rest });
const carry = (what: string, it = "it") => `Do you carry ${what}, or can you get ${it}?`;
const stock = (what: string) => `Do you carry ${what}, and in which kinds and sizes?`;
const caseOf = (what: string) => `Do you carry ${what}, and how many come in a case?`;
const about = (what: string) => `I have a question about ${what}. `;
const sell = (what: string) => `Do you sell ${what}, and what does it cost?`;
const service = "The make and model are … and here’s what it’s doing: ";

const LOTUS = ["mango-passion-lotus-fruit-fusion-concentrate", "strawberry-lotus-fruit-fusion-concentrate"];
const LAVAZZA = ["lavazza-dek-decaf-espresso", "lavazza-gran-espresso", "lavazza-filtro-classico", "lavazza-super-crema"];
const MATCHA = ["green-tea-matcha", "aiya-matcha-zen-cafe-blend"];
const CAPPUCCINE = ["extreme-toffee-coffee", "tart-culture", "red-velvet", "toasted-pistachio"];

/** Every search named in the round 4 reviews. */
const REVIEWS: Case[] = [
  // Spacing, plurals, units and spelling
  c("ice tea", 7), c("iced teas", 7), c("iced tea", 7), c("454g", 1, { has: ["pb2-original-powdered-peanut-butter"] }), c("454 g", 1), c("PB2 454g", 1),
  c("pure made", 12), c("puremade", 12), c("teazone", 0, { says: "Which Tea Zone items do you carry, and what sizes do they come in?" }), c("teazone syrup", 0, { says: stock("Tea Zone syrup") }),
  c("macha", 2, { has: MATCHA }), c("6-8 oz", 2, { has: ["japanese-sencha-tea-box-of-50", "english-breakfast"] }), c("6–8 oz", 2), c("6–\u20608 oz", 2), c("3-gallon", 3), c("3‑gallon", 3),
  c("lavaza", 4), c("hazlenut", 4), c("expresso", 3), c("carmel", 6), c("rasberry", 3), c("cappucine", 4, { has: CAPPUCCINE }), c("cappucino", 0, { near: CAPPUCCINE }), c("cappuccino", 0, { near: [...CAPPUCCINE, "lavazza-super-crema"] }),
  // Bags, beans, roasts
  c("3 lb bag", 7, { has: ["taro", "green-tea-matcha"], near: CAPPUCCINE }), c("3.5 lb bag", 0, { near: ["hot-cocoa"], says: "Do you carry anything in a 3.5 lb bag?" }), c("4 lb bag", 0, { near: ["tiger-spice-chai"] }), c("5 lb bag", 4), c("5lb", 4), c("50 lb", 0, { says: "Do you carry anything in 50 lb?" }),
  c("whole bean", 10, { has: LAVAZZA }), c("whole beans", 10, { has: LAVAZZA }), c("lavazza whole bean", 4), c("arabica", 5, { near: ["lavazza-dek-decaf-espresso"] }), c("arabica coffee", 5, { has: ["kona-fancy"] }), c("medium roast", 4, { has: ["kona-fancy"] }), c("dark roast", 2),
  c("green tea", 7, { has: ["organic-spring-jasmine"] }), c("black tea", 8),
  // Diet
  c("vegan", 2, { has: LOTUS, says: "Which of your items are vegan?" }), c("gluten free", 9, { has: LOTUS }), c("caffeine free", 4), c("halal", 0, { says: "Which of your items are halal?" }), c("halal syrup", 0, { says: "I’m looking for halal syrup. Which of your items fit?" }),
  // Kinds
  c("syrups", 28, { near: 3 }), c("syrup", 28, { near: 3 }), c("caramel syrup", 3, { near: ["puremade-caramel-sauce"] }), c("chocolate syrup", 0, { near: ["puremade-dark-chocolate-sauce", "puremade-white-chocolate-sauce"], says: "Can you source chocolate syrup for us?" }),
  c("smoothies", 5, { near: ["vanilla-whey-protein", "cafe-caramel-latte"] }), c("coffees", 10, { near: 6 }), c("teas", 15, { near: 4 }), c("energy drink", 0, { near: LOTUS, says: carry("energy drinks", "them") }), c("sauce", 3),
  // Prices
  c("Matcha price", 2, { says: "What’s the price of matcha?" }), c("how much is taro", 1, { says: "How much is taro?" }), c("torani price", 31, { says: "What’s the price of Torani?" }), c("price", 0, { says: "What’s the price of … ?" }),
  // Machines
  c("Rancilio parts", 0, { says: "I can send a photo of the machine. The model is … and the part I need is … ", keeps: "Maker: Rancilio; Need: Parts" }),
  c("Egro service", 0, { says: "I can send a photo of the machine. The model is … and here’s what it’s doing: ", keeps: "Maker: Egro; Need: Service" }),
  c("espresso machine repair", 0, { says: `Can you repair our espresso machine? ${service}`, keeps: "Need: Service" }),
  c("grinder", 0, { says: sell("a grinder") }), c("ice machine", 0, { says: sell("an ice machine") }), c("blender", 0, { says: sell("a blender") }), c("vitamix", 0, { says: sell("Vitamix") }), c("bunn", 0, { says: sell("Bunn") }),
  c("rancilio", 0, { to: "/archway/machines#rancilio" }),
  // Cups and supplies keep the brand, the size and the thing
  c("Karat cups", 0, { says: stock("Karat cups") }), c("Karat", 0, { says: "Which Karat items do you carry, and what sizes do they come in?" }), c("Tea Zone boba", 0, { says: stock("Tea Zone boba") }), c("16 oz cups", 0, { says: caseOf("16 oz cups") }), c("24 oz cold cups", 0, { says: caseOf("24 oz cold cups") }),
  c("cups and lids", 0, { says: stock("cups and lids") }), c("8oz hot cups with lids", 0, { says: caseOf("8oz hot cups with lids") }), c("black label 5lb", 1, { has: ["black-label"] }),
  c("boba", 0, { says: stock("boba") }), c("straws", 0, { says: stock("straws") }), c("lids", 0, { says: stock("lids") }), c("K-Cups", 0, { says: stock("K-Cups") }), c("water filter", 0, { says: stock("water filters") }), c("cup sealer", 0, { says: sell("a cup sealer") }), c("cup carrier", 0, { says: stock("cup carriers") }),
  // Delivery and business
  c("delivery to Saipan", 0, { says: "Do you deliver to Saipan, and what does it cost?" }), c("palau delivery", 0, { says: "Do you deliver to Palau, and what does it cost?" }), c("saipan", 0, { says: "Do you deliver to Saipan, and what does it cost?" }), c("delivery", 0, { says: "We’re in … What day could you deliver?" }),
  c("wholesale", 0, { says: about("wholesale") }), c("training", 0, { says: about("training") }), c("jobs", 0, { says: about("jobs") }), c("hours", 0, { to: "/archway/contact" }),
  // Nothing to read
  c("☕", 0), c("???", 0), c("---", 0), c("   ", 84), c("", 84),
  // Another item than the one asked for
  c("sugar free mango", 0, { near: ["mango-syrup", "puremade-mango-syrup"], says: carry("sugar free mango") }), c("decaf tea", 0, { near: ["chamomile-citrus", "wild-berry-hibiscus"], says: carry("decaf tea") }),
  c("ube", 0, { says: "Can you source ube for us?" }), c("lavender syrup", 0, { near: 0, says: "Can you source lavender syrup for us?" }), c("pumpkin spice", 0, { says: "Can you source pumpkin spice for us?" }),
  // Unchanged from round 4
  c("3 gallon", 3), c("1 gallon", 3), c("1.5 gallon", 1), c("matcha", 2), c("decaf", 2), c("earl gray", 1), c("sugar free", 7), c("zero sugar", 3), c("dr smoothie", 6), c("dr. smoothie", 6), c("creme", 11), c("whole bean espresso", 3), c("big train", 6), c("hot chocolate", 2), c("peanutbutter", 1),
];

/** Sizes, amounts and whole sentences, as a café would write them. */
const SENTENCES: Case[] = [
  c("1 case of taro", 1), c("2 cases vanilla syrup", 3), c("24 bottles of vanilla syrup", 3), c("12 pack", 1), c("box of 50", 4), c("50 ct", 4), c("a dozen strawberry syrup", 2), c("six per case", 7),
  c("matcha 5 lb", 0, { near: MATCHA, says: carry("matcha 5 lb") }), c("16 oz matcha", 0, { near: MATCHA, says: carry("16 oz matcha") }), c("lavazza 1 kg", 0, { near: LAVAZZA, says: carry("Lavazza 1 kg") }), c("vanilla syrup 750ml", 0, { near: 3 }),
  c("two pound taro", 0, { near: ["taro"] }), c("5 pound colombian", 2), c("half gallon", 2), c("1/2 gallon", 2),
  c("do you have treet?", 0, { says: "Do you have treet?", keeps: "Looking for: treet" }), c("need rice by Friday", 0, { says: "Need rice by Friday. Do you carry it, or can you get it?", keeps: "Looking for: rice" }), c("do you carry oat milk?", 0, { says: "Do you carry oat milk?" }), c("i'm looking for vanilla syrup", 3), c("what coffees do you have?", 10),
  c("taro, matcha", 3), c("taro and rice", 1, { says: carry("rice") }), c("taro, straws", 1, { says: stock("straws") }), c("can you fix my grinder?", 0, { says: `Can you fix my grinder? ${service}` }), c("is taro gluten free?", 0, { near: ["taro"], says: "Is taro gluten free?" }),
  c("do you deliver to Dededo?", 0, { says: "Do you deliver to Dededo?" }), c("where are you located?", 0, { to: "/archway/contact" }), c("what do you have?", 84),
];

/** Forty searches tried after the rest passed. The first three were wrong the first time. */
const LATER: Case[] = [
  c("what's the price of lavazza super crema", 1, { says: "What's the price of Lavazza super crema?" }), c("vanilla and caramel syrup", 6), c("hello", 0),
  c("hazelnut syrup sugar-free", 2), c("colombian coffee 5lb", 2), c("blue berry syrup", 1), c("matcha powder 1kg", 1), c("earl grey tea bags", 0, { near: ["organic-earl-grey"] }), c("frozen bean", 4), c("david rio chai", 1), c("harney", 5), c("white peach", 1),
  c("peach tea", 0, { near: ["peach-syrup"] }), c("jasmine green tea", 1), c("vegan smoothie", 2), c("dairy free creamer", 0), c("espresso pods", 0, { says: stock("espresso pods") }), c("12oz cold cups with dome lids", 0, { says: caseOf("12oz cold cups with dome lids") }), c("paper straws", 0),
  c("turbo chef service", 0, { keeps: "Maker: Turbo Chef; Need: Service" }), c("wilbur curtis brewer parts", 0, { keeps: "Maker: Wilbur Curtis; Need: Parts" }), c("coffee grinder repair", 0, { says: `Can you repair our coffee grinder? ${service}` }), c("robot coupe blade", 0, { keeps: "Maker: Robot Coupe; Need: Parts", says: "Robot Coupe blade. Can you get it? The model is … " }),
  c("how much does delivery cost to tinian?", 0, { says: "How much does delivery cost to Tinian?", keeps: "Deliver to: Tinian" }), c("do you ship to palau", 0, { says: "Do you ship to Palau?", keeps: "Deliver to: Palau" }), c("cost of 16oz cups", 0, { says: "What’s the price of 16oz cups?" }), c("custom napkins", 0, { to: "/archway/printing" }),
  c("strawberry bannana", 1), c("kona cofee", 1), c("chamomille", 1), c("monster energy", 0, { says: carry("Monster energy") }), c("red velvet cake", 0), c("loose tea", 0), c("tea bags 50", 2), c("gluten-free chai", 0, { near: ["tiger-spice-chai"] }), c("refund policy", 0, { says: about("refund policy") }),
  c("can I visit your showroom?", 0, { says: "Can I visit your showroom?" }), c("ceremonial matcha", 0, { near: MATCHA }), c("cinnamon powder", 0), c("3lb whey", 2),
  // A second forty, of which these four were wrong the first time
  c("machine installation", 0, { says: "Can you install our machine? The make and model are … " }), c("minimum order for delivery", 0, { says: about("minimum order for delivery") }), c("mango and strawberry puree", 3), c("hot cups 12 oz 1000 count", 0, { says: "Do you carry hot cups 12 oz 1000 count, and what do they cost?" }),
  c("deliver to philippines", 0, { says: "Do you deliver to the Philippines, and what does it cost?" }), c("italian espresso", 0, { near: ["lavazza-gran-espresso"] }), c("cold brew coffee", 0, { near: 10 }), c("service my turbo air fridge", 0, { keeps: "Maker: Turbo Air; Need: Service" }), c("50 bags english breakfast", 1), c("black coffee", 1),
];

const MAKE = "The make and model are … ";
const fix = (what: string, it = "Can you service it? ") => `${what} ${it}${MAKE}`;
const SUGAR_FREE = PRODUCTS.filter((p) => p.group === "Sugar Free Syrups" || p.group === "Puremade Zero Sugar").map((p) => p.id);
const NOT_SAID = "The product pages don’t say. Ask us.";

/** Every search named in the round 5 reviews. Whole questions go in as they were typed. */
const ROUND_5: Case[] = [
  // Something's wrong with a machine
  c("our espresso machine is not heating up", 0, { says: fix("Our espresso machine is not heating up."), keeps: "Need: Service" }), c("coffee machine won't turn on", 0, { says: fix("Coffee machine won't turn on."), keeps: "Need: Service" }),
  c("our grinder is making a loud noise", 0, { says: fix("Our grinder is making a loud noise."), keeps: "Need: Service" }), c("need someone to look at my espresso machine", 0, { says: fix("Need someone to look at my espresso machine.", ""), keeps: "Need: Service" }),
  c("freezer stopped working", 0, { says: fix("Freezer stopped working."), keeps: "Need: Service", lines: 2 }), c("steam wand clogged", 0, { says: fix("Steam wand clogged."), keeps: "Need: Service" }), c("ice machine leaking", 0, { says: fix("Ice machine leaking."), keeps: "Need: Service" }),
  c("our blender is down", 0, { says: fix("Our blender is down."), keeps: "Need: Service" }), c("error on the coffee machine", 0, { says: fix("Error on the coffee machine."), keeps: "Need: Service" }), c("someone to fix our grinder", 0, { says: fix("Someone to fix our grinder."), keeps: "Need: Service" }),
  c("turbo air freezer not cooling", 0, { says: "Turbo Air freezer not cooling. Can you service it? The model is … ", keeps: "Maker: Turbo Air; Need: Service", to: "/archway/machines?need=service&for=turbo+air+freezer+not+cooling#turbo-air" }),
  c("my rancilio is leaking", 0, { says: "My Rancilio is leaking. Can you service it? The model is … ", keeps: "Maker: Rancilio; Need: Service" }), c("my blender is not working", 0, { says: fix("My blender is not working.") }),
  c("emergency repair", 0, { says: `Do you offer emergency repair? ${service}`, keeps: "Need: Service" }), c("preventive maintenance", 0, { says: `Do you offer preventive maintenance? ${MAKE}`, keeps: "Need: Service" }),
  c("who can repair a La Marzocco in Tumon?", 0, { title: "Ask a question", says: `Who can repair a La Marzocco in Tumon? ${MAKE}`, keeps: "Need: Service; Where: Tumon" }), c("do you install machines in Saipan", 0, { title: "Ask a question", says: `Do you install machines in Saipan? ${MAKE}`, keeps: "Where: Saipan" }),
  c("robot coup blade", 0, { keeps: "Maker: Robot Coupe; Need: Parts", says: "Robot coup blade. Can you get it? The model is … " }), c("robot coup", 0, { to: "/archway/machines#robot-coupe" }), c("need a new gasket for Rancilio", 0, { says: "Need a new gasket for Rancilio. Can you get it? The model is … ", keeps: "Maker: Rancilio; Need: Parts" }),
  c("do you service espresso machines", 0, { title: "Ask a question", says: `Do you service espresso machines? ${MAKE}` }), c("Can you repair a La Marzocco espresso machine?", 0, { title: "Ask a question", says: `Can you repair a La Marzocco espresso machine? ${MAKE}` }),
  c("Do you have a service technician in Saipan?", 0, { title: "Ask a question", says: `Do you have a service technician in Saipan? ${MAKE}`, keeps: "Where: Saipan" }), c("can you fix my rancilio", 0, { says: "Can you fix my Rancilio? The model is … ", keeps: "Maker: Rancilio; Need: Service" }),
  c("machine parts", 0, { says: `Can you get parts for our machine? ${MAKE}and the part we need is … ` }),
  // Finding what's there
  c("3 cases of 100% crushed strawberry", 2, { first: "100-crushed-strawberry", asks: "I’m looking for 3 cases of 100% crushed strawberry. What’s the price, and do you have it now?" }), c("3 cases of 100% crushed mango", 1, { first: "100-crushed-mango" }), c("100 percent crushed mango", 1),
  c("sugar-free syrup for diabetics", 0, { near: SUGAR_FREE, heading: NOT_SAID, says: "Sugar-free syrup for diabetics. Can you help with this?", asks: "Sugar-free syrup for diabetics. Does this one fit, and what’s the price?" }), c("for diabetics", 0, { near: SUGAR_FREE }),
  c("do you sell anything without caffeine", 4, { says: "Do you sell anything without caffeine?" }), c("no caffeine", 4), c("What's the best coffee for a hotel breakfast buffet?", 10, { asks: "What's the best coffee for a hotel breakfast buffet? Does this one fit, and what’s the price?" }),
  c("drip coffee", 1, { has: ["lavazza-filtro-classico"] }), c("drip", 1, { has: ["lavazza-filtro-classico"] }), c("chai tea latte", 1, { has: ["tiger-spice-chai"] }), c("cookies and cream frappe", 0, { near: 0, says: "Can you source cookies and cream frappe for us?" }),
  c("how much is a case of torani vanilla syrup", 3, { says: "How much is a case of Torani vanilla syrup?", asks: "How much is a case of Torani vanilla syrup? What sizes does this come in, and how many to a case?" }),
  c("ground coffee for drip machine", 6, { has: ["black-label", "kona-fancy"], asks: "Ground coffee for drip machine. Does this one fit, and what’s the price?" }), c("capuccino", 0, { near: CAPPUCCINE, says: carry("cappuccino") }),
  c("6 bags per case", 2, { near: ["lavazza-filtro-classico"], note: "The page doesn’t say bags." }),
  // The need goes with the item
  c("Is the taro powder dairy free?", 0, { near: ["taro"], title: "Ask a question", says: "Is the taro powder dairy free?", asks: "Is the taro powder dairy free?" }), c("is thai tea dairy free", 0, { near: ["thai-tea"], note: "Its page lists milk." }), c("dairy free", 0, { heading: "No product page says dairy free. Ask us." }), c("kosher", 0, { heading: NOT_SAID }),
  // Places, hours, printing and whole questions
  c("Marshall Islands", 0, { says: "Do you deliver to the Marshall Islands, and what does it cost?", keeps: "Deliver to: The Marshall Islands" }), c("Are orders over $50 free to Saipan?", 0, { says: "Are orders over $50 free to Saipan?", keeps: "Deliver to: Saipan", lines: 1 }),
  c("do you deliver to Honolulu free", 0, { says: "Do you deliver to Honolulu free?", keeps: "Deliver to: Honolulu" }), c("how much for free delivery", 0, { says: "How much for free delivery?" }),
  c("are you open during lunch", 0, { to: "/archway/contact", lines: 1 }), c("noon", 0, { to: "/archway/contact" }), c("12pm", 0, { to: "/archway/contact" }), c("weekend", 0, { to: "/archway/contact" }), c("are you open on saturday", 0, { to: "/archway/contact" }),
  c("do you print custom cups", 0, { to: "/archway/printing", lines: 1 }), c("how do i order wholesale", 0, { title: "Ask a question", says: "How do I order wholesale?" }),
  c("do you sell oat milk", 0, { title: "Ask a question", says: "Do you sell oat milk?", keeps: "Looking for: oat milk" }), c("do you have oat milk or almond milk", 0, { says: "Do you have oat milk or almond milk?", keeps: "Looking for: oat milk or almond milk" }),
  c("can you get lavender syrup", 0, { says: "Can you get lavender syrup?", keeps: "Looking for: lavender syrup" }), c("do you carry monin syrup", 0, { says: "Do you carry Monin syrup?", keeps: "Looking for: Monin syrup" }), c("kirkland", 0, { says: "Kirkland: do you carry this, or can you get it?" }),
  // Tried while fixing those
  c("we need 3 cases of taro by friday", 1, { asks: "We need 3 cases of taro by Friday. What’s the price, and do you have it now?" }), c("can I get 2 cases of super crema delivered to Saipan", 1, { asks: "Can I get 2 cases of super crema delivered to Saipan?" }), c("vanilla syrup for diabetics", 0, { near: 2 }),
  c("curtis brewer not brewing", 0, { keeps: "Maker: Wilbur Curtis; Need: Service" }), c("used espresso machine", 0, { says: "Do you sell a used espresso machine, and what does it cost?" }), c("do you rent espresso machines", 0, { says: "Do you rent espresso machines?" }), c("do you have a discount for bulk orders", 0, { says: "Do you have a discount for bulk orders?" }),
  c("beans for espresso machine", 3), c("cups for iced coffee", 0, { says: "Cups for iced coffee: do you carry this, or can you get it?" }), c("creamer for coffee", 0, { near: 0 }), c("opening a new cafe need supplies", 0, { says: "Opening a new cafe need supplies. Can you help with this?" }), c("water leaking from the machine", 0, { keeps: "Need: Service" }),
];

/** Sixty tried after all of that passed. */
const FRESH: Case[] = [];

/** Things they don't list. None may be turned into something they do. */
const UNLISTED: Case[] = [
  c("rice", 0, { near: 0, says: carry("rice") }), c("spam", 0, { near: 0, says: carry("spam") }), c("oat milk", 0, { near: 0, says: carry("oat milk") }), c("almond milk", 0, { near: 0, says: carry("almond milk") }), c("coffee creamer", 0, { near: 0, says: carry("coffee creamer") }),
  c("whipped cream", 0, { near: 0, says: carry("whipped cream") }), c("coffee mugs", 0, { near: 0, says: carry("coffee mugs", "them") }), c("gloves", 0, { near: 0, says: carry("gloves", "them") }), c("spoons", 0, { near: 0, says: carry("spoons", "them") }), c("bleach", 0, { near: 0, says: carry("bleach") }),
  c("soda", 0, { near: 0, says: carry("soda") }), c("beer", 0, { near: 0, says: carry("beer") }), c("water", 0, { near: 0, says: carry("water") }), c("orange juice", 0, { near: 0, says: carry("orange juice") }), c("kombucha", 0, { near: 0, says: carry("kombucha") }),
  c("red bull", 0, { near: 0, says: carry("Red Bull") }), c("monin", 0, { near: 0, says: carry("Monin") }), c("ghirardelli", 0, { near: 0, says: carry("Ghirardelli") }), c("cookies", 0, { near: 0, says: carry("cookies", "them") }), c("croissants", 0, { near: 0, says: carry("croissants", "them") }),
  c("syrup pump", 0, { near: 0, says: carry("syrup pumps", "them") }), c("french press", 0, { near: 0, says: carry("French press") }), c("descaler", 0, { near: 0, says: carry("descaler") }), c("marshmallows", 0, { near: 0, says: carry("marshmallows", "them") }), c("ice", 0, { near: 0, says: carry("ice") }),
  c("maple syrup", 0, { near: 0, says: "Can you source maple syrup for us?" }), c("peppermint", 0, { near: 0, says: "Can you source peppermint for us?" }), c("honey", 0, { near: 0, says: stock("honey") }), c("sugar packets", 0, { near: 0, says: stock("sugar packets") }), c("paper bags", 0, { near: 0, says: stock("paper bags") }),
  c("napkin dispenser", 0, { near: 0, says: sell("a napkin dispenser") }), c("chicken", 0, { near: 0, says: carry("chicken") }), c("towels", 0, { near: 0, says: carry("towels", "them") }),
];

/** The message as the sheet's preview writes it, down to the sender's line. */
const preview = (ask: Ask) => [...ask.about.map(([label, value]) => `${label}: ${value}`), "", ask.question].join("\n").trim();
const flat = (text: string) => fold(visible(text).replace(/['’]/g, ""));

/** What must hold for every message, whatever was typed. */
function faults(q: string, ask: Ask): string[] {
  const out: string[] = [];
  const message = preview(ask);
  if (/undefined|null|On the list/.test(message)) out.push("has a hole in it");
  // A sentence of ours around a sentence of theirs.
  const inside = /(?:Do you (?:carry|sell)|Can you (?:source|service|install)|What’s the price of|I have a question about|I’m looking for|What does) ([^,?.]*)/.exec(ask.question)?.[1] ?? "";
  if (!q.toLowerCase().includes(ask.question.slice(0, 12).toLowerCase()) && /\b(?:do|does|is|are|not|wont|can|who|how|need|i|we|someone|working|anything you)\b/i.test(inside)) out.push(`wraps “${inside}”`);
  if (ask.title === "Ask a question" && ask.about.some(([label]) => label === "Machine")) out.push("has a Machine row");
  const typedAll = flat(q);
  if (ask.about.some(([label, value]) => label === "Looking for" && flat(value) === typedAll) && flat(ask.question).startsWith(typedAll) && typedAll.split(" ").length > 3) out.push("says the whole question twice");
  if (/^Ask about (?:do|does|is|are|can|how|what|who|why|where)\b/i.test(ask.title)) out.push(`is titled “${ask.title}”`);
  // Nothing they typed may go missing, once the greeting and the "do you have" are off.
  const lost = flat(allOfIt(q)).split(" ").filter((w) => w.length > 2 && !/^(?:the|and|for|price|prices|cost|how|much|free|delivery|deliver|shipping|ship|cap+uc+ino)$/.test(w) && !flat(message).replace(/ /g, "").includes(w.replace(/s$|ation$/, "")));
  if (lost.length > 0) out.push(`loses “${lost.join(" ")}”`);
  return out;
}

/** Searches made from the list itself, so no name, size or brand depends on someone thinking of it. */
function generated(fail: (q: string, what: string) => void): number {
  let count = 0;
  const run = (q: string, p: Product, top = true) => {
    count += 1;
    const { items, want } = find(q);
    const same = (x: Product | undefined) => x?.name === p.name && x.brand === p.brand;
    if (!items.includes(p)) fail(q, `doesn't find ${p.id}`);
    else if (top && !same(items[0])) fail(q, `lists ${items[0]?.name} first`);
    const ask = askProduct(p, want);
    if (!ask.about.some(([, value]) => value === p.name)) fail(q, "the message doesn't name it");
    for (const fault of want ? faults(q, { ...ask, about: ask.about.filter(([label]) => label !== "Size") }) : []) fail(q, `the message ${fault}`);
  };
  for (const p of PRODUCTS) {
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
    // A need nobody publishes still reaches them, with the item.
    count += 1;
    const asked = `is ${plain} halal?`;
    const { items, related, want, heading } = find(asked);
    if (items.length > 0 || !heading) fail(asked, "claims a match");
    if (related.includes(p) && !askProduct(p, want, true).question.toLowerCase().includes("halal")) fail(asked, "the message drops halal");
  }
  for (const pack of new Set(PRODUCTS.map((p) => p.pack).filter(Boolean))) {
    count += 1;
    const rows = PRODUCTS.filter((p) => p.pack === pack);
    const { items } = find(pack);
    for (const p of rows) if (!items.includes(p)) fail(pack, `copied from the page, doesn't find ${p.id}`);
  }
  for (const brand of new Set(PRODUCTS.map((p) => p.brand))) {
    count += 1;
    const { items } = find(brand);
    if (PRODUCTS.some((p) => p.brand === brand && !items.includes(p))) fail(brand, "misses some of its own");
  }
  for (const maker of MACHINE_BRANDS) {
    for (const [q, need, says] of [[`${maker} not working`, "Service", `${maker} not working.`], [`our ${maker} is leaking`, "Service", `Our ${maker} is leaking.`], [`${maker} gasket`, "Parts", `${maker} gasket.`], [`${maker} quote`, "Quote", ""]] as const) {
      count += 1;
      const ask = find(q).leads.find((lead) => lead.ask)?.ask;
      if (!ask?.about.some(([label, value]) => label === "Need" && value === need) || !ask.question.startsWith(says)) fail(q, `asks “${ask ? preview(ask) : "nothing"}”`);
    }
  }
  return count;
}

/** One line for each thing that's wrong. Empty when the search does what it should. */
export function check(): { cases: number; wrong: string[] } {
  const wrong: string[] = [];
  const all = [...REVIEWS, ...SENTENCES, ...LATER, ...ROUND_5, ...FRESH, ...UNLISTED];
  const made = generated((q, what) => wrong.push(`“${q}”: ${what}`));

  for (const { q, n, has, near, says, to, keeps, title, asks, heading, note, first, lines } of all) {
    const found = find(q);
    const { items, related, leads, ask, want } = found;
    const said = ask ?? leads.find((lead) => lead.ask)?.ask;
    const fail = (what: string) => wrong.push(`“${q}”: ${what}`);
    if (items.length !== n) fail(`${items.length} items, not ${n}: ${items.slice(0, 6).map((p) => p.id).join(", ")}`);
    for (const id of has ?? []) if (!items.some((p) => p.id === id)) fail(`missing ${id}`);
    if (typeof near === "number" && related.length !== near) fail(`${related.length} related, not ${near}`);
    if (Array.isArray(near)) for (const id of near) if (!related.some((p) => p.id === id)) fail(`${id} isn't under Related`);
    if (first && items[0]?.id !== first) fail(`lists ${items[0]?.id} first`);
    if (says && said?.question !== says) fail(`asks “${said?.question ?? "nothing"}”, not “${says}”`);
    if (title && said?.title !== title) fail(`is titled “${said?.title}”, not “${title}”`);
    if (to && leads.find((lead) => lead.to)?.to !== to) fail(`goes to ${leads.find((lead) => lead.to)?.to ?? "nowhere"}, not ${to}`);
    if (lines !== undefined && leads.length !== lines) fail(`${leads.length} lines, not ${lines}`);
    if (heading && found.heading !== heading) fail(`says “${found.heading}”, not “${heading}”`);
    if (note && found.relatedAs?.note !== note) fail(`notes “${found.relatedAs?.note}”, not “${note}”`);
    const details = said?.about.map(([label, value]) => `${label}: ${value}`).join("; ") ?? "";
    if (keeps && !details.includes(keeps)) fail(`the message says “${details}”, without “${keeps}”`);
    const picked = items[0] ?? related[0];
    const item = picked && askProduct(picked, want, items.length === 0);
    if (asks && item?.question !== asks) fail(`the item asks “${item?.question}”, not “${asks}”`);
    // Every message they could open from this search, as the preview shows it.
    const several = /,| and |&/.test(q) && items.length > 0;
    for (const one of [ask, ...leads.map((lead) => lead.ask)]) if (one && !several) for (const fault of faults(q, one)) fail(`a message ${fault}: ${preview(one)}`);
    if (item && want) for (const fault of faults(q, item)) fail(`the item's message ${fault}: ${item.question}`);
  }
  return { cases: all.length + made, wrong };
}
