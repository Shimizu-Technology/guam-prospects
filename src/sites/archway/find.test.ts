import { askProduct } from "./ask";
import { PRODUCTS } from "./data";
import { find } from "./find";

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
  c("3 lb bag", 12, { has: ["taro", "green-tea-matcha"] }), c("3.5 lb bag", 7, { has: ["hot-cocoa"] }), c("4 lb bag", 1, { has: ["tiger-spice-chai"] }), c("5 lb bag", 4), c("5lb", 4), c("50 lb", 0, { says: "Do you carry anything in 50 lb?" }),
  c("whole bean", 10, { has: LAVAZZA }), c("whole beans", 10, { has: LAVAZZA }), c("lavazza whole bean", 4), c("arabica", 5, { near: ["lavazza-dek-decaf-espresso"] }), c("arabica coffee", 5, { has: ["kona-fancy"] }), c("medium roast", 4, { has: ["kona-fancy"] }), c("dark roast", 2),
  c("green tea", 7, { has: ["organic-spring-jasmine"] }), c("black tea", 8),
  // Diet
  c("vegan", 2, { has: LOTUS, says: "Which of your items are vegan?" }), c("gluten free", 9, { has: LOTUS }), c("caffeine free", 4), c("halal", 0, { says: "Which of your items are halal?" }), c("halal syrup", 0, { says: "I’m looking for halal syrup. Which of your items fit?" }),
  // Kinds
  c("syrups", 28, { near: 3 }), c("syrup", 28, { near: 3 }), c("caramel syrup", 3, { near: ["puremade-caramel-sauce"] }), c("chocolate syrup", 0, { near: ["puremade-dark-chocolate-sauce", "puremade-white-chocolate-sauce"], says: "Can you source chocolate syrup for us?" }),
  c("smoothies", 5, { near: ["vanilla-whey-protein", "cafe-caramel-latte"] }), c("coffees", 10, { near: 6 }), c("teas", 15, { near: 4 }), c("energy drink", 0, { near: LOTUS, says: carry("energy drinks", "them") }), c("sauce", 3),
  // Prices
  c("Matcha price", 2, { says: "What’s the price of matcha?" }), c("how much is taro", 1, { says: "What’s the price of taro?" }), c("torani price", 31, { says: "What’s the price of Torani?" }), c("price", 0, { says: "What’s the price of … ?" }),
  // Machines
  c("Rancilio parts", 0, { says: "I can send a photo of the machine. The model is … and the part I need is … ", keeps: "Maker: Rancilio; Need: Parts" }),
  c("Egro service", 0, { says: "I can send a photo of the machine. The model is … and here’s what it’s doing: ", keeps: "Maker: Egro; Need: Service" }),
  c("espresso machine repair", 0, { says: `Can you service our espresso machine? ${service}`, keeps: "Need: Service" }),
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
  c("do you have treet?", 0, { says: carry("treet"), keeps: "do you have treet?" }), c("need rice by Friday", 0, { says: carry("rice"), keeps: "need rice by Friday" }), c("do you carry oat milk?", 0, { says: carry("oat milk") }), c("i'm looking for vanilla syrup", 3), c("what coffees do you have?", 10),
  c("taro, matcha", 3), c("taro and rice", 1, { says: carry("rice") }), c("taro, straws", 1, { says: stock("straws") }), c("can you fix my grinder?", 0, { says: `Can you fix my grinder? ${service}` }), c("is taro gluten free?", 0, { near: ["taro"], says: "Is taro gluten free?" }),
  c("do you deliver to Dededo?", 0, { says: "We’re in Dededo. What day could you deliver?" }), c("where are you located?", 0, { to: "/archway/contact" }), c("what do you have?", 84),
];

/** Forty searches tried after the rest passed. The first three were wrong the first time. */
const LATER: Case[] = [
  c("what's the price of lavazza super crema", 1, { says: "What’s the price of Lavazza super crema?" }), c("vanilla and caramel syrup", 6), c("hello", 0),
  c("hazelnut syrup sugar-free", 2), c("colombian coffee 5lb", 2), c("blue berry syrup", 1), c("matcha powder 1kg", 1), c("earl grey tea bags", 0, { near: ["organic-earl-grey"] }), c("frozen bean", 4), c("david rio chai", 1), c("harney", 5), c("white peach", 1),
  c("peach tea", 0, { near: ["peach-syrup"] }), c("jasmine green tea", 1), c("vegan smoothie", 2), c("dairy free creamer", 0), c("espresso pods", 0, { says: stock("espresso pods") }), c("12oz cold cups with dome lids", 0, { says: caseOf("12oz cold cups with dome lids") }), c("paper straws", 0),
  c("turbo chef service", 0, { keeps: "Maker: Turbo Chef; Need: Service" }), c("wilbur curtis brewer parts", 0, { keeps: "Maker: Wilbur Curtis; Need: Parts" }), c("coffee grinder repair", 0, { says: `Can you service our coffee grinder? ${service}` }), c("robot coupe blade", 0, { keeps: "Looking for: robot coupe blade" }),
  c("how much does delivery cost to tinian?", 0, { says: "Do you deliver to Tinian, and what does it cost?" }), c("do you ship to palau", 0, { says: "Do you deliver to Palau, and what does it cost?" }), c("cost of 16oz cups", 0, { says: "What’s the price of 16oz cups?" }), c("custom napkins", 0, { to: "/archway/printing" }),
  c("strawberry bannana", 1), c("kona cofee", 1), c("chamomille", 1), c("monster energy", 0, { says: carry("Monster energy") }), c("red velvet cake", 0), c("loose tea", 0), c("tea bags 50", 2), c("gluten-free chai", 0, { near: ["tiger-spice-chai"] }), c("refund policy", 0, { says: about("refund policy") }),
  c("can I visit your showroom?", 0, { says: "Can I visit your showroom?" }), c("ceremonial matcha", 0, { near: MATCHA }), c("cinnamon powder", 0), c("3lb whey", 2),
  // A second forty, of which these four were wrong the first time
  c("machine installation", 0, { says: "Can you install our machine? The make and model are … " }), c("minimum order for delivery", 0, { says: about("minimum order for delivery") }), c("mango and strawberry puree", 3), c("hot cups 12 oz 1000 count", 0, { says: "Do you carry hot cups 12 oz 1000 count, and what do they cost?" }),
  c("deliver to philippines", 0, { says: "Do you deliver to the Philippines, and what does it cost?" }), c("italian espresso", 0, { near: ["lavazza-gran-espresso"] }), c("cold brew coffee", 0, { near: 10 }), c("service my turbo air fridge", 0, { keeps: "Maker: Turbo Air; Need: Service" }), c("50 bags english breakfast", 1), c("black coffee", 1),
];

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

/** One line for each thing that's wrong. Empty when the search does what it should. */
export function check(): { cases: number; wrong: string[] } {
  const wrong: string[] = [];
  const all = [...REVIEWS, ...SENTENCES, ...LATER, ...UNLISTED];

  for (const p of PRODUCTS) {
    for (const q of [p.name, `${p.brand} ${p.name}`]) {
      const { items, want } = find(q);
      if (!items.includes(p)) wrong.push(`“${q}” doesn't find ${p.id}`);
      if (!askProduct(p, want).about.some(([, value]) => value === p.name)) wrong.push(`“${q}”: the message doesn't name it`);
    }
  }

  for (const { q, n, has, near, says, to, keeps } of all) {
    const { items, related, leads, ask } = find(q);
    const said = ask ?? leads.find((lead) => lead.ask)?.ask;
    const fail = (what: string) => wrong.push(`“${q}”: ${what}`);
    if (items.length !== n) fail(`${items.length} items, not ${n}: ${items.slice(0, 6).map((p) => p.id).join(", ")}`);
    for (const id of has ?? []) if (!items.some((p) => p.id === id)) fail(`missing ${id}`);
    if (typeof near === "number" && related.length !== near) fail(`${related.length} related, not ${near}`);
    if (Array.isArray(near)) for (const id of near) if (!related.some((p) => p.id === id)) fail(`${id} isn't under Related`);
    if (says && said?.question !== says) fail(`asks “${said?.question ?? "nothing"}”, not “${says}”`);
    if (to && leads.find((lead) => lead.to)?.to !== to) fail(`goes to ${leads.find((lead) => lead.to)?.to ?? "nowhere"}, not ${to}`);
    const details = said?.about.map(([label, value]) => `${label}: ${value}`).join("; ") ?? "";
    if (keeps && !details.includes(keeps)) fail(`the message says “${details}”, without “${keeps}”`);
    if (/On the list|undefined/.test(details)) fail(`the message says “${details}”`);
  }
  return { cases: all.length + PRODUCTS.length * 2, wrong };
}
