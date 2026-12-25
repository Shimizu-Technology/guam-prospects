import { fold, searchItems } from "../../kit/search";
import { FOODS, HOLDS, holdOf, inHold, type Food, type Hold, type HoldId } from "./data";

/** Things a kitchen or store asks for that aren't in the orders, and where we'd point them. */
interface Hint {
  /** Separated by commas. The longest one found in what was typed wins. */
  ask: string;
  /** The closest foods we've supplied, best first. */
  foods?: string;
  hold?: HoldId;
  /** A dish: the foods are what goes in it. */
  dish?: boolean;
  /** Neither food nor paper. */
  supplies?: boolean;
}

const HINTS: readonly Hint[] = [
  // Guam's own table
  { ask: "red rice, fried rice, rice cooker rice, brown rice, white rice, calrose, jasmine rice, jasmine, basmati, sushi rice, short grain, long grain, wild rice, congee", foods: "rice" },
  { ask: "kelaguen", foods: "chicken chicken-breasts chicken-thighs shrimp beef-top-round produce", dish: true },
  { ask: "finadene, fina denne, finadenne", foods: "produce", hold: "dry", dish: true },
  { ask: "kadon pika, kadu, kadon, chalakiles, estufao, estufado, adobo, tinola", foods: "chicken chicken-thighs eight-cut-chicken rice", dish: true },
  { ask: "tinaktak, picadillo, bulgogi meatball", foods: "ground-beef green-beans", dish: true },
  { ask: "loco moco", foods: "beef-patties rice eggs", dish: true },
  { ask: "musubi", foods: "rice", hold: "dry", dish: true },
  { ask: "bbq, barbecue, barbeque, grill, fiesta", foods: "chicken pork-spareribs beef-short-ribs chicken-quarters", dish: true },
  { ask: "sinigang, pork sinigang, sisig, lechon, pork adobo", foods: "pork-spareribs diced-pork pork-loin", dish: true },
  { ask: "bulgogi, tapa, tapsilog, jerky", foods: "beef-ribeye beef-top-round", dish: true },
  { ask: "titiyas, tacos, taco, quesadilla, wrap", foods: "tortillas", dish: true },
  { ask: "lumpia, spring roll, gyoza, potsticker, dumpling, siomai, siopao, wonton, empanada, egg roll wrapper, wonton wrapper, lumpia wrapper, wrapper", foods: "egg-rolls" },
  { ask: "poke, sashimi, sushi, ahi, mahi, mahi mahi, skipjack, tilapia, snapper, parrotfish, tuna steak, tuna loin, wahoo, marlin, salmon belly, milkfish, bangus, mackerel, saba, tatakitok, manahak, sea bass, swordfish, sole, flounder", foods: "salmon-fillets halibut-steaks cod" },
  { ask: "white fish, whitefish, fish and chips", foods: "cod haddock pollock-fillets halibut-steaks" },
  { ask: "octopus, squid, calamari, scallop, mussel, clam, oyster, crawfish, eel, unagi", foods: "shrimp lobster crab-legs" },
  { ask: "king crab, snow crab, imitation crab, surimi, crab meat, crab cake, crab stick", foods: "crab-legs" },
  { ask: "fish stick, fish cake, fish finger, fish ball", foods: "breaded-fish-portions pollock-fillets" },
  { ask: "shoyu, soy sauce, soya sauce, soy, kikkoman, tamari, ponzu, fish sauce, patis, bagoong, shrimp paste, oyster sauce, hoisin, teriyaki, teriyaki sauce, plum sauce", foods: "sweet-and-sour-sauce" },
  { ask: "hot sauce, chili sauce, sriracha, tabasco, bbq sauce, barbecue sauce, steak sauce, a1, worcestershire", foods: "sweet-and-sour-sauce ketchup mustard" },
  { ask: "achote, achiote, annatto, coconut milk, coconut cream, coconut, coconut water, boonie pepper, donne dinanche, vinegar, coconut vinegar, miso, mirin, chili oil, sambal, gochujang", hold: "dry" },

  // Meat
  { ask: "spam, luncheon meat, lunch meat, lunchmeat, tulip, vienna sausage, canned meat, canned ham, corned beef hash, canned corned beef, sardine, canned mackerel", foods: "canned", hold: "dry" },
  { ask: "canned fish, canned salmon", foods: "tuna" },
  { ask: "deli meat, cold cut, bologna, salami, pastrami, prosciutto, sandwich meat", foods: "ham turkey-breast corned-beef" },
  { ask: "pork belly, belly", foods: "bacon pork-spareribs pork-loin diced-pork pork-chops" },
  { ask: "pig, whole pig, suckling pig, pork shoulder, pork butt, pulled pork, pork leg, carnitas, kalua pork, ground pork, pork cutlet, tonkatsu, pork tenderloin, pork steak, pork hock, pork feet, pork skin, char siu", foods: "pork-loin pork-spareribs diced-pork pork-chops" },
  { ask: "baby back rib, rib rack, st louis rib", foods: "pork-spareribs beef-short-ribs" },
  { ask: "hot dog, hotdog, corn dog, frankfurter, frank, wiener, bratwurst, longanisa, longaniza, chorizo, portuguese sausage, link sausage, kielbasa, pepperoni", foods: "pork-sausage" },
  { ask: "wagyu, angus, kobe, tomahawk, porterhouse, picanha, flank steak, flank, skirt steak, flat iron, tri tip, hanger steak", foods: "beef-ribeye striploin-steaks beef-loin t-bone-steaks" },
  { ask: "chuck roast", foods: "beef-chuck beef-pot-roast" },
  { ask: "london broil, rump, beef shank, shank, oxtail, tripe, beef tongue, beef cheek, beef liver, beef bone, soup bone, beef shabu, shabu shabu, sukiyaki", foods: "beef-chuck stewing-beef beef-brisket beef-top-round" },
  { ask: "meatball, sloppy joe, hamburger helper", foods: "ground-beef" },
  { ask: "lamb, goat, veal, mutton, venison, bison", foods: "beef-rib beef-loin beef-tenderloin", hold: "frozen" },
  { ask: "duck, cornish hen, game hen, quail, chicken feet, chicken leg, drumstick, chicken liver, chicken gizzard, gizzard, rotisserie chicken, chicken wing dang, chicken karaage, karaage, fried chicken", foods: "chicken eight-cut-chicken chicken-quarters chicken-wings" },
  { ask: "popcorn chicken, chicken patty, chicken burger, chicken katsu, chicken cutlet, chicken cordon bleu, chicken finger, chicken strip", foods: "chicken-tenderloins chicken-nuggets chicken-breasts" },
  { ask: "ground turkey, turkey bacon, turkey burger", foods: "turkey-breast turkey-roast whole-turkey" },

  // Chilled
  { ask: "soy milk, oat milk, almond milk, rice milk, buttermilk", foods: "milk chocolate-milk" },
  { ask: "evaporated milk, condensed milk, canned milk, milk powder, infant formula, baby formula", foods: "dry-milk" },
  { ask: "cream, heavy cream, whipping cream, whipped cream, sour cream, half and half, creme fraiche, custard", foods: "milk cream-cheese yogurt" },
  { ask: "margarine, ghee, lard", foods: "butter shortening" },
  { ask: "american cheese, swiss cheese, mozzarella, parmesan, feta, cottage cheese, ricotta, provolone, nacho cheese, cheese sauce, blue cheese, queso, monterey jack", foods: "cheese cream-cheese" },
  { ask: "tofu, kimchi, hummus, natto, tempeh", hold: "chilled" },
  {
    ask: "lettuce, cabbage, bok choy, napa cabbage, tomato, carrot, onion, green onion, scallion, red onion, broccoli, cauliflower, spinach, kale, cucumber, celery, bell pepper, green pepper, red pepper, jalapeno, chili pepper, hot pepper, garlic, ginger, herb, cilantro, parsley, basil, mushroom, squash, zucchini, eggplant, beet, radish, daikon, asparagus, avocado, bean sprout, long bean, kangkong, bitter melon, taro, yam, cassava, breadfruit, lemmai, plantain",
    foods: "produce",
  },
  {
    ask: "apple, banana, orange, lemon, lime, calamansi, grape, mango, papaya, berry, strawberry, blueberry, raspberry, watermelon, melon, cantaloupe, honeydew, pineapple fresh, fresh pineapple, dragon fruit, kiwi, pear, peach, plum, cherry, starfruit, grapefruit, fresh fruit",
    foods: "produce",
  },
  { ask: "sweet potato, tater tot, hash brown, potato wedge, mashed potato, curly fry, onion ring", foods: "french-fries potatoes" },
  { ask: "frozen vegetable, mixed vegetable, pea, green pea, edamame, brussels sprout, broccoli floret", foods: "green-beans okra produce" },
  { ask: "corn, sweet corn, corn on the cob", foods: "produce canned" },
  { ask: "canned corn, cream corn, creamed corn", foods: "canned" },
  { ask: "apple sauce", foods: "canned-applesauce" },

  // Frozen bakery and sweets
  { ask: "croissant, danish, donut, doughnut, cinnamon roll, turnover, scone, cake, cheesecake, cupcake, brownie, pie, ice cream cake, latiya, pastry shell, puff pastry, phyllo, dessert, pie crust", foods: "pastries muffins" },
  { ask: "pancake syrup", foods: "syrup" },
  { ask: "pancake, hotcake, pancake mix", foods: "waffles french-toast syrup" },
  { ask: "bagel, bun, hamburger bun, hot dog bun, sandwich bread, white bread, wheat bread, toast, garlic bread, baguette, pita, naan, breadstick, pandesal, pan de sal", foods: "dinner-rolls" },
  { ask: "ice cream, gelato, sorbet, popsicle, ice candy, sherbet, frozen yogurt, ice, shave ice", hold: "frozen" },
  { ask: "pizza, frozen pizza, tv dinner, frozen meal, entree, ready meal", foods: "pizza-crusts lasagna enchiladas" },
  { ask: "mac and cheese, macaroni and cheese", foods: "pasta cheese lasagna" },
  { ask: "chimichanga, breakfast burrito, breakfast sandwich, sandwich", foods: "burritos" },

  // Dry
  { ask: "noodle, ramen, instant noodle, cup noodle, udon, soba, pancit, bihon, rice noodle, vermicelli, saimin, yakisoba, penne, linguine, fettuccine, angel hair, egg noodle, lasagna noodle, chow mein", foods: "pasta" },
  { ask: "oatmeal, oat, granola, corn flake, grits, rolled oat, muesli", foods: "cereal granola-bars" },
  { ask: "tomato sauce, tomato paste, spaghetti sauce, pasta sauce, marinara, pizza sauce, salsa", foods: "canned ketchup" },
  { ask: "canned tomato, diced tomato, crushed tomato, canned vegetable, canned mushroom, canned fruit, fruit cocktail, canned peach, canned bean, bean dip, pork and bean, baked bean, chickpea, garbanzo, olive, pickle, relish, sauerkraut, canned soup, soup, chowder, clam chowder, cream of mushroom", foods: "canned canned-chili" },
  { ask: "black bean, pinto bean, red bean, white bean, mung bean, refried bean, lentil, dried bean", foods: "canned-kidney-beans" },
  { ask: "olive oil, canola oil, vegetable oil, corn oil, peanut oil, sesame oil, coconut oil, fryer oil, frying oil, fry oil, soybean oil, truffle oil, palm oil", foods: "salad-oil shortening" },
  { ask: "mayo, mayonnaise, best food, hellmann, kewpie, tartar sauce, aioli, italian dressing, caesar dressing, caesar, vinaigrette, blue cheese dressing", foods: "ranch-dressing thousand-island-dressing salad-oil" },
  { ask: "gravy, broth, stock, bouillon, chicken broth, beef broth, soup base, dashi, curry, curry powder, salt, sea salt, pepper, black pepper, white pepper, spice, seasoning, msg, ajinomoto, garlic powder, onion powder, garlic salt, paprika, cumin, oregano, cinnamon, vanilla, baking powder, baking soda, yeast, cornstarch, corn starch, breadcrumb, bread crumb, panko, cocoa, gelatin, food coloring, tempura, tapioca, frosting, sprinkle, baby food", hold: "dry" },
  { ask: "honey, jam, jelly, maple syrup, agave, marmalade, nutella, molasses", foods: "syrup peanut-butter" },
  { ask: "brown sugar, powdered sugar, icing sugar, white sugar, cane sugar, sweetener, splenda, sugar packet", foods: "sugar" },
  { ask: "cake flour, bread flour, all purpose flour, rice flour, almond flour, mochiko, cake mix, cornmeal, corn meal, masa", foods: "flour" },
  { ask: "nut, peanut, cashew, almond, pistachio, macadamia, trail mix, dried fruit, cracker, saltine, pretzel, popcorn, dorito, cheeto, pringle, oreo, tortilla chip, nacho, seaweed, nori, rice cake, mochi, beef jerky", foods: "potato-chips cookies raisins granola-bars" },
  { ask: "gum, lollipop, chocolate bar, chocolate, snicker, gummy, marshmallow, snack", foods: "candy cookies" },
  { ask: "red bull, monster, rockstar", foods: "energy-drinks" },
  { ask: "gatorade, powerade, electrolyte, fruit punch, hawaiian punch", foods: "sports-drinks" },
  { ask: "coke, coca cola, pepsi, sprite, 7up, root beer, ginger ale, tonic, tonic water, club soda, sparkling water, soda water, soda syrup", foods: "carbonated-drinks" },
  { ask: "apple juice, grape juice, cranberry juice, pineapple juice, tomato juice, lemonade, fruit juice, juice box, lemon juice, lime juice, calamansi juice, smoothie, kombucha", foods: "orange-juice sports-drinks" },
  { ask: "tea, iced tea, ice tea, green tea, bubble tea, boba, milk tea, matcha, espresso, cappuccino, latte, hot chocolate, hot cocoa, decaf, coffee bean, coffee grounds", foods: "coffee creamer" },
  { ask: "beer, wine, red wine, white wine, cooking wine, liquor, alcohol, vodka, rum, whiskey, sake, soju, tequila, champagne", foods: "carbonated-drinks energy-drinks spring-water" },

  // Paper, and what isn't
  { ask: "napkin, serviette, toilet paper, toilet roll, toilet tissue, bath tissue, tissue, facial tissue, kleenex, tp, paper towel, hand towel, kitchen roll, kitchen towel, paper cup, paper plate, paper bag, paper bowl, paper straw, cup, lid, plate, bowl, straw, bag, brown bag, takeout box, take out box, to go box, to go container, takeout container, food container, container, food tray, tray, box, packaging, disposable, coffee filter, filter, coffee sleeve, cup sleeve, parchment, wax paper, butcher paper, receipt paper, receipt roll, printer paper, baking paper, cupcake liner, doily, wet wipe, wipe", hold: "paper" },
  { ask: "soap, dish soap, hand soap, detergent, laundry, laundry detergent, dishwashing liquid, bleach, degreaser, cleaner, floor cleaner, sanitizer, hand sanitizer, disinfectant, sponge, scrubber, mop, broom, bucket, trash bag, garbage bag, bin liner, trash liner, can liner, glove, plastic glove, hairnet, apron, face mask, foil, aluminum foil, tin foil, aluminum pan, foil pan, plastic wrap, cling wrap, cling film, saran wrap, film, ziploc, plastic bag, plastic cup, plastic container, plastic, foam, foam cup, foam plate, foam box, styrofoam, clamshell, fork, plastic fork, spoon, knife, knives, cutlery, utensil, chopstick, toothpick, skewer, charcoal, propane, candle, battery, shampoo, diaper, pan, pot, wok, cookware, rice cooker, freezer, refrigerator, equipment, pet food, dog food, cat food, uniform, towel, cigarette, tobacco", supplies: true },
];

/** Small talk and amounts. */
const NOISE = new Set("a an the of for with and in or any some do does you guys u have has got need carry sell want we i im looking buy order price prices cost case cases carton cartons pack packs pallet lb lbs pound pounds oz kg gal gallon gallons ct bulk wholesale please this week today guam dozen doz each".split(" "));
/** Words that never say what the food is. A match on one of these alone is no match. */
const TELLS_NOTHING = new Set(
  "red white green yellow black brown blue pink purple gold dark light fresh frozen chilled dry dried paper organic local imported large medium small big mini jumbo extra whole half cut sliced slice diced chopped minced shredded grated cooked raw smoked roasted fried grilled baked breaded stuffed boneless skinless bone skin style hot cold sweet sour spicy mild plain regular low fat free lean instant mix mixed variety assorted meat food good item strip piece stick bar".split(" "),
);

const single = (word: string) =>
  word.length < 4 || word.endsWith("ss") || word === "sweets"
    ? word
    : word.length > 4 && word.endsWith("ies")
      ? `${word.slice(0, -3)}y`
      : /(?:o|ch|sh|x|ss)es$/.test(word)
        ? word.slice(0, -2)
        : word.replace(/s$/, "");
const wordsOf = (text: string) => fold(text).split(" ").filter(Boolean).map(single);
/** Without the small talk, unless that's all there is. */
const gist = (words: string[]) => {
  const kept = words.filter((word) => !NOISE.has(word) && !/^\d+(?:lb|lbs|oz|kg|ct|pk)?$/.test(word));
  return kept.length > 0 ? kept : words;
};

const LEADS = FOODS.map((food) => {
  const name = wordsOf(food.name);
  return { food, name, text: `${food.name} ${holdOf(food.hold).name} ${food.aka}`, words: new Set([...name, ...wordsOf(`${food.aka} ${holdOf(food.hold).name}`)]) };
});
const PHRASES = HINTS.flatMap((hint) => hint.ask.split(", ").map((text) => ({ hint, text, words: ` ${gist(wordsOf(text)).join(" ")} ` })));

/** Foods with every one of these words in full, the ones named for them first. */
function called(asked: string[]): Food[] {
  if (asked.length === 0) return [];
  const rank = ({ name }: (typeof LEADS)[number]) => (name.join(" ") === asked.join(" ") ? 0 : asked.every((word) => name.includes(word)) ? 1 : 2);
  return LEADS.filter(({ words }) => asked.every((word) => words.has(word)))
    .sort((a, b) => rank(a) - rank(b))
    .map(({ food }) => food);
}

/** Half-typed and misspelled words. Short ones are one slip from too many others: "tip" is not "tin". */
function nearly<T extends { text: string }>(list: readonly T[], typed: string): T[] {
  const short = fold(typed).split(" ").filter((word) => word.length < 4);
  return searchItems(list, typed, ({ text }) => text).filter(({ text }) => short.every((word) => fold(text).replaceAll(" ", "").includes(word)));
}

export interface Found {
  /** What we've supplied that matches. */
  foods: Food[];
  /** Failing that, the closest things we've supplied, and the hold to look through. */
  closest: Food[];
  hold?: Hold;
  /** Set when the closest foods are what goes in this dish. */
  dish?: string;
  supplies?: boolean;
}

const hinted = ({ hint, text }: { hint: Hint; text: string }): Found => {
  const closest = (hint.foods?.split(" ") ?? []).flatMap((id) => FOODS.find((food) => food.id === id) ?? []);
  const hold = hint.hold ?? (hint.dish ? undefined : closest[0]?.hold);
  return { foods: [], closest, hold: hold && holdOf(hold), dish: hint.dish ? text : undefined, supplies: hint.supplies };
};

export function find(query: string): Found {
  const typed = fold(query).split(" ").filter(Boolean);
  const kept = gist(typed).map(single);

  // "Dry goods" is a whole hold, not one shelf of it.
  const all = HOLDS.find(({ name, asked }) => [name.toLowerCase(), asked].includes(typed.join(" ")));
  if (all) return { foods: inHold(all.id), closest: [] };

  const exact = called(typed.map(single));
  const foods = exact.length > 0 ? exact : called(kept);
  if (foods.length > 0) return { foods, closest: [] };

  // The last word is usually the thing itself: "teriyaki chicken" is chicken, "apple pie" is pie.
  const whole = ` ${kept.join(" ")} `;
  const known = PHRASES.filter(({ words }) => whole.includes(words)).sort((a, b) => Number(whole.endsWith(b.words)) - Number(whole.endsWith(a.words)) || b.words.length - a.words.length)[0];
  const last = kept.at(-1) ?? "";
  const named = known && !known.hint.dish && !whole.endsWith(known.words) && LEADS.some(({ name }) => name.includes(last)) && !TELLS_NOTHING.has(last);
  if (known && !named) return hinted(known);
  if (kept.every((word) => TELLS_NOTHING.has(word))) return { foods: [], closest: [] };

  const guess = gist(typed).join(" ");
  const close = nearly(LEADS, guess);
  if (close.length > 0) return { foods: close.map(({ food }) => food), closest: [] };
  const meant = named || guess.length < 3 ? undefined : (nearly(PHRASES, guess)[0] ?? nearly(PHRASES, kept.join(" "))[0]);
  if (meant) return hinted(meant);

  // "Beef heart" is no match, but one of its words still says where to look.
  for (const word of kept.reverse()) {
    if (word.length < 3 || TELLS_NOTHING.has(word)) continue;
    const some = called([word]);
    const rows = some.length > 0 || word.length < 6 ? some : nearly(LEADS, word).map(({ food }) => food);
    if (rows[0]) return { foods: [], closest: rows.slice(0, 4), hold: holdOf(rows[0].hold) };
  }
  return { foods: [], closest: [] };
}
