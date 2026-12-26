import { dietRequest, saysNo } from "../../kit/diet";
import { splitOrder } from "../../kit/order";
import { unsureWords } from "../../kit/plain";
import { fold, searchItems } from "../../kit/search";
import { BREADS, BUSINESS, GROUPS, bread, type Bread } from "./data";

/**
 * The search on the bread page.
 *
 * `find` picks which breads to show. The line over them only counts them, or says they come
 * closest. It has no say in the message, which is always exactly what was typed (see `ask.ts`).
 *
 * `npm run test:american-bakery` checks both.
 */
export interface Found {
  line: string;
  /** Something the bakery publishes that answers the question, or that this page doesn't list it. */
  note?: string;
  /** The parts of a longer order that found nothing here, as typed. */
  rest?: string;
  /** Every word typed describes these. */
  breads: Bread[];
  /** Part of what was typed describes these. */
  near: Bread[];
  /** What these words found, when the sentence may mean something else. The page shows it only once it's asked for. */
  matched?: Found;
}

const named = (...names: string[]) => names.map(bread);

/* ---------- Words ---------- */

/** "eggs" and "egg" are one word. */
const single = (w: string) => (w.length > 4 && w.endsWith("ies") ? `${w.slice(0, -3)}y` : w.length > 4 && /(?:ss|x|z|ch|sh)es$/.test(w) ? w.slice(0, -2) : w.length > 3 && w !== "this" && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w === "loaves" ? "loaf" : w);

/** The only words that can be dropped, and only from the start: "Hi, do you have the ...". */
const LEAD_IN = new Set("hi hello hey hafa adai buenas aloha please pls do you u have has got sell carry make bake i we im id need want would like some any can could get me us order to send looking for just only also add give bring then actually wait sorry anything something everything".split(" "));
const ANYWHERE = new Set("a an the of please pls thanks thx salamat po only actually".split(" "));
/** "Do you have" is a lead-in. "Do the buns have seeds" is a question. */
const ASKS_YOU = new Map([
  ["do", ["you", "u", "we", "i"]],
  ["can", ["you", "u", "we", "i"]],
  ["could", ["you", "u", "we", "i"]],
  ["would", ["you", "u", "like"]],
  ["have", ["you", "u", "a", "an", "any", "the", "some"]],
]);

/** Which words are only a lead-in or a "please". */
function fillers(words: string[]): boolean[] {
  let leading = true;
  return words.map((w, i) => {
    const next = words[i + 1] ?? "";
    leading &&= LEAD_IN.has(w) || ANYWHERE.has(w);
    if (leading && i === 0 && ASKS_YOU.get(w)?.includes(next) === false) leading = false;
    return leading || ANYWHERE.has(w) || (w === "thank" && next === "you") || (w === "you" && words[i - 1] === "thank");
  });
}

/** Its whole name was typed, in one piece: "hot dog buns and 3 loaves of wheat" doesn't name the wheat hot dog buns. */
const spelledOut = (words: string[], b: Bread) => words.some((_, at) => nameOf(b).every((w, k) => words[at + k] === w || (w === "wheat" && /^whole(?:wheat|grain)$/.test(words[at + k] ?? ""))));
const typedWords = (typed: string) => oneWord(foldWell(typed)).split(" ").map(single);
const nameOf = (b: Bread) => wordsOf.get(b)!.name;
/** "Wheat hot dog buns" also spells "hot dog buns". Only the longer name was meant. */
const namesTyped = (words: string[], breads: Bread[]) => {
  const spelled = breads.filter((b) => spelledOut(words, b));
  return spelled.filter((b) => !spelled.some((o) => nameOf(b).length < nameOf(o).length && nameOf(b).every((w) => nameOf(o).includes(w))));
};
const family = (b: Bread) => b.name.split(",")[0];

/* ---------- Which breads ---------- */

/** Two-word names and other spellings become one word, in the list and in what's typed. */
const ONE_WORD: [RegExp, string][] = [
  [/\bloaves\b/g, "loaf"],
  [/\bhot ?dogs?\b|\bfrankfurters?\b|\bfranks?\b|\bwieners?\b/g, "hotdog"],
  [/\bham burgers?\b/g, "hamburger"],
  [/\bbuns? for (?:the )?(hotdog|hamburger|burger)s?\b/g, "$1 bun"],
  [/\b(hotdog|hamburger|burger)s? (?:rolls?|breads?)\b/g, "$1 bun"],
  [/\bthick(?:ly)? (?:cut|sliced?|slices)\b/g, "thickcut"],
  [/\bwhole ?wheat\b/g, "wholewheat"],
  [/\bwhole ?grains?\b/g, "wholegrain"],
  [/\b(?:smallest|smaller)\b/g, "small"],
  [/\b(?:largest|larger|biggest|bigger)\b/g, "large"],
  [/\bwith (?:the )?seeds?\b|\bseed(?:ed|s|y)?\b/g, "seeds"],
  [/\bun ?cut\b|\bun ?sliced\b|\bnot (?:sliced|cut)\b|\bno slic\w+\b|\bwhole\b/g, "uncut"],
  [/\bpan ?de ?sall?\b/g, "pandesal"],
  [/\bpan ?de ?lech?e\b/g, "pandeleche"],
  [/\bshoku ?pan\b/g, "shokupan"],
  [/\bflat ?breads?\b/g, "flatbread"],
  [/\bbread ?crumb?s?\b/g, "crumbs"],
  [/\bbread ?sticks?\b/g, "breadstick"],
  [/\bcup ?cakes?\b/g, "cupcake"],
  [/\bsour ?dough\b/g, "sourdough"],
  [/\bturn ?overs?\b/g, "turnover"],
  [/\bpie ?shells?\b/g, "pie crust"],
  [/\btoast(?:ing)? breads?\b|\bbread (?:for )?toast(?:ing)?\b/g, "toast"],
];
const oneWord = (text: string) => ONE_WORD.reduce((t, [from, to]) => t.replace(from, to), text);

/** What the shelf adds to each name: a loaf is bread even when its name doesn't say so. */
const SHELF: Record<Bread["group"], string> = { loaves: "bread", crumbs: "", buns: "bun", rolls: "roll", flat: "", sweet: "pastry sweet dessert", pies: "pie pastry dessert" };
const wordsOf = new Map(
  BREADS.map((b) => {
    const name = oneWord(fold(b.name.replace(/\d+-pack/, "")));
    return [b, { name: name.split(" ").map(single), all: new Set(`${name} ${oneWord(fold(b.also ?? ""))} ${SHELF[b.group]}`.split(" ").filter(Boolean).map(single)) }] as const;
  }),
);
const VOCABULARY = [...new Set([...wordsOf.values()].flatMap((w) => [...w.all]))];

/** Words for a whole kind of bread. On their own they don't point to one. */
const KINDS = new Set(["bread", "loaf", "bun", "roll", "toast", "pie", "pastry", "muffin"]);
/** Names strong enough that a bread carrying one is worth offering when the rest doesn't match. */
const NAMES = new Set("pullman texas sourdough roman sungrain crouton crumb hamburger burger hotdog brioche stick pandesal pandeleche leche dinner taro spanish focaccia pita english kababayan cupcake cinnamon turnover pumpkin custard crust star shokupan flatbread".split(" "));
/** Words that describe a bread. When one isn't in the list, the bread it describes is still near. */
const DESCRIBING = new Set(
  "mini small little large big jumbo giant long short round square thin thick thickcut soft crusty hard sliced white brown wheat wholewheat wholegrain plain seeds uncut toasted grilled frozen artisan homemade gourmet sweet regular extra super split classic original half pocket enriched".split(" "),
);
/** Other foods. They're never a misspelling of a bread, and nothing here is near them. */
const OTHER = new Set(
  ("bacon bagel ham egg rice ice milk tea coffee chip cracker cookie candy corn banana blueberry chocolate carrot bran pizza tortilla pasta noodle beef chicken turkey tuna fish spam sausage spring summer sushi paper toilet fruit cherry pecan " +
    "peach coconut ube mango donut doughnut croissant scone brownie waffle pancake biscuit pretzel sticky crusty toaster oven knife starter flour yeast sugar salt cheese jam jelly peanut lumpia burrito taco soda water juice breadstick rye oat multigrain wonder coco limon monay hopia ensaymada").split(" "),
);

/** Everyday words that are a letter or two from a bread: "what" isn't "wheat". They pick no bread, and always stay in the message. */
const EVERYDAY = new Set(
  ("gimme regularly off what when where which while with without work week weekly weekend every each many much more most best better next need price prices cost costs cheap bulk case cases box boxes bags pack packs pallet order orders ordering deliver delivery " +
    "delivered ship shipping pickup pick store stores hotel hotels school schools people party plate plan start stay stock still time today tomorrow monday tuesday wednesday thursday friday saturday sunday morning night month monthly " +
    "daily fresh from for free food foods into isnt just kids last late left less list local long look looking lunch supper make made market minimum must near open over paid pay pickup please post quote rate rest room rush said sale sample same save " +
    "date seal send serve serving shop show side some soon special stale staff take taste than that them then there these they thick thin this those three through under until used want warm water week well were will wholesale wrap your yours guests customers restaurant cafe kitchen church " +
    "this who whose write sound think mean kind spell seem seen mile shall metal speed sand smell hall shelf sick do does is are have your").split(" "),
);

/** The word they meant: itself, the start of one they're still typing, or a small slip like "broiche". */
function meant(w: string, last: boolean): string {
  if (VOCABULARY.includes(w) || OTHER.has(w) || DESCRIBING.has(w) || EVERYDAY.has(w)) return w;
  if (last && w.length > 2) {
    const started = VOCABULARY.filter((v) => v.startsWith(w));
    if (started.length === 1) return started[0]!;
  }
  // "Hot" isn't the start of "hotdog" here: "hot cross buns".
  return searchItems([...OTHER, ...VOCABULARY].filter((v) => v.length > 3 && !v.startsWith(w)), w, (v) => v)[0] ?? w;
}

/** One letter wrong, missing or extra. */
function oneSlip(a: string, b: string): boolean {
  if (a[0] !== b[0] || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  return [a.slice(i + 1) === b.slice(i + 1), a.slice(i + 1) === b.slice(i), a.slice(i) === b.slice(i + 1)].includes(true);
}

/** "Texs tost": too short to be sure of alone, but a bread with the rest of the words is one slip away. */
function meantTogether(tokens: string[]): string[] {
  const unsure = (w: string) => w.length > 2 && !VOCABULARY.includes(w) && !OTHER.has(w) && !DESCRIBING.has(w) && !EVERYDAY.has(w);
  if (tokens.length < 2 || !tokens.some(unsure)) return tokens;
  for (const { name, all } of wordsOf.values()) {
    const close = tokens.map((w) => (all.has(w) ? w : unsure(w) ? name.find((v) => oneSlip(w, v)) : undefined));
    if (close.every(Boolean) && new Set(close).size === close.length) return close as string[];
  }
  return tokens;
}

/* ---------- Sizes ---------- */

interface Size {
  oz?: number;
  inches?: number;
  count?: number;
  slices?: number;
  /** "By the piece", as the list says it. */
  sold?: string;
  /** A number after the bread with no unit: "texas toast 28". */
  bare?: number;
  /** Any other number, like "10 pan de sal". */
  other?: boolean;
}

const listedOz = (b: Bread) => Number(/(\d+) oz/.exec(b.pack)?.[1]) || undefined;
const listedInches = (b: Bread) => Number(/(\d+) inches/.exec(b.pack)?.[1]) || undefined;
const listedCount = (b: Bread) => Number(/(\d+) to a pack/.exec(b.pack)?.[1]) || undefined;

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** Pull the sizes out of what was typed, and hand back the words that are left. */
function takeSizes(text: string): { size: Size; rest: string } {
  const size: Size = {};
  let t = ` ${text.toLowerCase()} `
    .replace(/(?<![\d.] ?)(?:½|\b1\/2)(?= ?(?:loaf|loaves|pullman|japanese|wheat))/g, "half ")
    .replace(/(\d)\s*½|(\d)\s+1\/2/g, (_, a: string, b: string) => `${a ?? b}.5`)
    .replace(/½|\b1\/2/g, "0.5")
    .replace(/¼|\b1\/4/g, "0.25")
    .replace(/["”″]|''/g, " inch ")
    .replace(/\b(?:half (?:a )?|0\.5 )dozens?\b/g, "6")
    .replace(/\b(?:half (?:a )?|0\.5 )(?:pound|lb)s?\b/g, "8 oz")
    .replace(/\b(?:a|one|per) (?:pound|lb)\b/g, "16 oz")
    .replace(new RegExp(`\\b(${NUMBER_WORDS.join("|")})\\b(?=[ -](?:pack|pk|ct|count|piece|pc|inch|ounce|oz|pound|lb|dozen|bun|roll|loa))`, "g"), (w) => String(NUMBER_WORDS.indexOf(w)));
  const take = (pattern: RegExp, use: (n: number, unit: string) => void) => {
    t = t.replace(pattern, (_, n: string, unit = "") => {
      use(Number(n), unit);
      return " ";
    });
  };
  take(/(\d+(?:\.\d+)?)\s*-?\s*(oz|ounces?|lbs?|pounds?|g|gr|gms?|grams?|kgs?|kilos?|kilograms?)\b\.?/g, (n, unit) => {
    size.oz = /^o/.test(unit) ? n : /^[lp]/.test(unit) ? n * 16 : /^k/.test(unit) ? n * 35.27 : n / 28.35;
  });
  take(/(\d+(?:\.\d+)?)\s*-?\s*(inch(?:es)?|in|cms?)\b\.?/g, (n, unit) => (size.inches = unit.startsWith("c") ? n / 2.54 : n));
  take(/\b(?:packs?|bags?|packets?|sets?) of (\d+)\b/g, (n) => (size.count = n));
  take(/(\d+)\s*-?\s*(?:ct|count|counts|pack|pk|(?:(?:pcs?|pieces?) )?(?:per pack|to a pack|in a pack))\b\.?/g, (n) => (size.count = n));
  take(/(\d+)\s*-?\s*slices?\b/g, (n) => (size.slices = n));
  t = t.replace(/\b(?:sold )?(?:by the|per|by) (half loaf|loaf|piece|pack|bag|sheet)\b|^ (pieces?) $/g, (_, unit?: string) => {
    size.sold = unit ?? "piece";
    return " ";
  });
  const bare = /(?:^|[a-z]{2}) +(\d+) *$/.exec(t);
  if (bare) size.bare = Number(bare[1]);
  else size.other = /\d/.test(t);
  return { size, rest: t.replace(/\d+(?:\.\d+)?/g, " ") };
}

function soldBy(b: Bread, unit: string): boolean {
  if (unit === "loaf") return /\bloaf\b/i.test(b.pack) && !/half/i.test(b.pack);
  if (unit === "pack") return /\bpack\b/.test(b.pack);
  return new RegExp(`\\b${unit}\\b`).test(b.pack);
}

const near = (a: number | undefined, b: number, slack: number) => a !== undefined && Math.abs(a - b) <= slack;

/** Each number is only compared with its own kind: ounces with ounces, pieces with pieces. */
function fits(b: Bread, size: Size, byName: boolean): boolean {
  if (size.oz !== undefined && !near(listedOz(b), size.oz, 0.35)) return false;
  if (size.inches !== undefined && !near(listedInches(b), size.inches, 0.2)) return false;
  if (size.sold !== undefined && !soldBy(b, size.sold)) return false;
  // The raisin roll isn't a pack of 12. It's one roll in 12 slices.
  const slices = Number(/Sliced in (\d+)/.exec(b.pack)?.[1]) || undefined;
  if (size.slices !== undefined && slices !== size.slices) return false;
  if (byName && slices && size.count === slices) return true;
  if (size.count !== undefined && listedCount(b) !== size.count) return false;
  return true;
}

/** Of these breads, the ones nearest that weight. If no weights are listed, all of them. */
function nearestWeight(breads: Bread[], oz: number): Bread[] {
  const off = (b: Bread) => Math.abs((listedOz(b) ?? Infinity) - oz);
  const least = Math.min(...breads.map(off));
  return breads.filter((b) => off(b) === least);
}

/** Every bread that has every word. The last word may still be half typed. */
function matching(tokens: string[]): Bread[] {
  const has = (b: Bread, w: string, last: boolean) => {
    const all = wordsOf.get(b)!.all;
    return all.has(w) || (last && !OTHER.has(w) && !VOCABULARY.includes(w) && [...all].some((v) => v.startsWith(w)));
  };
  const found = BREADS.filter((b) => tokens.every((w, i) => has(b, w, i === tokens.length - 1)));
  const telling = tokens.filter((w) => w !== "bread" && w !== "loaf");
  const rank = (b: Bread) => {
    if (telling.every((w) => KINDS.has(w))) return 0;
    const { name } = wordsOf.get(b)!;
    const head = oneWord(fold(b.name.split(",")[0]!)).split(" ").map(single).filter((w) => w !== "loaf");
    const exact = head.length === tokens.length && tokens.every((w) => head.includes(w));
    // Its own name first, then breads the word only describes.
    return (exact ? 8 : 0) + (telling.every((w) => name.some((n) => n.startsWith(w))) ? 4 : 0) + (telling[0] && name[0]!.startsWith(telling[0]) ? 2 : 0);
  };
  return found.map((b, i) => ({ b, i, r: rank(b) })).sort((x, y) => y.r - x.r || x.i - y.i).map((x) => x.b);
}

/** What a label would say and this list doesn't. Foods to leave out, allergies and diets are the kit's `dietRequest`. */
const ON_THE_LABEL =
  /\b(?:sugar|salt|sodium|fat|carb|gmo|calorie|preservative|additive)s? ?free\b|\b(?:no|without|zero|low|less|reduced|non) (?:added )?(?:sugar|salt|sodium|fat|carbs?|gmo|cholesterol|calories?)\b|\b(?:sugar|salt)less\b|\bunsalted\b|\bdiabetics?\b|\bketo\b|\bpaleo\b|\borganic\b|\bingredients?\b|\bcalories?\b|\bnutrition\w*\b|\b(?:sugar|salt|sodium|fat|fiber|protein|carbs?) in\b|\bcontains?\b|\bmade with\b|\bnuts?\b|\bwhats? (?:is |are )?in (?:the|your|this|these|it)\b/;
const PRINTED_NAMES = BREADS.map((b) => b.name);
/** "Skip the wheat ones" is about which bread. "No wheat", "wheat free" and "can't eat wheat" may be about an allergy. */
const WHEAT_FOR_HEALTH =
  /\b(?:gluten|celiac|coeliac|allerg\w*|intoleran\w*|sensitiv\w*|sick|diet\w*)\b|\bwheat ?(?:less|free)\b|\b(?:no|without|with no|zero|avoid\w*|nothing with) (?:any )?(?:whole ?)?wheat\b(?! (?:ones?|kinds?|bread|buns?|rolls?|loa\w+|hot|hamburger|burger|toast|pullman|dinner|english|muffins?|japanese|raisin))|\b(?:cant|cannot|can not|dont|do not) (?:eat|have|tolerate|do)\b/;
const aboutTheLabel = (typed: string, plain: string) => {
  const diet = dietRequest(typed, { names: PRINTED_NAMES });
  return (diet !== null && !(diet.kind === "avoid" && diet.foods.every((f) => /wheat/.test(f)) && !WHEAT_FOR_HEALTH.test(plain))) || ON_THE_LABEL.test(plain);
};

const wheats = named("Wheat Bread", "Wheat Bread, Regular", "Wheat Bread Pullman");
const shokupan = named("Japanese Pullman", "Japanese Pullman, Half Loaf", "Japanese Pullman, Uncut");
const pullmans = named("Pullman, Regular", "Pullman");
const texas = named("Texas Toast, Regular", "Texas Toast", "Texas Toast, Uncut Loaf");
const burgerBuns = named("Hamburger Buns", "Hamburger Buns with Seeds", "King Hamburger Buns", "Wheat Hamburger Buns", "Brioche Buns");
const smallBuns = named("Hamburger Buns", "Hamburger Buns with Seeds");
const longBuns = named("Hot Dog Buns", "Wheat Hot Dog Buns");

/** What a kitchen serves, and breads that could go in it. */
const DISHES: [RegExp, Bread[]][] = [
  [/\bfrench toasts?\b/, texas],
  [/\bgrilled cheese\b|\btoasties?\b|\b(?:patty|tuna) melts?\b|\bcheese melts?\b/, [...pullmans, ...named("Texas Toast, Regular", "Sourdough Loaf")]],
  [/\bpaninis?\b|\bpanino\b/, named("Focaccia", "Sourdough Loaf")],
  [/\bblts?\b|\breubens?\b|\bpb ?(?:and )?j\b|\bpeanut butter (?:and )?jelly\b|\bfinger sandwich(?:es)?\b|\bclub sandwich(?:es)?\b|\bclubs\b|\b(?:\w+ )?(?:ham|cheese|egg|tuna|chicken|turkey|salad|spam|bacon|breakfast|steak) sandwich(?:es)?\b/, [...pullmans, ...named("Wheat Bread Pullman")]],
  [/\bbread ?baskets?\b/, named("Japanese Dinner Roll", "Wheat Dinner Roll")],
  [/\b(?:eggs? )?benedicts?\b/, named("English Muffin, Regular", "English Muffin, Wheat")],
  [/\bsliders?\b/, smallBuns],
  [/\b(?:what|whats|which|good|best) (?:\w+ ){0,2}breads?\b.*\b(?:bbqs?|barbe[cq]ues?|cookouts?|grill(?:ing)?)\b/, named("Hamburger Buns", "Hot Dog Buns")],
  [/\b(?:cheese|ham)?burgers$|\bcheeseburgers?\b|\bsloppy joes?\b/, burgerBuns],
  [/\bhot ?dogs$|\bcorn ?dogs?\b|\bchili dogs?\b|\b(?:lobster|shrimp|crab) rolls?\b|\bbratwursts?\b|\bphilly\b|\bcheese ?steaks?\b/, longBuns],
  [/^subs?$|\bsub(?:marine)? sandwich(?:es)?\b/, longBuns],
  [/\b(?:bread|breakfast) pudding\b/, [...texas.slice(0, 2), ...named("Wheat Raisin Loaf")]],
  [/\bsoups?\b|\bsalads?\b|\bchowders?\b/, named("Croutons")],
  [/\bstuffings?\b/, named("Croutons", "Bread Crumbs")],
  [/\bmeat ?balls?\b|\bmeat ?loaf\b|\bton ?katsu\b|\bkatsu\b|\bfried (?:chicken|fish|shrimp|calamari)\b|\bcrab cakes?\b|\bfish (?:fry|sticks?|cakes?)\b|\bcutlets?\b|\bschnitzel\b|\b(?:chicken|eggplant) parm\w*\b|\bcroquettes?\b|\bbreading\b/, named("Bread Crumbs")],
  [/\bgyros?\b|\bshawarmas?\b|\bfalafels?\b|\bkebabs?\b|\bhummus\b/, named("Pita Bread")],
  [/\bgarlic (?:bread|toast)s?\b|\bbruschettas?\b|\bcrostinis?\b/, named("Texas Toast, Regular", "Sourdough Loaf")],
  [/\bbreakfasts?\b|\bbrunch\b/, named("Pan de Sal", "English Muffin, Regular", "Butter Toast")],
];

/** Breads they don't list by that name, and the nearest ones they do. */
const NEAREST: [RegExp, Bread[]][] = [
  [/\b(?:mini|small|little|3 inch) (?:ham)?burger\b|\bkaisers?\b|\b(?:potato|pretzel|bolo) (?:buns?|rolls?|bread)\b/, smallBuns],
  [/\bpoppy ?seeds? (?:buns?|rolls?)\b/, named("Hamburger Buns with Seeds")],
  [/\braisin toasts?\b/, named("Wheat Raisin Loaf")],
  [/\bcrustless\b|\b(?:no|without|cut off) (?:the )?crusts?\b|\bcrusts? (?:off|cut off|removed)\b|\bcrust ?free\b/, pullmans],
  [/\bsandwich (?:buns?|rolls?)\b/, named("Hamburger Buns", "King Hamburger Buns", "Hot Dog Buns")],
  [/\bhoag(?:ie|y|ies)s?\b|\bsub(?:marine)? (?:buns?|rolls?|breads?|loa\w+)\b|\bsubs\b|\bhero rolls?\b|\bbolillos?\b|\bgrinders?\b/, longBuns],
  [/\bciabattas?\b/, named("Focaccia")],
  [/\bpanko\b/, named("Bread Crumbs")],
  [/\b(?:japanese|hokkaido|asian|soft) milk\b|\bmilk (?:bread )?loa\w+\b|\bhokkaido\b/, shokupan],
  [/\brye\b|\bmulti ?grains?\b|\b(?:seven|nine|twelve|\d+) grains?\b|\bpumpernickel\b|\boat(?:s|meal|nut)? (?:bread|loaf)\b|\bbrown toast\b/, [...named("Roman Meal", "Sungrain Whole Wheat"), ...wheats]],
  [/\b(?:whole ?)?wheat toasts?\b/, wheats],
  [/\bhawaiian\b/, named("King Sweet Buns", "Japanese Dinner Roll", "Pan de Leche, Small")],
  [/\bpan de (?!sal|leche)\w+/, named("Pan de Sal", "Pan de Leche, Small")],
  [/\bnaans?\b|\brotis?\b|\blavash\b/, named("Pita Bread")],
  [/\bapple (?:pies?|danish\w*|tarts?|strudels?)\b/, named("Apple Turnover")],
  [/\b(?:cream )?cheese (?:danish\w*|rolls?|buns?|breads?|pastr\w+)\b/, named("Cream Cheese Roll", "Cream Cheese Roll, 4-pack")],
  [/\bsticky buns?\b|\bcinnamon (?:buns?|swirls?|danish\w*|breads?|toasts?)\b/, named("Cinnamon Rolls")],
  [/\bcinnamon raisin\b/, named("Wheat Raisin Loaf", "Raisin Roll", "Cinnamon Rolls")],
  [/\b(?:cherry|pecan|peach|coconut|key lime|lemon|cream|sweet potato|fruit|berry|blueberry|egg) pies?\b/, named("Pumpkin Pie", "Custard Pie")],
  [/\begg tarts?\b|\bcustard tarts?\b/, named("Custard Pie")],
];

/* ---------- What the bakery publishes about itself ---------- */

/** Questions nothing they publish answers. */
const NOT_HERE = "We don’t list that here. Ask us.";
const UNLISTED =
  /\bminimums?\b|\bmin order\b|\bshelf ?life\b|\bexpir\w*\b|\b(?:best|sell|use) (?:by|before)\b|\bstale\b|\bhow long\b|\blead ?times?\b|\bturn ?around\b|\b(?:in advance|ahead of time|how (?:far|early|soon)|how much notice|advance notice)\b|\bcut ?offs? times?\b|\border deadline\b|\bdeliver\w* (?:days?|dates?|schedules?|times?|hours|windows?|fees?|charges?|costs?|routes?|areas?|zones?)\b|\bdays? (?:of|for) delivery\b|\b(?:what|which|when|how often|how many)\b.*\b(?:deliver\w*|ship\w*)\b|\bdeliver\w*\b.*\b(?:saipan|rota|tinian|cnmi|palau|chuuk|pohnpei|yap|kosrae|hawaii|japan|off island|homes?|house|door|residen\w*)\b|\bship\w*\b.*\b(?:saipan|rota|tinian|cnmi|palau|chuuk|hawaii|japan|off island|stateside|mainland)\b|\bsamples?\b|\bcredit\b|\bpay(?:ment|ing)?\b|\bnet ?\d+\b|\binvoic\w+\b|\breturns?\b|\brefunds?\b|\bdiscounts?\b|\bjobs?\b|\bhiring\b|\bcareers?\b|\bcan (?:i|we|you|it|they) (?:be )?fr(?:eeze|ozen)\b/;

const HOURS = "Army Drive is open every day 6 am to 7 pm, and Micronesia Mall every day 10 am to 8 pm.";
const PUBLISHED: [RegExp, string][] = [
  [/\b(?:holidays?|christmas|thanksgiving|new years?|easter)\b.*\b(?:open|closed?|hours?)\b|\b(?:open|closed?|hours?)\b.*\b(?:holidays?|christmas|thanksgiving|new years?|easter)\b/, `${HOURS} Ask us about holidays.`],
  [/(?<!\d )\bhours\b|\b(?:open|opening|closed|closing)\b|\bwhat time\b/, HOURS],
  [/\baddress(?:es)?\b|\blocations?\b|\blocated\b|\bdirections\b|\bwhere (?:are|is) (?:you|your|the (?:store|shop|bakery))\b|\bwhere (?:can|do) (?:i|we) (?:buy|get|find)\b|\b(?:factory|plant)\b|\bwhere\b.*\b(?:stores?|shops?|mall|bakery)\b|^(?:your |the )?stores?$|^(?:the )?(?:army drive|micronesia mall|mall|dededo|tamuning)(?: (?:store|shop|bakery|location|branch))?$/, "We’re at 2301 Army Drive, Tamuning, and in Micronesia Mall, Dededo."],
  [/\bdeliver(?:y|ies|s|ed|ing)?\b|\bship(?:ping|ped|s)?\b/, "We deliver to most stores, restaurants and hotels."],
  [/\bphone\b|\btelephone\b|\bcontact\b/, `Call us at ${BUSINESS.phone}.`],
  [/\baccounts?\b|\bsign ?up\b|\bregister\b|\blog ?in\b|\bpasswords?\b/, "Wholesale customers can sign up or log in from our For kitchens page."],
  [/\bprices?\b|\bpricing\b|\bcosts?\b|\bhow much\b|\bquotes?\b/, "We don’t list prices here. Ask us."],
];
const DAY_TYPED = /\b(?:mon|tues?|wednes|thurs?|fri|satur|sun)days?\b|\b(?:today|tomorrow|daily|weekly|weekends?|every day|mornings?)\b/;
/** What they publish that answers it, or that this page doesn't say. "Delivered Monday" asks about a day, and no days are published. */
const topic = (plain: string) => (UNLISTED.test(plain) || (/\bdeliver\w*\b/.test(plain) && DAY_TYPED.test(plain)) ? NOT_HERE : PUBLISHED.find(([word]) => word.test(plain))?.[1]);

/** Things they say they make that aren't in the list. An amount or a day beside one doesn't change that. */
const OFF_LIST: { word: RegExp; line: string; /** Breads in the list that come close. */ close?: boolean }[] = [
  { word: /\bfrench breads?\b(?! (?:pudding|pizza))|\bbaguettes?\b/, line: "We bake French bread too, but it isn’t in our online list." },
  { word: /\bdanish(?:es)?\b/, line: "We bake danishes too, but they aren’t in our online list.", close: true },
  { word: /(?<!\b(?:crab|fish|shrimp|salmon|rice|cup|pan|hot|tuna) )\bcakes?\b(?! (?:flour|mix|pan|pans|box|boxes|board|boards|topper|knife))/, line: "We bake cakes too, but they aren’t in our online list." },
  { word: /(?<!\b(?:for|make|making|our|my|your|these|those) (?:\w+ ){0,3})\bsandwich(?:es)?\b(?! (?:bread|loaf|loaves|buns?|rolls?|slices?|bags?|thins?|toast|size|wrap|paper))/, line: "We make sandwiches too, but they aren’t in our online list.", close: true },
];
const offList = (plain: string) => OFF_LIST.find((o) => o.word.test(plain));

/* ---------- The search ---------- */

const foldWell = (typed: string) => fold(typed).replace(/\bfr[ae]n?ch\b/g, "french").replace(/\bhok+aid+o\b/g, "hokkaido");

interface Picked {
  breads: Bread[];
  /** Every word describes them. */
  all: boolean;
  /** Not everything asked for, but worth showing beside the matches. */
  also?: Bread[];
}
const none: Picked = { breads: [], all: false };

/** What one part of a search says: its sizes, its words as the list spells them, and what it doesn't want. */
function read(typed: string) {
  const { size, rest } = takeSizes(takeAmounts(typed.replace(/\$ ?\d+(?:\.\d+)?/g, " dollars ")).replace(/\b(?:1|one) (?=pack|bag)/gi, "").replace(/(\d ?(?:oz|ounces?)) (?:bags?|packs?)\b/gi, "$1"));
  const raw = fold(rest).split(" ").filter(Boolean);
  const drop = fillers(raw);
  const words = oneWord(raw.filter((_, i) => !drop[i]).join(" ")).split(" ").filter(Boolean).map(single);
  // Put together again, so "bred crums" is bread crumbs.
  const tokens = oneWord(meantTogether(words.map((w, i) => meant(w, i === words.length - 1))).join(" ")).split(" ").filter(Boolean).map(single);
  const sized = size.oz !== undefined || size.inches !== undefined || size.count !== undefined || size.slices !== undefined || size.sold !== undefined;
  return { size, sized, tokens, known: tokens.filter((w) => VOCABULARY.includes(w)) };
}
type Read = ReturnType<typeof read>;

/** Breads for one thing typed: "hot dog buns for 300 people" is hot dog buns, with words left over. */
function pick(typed: string, { size, sized, tokens, known }: Read): Picked {
  const plain = foldWell(typed);
  if (!plain) return none;
  // "Pan de sal 200" is how many. "Texas toast 28" may be the size.
  const bare = size.bare !== undefined && size.bare > 36 ? undefined : size.bare;

  const dish = DISHES.find(([word]) => word.test(plain));
  const plainCheese = /\bcheese (?:rolls?|buns?|breads?)\b/.test(plain) && !/\bcream\b/.test(plain);
  const lunch = /^sandwich(?:es)?$/.test(plain);
  // On its own, milk is something else they need. "Milk bread" is a bread.
  if (tokens.length && tokens.every((w) => w === "milk")) return none;

  if (!dish && !plainCheese && !lunch) {
    let found = tokens.length ? matching(tokens) : sized ? [...BREADS] : [];
    if (tokens.every((w) => w === "bread" || w === "all") && tokens.length) found = [...BREADS.filter((b) => b.group === "loaves"), ...named("Pita Bread")];
    // "Regular" is part of some names. For the rest it's only the ordinary one.
    if (!found.length && tokens.includes("regular")) found = matching(tokens.filter((w) => w !== "regular"));
    const fit = found.filter((b) => fits(b, size, tokens.includes("raisin")));
    if (fit.length) {
      const wheat = tokens.find((w) => w === "wholewheat" || w === "wholegrain");
      const also = wheat ? matching(tokens.map((w) => (w === wheat ? "wheat" : w))).filter((b) => !fit.includes(b) && b.group === "loaves" && (!/raisin/i.test(b.name) || tokens.includes("raisin"))) : [];
      return { breads: sizeFirst(fit, bare), all: bare === undefined && !typed.includes("%"), also: wheat === "wholegrain" ? [...named("Roman Meal"), ...also] : tokens.includes("milk") ? shokupan : also };
    }
    if (found.length && tokens.length) return { breads: size.oz === undefined ? found : nearestWeight(found, size.oz), all: false };
    if (sized && !tokens.length) return { breads: nearestSize(size), all: false };
    if (!tokens.length && bare !== undefined) return { breads: BREADS.filter((b) => [listedOz(b), listedInches(b), listedCount(b)].includes(bare)), all: false };
  }

  const byName = known.some((w) => NAMES.has(w));
  const like = NEAREST.find(([word]) => word.test(tokens.includes("hotdog") ? "" : plain));
  if (dish) return { breads: dish[1], all: false };
  if (like) return { breads: like[1], all: false };
  if (lunch) return { breads: pullmans, all: false };
  // "Hamburger buns" says which bread. "Challah bread" only says it's a bread, and not one of these.
  const kindAlone = tokens.some((w, i) => KINDS.has(w) && (i === 0 || VOCABULARY.includes(tokens[i - 1]!) || DESCRIBING.has(tokens[i - 1]!) || EVERYDAY.has(tokens[i - 1]!)));
  if (!byName && !kindAlone) return none;
  const wide = known.map((w) => (w === "wholewheat" || w === "wholegrain" ? "wheat" : w));
  const exact = [...new Set([...matching(known), ...matching(wide)])];
  if (!exact.length) return { breads: nearest(tokens), all: false };
  const fit = exact.filter((b) => fits(b, size, false));
  return { breads: sizeFirst(fit.length ? fit : exact, bare), all: false };
}

/** Breads listed with that size come first: "texas toast 28". */
function sizeFirst(breads: Bread[], n?: number): Bread[] {
  const has = (b: Bread) => n !== undefined && [listedOz(b), listedInches(b)].includes(n);
  return [...breads.filter(has), ...breads.filter((b) => !has(b))];
}

/** Only a size was typed, and none is listed: the nearest of its own kind. */
function nearestSize(size: Size): Bread[] {
  const [listed, wanted] = size.oz !== undefined ? [listedOz, size.oz] : size.inches !== undefined ? [listedInches, size.inches] : [listedCount, size.count ?? 0];
  const off = (b: Bread) => Math.abs((listed(b) ?? Infinity) - wanted);
  const least = Math.min(...BREADS.map(off));
  return least === Infinity ? [] : BREADS.filter((b) => off(b) === least).slice(0, 6);
}

/** Breads that share the most words with what was typed, like "jumbo hot dog buns". */
function nearest(tokens: string[]): Bread[] {
  // A kind says more than a shape: sourdough buns are nearer the sourdough loaf than plain buns.
  const weight = (w: string) => (/^(?:sourdough|taro|raisin)$/.test(w) ? 5 : w === "uncut" ? 2.5 : NAMES.has(w) ? 3 : KINDS.has(w) || (DESCRIBING.has(w) && w !== "wheat") ? 1 : 2);
  const scored = BREADS.map((b) => {
    const { all } = wordsOf.get(b)!;
    const shared = tokens.filter((w) => all.has(w) || (w.startsWith("whole") && all.has("wheat")));
    return { b, score: shared.some((w) => NAMES.has(w) || KINDS.has(w)) ? shared.reduce((n, w) => n + weight(w), 0) : 0 };
  });
  const best = Math.max(...scored.map((s) => s.score));
  if (best === 0) return [];
  const found = scored.filter((s) => s.score === best).map((s) => s.b).slice(0, 6);
  const white = found.filter((b) => !/wheat/i.test(b.name));
  return tokens.some((w) => w === "white" || w === "plain") && white.length ? white : found;
}

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
/** "Jan 15", "the 5th", "12/31". But 1/2 is a half, and "4-5 inch" is a size. */
const DATE = new RegExp(
  `\\b${MONTH} ?\\d{1,2}(?:st|nd|rd|th)?\\b(?:,? \\d{4}\\b)?|\\b\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MONTH}(?![a-z])(?:,? \\d{4}\\b)?|\\b\\d{1,2}(?:st|nd|rd|th)\\b|\\b\\d{4}-\\d{2}-\\d{2}\\b|(?<![\\d/.-])(?!1/2\\b|[13]/4\\b)\\d{1,2}([/-])\\d{1,2}(?:\\1\\d{2,4})?(?![\\d/.-]| ?-?(?:oz|ounce|lb|pound|g|kg|inch|in|cm|ct|count|pc|piece|pack|pk|slice|dozen|dz)\\w*\\b)`,
  "gi",
);

/** A time isn't a size either. */
const TIME = /\b\d{1,2}(?::\d{2})? ?[ap]\.?m\b\.?|\b\d{1,2}:\d{2}\b/gi;

const PART_OF_DAY = "(?: (?:mornings?|afternoons?|evenings?|nights?|noon))?";
const DAY = `(?:mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?(?! ?dried| ?grain))s?\\b${PART_OF_DAY}|(?:today|tonight|tomorrow|weekends?|weekdays?|daily|weekly|monthly|asap|thanksgiving|christmas(?: eve)?|new year[’']?s?(?: (?:eve|day))?)\\b${PART_OF_DAY}`;
const REPEAT = "(?:every|each|per|this|next|(?:once|twice|\\d+ ?x|\\d+ times|\\w+ times) (?:a|per)) (?:other )?(?:day|week|weekend|month|morning|afternoon|evening)s?\\b|in the (?:morning|afternoon|evening)\\b";
const WHEN = `(?:\\b(?:by|on|for|before|until|till|from|starting|at|around|every|each|this|next|coming|the|to|through) +)*(?:${DATE.source}|${TIME.source}|\\b(?:${DAY}|${REPEAT}))`;
/** When they need it: "every Friday", "by Dec 28, 4pm", "Tuesday and Thursday mornings". It says nothing about which bread. */
const WHENS = new RegExp(`${WHEN}(?:\\s*(?:,|-|&|\\band\\b|\\bor\\b)?\\s*${WHEN.replace("\\1", "\\2")})*`, "gi");

const NOT_WHEN = new RegExp(`\\b(?:not|never|no|except) +(?!(?:today|tonight|tomorrow|this|next|again|now)\\b)(?:(?:${WHENS.source}))(?: but\\b)?`, "gi");

const HOW_MANY = "(?:\\d+(?:\\.\\d+)?(?: ?(?:-|to|or) ?\\d+)?|\\d+ \\d/\\d|\\d/\\d|½|\\d+½|a couple(?: of)?|a few|few|several|some|half an?|an?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty)";
const ORDERED = "cases?|cs|ctns?|cartons?|boxe?s?|bx|bags|dozens?|dz|doz|pcs?|pieces?|packs|pks|packets?|trays?|racks?|crates?|pallets?|units?|sleeves?|orders?";
/** How many they want: "3 cases of", "200 pcs", "x 40". "6-pack" and "10 pcs per pack" are sizes, and stay. */
const AMOUNTS = [
  new RegExp(`(?<![\\w.,/-])(?<!\\b(?:to|in|per|by) )(?:${HOW_MANY} ?(?:${ORDERED})|(?:an?|one|1) (?:bag|pack|pk))\\b\\.?(?! of \\d| ?(?:/|per\\b|to an?\\b|in an?\\b|(?:pack|bag|ct|count)\\b))(?: of\\b)?`, "gi"),
  new RegExp(`(?<![\\w-])(?:${ORDERED}|bag|pack) of(?= +[a-z])`, "gi"),
  /(?<![\w.])\d+ each\b/gi,
  /(?<![\w"”])[x×] ?\d+\b(?! ?-?(?:oz|ounce|lb|pound|g|kg|in|inch|ct|pack|pk|["”])\b)|(?<![\w.])\d+ ?[x×](?= )|\bqty:? ?\d+\b/gi,
];
const takeAmounts = (text: string) => AMOUNTS.reduce((t, amount) => t.replace(amount, " "), text);

/** The comma in "Wheat Bread, Regular" is part of the name. */
const withoutNameCommas = (typed: string) =>
  BREADS.reduce((t, b) => (b.name.includes(",") && fold(t).includes(fold(b.name)) ? t.replace(new RegExp("(?<!(?:small|large|regular|half|uncut) )" + b.name.replace(", ", "\\s*,\\s*").replace(/[ -]/g, "[ -]"), "gi"), b.name.replace(",", "")) : t), typed);

/** "Pan de sal, croutons and pita" is three things. */
function inParts(typed: string): string[] {
  // "Burger buns, the 5 inch ones" is one bread. A new sentence is a new part.
  return splitOrder(typed.replace(/(?<=[\p{L}\p{N})]{2})(?<!\b(?:oz|lbs?|pcs?|pks?|ct|cs|in|doz|dz|no|st|rd))[.!?]+\s+(?=\p{L}|\d)/giu, "\n").replace(/,\s*(?:the +)?(\d+[ -]?(?:oz|ounce|inch|pack|ct|["”])) ones?\b/gi, " $1"), { names: PRINTED_NAMES })
    // The kit reads "10 rolls" as an amount. Here it's a bread.
    .flatMap((p) => p.split(/\s+(?:or|vs\.?|versus|than)\s+|,\s*(?=\d+ rolls?\b)/iu))
    // "Pan de leche, large and small" is two packs. The kit keeps the pair whole.
    .flatMap((p) => p.split(/(?<=\p{L}\s+(?:large|big|small|whole|sliced))\s+(?:and|&)\s+(?=(?:large|big|small|whole|sliced)\W*$)/iu))
    // "Pullman 24 oz and 28 oz" is two loaves.
    .flatMap((p) => {
      const [, ...more] = p.match(/\d+(?:\.\d+)? ?(?:oz|ounces?|inch(?:es)?)\b/gi) ?? [];
      return more.length && /,\s*\d/.test(p) ? [more.reduce((t, size) => t.replace(new RegExp(`,\\s*${size}`), ""), p), ...more] : [p];
    })
    .filter((p) => fold(p));
}

const wheat = (b: Bread) => /wheat/i.test(b.name);
/** The white ones that also come in wheat. */
const WHITE = new Set([...pullmans, ...texas, ...smallBuns, ...named("King Hamburger Buns", "Hot Dog Buns", "English Muffin, Regular", "Japanese Dinner Roll", "Japanese Pullman", "Japanese Pullman, Half Loaf", "Japanese Pullman, Uncut")]);

/* ---------- What they don't want ---------- */

/** "No" words that leave no bread out: "why don't you have", "don't forget", "no substitutions". */
const HARMLESS: [RegExp, string][] = [
  [/\bwhy\b[^,;.?!\n]*?\b(?:dont|doesnt|isnt|arent|not|no|cant)\b/g, " why "],
  [/\b(?:do|did|does|can|could|would|will|are|is) (you|u|we|i|they|it) not\b/g, " do $1 "],
  [/\b(?:dont|cant|wont|arent|isnt|didnt) (you|u|we|there|this|that|it|they)\b/g, " do $1 "],
  [/\b(?:dont|do not|didnt|cant|can not|cannot|couldnt) (?:forget|know|see|find|remember|mind|wait|decide|have to)\b(?: (?:if|about|any|the)\b)?/g, " "],
  [/\bnot sure (?:about|if|which|what|how)(?: (?:the|my|our|many|much))?(?: sizes?)?\b/g, " "],
  [/\bno(?:t)? (?:rush|hurry|problem|worries|later than|sure|yet|idea|substitut\w+|subs|exceptions)\b/g, " "],
  // "Don't cancel the brioche" keeps it, and "nothing but brioche" is only brioche.
  [/\b(?:dont|do not|never)(?: (?:want|need) to)? (?:cancel|remove|drop|skip|omit|exclude|86|leave out|take off)\b|\b(?:nothing|none) (?:but|except|other than)\b/g, " "],
  [/\bnot only\b|\b(?:if|or|whether or) not\b/g, " "],
  [/\b(?:we|i|they) leave (?:on |at |for |by )?(?=\s*(?:[,;.!?]|$))|\benough (?=for (?:\d|a |my |our |the |about ))|\b(?:thick|thin|big|small|soft|sturdy|wide|long|sweet|fresh) enough\b/g, " "],
  // "Can I drop by at 3" is a visit.
  [/\b(?:drop|stop|swing|pass|come) by\b/g, " come "],
  [/\b(?:we|i) (?:just |already |have )?(?:ran|run) out\b(?! of)/g, " "],
  [/\b(?:were|we are|i am|im|we|i|be|run|running|ran|sold|all) out of\b|\b(?:ran|run|running) (?:low|short) (?:on|of)\b/g, " "],
];

const VERB =
  "(?:(?:send|give|bring|add|want|need|deliver|pack|put|substitute|sub|take|get|order|like|serve|eat|have|stock|sell|carry|buy|make|bake|do|ship|offer|accept|use|include|care for|deal with|go for)(?:ing|s|ed)?|(?:giving|taking|having|making|baking|serving|using|including|getting|putting))";
/** What can stand between the "no" and the bread. */
const SMALL = "(?:us|me|any|more|of|the|a|an|your|our|my|those|these|that|this|it|on|with|to|please|be|extra|another|ever|again|usual|current|normal|old|weekly|daily|ko|ako|namin|kami|po|ng|nung|ang|mga|na|sa|yo)";
const NO = [
  `(?:do not|dont|does not|doesnt|can ?not|cant|could not|couldnt|will not|wont|would not|wouldnt|should not|shouldnt|rather not|nobody|no ?one|never|not|no|no longer|no need to|stop|quit)(?: ${SMALL})*(?: ${VERB})+`,
  "no thanks? (?:on|to|for)|no need for|not interested in|not (?:a )?fans? of|nothing (?:with|containing|that has|made with)|get rid of|(?:sick|tired) of",
  "no|not|isnt|arent|aint|nope|nothing|none|neither|nor|never|without|minus|sans|zero|0(?= [a-z]| \\d+ ?(?:oz|inch))|except(?:ing|ion)?(?: for)?|exclud(?:e|ing|es)|omit(?:s|ting)?|avoid(?:s|ing)?|skip(?:ping)?|hold(?= the| off)(?: off)?(?: on)?|lose(?= the)|ditch|stop(?= the)|nix|scrap|scratch(?= the| that| those| all)|drop(?! ?off)|cancel(?:l?ing)?|remov(?:e|ing)|delete|discontinue|86|eighty ?six|already (?:have|got)|(?:have|got) (?:enough|plenty)(?: of)?|strike|withhold|forget(?: about)?|void|eliminate|erase|ban|bar|block|reject|refuse|decline|forgo|forego|boycott|pause|suspend|deduct|subtract|yank|pull(?= the)|kill(?= the)|(?:steer|stay|keep) (?:clear|away) (?:of|from)|(?:swear|lay) off(?: of)?|negative on|(?:had|have had|had about) (?:it|enough)(?: with| of)|do without|live without|save for|hard pass on|pass on|(?:leave|take|cut|pull|cross) (?:off|out)|take away|hold back|cutting(?= the)|other than|apart from|aside from|besides|barring|instead of|rather than|in place of|hates?|dislikes?|huwag|ayaw|ayoko|walang|wala|bawal|munga|t[aå]ya|ti ya ?hu",
].join("|");
/** A new thought: what follows is no longer what they ruled out. */
const NEW_THOUGHT = `(?:only|just|but|instead|then|add|send|give|get|need|want|order|make|use|start|try|i|we|well|ill|${NO})`;
const RULED_OUT = new RegExp(`(?:\\b(?:but|and|just|please|with|get)\\s+)?\\b(?:${NO})\\b(?:\\s+${SMALL}\\b)*(?:\\s+([^,;.!?()\\n:]+?))?(?=\\s+${NEW_THOUGHT}\\b|\\s*(?:[,;.!?()\\n:]|$))`, "g");

/** "No brioche, taro or pita": the "no" goes on through the commas, until an amount or a new thought. */
const ITEM = `\\s*(?=\\p{L})(?:\\d+[- ]?(?:pack|oz|inch)\\b|(?!\\b(?:${NEW_THOUGHT}|please|yes|ok|instead|an?|one|two|three|four|five|six|ten|dozen)\\b)[^,;.!?()\\n:\\d])+`;
const NO_LIST = new RegExp(`\\b((?:${NO})\\b(?:\\s+${SMALL}\\b)*)\\s+(${ITEM}(?:,${ITEM})+)(?=[\\s,]*(?:[;.!?()\\n:]|$)|,\\s*\\d)`, "gu");
const carryNo = (typed: string) =>
  typed.replace(NO_LIST, (all: string, no: string, list: string) => {
    const things = list.split(",");
    // "No seeds, hamburger buns and pita" says how, then which.
    if (!/\b(?:or|nor|and)\b|&/.test(things[things.length - 1]!) || !covered(things[0]!)?.words.some(naming)) return all;
    return `${no} ${list.replace(/,\s*(?:(?:or|nor|and)\b)?/g, " or ")} `;
  });

const UP_TO = "([^,;.!?()\\n:]+?)", ENDS = "(?=\\s*(?:[,;.!?()\\n:]|$))";
/** What the end of a sentence is about: "10 taro rolls but pita is out" is about the pita. */
const SUBJECT = "(?<![^,;.!?()\\n: ])(?!(?:but|so|because|since)\\b)((?:(?!\\b(?:but|so|because|since)\\b)[^,;.!?()\\n:])+?)";
/** "Pita, taro and brioche are out" may be about all three, so nobody reads it here. */
const aboutAll = (_: string, what: string, at: number, whole: string) => (/ (?:and|or) /.test(what) && /[^\s,]\s*,\s*$/.test(whole.slice(0, at)) ? " , not those , " : ` , no ${what} , `);
const withSameName = (_: string, no: string, what: string, gap: string, kind: string) => `${no} ${what}${gap.replace(/[,.]/, " ; ")}${kind} ${what.replace(new RegExp(`\\b(?:${SMALL}|white|wheat|whole|plain|regular|small|large|big|sliced|uncut|\\d+ ?oz)\\b`, "g"), " ")} `;
/** Other ways to put it, turned into "no X". */
const PUT_PLAINLY: [RegExp, string | typeof aboutAll | typeof withSameName][] = [
  [/\b(?:without|with no|w o)\b/g, "without"],
  // "Pullman, not sliced" rules out every sliced one.
  [/\b(?:not|never|no|dont|do not) (?:pre ?)?(?:sliced?|cut)(?: (?:it|them))?(?= *(?:[,;.!?()\n:]|$|please|for))|\bno slic(?:es|ing)\b/g, " uncut , no sliced , "],
  [/\b(?:dont|do not|never) (?:pre ?)?(?:slice|cut) /g, " , no sliced , uncut "],
  [/\b(?:dont|do not) (?:think|believe|guess) (?:that )?(?:i|we|you|they)?(?: will| ll)? ?(?=need|want|like|order|use)/g, "do not "],
  [/\b(any|every)(?:thing)? but\b/g, "$1thing , no "],
  [/\ball but\b/g, "all , no "],
  [/\b(?:no|without|cut off|remove|hold|take off) (?:the )?crusts?\b|\bcrusts? (?:off|cut off|removed)\b|\bcrust free\b/g, "crustless"],
  [/\bun ?seeded\b|\bseedless\b|\bseeds? free\b/g, " , no seeds , "],
  [new RegExp(`\\b(?:replace|swap|trade|exchange|change|switch)(?: out)? (?!to\\b|from\\b)${UP_TO} (?:with|for|to|into|by) ${UP_TO}${ENDS}`, "g"), " , no $1 ; $2 "],
  [new RegExp(`\\b(?:switch|change|go|move)(?:ing)? from ${UP_TO} to ${UP_TO}${ENDS}`, "g"), " , no $1 ; $2 "],
  [new RegExp(`\\b(?:substitute|sub)(?: in)? ${UP_TO} with ${UP_TO}${ENDS}`, "g"), " , no $1 ; $2 "],
  [new RegExp(`\\b(?:substitute|sub|swap in)(?: in)? ${UP_TO} for ${UP_TO}${ENDS}`, "g"), " , $1 ; no $2 "],
  [new RegExp(`\\bprefer ${UP_TO} (?:to|over|than|not) ${UP_TO}${ENDS}`, "g"), " , $1 ; no $2 "],
  // "Brioche? No." "Brioche - 0, pita - 10."
  [/([^,;.!?()\n:]+?)\s*[?:-]+\s*(?:no|nope|none|zero|0)(?= *(?:[,;.!?()\n]|$))/g, " , no $1 , "],
  [/(?<!\bcan )\b(?:switch|change|go|move)(?:ing)? (?:us |me |it )?(?:over )?to\b/g, " , "],
  [new RegExp(`\\b(?:keep|leave|take)(?: (?:the|any|all|your))? ${UP_TO} (?:out|off|behind|away)\\b(?: of [^,;.!?()\\n]+)?`, "g"), " , no $1 , "],
  [new RegExp(`${SUBJECT} (?:is |are |was |were )?(?:not (?:needed|wanted|required|necessary|ok|okay|allowed|for us|for me)|no good|(?:a )?no ?go|a no|off limits|off the (?:list|menu|table|order)|cancell?ed|removed|excluded|dropped|discontinued|86e?d|eighty ?sixed|unwanted)\\b`, "g"), aboutAll],
  [new RegExp(`${SUBJECT} (?:is |are )?(?:no|out|off)(?: for \\w+)?${ENDS}`, "g"), aboutAll],
  [/(?<![\p{L}\p{N}])(?!(?:for|the|a|any|is|are|get|some|your|our|give|feel|of|and|or|us|me|have|offer|be) )((?:\p{L}+(?: \p{L}+){0,2} (?:or|and) )?\p{L}+(?: de \p{L}+)?)[ -]free\b/gu, " , no $1 , "],
  // "Not the wheat hot dog buns, the white ones": the white hot dog buns.
  [/\b(no|not|swap|dont [a-z]+) ([^,;.!?()\n:]+?)(\s*[,;.]\s*)((?:(?:just|only|but|the|use|send|get|give us|we want|i want) )*(?:white|wheat|whole wheat|plain|regular|small|large|big|sliced|uncut))(?: (?:ones?|kind|type))?(?= *(?:[,;.!?()\n:]|$|please))/g, withSameName],
];

const SEEDED = new Set(named("Hamburger Buns with Seeds", "King Hamburger Buns")); // The King bun's own photo shows seeds, and its name doesn't say.
const TOPPED = new Set([...SEEDED, ...named("Focaccia", "Cinnamon Rolls", "Star Roll Butter", "Spanish Roll", "Spanish Roll, 4-pack")]);
const SWEET = new Set([...BREADS.filter((b) => b.group === "sweet" || b.group === "pies"), ...named("King Sweet Buns", "Spanish Roll", "Spanish Roll, 4-pack", "Raisin Roll", "Wheat Raisin Loaf", "Taro Rolls", "Pan de Leche Bun", "Pan de Leche, Large", "Pan de Leche, Small")]);
const notSliced = (b: Bread) => /not sliced/.test(b.pack);
/** Every bread that has this about it, or may have. A page that isn't sure doesn't offer it to someone who said no. */
const TRAITS: Record<string, (b: Bread) => boolean> = {
  seed: (b) => SEEDED.has(b),
  sesame: (b) => SEEDED.has(b),
  topping: (b) => TOPPED.has(b),
  topped: (b) => TOPPED.has(b),
  icing: (b) => TOPPED.has(b),
  sliced: (b) => (b.group === "loaves" && !notSliced(b)) || wordsOf.get(b)!.all.has("sliced"),
  uncut: notSliced,
  wheat: (b) => wheat(b) || b.name === "Roman Meal",
  brown: (b) => wheat(b) || b.name === "Roman Meal",
  white: (b) => WHITE.has(b) || (!wheat(b) && (b.group === "loaves" || b.group === "buns")),
  sweet: (b) => SWEET.has(b),
  big: (b) => /large|king/i.test(b.name),
  thick: (b) => /texas/i.test(b.name),
};
const SAME_TRAIT = new Map(Object.entries({ slice: "sliced", wholewheat: "wheat", wholegrain: "wheat", grain: "wheat", thickcut: "thick", large: "big", jumbo: "big", iced: "icing", glazed: "icing", dessert: "sweet", pastry: "sweet", mini: "small", little: "small" }));
/** Foods as well as names. Leaving out the breads named for one doesn't say the rest have none. */
const FLAVORS = new Set("raisin cinnamon taro pumpkin custard apple butter cheese cream milk leche wheat seed topping topped icing sweet".split(" "));
/** "The wheat ones", "that kind". */
const ONES = new Set("one kind type stuff version variety sort item thing product option style all any".split(" "));

interface LeftOut {
  /** What's left of the text. */
  wanted: string;
  out: Set<Bread>;
  sure: boolean;
  /** Some "no" couldn't be read. */
  unread: boolean;
}

/** The breads one ruled-out thing covers, or null when it names nothing on this list. */
function covered(typed: string): { breads: Bread[]; words: string[]; listed: boolean } | null {
  const { size, rest } = takeSizes(typed);
  const listed = [size.oz, size.inches, size.count, size.slices, size.sold].some((n) => n !== undefined);
  const said = oneWord(fold(rest)).split(" ").filter((w) => w && !new RegExp(`^${SMALL}$`).test(w)).map(single).filter((w) => !ONES.has(w));
  const known = (w: string) => SAME_TRAIT.get(w) ?? w;
  const read = said.map((w) => {
    const word = known(w);
    if (Object.hasOwn(TRAITS, word)) return word;
    const near = known(meant(w, false));
    if (VOCABULARY.includes(near) || Object.hasOwn(TRAITS, near)) return near;
    // "No tarro": the closest word on the list is the one to leave out.
    return EVERYDAY.has(w) || OTHER.has(w) || w.length < 4 ? undefined : VOCABULARY.find((v) => v.length > 3 && oneSlip(w, v));
  });
  const last = read.reduce((n, w, i) => (w ? i : n), -1);
  // "No frozen pan de sal" and "no ham rolls" say something this list can't.
  if (read.slice(0, last + 1).includes(undefined) || said.some((w) => OTHER.has(w) && !VOCABULARY.includes(w))) return null;
  const words = read.slice(0, last + 1) as string[];
  const bare = size.bare;
  if (!words.length && !listed && bare === undefined) return null;
  const breads = BREADS.filter(
    (b) =>
      words.every((w) => (Object.hasOwn(TRAITS, w) ? TRAITS[w]!(b) : wordsOf.get(b)!.all.has(w))) &&
      (!listed || fits(b, size, words.includes("raisin"))) &&
      (words.length > 0 || bare === undefined || [listedOz(b), listedInches(b), listedCount(b)].includes(bare)),
  );
  return { breads, words, listed };
}

/** Which breads they ruled out, and what's left of the text. */
function leaveOut(typed: string): LeftOut {
  const out = new Set<Bread>();
  let sure = true, unread = false;
  const plain = [...HARMLESS, ...PUT_PLAINLY].reduce(
    (t, [from, to]) => t.replace(from, to as string),
    ` ${typed.replace(/[！-～]+/g, (t) => t.normalize("NFKC")).toLowerCase().replace(/['’‘`´]/g, "").replace(/\bw ?\/ ?o(?:ut)?\b/g, "without").replace(/(^|\s)-(?=[a-z]{3})/g, "$1no ").replace(/\bn0(?= )/g, "no")} `,
  );
  const wanted = carryNo(plain).replace(RULED_OUT, (all: string, named: string | undefined, at: number, whole: string) => {
    if (named === undefined) return all;
    // "86 pan de sal, 40 pita" is how many.
    if (/^\s*86 (?!the|all|on)/.test(all) && /\d/.test(whole.replace("86", ""))) return all;
    // "Nothing over 24 oz" is a range, not a size.
    if (/\b(?:than|over|under|above|below|between|up to)\b/.test(named)) unread = true;
    // "No seeds on the hot dog buns" still wants the buns.
    const on = / on (.+)$/.exec(named)?.[1];
    const still = on && covered(on)?.words.some(naming) ? ` ${on} ` : "";
    // "No brioche for us or taro" rules out both.
    const things = named.replace(/\b(?:for|from|with|in|on|at|this|until|because|since|today|right now|as) (?:(?!\b(?:or|and|nor)\b|[&+/]).)*/g, " ");
    // "No pita and 10 croutons" wants the croutons. "No pita and croutons" may not.
    const cut = /\s(?:and|&|\+)\s+(?=\d|(?:an?|one|two|three|four|five|six|ten) )/.exec(things)?.index ?? things.length;
    const parts = things.slice(0, cut).split(/\s(?:or|and|nor|plus)\s|[&+/]/).filter((p) => p.trim());
    const all_ = parts.map(covered);
    if (!parts.length || all_.includes(null)) return all;
    const after = whole.slice(at + all.length);
    for (const { breads, words, listed } of all_ as NonNullable<ReturnType<typeof covered>>[]) {
      // "No rolls, just pan de sal": a kind is ruled out, and one of them named in full after it isn't.
      const kindOnly = !listed && words.length > 0 && words.every((w) => KINDS.has(w) || !Object.hasOwn(TRAITS, w));
      for (const b of breads) if (!(kindOnly && !nameOf(b).every((w) => words.includes(w)) && spelledOut(typedWords(after), b))) out.add(b);
      if (words.length === 1 && FLAVORS.has(words[0]!)) sure = false;
      // "No brioche, taro" and "no brioche, taro or pita" may each be one list.
      const next = /^\s*,([^,;.!?()\n]*)/.exec(after)?.[1] ?? "";
      const orNext = /^(?:\s*,[^,;.!?()\n]*)+\b(?:or|nor)\b/.test(after);
      if (words.some(naming) && !/^\s*(?:instead|rather|in place)\b/.test(all) && (orNext || !/\d|\b(?:only|just|but|add|send|give|get|need|want|order|yes|ok|a|an|one|two|three|please|instead)\b/.test(next)) && next.split(/\b(?:or|nor|and)\b/).some((p) => covered(p)?.words.some(naming))) unread = true;
    }
    return ` , ${still}${things.slice(cut)} `;
  }).replace(/[([][\s,]*[)\]]/g, " , ");
  return { wanted, out, sure, unread: unread || /なし|無し|抜き|ぬき|抜いて|除い|だめ|ダメ|駄目|不可|やめ|止め|キャンセル/.test(typed) || saysNo(wanted.replace(/\buncut\b/g, " "), PRINTED_NAMES) || MORE_NO.test(wanted) };
}
/** Beside the kit's own list: words that may mean "leave it out". One of these left over, and no bread is shown. */
const MORE_NO = new RegExp(
  `\\b(?:${[
    "not|nobody|no ?one|nope|nah|nay|nyet|nein|ayoko|(?:do|did|does|wo|ca|is|are|was|were|has|have|had|should|would|could|must|need|ai)nt",
    "(?:hold|lose|kill|cut|pull|bin|chop) the|(?:swear|lay|back|keep|stay|knock|come|call|sign)(?:ing)? off|(?:clear|rid|sick|tired) of|away from|to yourself|spare (?:me|us)|leave (?:it|them)|give up|turn(?:ed)? down|out of the question",
    "take away|hold(?:ing)? back|cross(?:ed|ing)? (?:off|out)|(?:has|have|had|got|gotta|needs?) (?:to )?go|(?:sent|send|sending|came|went) back|cutting|leave(?!(?: (?:it|them|these|the order))? (?:at|by|with|in|on|outside)\\b)|(?:do|live|doing) without|(?:done|finished|through|had it) with|(?:good|set) on|moved? on|moving on|(?:im|were|are|so|totally) over|over it|fed up|had (?:it|enough)|enough|can (?:go|wait)|(?:another|next) time|by mistake|by accident|go(?:es)? to waste|thumbs down|bad idea",
    "veto\\w*|ditch\\w*|scrap\\w*|delet\\w*|discontinu\\w*|halt\\w*|reject\\w*|refus\\w*|declin\\w*|deny|denied|forbid\\w*|prohibit\\w*|disallow\\w*|ban|bann\\w*|barred|void\\w*|eliminat\\w*|eras\\w*|strike|struck|withh\\w+|forget|forgo|forego|retir(?:e|ed|es|ing)|phas\\w+ out|suspend\\w*|paus\\w+|boycott\\w*|refrain\\w*|abstain\\w*|ax|axed?|nuke|trash|dump|toss|boot|shelve|bench|quit\\w*|ceas\\w*|stop\\w*",
    "no longer|unwanted|unnecessary|unneeded|unpopular|against|negative|rather|less|pass|despise|detest|loathe|gross|yuck\\w*|ew+|boo|goodbye|bye",
  ].join("|")})(?![\\p{L}\\p{N}])`,
  "u",
);

/** When a kind was typed, a bread of another kind isn't a match: wheat or white, sourdough, raisin, taro. */
function ofKind(breads: Bread[], tokens: string[]): Bread[] {
  const asked = (...words: string[]) => tokens.some((w) => words.includes(w));
  const [brown, white] = [asked("wheat", "wholewheat", "wholegrain"), asked("white")];
  const flavors = ["sourdough", "raisin", "taro"].filter((w) => asked(w));
  return breads.filter((b) => (brown === white || (brown ? !WHITE.has(b) : !wheat(b))) && flavors.every((w) => nameOf(b).includes(w)));
}

/** There's no wheat Texas Toast and no sourdough bun, so these are the nearest of the kind they typed. */
function nearestOfKind(instead: Bread[], tokens: string[]): Bread[] {
  const flavor = ["sourdough", "raisin", "taro"].find((w) => tokens.includes(w));
  if (flavor) return BREADS.filter((b) => nameOf(b).includes(flavor));
  const { group } = instead[0]!;
  if (tokens.includes("white")) return BREADS.filter((b) => b.group === group && WHITE.has(b));
  return group === "loaves" ? wheats : BREADS.filter((b) => b.group === group && wheat(b));
}

/** Words that name a bread, as against the ones that only say which size or kind. */
const naming = (w: string) => NAMES.has(w) || KINDS.has(w) || w === "japanese" || w === "butter";

interface Part extends Picked {
  /** This part of the text, when it's something else they asked for and nothing here is near it. */
  rest?: string;
}

/** Every bread asked for, one part of the search at a time. */
function eachPart(typed: string): Part[] {
  // "Pan de sal for breakfast" named the bread. On its own, "breakfast" is a question about which.
  const parts = inParts(typed).map((p) => (read(p).known.some(naming) ? p.replace(/(?:\bfor (?:\w+ )?)?\b(?:breakfast|brunch|lunch|supper)\b/gi, " ") : p));
  const reads = parts.map(read);
  // "Hot dog buns, 20 packs" names one bread, and "20 loaves" beside a name is only how many.
  const howMany = reads.map((r) => (r.size.other || r.size.bare !== undefined) && !r.sized && r.tokens.length > 0 && r.tokens.every((w) => KINDS.has(w)));
  const names = reads.map((r, i) => (howMany[i] ? [] : r.known.filter(naming)));
  /** Pullman comes in loaves, so "24 loaves" is how many. "10 rolls" beside it is another bread. */
  const countsNamed = (r: Read) => names.some((n) => n.some((w) => NAMES.has(w) && BREADS.some((b) => [w, ...r.tokens].every((x) => wordsOf.get(b)!.all.has(x)))));
  return parts.map((part, i) => {
    if (howMany[i] && countsNamed(reads[i]!)) return { breads: [], all: true };
    // Only a day, an amount or "please".
    if (!reads[i]!.sized && !reads[i]!.tokens.length && reads[i]!.size.bare === undefined) return { breads: [], all: parts.length > 1 };
    let text = part;
    let said = reads[i]!;
    // "2 pan de leche small, 3 large" is pan de leche twice, and "wheat and white bread" is two breads.
    if (parts.length > 1 && !howMany[i] && !names[i]!.length && (said.known.length > 0 || said.sized) && !said.tokens.some((w) => OTHER.has(w))) {
      const from = [...names.slice(0, i).reverse(), ...names.slice(i + 1)].find((n) => n.length > 0);
      // "40 pullman, 20 wheat": there's no wheat Pullman on the list, so it's their wheat bread.
      if (from && said.tokens.join() === "wheat" && !said.sized && names.flat().includes("pullman")) return { breads: wheats, all: true };
      // "4 wheat 28 oz" after a pullman is their wheat bread.
      if (from && !(said.sized && said.known.includes("wheat") && pick(part, said).all)) said = read((text = `${part} ${from.join(" ")}`));
    }

    const plain = foldWell(text);
    const off = offList(plain);
    if (off && !(off.close && [...DISHES, ...NEAREST].some(([word]) => off.word.test(word.exec(plain)?.[0] ?? ""))) && !/^sandwich(?:es)?$/.test(plain)) return none;
    const other = off || topic(plain) ? undefined : part.trim();

    const first = pick(text, said);
    // "Half" or "large" puts that one first.
    const shape = said.tokens.filter((w) => DESCRIBING.has(w) && !/wheat|white|grain/.test(w)).map((w) => (/^(?:big|jumbo)$/.test(w) ? "large" : /^(?:mini|little)$/.test(w) ? "small" : w));
    const shaped = (b: Bread) => shape.filter((w) => wordsOf.get(b)!.all.has(w)).length;
    const got = first.all || !shape.length ? first : { ...first, breads: [...first.breads].sort((a, b) => shaped(b) - shaped(a)) };
    const right = ofKind(got.breads, said.tokens);
    const breads = right.length || !got.breads.length ? right : nearestOfKind(got.breads, said.tokens);
    if (got.all) return { ...got, breads };
    if (!breads.length) return { ...none, rest: other };
    // A bread they named in full stays on the page, whatever else they typed.
    const spelled = ofKind(namesTyped(typedWords(text), BREADS), said.tokens).filter((b) => !breads.some((p) => family(p) === family(b)));
    // But the one with the size they typed comes first.
    const fitting = said.sized && breads.some((b) => fits(b, said.size, false));
    return { ...got, breads: fitting ? [...breads, ...spelled.filter((b) => !fits(b, said.size, false))] : [...spelled, ...breads] };
  });
}

/** What's typed in Japanese, as the list spells it. */
const inOurLetters = (typed: string) => typed.replace(/食パン|しょくぱん|ショクパン/g, " shokupan ").replace(/ミルクパン/g, " japanese milk bread ").replace(/パン粉/g, " bread crumbs ").replace(/パン/g, " bread ");

/** The search reads lowercase words without apostrophes. The page prints them as they were typed. */
function asTyped(read: string, typed: string): string {
  const letters = [...typed].map((c, at) => ({ c, at })).filter(({ c }) => !/['’‘`´]/.test(c));
  const at = letters.map(({ c }) => c.toLowerCase()).join("").indexOf(read);
  const chars = [...typed], from = letters[at], to = letters[at + read.length - 1];
  return at >= 0 && from && to ? chars.slice(from.at, to.at + 1).join("") : read;
}

const NO_MATCH = "We couldn’t match that wording. Ask us.";

/* ---------- When the sentence may mean something else ---------- */

/** Kitchen and bakery words the list itself doesn't print. None of them can turn a sentence around. */
const BAKERY =
  "toasties melt melts panini paninis blt blts reuben pbj club slider sliders cheeseburger cheeseburgers sloppy joe joes corndog lobster shrimp crab bratwurst bratwursts philly cheesesteak sub subs submarine meatball meatballs meatloaf tonkatsu calamari cutlet cutlets schnitzel parm croquettes breading gyro gyros shawarma falafel kebab kebabs hummus bruschetta crostini " +
  "kaiser poppy crustless crust crusts hoagie hoagies hero bolillo bolillos grinder ciabatta panko hokkaido pumpernickel rye multigrain hawaiian naan roti lavash tart tarts strudel swirl challah boule monay hopia caesar quiche quiches shokupan shoku desal breadcrum breadcrums unsliced basket baskets benedict benedicts key baguette baguettes baker bakers baking";
const OUR_WORDS = new Set(
  [...BREADS.map((b) => `${b.name} ${b.also ?? ""} ${b.pack.replace(/\bnot\b/, "")}`), ...GROUPS.map((g) => g.name), ...VOCABULARY, ...OTHER, ...DESCRIBING, ...NAMES, ...KINDS, BAKERY]
    .flatMap((words) => words.toLowerCase().match(/[a-z]+/g) ?? [])
    .flatMap((w) => [w, single(w)]),
);
/** English words a slip away from a bread word: "give the pita a break", "stuck with pita". They're never taken for a spelling. */
const NOT_A_SLIP =
  /^(?:ample|bitter|bud?g|break|broad|broke|bungl|bur[gn]|bust|butt?ed|cheat|cheer|crea[ks]|crud|crumb[ly]|crumm|crump|crus[eh]|deser|dissen|halt|hal[eo]|leach|leech|load|loan|mil[dl]|pai[dn]|paltry|pander|perplex|picket|pit[hsy]|plainly|raising|rebound|refus|refun|scar|see[knmp]|sell|shed|sicke|slack|slick|slid|slip|slit|smell|spill|stab|stagn|stal|star[ekv]|stay|stir|stin[gk]|stop|stuck|swe[ap]|swell|swept|tare|tarnish|thicket|tick|trick|turno[fu]|uncouth|whin|whit[eh]r|wither)/;
/** "Brioch", "texs tost": the search already reads these as a bread. */
const slipped = (w: string) =>
  w.length > 3 && !EVERYDAY.has(w) && !NOT_A_SLIP.test(w) && (VOCABULARY.some((v) => v.length > 2 && oneSlip(w, v)) || (w.length > 5 && VOCABULARY.includes(meant(single(w), false))));
/** Ordinary ways to ask that hold a word the kit doesn't trust alone: "we still have pita" may mean they need none. */
const ASKED_PLAINLY: [RegExp, string][] = [
  [/\bturn overs?\b/g, " turnover "],
  [/\bstill available\b/g, " available "],
  [/\b(do|are|is|can|will) (you|u|they|there)( guys)? still\b/g, " $1 $2 "],
  [/\bbut also\b/g, " and "],
  [/\bbut (?=(?:the |only )?(?:plain|regular|white|wheat|small|large|big|sliced|uncut) (?:one|kind|type|size)s?\b|(?:sliced )?(?:thinner|thicker|smaller|larger|bigger)\s*(?:[,.!?]|$))/g, " "],
  [/\bregularly\b|\bque precio\b|\bcheaper than costco\b|\bok(?:ay)?(?=\s*(?:\?|$))/g, " "],
  // How a customer texts: who they are, who it's for, and small talk. Whole phrases, so no loose word can hide a "no".
  [/\b(?:its|this is|i am|im|my name is|names?(?: is)?|for) (?!not\b|no\b|a\b|the\b|over\b|off\b|out\b|done\b|bad\b|gone\b)[a-z]+ (?:here|from (?:the|a|our)) (?=\w)/g, " "],
  [/\b(?:my )?name(?:s| is)? (?:is )?(?!on\b|off\b|not\b)[a-z]+(?=\s*(?:[,.!?]|$))|\bunder (?:the )?name [a-z]+\b/g, " "],
  [/\b(?:write|put|print) (?:\w+ ){0,3}(?:name|happy birthday)\b(?: on (?:it|them|top|the cake))?/g, " "],
  [/\bset aside (?=\d|a |some |one |two )|\b(?:same|usual) as always\b|\b(?:after|before|on the way (?:to|from)|on my way (?:to|from)) (?:work|school|church|class)\b|\bgrew up (?:on|with|eating)\b|\bdoing (?=(?:a|our|my) )/g, " "],
  [/\bare (?:they|those|these|the) (?:\w+ ){0,3}back(?=\s*(?:\?|$|yet|today|this))/g, " "],
  [/\b(?:lol|omg|yo+|hi{2,}|hiya|heya|he+y{2,}|gonna|any chance|checking if|kinda|mostly|likes|craving|lunchtime|haha+|hehe+|homeless|shack|lola|lolo|tita|tito|kuya)s?\b|\b(?:he|she|theyll|hell|shell) (?=(?:drives?|will|ll|wants?|loves?|likes?|needs?|asked|can)\b)/g, " "],
  [/\b(send|give|get|bring|buy) (?:her|him) (?=\d|a |some )/g, "$1 "],
  [/\b(?:save|set|put) (?:me |us )?(?:aside )?(?=\d+ )/g, " send "],
  // No word is this long, and looking for a slip in one is slow.
  [/([a-z]{24})[a-z]+/g, "$1"],
  // What's left when "that aren't sweet" has been read.
  [/\bthat (?:is |are )?(?=\s*(?:uncut\b|sliced\b|,|$))/g, " "],
  [/\b(?:at|by|to|through) the back door\b|\b\d+ ?(?:%|percent) off\b/g, " "],
];
/** Plain words that turn a sentence around when they're together: "send the pita home", "cut the pita from the order". */
const TURNED =
  /\b(?:send|sending|sent|take|taking|took)\b[^.;!?\n]{1,60}\b(?:home|back|away)\b|\b(?:cut|pull|strike|take)\b[^.;!?\n]{1,60}\bfrom (?:the|my|our|this|that) (?:order|list|menu|delivery|truck)\b|\b(?:we|i|they) (?:only |just )?did\b|\b(?:red card|wrong|mistakes?|mistaken|credit (?:me|us)|can go|last thing|qty:? ?0)\b(?!\.\d)|\b(?:got|have) all (?:of )?(?:the|my|our)\b|\bother (?:store|shop|branch|bakery|bakers?|guys?|place|supplier|vendor)s?\b|\bswimming in\b|\btalk about\b|\breasons? (?:for|why)\b|\bchok\w+|\bshrink|\bdo (?:we|i) (?:\w+ )?need\b[^,;.!?\n]*\breally\b|\b(?:is|are) [^,;.!?\n]*\b(?:required|necessary|needed)\b|\bout of (?:my|our)\b|\bsmell|\bi (?:said|meant)\b|\blook at the\b|\bneed a (?:long )?break\b|\b(?:broke|break|breaking) up\b|\bstay (?:with|at|in)\b|\bfor now\b|\bon the shelf\b|\bdogs? (?:can|ate|eats?|gets?|will|loves?)\b|\bcome on\b|\band (?:me|i|us|we) are (?:finished|done|through)\b|\btypo\b|\b(?:better|nicer|softer|cheaper|fresher) than\b(?! costco)|\b(?:do|did) (?:you|u) really\b|\bhow much (?:do|will|can|would) (?:i|we) get\b|\bget out of\b|\bcome (?:and )?(?:get|take|collect|pick up)\b|\bmoney\b|\b(?:is|are) (?:only )?for (?!me|us|you|my|our|the|a|an|\d|\w+day)|\bshort last\b|\b(?:need|want|have|like) to cut (?!\w+ (?:into|in half|thick|thin))|\b(?:have|got) (?!an? )[^.;!?\n]{1,40}\bcoming from\b|(?<=[a-z]) ?[x×*] ?0\b(?![.\d])/;
/** What a Japanese search can say beside a bread, and still be only a search. */
const PLAIN_JAPANESE = /(?:ください|下さい|お願いします|おねがいします|ありますか|はありますか|欲しい|ほしい|注文|配達|値段|価格|いくら|ですか|です|ます|個|袋|箱|枚|本|斤|毎週|毎日|今日|明日|月曜|火曜|水曜|木曜|金曜|土曜|日曜|日|まで|から|グアム|[をはがのとでにもへや、。！？ー・\s])+/g;

/** Whether a piece of text names a bread, or what's on one. */
const namesOurs = (part: string) => /\bseed/.test(part) || typedWords(part).some((w) => VOCABULARY.includes(w)) || eachPart(part).some((e) => e.breads.length > 0);

/** Whether the text around the breads could be saying something this page doesn't understand. */
function mayMeanMore(wanted: string, afterNo: boolean): boolean {
  if (TURNED.test(wanted)) return true;
  // "Can the brioche" is a no. "Can the brioche be sliced" isn't.
  const canned = /\bcan the (?:\d+ ?(?:oz|inch) )?([a-z -]+?)(?: for us)?\s*(?:[,;.!?\n]|$)/.exec(wanted)?.[1];
  if (canned?.split(/[ -]+/).every((w) => OUR_WORDS.has(w))) return true;
  if (/[👎🤮🤢💀🗑🙅✗✘]/u.test(wanted)) return true;
  if (/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{Script=Hangul}\p{Script=Cyrillic}]/u.test(wanted.replace(PLAIN_JAPANESE, " "))) return true;
  // "No pita, brioche instead" and "brioche but keep the pita out": the "no" is read, so what's left is what they want.
  const rest = ASKED_PLAINLY.reduce((t, [from, to]) => t.replace(from, to), afterNo ? wanted.replace(/\binstead\b|\bbut\s+(?:(?:we|i|anything|everything|hello|hi|definitely|please|also|just|actually)\b\s*)*(?=[,;.!?]|$)/g, " ") : wanted);
  const typed = rest.toLowerCase().match(/[a-z]+/g) ?? [];
  const slips = new Set(typed.filter(slipped));
  // "Pan de sal, brioc" is a bread still being typed.
  const last = /[a-z]\s*$/i.test(rest) ? typed.at(-1)! : "";
  if ((last.length > 2 || typed.length === 1) && !NOT_A_SLIP.test(last) && VOCABULARY.some((v) => v.startsWith(last))) slips.add(last);
  // A part that names a bread, or what's on one, is read as a sentence. Any other short one is only something they don't list.
  return unsureWords(rest, (w) => OUR_WORDS.has(w) || slips.has(w), splitOrder(rest, { names: PRINTED_NAMES }), namesOurs).length > 0;
}

/** A search the page can stand behind. When it can't, the matches wait in `matched`, and nothing about them is said. */
export function find(query: string): Found {
  const { found, wanted, afterNo } = look(query);
  if (!(found.breads.length || found.near.length) || !mayMeanMore(wanted, afterNo)) return found;
  return { line: "We may have read that wrong, so we haven’t guessed.", breads: [], near: [], matched: found };
}

function look(query: string): { found: Found; wanted: string; afterNo: boolean } {
  const typed = inOurLetters(query.trim());
  const plain = foldWell(typed);
  const cant = "We can’t tell from here. Ask us.";


  // What they don't want is read from the whole text first, so it can't come back as another part of the order.
  const { wanted, out, sure, unread } = leaveOut(withoutNameCommas(typed).replace(NOT_WHEN, " ").replace(WHENS, " "));
  const rulesOut = out.size > 0;
  const nothing = (line: string) => ({ found: { line, breads: [], near: [] }, wanted, afterNo: rulesOut });
  // Nothing the bakery publishes says what's in a bread, so no bread is ever shown for these.
  if (aboutTheLabel(typed, plain)) return nothing(cant);
  // A "no" this page can't read may be about any of them.
  if (unread) return nothing(cant);
  const kept = (list: Bread[]) => list.filter((b) => !out.has(b));
  // Their page says "with seeds", not which seeds.
  if (/\bsesame\b/.test(plain)) return { found: { line: cant, breads: [], near: kept(named("Hamburger Buns with Seeds")) }, wanted, afterNo: rulesOut };
  const each = rulesOut && /^[\s,;.!?]*(?:(?:i|we|need|want|get|send|us|me|show|give|have) )*(?:any|every|all)(?:thing| (?:of )?(?:the |your )?(?:breads?|items?|products?))?[\s,;.!?]*$/.test(wanted) ? [{ breads: kept(BREADS), all: true }] : eachPart(wanted).map((e) => ({ ...e, breads: kept(e.breads) }));
  const breads = [...new Set(each.flatMap((e) => e.breads))];
  const note = [offList(foldWell(wanted))?.line, topic(plain)].filter(Boolean).join(" ") || undefined;
  if (!breads.length && rulesOut && /\b(?:any|some)thing\b.*\b(?:sandwich|toast)/.test(plain)) breads.push(...kept(BREADS.filter((b) => b.group === "loaves" && !/^(?:Croutons|Bread Crumbs)$/.test(b.name))));
  if (!breads.length) return nothing(note ?? (rulesOut ? cant : NO_MATCH));

  // Beside a bread, "that" would sound like the bread.
  const beside = note?.replace(NOT_HERE, "We don’t list the rest here. Ask us.");
  const missed = each.flatMap((e: Part) => e.rest ?? []).map((m) => asTyped(m, typed));
  const rest = missed.length ? `Also in your question: ${missed.join(", ")}.` : undefined;
  if (rest || !sure || each.length === 0 || !each.every((e) => e.all) || offList(plain)) return { found: { line: "These come closest. Your question goes as you typed it.", note: beside, rest, breads: [], near: breads }, wanted, afterNo: rulesOut };
  const also = each.length === 1 ? kept((each[0] as Part).also ?? []).filter((b) => !breads.includes(b)) : [];
  return { found: { line: `${breads.length} ${breads.length === 1 ? "item" : "items"}`, note: beside, breads, near: also }, wanted, afterNo: rulesOut };
}
