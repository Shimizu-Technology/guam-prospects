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
  has: (item: Item) => boolean;
}

const text = (item: Item) => `${item.brand} ${item.name}`.toLowerCase();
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

const FLAVOR = "(?: (?:flavou?r(?:ed|s)?|kinds?|types?|ones?))?";
const said = (words: string) => new RegExp(`^(?:${words})${FLAVOR}$`);
export const GROUPS: Group[] = [
  { said: said("dark(?: meats?)?|dark chicken(?: meat)?"), has: (item) => /^(?:poultry|frozen-meals)$/.test(item.category) && !/breast|\bwings?\b|drumette|waffle/i.test(item.name) },
  { said: said("white meats?|white chicken(?: meat)?"), has: (item) => /^(?:poultry|frozen-meals)$/.test(item.category) && !/thigh|drumstick|\bleg|gizzard|liver|feet|tails|waffle/i.test(item.name) },
  { said: said("(?:leafy|salad) (?:greens?|vegetables?|veggies|things?)|greens|leaf(?:y)?(?: greens?)?|leaves"), has: orHides(named(LEAVES, PRODUCE)) },
  { said: said("(?:fresh )?herbs?"), has: orHides(named(HERBS, PRODUCE)) },
  { said: said("root (?:vegetables?|veggies|veg|crops?)|roots?|tubers?"), has: orHides(named(/beets|carrot|celeriac|daikon|ginger|jicama|parsnip|potato|radish|taro|\byam|onion|garlic|shallot|lobok/, PRODUCE)) },
  { said: said("tropicals?(?: fruits?)?|exotics?(?: fruits?)?"), has: orHides(named(/mango|papaya|pineapple|passion|dragon|lychee|longan|banana|kiwi|avocado|guava|calamansi|coconut|tropical/)) },
  { said: said("citrus(?: fruits?)?"), has: orHides(named(/^(?!.*bell pepper).*(?:orange|lemon|lime|grapefruit|mandarin|calamansi|yuzu|citrus)/)) },
  { said: said("berr(?:y|ies)"), has: orHides(named(/berr(?:y|ies)/)) },
  { said: said("melons?"), has: orHides(named(/melon|cantaloupe|honeydew/)) },
  { said: said("fruit(?:s|y)?"), has: orHides((item) => /^(?:fruit|air-flown|bananas|frozen-veg)$/.test(item.category) && FRESH_FRUIT.test(text(item))) },
  { said: said("vegetables?|veggies|veg"), has: orHides((item) => item.category === "vegetables" || (/^(?:air-flown|frozen-veg)$/.test(item.category) && !FRESH_FRUIT.test(text(item)))) },
  { said: said("squash(?:es)?"), has: named(/squash|zucchini|kabocha/) },
  { said: said("mints?"), has: orHides(named(/mint|wintergreen|winterf|polar ice/)) },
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
export const groupFor = (words: string): Group | undefined => GROUPS.find((group) => group.said.test(words));

/** A flavor they don't want may be in anything that comes assorted. */
export const assorted = (item: Item) => HIDES(item) && /assorted|variety|\bmix(?:ed)?\b/i.test(item.name);
