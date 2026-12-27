/*
 * What Cosmos's own web catalog listed, saved between 2014 and 2020. Search answers with these only
 * when the buyer names the brand or the kind of thing, never because a flavor happened to match.
 * "~" is where the brand goes when it isn't first. After "|" come the other words for what it is.
 */

export interface Older {
  name: string;
  /** The pack on the wall it belongs under, if there is one. */
  under?: string;
  /** Phrases that ask for it. */
  asks: string[];
}

const o = (brand: string, under: string, is: string, ...items: string[]): Older[] =>
  items.map((item) => {
    const [rest = "", more = ""] = item.split("|");
    const name = rest.includes("~") ? rest.replace("~", brand) : `${brand} ${rest}`.trim();
    return { name, under: under || undefined, asks: [brand, ...is.split(","), ...more.split(",")].filter(Boolean) };
  });

const HELPER = "hamburger helper,helper";
const DEO = "deodorant,antiperspirant";

export const OLDER: Older[] = [
  ...o("3 Musketeers", "", "candy bar", "", "Mini"),
  ...o("5 gum", "", "gum", "", "Focus"),
  ...o("Almond Joy", "", "candy bar", ""),
  ...o("Altoids", "", "mints", "Peppermint", "Spearmint", "Wintergreen"),
  ...o("Annabelle’s", "", "candy bar", "Big Hunk|big hunk", "Look", "Rocky Road Mint Green|rocky road", "Rocky Road Red|rocky road"),
  ...o("Anthony’s", "", "pasta", "Large Elbow pasta|elbow,elbow macaroni,macaroni", "Large Shells pasta|shells", "Lasagna pasta|lasagna", "Rotelli pasta|rotelli,rotini", "Salad Mac pasta|salad mac,macaroni", "Small Shells pasta|shells", "Spaghetti pasta|spaghetti,spaghetti noodles"),
  ...o("Axe", "axe", "", `Deodorant Invisible Solid|${DEO}`, `Deodorant Stick|${DEO}`, "Shampoo|shampoo", "Shower Gel|shower gel,body wash", "Styling Aid|hair gel,styling gel"),
  ...o("Kix", "", "cereal", "", "Berry Berry ~", "Honey ~"),
  ...o("Bertolli", "", "pasta sauce,alfredo,alfredo sauce", "Alfredo", "Alfredo & Mushroom", "Creamy Garlic Alfredo"),
  ...o("Best Foods", "best-foods", "", "Light Mayonnaise|mayo,mayonnaise,light mayo", "Mayonnaise, 1 gallon|gallon,mayo,mayonnaise,gallon mayo", "Sandwich Spread|sandwich spread"),
  ...o(
    "Betty Crocker",
    "betty-crocker",
    "",
    ...["Beef Pasta", "Cheddar Cheese Melt", "Cheeseburger Macaroni", "Chicken Fettuccini Alfredo", "Chili Cheese", "Chili Macaroni", "Creamy Broccoli", "Four Cheese Lasagna", "Lasagna", "Philly Cheesesteak", "Salisbury", "Stroganoff"].map((name) => `${name}|${HELPER}`),
    ...["Tuna Creamy Pasta", "Tuna Fettuccini Alfredo"].map((name) => `${name}|tuna helper,helper`),
    ...["Chocolate Chip Cookies", "Oatmeal Chocolate Chip Cookies", "Peanut Butter Cookies", "Sugar Cookies", "Walnut Chocolate Chip Cookie"].map((name) => `${name}|cookie,cookie mix`),
    ...["Fudge Brownie Mix", "Turtle Brownie Mix", "Walnut Brownie Mix"].map((name) => `${name}|brownie`),
    ...["Supermoist Cake Mix Red Velvet", "Supermoist Cake Mix Yellow"].map((name) => `${name}|cake,cake mix`),
    "Wild Berry Muffin Mix|muffin",
    "Fruit Gushers Variety Pack|gushers,fruit snacks",
    "Potato Buds|potato buds,mashed potatoes,instant potatoes,potato flakes",
  ),
  ...o("Bisquick", "", "biscuit mix,baking mix", "Original"),
  ...o("Boo Berry", "", "cereal", "cereal"),
  ...o("Brookside", "", "chocolate,dark chocolate", "Dark Chocolate Açai & Blueberry Flavors", "Dark Chocolate Goji & Raspberry Flavors", "Dark Chocolate Pomegranate & Fruit Flavors"),
  ...o("Bubbaloo", "", "gum,bubble gum", "Bubble Gum", "Peppermint", "Sour Cherry", "Strawberry"),
  ...o("Bubblicious", "", "gum,bubble gum", "Watermelon"),
  ...o("Bugles", "", "corn snacks", "Caramel", "Nacho Cheese", "Original"),
  ...o("Cheerios", "cheerios", "cereal", "Banana Nut ~", "Chocolate ~", "Dulce de Leche ~", "Fruity ~", "Honey Nut ~|honey nut", "Honey Nut ~ Medley Crunch|honey nut"),
  ...o("Chex Mix", "chex-mix", "snack mix", "Bold Party", "Cheddar", "Chipotle Cheddar", "Dark Chocolate", "Honey Nut", "Hot ’n’ Spicy", "Select Chocolate Turtle", "Sour Cream & Onion", "Trail Mix|trail mix"),
  ...o("Chick-O-Stick", "", "candy bar", ""),
  ...o("Lucky Charms", "lucky-charms", "cereal", "Chocolate ~"),
  ...o("Combos", "", "", "Cheddar Cheese Cracker", "Cheddar Cheese Pretzel|pretzel", "Jalapeno Cheddar Tortilla", "Nacho Cheese Pretzel|pretzel", "Pepperoni Pizza Cracker", "Pizzeria Pretzel|pretzel"),
  ...o("Cookie Crisp", "", "cereal", ""),
  ...o("Degree", "", DEO, "Arctic Edge", "Deodorant Invisible Solid", "Men Cool Comfort", "Men Cool Rush", "Men Sport"),
  ...o("Dentyne", "dentyne", "gum", "Pure Herbal"),
  // Mars makes this one. Nothing to do with the soap on the wall.
  ...o("Dove", "", "dove chocolate,chocolate", "Almond Dark Chocolate|dark chocolate", "Almond Milk Chocolate|milk chocolate", "Dark Chocolate with Almonds|dark chocolate", "Milk Chocolate with Almonds|milk chocolate").map((item) => ({ ...item, asks: item.asks.slice(1) })),
  ...o("Dove", "dove", "", `Deodorant|${DEO}`, "Men’s Body Wash|body wash,mens body wash", "Shampoo & Conditioner|shampoo,conditioner"),
  ...o("Ferrero", "ferrero-rocher", "chocolate", "Collection", "Kusschen|kusschen"),
  ...o("Frosted Toast Crunch", "", "cereal", ""),
  ...o("Fruit by the Foot", "", "fruit snacks", "Berry Tie-Dye", "Strawberry", "Variety Pack"),
  ...o("Fruit Roll-Ups", "", "fruit snacks,roll ups", "Hot Color", "Mini Strawberry", "Mini Wildberry", "Tropical Tie-Dye", "Variety Pack"),
  ...o("Gardetto’s", "", "snack mix", "Mustard Pretzel|pretzel", "Original Recipe"),
  ...o("Glass Plus", "", "glass cleaner,window cleaner", "Trigger"),
  ...o("Gold Medal", "", "flour", "All Purpose Flour|all purpose flour", "Self Rising Flour|self rising flour"),
  ...o("Halls", "", "cough drops", "", "Defense", "Plus", "Refresh", "Sugar Free"),
  ...o("Hanuta", "", "wafer", "Mini Wafer"),
  ...o("Heath", "", "candy bar", "Original"),
  ...o("Hershey’s", "hersheys", "", "Cookies ’n’ Creme|cookies n creme,cookies and cream", "Kisses|kisses", "Milk Chocolate with Almonds|milk chocolate"),
  ...o("Kit Kat", "", "candy bar", "", "Extra Crispy", "Minis", "White"),
  ...o("Knorr", "", "bouillon,bouillon cubes,broth cubes", "Bouillon Beef Cubes|beef bouillon", "Bouillon Chicken Cubes|chicken bouillon", "Bouillon Vegetable Cubes|vegetable bouillon"),
  ...o("Lever 2000", "lever-2000", "", "Bar Fresh Aloe|bar soap", "Bar Original|bar soap", "Pomegranate/Coconut Water"),
  ...o("Life Savers", "", "", "Big Ring Gummies", "Gum Bunnies & Eggs", "Rolls"),
  ...o("Lion Coffee", "", "coffee", "", "Whole Bean|coffee beans,whole bean coffee"),
  ...o("Lipton", "lipton", "", "Iced Tea Mix|iced tea,iced tea mix"),
  ...o(
    "Lysol",
    "lysol",
    "",
    "All-Purpose Cleaner|all purpose cleaner",
    "Antibacterial Kitchen Trigger|kitchen cleaner",
    "Mildew Remover with Bleach Trigger|mildew remover,mold remover,mildew",
    "Sanitizing Wipes|wipes,disinfecting wipes,disinfectant wipes,cleaning wipes",
    "Toilet Bowl Cleaner|toilet cleaner,bowl cleaner",
  ),
  ...o("M&M’s", "mms", "", "Almond", "Chocolate Bar", "Dark Chocolate|dark chocolate", "Dark Mint", "Minis Mega Tube", "Minis Tube", "Peanut Butter", "Pretzel Choco"),
  ...o("M.Y. San", "skyflakes", "", "Butter Cookies|cookie,butter cookie", "Fita Cracker|fita,fita biscuit", "Happy Time Jr.|happy time", "SkyFlakes Fit|skyflakes", "SkyFlakes Garlic|skyflakes", "SkyFlakes Onion|skyflakes"),
  ...o("Meiji", "", "", "Corn Cheese Curls|cheese curls"),
  ...o("Mentos", "mentos", "", "Mixed Fruit", "Spearmint Rolls"),
  ...o("Milky Way", "mars", "", "Bites", "Midnite Mini", "Mini"),
  ...o("Mochi Crunch", "", "mochi", ""),
  ...o("Mop & Glo", "", "floor cleaner,floor polish", ""),
  ...o("Mrs. Fields", "", "cookie", "Milk Chocolate Chip", "Oatmeal Raisin with Walnuts", "Peanut Butter Chocolate", "Rainbow Chocolate Chip", "Semi-Sweet Chocolate Chip", "White Chocolate Macadamia"),
  ...o(
    "Nature Valley",
    "",
    "granola,granola bar",
    "Crunchy Variety Pack",
    "Dark Chocolate Granola Bar",
    "Oats ’n’ Honey Granola Bar",
    "Peanut Butter Granola Bar",
    "Pecan Crunch Granola Bar",
    "Roasted Almond Granola Bar",
    "Soft-Baked Oatmeal Cinnamon",
    "Sweet & Salty Cashew",
    "Sweet & Salty Dark Chocolate Peanut Almond",
    "Sweet & Salty Peanut",
    "Trail Mix Fruit & Nut",
  ),
  ...o("Nestlé", "", "candy bar", "100 Grand|100 grand", "Baby Ruth|baby ruth", "Bunch-A-Crunch|bunch a crunch", "Butterfinger|butterfinger", "Crunch", "Goobers On The Go|goobers", "Oh Henry!|oh henry", "Raisinets|raisinets"),
  ...o("Noxzema", "", "face wash,facial cleanser", "Anti-Bacterial Cleanser", "Daily Facial Scrub|facial scrub,face scrub", "Deep Cleanse + Moisture", "Deep Cleanse Cream", "Makeup Remover Cloth|makeup remover,makeup wipes", "Original Deep Cleanse Cream"),
  ...o("Nutrageous", "", "candy bar", ""),
  ...o("Oatmeal Crisp", "", "cereal", "Almond"),
  ...o("Old El Paso", "", "", "Taco Shells|taco,taco shells"),
  ...o("Orville Redenbacher", "", "popcorn", "products"),
  ...o("Philippine Brand", "", "dried mango,dried fruit", "Dried Mango", "Dried Mango Balls", "Dried Mango Banana Passion Fruit Balls", "Mango Puree Unsweetened Powder|mango puree,mango powder"),
  ...o("Progresso", "", "soup", "Beef Barley", "Chicken Noodle", "Chicken Rice", "Minestrone|minestrone"),
  ...o("Q-tips", "", "cotton swabs,cotton buds", "Swab"),
  ...o("Ragu", "", "pasta sauce,spaghetti sauce", "Garden Combo", "Light Tomato & Basil", "Mushroom & Green Pepper", "Old World Style Mushroom", "Old World Style Traditional", "Old World Style with Meat|meat sauce", "Robusto", "Super Chunky Mushroom", "Tomato, Garlic & Onion"),
  ...o("Reese’s", "reeses", "", "Peanut Butter Puffs|cereal", "Pieces|pieces", "Stick"),
  ...o("Riesen", "", "", ""),
  ...o("Skor", "", "candy bar", ""),
  ...o("Snickers", "snickers", "", "Almond", "Bites", "Dark", "Mini"),
  ...o("St. Ives", "st-ives", "", "Body Wash|body wash", "Face Care|face care", "Hand Cream|hand cream", "Moisturizer|moisturizer"),
  ...o("Starburst", "starburst", "", "Minis Original", "Very Berry"),
  ...o("Stride", "", "gum", "Spark Sugar Free Kinetic Fruit", "Sugar Free Spearmint", "Sugar Free Winterblue"),
  ...o("Suave", "suave", "", "Body Wash|body wash", `Deodorant Invisible Solid|${DEO}`, "Kids Shampoo|kids shampoo", "Lotion|lotion", "Men’s Shampoo|mens shampoo", "Shampoo & Conditioner|shampoo,conditioner", "Styling Aid|hair gel,styling gel"),
  ...o("Symphony", "", "candy bar", "Almond & Toffee"),
  ...o("Tic Tac", "", "mints", "Mint", "Orange"),
  ...o("Total", "", "cereal", "Whole Grain cereal"),
  ...o("TRESemmé", "tresemme", "", "Shampoo & Conditioner|shampoo,conditioner", "Styling Aid|hair gel,hairspray,styling gel"),
  ...o("Trident", "trident", "gum", "Layers", "Splash", "White", "Xtra Care"),
  ...o("Trolli", "trolli", "gummies", "Apple-O’s", "Evil Twins", "Sour Brite Crawlers|sour worms,gummy worms", "Sour Brite Octopus", "Squiggles", "Strawberry Puffs", "Tropic-O’s"),
  ...o("Twix", "", "candy bar", "", "Caramel", "Miniature", "Peanut Butter"),
  ...o("Vaseline", "vaseline", "", ...["Aloe Fresh Lotion", "Cocoa Butter", "Extra Strength", "Intensive Care Lotions", "Intensive Care Total Moisture", "Soothing Moisture"].map((name) => `${name}|lotion,body lotion`)),
  ...o("Werther’s", "", "caramel,caramel candy", "Caramel Coffee", "Chewy Caramel", "Creamy Caramel Filled", "Original", "Original Roll"),
  ...o("Whatchamacallit", "", "candy bar", ""),
  ...o("Whoppers", "", "malted milk balls", ""),
  ...o("Wonka", "", "", "Bottle Caps|bottle caps", "Chewy Gobstopper|gobstopper", "Everlasting Gobstopper|gobstopper", "Original Spree|spree", "Rainbow Nerds|nerds", "Runts|runts", "Shockers Rolls|shockers", "Sweetarts|sweetarts,sweet tarts"),
  ...o("Wrigley’s", "", "gum", "Doublemint|doublemint", "Juicy Fruit|juicy fruit"),
];
