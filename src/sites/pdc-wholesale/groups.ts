import type { Item } from "./data";
import { FLAVORED } from "./words";

/**
 * Words for a whole kind of thing, which few names say themselves: thighs are dark meat, kale is a leafy green and
 * a peach yogurt has fruit in it. Each has everything on the list that belongs to it, so a buyer who doesn't want
 * the kind is never shown one of them.
 */
export interface Group {
  /** What they call it, folded, after a "no". */
  said: RegExp;
  /** Only when the rest of what they typed says this: "dark" is thighs beside chicken, and a kind of chocolate elsewhere. */
  beside?: RegExp;
  has: (item: Item) => boolean;
}

const text = (item: Item) => `${item.brand} ${item.name}`.trim().toLowerCase();
const named = (pattern: RegExp, shelf = /./) => (item: Item) => shelf.test(item.category) && pattern.test(text(item));
const on = (shelf: RegExp) => (item: Item) => shelf.test(item.category);

const FRESH_FRUIT = /apple|avocado|cantaloupe|fruit(?!.*flowers)|grape|honeydew|kiwi|lemon|lime|mango|mandarin|orange|pineapple|melon|berr(?:y|ies)|longan|papaya|lychee|banana|peach/;
const LEAVES = /lettuce|kale|spinach|bokchoy|cabbage|gai lan|radicchio|watercress|arugula|endive|basil|bay leaves|cilantro|mint|parsley|sprouts?\b/;
const HERBS = /basil|bay leaves|cilantro|\bmint clam|parsley|rosemary|thyme|fennel/;
const PRODUCE = /^(?:fruit|vegetables|air-flown|bananas|frozen-veg)$/;
/** Shelves where what's in it isn't in the name: a "Rainbow" candy may be citrus, and "assorted" may be anything. */
const HIDES = (item: Item) => FLAVORED.has(item.category) || /yogurt|bagel|assorted|blend|\bmix(?:ed)?\b/i.test(item.name);
/** Belongs to it by name, or could and doesn't say. Both stay off. */
const orHides = (has: Group["has"]) => (item: Item) => has(item) || HIDES(item);

/** The same, and one that names its own flavor isn't hiding another: a "Watermelon" gum has no berries in its name to leave out. */
const orMayHide = (has: Group["has"]) => (item: Item) => has(item) || (HIDES(item) && (assorted(item) || !SAYS_WHICH.test(item.name)));

const FLAVOR = "(?: (?:flavou?r(?:ed|s)?|kinds?|types?|ones?))?";
const said = (words: string) => new RegExp(`^(?:${words})${FLAVOR}$`);
export const GROUPS: Group[] = [
  { said: said("dark(?: meats?)?|dark chicken(?: meat)?"), beside: /\b(?:meats?|chicken|turkey|poultry|manok)\b(?!.*\bchocolat)/, has: (item) => /^(?:poultry|frozen-meals)$/.test(item.category) && !/breast|\bwings?\b|drumette|waffle/i.test(item.name) },
  { said: said("white(?: meats?)?|white chicken(?: meat)?"), beside: /\b(?:meats?|chicken|turkey|poultry|manok)\b(?!.*\bchocolat)/, has: (item) => /^(?:poultry|frozen-meals)$/.test(item.category) && !/thigh|drumstick|\bleg|gizzard|liver|feet|tails|waffle/i.test(item.name) },
  { said: said("(?:loose )?leaf(?: lettuces?)?"), beside: /\blettuces?\b/, has: named(/lettuce .*leaf/) },
  { said: said("(?:leafy|salad) (?:greens?|vegetables?|veggies|things?)|greens|leaf(?:y)?(?: greens?)?|leaves"), has: orHides(named(LEAVES, PRODUCE)) },
  { said: said("(?:fresh )?herbs?"), has: orHides(named(HERBS, PRODUCE)) },
  { said: said("root (?:vegetables?|veggies|veg|crops?)|roots?|tubers?"), has: orHides(named(/beets|carrot|celeriac|daikon|ginger|jicama|parsnip|potato|radish|taro|\byam|onion|garlic|shallot|lobok/, PRODUCE)) },
  { said: said("tropicals?(?: fruits?)?|exotics?(?: fruits?)?"), beside: /\b(?:fruits?|produce|smoothies?|juices?|drinks?)\b/, has: orHides(named(/mango|papaya|pineapple|passion|dragon|lychee|longan|banana|kiwi|avocado|guava|calamansi|coconut|tropical/)) },
  { said: said("citrus(?: fruits?)?"), has: orMayHide(named(/^(?!.*bell pepper).*(?:orange|lemon|lime|grapefruit|mandarin|calamansi|yuzu|citrus)/)) },
  { said: said("berr(?:y|ies)"), has: orMayHide(named(/berr(?:y|ies)/)) },
  { said: said("melons?"), has: orMayHide(named(/melon|cantaloupe|honeydew/)) },
  { said: said("fruit(?:s|y)?"), has: orHides((item) => /^(?:fruit|air-flown|bananas|frozen-veg)$/.test(item.category) && FRESH_FRUIT.test(text(item))) },
  { said: said("vegetables?|veggies|veg"), has: orHides((item) => item.category === "vegetables" || (/^(?:air-flown|frozen-veg)$/.test(item.category) && !FRESH_FRUIT.test(text(item)))) },
  // The small ones, cut short and peeled.
  { said: said("baby(?:[- ]cut)? carrots?"), has: named(/carrots shortcut/) },
  { said: said("baby(?:[- ]cut)?"), beside: /\bcarrots?\b/, has: named(/carrots shortcut/) },
  { said: said("squash(?:es)?"), has: named(/squash|zucchini|kabocha/) },
  { said: said("mints?|minty"), has: (item) => /mint|winterf|polar ice/i.test(item.name) || (item.category === "gum" && !/melon|razz|cinnamon|fruit|strawberr|grape|bubble|hubba/i.test(text(item))) || assorted(item) },
  { said: said("red meats?"), has: (item) => /^(?:beef|pork)$/.test(item.category) || /lamb|duck/i.test(item.name) },
  { said: said("poultry|birds?"), has: (item) => (item.category === "poultry" && !/lamb/i.test(item.name)) || /chicken/i.test(item.name) },
  { said: said("processed(?: meats?| foods?)?"), has: (item) => /corned|patties|franks|links|ham\b|nuggets|processed/i.test(item.name) || !/^(?:beef|pork|poultry|seafood|philippine|fruit|vegetables|air-flown|bananas)$/.test(item.category) },
  { said: said("offal|organs?(?: meats?)?|innards|guts|variety meats?"), has: named(/liver|gizzard|tripe|feet|ears|snout|stomach|tendon|skin\b|tails|oxtail/) },
  { said: said("sausages?|hot ?dogs?"), has: named(/franks|links/) },
  { said: said("ground(?: (?:beef|meat|pork|chicken|turkey|lamb))?|(?:ham)?burgers?(?: meat)?|mince(?:d)?(?: meat)?"), has: named(/^(?!.*(?:bread|bun)).*(?:ground|patties)/) },
  { said: said("shell ?fish|crustaceans?"), has: named(/shrimp|prawns?|crab|lobster|oysters?/, /seafood|philippine/) },
  { said: said("sea ?food"), has: on(/^(?:seafood|philippine)$/) },
  { said: said("(?:salty |sweet )?snacks?|junk(?: food)?"), has: on(/^(?:cookies|chips|chocolate|candy|gum|ice-cream|frozen-meals)$/) },
  { said: said("sweets?|sweet (?:things?|stuff|foods?)|sugary (?:things|stuff|snacks?)|desserts?"), has: (item) => /^(?:cookies|chocolate|candy|gum|ice-cream)$/.test(item.category) || /nutella|waffle|churro|sweet/i.test(`${item.brand} ${item.name}`) },
  { said: said("juices?"), has: (item) => item.category === "juice" || /juice/i.test(item.name) },
  { said: said("drinks?|beverages?"), has: (item) => /^(?:drinks|juice)$/.test(item.category) || /juice/i.test(item.name) },
  { said: said("(?:sparkling|fizzy|carbonated|soda|sodas|pop)(?: (?:drinks?|water|ones?))?"), has: named(/sparkling/) },
];
export const groupFor = (words: string, typed: string): Group | undefined => GROUPS.find((group) => group.said.test(words) && (group.beside?.test(typed) ?? true));

/** All of one color, when what they asked for is a whole shelf ("vegetables, no green"). */
const COLORS: Record<string, RegExp> = {
  green: /\bgreen\b|granny|^lime\b|honeydew|kiwi|avocado|lettuce (?!red)|kale|spinach|bokchoy|gai lan|cabbage chinese|watercress|arugula|endive|basil|bay leaves|cilantro|mint clam|parsley|rosemary|thyme|sprouts?\b|broccol|celery|zucchini|kabocha|acorn|chayote|asparagus|beans french|peas\b|okra|jalapeno|poblano|serrano|anaheim|tomatillo|leek/,
  red: /\bred\b|fuji|gala|strawberr|raspberr|^tomato\b|beets (?!golden)|radicchio|watermelon|grapefruit ruby|radish/,
  yellow: /\byellow\b|^lemon|banana|pineapple|^mango|gold|corn\b|squash spaghetti|butternut/,
  orange: /\borange\b|mandarin|carrot|cantaloupe|papaya|butternut|potato sweet|kabocha/,
  white: /\bwhite\b|^cauliflower$|daikon|lobok|jicama|parsnip|garlic|mushroom (?:button|cello)|taro|fennel/,
  purple: /\bpurple\b|eggplant|(?:cabbage|onion) red|radicchio|beets red|passion/,
  brown: /\bbrown\b|russet|shiitake|portobello|maitake|mushroom cello|ginger|taro/,
};
const WHOLE_SHELF = /\b(?:fruits?|vegetables?|veg|veggies?|produce|gulay|prutas)\b/;
/**
 * What belongs to a word without its name saying so: Granny Smith is green, a leg quarter is a leg and a thigh, and
 * Sour Patch Kids are gummies. By the stem of the word. Only read after a "no", so nothing here ever finds an item.
 */
const BELONGS: Record<string, Group["has"]> = {
  green: named(/^apple granny|^pepper (?:anaheim|jalapeno|poblano|serrano)|^squash (?:kabocha|hard acorn|chayote)|^kabocha|^zucchini/),
  red: named(/^apple (?:red|fuji)|^tomato|ketchup/),
  yellow: named(/^potato (?:yukon|fingerling)|^squash (?:spaghetti|butternut)/),
  gold: named(/yukon|golden/),
  golden: named(/yukon|\bgold\b/),
  // "Cello" doesn't say which color they are, so they aren't sure to be neither.
  white: named(/^mushroom (?:button|cello)|^cauliflower$/),
  brown: named(/^potato russet|^mushroom (?:shiitake|portobello|maitake|king|cello)/),
  purple: named(/^(?:cabbage|onion) red|^radicchio|^beets red/),
  // Tim Tams, fudge and a cookies and cream are all part chocolate.
  coffee: named(/coffee|jamocha/),
  chocolate: named(/choco|tim tam|fudge|mocha|rocky road|cookies? (?:& cream|monster)|twix|snickers|milky way|musketeers|m&m|mars pods|nutella|arnott's delta/),
  chicken: (item) => item.category === "poultry" && !/duck|lamb|turkey/i.test(item.name),
  leg: named(/drumstick|\bleg\b/, /poultry/),
  drumstick: named(/leg quarters/),
  thigh: named(/leg quarters/),
  quarter: named(/leg quarters/),
  whole: (item) => (item.category === "poultry" && /fryer|stewing|duck/i.test(item.name)) || (item.category === "philippine" && !/prawn/i.test(item.name)) || /parrot fish|pompano/i.test(item.name),
  steak: named(/ribeye|striploin|sirloin|short loin|flank/, /beef/),
  roast: named(/chuck roll|top round|knuckle|clod|brisket|pork butt|pork loin/),
  shoulder: named(/clod|chuck roll|pork butt/),
  loin: named(/loin|center cut \(bone/),
  chop: named(/center cut \(bone/),
  hard: named(/jolly rancher|(?:blow|drop|push|ring) pop|baby bottle|spree|sweetarts rolls|nerds (?!gummy)/, /candy/),
  large: named(/jumbo|colossal/, /vegetables/),
  gummi: named(/gumm|sour patch|sour punch|o['’](?:jelly|sour)/),
  chewi: named(/chew|gumm|sour patch|sour punch|skittles (?!gumm)|starburst|mamba|mike & ike|o['’](?:jelly|sour)/, /candy/),
  chew: named(/chew|gumm|sour patch|sour punch|skittles|starburst|mamba|mike & ike|o['’](?:jelly|sour)/, /candy/),
  lollipop: named(/(?:blow|drop|push|ring) pop|baby bottle/),
  sucker: named(/(?:blow|drop|push|ring) pop|baby bottle/),
  yogurt: named(/yogurt|yogo|lacto/),
  lemon: named(/lemon/),
  gum: named(/blow pop|\bgum\b/),
  sour: named(/sour|sweetarts|juicy drop/, /candy/),
  caramel: named(/caramel|snickers|milky way|twix|sugar bab|milk duds/),
  big: named(/jumbo|large|colossal|\bking\b(?!'s| oyster)|\bxl\b|mega|\bbig\b/),
  small: named(/\bsmall\b|\bsm\b|\bminis?\b/),
  mini: named(/\bminis?\b/),
  slice: named(/slice|\biws\b/),
  sliced: named(/slice|\biws\b/),
  popsicl: named(/popsicle|bomb pop|italian ice/),
};
/** Is this a word for a kind, whether or not the list ever says it? */
export const isKind = (word: string) => word in BELONGS;
export function belongs(item: Item, word: string, typed: string): boolean {
  const color = COLORS[word];
  return Boolean(BELONGS[word]?.(item)) || Boolean(color && WHOLE_SHELF.test(typed) && PRODUCE.test(item.category) && color.test(text(item)));
}

/** What a maker calls one of its own, and not something it's made of. */
export const VARIETY = /^(?:tropical|original|rainbow|wild|classic)$/;

/** One flavor, and the name says which. */
const ONE_FLAVOR = /watermelon|peach|kiwi|grape|green apple|o['’]sour soda|cinnamon|razz|raspberr|cherry lemonade|strawberry (?!vanilla)|strawberry$/i;
/** Ice cream whose name says what it's made of. A "Cookies & Cream" or a "Rocky Road" doesn't say what's under the rest. */
const ICE_CREAM_SAYS = /mint chocolate|jamocha|sherbet orange|chocolate ice cream$|real chocolate|peach|mango|the yogurt|watermelon|yuzu|yogurt bar|flower bar|punch bar|blue razz & cherry|^vanilla ice|bar (?:vanilla|chocolate)$/i;
/**
 * More than one flavor in it, or it doesn't say which: a flavor they don't want may be in there. Neapolitan is vanilla,
 * chocolate and strawberry, and a bag of Skittles is whatever's in the bag.
 */
export function assorted(item: Item): boolean {
  if (/assorted|variety|\bmix(?:ed)?\b/i.test(item.name)) return HIDES(item);
  if (/neapolitan|rainbow|tropical|(?:very|wild) berry|berry blast|gift set|out of this world|smoothie (?:red|orange) fruit|fruit (?:smoothie|& vegetable)|anti-ox|mega shot$|probio|\bseries$/i.test(item.name)) return FLAVORED.has(item.category);
  if (item.category === "candy") return !ONE_FLAVOR.test(item.name);
  if (item.category === "gum") return /juicy fruit|cobalt|\brain\b|ascent|red fruit|bubble gum tape|outrageous/i.test(text(item));
  return item.category === "ice-cream" && !ICE_CREAM_SAYS.test(item.name);
}

/** The name itself says which one it is: "Lemon Crisp", "Calamansi Hot Sauce", "Snickers Original". */
const SAYS_WHICH = /original|plain|vanilla|caramel|coconut|almond|peanut|hazelnut|butter\b|mint|lemon|lime|yuzu|honey|calamansi|habanero|donne|pepper|truffle|seaweed|salt|vinegar|chives|bacon|corn\b|wasabi|mala|chil[il]|chicken|cappuccino|latte|cold brew|mango|peach|apple|grape|orange|melon|kiwi|pineapple|guava|pomegranate|pear|berr|razz|cherry|cinnamon|ginger|mustard|ketchup|soy sauce|ranch|caesar|italian|french|chocolate|fuego|yogurt with|punch/i;
/** Assorted, unless what they don't want is only whether it's sour: a "Wild Berry" isn't the sour one. */
const ANY_KIND = /original|tropical|berry|watermelon|peach|grape|kiwi|green apple|cherry|cinnamon|fuego/i;
/**
 * "Cookies, no chocolate", "Skittles, no sour": does its own name say it's another flavor or another kind? One that doesn't say,
 * or has several in it, stays off.
 */
export function namesAnother(item: Item, refused: string[]): boolean {
  const name = refused.reduce((left, word) => left.replace(new RegExp(`\\b${word}\\w*`, "gi"), " "), `${item.name} `);
  if (refused.join(" ") === "sour") return !/sour|assorted|\bmix\b/i.test(name) && ANY_KIND.test(name);
  // "Skittles except tropical": the name of one of them, and nothing that's in the rest.
  if (refused.every((word) => VARIETY.test(word))) return !/assorted|variety|gift set/i.test(name);
  return !assorted(item) && !/assorted|variety|\bmix(?:ed)?\b|gift set/i.test(name) && SAYS_WHICH.test(name);
}
