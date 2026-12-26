import type { HoldId } from "./data";

/** Things a kitchen or store asks for that the orders don't have, and where we'd point them. */
export interface Hint {
  /** Separated by commas. The one that ends what was typed wins, then the longest. */
  ask: string;
  /** The closest foods in the orders, best first. Left out when nothing is close. */
  foods?: string;
  hold?: HoldId;
  /** A dish: the foods could go in it. */
  dish?: boolean;
  /** Neither food nor paper. */
  supplies?: boolean;
  /** Says how a thing tastes or what it's packed in, so a food named after it wins: "teriyaki chicken" is chicken. */
  flavor?: boolean;
}

export const HINTS: readonly Hint[] = [
  // Guam's own table
  { ask: "red rice, hineksa agaga, hineksa, fried rice, brown rice, white rice, calrose, calrose rice, jasmine rice, jasmine, basmati, basmati rice, sushi rice, short grain rice, long grain rice, wild rice", foods: "rice" },
  { ask: "kelaguen, chicken kelaguen", foods: "chicken chicken-breasts chicken-thighs shrimp beef-top-round produce", dish: true },
  { ask: "shrimp kelaguen", foods: "shrimp produce", dish: true },
  { ask: "beef kelaguen", foods: "beef-top-round produce", dish: true },
  { ask: "finadene, fina denne, finadenne, finadeni", foods: "produce", dish: true },
  { ask: "kadon pika, kadun pika, kadu, kadon, chalakiles, estufao, estufado, adobo, tinola", foods: "chicken chicken-thighs eight-cut-chicken rice", dish: true },
  { ask: "tinaktak", foods: "ground-beef green-beans", dish: true },
  { ask: "loco moco", foods: "beef-patties rice eggs", dish: true },
  { ask: "musubi", foods: "rice", dish: true },
  { ask: "bbq, barbecue, barbeque, fiesta", foods: "chicken pork-spareribs beef-short-ribs chicken-quarters", dish: true, flavor: true },
  { ask: "sinigang, sisig, pork adobo", foods: "pork-spareribs diced-pork pork-loin", dish: true },
  { ask: "bulgogi, tapa, tapsilog", foods: "beef-ribeye beef-top-round", dish: true },
  { ask: "fish taco", foods: "tortillas cod", dish: true },
  { ask: "shrimp taco", foods: "tortillas shrimp", dish: true },
  { ask: "tostada, taco shell, tortilla wrap, sandwich wrap", foods: "tortillas" },
  { ask: "titiyas, taco, quesadilla, fajita", foods: "tortillas beef-fajita-strips", dish: true },
  { ask: "burger, hamburger, cheeseburger, slider", foods: "beef-patties ground-beef", dish: true },
  { ask: "lumpia, spring roll, eggroll wrapper, egg roll wrapper, lumpia wrapper", foods: "egg-rolls" },
  { ask: "gyoza, potsticker, dumpling, siomai, siopao, wonton, wonton wrapper, empanada", hold: "frozen" },
  {
    ask: "poke, sashimi, sushi, ahi, ahi tuna, ahi poke, tuna steak, tuna loin, tuna poke, fresh tuna, frozen tuna, yellowfin, yellowfin tuna, mahi, mahi mahi, hamachi, yellowtail, skipjack, tilapia, snapper, parrotfish, parrot fish, laggua, emperor fish, emperor, mafute, wahoo, marlin, salmon belly, milkfish, bangus, mackerel, saba, tatakitok, manahak, bass, sea bass, swordfish, sole, flounder, grouper, monkfish, perch",
    foods: "salmon-fillets halibut-steaks cod",
  },
  { ask: "white fish, whitefish, swai, basa, pangasius, fish and chips, fish fillet, fresh fish, whole fish", foods: "cod pollock-fillets haddock catfish-fillets" },
  { ask: "octopus, gamson, frog leg, frog, squid, calamari, eel, unagi, fish head, fish roe, fish cake, fish ball", hold: "frozen" },
  { ask: "scallop, mussel, clam, oyster, crawfish, crayfish, langoustine", foods: "shrimp lobster crab-legs" },
  { ask: "king crab, king crab leg, snow crab, snow crab leg, crab meat, crabmeat, dungeness crab, dungeness, blue crab, soft shell crab, whole crab", foods: "crab-legs" },
  { ask: "surimi, crab stick, crab cake", hold: "frozen" },
  { ask: "whole lobster, live lobster", foods: "lobster" },
  { ask: "fish stick, fish finger, battered fish", foods: "breaded-fish-portions pollock-fillets" },
  { ask: "tempura shrimp, shrimp tempura, popcorn shrimp, coconut shrimp", foods: "breaded-shrimp shrimp" },
  {
    ask: "shoyu, soy sauce, soya sauce, soy, kikkoman, tamari, ponzu, fish sauce, patis, bagoong, shrimp paste, oyster sauce, hoisin, hoisin sauce, teriyaki, teriyaki sauce, sauce, hot sauce, chili sauce, sweet chili sauce, sriracha, tabasco, steak sauce, worcestershire, worcestershire sauce, vinegar, rice vinegar, coconut vinegar, balsamic, miso, mirin, chili oil, sambal, gochujang, dinanche, donne dinanche, achote, achiote, annatto, coconut milk, coconut cream, coconut, coconut water, curry, curry powder, curry paste",
    hold: "dry",
    flavor: true,
  },
  { ask: "plum sauce, duck sauce, orange sauce, orange chicken sauce", foods: "sweet-and-sour-sauce" },
  { ask: "bbq sauce, barbecue sauce, barbeque sauce", foods: "ketchup" },

  // Meat
  { ask: "prime rib, prime rib roast, standing rib roast, rib roast, beef rib roast, bone in ribeye, tomahawk, tomahawk steak, cowboy steak", foods: "beef-rib beef-ribeye" },
  { ask: "sirloin, top sirloin, sirloin steak, sirloin tip, short loin, porterhouse, porterhouse steak, picanha", foods: "beef-loin striploin-steaks t-bone-steaks" },
  { ask: "filet mignon, fillet mignon, fillet steak, chateaubriand", foods: "beef-tenderloin" },
  { ask: "wagyu, angus, kobe", foods: "beef-ribeye striploin-steaks beef-loin", flavor: true },
  { ask: "flank steak, flank, skirt steak, flat iron, flat iron steak, tri tip, hanger steak, cube steak, minute steak", foods: "beef-top-round beef-loin swiss-steak" },
  { ask: "inside round, topside, roast beef, deli roast beef, london broil, eye of round, bottom round, rump, rump roast", foods: "beef-top-round beef-pot-roast" },
  { ask: "chuck roast, chuck steak", foods: "beef-chuck beef-pot-roast" },
  { ask: "kalbi, galbi, flanken", foods: "beef-short-ribs" },
  { ask: "oxtail, beef shank, shank, osso buco", foods: "stewing-beef beef-short-ribs" },
  { ask: "tripe, tongue, beef tongue, beef cheek, beef liver, liver, beef heart, beef bone, soup bone, marrow bone, kidney, intestine", hold: "frozen" },
  { ask: "shabu shabu, sukiyaki, sliced beef, shaved beef, shaved steak, philly steak, beef teriyaki, beef broccoli", foods: "beef-ribeye beef-top-round" },
  { ask: "beef stew", foods: "stewing-beef" },
  { ask: "meatball", foods: "ground-beef meatloaf" },
  { ask: "ground chicken, ground turkey, ground pork, ground lamb, ground meat", hold: "frozen" },
  { ask: "lamb, lamb chop, goat, veal, mutton, venison, bison, rabbit, rack of lamb", hold: "frozen" },
  { ask: "duck, goose, quail, cornish hen, game hen, pheasant", hold: "frozen" },
  { ask: "whole chicken, fryer chicken, roaster chicken, roasting chicken, rotisserie chicken, chicken leg, drumstick, chicken drumstick, chicken leg quarter, leg quarter, chicken piece, fried chicken", foods: "eight-cut-chicken chicken-quarters chicken" },
  { ask: "chicken feet, chicken liver, chicken gizzard, gizzard, chicken heart, chicken neck, chicken skin", hold: "frozen" },
  { ask: "karaage, chicken karaage", foods: "chicken-thighs chicken-tenderloins" },
  { ask: "popcorn chicken, chicken patty, chicken burger, chicken katsu, chicken cutlet, chicken cordon bleu, chicken finger, chicken strip, breaded chicken", foods: "chicken-tenderloins chicken-nuggets" },
  { ask: "turkey bacon, turkey ham, turkey sausage, turkey burger", foods: "turkey-breast turkey-roast" },
  { ask: "canadian bacon, bacon bit, pancetta, slab bacon", foods: "bacon ham" },
  { ask: "pork belly, belly, samgyupsal", foods: "bacon pork-spareribs pork-loin diced-pork pork-chops" },
  {
    ask: "pig, whole pig, suckling pig, lechon, pork shoulder, pork butt, boston butt, pulled pork, pork leg, carnitas, kalua pork, pork cutlet, tonkatsu, pork tenderloin, pork steak, pork hock, pork feet, char siu, ham hock, roast pork",
    foods: "pork-loin pork-spareribs diced-pork pork-chops",
  },
  { ask: "baby back rib, back rib, rib rack, rack of rib, st louis rib", foods: "pork-spareribs" },
  { ask: "hot dog, hotdog, corn dog, frankfurter, frank, wiener, bratwurst, longanisa, longaniza, chorizo, portuguese sausage, chamorro sausage, italian sausage, link sausage, sausage link, breakfast sausage, sausage patty, kielbasa, pepperoni", foods: "pork-sausage" },
  { ask: "deli meat, cold cut, sandwich meat, lunch meat, lunchmeat, bologna, salami, pastrami, prosciutto, mortadella", foods: "ham turkey-breast" },
  { ask: "spam, luncheon meat, tulip, vienna sausage, canned meat, canned ham, corned beef hash, canned corned beef, canned beef, canned chicken, sardine, canned mackerel", foods: "canned", hold: "dry" },
  { ask: "canned tuna, tuna can, tuna pouch, albacore, white tuna, canned fish, canned salmon", foods: "light-tuna" },

  // Chilled
  { ask: "whole milk, fresh milk, full cream milk, uht milk, shelf stable milk", foods: "milk" },
  { ask: "soy milk, oat milk, almond milk, rice milk, buttermilk, eggnog, whipping cream, heavy cream, whipped cream, cream, cooking cream, light cream, creme fraiche, tofu, kimchi, hummus, natto, tempeh, kefir, pudding, custard", hold: "chilled" },
  { ask: "half and half, coffee mate", foods: "creamer" },
  { ask: "sour cream", foods: "cream-cheese yogurt" },
  { ask: "evaporated milk, condensed milk, canned milk", foods: "dry-milk" },
  { ask: "margarine, ghee", foods: "butter" },
  { ask: "lard, crisco", foods: "shortening" },
  {
    ask: "american cheese, swiss cheese, mozzarella, mozzarella cheese, parmesan, parmesan cheese, feta, cottage cheese, ricotta, provolone, monterey jack, pepper jack, colby jack, blue cheese, brie, gouda, sliced cheese, shredded cheese, cheese slice, cheese stick, pizza cheese, cheese sauce, nacho cheese, queso",
    foods: "cheese",
  },
  { ask: "greek yogurt, frozen yogurt", foods: "yogurt" },
  { ask: "egg white, egg yolk, scrambled egg", foods: "liquid-eggs eggs" },
  {
    ask: "vegetable, veg, veggie, salad, salad mix, spring mix, mixed green, lettuce, romaine, iceberg, iceberg lettuce, arugula, cabbage, bok choy, napa cabbage, tomato, carrot, onion, green onion, scallion, red onion, shallot, leek, broccoli, cauliflower, spinach, kale, cucumber, celery, bell pepper, green pepper, red pepper, jalapeno, chili pepper, hot pepper, boonie pepper, donne, donne sali, doni sali, donni sali, garlic, ginger, herb, cilantro, parsley, basil, mint, chive, mushroom, squash, zucchini, pumpkin, eggplant, beet, radish, daikon, asparagus, artichoke, avocado, bean sprout, long bean, kangkong, bitter melon, taro, yam, cassava, breadfruit, lemmai, plantain, brussels sprout, snow pea",
    foods: "produce",
    flavor: true,
  },
  {
    ask: "fruit, fresh fruit, apple, banana, orange, lemon, lime, calamansi, grape, mango, papaya, berry, strawberry, blueberry, raspberry, cranberry, watermelon, melon, cantaloupe, honeydew, fresh pineapple, dragon fruit, kiwi, pear, peach, plum, cherry, starfruit, grapefruit, pomegranate, guava, lychee, passion fruit",
    foods: "produce",
    flavor: true,
  },
  { ask: "sweet potato, russet, russet potato, red potato, baking potato", foods: "potatoes" },
  { ask: "tater tot, hash brown, potato wedge, curly fries, waffle fries, sweet potato fries, steak fries", foods: "french-fries" },
  { ask: "mashed potato, potato salad", foods: "potatoes" },
  { ask: "frozen vegetable, mixed vegetable, pea, green pea, edamame, frozen broccoli, frozen corn, string bean, wax bean", foods: "green-beans okra" },
  { ask: "corn, sweet corn, corn on the cob", foods: "produce", flavor: true },

  // Bakery and sweets
  { ask: "croissant, danish, donut, doughnut, cinnamon roll, turnover, scone, puff pastry, phyllo, baked good", foods: "pastries" },
  { ask: "cake, cheesecake, cupcake, brownie, pie, apple pie, latiya, banana bread, dessert, pie crust, pie shell, pastry shell", foods: "pastries muffins" },
  { ask: "blueberry muffin, chocolate muffin, english muffin, corn muffin", foods: "muffins" },
  { ask: "pancake, hotcake, crepe", foods: "waffles french-toast" },
  { ask: "bread, bagel, bun, hamburger bun, hot dog bun, hotdog bun, sandwich bread, white bread, wheat bread, bread loaf, toast, garlic bread, baguette, sourdough, pita, naan, breadstick, pandesal, pan de sal, brioche, hawaiian roll", foods: "dinner-rolls" },
  { ask: "ice cream, gelato, sorbet, popsicle, sherbet, ice, ice cube, shave ice, mochi ice cream, frozen dessert", hold: "frozen" },
  { ask: "pizza, frozen pizza, cheese pizza, pepperoni pizza, pizza dough", foods: "pizza-crusts", flavor: true },
  { ask: "mac and cheese, macaroni and cheese", foods: "pasta cheese" },
  { ask: "breakfast burrito, chimichanga", foods: "burritos" },
  { ask: "tv dinner, frozen meal, entree, ready meal, frozen entree", foods: "lasagna enchiladas meatloaf" },
  { ask: "breakfast", foods: "waffles cereal french-toast eggs bacon" },

  // Dry
  { ask: "spaghetti, macaroni, elbow macaroni, ravioli, tortellini, penne, rigatoni, linguine, fettuccine, angel hair, lasagna noodle, noodle, egg noodle, ramen, udon, soba, pancit, saimin, yakisoba, chow mein, couscous, orzo", foods: "pasta" },
  { ask: "instant noodle, cup noodle, instant ramen, rice noodle, bihon, vermicelli", hold: "dry" },
  { ask: "oatmeal, oat, corn flake, grits, rolled oat, muesli, cheerio", foods: "cereal" },
  { ask: "granola", foods: "granola-bars cereal" },
  { ask: "canned vegetable, canned corn, cream corn, creamed corn, canned mushroom, canned tomato, diced tomato, crushed tomato, canned fruit, fruit cocktail, canned peach, canned bean, canned soup, pork and bean, baked bean", foods: "canned" },
  { ask: "pineapple chunk, pineapple ring, pineapple tidbit, sliced pineapple", foods: "canned-pineapple" },
  { ask: "black bean, pinto bean, red bean, red kidney bean, white bean, navy bean, mung bean, refried bean, garbanzo bean, chickpea, garbanzo", foods: "canned-kidney-beans" },
  {
    ask: "tomato sauce, tomato paste, spaghetti sauce, pasta sauce, marinara, pizza sauce, salsa, alfredo sauce, pesto, soup, chowder, clam chowder, cream of mushroom, chicken soup, noodle soup, chicken noodle soup, olive, pickle, relish, sauerkraut, caper, lentil, dried bean, gravy, broth, chicken broth, beef broth, vegetable broth, stock, chicken stock, beef stock, bouillon, soup base, dashi",
    hold: "dry",
    flavor: true,
  },
  { ask: "cooking oil, olive oil, canola oil, canola, vegetable oil, corn oil, peanut oil, sesame oil, coconut oil, fryer oil, frying oil, fry oil, soybean oil, truffle oil, palm oil, avocado oil", foods: "salad-oil" },
  { ask: "mayo, mayonnaise, best food, best food mayo, kewpie, kewpie mayo, tartar sauce, aioli", hold: "dry" },
  { ask: "italian dressing, caesar dressing, caesar, vinaigrette, blue cheese dressing, honey mustard dressing", foods: "ranch-dressing thousand-island-dressing" },
  { ask: "honey mustard, dijon, dijon mustard, dry mustard, mustard powder, brown mustard", foods: "mustard" },
  {
    ask: "salt, sea salt, pepper, black pepper, white pepper, peppercorn, spice, seasoning, msg, ajinomoto, garlic powder, onion powder, garlic salt, chili powder, chili flake, cayenne, paprika, cumin, oregano, thyme, rosemary, turmeric, cinnamon, nutmeg, vanilla, vanilla extract, baking powder, baking soda, yeast, cornstarch, corn starch, breadcrumb, bread crumb, panko, cocoa, cocoa powder, gelatin, food coloring, tempura, tempura batter, tapioca, frosting, sprinkle, cake mix, brownie mix, pancake mix, cornmeal, corn meal, masa, honey, jam, jelly, agave, marmalade, nutella, molasses, seaweed, nori, water chestnut, bamboo shoot, rice cake, rice cracker, mochi, beef jerky, jerky, nut, peanut, cashew, almond, walnut, pecan, pistachio, macadamia, trail mix, banana chip, dried fruit, cracker, saltine, baby food, baby formula, infant formula, protein powder, marshmallow, chocolate syrup",
    hold: "dry",
    flavor: true,
  },
  { ask: "peanut butter and jelly, almond butter, nut butter", foods: "peanut-butter" },
  { ask: "maple syrup, pancake syrup, maple, waffle syrup, breakfast syrup, corn syrup", foods: "imitation-maple-syrup" },
  { ask: "brown sugar, white sugar, granulated sugar, powdered sugar, icing sugar, cane sugar, raw sugar, sugar cube", foods: "sugar" },
  { ask: "sweetener, splenda, stevia", hold: "dry" },
  { ask: "cake flour, bread flour, all purpose flour, white flour, rice flour, almond flour, mochiko, whole wheat flour", foods: "flour" },
  { ask: "pretzel, popcorn, dorito, cheeto, pringle, tortilla chip, corn chip, nacho", foods: "potato-chips" },
  { ask: "chocolate chip cookie, oreo, biscuit", foods: "cookies" },
  { ask: "gum, lollipop, chocolate bar, chocolate, milk chocolate, dark chocolate, jelly bean, snicker, kit kat, m m, reese, skittle, twix, gummy, chewing gum", foods: "candy", flavor: true },
  { ask: "red bull, monster, monster energy, rockstar", foods: "energy-drinks" },
  { ask: "gatorade, powerade, electrolyte, electrolyte drink", foods: "sports-drinks" },
  { ask: "cola, coke, coca cola, diet coke, pepsi, sprite, 7up, 7 up, root beer, ginger ale, tonic, tonic water, club soda, sparkling water, seltzer, soda water, soda can", foods: "carbonated-drinks" },
  { ask: "bottled water, drinking water, purified water, mineral water, water bottle", foods: "spring-water" },
  { ask: "apple juice, grape juice, cranberry juice, pineapple juice, tomato juice, mango juice, fruit juice, juice box, lemon juice, lime juice, calamansi juice, orange concentrate, juice concentrate", foods: "orange-juice" },
  { ask: "lemonade, smoothie, kombucha, fruit punch, hawaiian punch, soda syrup, drink mix, tea, iced tea, ice tea, green tea, bubble tea, boba, milk tea, swiss miss, matcha, tea bag, hot chocolate, hot cocoa", hold: "dry" },
  { ask: "espresso, espresso bean, cappuccino, latte, decaf, decaf coffee, coffee bean, instant coffee, ground coffee, cold brew, iced coffee, kona coffee", foods: "coffee" },
  { ask: "beer, wine, red wine, white wine, cooking wine, liquor, alcohol, vodka, rum, whiskey, sake, soju, shochu, tequila, champagne, gin, brandy, caviar, saffron, truffle, foie gras, escargot, quinoa, protein bar, vitamin, supplement, energy bar" },

  // Paper, and what isn't
  {
    ask: "napkin, paper napkin, serviette, toilet paper, toilet roll, toilet tissue, bath tissue, tissue, facial tissue, tissue paper, kleenex, tp, paper towel, hand towel, kitchen roll, kitchen towel, paper cup, paper plate, paper bag, paper bowl, paper straw, brown bag, coffee cup, coffee filter, filter, coffee sleeve, cup sleeve, parchment, parchment paper, wax paper, butcher paper, receipt paper, receipt roll, printer paper, baking paper, cupcake liner, doily",
    hold: "paper",
  },
  { ask: "cup, lid, cup lid, coffee lid, plate, bowl, straw, bag, box, pizza box, takeout box, take out box, takeout, to go box, to go container, takeout container, food container, container, food tray, tray, packaging, disposable, carton", hold: "paper", flavor: true },
  {
    ask: "soap, dish soap, hand soap, detergent, dish detergent, laundry, laundry detergent, laundry soap, dishwashing liquid, bleach, degreaser, cleaner, floor cleaner, glass cleaner, cleaning supplies, sanitizer, hand sanitizer, disinfectant, sponge, scrubber, mop, broom, bucket, trash bag, garbage bag, bin liner, trash liner, can liner, glove, plastic glove, latex glove, nitrile glove, hairnet, apron, face mask, mask, foil, aluminum foil, tin foil, foil pan, foil container, aluminum pan, aluminum tray, plastic wrap, cling wrap, cling film, saran wrap, film, ziploc, plastic bag, plastic cup, plastic plate, plastic container, plastic, foam, foam cup, foam plate, foam box, styrofoam, styrofoam cup, clamshell, styrofoam clamshell, fork, plastic fork, spoon, plastic spoon, knife, knives, butter knife, steak knife, cutlery, utensil, chopstick, toothpick, skewer, charcoal, propane, candle, lighter, battery, shampoo, toothpaste, diaper, wet wipe, wipe, pan, frying pan, pot, cooking pot, wok, cookware, cutting board, rice cooker, coffee maker, coffee machine, espresso machine, ice machine, blender, mixer, oven, fryer, freezer, chiller, refrigerator, equipment, pet food, dog food, cat food, uniform, shirt, shoe, towel, table, chair, menu, cigarette, cigar, tobacco, motor oil, engine oil, gasoline, vape, medicine, flower, fertilizer, light bulb, tape, pen, phone, tire",
    supplies: true,
  },
];

/** Small talk around the thing itself. */
export const CHAT =
  /^(?:(?:hi|hello|please|um)\s+)*(?:(?:do|did|can|could|would) (?:you|u|you guys|i|we)(?: guys)? (?:have|sell|carry|stock|get|got|buy|order)(?: any| some)?|(?:have|has) you got(?: any)?|you got(?: any)?|(?:i|we)(?:m| am|re| are)? (?:need|want|looking for|look for)(?: some| any)?|looking for(?: some| any)?|need(?: some)?|got(?: any)?|any|some|price of|price for|how much is|how much for|how much are)\s+/;
export const CHAT_END = /\s+(?:please|pls|this week|today|now|in stock|on guam|in guam|guam|price|prices|cost|for sale|wholesale)$/;
/** "Case of eggs" is eggs, and how they're packed is part of the question. */
export const PACK = /^(?:an? )?(?:\w+ ){0,3}?(?:case|cases|box|boxes|bag|bags|can|cans|bottle|bottles|tray|trays|flat|flats|pack|packs|packet|packets|carton|cartons|sack|sacks|pallet|pallets|gallon|gallons|pound|pounds|lb|lbs|kilo|kilos|dozen|jar|jars|tub|tubs|loaf|loaves|crate|crates) of /;
/** Sizes and amounts. The orders don't show them. */
export const SIZES = new Set("lb lbs pound oz ounce kg kilo gram g ml liter gal gallon ct count dozen doz pk pack inch in case bulk wholesale large medium small big mini jumbo extra xl xxl thick thin size family individual single serve each unit quart pint half".split(" "));
/** These turn a food into something else, so nothing near it is worth offering. */
export const NOT_THE_SAME = new Set("non no not without free vegan vegetarian meatless plant based imitation mock fake impossible beyond substitute alternative dairyless eggless sugarless".split(" "));
/** Cuts and shapes at the end: "halibut fillet" is still halibut. */
export const SHAPES = new Set("fillet filet steak piece strip stick slice cube portion chunk nugget meat loin dip".split(" "));
/** How it's cut, kept or raised. The orders say something else, or nothing, so the food is close and no more. */
export const ASIDE = new Set("bone boneless skin skinless on off fresh raw cooked dried smoked sliced diced shredded chopped whole breaded unbreaded peeled organic halal kosher local deli salted unsalted grade a".split(" "));
/** Packs named at the end: "ketchup packets" is ketchup. */
export const PACKS_LAST = new Set("bag box can jar packet pouch bottle tub case pack sachet carton".split(" "));
/** Too broad to lead anywhere from the end of a longer name: a sushi roll isn't a dinner roll. */
export const VAGUE = new Set("sauce chip roll round loin water drink beverage snack sweets rib".split(" "));
