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
  /** An order line cut short could be this, so nobody can say it isn't there. */
  cut?: boolean;
}

/** "Oyster sauce" isn't oysters and "chicken bouillon" isn't chicken: each is read as one word, wherever it stands. */
const MADE_FROM = "chicken|beef|pork|ham|turkey|duck|lamb|bacon|sausage|fish|seafood|shrimp|prawn|lobster|crab|clam|oyster|mussel|squid|anchovy|bone|vegetable|veggie|mushroom|tomato|potato|soy|soya";
const MADE_INTO = "sauce|paste|broth|stock|bouillon|gravy|base|soup|chowder|bisque|consomme|powder|seasoning|flavoring|extract|cracker|juice|oil";
const CREAM_OF = "mushroom|chicken|shrimp|celery|potato|broccoli|onion|asparagus|tomato|corn|crab|seafood";
const SAUCES: Hint = {
  ask: [...MADE_FROM.split("|").flatMap((food) => MADE_INTO.split("|").map((made) => `${food} ${made}`)).filter((name) => !/^(?:soya? (?!sauce)|(?:vegetable|veggie) (?:oil|juice)|tomato (?:juice|cracker))/.test(name)), ...CREAM_OF.split("|").map((food) => `cream of ${food}`), "shrimp chip", "prawn chip", "egg drop soup", "egg flower soup", "ham and bean soup", "bean soup", "split pea soup"].join(", "),
  hold: "dry",
};
/** Those names, each as the one word it's read as. */
export const ONE_NAME = new Set(SAUCES.ask.split(", ").map((name) => name.replace(/ /g, "")));

export const HINTS: readonly Hint[] = [
  SAUCES,
  { ask: "roma, granny smith, fuji, gala apple, honeycrisp, pink lady, braeburn, mcintosh, vidalia, maui onion, walla walla, bartlett, bosc, anjou, clementine, mandarin, satsuma, hass, haas, heirloom, romaine, iceberg, butterhead, bibb, cremini, crimini, portobello, shiitake, enoki, napa cabbage, bok choy, shallot, persian cucumber", foods: "produce", flavor: true },
  // Guam's own table
  { ask: "red rice, hineksa agaga, hineksa aga ga, hineksa aga, hineksa, fried rice, brown rice, white rice, calrose, calrose rice, jasmine rice, jasmine, basmati, basmati rice, sushi rice, sinangag, arroz caldo, rice porridge, short grain rice, long grain rice, wild rice, cooked rice, kanin", foods: "rice" },
  { ask: "kelaguen", foods: "chicken chicken-breasts chicken-thighs shrimp beef-top-round produce", dish: true },
  { ask: "finadene, fina denne, finadenne, finadeni", foods: "produce", dish: true },
  { ask: "kadon pika, kadun pika, kadu, kadon, chalakiles, estufao, estufado, adobo, tinola", foods: "chicken chicken-thighs eight-cut-chicken rice", dish: true },
  { ask: "dried beef", foods: "beef-top-round", dish: true },
  { ask: "tinaktak", foods: "ground-beef green-beans", dish: true },
  { ask: "loco moco", foods: "beef-patties rice eggs", dish: true },
  { ask: "musubi", foods: "rice", dish: true },
  { ask: "bbq rib, barbecue rib, barbeque rib, smoked rib", foods: "pork-spareribs beef-short-ribs beef-rib" },
  { ask: "bbq, barbecue, barbeque, fiesta", foods: "chicken pork-spareribs beef-short-ribs chicken-quarters", dish: true, flavor: true },
  { ask: "sandwich bread, sandwich loaf, pan tosta, tosta", foods: "dinner-rolls" },
  { ask: "adobong manok, tinola, tinolang manok", foods: "chicken chicken-thighs eight-cut-chicken", dish: true },
  { ask: "empanada", foods: "ground-beef flour", dish: true },
  { ask: "eskabeche, escabeche", foods: "cod salmon-fillets produce", dish: true },
  { ask: "sinigang, sisig, pork adobo", foods: "pork-spareribs diced-pork pork-loin", dish: true },
  { ask: "bulgogi, tapa, tapsilog", foods: "beef-ribeye beef-top-round", dish: true },
  { ask: "fish taco", foods: "tortillas cod", dish: true },
  { ask: "shrimp taco", foods: "tortillas shrimp", dish: true },
  { ask: "titiyas, tatiyas, titiyas maies, titiyas arina, tostada, taco shell, tortilla wrap, wrap, flatbread", foods: "tortillas" },
  { ask: "taco, quesadilla, fajita", foods: "tortillas beef-fajita-strips", dish: true },
  { ask: "burger, hamburger, cheeseburger, slider", foods: "beef-patties ground-beef", dish: true },
  { ask: "lumpia, spring roll, eggroll wrapper, egg roll wrapper, lumpia wrapper", foods: "egg-rolls" },
  { ask: "gyoza, potsticker, dumpling, siomai, siopao, wonton, wonton wrapper, empanada", hold: "frozen" },
  {
    ask: "poke, sashimi, sushi, ahi, ahi tuna, ahi poke, tuna steak, tuna loin, tuna poke, fresh tuna, frozen tuna, yellowfin, yellowfin tuna, mahi, mahi mahi, hamachi, yellowtail, skipjack, tilapia, snapper, parrotfish, parrot fish, laggua, reef fish, emperor fish, emperor, mafute, wahoo, marlin, salmon belly, milkfish, bangus, galunggong, mahimahi, opakapaka, ono, onaga, mackerel, saba, tatakitok, manahak, atulai, achuman, tarakitu, bass, sea bass, swordfish, sole, flounder, grouper, monkfish, perch",
    foods: "salmon-fillets halibut-steaks cod",
  },
  { ask: "smoked fish, smoked salmon, smoked trout", foods: "salmon-fillets trout-fillets cod" },
  { ask: "white fish, whitefish, swai, basa, pangasius, fish and chips, fish fillet, fresh fish, whole fish", foods: "cod pollock-fillets haddock catfish-fillets" },
  { ask: "octopus, gamson, frog leg, frog, squid, pusit, calamari, eel, unagi, fish head, fish roe, fish cake, fish ball", hold: "frozen" },
  { ask: "scallop, mussel, clam, oyster, crawfish, crayfish, langoustine", foods: "shrimp lobster crab-legs" },
  { ask: "king crab, king crab leg, snow crab, snow crab leg, crab meat, crabmeat, dungeness crab, dungeness, blue crab, soft shell crab, whole crab", foods: "crab-legs" },
  { ask: "surimi, crab stick, crab cake", hold: "frozen" },
  { ask: "whole lobster, live lobster", foods: "lobster" },
  { ask: "fish stick, fish finger, fish square, breaded fish square, battered fish", foods: "breaded-fish-portions pollock-fillets" },
  { ask: "tempura shrimp, shrimp tempura, popcorn shrimp, coconut shrimp", foods: "breaded-shrimp shrimp" },
  {
    ask: "shoyu, toyo, suka, soy sauce, soya sauce, soy, kikkoman, tamari, ponzu, fish sauce, patis, bagoong, shrimp paste, oyster sauce, hoisin, hoisin sauce, teriyaki, teriyaki sauce, sauce, hot sauce, chili sauce, sweet chili sauce, sriracha, tabasco, steak sauce, worcestershire, worcestershire sauce, vinegar, rice vinegar, coconut vinegar, balsamic, miso, mirin, chili oil, sambal, gochujang, dinanche, donne dinanche, achote, achiote, annatto, coconut milk, coconut cream, coconut, coconut water, curry, curry powder, curry paste",
    hold: "dry",
    flavor: true,
  },
  { ask: "plum sauce, duck sauce, orange sauce, orange chicken sauce", foods: "sweet-and-sour-sauce" },
  { ask: "bbq sauce, barbecue sauce, barbeque sauce", foods: "ketchup" },

  // Meat
  { ask: "prime rib, prime rib roast, standing rib roast, rib roast, beef rib roast, bone in ribeye, tomahawk, tomahawk steak, cowboy steak", foods: "beef-rib beef-ribeye" },
  { ask: "stir fry, stirfry", foods: "beef-fajita-strips chicken-breasts shrimp rice", dish: true },
  { ask: "stir fry beef, beef stir fry, beef stir fry strip, stir fry strip, stir fry meat", foods: "beef-fajita-strips", hold: "frozen" },
  { ask: "short plate, beef plate, beef short plate, plate rib, beef plate rib, plate short rib, beef plate short rib, navel, beef navel", foods: "beef-short-ribs beef-brisket", hold: "frozen" },
  { ask: "sirloin, top sirloin, sirloin steak, sirloin tip, short loin, porterhouse, porterhouse steak, picanha", foods: "beef-loin striploin-steaks t-bone-steaks" },
  { ask: "filet mignon, fillet mignon, fillet steak, chateaubriand", foods: "beef-tenderloin" },
  { ask: "wagyu, angus, kobe", foods: "beef-ribeye striploin-steaks beef-loin", flavor: true },
  { ask: "flank steak, flank, skirt steak, flat iron, flat iron steak, tri tip, hanger steak, cube steak, minute steak", foods: "beef-top-round beef-loin swiss-steak" },
  { ask: "inside round, topside, roast beef, deli roast beef, london broil, eye of round, bottom round, rump, rump roast", foods: "beef-top-round beef-pot-roast" },
  { ask: "chuck roast, chuck steak", foods: "beef-chuck beef-pot-roast" },
  { ask: "kalbi, galbi, flanken", foods: "beef-short-ribs" },
  { ask: "oxtail, ox tail, beef shank, shank, osso buco", foods: "stewing-beef beef-short-ribs" },
  { ask: "tripe, tongue, beef tongue, beef cheek, beef liver, liver, beef heart, beef bone, soup bone, marrow bone, kidney, intestine", hold: "frozen" },
  { ask: "shabu shabu, sukiyaki, sliced beef, shaved beef, shaved steak, philly steak, beef teriyaki, beef broccoli", foods: "beef-ribeye beef-top-round" },
  { ask: "beef stew", foods: "stewing-beef" },
  { ask: "meatball", foods: "ground-beef meatloaf" },
  { ask: "ground chicken, ground turkey, ground pork, ground lamb", hold: "frozen" },
  { ask: "ground meat, minced meat", foods: "ground-beef" },
  { ask: "leg, leg piece", foods: "chicken-quarters eight-cut-chicken crab-legs" },
  { ask: "dark meat, chicken dark meat", foods: "chicken-thighs chicken-quarters eight-cut-chicken" },
  { ask: "white meat, chicken white meat", foods: "chicken-breasts chicken-tenderloins turkey-breast" },
  { ask: "lamb, lamb chop, goat, veal, mutton, venison, bison, rabbit, rack of lamb", hold: "frozen" },
  { ask: "duck, goose, quail, pheasant", hold: "frozen" },
  // One order line is cut short at "CORNISH H", so nobody can say it isn't there.
  { ask: "cornish hen, game hen, cornish game hen", hold: "frozen", cut: true },
  { ask: "whole chicken, fryer chicken, roaster chicken, roasting chicken, rotisserie chicken, chicken leg, drumstick, chicken drumstick, chicken piece, fried chicken", foods: "eight-cut-chicken chicken-quarters chicken" },
  { ask: "chicken feet, chicken liver, chicken gizzard, gizzard, chicken heart, chicken neck, chicken skin", hold: "frozen" },
  { ask: "karaage, chicken karaage", foods: "chicken-thighs chicken-tenderloins" },
  { ask: "popcorn chicken, chicken patty, chicken burger, chicken katsu, chicken cutlet, chicken cordon bleu, chicken finger, chicken strip, breaded chicken", foods: "chicken-tenderloins chicken-nuggets" },
  { ask: "turkey bacon, turkey ham, turkey sausage, turkey burger", foods: "turkey-breast turkey-roast" },
  { ask: "canadian bacon, bacon bit, pancetta, slab bacon", foods: "bacon ham" },
  { ask: "tocino, humba, carnitas", foods: "diced-pork pork-loin" },
  { ask: "pork belly, belly, samgyupsal", foods: "bacon pork-spareribs pork-loin diced-pork pork-chops" },
  {
    ask: "pig, whole pig, suckling pig, lechon, pork shoulder, pork butt, boston butt, pulled pork, pork leg, carnitas, kalua pork, pork cutlet, tonkatsu, pork tenderloin, pork steak, pork hock, pork feet, char siu, ham hock, roast pork",
    foods: "pork-loin pork-spareribs diced-pork pork-chops",
  },
  { ask: "imitation crab, crab stick, imitation crab stick, surimi, kani, kanikama", hold: "frozen" },
  { ask: "country style rib, country rib", foods: "pork-spareribs pork-loin beef-short-ribs" },
  { ask: "baby back rib, back rib, rib rack, rack of rib, st louis rib", foods: "pork-spareribs" },
  { ask: "hot dog, hotdog, corn dog, frankfurter, frank, wiener, bratwurst, longanisa, longaniza, chorizo, portuguese sausage, chamorro sausage, italian sausage, link sausage, sausage link, breakfast sausage, sausage patty, kielbasa, pepperoni", foods: "pork-sausage" },
  { ask: "deli meat, cold cut, sandwich meat, lunch meat, lunchmeat, bologna, salami, pastrami, prosciutto, mortadella", foods: "ham turkey-breast" },
  { ask: "beefsteak tomato, globe grape, champagne mango, navel orange, oyster mushroom, tricolor pepper, bicolor pepper, assorted pepper", foods: "produce", flavor: true },
  { ask: "kokuho rose, kokuho, hinode, tamanishiki, nishiki, botan, homai, shirakiku, sunrice, sunwhite, tamaki", foods: "rice" },
  { ask: "ox and palm, ox palm", foods: "corned-beef" },
  { ask: "treet, ma ling, maling, dak, spam, luncheon meat, tulip, vienna sausage, canned meat, canned ham, canned beef, canned chicken, sardine, canned mackerel", foods: "canned", hold: "dry" },
  { ask: "corned beef hash, canned corned beef, corned beef can", foods: "corned-beef canned" },
  { ask: "canned tuna, tuna can, tuna pouch, albacore, white tuna, canned fish, canned salmon", foods: "light-tuna" },

  // Chilled
  { ask: "whole milk, fresh milk, full cream milk, uht milk, shelf stable milk", foods: "milk" },
  { ask: "soy milk, oat milk, almond milk, rice milk, buttermilk, eggnog, whipping cream, heavy cream, whipped cream, cream, cooking cream, light cream, creme fraiche, tofu, kimchi, hummus, natto, tempeh, kefir, pudding, custard", hold: "chilled" },
  { ask: "half and half, coffee mate", foods: "creamer" },
  { ask: "sour cream", foods: "cream-cheese yogurt" },
  { ask: "evaporated milk, condensed milk, canned milk", foods: "dry-milk" },
  { ask: "margarine, ghee", foods: "butter" },
  { ask: "lard, manteca, mantika, crisco", foods: "shortening" },
  {
    ask: "american cheese, swiss cheese, mozzarella, mozzarella cheese, parmesan, parmesan cheese, feta, cottage cheese, ricotta, provolone, monterey jack, pepper jack, colby jack, blue cheese, brie, gouda, sliced cheese, shredded cheese, cheese slice, cheese stick, pizza cheese, cheese sauce, nacho cheese, queso",
    foods: "cheese",
  },
  { ask: "greek yogurt, frozen yogurt", foods: "yogurt" },
  { ask: "egg white, egg yolk, scrambled egg", foods: "liquid-eggs eggs" },
  {
    ask: "vegetable, gollai, gulay, tumates, kamatis, talong, veg, veggie, salad, salad mix, spring mix, mixed green, lettuce, romaine, iceberg, iceberg lettuce, arugula, cabbage, bok choy, napa cabbage, tomato, carrot, onion, green onion, scallion, red onion, siboyas, sibuyas, shallot, leek, broccoli, cauliflower, spinach, kale, cucumber, celery, bell pepper, green pepper, red pepper, jalapeno, donne pika, siling labuyo, chili pepper, hot pepper, boonie pepper, donne, donne sali, doni sali, donni sali, garlic, ahos, bawang, luya, ginger, herb, cilantro, parsley, basil, mint, chive, mushroom, squash, zucchini, pumpkin, eggplant, beet, radish, daikon, asparagus, artichoke, avocado, bean sprout, long bean, kangkong, bitter melon, taro, suni, yam, nika, cassava, mendeoka, breadfruit, lemmai, plantain, brussels sprout, snow pea",
    foods: "produce",
    flavor: true,
  },
  {
    ask: "fruit, prutas, fresh fruit, apple, mansana, saging, banana, orange, lemon, lime, calamansi, grape, mango, papaya, berry, strawberry, blueberry, raspberry, cranberry, watermelon, melon, cantaloupe, honeydew, chandia, fresh pineapple, dragon fruit, kiwi, pear, peach, plum, cherry, starfruit, grapefruit, pomegranate, guava, lychee, passion fruit",
    foods: "produce",
    flavor: true,
  },
  { ask: "sweet potato, kamuti, kamote, russet, russet potato, red potato, baking potato", foods: "potatoes" },
  { ask: "tater tot, hash brown, hashbrown, potato wedge, curly fries, waffle fries, sweet potato fries, steak fries", foods: "french-fries" },
  { ask: "mashed potato, potato salad", foods: "potatoes" },
  { ask: "frozen vegetable, mixed vegetable, pea, green pea, edamame, frozen broccoli, frozen corn, string bean, wax bean", foods: "green-beans okra" },
  { ask: "corn, maies, mais, ilotes, sweet corn, corn on the cob", foods: "produce", flavor: true },

  // Bakery and sweets
  { ask: "croissant, danish, donut, doughnut, cinnamon roll, turnover, scone, puff pastry, phyllo, baked good", foods: "pastries" },
  { ask: "cake, cheesecake, cupcake, brownie, pie, apple pie, latiya, banana bread, dessert, apigigi, bibingka, ensaymada, pie crust, pie shell, pastry shell", foods: "pastries muffins" },
  { ask: "blueberry muffin, chocolate muffin, english muffin, corn muffin", foods: "muffins" },
  { ask: "pancake, hotcake, crepe", foods: "waffles french-toast" },
  { ask: "eggo", foods: "waffles" },
  { ask: "bread, bagel, bun, hamburger bun, hot dog bun, hotdog bun, white bread, wheat bread, bread loaf, toast, garlic bread, baguette, sourdough, pita, naan, breadstick, pandesal, pan de sal, brioche, hawaiian roll, pan, tinapay", foods: "dinner-rolls" },
  { ask: "ice cream, gelato, sorbet, popsicle, sherbet, ice, ice cube, shave ice, mochi ice cream, frozen dessert", hold: "frozen" },
  { ask: "pizza, frozen pizza, cheese pizza, pepperoni pizza, pizza dough", foods: "pizza-crusts", flavor: true },
  { ask: "chicken parmesan, chicken parm, chicken alfredo", foods: "chicken-breasts pasta cheese", dish: true },
  { ask: "mac and cheese, macaroni and cheese", foods: "pasta cheese" },
  { ask: "breakfast burrito, chimichanga", foods: "burritos" },
  { ask: "tv dinner, frozen meal, entree, ready meal, frozen entree", foods: "lasagna enchiladas meatloaf" },
  { ask: "breakfast", foods: "waffles cereal french-toast eggs bacon" },

  // Dry
  { ask: "spaghetti, macaroni, elbow macaroni, ravioli, tortellini, penne, rigatoni, linguine, fettuccine, angel hair, lasagna noodle, noodle, egg noodle, ramen, udon, soba, pancit, saimin, yakisoba, chow mein, couscous, orzo", foods: "pasta" },
  { ask: "instant noodle, cup noodle, instant ramen, rice noodle, bihon, vermicelli", hold: "dry" },
  { ask: "oatmeal, oat, corn flake, grits, rolled oat, muesli, cheerio", foods: "cereal" },
  { ask: "granola", foods: "granola-bars cereal" },
  { ask: "canned vegetable, canned green bean, canned pea, canned carrot, canned corn, cream corn, creamed corn, canned mushroom, canned tomato, diced tomato, crushed tomato, canned fruit, fruit cocktail, canned peach, canned bean, canned soup, pork and bean, baked bean", foods: "canned" },
  { ask: "pineapple chunk, pineapple ring, pineapple tidbit, sliced pineapple", foods: "canned-pineapple" },
  { ask: "black bean, pinto bean, red bean, red kidney bean, white bean, navy bean, mung bean, refried bean, garbanzo bean, chickpea, garbanzo", foods: "canned-kidney-beans" },
  {
    ask: "tomato sauce, tomato paste, spaghetti sauce, pasta sauce, marinara, pizza sauce, salsa, alfredo sauce, pesto, soup, chowder, clam chowder, cream of mushroom, chicken soup, noodle soup, chicken noodle soup, olive, black olive, pickle, relish, sauerkraut, caper, lentil, dried bean, gravy, broth, chicken broth, beef broth, vegetable broth, stock, chicken stock, beef stock, bouillon, soup base, dashi",
    hold: "dry",
    flavor: true,
  },
  { ask: "cooking oil, olive oil, canola oil, canola, vegetable oil, corn oil, peanut oil, fryer oil, frying oil, fry oil, soybean oil, palm oil", foods: "salad-oil" },
  { ask: "truffle oil, sesame oil, coconut oil, avocado oil, flaxseed oil, walnut oil, infused oil", hold: "dry" },
  { ask: "mayo, mayonnaise, best food, best food mayo, kewpie, kewpie mayo, tartar sauce, aioli", hold: "dry" },
  { ask: "italian dressing, caesar dressing, caesar, vinaigrette, blue cheese dressing, honey mustard dressing", foods: "ranch-dressing thousand-island-dressing" },
  { ask: "honey mustard, dijon, dijon mustard, dry mustard, mustard powder, brown mustard", foods: "mustard" },
  {
    ask: "salt, asiga, asin, sea salt, pepper, black pepper, white pepper, peppercorn, spice, seasoning, msg, ajinomoto, garlic powder, onion powder, garlic salt, chili powder, chili flake, cayenne, paprika, cumin, oregano, thyme, rosemary, turmeric, cinnamon, nutmeg, vanilla, vanilla extract, baking powder, baking soda, yeast, cornstarch, corn starch, breadcrumb, bread crumb, panko, cocoa, cocoa powder, gelatin, food coloring, tempura, tempura batter, tapioca, frosting, sprinkle, cake mix, brownie mix, pancake mix, cornmeal, corn meal, masa, honey, miet, jam, jelly, agave, marmalade, nutella, molasses, seaweed, nori, water chestnut, bamboo shoot, rice cake, rice cracker, mochi, beef jerky, jerky, nut, peanut, cashew, almond, walnut, pecan, pistachio, macadamia, trail mix, banana chip, dried fruit, cracker, saltine, baby food, baby formula, infant formula, protein powder, marshmallow, chocolate syrup",
    hold: "dry",
    flavor: true,
  },
  { ask: "almond butter, nut butter", foods: "peanut-butter" },
  { ask: "maple syrup, pancake syrup, maple, waffle syrup, breakfast syrup, corn syrup", foods: "imitation-maple-syrup" },
  { ask: "brown sugar, white sugar, granulated sugar, powdered sugar, icing sugar, cane sugar, raw sugar, sugar cube", foods: "sugar" },
  { ask: "sweetener, splenda, stevia", hold: "dry" },
  { ask: "cake flour, bread flour, all purpose flour, white flour, rice flour, almond flour, mochiko, whole wheat flour, self rising flour", foods: "flour" },
  { ask: "chicharon, chicharron, pork rind, pretzel, popcorn, dorito, cheeto, pringle, tortilla chip, corn chip, nacho", foods: "potato-chips" },
  { ask: "chocolate chip cookie, oreo, biscuit", foods: "cookies" },
  { ask: "gum, chukulati, lollipop, chocolate bar, chocolate, milk chocolate, dark chocolate, jelly bean, snicker, kit kat, m m, reese, skittle, twix, gummy, chewing gum", foods: "candy", flavor: true },
  { ask: "hard candy", foods: "candy" },
  { ask: "red bull, monster, monster energy, rockstar", foods: "energy-drinks" },
  { ask: "gatorade, powerade, fruit punch, electrolyte, electrolyte drink", foods: "sports-drinks" },
  { ask: "cola, coke, coca cola, diet coke, pepsi, sprite, 7up, 7 up, root beer, ginger ale, tonic, tonic water, club soda, sparkling water, seltzer, soda water, soda can", foods: "carbonated-drinks" },
  { ask: "bottled water, drinking water, purified water, mineral water, water bottle", foods: "spring-water" },
  { ask: "apple juice, grape juice, cranberry juice, pineapple juice, tomato juice, mango juice, fruit juice, juice box, lemon juice, lime juice, calamansi juice, orange concentrate, juice concentrate", foods: "orange-juice" },
  { ask: "lemonade, smoothie, kombucha, hawaiian punch, tea, iced tea, ice tea, green tea, bubble tea, boba, milk tea, swiss miss, matcha, tea bag, hot chocolate, hot cocoa", hold: "dry" },
  { ask: "drink mix, soda syrup, beverage base", hold: "dry", cut: true },
  { ask: "espresso, espresso bean, cappuccino, latte, decaf, decaf coffee, coffee bean, instant coffee, ground coffee, cold brew, iced coffee, kona coffee", foods: "coffee" },
  { ask: "beer, wine, red wine, white wine, cooking wine, liquor, alcohol, vodka, rum, whiskey, sake, soju, shochu, tequila, champagne, gin, brandy, caviar, saffron, truffle, foie gras, escargot, quinoa, protein bar, vitamin, supplement, energy bar" },

  // Paper, and what isn't
  {
    ask: "paper, paper platter, plastic platter, disposable platter, foil platter, aluminum platter, platter lid, paper product, paper good, paper item, paper supply, wrapping paper, copy paper, napkin, paper napkin, serviette, toilet paper, toilet roll, toilet tissue, bath tissue, tissue, facial tissue, tissue paper, kleenex, tp, paper towel, hand towel, kitchen roll, kitchen towel, paper cup, paper plate, paper bag, paper bowl, paper straw, brown bag, coffee cup, coffee filter, filter, coffee sleeve, cup sleeve, parchment, parchment paper, wax paper, butcher paper, receipt paper, receipt roll, printer paper, baking paper, cupcake liner, doily",
    hold: "paper",
  },
  // Food on a platter. A paper one is paper, and says so.
  { ask: "platter, party platter, deli platter, meat platter, cold cut platter, meat and cheese platter, sandwich platter, charcuterie, charcuterie board", foods: "ham turkey-breast cheese", hold: "chilled", dish: true },
  { ask: "cheese platter, cheese board, cheese tray", foods: "cheese cream-cheese", hold: "chilled", dish: true },
  { ask: "fruit platter, fruit tray, fruit basket, fresh fruit platter, veggie platter, vegetable platter, veggie tray, vegetable tray", foods: "produce", hold: "chilled" },
  { ask: "seafood platter, shrimp platter, seafood tower", foods: "shrimp crab-legs lobster", hold: "frozen", dish: true },
  { ask: "chicken platter, wing platter", foods: "chicken-wings chicken-tenderloins chicken-nuggets", hold: "frozen", dish: true },
  { ask: "rice paper, rice paper wrapper, spring roll wrapper", hold: "dry" },
  { ask: "cup, lid, cup lid, coffee lid, plate, bowl, straw, bag, box, pizza box, takeout box, take out box, takeout, to go box, to go container, takeout container, food container, container, food tray, tray, packaging, disposable, carton", hold: "paper", flavor: true },
  {
    ask: "soap, dish soap, hand soap, detergent, dish detergent, laundry, laundry detergent, laundry soap, dishwashing liquid, bleach, degreaser, cleaner, floor cleaner, glass cleaner, cleaning supplies, sanitizer, hand sanitizer, disinfectant, sponge, scrubber, mop, broom, bucket, trash bag, garbage bag, bin liner, trash liner, can liner, glove, plastic glove, latex glove, nitrile glove, hairnet, apron, face mask, mask, foil, aluminum foil, tin foil, foil pan, foil container, aluminum pan, aluminum tray, plastic wrap, cling wrap, cling film, saran wrap, film, ziploc, plastic bag, plastic cup, plastic plate, plastic container, plastic, foam, foam cup, foam plate, foam box, styrofoam, styrofoam cup, clamshell, styrofoam clamshell, fork, plastic fork, spoon, plastic spoon, knife, knives, butter knife, steak knife, cutlery, utensil, chopstick, toothpick, skewer, charcoal, propane, candle, lighter, battery, shampoo, toothpaste, diaper, wet wipe, wipe, frying pan, sheet pan, sauce pan, baking pan, pot, cooking pot, wok, cookware, cutting board, rice cooker, coffee maker, coffee machine, espresso machine, ice machine, blender, mixer, oven, fryer, freezer, chiller, refrigerator, equipment, pet food, dog food, cat food, uniform, shirt, shoe, towel, table, chair, menu, cigarette, cigar, tobacco, motor oil, engine oil, gasoline, vape, medicine, flower, fertilizer, light bulb, tape, pen, phone, tire",
    supplies: true,
  },
];

/** The orders that say boneless are the ones without bones. */
export const BONELESS = /\b(?:(?:without|with no|no|w\/?o) (?:the |any )?bones?\b(?! broth)(?:[ -]in\b)?|not bone[ -]in\b)/gi;
/** Kitchen shorthand, other languages and spellings, in the words the lists use. Only for finding a match: the buyer's own words are kept. */
export const SAME_WORDS: readonly [RegExp, string][] = [
  [/\bkahon\b/g, "box"],
  [/\bleggs?\b/g, "leg"],
  [/\bqtrs?\b/g, "quarter"],
  [/\b(breast|thigh|wing|leg|drumstick|chicken|beef|pork|turkey)s? meat\b/g, "$1"],
  [/\bbf\b/g, "beef"],
  [/\bap (?=flour)/g, "all purpose "],
  [/\bb ?s\b|\bbnls sknls\b/g, "boneless skinless"],
  [/\bb ?i\b(?= )/g, "bone in"],
  [/\b(?:bnls|bnlss|bonless)\b/g, "boneless"],
  [/\b(?:sknls|sknlss|skls)\b/g, "skinless"],
  [/\b(?:chix|chx|ckn|chkn|chk|chikin)\b/g, "chicken"],
  [/\b(?:brsts?|brst)\b/g, "breast"],
  [/\b(?:tky|trky|turk)\b/g, "turkey"],
  [/\b(?:frz|fz|fzn|frzn|froz)\b/g, "frozen"],
  [/\b(?:grd|grnd)\b/g, "ground"],
  [/\b(?:brd|brdd)\b/g, "breaded"],
  [/\b(?:stks?)\b/g, "steak"],
  [/\bwngs?\b/g, "wing"],
  [/\bthghs?\b/g, "thigh"],
  [/\b(?:veggies?|vegs?)\b/g, "vegetable"],
  [/\bpotatos?\b/g, "potato"],
  [/\btomatos?\b/g, "tomato"],
  [/\bmayo\b/g, "mayonnaise"],
  [/\byogh?urts?\b/g, "yogurt"],
  [/\bcheezes?\b/g, "cheese"],
  [/\bbeaf\b/g, "beef"],
  [/\bporc\b/g, "pork"],
  [/\begs\b/g, "egg"],
  [/\bkarne(?: ng|ng)? ?(?=(?:ba(?:ka|boy)|guaka)\b)|\b(?:ng|na)\b(?= (?:baka|baboy|maalat|manok)\b)/g, ""],
  [/\bma?nn?ok\b/g, "chicken"],
  [/\bsugger\b/g, "sugar"],
  [BONELESS, "boneless"],
  [/\bbone in\b/g, "bonein"],
  [/\b(?:non|un) breaded\b/g, "unbreaded"],
  [/\bbreading\b/g, "breaded"],
  [/\bp ?(?:and |n )?d\b/g, "peeled deveined"],
  [/\b(bun|wing|rib|egg|chip|nugget|tender)z\b/g, "$1s"],
  [/\bmaalat\b/g, "salted"],
  [/\bni(?:yok|yog)\b/g, "coconut"],
  [/\bkatnen babui\b|\bbabui\b|\bbaboy\b/g, "pork"],
  [/\btinala(?: na)? katne\b/g, "dried beef"],
  [/\bkatnen guaka\b|\bkatne\b|\bguaka\b|\bbaka\b/g, "beef"],
  [/\bmaies\b/g, "corn"],
  [/\bcorn beef\b|\bcorne?dbeef\b|\bcornbeef\b|\bkarne norte\b/g, "corned beef"],
  [/\bginiling(?: na)? +(?=\w)/g, "ground "],
  [/\bginiling\b/g, "ground meat"],
  [/\bliempo\b/g, "pork belly"],
  [/\btinapa\b/g, "smoked fish"],
  [/\btokwa\b/g, "tofu"],
  [/\bgata\b/g, "coconut milk"],
  // One word, so the "half" isn't read as a size.
  [/\bhalf (?:and |n )?half\b/g, "halfandhalf"],
  [/\b(?:guihan|isda)\b/g, "fish"],
  [/\bapple sauce\b/g, "applesauce"],
  [/\brib eyes?\b/g, "ribeye"],
  [/\bstrip loins?\b/g, "striploin"],
  [/\bbar b ?q\b|\bbbq\b/g, "bbq"],
  [/\b(?:8|eight) ?(?:cut|pc|piece|pieces)(?= |$)/g, "eight cut"],
  [/^peppers$/, "bell pepper"],
  [/\b1000 island\b/g, "thousand island"],
  [/\bfillets?\b|\bfilets?\b/g, "fillet"],
  [/\b(?:boull?i?on|bull?i?on|bouill?on|boullion)\b/g, "bouillon"],
  [new RegExp(`\\bcream of (${CREAM_OF})s?(?: soups?)?\\b`, "g"), "creamof$1"],
  [/\b(shrimp|prawn) chips?\b/g, "$1chip"],
  [/\begg (drop|flower) soups?\b/g, "egg$1soup"],
  [/\b(?:(ham) (?:and |n |with )?)?beans? soups?\b/g, "$1beansoup"],
  [/\bsplit peas? soups?\b/g, "splitpeasoup"],
  // Soup bones are bones.
  [new RegExp(`\\b(?!(?:soya? (?!sauce)|(?:vegetable|veggie) (?:oil|juice)|tomato (?:juice|cracker)))(${MADE_FROM})s? (?:noodle )?(${MADE_INTO})s?(?: (?:base|cubes?|powder|mix|packets?|concentrate|soup))*\\b(?! (?:bone|meat|cut)s?\\b)`, "g"), "$1$2"],
  [/\bcans? (?=tomato|corn|peach|pea\b|peas|bean|soup|fruit|mushroom|pineapple|vegetable|green bean|chili|kidney)/g, "canned "],
];

/**
 * How buyers start and end a request. Matched against the words one space apart, so the count of words taken off
 * is also how many to take off what they typed.
 */
const HELLO = "(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening|day)|there|please|pls|um|so|ok|also|just|kao|(?:(?:can|could) (?:you|u) (?:please )?|please )?(?:tell|let) (?:me|us)(?: know)?(?: if| whether)?|(?:i was |im |just |i am )?wondering (?:if|whether)|do you know if|if) )*";
const ANY = "(?: (?:me|us))?(?: (?:any|some|your|the|more|enough|extra|fresh stock of))?";
export const ASKING = new RegExp(
  `^${HELLO}(?:` +
    [
      "(?:(?:can|could|would) (?:you|i|we|u) |(?:i|we|id|wed) (?:need|want|would like|like) |need |want )?(?:please )?(?:(?:send|give|email|get|text|quote|share|see) )?(?:(?:me|us) )?(?:(?:a|an|your|the|some|this weeks) )?(?:(?:current|latest|best|case|full) )?(?:price|prices|pricing|quote|quotes|quotation|cost|costs|price list|list) (?:for|of|on)",
      "(?:does )?(?:anyone|anybody|someone|your (?:store|company|warehouse))(?: there| here)? (?:have|sell|carry|stock)",
      "(?:do|does|did|can|could|would|will) (?:you|u|ya|yall|i|we|they)(?: guys| all| still| also| currently| ever| usually| normally)* (?:have|has|sell|carry|stock|get|got|buy|order|supply|offer|purchase|find|keep|send|bring)",
      "(?:have |has )?(?:you|u|ya|yall)(?: guys| all| still| currently)* (?:got|have)|(?:(?:our|my|the) \\w+ (?:is|are) |(?:we|were|we are|im|i am|kitchens?|its|are) )?(?:(?:running|getting|almost|a bit|a little|pretty) )*(?:(?:low|short) on|out of)|(?:we|i) go through(?: (?:a lot|lots|plenty) of)?|available(?: po)?(?: ba)?(?: (?:ang|yung|si))?|(?:looking to |need to |time to |trying to )?(?:restock|stock up|refill)(?: on)?|got|guaha|guaha hamyu",
      "(?:meron|mayroon|may)(?: po)?(?: ba)?(?: kayong| kayo ng| kayo| po)?(?: ba)?",
      "(?:magkano|kuanto)(?: po)?(?: ba)?(?: ang| i)?",
      "(?:i|we|im|were|id|wed)(?: am| are| do| just| also| currently| really| will| would)* (?:need|want|like|have to buy|looking for|look for|looking to (?:buy|order|get)|searching for|trying to (?:find|get|buy))(?: to (?:buy|order|get|find))?",
      "(?:is|are) there any|is it possible to (?:get|order|buy)|(?:can|could) (?:you|u|yall|we|i) (?:please )?do(?= \\d)",
      "(?:can|could|would) (?:you|u) (?:please )?quote(?: me| us)?|quote(?: me| us)?",
      "(?:am |are )?looking (?:for|to buy|to order)|searching for|need(?: to (?:buy|order|get))?|want(?: to (?:buy|order|get))?",
      "where (?:can|do|could) (?:i|we) (?:buy|get|find|order)|who (?:sells|has|carries)",
      "(?:whats |what is |what are )?(?:the )?(?:price|prices|pricing|cost|quote) (?:of|for|on)",
      "how much (?:is|are|for|does|do|would)(?: a| an| it)?",
    ].join("|") +
    `)${ANY} `,
);
/** These only make a request together with an ending such as "do you have" or "in stock". */
export const ASKING_IF = new RegExp(`^${HELLO}(?:(?:what|which)(?: other)?(?: kinds?| types?| sorts?)?(?: of)?|is there|are there|is|are)${ANY} `);
export const ANY_OF = new RegExp(`^${HELLO}(?:any|some) `);
/** "Hey boss", "good morning team", "yo bro": a greeting, whoever it's to. It never changes what they're asking for. */
export const GREETING =
  /^\W*(?:(?:(?:hi(?![- ]?c\b)|hey|hello|yo|sup|hoy|hola|buenas|good (?:morning|afternoon|evening|day)|(?:morning|afternoon|evening|aloha)(?=\s*[,!.])|(?:hafa|h[åa]fa) adai)(?![\w'’])[\s,!.–—-]*)+(?:(?:there|again|boss|bossman|man|bro|brah|dude|friends?|team|guys|folks|everyone|sir|ma['’]?am|par|pare|primo|che['’]?lu|kuya|ate|bud|buddy|my (?:guy|man|dude|friend)|yall|y['’]all|po)(?![\w'’])[\s,!.–—-]*)*|my (?:guy|man|dude|friend),? |(?:boss|bossman|bro|chef|sir|ma['’]?am|guys)\s*,\s*|dear [a-z' ]{2,30},\s*)(?=[\s\S]*[a-z\d])/i;
/** And how they sign off. "No thanks" is an answer. */
export const THANKS = /(?<=\S)(?<!\bno)[\s,.!–—-]+(?<!\bno[\s,]+)(?:(?:and )?(?:please|pls|plz|thanks|thank (?:you|u)|thx|tnx|tnk[sx]|ty|salamat)(?: (?:so|very|much|po|again|in advance|a lot))*[\s,.!]*)+(\??)\s*$/i;
/** The same said first: "please no wings", "tnx, no shrimp". */
export const POLITE_FIRST = /^\W*(?:(?:please|pls|plz|kindly|thanks|thank (?:you|u)|thx|tnx|ty|salamat)(?: (?:so much|very much|po))?(?![\w'’])[\s,!.–—-]*)+(?=[a-z\d#])/i;
export const ENDING = / (?:please|pls|po|thanks|thank you|ty|this week|right now|now|in stock|on hand|in the (?:freezer|warehouse|store)|available|on island|(?:on|in) guam|price|prices|pricing|cost|for sale|(?:do|can|would) (?:you|u|yall|i|we)(?: guys)?(?: still| usually| currently)? (?:have|carry|sell|stock|offer|supply|get|order|buy)|you (?:have|got|carry|sell)|there|ba|kayo|cost)$/;
export const ENDS_ASKING = / (?:in stock|on hand|available|(?:do|can|would) (?:you|u|yall|i|we)(?: guys)?(?: still| usually| currently)? (?:have|carry|sell|stock|offer|supply|get|order|buy)|you (?:have|got|carry|sell)|this week|in this week|on island)(?: (?:right now|now|today|please|this week|currently))*$/;
/** Who, when and how often. Left out of the match, never out of the message. */
export const CONTEXT = / (?:instead of .+|(?:for|by|before|until|till|every|each|next|per|to (?:serve|feed|use|make|cook)) .+|asap|today|tomorrow|tonight|weekly|daily|monthly|a (?:week|month|day)|wholesale|on (?:mon|tues|wednes|thurs|fri|satur|sun)day)$/;
export const STARTS_LIKE_ONE = new RegExp(`^${HELLO}(?:do|does|did|can (?:you|u|i|we|they|someone|somebody|anyone|anybody|your|my|the|this|it|people)|could|would|will|is|are|was|have you|what|whats|which|where|wheres|when|whens|who|whos|how|hows|why|need|looking|searching|want|i|im|we|were|you|any|got|tell|send|meron|mayroon|may|magkano|kuanto|guaha)\\b`);

/** What a question can be about when it isn't a food. The first that fits is used. `answer` is something we publish. */
/** "What do you sell?", "menu", "full list": they'd like to look around. */
export const BROWSING = new RegExp(
  `^${HELLO}(?:(?:can i |could i |let me |id like to |i want to )?(?:please )?(?:show|send|give|get|see|browse|view)(?: me)? )?(?:` +
    `(?:what|whats)(?: all| else| kinds? of| types? of| sorts? of)?(?: foods?| products?| items?| things?| stuff| goods| flavors?)?(?: do| can| are| is)?(?: (?:you|u|yall|ya))(?: guys| all)?(?: currently| usually)? (?:sell|have|carry|got|get|offer|stock|supply|selling)` +
    `|what(?: ?i?s| are)? (?:available|fresh|in|in stock|on (?:the|your) (?:menu|list)|(?:the|your) (?:options|selection))` +
    `|(?:(?:the|your|ur|a|full|whole|entire|complete|product|products|food|item|all) )*(?:menu|catalog|catalogue|list|inventory|products|items|foods|selection|everything|options)(?: (?:you|u|yall)(?: guys)? (?:have|got|sell|carry))?` +
    `)(?: (?:this week|today|now|right now|in stock|available|there|please|pls|for sale))*$`,
);
export const BUSINESS: readonly { about: RegExp; answer?: "place" | "call" | "hours" }[] = [
  {
    answer: "hours",
    about: /^(?!.*\b(?:where|address|deliver\w*|pick ?up)\b).*\b(?:hours|open (?:on|today|now|tomorrow|late|at|until|sat\w*|sun\w*|mon\w*|week\w*|to the public)|(?:you|u|store|warehouse|office) open|opening (?:hours?|times?)|closed|closing|wh?[au]t time|when do you|(?:you|u) close)\b/,
  },
  {
    about: /\b(?:where (?:can|do|could|would) (?:i|we) (?:find|visit|see|meet|go|come)(?: to)?(?: (?:you|u|yall|ur|your)\b.*)?$|how (?:do|can|would) (?:i|we) (?:get|drive) (?:to|there)|(?:do|does) (?:you|u|yall)(?: guys)? have an? (?:\w+ )?(?:store|shop|showroom|location|warehouse|office)|(?:where (?:are|is|r)|wheres|whats|what is) (?:you|u|yall|(?:your|the) (?:\w+ )?(?:place|business|company|building|warehouse|office|store|shop)|your$)|located|location|(?<!\b(?:our|my|same|their|this|new|the delivery|delivery|email) )address(?! (?:is|as)\b)|directions|(?<!\b(?:our|my) )warehouse|(?:your|ur|main|head|sales) office|^office$|your store|store located)\b/,
    answer: "place",
  },
  {
    about: /\b(?:(?:how|where) (?:do|can|could|should|would) (?:i|we) (?:reach|contact|call|message|text|get (?:a )?hold|get in touch|talk|speak|email)|(?:reach|contact|call|message|text) (?:you|u|yall|someone|somebody)(?= |$)|get in touch|get (?:a )?hold of (?:you|u|yall|someone)|(?:your|ur|the) (?:cell|phone|contact|whatsapp)|who (?:handles|do i|do we|can i|should i|should we|is (?:my|our|the|your)|to)|(?:can|could|have) (?:you|u|yall|someone|somebody) (?:please )?call (?:me|us)|contact|telephone|phone number|your (?:phone|number|email)|call you|email|e mail|speak (?:to|with)|talk to|sales (?:rep|person|team|contact|manager)|salesman)\b/,
    answer: "call",
  },
  {
    about: /\b(?:deliver|delivers|delivered|delivery|deliveries|delivering|shipping|shipment|ship (?:to|it|them|this|orders?)|you ship|freight|saipan|tinian|rota|luta|cnmi|palau|chuuk|yap|pohnpei|kosrae|kwajalein|marshall islands)\b/,
  },
  { about: /\b(?:cancel\w*|change|changing|track\w*|where(?:s| is)|status of|update|updating|late with) (?:my|our|the|an?|this|that|yesterdays|todays) (?:\w+ )?(?:order|account|invoice)s?\b/ },
  { about: /\b(?:pick ?up|picking up|will call|(?<!\b(?:our|my|the) )walk ins?|come by|drop by|come in|stop by|visit)\b/ },
  {
    about: /\b(?:accounts?|credit|net 30|net thirty|payment|pay (?:by|with|in|on|for)|cash|credit card|invoices?|invoicing|tax|license|sign up|register|apply|application|become a (?:customer|distributor|dealer)|set up (?:an?|our))\b/,
  },
  {
    about: /\b(?:minimums?|moq|smallest order|lead times?|cut ?off|how (?:soon|fast|long|often)|how do (?:i|we|you) (?:order|buy|place|pay|get|sign|become|open|start)|how to order|place an order|order online|online|website|catalogu?e?s?|price ?lists?|product list|brochure|samples?|discounts?|returns?|refunds?|exchange|(?:phone|online|email|text|small|large|big|bulk|special) orders?|take orders?|split cases?|break cases?|broken cases?)\b/,
  },
  { about: /\b(?:(?<!food )trucks?|drivers?|parking|loading dock|call (?:me|us) back|jobs?|hiring|careers?|work for you|sponsor|sponsorship|donate|donation|football|soccer)\b/ },
  { about: /^(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|day)|thanks?|thank you|si yuus maase)$|\b(?:retail|households?|individuals?|the public|(?:supply|serve|sell to|work with) (?:\w+ )?(?:schools?|restaurants?|hotels?|stores?|shops?|churches|caterers|families|people|everyone|anyone|the military|the navy|the base))\b|^(?:what (?:do|can) (?:you|u|yall)(?: guys)? (?:have|sell|carry|do|offer|supply)|whats (?:in|available|new|good)|what (?:is|are) (?:in|available|your|the best)|whats .*this week|whats your)\b/ },
];
/** Says something about how our food is graded or where it's from, and isn't a food itself. */
export const ABOUT_OURS = /^(?:is|are|does|do|was|were|where does|where is|where are|how (?:old|fresh)) (?:your|the|this|these|all|it(?! possible)|that)\b/;

/** "Not frozen", "without shells", "instead of beef": what comes next is what they don't want, so it's never the answer. */
export const UNWANTED = /(?:(?:,\s*)?\bbut\s+)?\b(?:not|without|no|except(?: for)?|instead of|rather than)\s+(?:any\s+|the\s+)?(?!\d+(?![ -]?(?:cut|pcs?|pieces?)\b)|have\b|carry\b|sell\b|sure\b|only\b|just\b)(?=\S)/i;
const COUNT = "(?:#?\\d[\\d.,/x×%-]*|half|an?|one|two|three|four|five|six|seven|eight|nine|ten|dozen|couple|few|single)";
const UNIT = "(?:lbs?|pounds?|#|oz|ounces?|kg|kilos?|ct|counts?|cs|cases?|boxe?s?|bags?|cartons?|trays?|sacks?|pallets?|packs?|pks?|pcs?|dozen|gallons?|gal|bottles?|tubs?|(?:cans?|tins?|jars?)(?= of))";
const BIG = "(?:small|medium|large|xl|xxl|jumbo|colossal|big|extra(?! virgin)|size)";
/** "2 cases of", "16/20", "40 lb", "jumbo": how much of the food, or how big, in front of its name. "Eight-cut" is part of the name. */
const LOT = `(?:(?:(?:${COUNT}|${UNIT}|${BIG}|of|x|any|the|those)(?:[ -]+|(?<=\\d)(?=[a-z])))+)(?=[a-z])(?!(?:and|or|but|just|only|cut|pcs?|pieces?|piece|need|send)\\b)`;
/** A "no" goes through how much of it to the food itself: "no 16/20 shrimp" is no shrimp. */
export const NO_LOT = new RegExp(`\\b(not|without|no|except(?: for)?|instead of|rather than)\\s+${LOT}`, "gi");
export const LOT_FIRST = new RegExp(`^\\s*${LOT}`, "i");
/** Words that can't be the food somebody put an "x" after. */
const NOT_X = "(?!(?:ok|okay|yes|x|and|but|or|need|want|just|no|not|brand)\\b)";

/** Other ways to say "no", each put as "no" and the food, or as the food they do want and then "no". Read in this order. */
export const LEAVE_OUT: [RegExp, string][] = [
  // "Sin huevos"
  [/\bsin (?=[a-z])/gi, "no "],
  // "Not shrimp, chicken instead"
  [/^(?:no|not|skip)(?: the| any)? ([^,.;]+?)(?: please)?[,;.] (?:(?:just|only|send|give us|give me|get us) )*([^,.;]+?) instead(?=(?: please| thanks| thank you)?[.!]*$)/gi, "no the $1; just $2"],
  [/(\bleave out [^,.;]+? and (?:send|get|give) [^,.;]+?) instead(?=(?: please| thanks| thank you)?[.!]*$)/gi, "$1"],
  // "Take shrimp off and put chicken on"
  [/\btake (?:the |any )?([^.,;]+?) off(?: (?:the|my|our) (?:list|order))?(?:,| and| then|, and) (?:put|add) ([^.,;]+?)(?: on)?(?=(?: please| thanks| thank you)?[.!]*$)/gi, "no the $1; $2"],
  // "Rice but let's drop the chicken"
  [/\b(?:let['’]?s|go ahead and) (?=(?:drop|skip|scratch|cancel|remove|cut|cross|leave out|leave off)\b)/gi, ""],
  [/\b(?:do not|don['’]?t) quote(?: (?:me|us))?(?: (?:for|on))? (?!(?:until|till|before|yet|that|this|it|me|us)\b)(?=[a-z])/gi, "no "],
  // "No to the shrimp, yes to rice", "NO: beef, pork. YES: rice"
  [/^no: ?([^.;:]+?)[.;,]? yes: ?/gi, "omit $1; just "],
  [/\bno to (?!go\b)(?:the |any )?/gi, "no "],
  [/[,;.]? (?:and |but )?yes to (?:the )?/gi, "; "],
  [/\bno more (?=[a-z])/gi, "no "],
  [/\bnothing (?=(?:breaded|battered)\b)/gi, "not "],
  // "Rice only. We already have chicken"
  [/[.;,] (?:(?:and|but|because|since|cuz) )?we(?:['’]ve)? already (?:have|got) (?:the |some |enough )?(?!(?:an?|your|our|accounts?|credit|it|that|them|one)\b)([^,.;]+)/gi, "; no the $1"],
  // "The chicken has to go"
  [/^(?:the )?([^\d,.;:?!]+?) (?:has|have|needs?|gotta) (?:got )?(?:to )?go[.!]*$/gi, "no the $1"],
  // "But not breaded shrimp" is the breaded one, and "not breaded" is how they'd like it.
  [/\bbut not breaded (?=(?:shrimps?|prawns?|fish)\b)/gi, "but no the breaded "],
  [/,?\s*\b(?:no (?:rush|hurry|worries|problem|big deal|subs?|substitut\w+)|not both)\b|\b(?:switch(?:ing)?|chang(?:e|ing)) (?:our |my )?(?:suppliers?|vendors?|distributors?)\b|,?\s*\bnot too (?:thick|thin|big|small|large|spicy|salty|fatt?y?|lean)\b/gi, ""],
  // "Bacon x / eggs ok", but not "wings x 3", "2 x 10 lb" or "x large"
  [new RegExp(`(?<=^|[\\s,;/&.])((?:${NOT_X}[a-z][a-z'’-]* ){0,3}?${NOT_X}[a-z][a-z'’-]*)\\s+x(?=\\s*(?:[,;/.&!]|$)|\\s+(?!(?:large|small|heavy|lean|wide|long)\\b)[a-z])`, "gi"), "no the $1;"],
  // "Shrimp 86, rice 2 cs"
  [/(^|[,.;!?]\s*)([a-z][a-z'’ -]*?) 86(?:['’]?d)?\s*(?:$|[,.;!?])/gi, "$1no the $2;"],
  // "Ham or okra? Nah" is neither of them.
  [/^([^\d.;:?!]+ (?:and|or|&) [^\d.;:?!]+)\?\s*(?:no(?:pe)?|nah|not (?:today|now|yet|for us|this \w+)|nvm|never ?mind|pass|skip)[.!]*$/gi, "no the $1"],
  // "Shrimp? Not today" is "shrimp? no".
  [/\?\s*(?:not (?:today|now|yet|for us|this (?:time|week|month|round|order))|nah|nvm|never ?mind|pass|skip(?: it| that)?)(?=\s*(?:$|[,.;!]))/gi, "? no"],
  // Who it's for, and that it's an order, say nothing about the food: "no eggs for me".
  [/(?<=\S) (?:for (?:me|us)|(?:in|on|from) (?:the|my|our|this) order)(?=(?: please| thanks?| thank you)?\s*(?:$|[,.;!?\n]))/gi, ""],
  // "We're all set on rice", "zero ham", "get rid of the eggs"
  [
    /\b(?:(?:we|i)(?:['’]?(?:re|m)| are| am) (?:all )?(?:set|good|covered|fine|done|finished|through|over)(?: (?:on|for|with|ordering|buying))|(?:please )?hold off(?: on)?|(?:get|getting|got) rid of|(?:count|leave) (?:me|us) out (?:for|on|of)|(?:(?:we|i)(?:['’]?ve| have)? )?(?:stopped|quit|gave up|given up)(?: (?:on|buying|ordering|serving|using|selling|eating|getting|taking|carrying))?|not (?:even )?(?:a|one)(?: single)? (?:case|box|bag|piece|pound|ounce|bit|slice|can|one) of|zero(?! (?:sugar|cal\w*|carbs?|fat|trans|sodium|salt)\b)|(?:you|u) (?:can|may) keep) (?:any |all |the |your |that )*(?=\S)/gi,
    "no ",
  ],
  // "Chicken なし", "❌ bacon"
  [/([a-z][a-z ]*?)\s*(?:なし|無し|抜き|ぬき)/gi, "no $1 "],
  [/(?<=^|\s)×\s*(?=[a-z])/gi, "no "],
  // "W/o", "w/out", "n0 shrimp" and "wings -bacon"
  [/\bw\s?\/\s?o(?:ut)?\b/gi, "without"],
  [/\bn0(?= )/gi, "no"],
  [/(^|\s)-(?=[a-z]{3})/gi, "$1no "],
  // "Instead of shrimp, crab legs": what follows the comma is what they'd like.
  [/\b(?:instead of|rather than|in place of) (?:the |any )?([^,;.]+),\s*(?=\S)/gi, "no the $1; "],
  // "Instead of salmon can we get halibut"
  [/\b(?:instead of|rather than|in place of) (?:the |any )?([^,;.]+?)\s+(?=(?:can|could|may|do|would|will) (?:we|i|you|u)\b|(?:please|pls|send|get|give|need|want)\b)/gi, "no the $1; "],
  // "Swap bacon for ham", "prefer chicken to pork": one goes and the other is what they're after.
  [/\b(?:swap|replace|switch|trade|change)(?: out)?(?: from)? (?:any |all |the |my |our |that )*([^,.;]+?) (?:for|with|to) (?=\S)/gi, "no $1, just "],
  [/\bprefer(?:s|red)? ([^,;]+?) (?:to|over|instead of|rather than) (?:any |all |the )*(?=\S)/gi, "$1, no "],
  [/\bprefer(?:s|red)? (?=\S)/gi, "just "],
  // "Nothing but beef" is only beef.
  [/\b(?:nothing|none) (?:but|except|other than) (?=\S)/gi, "just "],
  // "Bacon that isn't smoked", "never frozen"
  [/\b(?:(?:that|which) (?:is|are|was|were)(?:n['’]?t| not)|never) (?=(?:frozen|breaded|smoked|cooked|raw|sliced|thawed|precooked|boneless|bone)\b)/gi, "not "],
  // "Neither beef nor pork"
  [/\bneither (?:the |any )*/gi, "no "],
  // "Baboy ayoko", "our kids hate okra"
  [/^([^\d,.;:?!]{2,30}?),? (?:ayoko|ayaw(?: ko| namin)?|bawal|munga(?: yo['’]?)?)(?: po)?[.!]*$/gi, "no $1"],
  [/\b(?:the|my|our) \w+ (?=(?:hates?|dislikes?|(?:wo|do|does|ca)n['’]?t (?:eat|like|touch|want|have)|(?:will not|cannot|never) (?:eats?|touch|want|have))\b)/gi, ""],
  // "Ham, eggs and rice no", "ham, eggs and rice are out"
  [/^((?!.*\b(?:yes|need|want|just|only|but|have|get|send|order)\b)[^\d.;:?!]+ (?:and|or|n|&) [^\d.;:?!,]+?),? (?:no(?:pe)?(?: thanks?| thank you| please)?|are (?:all )?(?:out|a (?:hard )?no(?:[ -]?go)?|off the (?:table|menu|list)))[.!]*$/gi, "no $1"],
  // "Pork is out, chicken only", "prawns are a no-go". "Chicken is out, need 5 cases" has run out of it.
  [/\b((?:(?!(?:but|and|need|want|just|only|so|because|please|the|our|my)\b)[^\s,.;:]+ ){0,4}?(?!(?:it|that|this|they|these|which)\b)[^\s,.;:]+) (?:is|are) (?:a )?(?:(?:hard |big |firm )?(?:no[ -]?go|no|nope|pass)\b|off (?:of )?(?:the|our|my) (?:table|menu|list|order)|off[ -]limits|off(?=\s*(?:$|[,.;!?]|(?:this|for|today|now)\b))|a no|not (?:wanted|needed|allowed|ok|okay|welcome|for us))\b\s*,?/gi, "no the $1;"],
  [/\b((?:(?!(?:but|and|need|want|just|only|so|because|please|the|our|my)\b)[^\s,.;:]+ ){0,4}?(?!(?:it|that|this|they|these|which)\b)[^\s,.;:]+) (?:is|are) out\b(?! of)(?=.*\b(?:only|just|instead)\b)/gi, "no $1"],
  // "Pork? No thanks, chicken thighs": that's the end of the pork. "Pork no, bacon no" can go on.
  [/\b([^\s,.;:?!]+(?: [^\s,.;:?!]+)?)\s?(?:\?\s?no(?:pe)?(?: thanks?| thank you| way| po| please)?|[:,-]?\s?\bno(?:pe)? (?:thanks?|thank you))[.!]*\s*[,;]/gi, "no the $1;"],
  // "Pork no", "bacon? no thanks"
  [/\b([^\s,.;:?!]+(?: [^\s,.;:?!]+)?)\s?[?:,-]?\s?\bno(?:pe)?(?: thanks?| thank you| way| po| please)?[.!]*(?=\s*(?:$|[,;]))/gi, "no $1"],
  [/\b(?:(?:keep|leave|leaving|left|keeping) (?:out|off)(?! (?:back|front|there|here)\b)|(?:take|taking) (?:out|off)(?= the| all| any)) (?:any |all |the )*(?=\S)/gi, "no "],
  [/\b(?:keep|leave|leaving|keeping|take|taking|cut|cross|strike|scratch) (?:any |all |the |my |our )*(?:\d+ (?:\w+ of )?)?((?:(?!(?:leave|keep|take|cut|but|need|send)\b)[^\s.;\d]+ ){0,7}?[^\s,.;\d]+) (?:out|off)\b(?: of (?:it|this|that|them|there|the \w+|my \w+|our \w+)| (?:the|my|our) (?:list|order))?/gi, "no $1"],
  [/\b(?:nothing|none|not anything) (?:with|that has|that have|that contains?|containing|has|made (?:with|from|of)|of|in) (?:any |all |the )*([^,.;]+?)(?: in (?:it|them))?(?=[,.;]|$)/gi, "no $1"],
  [
    /\b(?:omit|omitting|avoid|avoiding|skip|skipping|exclude|excluding|excepting|minus|hold the|nix|lose the|ditch|forget|86|eighty[ -]six|cancel|remove|scratch|drop(?! ?off| ?ship)|cut out|pass on|(?:stop|quit) (?:sending|ordering|buying|giving|bringing|with)?(?: us| me)?|hates?|dislikes?|sans|besides|(?:any|every)thing (?:but|except(?: for)?|besides|other than)|all but|other than|apart from|aside from|stay(?:ing)? away from|steer(?:ing)? clear of|sick of|tired of|not (?:(?:a )?(?:big )?fans? of|into|keen on|interested in|looking for|after)|no (?:need (?:for|of)|need|interest in|use for|thanks? (?:on|to|for)|longer (?:want|need|ordering|buying))|free (?:of|from)|munga|taya['’]?|ti ya['’]?-?hu|ayaw(?: ko| namin| kami)?|huwag(?: po)?(?: ang| ng)?|walang|wala|bawal(?: ang)?|hindi)(?: (?:ng|sa|ang|yo['’]?|any|all|the|more|our|my))* (?=\S)/gi,
    "no ",
  ],
  [/\bno more (?!than\b)(?!.*\b(?:need|order|left|send|until)\b)(?=\S)/gi, "no "],
  [/\b(?:(?:do not|don['’]?t|does not|doesn['’]?t|dont|doesnt|wont|won['’]?t|will not|never) (?:want|need|send|include|add|bring|like|use|take|serve|give|eat|touch|consume|put(?: in)?)|can(?:['’]?t| ?not) (?:do|use|stand|take|serve)) (?:me |us )?(?:any |all |the |more )*(?=\S)/gi, "no "],
  // "Not breaded", "no breading on them": the orders do say which ones are.
  [/\b(?:un|non|not)[ -]?breaded\b|\b(?:no|without) (?:any |the )?(?:breading\b|breaded(?=\s*(?:$|[,.;!?])))(?: on (?:the|those|my|them|it))?|\bbread(?:ing|ed)[- ]free\b/gi, "unbreaded"],
];
/** It says "no" and could mean either one: "substitute ham for bacon". */
export const EITHER_WAY = /\bsubstitut\w* \S.* (?:for|with|by)\b/i;
/**
 * Brands with a food or an everyday word in them, so "Lamb Weston fries" isn't lamb. The kit knows the plain ones, like Tyson.
 * The orders print no brand, so nobody can say from here that a food is theirs, or that it isn't.
 */
export const BRANDS =
  "arm (?:&|and) hammer|birds eye|crystal geyser|deer park|diamond (?:g|crystal)|gold medal|harris ranch|king arthur|la banderita|lea (?:&|and) perrins|log cabin|nature valley|ocean spray|snake river|sun ?maid|minute maid|hillshire farms?|egglands best|hebrew national|chef boyardee|general mills|marie callenders?|wayne farms|sanderson farms|van de kamps|fisher boy|lynden farms|don miguel|de cecco|wish ?bone|newmans own|mrs\\.? butterworths|international delight|dr ?pepper|greater omaha|national beef|peter pan|lamb weston|chicken of the sea|bumble ?bee|land o ?lakes|hidden valley|farmer johns?|oscar (?:mayer|meyer)|best foods|bar s|great value|members? mark|green giant|kings hawaiian|uncle bens?|blue bonnet|blue diamond|sunny fresh|dairy pure|perfect fit|simply orange|richs|foster farms?|meadow gold|del monte|sara lee|jimmy dean|betty crocker|aunt jemima|bobs red mill|jack daniels?|grey poupon|huy fong|silver swan|datu puti|mama sitas?|hills bros|kirkland signature|wonder bread(?= \\w)|frito lays?|gordons|jennie o|ore ida|frenchs|c ?& ?h|swiss miss(?= \\w)|marufuku|royal umbrella|golden phoenix|pacific rose|three ladies|bens original|dynasty(?= \\w)|elephant(?= rice)|hereford(?= corned)|ox (?:&|and) palm(?= corned)|palm(?= corned)|argentina(?= corned)|pacific(?= corned)|exeter(?= corned)|highlands(?= corned)|delimondo|ligo|555(?= sardine| tuna)|hokkaido(?= sardine)|century(?= tuna| corned)|dinty moore|underwood(?= dev)|celebrity(?= ham| lunch| canned)|bristol(?= ham| lunch| canned)";
/** And the ones with a place of their own in HINTS. "No Coke" can't mean any soda here is safe to offer. */
export const HINT_BRANDS = "kikkoman|tabasco|spam|tulip|coffee ?mate|crisco|kewpie|kokuho rose|kokuho|hinode|tamanishiki|nishiki|botan|homai|shirakiku|sunrice|sunwhite|tamaki|treet|ma ?ling|dak|ox and palm|ox & palm|splenda|ajinomoto|doritos?|cheetos?|pringles?|oreos?|nutella|snickers?|kit kats?|m ?& ?ms?|reeses?|skittles?|twix|red bull|monster(?= energy|$)|rockstar|gatorade|powerade|diet coke|coke|coca cola|pepsi|sprite|7 ?up|hawaiian punch|swiss miss|kleenex|saran wrap|ziploc|cheerios?|eggo";
/** Things made of more than one animal. "Beef bacon" is never answered with pork, or "turkey patties" with beef. */
export const ANIMALS = "beef|chicken|turkey|pork";
export const OF_ANY: readonly [RegExp, RegExp][] = [
  [/^(?:bacon|ham|sausage|hot ?dog|frank|wiener|link|jerky|spam|luncheon)/, /bacon|^ham$|sausage/i],
  [/^(?:patt|burger|meat ?ball|meat ?loaf|nugget|slider)/, /patties|ground|meatloaf|nuggets|sausage/i],
  [/^rib/, /rib(?!eye)/i],
  [/^wing/, /wings/i],
  [/^(?:leg|drum|thigh|quarter|breast)/, /chicken|turkey|crab/i],
  [/^(?:chop|steak|cutlet)/, /chops|steak|ribeye|swiss/i],
];
/** What to show when nothing else of that animal came up. */
export const FROM_ANIMAL: Record<string, string> = { beef: "ground-beef beef-patties", chicken: "chicken-tenderloins chicken-nuggets chicken-thighs", turkey: "turkey-breast turkey-roast whole-turkey", pork: "pork-sausage diced-pork pork-chops" };
/** People and everyday things as often as brands: "it's Scott from the food truck". */
export const NOT_ALWAYS_BRANDS = new Set("ida oscar monte sams hills arizona fiji lee mama aloha hidden grey philadelphia betty bobs mill sea jimmy dean farmer farmland gordon rich richs sara georgia pacific scott excel center side john magnolia argentina solo dart kum shin land lakes".split(" "));
/** Brand names only right in front of a food: "mission tortillas", but not "a mission lunch" or "whole birds". */
export const BEFORE_A_FOOD = new Set("palm arm hammer sunny select minute maid mission domino nature valley post general crystal pierre koch wayne birds eye viking trident hebrew national lion log cabin peter pan challenge snake river deer park harris snowdrift international delight king arthur miguel bays pilgrims planters alexia argo own".split(" "));
/** The kit counts these with brands, since they stand in front of a food the same way. */
export const KITCHEN = new Set("sause sauses souce rise ryce meet meets grn grnd portagee portugee portugeese chedder cheder mozarella mozerella parmesean mayonaise mayonnaise ketsup catsup vinager vinigar bananna bannana letuce lettuse brocolli brocoli cauliflour potatoe tomatoe chkn chkin ckn chix chx prem premo lunchmeat veg vegs frsh frzn frz bnls sknls applewood hickory crinkle shoestring curly wedge tater parboiled calrose jasmine basmati russet yukon idaho iqf vac vacuum colossal ppd pd crumbled panko parcooked butterflied center side wagyu bisquick sriracha ibp".split(" "));
/** "2 x 10 lb": the pack they'd like, said back to them beside a brand. */
export const PACK_SAID = /\b\d+(?:[x×/]| [x×/] ?)\d+(?:\.\d+)? ?(?:lbs?|#|oz|kg|ct|gal|pcs?)(?![a-z])|\b\d+\/#10\b/gi;
/** Left out for an allergy, a diet or a faith, by how it's put. */
export const FOR_A_DIET =
  /\bfree\b(?! (?:delivery|shipping|sample|range))|(?<!bone|skin|seed)less\b|\bnon[ -]?\w|\b(?:allerg\w*|intoleran\w*|diet\w*|relig\w*|faith|muslims?|islam\w*|jewish|jews?|hindus?|adventists?|vegetarians?|vegans?|halal|kosher|celiac|coeliac|pregnan\w*|medical\w*|doctor|react\w*|epi ?pen|anaphyla\w*|hives|makes? (?:me|him|her|them|us) (?:sick|ill))\b|\b(?:can(?:['’]?t| ?not)|cannot|not allowed to|shouldn['’]?t) (?:have|eat|consume|touch)\b/i;
/** Something they don't eat, with no word of why. */
export const WONT_EAT = /\b(?:eat|eats|eating|consume|consumes|touch|touches)\b/i;
/** Foods made of several things. Nobody can say from here that the one they ruled out isn't in them. */
export const MIGHT_HAVE_MEAT = /egg roll|sausage|lasagna|enchilada|burrito|sandwich|meatloaf|canned (?:goods|chili)|dressing|sauce|pasta/i;
/** Lard and gelatin come from these, so more could have them in it. */
export const LARD = /^(?:pork|pig|meat|beef|lard)s?$/;
/** Baked without it, far more often than not. */
export const PLAIN_BAKES = { lard: /waffle|toast/i, cheese: /waffle|toast|dinner roll|muffin|cereal|cookie|candy|granola/i };
/** Nobody would look for these in a waffle or a dinner roll, so "no bacon, eggs and waffles" gets both. */
export const MEATS = /\b(?:bacon|ham|chicken|turkey|poultry|sausage|hot ?dog|frank|shrimp|prawn|lobster|crab|fish|seafood|cod|salmon|tuna|halibut|catfish|steak|ribs?|wings?|thighs?|nuggets?|onions?|tomato(?:es)?|mushrooms?|peppers?)s?\b/i;
export const MADE_OF_MORE = /breaded|nugget|chicken tenderloin|sausage|waffle|pastr|muffin|roll|toast|crust|tortilla|lasagna|enchilada|burrito|sandwich|meatloaf|canned (?:goods|chili)|candy|cookie|granola|dressing|sauce|cereal|pasta|chips/i;
/** Whether it's in, and not what it is. */
export const STOCK = /\b(?:wh?at(?:['’]?s| is) in for|in stock|on hand|available|availability|(?:this|dis) week|do (?:you|u|ya|yall)(?: guys)?(?: still| currently)? have|have you got|you got|got any|is there|are there)\b/i;
/** Left out for an allergy, a diet or a faith, however it's put. */
export const NEVER_A_CHOICE = new Set("nut peanut almond walnut cashew pecan pistachio hazelnut macadamia sesame soy soya soybean wheat gluten lactose casein whey gelatin lard alcohol msg sulfite sulphite nitrate nitrite".split(" "));

/** Whole kinds of food. With the rest of an order beside them, they're left out by name and what's inside the others is a question. */
export const ASK_INSIDE = new Set(["shellfish", "dairy", "meat"]);

/** What a buyer can't do without and the orders don't record, so it's never a match. Foods to leave out are read by the kit. */
export const NEEDS =
  /\b(?:organic|non gmo|(?:gmo|sugar|salt|sodium|grain|hormone|antibiotic|cage) ?free|no (?:added )?(?:salt|sugar|hormones?|antibiotics?)(?: added)?|without (?:added )?(?:salt|sugar)|(?:low|reduced|lower|less) (?:sodium|salt|sugar|carb|calorie|cholesterol)|sugarless|zero (?:sugar|cal\w*|carbs?|fat|sodium|salt)|keto(?: friendly)?|diabetic(?: friendly)?|free range|grass fed|unsalted|unsweetened)\b/;
/** With one of these the ordinary food is no use, so it isn't offered at all. */
export const NOT_WITHOUT = /\b(?:keto|diabetic|(?:sugar|grain) ?free|sugarless|(?:no|zero) sugar|without sugar)\b/;
/** Kinds of fruit and vegetables. The kit has them beside its brands, and none is anybody's brand. */
export const VARIETIES = new Set(
  ("roma vine beefsteak heirloom campari kumato plum fuji gala granny smith braeburn honeycrisp pink lady mcintosh navel valencia cara satsuma clementine mandarin ataulfo champagne haas hass bartlett bosc anjou concord thompson globe " +
    "vidalia maui walla bermuda cipollini shallot kennebec fingerling romaine iceberg butterhead bibb crimini cremini portobello shiitake enoki oyster button persian english kirby napa savoy bok choy tri tricolor bicolor assorted red yellow sweet cherry").split(" "),
);
/** Our own foods that the kit's list of foods to leave out doesn't have. */
export const OWN = new Set(
  "pasta noodle cereal rice candy cookie raisin muffin pastry waffle bread tortilla lasagna enchilada burrito sandwich meatloaf okra bean potato yogurt ketchup halibut catfish pollock haddock trout cod creamer chili spam pugas bigas batatas".split(" "),
);
export const NEED_NOISE = /^(?:certified|food|foods|options?|products?|items?|stuff|meals?|friendly|cert|certificate|things?|anything|everything)$/;
/** Words that don't narrow anything down. */
/** Words that ask, and say nothing about the food. */
export const SAYS_NOTHING = new Set("a an the of or and with n do does you u your guys have has had carry sell stock got get any some please pls i we need want me us is are there in available this week hi hello hey can to buy order looking what which kind type sort cut other at yan".split(" "));
/** So many cases, which is no part of the food. */
export const AMOUNT = /\b(?:\d+|an?) (?:cases?|cs|box(?:es)?|bags?|cartons?|trays?|sacks?|cans?|jars?|packs?|tubs?|bottles?)\b|^(?:cases?|box(?:es)?|bags?|cartons?|trays?|sacks?|cans?|jars?|packs?|tubs?|bottles?) of\b|\blooking for\b/g;
export const NOISE = new Set("deal special discount food cut kind type sort selection option product item stuff brand good best cheap cheapest quality wholesale bulk supplier supply restaurant hotel commercial foodservice service order".split(" "));
/** "Case of eggs" is eggs, and how they're packed is part of the question. */
export const PACK = /^(?:an? )?(?:\w+ ){0,3}?(?:case|cases|cs|box|boxes|bag|bags|can|cans|tin|tins|bottle|bottles|tray|trays|flat|flats|pack|packs|packet|packets|carton|cartons|sack|sacks|pallet|pallets|gallon|gallons|gal|pound|pounds|lb|lbs|kilo|kilos|kg|dozen|jar|jars|tub|tubs|loaf|loaves|crate|crates|bunch|head|heads) of /;
/** Sizes, amounts, grades and packing codes. The orders don't show them for sale. */
export const SIZES = new Set(
  "lb lbs pound oz ounce kg kilo gram g ml liter ltr gal gallon ct count dozen doz pk pack pc piece inch in case cs bulk large medium small big mini jumbo extra xl xxl thick thin size sized family individual single serve each unit quart qt pint half up down over under avg average choice select usda prime grade aa ivp iqf iw cvp vac vacuum lip on certified trimmed untrimmed denuded portioned loose layer foodservice chub layflat dz ea shingle shingled layout catch weight boxed bagged count".split(" "),
);
/** These turn a food into something else, so nothing near it is worth offering. */
export const NOT_THE_SAME = new Set("non free vegan vegetarian meatless plant based imitation mock fake impossible beyond substitute alternative dairyless eggless sugarless".split(" "));
/** Cuts and shapes at the end: "halibut fillet" is still halibut. */
export const SHAPES = new Set("fillet filet steak piece strip stick square slice cube portion chunk nugget meat loin dip".split(" "));
/** How it's cut, kept or raised. The orders say something else, or nothing, so the food is close and no more. */
export const ASIDE = new Set("bone bonein boneless skin skinless on off fresh raw cooked dried smoked sliced diced shredded chopped whole breaded unbreaded peeled deveined marinated seasoned frozen chilled fully partially partly pre precooked parcooked local salted grade a deli tail head shell butterfly butterflied".split(" "));
/** On an order line, but too plain a word to mean it by itself. */
export const TOO_PLAIN = new Set("bone full low off light dark whole fat cap".split(" "));
/** Packs named at the end: "ketchup packets" is ketchup. */
export const PACKS_LAST = new Set("bag box can tin jar packet pouch bottle tub case pack sachet carton sack tray crate".split(" "));
/**
 * Cuts that come inside something bigger we list, so a "no" to one takes the bigger one too: a drumstick is in the chicken,
 * the quarters and the eight-cut. A food they asked for by its own name stays.
 */
export const INSIDE: Record<string, string> = {
  drumstick: "chicken chicken-quarters eight-cut-chicken",
  leg: "chicken chicken-quarters eight-cut-chicken",
  "leg quarter": "chicken chicken-quarters eight-cut-chicken",
  thigh: "chicken chicken-quarters eight-cut-chicken",
  wing: "chicken chicken-quarters eight-cut-chicken whole-turkey",
  breast: "chicken chicken-quarters eight-cut-chicken chicken-tenderloins whole-turkey turkey-roast",
  "dark meat": "chicken chicken-thighs chicken-quarters eight-cut-chicken chicken-nuggets whole-turkey turkey-roast",
  "white meat": "chicken chicken-breasts chicken-wings chicken-tenderloins chicken-quarters eight-cut-chicken chicken-nuggets whole-turkey turkey-breast turkey-roast",
  shank: "stewing-beef",
  tenderloin: "beef-loin t-bone-steaks",
  striploin: "beef-loin t-bone-steaks",
  "strip steak": "beef-loin t-bone-steaks",
  ribeye: "beef-rib",
  belly: "bacon",
};
/** Too broad to lead anywhere from the end of a longer name: a sushi roll isn't a dinner roll. */
export const VAGUE = new Set("sauce chip roll round loin water drink beverage snack sweets rib".split(" "));

const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const BY = "(?:by|on|before|until|till|for|due|in|since|from|after)";
const YEAR = "(?:19|20)\\d\\d(?! ?(?:lbs?|pounds?|oz|g|kg|ct|cs|cases?|boxes|bags|pcs?|pieces|people|of)\\b)";
/** A date is when, never a size, so it's no part of what they're after. */
export const DATE = new RegExp(
  `(?:^|[\\s,]+)(?:(?:${BY} )?(?:the )?(?:\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{2,4}|(?:19|20)\\d\\d-\\d\\d-\\d\\d|${MONTH} \\d{1,2}(?:st|nd|rd|th)?(?:,? ${YEAR})?|\\d{1,2}(?:st|nd|rd|th)?(?: of)? ${MONTH}(?:,? ${YEAR})?|${MONTH} ${YEAR}|\\d{1,2}(?:st|nd|rd|th)|${YEAR})` +
    `|${BY} (?:the )?(?:\\d{1,2}/\\d{1,2}|(?:next |this )?(?:${MONTH}|(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|week|month|year)))(?=[\\s,.?!]|$)`,
  "gi",
);
/** Cuts. After another food they're a part of it: "turkey chops" isn't turkey and pork chops. */
export const CUTS = new Set("rib loin steak round breast wing thigh tenderloin nugget roast chop chuck brisket knuckle roll chip bean drink beverage snack sweets sauce dressing syrup".split(" "));
/** Cuts of poultry that make a list side by side: "wings thighs drumsticks". */
export const PIECES = new Set("wing thigh breast drumstick quarter nugget tender tenderloin".split(" "));
/** Made out of other foods, and named after them. */
export const MADE = new Set("burrito enchilada lasagna sandwich tortilla cooky candy pastry muffin meatloaf waffle pizza burger dog hotdog frank".split(" "));
