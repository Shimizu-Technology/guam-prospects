/**
 * What buyers type, and what has to come back. Run by try-searches.mjs.
 * [typed, first result, extra]
 *   first result: a pattern for the first item listed. null: nothing comes up. "brand": PDC names it, with no items. "topic": a question for the office.
 *   "unsure": an allergy, a diet or a food to leave out. Or { why, near }: nothing counts, and what's near sits under that heading.
 *   extra: a pattern for the cutting link, or { not, cut, has, over, first }: what may not be listed, the link, a heading that has to be there too,
 *   never: what may not be shown anywhere, near or not. several: whether it offers to ask about the whole order.
 *   without: what the page says it left out. lines: an order read back line by line. browse: the whole list. also: null when nothing is named as missing.
 *   whether it says these come closest, and what leads under "We can't tell from here".
 */
const near = (why) => (want) => ({ near: want, why });
const [name, close, size, confirm, total, diet, dish] = ["name", "close", "size", "confirm", "total", "diet", "dish"].map(near);

export const KEPT = [
  ["m&m", /M&M/], ["m&ms", /M&M/], ["rib eye", /Ribeye/], ["rib-eye", /Ribeye/], ["jalapeño", /Jalapeno/], ["jalepeno", /Jalapeno/], ["avacado", /Avocado/], ["tomatoe", /Tomato/], ["brocolli", /Broccoli\b/],
  ["brocoli", /Broccoli\b/], ["chiken", /Chicken/], ["rasberry", /Raspberry/, { not: /Topps/ }], ["aspargus", /Asparagus/], ["strawbery", /Strawberr/, { not: /Yogurt|Gum/ }], ["bannana", /Banana/], ["galungong", /Galunggong/],
  ["lapulapu", /Lapu Lapu/], ["rabbitfish", /Rabbit Fish/], ["timtam", /Tim Tam/], ["king's", /King's Hawaiian/, { not: /Mushroom|Bar/ }], ["eggs", /Eggs/], ["t-bone", null], ["fries", null], ["french fries", null],
  ["napa", confirm(/Cabbage Chinese/)], ["napa cabbage", confirm(/Cabbage Chinese/)], ["kalamansi", name(/Calamansi/)], ["dinanche", /Denanche/], ["siganid", /Rabbit Fish/], ["scallion", /Onion Green/],
  ["scallions", /Onion Green/], ["burger", /Patties/], ["beef patty", /Patties/], ["chicken wings", /Wings|Drumette/], ["drumettes", /Drumette/], ["milk-bone", "brand"], ["Milk Bone", "brand"], ["meow mix", "brand"],
  ["boss coffee", "brand"], ["suntory", "brand"], ["milk", /Cal Sunshine Homogenized Milk/], ["shrimp 16/20", /Shrimp 16\/20/], ["shrimp", /Shrimp/], ["pork belly", /Pork Belly/], ["bok choy", /Bokchoy/], ["green beans", /Beans/],
  ["oxtail", /Oxtail/], ["ox tail", /Oxtail/], ["rice 50 lb", /Calrose/], ["russet potatoes", /Potato Russet/], ["romaine", /Romaine/], ["mahi mahi", /Mahi/], ["hot dogs", /Franks/], ["ny strip", /Striploin/],
  ["corn on the cob", /Corn on the Cob/], ["ice cream gallon", /Ice Cream/], ["portion mayo", /PC Mayonnaise/], ["sherbert", /Sherbet/], ["portabella", /Portobello/], ["prime hydration", /Hydration/], ["bananas", /Bananas/],
  ["coconut water", /Coconut Water/], ["violet crumble", /Violet Crumble/], ["pork spareribs", /Spareribs/], ["coca cola", null], ["truffle oil", null], ["beer", null], ["spam", null], ["clams", null], ["milkfish", null],
  ["chicken thighs", /^(?!Ground).*Thigh/], ["thighs", /^(?!Ground).*Thigh/], ["wings", /Party Wings|Midjoint/], ["prime", /^PRIME/], ["oj", /Pure Orange Juice/], ["orange juice", /Orange Juice/],
  ["heavy cream", confirm(/Whipping Cream/)], ["sushi rice", close(/Calrose/)], ["pet food", "brand"], ["dog food", "brand"], ["cat food", "brand"], ["cheese slices", /American Cheese/], ["sliced cheese", /Cheese/],
  ["oat milk", /Oat Milk/], ["chocolate milk", null], ["pork wings", /Pork Shank/], ["ground chicken", /Ground Chicken/], ["prime pork", /Seaboard/], ["butter", name(/./)], ["bacon", name(/./)], ["sour cream", name(/./)],
  ["sugar", name(/./)], ["salt", name(/./)], ["honey", name(/./)], ["peanut butter", name(/./)], ["coconut", name(/./)], ["tortillas", name(/./)], ["ham", /Ham Hocks|Chopped Ham/],
  ["chopped romaine", /Romaine/, /Lettuce, romaine/], ["shredded cabbage", /Cabbage/, /Cabbage, green/], ["sliced onions", /Onion/, /Onions, red/], ["diced onion", /Onion/, /Onions, red/],
  ["shredded lettuce", /Lettuce/, /^Vegetables$/], ["trimmed romaine", /Romaine/, /romaine/], ["precut carrots", /Carrots/, /Carrots/], ["peeled and diced potatoes", /Potato/, /russet/],
  ["peeled garlic", /^Garlic/, /Garlic/], ["peeled potatoes", /Potato/, /russet/], ["sliced mushrooms", /Mushroom/, /Mushrooms/], ["diced tomatoes", /Tomato/, /Tomatoes/],
  ["diced jalapenos", /Jalapeno/, /Jalapeno/], ["cole slaw", /Cabbage/, /Cabbage/], ["cubed beef", /Beef/, /^Meat$/], ["ground chuck", /Chuck/, /chuck/], ["burger blend", /Ground Beef/, /Ground beef/],
  ["ground beef 80/20", confirm(/80%/)], ["diced chicken", /Diced/, /breast/], ["ribeye", /Ribeye/, /ribeye/], ["romaine", /Romaine/, /romaine/], ["duck", /Duck/, /Duck/], ["chicken breast", /Chicken Breast/, /breast/],
  ["pork loin", /Pork Loin/, /loin/], ["pork shoulder", confirm(/Pork Butt/), /butt/], ["kalbi", confirm(/Short Ribs/), /short ribs/], ["steak", /Ribeye|Striploin/], ["sliced turkey", /Turkey/, { over: true }],
  ["turkey breast", close(/Turkey/)], ["lamb chops", close(/Lamb/)], ["wings 40 lb", total(/Wings/)], ["whole chicken", /Whole Fryer/], ["leg quarters", /Leg Quarters/], ["boneless thighs", /Thighs Boneless/, /thighs, boneless/],
  ["whole milk", confirm(/Homogenized/)], ["2% milk", confirm(/Reduced Fat Milk/)], ["almond milk", close(/Oat Milk/)], ["case of eggs", /Eggs/], ["cheese", /Lucerne .*(Cheese|Cheddar)/], ["cheddar", /Cheddar/],
  ["shredded cheese", close(/Cheese/)], ["yogurt", /Yogurt/], ["cream", /Whipping Cream/], ["strawberries", /Strawberry/], ["frozen fruit", /Frozen/], ["frozen vegetables", /Mity Fresh/], ["fresh fruit", /Apple/],
  ["vegetables", /Asparagus/], ["melon", /Cantaloupe/], ["herbs", /Basil/], ["chili", /Pepper/], ["carrots", /^Carrots/], ["garlic", /^Garlic/], ["lemon", /^Lemon/], ["orange", /^Orange/], ["mint", /^Mint/],
  ["corn", /Corn on the Cob/], ["hot sauce", /Hot Sauce/], ["mayo", /Mayonnaise/], ["ketchup packets", /Ketchup/], ["soy sauce", /Soy Sauce/], ["ranch", /Ranch/], ["burger buns", /Hamburger/],
  ["hot dog buns", close(/Hamburger|Rolls/)], ["sliced bread", close(/Bread/)], ["bagels", /Bagels/], ["ahi", close(/Tuna/)], ["fresh fish", /Hasa Hasa/], ["lobster tails", /Lobster Tail/], ["peeled shrimp", /PND/],
  ["head on shrimp", /Head On/], ["scallops", null], ["beef bones", null], ["salmon", null], ["squid", null], ["coffee", /Coffee/], ["iced coffee", close(/Coffee/)], ["lemonade", /OKF .*Lemonade/], ["water", name(/Coconut Water/)],
  ["energy drink", null], ["sprite", null], ["juice", /Juice/], ["chips", /Chips/], ["potato chips", close(/Chips/)], ["chocolate", /Musketeers/], ["gallon ice cream", /1 gal/], ["popsicles", /Popsicle/], ["flour", null],
  ["olive oil", null], ["cooking oil", null], ["napkins", null], ["paper towels", null], ["to go boxes", null], ["jasmine rice", close(/Calrose/)], ["noodles", null], ["tofu", null], ["kimchi", null], ["cucumber", null],
  ["parmesan", null], ["rice 5 lb", /Calrose.*8 × 5 lb/, { not: /50 lb|15 lb/ }], ["rice 15lb", /1 × 15 lb/, { not: /50 lb/ }], ["rice 25 lb", size(/Calrose/)], ["rice 500 lb", size(/Calrose/)], ["shrimp 30/40", size(/Shrimp/)],
  ["shrimp 8/12", /8\/12/, { not: /13\/15|16\/20/ }], ["16-20 shrimp", /16\/20/], ["21/25 shrimp", /21\/25/], ["shrimp 20 lb", size(/Shrimp/)], ["lemon 115", /Lemon \[115/, { not: /140/ }], ["lemons 140 ct", /Lemon \[140/],
  ["orange 88", /Orange \[88/, { not: /113/ }], ["russet 70 ct", /Russet \[70/], ["russet 55 ct", /50–60/], ["5x5 tomato", /5x5/, { not: /Roma/ }], ["6x6 tomato", size(/Tomato/)], ["ground beef 73/27", confirm(/73%/)],
  ["80/20 ground beef", confirm(/80%/)], ["90/10 ground beef", size(/Ground Beef/)], ["1 lb ground turkey", /Norbest/], ["chicken thighs 40 lb", /Wayne Farms/, { not: /Tray Pack/ }], ["leg quarters 20 lb", /Tyson/],
  ["eggs 30 dozen", /Eggs/], ["eggs 15 dozen", size(/Eggs/)], ["half gallon milk", /Homogenized/], ["gallon milk", size(/Homogenized/)], ["milk 64 oz", /Homogenized/], ["3 musketeers", /3 Musketeers/], ["5 gum", /5 Gum/],
  ["100% orange juice", /100% Orange Juice/], ["coconut water 1 l", /Pulp \[12 × 1 L/, { not: /17\.5/ }], ["30 lb strawberries", /1 × 30 lb/], ["chicken", /Chicken/, { not: /Turtle|Heartland|Ice Cream/ }],
  ["corn", /Corn on the Cob/, { not: /Turtle/ }], ["strawberry", /Strawberry/, { not: /Skittles|OKF|Gum|Yogurt/ }], ["watermelon", /^Watermelon/, { not: /Radish|Gum|OKF/ }], ["orange", /^Orange/, { not: /Bell Pepper|OKF/ }],
  ["apple", /^Apple/, { not: /Juice|O'Sour/ }], ["grapes", /^Grapes/, { not: /Tomato|Juice/ }], ["cherry", name(/Cherry/)], ["cherry tomato", /Tomato Cherry/], ["dragon fruit", /Dragon Fruit/], ["dragon", name(/Dragon/)],
  ["passion fruit", /Passion Fruit/, { not: /Juicy Fruit/ }], ["rabbit", name(/Rabbit Fish/)], ["oysters", /Oysters Whole/, { not: /Mushroom/ }], ["oyster mushroom", /King Oyster/], ["steak", /Ribeye|Striploin/, { not: /Wasabi/ }],
  ["milk", /Homogenized/, { not: /Oat|Duds|M&M/ }], ["cream", /Whipping/, { not: /Cream Cheese|Ice Cream/ }], ["garlic", /^Garlic/, { not: /Denanche|Heartland/ }], ["tomato", /^Tomato/, { not: /Ketchup/ }],
  ["bread", /Wheat Bread/, { not: /Garlic Bread/ }], ["fried chicken", name(/Ice Cream|Chicken/)], ["calamansi", name(/Calamansi Hot Sauce/)], ["cookies", /Arnott/, { not: /Lalasweet|Lucerne/ }],
  ["wings", /Wings/, { not: /Pork/ }], ["pork", /Pork/, { not: /Beef/ }], ["duck", /Duck/], ["ribeye", /Ribeye/], ["2% milk", confirm(/Reduced Fat/)], ["tanigue", /Tanigue/], ["wahoo", /Tanigue/],
  ["pork butt boneless 10 cases", /10\+ Cases/], ["brocolli", /Broccoli/], ["king crab", close(/Dungeness/)], ["prime rib", close(/Ribeye/)], ["brown eggs", close(/Eggs/)], ["blue cheese", close(/Chees|Cheddar/)],
  ["chicken tenders", close(/Nuggets/)], ["whole wheat bread", close(/Wheat Bread/)], ["coffee beans", null], ["black beans", null], ["black pepper", null], ["ground pepper", null], ["root beer", null], ["ginger ale", null],
  ["ice cubes", null], ["rock salt", null], ["cat litter", null], ["7up", null], ["bacon bits", null], ["rum", null], ["wine", null], ["foil", null], ["gloves", null], ["garlic powder", null], ["fish sauce", null],
  ["oyster sauce", null], ["tomato paste", null], ["corn starch", null], ["beef jerky", null], ["rice cooker", null], ["milk powder", null], ["chicken broth", null], ["pancake mix", null],
  ["ribeye 10 oz", size(/Ribeye/), /ribeye/], ["whiskas", null], ["tuna steaks", close(/Tuna Loin/)], ["peanut m&ms", /Peanut Candy/],
  ["sliced ham", close(/Chopped Ham/)], ["beef tenderloin", /Beef/, { over: true }], ["prime 500 ml", /PRIME/], ["8/12 shrimp head on", /8\/12 \(Head On\)/], ["mackerel", /Mackerel/], ["orange soda", null], ["gummy bears", close(/Gumm/)],
  ["snapper", null], ["red snapper", null], ["pig feet", /Pork Fresh Feet/], ["sweet corn", /Corn on the Cob/, { not: /Turtle/ }], ["sugar free gum", /SF Gum/], ["coconut milk", null], ["iceburg lettuce", /Iceberg/],
  ["lettuce 24 ct", size(/Lettuce/)], ["10 lb rice", /4 × 10 lb/], ["frozen peas", /Green Peas/],
  // What they rule out is never the answer, and an everyday word is never a slip for an item
  ["chicken, no tyson", /Chicken/, { not: /Tyson/ }], ["strawberries but not driscolls", /Strawberr/, { not: /^Driscolls/ }], ["ice cream no baskin robbins", /Lucerne/, { not: /Baskin/ }], ["chips except orion", /Heartland/, { not: /Orion/ }],
  ["gum, not eclipse", /Gum/, { not: /Eclipse/ }], ["tyson chicken but no feet", /Tyson/, { not: /Feet/ }], ["romaine not sure how many", /Romaine/], ["minutes", null], ["could", null], ["tongue", null], ["servings", null], ["a couple of cases", null],
  ["hindi baboy", "unsure"], ["muslim friendly", "unsure"],
  // Sixty written before the site had answered any of them
  ["you guys got any brisket left? need 3 for a party saturday", /Brisket/], ["2 bxs lemons", /^Lemon/], ["one pallet of coconut water for the hotel", /Coconut Water/],
  ["6 cases oj, thursday am", /Orange Juice/], ["price on snickers", /Snickers/], ["snickers 36ct", /Snickers/], ["what flavors of ice cream do you have", /Ice Cream|Baskin|Lucerne/],
  ["pork belly for lechon", /Pork Belly/], ["lechon", null], ["thin cut ribeye for bulgogi", /Ribeye/, /ribeye/], ["pork chops", /Pork Chop/],
  ["boneless chicken thigh 10 cs", /Thighs Boneless/], ["frozen shrimp 5 lb bag", confirm(/Shrimp/)], ["do you have organic bananas", diet(/Bananas/)],
  ["is your ground beef fresh or frozen", confirm(/Ground Beef/)], ["where does your beef come from", /Beef/, { over: true }], ["tomatoes roma 25 lb", size(/Roma/)], ["cherry tomatos", /Tomato Cherry/],
  ["avocados 48 ct", size(/Avocado/)], ["mangoes and papayas", /Mango/], ["papaya", /Papaya/], ["pineapple", /Pineapple/], ["pineaple", /Pineapple/], ["cilantro", /Cilantro/],
  ["parsley and cilantro", /Parsley|Cilantro/], ["kale 1 case weekly tuesdays", /Kale/], ["spring mix", null], ["baby carrots", confirm(/Carrots/)], ["hawaiian rolls", /King's Hawaiian/],
  ["kings hawaiian buns for sliders 10 cases by the 4th of july", /King's Hawaiian/], ["cream cheese", /Cream Cheese/], ["mozzarella", /String Cheese/], ["string cheese", /String/], ["gum", /Gum/],
  ["m and ms", /M&M/], ["whats in the bagels", /Bagels/], ["contains peanuts?", "unsure"], ["my son is allergic to shellfish", "unsure"], ["pork free", "unsure"], ["no pork no lard", "unsure"],
  ["keto snacks", "unsure"], ["can i pick up my order today", "topic"], ["phone number", "topic"], ["open sunday?", "topic"], ["are you hiring", "topic"], ["do you take credit cards", "topic"],
  ["can i come look at the warehouse", "topic"], ["mahimahi fillet 12kg", /Mahi/], ["10 kilos parrotfish", /Parrot/], ["tilapia", /Tilapia/], ["bistek", dish(/./)], ["tinola", dish(/./)],
  ["chicken kelaguen", dish(/Chicken/)], ["red rice", close(/Calrose/)], ["ube ice cream", close(/Ice Cream|Baskin|Lucerne/)], ["4 cases lettuce 2 cases tomato 1 case onion", /Lettuce|Tomato|Onion/],
  ["eggs xl 30 doz x 4", /XL Eggs/], ["beef short ribs flanken cut 1/2 inch", confirm(/Short Ribs/)], ["ground pork 90 lean", confirm(/Ground Pork/)],
  // Foods first: a number, a cut or a word nobody knows never hides one or brings in another
  ["12 oz ribeye steaks, 36 for Tuesday", size(/Ribeye/), /ribeye/], ["ribeye steaks, 12 oz, 20 pieces, for Saturday the 2nd", size(/Ribeye/)], ["calrose 50 lb x 12 bags", /1 × 50 lb/, { not: /Snickers|8 × 5/ }], ["eggs, 30 dozen, large", /Large Eggs/, { not: /Asparagus|XL/ }],
  ["jalapenos and cilantro, 1 case each", /Jalapeno/, { over: false }], ["carrots 10 lb each", size(/Carrots/)], ["beef short ribs korean cut", confirm(/Short Ribs/), /short ribs/], ["short rib korean style", confirm(/Short Ribs/)],
  ["chicken thighs bnls 40#", /Wayne Farms/, { not: /Bone-In/ }], ["tanigue steaks", /Tanigue/, { over: true }], ["wahoo steaks 25 lbs", /Tanigue/], ["pork shoulder cubed", confirm(/Pork Butt/), /butt/], ["ripe bananas green tip 5 cases", confirm(/Bananas/)],
  ["fresh lapu lapu for next Friday May 15", /Lapu Lapu/, { over: false }], ["looking for frozen chicken thighs for Saturday catering", confirm(/Thighs/)],
  ["2 cases of eggs and a bag of jasmine rice", /Eggs/, { has: close(/Calrose/), over: true }], ["dole bananas and heavy cream", /Bananas/, { has: confirm(/Whipping/) }], ["pork belly and oyster sauce", /Pork Belly/, { not: /Oyster|Sauce/, over: true }],
  ["red and white onions", /Onion Red/], ["onions, red and white", /Onion Red/, { not: /Yellow|Green/ }], ["milk/eggs/romaine", /Milk/, { not: /Butter/ }], ["ribeye and yellow onions", /Ribeye/, { over: false }], ["2 cs iceberg, 1 cs green onion chopped", /Iceberg/, /Green onion/],
  // What they rule out stays out
  ["I need 4 cases of chicken thighs, boneless only, by 3/7.", /Wayne Farms/, { not: /Bone-In/ }], ["pork without bone", /Boneless/, { not: /Bone.?In|Ribs|Hock|Feet|Shank/i }], ["pork no bone", /Boneless/, { not: /Bone.?In|Ribs|Hock|Feet|Shank/i }],
  ["boneless ribs", confirm(/Ribs/), /back ribs/], ["chicken breast without skin", /Skinless/, { not: /Diced|Ground/ }], ["boneless pork no skin", confirm(/Boneless/), /Pork loin/], ["cookies, nothing with chocolate", "unsure", { first: /Butternut/, never: /Assorted|Choco|Tim Tam/ }], ["cookies, no chocolate", "unsure", { first: /Butternut/, never: /Assorted|Choco|Tim Tam/ }],
  ["chips not spicy", "unsure", { first: /Orion/, not: /Wasabi|Mala|Habanero|Chili/ }], ["I need tomatoes and red onions, no garlic", "unsure", { first: /Tomato/, not: /Garlic|Ketchup/ }], ["romaine and garlic, no onions", "unsure", { first: /Romaine/, not: /Onion/ }],
  ["ice cream without red dye", "unsure"], ["chicken, no tyson please", /Chicken/, { not: /Tyson/, over: false }],
  // Said to be low in something, or without it: only what a listing prints itself
  ["drinks no sugar", /Zero Sugar/, { not: /^(?!.*Zero Sugar)/, over: false }], ["sparkling no sugar", /Zero Sugar/, { not: /^(?!.*Zero Sugar)/ }], ["drinks without any sugar", /Zero Sugar/, { not: /^(?!.*Zero Sugar)/ }], ["zero sugar drinks", /Zero Sugar/, { not: /^(?!.*Zero Sugar)/ }],
  ["sugarless gum", /SF Gum/, { not: /^(?!.*SF)/ }], ["cookies no sugar", "unsure"], ["yogurt without sugar", "unsure"], ["milk no salt", "unsure"], ["low sodium soy sauce", "unsure"], ["chips less salt", "unsure"], ["decaf coffee", "unsure"], ["fat free milk", "unsure"],
  ["milk low fat", /Reduced Fat Milk/, { not: /Homogenized/ }], ["drinks no sugar no caffeine", "unsure"], ["sugar snap peas", /Sugar Snap/], ["lemons, eggs and sugar free gum", /^Lemon/, { over: false, not: /^Extra (?!.*SF)/ }],
  // A hyphen in a size changes nothing
  ["10-lb bag of rice", /4 × 10 lb/, { not: /50 lb|15 lb|8 × 5/, over: false }], ["15-lb rice", /1 × 15 lb/, { not: /50 lb/ }], ["50-lb bag calrose", /1 × 50 lb/, { not: /15 lb/ }], ["16-oz ground turkey", /20 × 16 oz/], ["1-gal ice cream", /1 gal/, { not: /14 oz/ }], ["5-gal ice cream", size(/Baskin|Ice Cream/)],
  ["beef, not frozen", /Chilled/, { not: /^(?!.*Chill)/, has: confirm(/Beef Back Ribs/) }], ["pork never frozen", /Fresh/, { has: confirm(/Pork/), not: /Frozen/ }], ["romaine not frozen", /Romaine/],
  ["raw shrimp 16/20", { why: "confirm", near: /16\/20/ }], ["cooked shrimp", /Cooked/, { not: /^(?!.*Cooked)/ }], ["cooked shrimp 8/12", size(/16\/20 Cooked/)], ["cooked crab", "unsure"],
  ["donni sali", /Pepper Jalapeno/], ["donne sali", /Pepper Jalapeno/],
  // Whole orders. What isn't here is named, never dropped
  ["5 cases bacon 2 cases romaine", /Romaine/, { over: true, also: /^5 cases bacon$/ }], ["5 cases bacon\n2 cases romaine\n1 case eggs\n3 bags calrose", /Romaine/, { also: /^5 cases bacon$/ }], ["1. rice 2. eggs", /Calrose/, { over: false }], ["bacon tsaka eggs", /Eggs/, { also: /^bacon$/ }],
  ["10 cs chicken thighs, 5 cs party wings, 2 sacks calrose", /Thighs/, { over: false }], ["romaine, 1 case dragon scales", /Romaine/, { also: /dragon scales/ }], ["romaine and do you deliver to Yigo", /Romaine/, { going: /Yigo/, over: false }],
  ["Actually no ribeye. Do you have striploin?", /Striploin/, { not: /Ribeye/ }], ["no brisket, just striploin", /Striploin/, { not: /Brisket/ }],
  // "Keep" says which they want. Orders of two and more are in try-searches.mjs
  ["cancel the eggs, keep the ribeye", /Ribeye/, { never: /Eggs/, over: false }], ["cancel the sardines, keep the tilapia", /Tilapia/, { without: ["sardines"], over: false }],
  // What's cancelled goes by its whole name, and no piece of it is wanted, listed or said to be missing
  ["remove the ice cream, keep the butter and mangoes", /Mango/, { without: ["ice cream"], also: /^butter$/, never: /Cream|Baskin|Driscoll/, several: true }], ["cancel the orange juice, keep the apples and eggs", /Apple/, { without: ["orange juice"], also: null, lines: ["apples", "eggs"], never: /Juice|Orange/, several: true }],
  ["cancel the potato chips, keep the potatoes and eggs", /Potato/, { without: ["potato chips"], also: null, never: /Chips/ }], ["cancel the oat milk, keep the milk and eggs", /Milk/, { without: ["oat milk"], also: null, never: /Oat/ }], ["remove the peanut butter, keep the butter and eggs", /Eggs/, { without: ["peanut butter"], also: /^butter$/, never: /Butter/ }],
  ["cancel the half-and-half, keep the tilapia", /Tilapia/, { without: ["half-and-half"], also: null }],
  // The same when it isn't on the list at all: they don't want it, so it isn't missing
  ...["cancel the", "remove the", "drop the", "skip the", "no"].map((no) => [`${no} sardines, keep the tilapia and bananas`, /Tilapia/, { without: ["sardines"], lines: ["tilapia", "bananas"], also: null, going: /^$/ }]),
  // However it ends, it's the same order
  ...["?", "!", "?!", "...", "…", " ?", ";", ",", " :)", "\"", "？", " 🙏", "? thanks!", ". Thank you."].flatMap((end) => [[`cancel the eggs, keep the bananas and tilapia${end}`, /Dole/, { without: ["eggs"], lines: ["bananas", "tilapia"], also: null, never: /Eggs/, several: true }], [`cancel the orange juice${end}`, "unsure", { without: [], also: null, never: /./ }]]),
  // When that can't be read for certain, the office gets their words and nothing is listed
  ...["cancel the orange juice", "remove the ice cream", "remove the ice cream, keep the rest", "cancel the frozen corn, keep the butter and mangoes", "remove the ice cream from my order, keep the butter and mangoes", "cancel the chicken, keep the chicken thighs and eggs", "cancel the orange juice and keep the apples and eggs for friday"].map((typed) => [typed, "unsure", { has: undefined, without: [], also: null, never: /./ }]),
  // "Just the" doesn't lose the one that isn't here
  ["Just the salmon and tilapia", /Tilapia/, { also: /salmon/ }], ["just the tilapia and the salmon", /Tilapia/, { also: /salmon/ }], ["the kitchen needs salmon and romaine", /Romaine/, { also: /salmon/ }],
  // Odd characters and words that mean something to a computer
  ...["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\", "constructor", "__proto__", "toString", "hasOwnProperty", "[a-z]*+?", "hello", "x".repeat(3000)].map((typed) => [typed, null]),
  ["eggs 🍜", /Eggs/], ["<pls> \"eggs\" & ½ case romaine", /Romaine/, { has: close(/Eggs/) }], ["eggs constructor", "doubt"],
  // Ruled out, in the words of this list, misspelled, "for us", with a second one after "or", and inside an order
  ["2 cases bagels (no blueberry), 3 cases romaine", "unsure", { first: /Plain Bagels/, never: /Blueberry/, several: true }], ["bagels no bluebery for us", "unsure", { first: /Plain Bagels/, never: /Blueberry/ }], ["yogurt no strawbery", "unsure", { first: /Vanilla/, never: /Strawberry|Assorted/ }],
  ["cookies no rasins", "unsure"], ["cookies no raisins", "unsure"], ["cookies no frobnitz", /Tim Tam/, { without: ["frobnitz"] }], ["bread without pumpernikel", /Bread/, { without: ["pumpernikel"] }], ["sauce no haupea", /Sauce/, { without: ["haupea"] }], ["bread no peanutz", "unsure"], ["bread no soyy", "unsure"], ["cookies no almnds", "unsure"], ["milk, no lactaid", /Homogenized/, { without: ["lactaid"] }], ["apples no granny smith", /Apple Fuji/, { never: /Granny/, without: ["granny smith"] }], ["no lamb", "unsure"], ["no more tripe", "unsure"], ["no kimchi", "unsure"], ["we never buy spam", "unsure"],
  ["cheese no colbi", /Lucerne/, { never: /Colby/ }], ["chicken, no Tysn", /Chicken/, { never: /Tyson/ }], ["chicken, omit Tyson", /Chicken/, { never: /Tyson/ }], ["chicken avoid Tyson for me", /Chicken/, { never: /Tyson/ }], ["Tyson-free chicken", /Chicken/, { never: /Tyson/ }],
  ["beef, leave out ribeye", /Beef/, { never: /Ribeye/ }], ["beef but leave out the tripe please", /Beef/, { never: /Tripe/ }], ["fish but no tillapia", /Tuna/, { never: /Tilapia/ }], ["romaine, no icebreg", /Romaine/, { never: /Iceberg/ }],
  ["lettuce hold the iceberg", /Lettuce/, { never: /Iceberg/ }], ["lettuce -iceberg", /Lettuce/, { never: /Iceberg/ }], ["steak skip the sirloin", /Ribeye/, { never: /Sirloin/ }], ["mushrooms not shitake", /Mushroom/, { never: /Shiitake/ }], ["onions, neither red nor white", /Onion Yellow/, { never: /Red|White/ }],
  ["2 cases romaine, no iceberg, 5 cases eggs", /Romaine/, { never: /Iceberg/, over: false, several: true }], ["pork is banned here, need beef", /Beef/, { never: /Pork/ }], ["no chuck or brisqet, only ribeye", /Ribeye/, { never: /Chuck|Brisket/ }], ["chicken with no wings or thighs for us", /Chicken/, { never: /Wing|Thigh/ }],
  ["romaine but pass on the hearts", /Romaine/, { never: /Hearts/ }], ["hard pass on oxtail, short ribs yes", /Short Ribs/, { never: /Oxtail/ }], ["squash cept kabocha", /Squash/, { never: /Kabocha/ }], ["we've had enough lamb, what else for a roast", "unsure", { never: /Lamb/ }],
  ["ice cream, anything except vanilla please", /Baskin/, { never: /Vanilla/ }], ["need 4 cs potatoes, nothing sweet", /Potato/, { never: /Sweet/ }], ["3 cases cabbage (not the red one) and 2 cases carrots", /Cabbage Green/, { never: /Cabbage Red/, several: true }], ["eggs but not XL", /Large Eggs/, { never: /XL/ }],
  ["mints but def not peppermint", /Spearmint/, { never: /Peppermint/ }], ["skip any mackerel, all other philippine fish ok", /Hasa/, { never: /Mackerel/ }], ["my guests cant do pork so what meat do you have", "unsure", { never: /Pork/ }], ["fresh herbs. nix the cilantro", /Basil/, { never: /Cilantro/ }],
  ["no rasberries or blackberrys for us, blueberries only", "unsure", { first: /Blueberr/, never: /Raspberr|Blackberr/ }], ["hold the lettuce, we need 3 cases of eggs", "unsure", { first: /Eggs/, never: /Lettuce/ }], ["86 the tripe, send oxtail", /Oxtail/, { never: /Tripe/ }], ["swap romaine for iceberg", /Iceberg/, { never: /Romaine/ }],
  ["Doritos no. Lays no. Orion ok", "unsure"], ["fruit, no nuts", "unsure", { first: /Apple/, without: [] }], ["fruit for a nut allergy", "unsure"], ["shrimp no head", confirm(/Shrimp/), { never: /Head On/ }], ["grapes no seeds", /Seedless/],
  ["beef ribs but keep the short ribs off my order", /Back Ribs/, { never: /Short/ }], ["shrimp but nada cooked", /Shrimp/, { never: /Cooked/ }], ["chix wings nt the drumettes", /Wings/, { never: /Drumette/ }], ["greens, zero kale", /./, { never: /Kale/ }], ["mushrooms -portobello -shiitake", /Mushroom/, { never: /Portobello|Shiitake/ }],
  ["fish fillet -tilapia", /Mahi/, { never: /Tilapia/ }], ["need dressing that is not ranch", /Dressing/, { never: /Ranch/ }], ["no orion no heartland chips", /Juantonio/, { never: /Orion|Heartland/ }], ["tomatoes nix roma", /Tomato/, { never: /Roma/ }], ["candy but we are done with skittles", /./, { never: /Skittles/ }], ["pork ribs any but st louis", /Ribs/, { never: /St Louis/ }],
  ["ice cream w/out any baskin", /Lucerne/, { never: /Baskin/ }], ["gimme all the squash you got, just not butternut or kabocha pls", close(/Squash/), { never: /Butternut|Kabocha/ }], ["your cheapest rice, not the 50 lb", close(/8 × 5/), { never: /50 lb/, without: ["50 lb"] }], ["apples (granny smith excluded)", /Fuji/, { never: /Granny/ }], ["nothing from franz", "unsure"],
  // Sugar, salt and fat: only what the name says itself
  ...["drinks no sugar", "drinks without sugar", "zero sugar drinks"].map((typed) => [typed, /Zero Sugar/, { never: /^(?!.*Zero Sugar)/, over: false }]), ["gum no sugar", /SF/, { never: /^(?!.*SF)/ }], ["gum without sugar", /SF/, { never: /^(?!.*SF)/ }],
  ...["candy no sugar", "coffee no sugar", "coffee without sugar", "milk no fat", "milk without fat", "cookies no sugar", "no sugar snap peas"].map((typed) => [typed, "unsure"]),
  // The "no" first, and more than one thing after it
  ["no thighs chicken", /Chicken/, { never: /Thigh/ }], ["no wings or thighs chicken", /Chicken/, { never: /Thigh|Wings/ }], ["no red onions", /Onion White/, { never: /Red/ }], ["no iceberg lettuce", /Lettuce/, { never: /Iceberg/ }], ["no beef ribs", "unsure"],
  ...["bell pepper without red or green", "bell pepper no red and green", "bell pepper no red no green"].map((typed) => [typed, /Bell Pepper (Orange|Yellow)/, { never: /Red|Green/ }]), ["bell pepper except red", /Bell Pepper/, { never: /Red/ }], ["bell pepper no green", /Bell Pepper/, { never: /Green/ }],
  // Trade shorthand: IQF is frozen, and HOFO is head on, feet on
  ["chicken not frozen", confirm(/Chicken/), { never: /IQF/ }], ["seafood not frozen", /Hasa Hasa/, { never: /Frozen/, has: confirm(/Dungeness/) }], ["duck no head", "unsure"], ["duck without feet", "unsure"], ["duck headless", "unsure"], ["duck no feet for us", "unsure"],
  ["shrimp headless", confirm(/Shrimp/), { never: /Head On/ }], ["shrimp no shell", /PND/, { never: /Head On/ }], ["shrimp shell off", /PND/, { never: /Head On/ }],
  ["berries no strawberry", "unsure", { first: /Blackberry/, never: /Strawberr/ }], ["fruit no mango", "unsure", { first: /Apple/, never: /Mango/ }],
  // An island on its own
  ...["saipan", "Ebeye", "cnmi", "marshall islands", "palau", "Yap?", "rota", "tinian", "pohnpei", "chuuk", "kosrae", "majuro", "fsm", "tumon"].map((typed) => [typed, "topic"]),
  ["pork no bone", /Boneless/, { never: /Bone.?In/i }], ["pork butt without bone", /Boneless/], ["pork no ribs", /Pork/, { never: /Ribs/ }], ["pork butt not menudo", /Pork Butt/, { never: /Menudo/ }], ["chicken no skin", /Skinless/], ["chicken no breast", /Chicken/, { never: /Breast/ }], ["beef no ground", /Beef/, { never: /Ground/ }],
  ["beef no ribs", /Beef/, { never: /Ribs/ }], ["beef no tripe", /Beef/, { never: /Tripe/ }], ["beef without oxtail", /Beef/, { never: /Oxtail/ }], ["fish no mackerel", /Tuna/, { never: /Mackerel/ }], ["lapu lapu no brown", /Red Seniorita/, { never: /Brown/ }], ["strawberry no driscolls", /Strawberr/, { never: /^Driscolls/ }], ["cheese no cheddar", /Lucerne/, { never: /Cheddar/ }], ["drinks no coffee", /C2O/, { never: /Coffee/ }],
  // A "no" that rules nothing out
  ["5 cases eggs, no substitutions", /Eggs/, { also: null }], ["pork no fat", /Belly/, { over: true, cut: /Meat/ }], ["if you don't have ribeye, send striploin", /Ribeye/, {}], ["do you not have pork belly", /Pork Belly/], ["no more beef, need 5 cases", /Beef/], ["eggs not sure how many", /Eggs/], ["free range eggs", diet(/Eggs/)],
  // Not a plain search: nothing is listed until they ask to see it. Written before any of them was tried.
  ["nobody touched the oxtail last time", "unsure"], ["the ribeye is getting returned", "doubt"], ["our chef walked away from brisket", "doubt"], ["romaine keeps rotting on us", "doubt"],
  ["eggs went bad, lets revisit in march", "doubt"], ["the owner put his foot down on spareribs", "doubt"], ["pork belly didn't move at all", "unsure"], ["please yank the tilapia from my standing order", "doubt"],
  ["striploin is dead to us", "doubt"], ["we outgrew chicken nuggets", "doubt"], ["retire the iceberg", "doubt"], ["salmon gave two tables food poisoning", null],
  ["customers complained about the oxtail", "doubt"], ["strike lamb from the list", "doubt"], ["the jalapenos were a disaster", "doubt"], ["we're over the mango thing", "doubt"],
  ["dial down the blueberries", "doubt"], ["kill the cilantro", "doubt"], ["chicken thighs got us in trouble", "doubt"], ["let the bagels lapse", "doubt"],
  ["quit it with the kabocha", "unsure"], ["my wife breaks out in hives around shrimp", "unsure"], ["lobster tails priced themselves out", "unsure"], ["im allergic, so careful with the shrimp", "unsure"],
  ["ribeye can wait", "doubt"], ["put a pause on papaya", "doubt"], ["we ditched the asparagus dish", "doubt"], ["the duck was a one time thing", "doubt"],
  ["ground beef got pulled from our menu", "doubt"], ["someone else handles our eggs now", "doubt"], ["broccoli is off our menu for good", "unsure"], ["we had to throw out the mahi", "unsure"],
  ["the kids refuse carrots", "unsure"], ["bananas arrived mushy, credit please", "doubt"], ["spinach recall, please hold everything", "doubt"], ["tuna loin isnt happening", "unsure"],
  ["we'd rather starve than eat tripe", "unsure"], ["let's leave cabbage for another time", "doubt"],
  ["brisket 👎", "unsure"], ["👎 eggs", "unsure"], ["brisket なし", "unsure"], ["eggs なし", "unsure"], ["milk-bone can wait", "doubt"], ["Twix Candy Caramel To-go for Friday", /To-go/], ["baby back ribs 2 cs", /Baby Back/],
  ["latex free gloves", "unsure"], ["powder free gloves", "unsure"], ["latex free powder free gloves", "unsure"],
  // A brand they don't want, alone or in a list
  ["dog food, no milk-bone", "unsure"], ["pork chops, no King’s Hawaiian, Tyson and Skiba", /Pork Chop/, { never: /Hawaiian|Tyson|Skiba/ }], ["strawberries, no Driscolls", /Strawberr/, { never: /^Driscolls/ }], ["pineapple, no Sure Fresh", /Pineapple/, { never: /Sure Fresh/ }],
  ["juice, not signature select or homegrown", "unsure"], ["gum no wrigley, extra, or mentos", "unsure"], ["no 5 gum, any other gum", close(/Gum/), { never: /^5 Gum/ }], ["candy, no Mars, Snickers or Twix", /Bar|Candy/, { never: /Snickers|Twix/ }],
  ["romaine, no iceberg or butter, 2 cs tomato and 1 cs onion", /Romaine/, { never: /Iceberg|Butter/ }], ["no ribeye, need striploin and tenderloin", /Striploin/, { never: /Ribeye/ }], ["beef, no ribeye, striploin or brisket", /Beef/, { never: /Ribeye|Striploin|Brisket/ }],
  ["86 iceberg, need romaine", /Romaine/, { never: /Iceberg/ }], ["86 cases iceberg", /Iceberg/], ["not sure what brand of pineapple", /Pineapple/], ["hold off on the salmon, tuna 2 cs", /Tuna/, { never: /Salmon/ }], ["tyson? no. chicken thighs", "unsure"], ["eggs - 0, milk 2", "unsure"],
  ["do you have enough eggs for 5 cases", close(/Eggs/)], ["hold my order until Friday", "topic"], ["I prefer large eggs", /Large Eggs/],
  // Said one way, and never shown the other
  ["rice instead of pork", /Calrose/, { never: /Pork/ }], ["rice rather than pork", /Calrose/, { never: /Pork/ }], ["skin-on chicken thighs", confirm(/Thighs Bone-In/), { never: /Skinless/ }], ["chicken thighs with skin", confirm(/Thighs Bone-In/), { never: /Skinless/ }], ["bone-in ribeye", confirm(/Ribeye/)], ["bone-in pork butt", /Bone In/, { never: /Boneless/ }], ["boneless pork chops", /Boneless/, { never: /Bone-In/ }],
  ["frozen ribeye", /Frozen/, { never: /Chilled/ }], ["chilled ribeye", /Chilled/, { never: /Frozen/ }], ["fresh tuna", close(/Tuna Loin Frozen/)], ["whole tilapia", /Whole/, { never: /Fillet/ }], ["tilapia fillet", /Fillet/, { never: /Whole/ }], ["sliced swiss cheese", /Sliced/, { never: /Chunk/ }], ["swiss cheese chunk", /Chunk/, { never: /Sliced/ }],
  // How to order, and more than one thing at once
  ...["how do I order", "how to order", "How do I place an order?", "I want to order", "how can we order from you"].map((typed) => [typed, "topic"]), ["how do i order rice", /Calrose/],
  ["2 cases chicken thighs and 10 lb onions", /Thighs/, { several: true }], ["chicken thighs", /Thigh/, { several: false }], ["No chicken. Only onions,  2 × 5 lb!", "unsure", { has: size(/Onion/), never: /Chicken/ }], ["Change to 3 cases for Monday, no Friday delivery!", "topic"], ["chicken no pork", "unsure", { first: /Chicken/, never: /Pork|Nuggets/, without: ["pork"] }], ["2 cases rib-eye for Friday", /Ribeye/, /ribeye/],
  ["chikcen", /Chicken/], ["bawang", /^Garlic/], ["pugas", /Calrose/], ["hipon", /Shrimp/], ["asparagus", /Asparagus/, /Asparagus/], ["broccoli", /Broccoli/, /Broccoli/], ["pork butt", /Pork Butt/, /butt/], ["peanut butter mms", /Peanut Butter Single/],
  ["ribs without bones", confirm(/Ribs/), /back ribs/], ["seafood no shellfish", "unsure", { first: /Tuna/, never: /Shrimp|Prawn|Crab|Lobster|Oyster/, without: ["shellfish"] }], ["snacks no nuts", "unsure"],
  // For the office
  ["is there a fee", "topic"], ["do you deliver to Yigo and is there a fee", "topic"], ["minimum order for delivery", "topic"], ["when is my order arriving", "topic"], ["minimum order for galunggong", /Galunggong/], ["what is your delivery fee", "topic"],
  ["ship to Ebeye", "topic"], ["do you ship to Majuro", "topic"],
  // A cut word and something the form starts with
  ["diced onions", /Onion/, /Onions, yellow/], ["chopped cabbage", /Cabbage/, /Cabbage, green/], ["diced pork butt", /Pork Butt/, /butt, boneless/], ["pork belly sliced thin", /Pork Belly/, /belly/], ["custom label chicken breast", /Chicken Breast/, /breast/],
  ["sliced beef for bulgogi", /Beef/, /^Meat$/], ["Can you dice 15 lb of yellow onions for Monday?", /Onion Yellow/, /yellow/], ["I need 10 pounds of diced chicken breast for Friday", /Diced/, /breast/], ["ribeye sliced for shabu", /Ribeye/, /ribeye/],
  // A size, a pack or a state they don't want, and only then what's left
  ["shrimp, no 16/20", /Shrimp/, { never: /16\/20/, without: ["16/20"] }], ["rice no 50#", /Calrose/, { never: /50 lb/, without: ["50#"] }], ["shrimp no cooked", /Shrimp/, { never: /Cooked/, without: ["cooked"] }],
  // A kind of thing they don't want is every member of it, or nothing's listed
  ["chicken no dark meat", /Breast/, { never: /Thigh|Drumstick|Leg/, without: ["dark meat"] }], ["fruits no tropical", /Apple/, { never: /Mango|Papaya|Pineapple|Banana|Dragon/, without: ["tropical"] }], ["vegetables no leafy greens", /Asparagus/, { never: /Lettuce|Kale|Spinach|Romaine/, without: ["leafy greens"] }],
  ...["yogurt no fruit", "ice cream bars no fruit flavor", "snacks no peanuts"].map((typed) => [typed, "unsure"]),
  // Raw single foods that don't name it
  ["seafood no shrimp", "unsure", { first: /Crab/, never: /Shrimp|Prawn/, without: ["shrimp"] }], ["seafood without prawns", "unsure", { first: /Crab/, never: /Prawn/, without: ["prawns"] }], ["fish no lapu lapu", "unsure", { first: /Tuna/, never: /Lapu/, without: ["lapu lapu"] }],
  ["chicken and beef, no pork", "unsure", { first: /Chicken/, never: /Pork/, without: ["pork"], lines: ["chicken", "beef"] }], ["frozen vegetables no corn", "unsure", { first: /Broccoli/, never: /Corn|Asparagus/, without: ["corn"] }],
  // How it comes belongs to the food beside it
  ...["60 lb ground beef, fresh not frozen", "Our restaurant needs 60 lbs of ground beef weekly, 80/20, fresh not frozen"].map((typed) => [typed, confirm(/Ground Beef/), { never: /Apple/, cut: /Ground beef/ }]),
  // Cutting work, not something they don't want
  ["brisket, no fat cap 40 lb", /Brisket/, { cut: /brisket/ }], ["ribeye 1 inch steaks, no bone", confirm(/Ribeye/), { cut: /ribeye/ }], ["pork belly no skin", confirm(/Pork Belly/), { cut: /belly/ }], ["lettuce chopped, no core", /Lettuce/, { cut: /Vegetables/ }],
  // A food they know and a word we don't
  ["romain lettuce", /Romaine/], ["yellowfin tuna", close(/Tuna/)], ["hamachi kama", /Hamachi/], ["heirloom tomatoes", close(/Tomato/)], ["honeycrisp apples", close(/Apple/)],
  ["order for Proa: 4 cs short ribs, 2 cs ribeye", /Short Ribs/, { lines: ["4 cs short ribs", "2 cs ribeye"] }], ["skip the shrimp and send lobster tail", /Lobster Tail/, { never: /Shrimp/ }], ["no red onions, white ones only", /Onion White/, { never: /Red/ }], ["pork but", /Pork Butt/],
  ["chuck roast", close(/Chuck Roll/)], ["chkn wings", /Wings/], ["baby back ribs", /Baby Back/], ["zucini", /Zucchini/], ["single-serve", /PC/], ["portion control", /PC/], ["looking to stock up on coconut water before summer heat", /Coconut Water/],
  ["2 cs eggs, leave at back door", /Eggs/, { never: /Leaves|Leaf/, also: null }],
  // What's left out is only ever something to buy
  ["Håfa adai! Can I get 40 lb dole bananas, 2 cases romaine and one box limes", /Dole/, { also: null, lines: ["40 lb dole bananas", "2 cases romaine", "one box limes"] }], ["hey do you have 40 lb dole bananas and 50 lb diamond g rice", /Dole/, { also: null }],
  ...["do you deliver to dededo on saturday?", "is delivery free", "can i open an account"].map((typed) => [typed, "topic"]),
  ...["what do you sell", "what do you have", "menu", "everything", "full list", "what flavors do you have"].map((typed) => [typed, /Apple Fuji/, { browse: true }]),
  // Everything after a "no", in every group on the page
  ["shrimp no 16/20, 21/25 or 13/15", /Shrimp/, { never: /16\/20|21\/25|13\/15/ }], ["fruit except apples, bananas, mango", /./, { never: /Apple|Banana|Mango/ }], ["dairy, no 30 dozen, 1 L or 64 oz", /./, { never: /30 dozen|1 L\b|64 oz/ }],
  ["can I please get some chicken wings, no pork, and some garlic", undefined, { lines: ["some chicken wings", "garlic"], without: ["pork"] }],
  ["chocolate not dark", /./, { never: /Dark/ }], ["chocolate except dark", /./, { never: /Dark/ }], ["tim tam not dark", /Tim Tam/, { never: /Dark/ }], ["turkey no dark", undefined, { never: /Tails/ }],
  ["hold off on romaine til next week. iceberg only", /Iceberg/, { never: /Romaine/ }], ["chicken no legs", /Chicken/, { never: /Drumstick|Leg/ }], ["apples not green", /Apple/, { never: /Granny|Green/ }], ["candy my kids can't do gummies", /./, { never: /Gumm|Sour Patch/ }], ["cookies ex tim tam", /Arnott/, { never: /Tim Tam/ }],
  ["lettuce (- romaine)", /Lettuce/, { never: /Romaine/ }], ["mints no peppermint", /mint/i, { never: /Peppermint/ }],
  // Mixed flavors, and anything that doesn't say which
  ["ice cream no vanilla", /./, { never: /Vanilla|Neapolitan/ }], ["ice cream except vanilla and strawberry", /./, { never: /Vanilla|Neapolitan|Strawberry/ }], ["ice cream no strawberry", "unsure", { first: /./, never: /Neapolitan|Strawberry|Rainbow/ }], ["candy except cherry", /./, { never: /Skittles|Cherry|Wild|Tropical/ }], ["skittles no cherry", "unsure"],
  // Orders with a no about this time only, manners and condition
  ["2 cs romaine, 1 cs iceberg, no red leaf this time", undefined, { lines: ["2 cs romaine", "1 cs iceberg"], without: ["red leaf"] }], ["eggs, large, 5 cases, no xl please", /Large Eggs/, { never: /XL/ }],
  ["2 cs romaine, 1 cs iceberg, 3 cs eggs, 10 lb ribeye, no garlic this week", "unsure", { first: /./, lines: ["2 cs romaine", "1 cs iceberg", "3 cs eggs", "10 lb ribeye"], without: ["garlic"] }], ["romaine, no brown edges", /Romaine/], ["romaine, no wilted leaves", /Romaine/], ["ribeye, not freezer burned", /Ribeye/], ["bananas, no bruises", /Banana/],
  // Every line shown or named
  ["Hafa adai, need 3 cases eggs, 2 bags 50lb Calrose rice, and 1 case garlic", undefined, { lines: ["3 cases eggs", "2 bags 50lb Calrose rice", "1 case garlic"] }],
  ["Just checking if you have Tim Tams, Nutella, and King's Hawaiian rolls", undefined, { lines: ["checking if you have Tim Tams", "Nutella", "King's Hawaiian rolls"] }],
  ["Snickers, M&M's, Skittles, Orion Turtle Chips, and PRIME", undefined, { lines: ["Snickers", "M&M's", "Skittles", "Orion Turtle Chips", "PRIME"] }], ["2 cases pork butt pancit cut\n1 bag 50lb rice\n3 cases eggs", undefined, { lines: ["2 cases pork butt pancit cut", "1 bag 50lb rice", "3 cases eggs"] }],
  ["2 cs romaine, 3 cs eggs, 2 cs OKF frobnitz", undefined, { lines: ["2 cs romaine", "3 cs eggs"], also: /OKF frobnitz/ }], ["2 cs lemon 1 cs lime 10 lb ginger and a cs of mint", undefined, { lines: ["2 cs lemon", "1 cs lime", "10 lb ginger", "a cs of mint"] }],
  ["4 cases C2O coconut water, 2 cases OKF aloe, and Mentos", undefined, { lines: ["4 cases C2O coconut water", "2 cases OKF aloe", "Mentos"] }], ["OKF aloe", { why: "close", near: /OKF/ }], ["live maine lobster", { why: "close", near: /Lobster/ }],
  ["what are your prices", "topic"], ["what is your pricing", "topic"], ["how much is a case", "topic"], ["how much is a case of eggs", /Eggs/], ["poultry no chicken", "unsure", { first: /Duck|Turkey/, never: /Chicken|Lamb|Wing|Fryer/ }], ["pork butt, hold the fat", /Pork Butt/, { over: true }],
  ["2 cs eggs. sorry romaine", "doubt"], ["romaine? not today, 2 cs eggs", "unsure"], ["what beef u got", /Beef/], ["filet mignon", { why: "close", near: /Tenderloin/ }],
  // A bare number after a no
  ["ground beef no 73", /80%/, { never: /73%/, without: ["73"] }], ["ground beef not 80", /73%/, { never: /80%/ }], ["ground beef not the 73", /80%/, { never: /73%/ }], ["ground beef no 73 or 80", "unsure"], ["lemons not 140", /115/, { never: /140/ }], ["lemons 115 not 140", /115/, { never: /140/ }],
  ["russet not 90", /Russet/, { never: /90 ct/ }], ["rice no 50, calrose not 5", /Calrose/, { never: /× 50 lb|× 5 lb/ }], ["rice no 5, 10 or 15", /× 50 lb/, { never: /× (?:5|10|15) lb/ }], ["tomatoes no 10", /Tomato/, { without: [] }],
  // Short words, before anything is left out
  ["cookies no choco", "unsure", { first: /Butternut/, never: /Assorted|Choco|Tim Tam/, without: ["chocolate"] }], ["cookies w/o choc", "unsure", { first: /Butternut/, never: /Assorted|Choco|Tim Tam/ }], ["ice cream no choc", "unsure", { first: /Icing/, never: /Choco|Fudge|Snickers|Twix/ }], ["ice cream no choco", "unsure", { first: /Icing/, never: /Choco/ }],
  ["ice cream no choc chip", "unsure", { first: /Icing/, never: /Choco/ }], ["snickers no pb", "unsure", { first: /Snickers Original/, never: /PB|Peanut Butter/ }], ["m&ms no pb", "unsure", { first: /M&M's (?:Milk )?Chocolate/, never: /Peanut/ }], ["tim tam not dark choc", /Tim Tam/, { never: /Dark/ }], ["tim tam no dark", /Tim Tam/, { never: /Dark/ }],
  ["chx wings", /Wings/], ["chx brst", /Chicken Breast/], ["chicken leg qtrs", /Leg Quarters/], ["chicken leg qtrs and onions", undefined, { lines: ["chicken leg qtrs", "onions"] }], ["bnls sknls chix thighs", /Boneless Skinless/], ["froz strawberries", /Frozen Strawberries/], ["org raspberries", /Organic/], ["Orion Turtle Chips Choco Churros", /Choco Churros/, { over: false }],
  // What clearly passes
  ["cookies no chocolate", "unsure", { first: /Butternut/, never: /Assorted|Choco|Tim Tam/ }], ["ice cream no chocolate", "unsure", { first: /Icing/, never: /Choco|Neapolitan|Rocky/ }], ["skittles no sour", /Wild Berry/, { never: /Sour/ }], ["snickers no almond", "unsure", { first: /Snickers Original/, never: /Almond|Munch/ }],
  ["hot sauce not garlic", "unsure", { first: /Original Hot Sauce/, never: /Garlic|Gift/ }], ["chocolate no peanuts", "unsure"], ["cookies no butter", "unsure"], ["snickers, almond allergy", "unsure"],
  // How it comes
  ["looking for good steak… maybe ribeye or ny strip, not the frozen kind", undefined, { never: /Frozen/, also: null }], ["ribeye not the frozen kind", /Ribeye Select Chilled/, { never: /Frozen/ }], ["pork butt not the boneless type", /Bone In/, { never: /Boneless/ }], ["chicken thighs not the skinless kind", /Bone-In/, { never: /Skinless/ }], ["brisket no chilled", /Brisket Frozen/, { never: /Chilled/ }],
  ["frozen corn, and ribeye not frozen", undefined, { lines: ["frozen corn", "ribeye"], also: null, never: /Ribeye Frozen/ }], ["pork belly skin on", confirm(/Pork Belly/)], ["chicken thighs skin on bone in", confirm(/Thighs Bone-In/), { never: /Skinless/ }],
  // The page never names what they ruled out as something else in their question
  ["Eggs and rice, no eggs", /Calrose/, { also: null, never: /Eggs/, without: ["eggs"] }], ["lettuce anything but romaine or butter", /Lettuce/, { never: /Romaine|Butter/ }], ["shrimp other than 16/20", /Shrimp/, { never: /16\/20/ }], ["eggs no xl", /Large Eggs/, { never: /XL/ }],
  // Ordinary orders
  ["calrose 50# x10", /1 × 50 lb/], ["we ran out of brisket need chuck roll", /Chuck Roll/, { also: /brisket/, never: /Brisket/ }], ["chicken leg quarters, no Tyson", "unsure", { never: /./, without: ["Tyson"] }], ["mild peppers", "unsure", { first: /Bell Pepper/, never: /Jalapeno|Serrano|Habanero/ }],
  ["2 romaine 1 iceberg 1 cilantro 30ct", undefined, { lines: ["2 romaine", "1 iceberg", "1 cilantro 30ct"], also: null }], ["soy sauce /", /Soy Sauce/], ["2 cs soy sauce / 3 cs ketchup /", undefined, { lines: ["2 cs soy sauce", "3 cs ketchup"] }], ["hasa-hasa", /Hasa Hasa/], ["donne", /Pepper/], ["pugas", /Calrose/], ["hipon", /Shrimp/], ["16/20 EZP", /16\/20 EZP/],
  // Said by no listing, so nothing passes for it
  ["unsweetened drinks", "unsure"], ["unsweetened yogurt", "unsure"], ["zero sugar drinks", /Zero Sugar/], ["grass fed beef", { why: "diet", near: /Beef/ }], ["usda prime ribeye", { why: "confirm", near: /Ribeye Frozen/ }, { never: /Select/ }], ["choice brisket", /Choice/, { never: /Select/ }],
  // One letter dropped, doubled or swapped
  ["rasberries", /Raspberry/], ["whip cream", /Whipping Cream/], ["whipped cream", { why: "confirm", near: /Whipping Cream/ }], ["onoins", /Onion/], ["mandarine oranges", /Mandarin/], ["frozen veg mix", /Mixed Vegetables/], ["prok", /Pork/], ["mago", /Mango/], ["chilli", /Pepper/],
  // Whole milk or 2%, and not the other
  ["whole milk not 2%", confirm(/Homogenized/), { never: /Reduced/ }],
  ["whole milk, no 2%", confirm(/Homogenized/), { never: /Reduced/ }],
  ["2 cs whole milk, no 2%", confirm(/Homogenized/), { never: /Reduced/ }],
  ["whole milk (not 2%)", confirm(/Homogenized/), { never: /Reduced/ }],
  ["whole milk, not the 2% kind", confirm(/Homogenized/), { never: /Reduced/ }],
  ["no 2%, just whole milk", confirm(/Homogenized/), { never: /Reduced/ }],
  ["milk, no 2%", confirm(/Homogenized/), { never: /Reduced/ }],
  ["milk, whole not reduced fat", confirm(/Homogenized/), { never: /Reduced/ }],
  ["whole milk no 2 percent", confirm(/Homogenized/), { never: /Reduced/ }],
  ["milk not whole", confirm(/Reduced Fat/), { never: /Homogenized/ }],
  ["2% milk not whole milk", confirm(/Reduced Fat/), { never: /Homogenized/ }],
  ["eggs, whole milk, no 2%", undefined, { lines: ["eggs", "whole milk"], never: /Reduced/ }],
  // How it shouldn't come, and a name that doesn't say
  ["cheddar, not shredded", /Cheddar Chunk/, { has: confirm(/Extra Sharp Cheddar/) }],
  ["cheddar not shredded please", /Cheddar Chunk/, { has: confirm(/Extra Sharp Cheddar/) }],
  ["2 cs cheddar, not the shredded kind", /Cheddar Chunk/, { has: confirm(/Extra Sharp Cheddar/) }],
  ["cheddar cheese, no shredded", /Cheddar Chunk/, { has: confirm(/Extra Sharp Cheddar/) }],
  ["unshredded cheddar", /Cheddar Chunk/, { has: confirm(/Extra Sharp Cheddar/) }],
  ["cheddar, not sliced", /Cheddar/, { never: /Sliced/ }],
  ["swiss, not sliced", /Swiss Cheese Chunk/, { never: /Sliced/ }],
  ["colby jack not shredded", confirm(/Colby Jack/)],
  ["cheddar (not shredded), 2 cs eggs", undefined, { lines: ["cheddar", "2 cs eggs"] }],
  ["eggs and cheddar, not shredded", undefined, { lines: ["eggs", "cheddar"] }],
  ["pepper jack not shredded", close(/Cheese/), { never: /Bell/ }],
  ["pepper jack", close(/Cheese/), { never: /Bell/ }],
  // Whole orders with small words
  ["we need 10 lb shrimp, dont care about size, no head on", confirm(/Shrimp/), { never: /Head On/ }],
  ["10 lb shrimp, don't care about size, no head on", confirm(/Shrimp/), { never: /Head On/ }],
  ["shrimp any size, no head on", confirm(/Shrimp/), { never: /Head On/ }],
  ["need shrimp 5 cs, size doesnt matter, no heads", confirm(/Shrimp/), { never: /Head On/ }],
  ["we need shrimp, whatever size, headless", confirm(/Shrimp/), { never: /Head On/ }],
  ["2 cs romaine, dont care what brand", /Romaine/],
  ["eggs 3 cs, i dont care about the size", /Eggs/],
  ["skittles, whatever flavor, 2 cs", /Skittles/],
  ["pancit cut pork 2 cs, menudo cut 2 cs, no adobo cut", undefined, { lines: ["pancit cut pork 2 cs", "menudo cut 2 cs"], without: ["adobo cut"] }],
  ["steak cut pork butt 1 cs, bulgogi cut 1 cs, no lechon cut", undefined, { lines: ["steak cut pork butt 1 cs", "bulgogi cut 1 cs"], without: ["lechon cut"] }],
  ["pancit cut and menudo cut, no sinigang cut or adobo cut", undefined, { lines: ["pancit cut", "menudo cut"], without: ["sinigang cut", "adobo cut"] }],
  ["2 cs menudo cut, 3 cs eggs, no adobo cut", undefined, { lines: ["2 cs menudo cut", "3 cs eggs"], without: ["adobo cut"] }],
  ["bulgogi cut 1 cs and pancit cut 1 cs, no adobo cut", undefined, { lines: ["bulgogi cut 1 cs", "pancit cut 1 cs"], without: ["adobo cut"] }],
  ["menudo cut 2 cs no adobo cut please", /Menudo/, { not: /Pancit|Steak|Bulgogi/, without: ["adobo cut"] }],
  ["pancit cut pork 2 cs, no bistek cut", /Pancit/, { not: /Menudo|Steak|Bulgogi/, without: ["bistek cut"] }],
  ["pork butt pancit cut, no menudo cut", /Pancit/, { never: /Menudo/ }],
  ["lettuce mix, whatever you have", confirm(/Lettuce/)],
  ["lettuce mix", confirm(/Lettuce/)],
  ["lettuce mix 3 cs", confirm(/Lettuce/)],
  ["2 cs lettuce mix, whatever you have in stock", confirm(/Lettuce/)],
  ["lettuce mix, no iceberg", confirm(/Lettuce/), { never: /Iceberg/ }],
  ["lettuce, whatever you have", /Lettuce/],
  ["onions, whatever you got", /Onion/],
  ["apples, whatever kind you have", /Apple/],
  // Where the truck goes
  ["does the truck go to Tinian", "topic"],
  ["does the truck go to Rota", "topic"],
  ["does your truck come to Yigo", "topic"],
  ["do your trucks go out to Merizo", "topic"],
  ["will the driver come to Agat", "topic"],
  ["can the truck make it to Inarajan", "topic"],
  ["is the truck going to Tumon tomorrow", "topic"],
  ["does the boat go to Saipan", "topic"],
  ["do the trucks go to Tinian on fridays", "topic"],
  // Who they are, and the drawing beside it
  ["im a private chef need 2 lobster tails and 1 ribeye", undefined, { lines: ["2 lobster tails", "1 ribeye"], cut: /^(?!.*Turkey)/i }],
  ["i'm a private chef need 2 lobster tails and 1 ribeye", undefined, { lines: ["2 lobster tails", "1 ribeye"], cut: /^(?!.*Turkey)/i }],
  ["we are a small hotel looking for lobster tails and brisket", undefined, { lines: ["lobster tails", "brisket"], cut: /^(?!.*Turkey)/i }],
  ["hi im a home cook, i need oxtail and tripe", undefined, { lines: ["oxtail", "tripe"], cut: /^(?!.*Turkey)/i }],
  ["im a private chef at dusit, need 2 duck and 1 lobster tail", undefined, { lines: ["2 duck", "1 lobster tail"], cut: /^(?!.*Turkey)/i }],
  ["i'm a baker need 4 cs eggs, 2 cs whipping cream", undefined, { lines: ["4 cs eggs", "2 cs whipping cream"], cut: /^(?!.*Turkey)/i }],
  ["lobster tails 2, ribeye 1", undefined, { lines: ["lobster tails 2", "ribeye 1"], cut: /^(?!.*Turkey)/i }],
  ["im a caterer, need 3 cs lobster tails", /Lobster Tail/, { cut: /^(?!.*Turkey)/i }],
  ["im the chef at proa. need 4 oxtail", /Oxtail/],
  ["turkey tails and lobster tails", undefined, { lines: ["turkey tails", "lobster tails"] }],
  // More orders, most with a no
  ["2 cs ribeye, 1 cs brisket, no liver this time", undefined, { lines: ["2 cs ribeye", "1 cs brisket"], never: /Liver/ }],
  ["hi its Dana from the Reef, 3 cs romaine 2 cs cilantro no parsley pls", "unsure", { first: /./, lines: ["3 cs romaine", "2 cs cilantro"], never: /Parsley/ }],
  ["no mushrooms on this order. 4 cs iceberg and 2 cs tomatoes", "unsure", { first: /./, lines: ["4 cs iceberg", "2 cs tomatoes"], never: /Mushroom/ }],
  ["pineapple and papaya, no melons", undefined, { lines: ["pineapple", "papaya"], never: /Melon|Cantaloupe/ }],
  ["milk 4 cs and swiss cheese 2 cs, no yogurt", undefined, { lines: ["milk 4 cs", "swiss cheese 2 cs"], never: /Yogurt/ }],
  ["3 cs bok choy, 2 cs napa, no kimchi", undefined, { lines: ["3 cs bok choy", "2 cs napa"], never: /Kimchi/ }],
  ["bananas 5, limes 2, no lemons, no grapefruit", "unsure", { first: /./, lines: ["bananas 5", "limes 2"], never: /Lemon|Grapefruit/ }],
  ["taro 2 cs, sweet potato 2 cs, no yams", undefined, { lines: ["taro 2 cs", "sweet potato 2 cs"], never: /Yam/ }],
  ["2 cs lamb, no goat, 1 cs duck", undefined, { lines: ["2 cs lamb", "1 cs duck"], never: /Goat/ }],
  ["half case avocado, 2 cs mango manila", undefined, { lines: ["half case avocado", "2 cs mango manila"], never: /Skittles/ }],
  ["my usual 3 cs eggs + 1 cs garlic", undefined, { lines: ["3 cs eggs", "1 cs garlic"], never: /Mushroom/ }],
  ["eggs xl 5 cs, not the large", /XL Eggs/, { never: /Large/ }],
  ["chicken wings 5 cs, no drumettes", /Wings/, { never: /Drumette/ }],
  ["pls send oxtail 2 cs. no tripe, no feet", /Oxtail/, { never: /Tripe|Feet/ }],
  ["onions: red yes, white no", /Onion Red/, { never: /White/ }],
  ["ground beef 73%, not the 80", /73%/, { never: /80%/ }],
  ["chocolate chip cookies but no oreos", /Chocolate Chip/, { without: ["oreos"] }],
  ["pork butt bnls 4 cs without the steak cut", /Pork Butt/, { never: /Steak/ }],
  ["calrose 50 lb x 10, no jasmine", /Calrose/, { without: ["jasmine"] }],
  ["rice, no jasmine", /Calrose/, { without: ["jasmine"] }],
  ["rice, no basmati rice", /Calrose/, { without: ["basmati rice"] }],
  ["2 cs snickers 2 cs twix, nothing with coconut", "unsure"],
  ["gum for the store, no sugar free", "unsure"],
  ["frozen berries for smoothies 2 cs", /Frozen Strawberries/],
  ["can i get 6 cs party wings by friday", /Party Wings/],
  ["do you have beef shank for bulalo", /Beef Shank/],
  // A bag of mixed vegetables doesn't say what's in it
  ["mixed vegetables, no peas", "unsure"], ["mixed vegetables, no okra", "unsure"], ["mixed vegetables, no cucumbers", "unsure"], ["italian blend, no peas", "unsure"], ["frozen vegetables, no peas", /Broccoli/, { never: /Peas|Mixed|Blend/ }],
  ["2 cs eggs, 2 cs mixed vegetables, no okra", /./, { never: /Mixed|Okra/, also: /mixed vegetables/ }], ["2 cs corn, no okra", /Corn/, { never: /Okra/ }], ["2 cs ketchup, hold the penuts", "unsure"], ["cookies, hold the penuts", "unsure"], ["greens, no core", /./], ["no more brisket on the order, send 2 cases", "unsure", { never: /Brisket/ }], ["3 cs eggs, no garlic on this order thanks", "unsure", { first: /Eggs/, never: /Garlic/ }],
  // This time's order, both of two things, and an ounce that lost its o
  ["last time eggs, this time also romaine", "doubt"], ["last time 2 cs eggs, this time no eggs", "unsure", { never: /Eggs/ }], ["last week no eggs, this week eggs", /Eggs/], ["you forgot the eggs last time, romaine this time", "doubt"],
  ["besides eggs, we also need 2 cs romaine and 1 cs garlic", undefined, { lines: ["eggs", "2 cs romaine", "1 cs garlic"], without: [] }], ["besides ribeye, what steaks do you have", /Striploin/, { never: /Ribeye/ }], ["besides romaine what lettuce do you have?", /Lettuce/, { never: /Romaine/ }], ["besides eggs what do you have", null],
  ["5 cs prime 20z", size(/PRIME/)], ["hot sauce 3.4z", /3.4 oz/], ["lucerne strawberry ice cream", close(/Lucerne .*Ice Cream/), { never: /Baskin/ }], ["prime ribeye", confirm(/Ribeye/)], ["skittles and lime", undefined, { lines: ["skittles", "lime"] }],
  ["ribeye if not frozen", /Chilled/, { never: /Frozen/ }], ["shrimp if not cooked", /Shrimp/, { never: /Cooked/ }], ["Skittles peach, 1 cs romaine", undefined, { lines: ["Skittles peach", "1 cs romaine"] }],
  // Other than, later, and what a size or a flavor goes with
  ["other lettuce than romaine", /Lettuce/, { never: /Romaine/ }], ["any other candy than skittles", /3 Musketeers/, { never: /Skittles/ }], ["another steak than ribeye", /Striploin/, { never: /Ribeye/ }], ["anything but sour skittles", /Skittles/, { never: /Sour/ }], ["anything but mango okf", "unsure", { first: /OKF/, never: /Mango/ }],
  ["2 cs eggs, pay next week", "unsure"], ["2 cs romaine, deliver next week", /Romaine/], ["mango okf in cans", close(/OKF/)], ["snickers or twix in 20oz", undefined, { lines: ["snickers", "twix in 20oz"] }], ["whipping cream no quart cartons", "unsure"], ["cream cheese, no quart cartons", /Cream Cheese/], ["half gallon vanilla ice cream", size(/Vanilla/)], ["[x] romaine [ ] iceberg", "unsure"],
  // Swaps, every way round, one kind of a thing, one thing by two names, and a no for the whole list
  ["swap romaine in for the iceberg", /Romaine/, { never: /Iceberg/ }], ["swap in romaine for iceberg", /Romaine/, { never: /Iceberg/ }], ["sub in romaine for iceberg", /Romaine/, { never: /Iceberg/ }],
  ["pls swap 2 cs romaine in for the iceberg", /Romaine/, { never: /Iceberg/ }], ["substitute iceberg with romaine", /Romaine/, { never: /Iceberg/ }], ["sub iceberg w/ romaine", /Romaine/, { never: /Iceberg/ }],
  ["substitute romaine for iceberg", /Romaine/, { never: /Iceberg/ }], ["sub 2 cs romaine for the iceberg please", /Romaine/, { never: /Iceberg/ }], ["trade iceberg for romaine", /Romaine/, { never: /Iceberg/ }],
  ["not iceberg but romaine", /Romaine/, { never: /Iceberg/ }], ["we want not iceberg but romaine", /Romaine/, { never: /Iceberg/ }], ["2 cs iceberg, scratch the iceberg, get romaine instead", /Romaine/, { never: /Iceberg/ }],
  ["2 cs iceberg, scratch that, get romaine instead", /Romaine/, { never: /Iceberg/ }], ["already have iceberg. looking for romaine", /Romaine/, { never: /Iceberg/ }], ["iceberg is a no this week, 3 cs romaine", /Romaine/, { never: /Iceberg/ }],
  ["iceberg not today, 2 cs romaine", /Romaine/, { never: /Iceberg/ }], ["returning 2 cs iceberg, need romaine", /Romaine/, { never: /Iceberg/ }], ["why is there no romaine", /Romaine/, { never: /Iceberg/ }],
  ["how come no romaine", /Romaine/, { never: /Iceberg/ }], ["you have no romaine?", /Romaine/, { never: /Iceberg/ }], ["you dont have romaine?", /Romaine/, { never: /Iceberg/ }],
  ["2 cs eggs, swap in romaine for the iceberg", undefined, { lines: ["2 cs eggs", "romaine"], never: /Iceberg/ }], ["swap 2 cs romaine in for the iceberg please, 3 cs tomatoes", undefined, { lines: ["2 cs romaine", "3 cs tomatoes"], never: /Iceberg/ }], ["swap in romaine for iceberg and garlic for onions", "unsure"],
  ["don't swap romaine for iceberg", "unsure"], ["dont sub iceberg with romaine", "unsure"], ["86 list: iceberg, romaine", "unsure"],
  ["86 list: cucumbers, romaine", "unsure"], ["banned items: iceberg", "unsure"], ["not this week: iceberg, 2 cs romaine", "unsure"],
  ["no shrimp, just prawns", "unsure"], ["no eggs, just chada", "unsure"], ["no shoyu, just soy sauce", "unsure"],
  ["no buns, just hot dog buns", "unsure"], ["no beef, just ground beef", /Ground Beef/, { not: /Brisket|Ribeye/, without: [] }], ["no lettuce, just romaine", /Romaine/, { never: /Iceberg|Leaf|Butter/, without: [] }],
  ["no onions, just red onions", /Onion Red/, { never: /White|Yellow|Green/, without: [] }], ["no pork, just pork belly", /Pork Belly/, { never: /Pepper|Butt/, without: [] }], ["brisket and ribeye all non frozen", undefined, { lines: ["brisket", "ribeye"], never: /Frozen/ }],
  ["shrimp, brisket and ribeye all non frozen", undefined, { lines: ["shrimp", "brisket", "ribeye"], never: /Frozen/ }], ["brisket, ribeye (no frozen)", undefined, { lines: ["brisket", "ribeye"], never: /Frozen/ }], ["last time we got frozen ribeye, this time chilled", /Ribeye.*Chilled/, { never: /Frozen/ }],
  ["last week 2 cs red onions, this week yellow", /Onion Yellow/, { never: /Red/ }], ["romaine, skip the fries", /Romaine/, { without: ["fries"] }], ["2 cs romaine. 3 cs eggs. leave out the fries", undefined, { without: ["fries"] }],
  ["romaine, cancel the order", "unsure"], ["iceberg please, don't be late", /Iceberg/], ["romaine fresh, never frozen", /Romaine/],
  ["need sum romaine n eggs 4 da weekend", undefined, { several: true }], ["not sure but romaine maybe", "doubt"],
  // What it comes in, and a size written three ways
  ["ice cream, no coffee", /Ice Cream|Baskin|Bar/, { never: /Jamocha/ }], ["omit the cilantro from my order: limes, cilantro, garlic", "unsure"], ["pork no fat", /Pork/, { never: /Ruffle Fat/ }], ["juicy drop pops", /Juicy Drop Pops/],
  ["drinks no cans", /./, { going: /Ask us how this comes packed/ }], ["2\u00bd lb wings", /2.5 lb/], ["2 1/2 lb wings", /2.5 lb/], ["any drinks that aren't caffeinated?", "unsure"], ["drinks, not caffeinated", "unsure"],
  // What they want, whatever they say about the other one
  ["all out of space for iceberg so only romaine", /Romaine/, { never: /Iceberg/ }], ["my other guy brings the iceberg, i need romaine", /Romaine/, { never: /Iceberg/ }], ["romaine (x iceberg)", /Romaine/, { never: /Iceberg/ }],
  ["iceberg no, romaine", /Romaine/, { never: /Iceberg/ }], ["send romaine, NOT the iceberg ones, those are too big", /Romaine/, { never: /Iceberg/ }], ["romaine for the wedding, none of that iceberg", /Romaine/, { never: /Iceberg/ }],
  ["dont cancel the romaine", /Romaine/, { never: /Iceberg/ }], ["just 2 dozen shrimp for now please", /Shrimp/, { over: false, never: /Brisket/ }], ["is shrimp on the shelf today", /Shrimp/, { over: false, never: /Brisket/ }],
  ["i dont want brisket, what about shrimp", /Shrimp/, { over: false, never: /Brisket/ }], ["we dont have any more shrimp can we get 3 cases", /Shrimp/, { over: false, never: /Brisket/ }], ["brisket no, shrimp", /Shrimp/, { over: false, never: /Brisket/ }],
  ["we ordered brisket by mistake, wanted shrimp", /Shrimp/, { over: false, never: /Brisket/ }], ["last guy sent brisket, we need shrimp not that", /Shrimp/, { over: false, never: /Brisket/ }], ["instead of iceberg what lettuce do you recommend", /Lettuce/, { never: /Iceberg/ }],
  ["skittles no sour 2.17 oz", /2.17 oz/, { never: /Sour/ }], ["shrimp no brisket 28 oz", { why: "size", near: /Shrimp/ }], ["lettuce no romaine or anything with iceberg", /Lettuce/, { never: /Romaine|Iceberg/ }],
  ["romaine - 2, iceberg - 0, eggs - 3", undefined, { lines: ["2 cs romaine", "3 cs eggs"], never: /Iceberg/ }], ["wings no tyson and shrimp no head on", undefined, { lines: ["wings", "shrimp"], never: /Tyson|Head On/ }], ["no candy, just skittles", /Skittles/, { without: [] }],
  ["romaine, allergic to nuts", "unsure"],
  // How lean it is, however it's written
  ...["ground beef, 80 percent only", "ground beef 80 percent only", "ground beef, 80% only", "80 pct ground beef", "eighty percent ground beef", "ground beef eighty percent lean", "80 percent lean ground beef", "ground beef not 73 percent", "ground beef 20% fat"].map((typed) => [typed, /80%/, { never: /73%/, also: null }]),
  ["ground beef 80/20 only", confirm(/80%/), { never: /73%/ }], ["2 percent milk", confirm(/Reduced Fat Milk/)],
  // A correction keeps the part they want
  ["skip the 50 lb rice, I need the 15 lb bag", /1 × 15 lb/, { never: /50 lb/ }], ["no 50 lb rice, just the 15 lb bag", /1 × 15 lb/, { never: /50 lb/ }],
  ...["please don't include chicken thighs, just wings", "chicken thighs and wings, no thighs", "no chicken thighs, just wings", "wings, no chicken thighs"].map((typed) => [typed, /Wings/, { never: /Thigh|Breast|Drumsticks/, also: null }]),
  ["skip the romaine, I need iceberg", /Iceberg/, { never: /Romaine/ }], ["skip the ribeye, I need brisket", /Brisket/, { never: /Ribeye/ }],
  ["mackerel but not salay batang", /Salay Ginto/, { never: /Batang/ }], ["parrotfish or rabbit fish", /Parrot/, { lines: ["parrotfish", "rabbit fish"] }],
  // A heading is the whole thing they asked for
  ...["", "I need ", "Can I get a price on "].map((lead) => [`${lead}2 cases of chicken thighs and a 50 lb bag of rice`, /Thigh/, { also: null, lines: ["2 cases of chicken thighs", "a 50 lb bag of rice"] }]),
  ["red, green, yellow bell pepper", /Bell Pepper Red/, { lines: ["red bell pepper", "green bell pepper", "yellow bell pepper"] }], ["1 case each red, green, yellow bell pepper", /Bell Pepper Red/, { lines: ["red bell pepper", "green bell pepper", "yellow bell pepper"] }],
  ["tim tam dark, original, white", /Tim Tam Dark/, { lines: ["tim tam dark", "tim tam original", "tim tam white"] }], ["bell pepper no red and green", /Bell Pepper/, { never: /Red|Green/ }],
  // Where it's from isn't printed
  ...["chips not korean", "chips no korean", "ice cream not korean", "ice cream without korean", "drinks not korean", "chips not japanese", "cookies not filipino", "snacks but nothing from korea", "avocado not mexican", "2 cs eggs, chips not korean"].map((typed) => [typed, "unsure"]),
  ["cabbage no chinese", /Cabbage/, { never: /Chinese/ }], ["korean chips", /Korean/],
  ["corn beef", /Corned/, { not: /Corn on/ }], ["corn beef brisket", /Corned/, { never: /Corn on|Cut Corn/ }],
  ["we're out of russets, need 10 cases 70ct", /Russet \[70/, { not: /Butt|Duck/ }], ["10 cases 70ct", /Russet \[70/, { never: /Butt|Duck/ }],
  ["romaine, iceberg, no spring mix", /Romaine/, { lines: ["romaine", "iceberg"], without: ["spring mix"] }],
  ["halo halo", null], ["halo-halo", null], ["wat price", "topic"], ["u guys got tim tams original 24ct n wat price", /Tim Tam Original/, { never: /Watermelon|Watercress/, also: null }],
  // A no in the middle ends at its comma. One thing after it is the next line of the order.
  ["Pork butt, no pork belly, chicken thighs", undefined, { lines: ["Pork butt", "chicken thighs"], without: ["pork belly"], several: true, never: /Belly/ }],
  ["Chicken wings, no thighs, eggs", undefined, { lines: ["Chicken wings", "eggs"], without: ["thighs"], several: true, never: /Thigh/ }],
  ["2 cs romaine but no iceberg, tomatoes. Deliver friday", undefined, { lines: ["2 cs romaine", "tomatoes"], without: ["iceberg"], several: true }],
  ["wings, no thighs, rice and eggs are fine", undefined, { lines: ["wings", "rice", "eggs"], without: ["thighs"] }],
  ["Chicken wings, no thighs, rice and 2 cases eggs", undefined, { lines: ["Chicken wings", "rice", "2 cases eggs"] }], ["Chicken wings, no thighs, rice and eggs too", undefined, { lines: ["Chicken wings", "rice", "eggs"] }],
  ["Chicken wings, no thighs, also rice and eggs", undefined, { lines: ["Chicken wings", "rice", "eggs"] }], ["Chicken wings, no thighs, plus rice and eggs", undefined, { lines: ["Chicken wings", "rice", "eggs"] }],
  // More than one can be read two ways, so it's asked.
  ["Chicken wings, skip thighs, rice and eggs", /Wings/, { asks: ["rice + eggs"], several: true, never: /Rice|Eggs|Thigh/ }],
  ["Chicken wings, skip thighs, rice and eggs", undefined, { answers: "y", lines: ["Chicken wings", "rice", "eggs"], several: true, never: /Thigh/ }],
  ["Chicken wings, skip thighs, rice and eggs", "unsure", { answers: "n", first: /Wings/, several: true, never: /Rice|Eggs|Thigh/ }],
  ["Chicken wings, no thighs, rice, eggs", undefined, { lines: ["Chicken wings", "rice", "eggs"], without: ["thighs"], never: /Thigh/ }], ["Chicken wings, no thighs, rice or eggs", /Wings/, { never: /Rice|Eggs|Thigh/ }],
  ["wings, skip the thighs, eggs, no brisket, milk and butter", undefined, { asks: ["milk + butter"], lines: ["wings", "eggs"], never: /Milk|Butter|Brisket|Thigh/ }],
  ["bell pepper, no red, green and yellow", /Orange/, { asks: ["green + yellow"], never: /Red|Green|Yellow/ }],
  // Both are the same kind as what comes first, so one may be off with the other.
  ["Fruit, no apples, bananas", "unsure", { asks: ["bananas"], first: /./, never: /Apple|Banana/ }], ["Fruit, no apples, bananas", undefined, { answers: "n", never: /Apple|Banana/ }],
  ["beef, no ribeye, striploin", /Beef/, { asks: ["striploin"], never: /Ribeye|Striploin/ }], ["snacks, no peanuts, milk", "unsure", { asks: ["milk"] }],
  ["wings, hard pass on thighs", /Wings/, { never: /Thigh|Hard/ }], ["chips no cream", "unsure", { first: /Chips/, never: /Cream/ }], ["cookies no cream", "unsure", { first: /./, never: /Cream/ }],
  ["cookies no salt", "unsure"], ["sauce no soy", "unsure"], ["shrimp no philippines", "unsure"],
  // Portion packs go by many names, and none of them is on the list.
  ...["not the little packets", "no packets", "not packets", "no individual packets", "no sachets", ", no single serve", "not portion packs"].flatMap((no) => [
    [`ketchup ${no}`, "unsure", { without: ["single-serve packets"] }], [`mayo ${no}`, /2\.6 kg/, { never: /PC /, without: ["single-serve packets"] }], [`italian dressing ${no}`, /4 × 3 L/, { never: /PC / }],
  ]),
  ["big mayo not the little packets", /2\.6 kg/, { never: /PC / }],
  ["onions but no red ones, garlic, ginger", undefined, { lines: ["onions", "garlic", "ginger"], never: /Red/ }], ["tomatoes but no cherry ones, romaine", undefined, { lines: ["tomatoes", "romaine"], never: /Cherry/ }],
  ["milk but not oat, eggs, butter", "unsure", { first: /Milk/, lines: ["milk", "eggs"], never: /Oat/ }], ["onions, garlic, no red onions, ginger", undefined, { lines: ["onions", "garlic", "ginger"] }],
  ["ketchup, mayo, soy sauce, no hot sauce", undefined, { lines: ["ketchup", "mayo", "soy sauce"], never: /Denanche/ }], ["sauce, no hot sauce", /Soy Sauce/, { never: /Denanche/ }],
  ["eggs, milk, no oat milk", undefined, { lines: ["eggs", "milk"], never: /Oat/ }], ["beef patties, american cheese, no mustard", "unsure", { first: /./, lines: ["beef patties", "american cheese"] }],
  ["party for 100 ppl need chicken leg quarters tyson", /Tyson Chicken Leg Quarters/, { never: /Wings/ }], ["party for 100 ppl need chicken leg quarters tyson, not wayne farms", /Tyson Chicken Leg Quarters/, { never: /Wings|Wayne/ }],
  ["party for 50, pork spareribs and rice", undefined, { lines: ["pork spareribs", "rice"], never: /Party/ }], ["party wings", /Party Wings/],
  ["bbq saturday need short ribs spareribs chicken no wings", /Short Ribs/, { never: /Wings|Drumette/ }],
  ["waffles no chocolate chip", "unsure", { first: /Buttermilk/, never: /Chocolate/ }], ["prime hydration no orange", "unsure", { first: /UFC/, never: /Orange/ }], ["snikers king size not almond", "unsure", { first: /King Size/, never: /Almond/ }],
  ["baskin robbins no mint", "unsure", { first: /Cookie Monster/, never: /Mint/ }], ["arnotts not chocolate", "unsure", { first: /Butternut/, never: /Choc/ }],
  ["potatoes 70 or 90 ct not 50", /70 ct/, { over: false, never: /50|Red|Sweet/ }], ["shrimp 16/20 or 21/25", /16\/20/, { never: /13\/15|8\/12/ }], ["salmon belly, not frozen", null], ["salmon belly", null], ["eggs, salmon belly", /Eggs/, { also: /salmon belly/, never: /Pork/ }],
  // Why they don't want it isn't part of the order, and short ways of saying it read the same.
  ["wings, no thighs, our customers hate them, eggs", undefined, { lines: ["wings", "eggs"], never: /Thigh/ }], ["wings, no thighs because of the price", /Wings/, { also: null, never: /Thigh/ }],
  ["eggs, no hoagie rolls", /Eggs/], ["wings without breading and a case of eggs", undefined, { lines: ["wings", "a case of eggs"] }], ["is there no more eggs?", /Eggs/], ["skittles !sour", /Skittles/, { never: /Sour/ }],
  ["eggs x, romaine 2 cs", "unsure", { first: /Romaine/, never: /Eggs/ }], ["no need eggs, romaine lang", "unsure", { first: /Romaine/, never: /Eggs/ }],
  // One size, color, flavor or kind after a no may be off with it.
  ["rice, no 50 lb, 15 lb", /Calrose/, { asks: ["15 lb"], never: /15 lb|50 lb/ }], ["rice, no 50 lb, 15 lb", /15 lb/, { answers: "y", never: /50 lb/ }], ["snickers, no king size, original", /Snickers/, { asks: ["original"], never: /King|Original/ }],
  ["hot sauce, no garlic, calamansi", "unsure", { asks: ["calamansi"], first: /Original/, never: /Garlic|Calamansi/ }], ["bell pepper, no red, green", /Bell Pepper/, { asks: ["green"], never: /Red|Green/ }],
];

/** [typed, item picked (or null for the general Ask), rows after Item and Pack, the question offered, or in the box when nothing is typed]. */
const FISH = "Order rule: 1 week ahead, 25 lb or more, can be mixed";
const [PACKED, LOOSE, HOW_SOON, SOURCE] = ["Is this available, and what’s the case price?", "Is this available, how is it packed, and what’s the price?", "How soon can you get this, and what’s the price per pound?", "Can you get this, and what’s the price?"];
export const MESSAGES = [
  // Nothing typed: a plain question of ours
  ["", /XL Eggs/, "", PACKED], ["", /^Sukarne Beef Ribeye/, "", LOOSE], ["", /^Galunggong/, FISH, HOW_SOON],
  // Anything typed, down to an item's own name: that's the question
  ["ribeye", /^Sukarne Beef Ribeye/, "", LOOSE], ["Cal Sunshine XL Eggs", /XL Eggs/, "", PACKED], ["do you have eggs?", /XL Eggs/, "", PACKED], ["1 case of eggs please", /XL Eggs/, "", PACKED], ["C2O 12 x 1L", /C2O.*1 L/, "", "Can you confirm which one this is, and what’s the case price?"],
  ["banana 40#", /Dole/, "", PACKED], ["50 lb calrose rice", /1 × 50 lb/, "", PACKED], ["5 cases of romaine", /^Lettuce Romaine$/, "", LOOSE], ["40 lbs of ribeye", /^Sukarne Beef Ribeye/, "", LOOSE], ["25 lb of galunggong", /^Galunggong/, FISH, HOW_SOON],
  ["2 cases of chicken wings and 3 cases of rice", /Party Wings IQF ED/, "", PACKED], ["2 cases of chicken wings and 3 cases of rice", /1 × 50 lb/, "", PACKED], ["ribs without bones", /Spareribs/, "", LOOSE],
  ["Milk-Bone", null, "Brand: Milk-Bone", "Which Milk-Bone items can I get, and in what case sizes?"], ["Milk-Bone for Friday", null, "Brand: Milk-Bone", "Which Milk-Bone items can I get, and in what case sizes?"],
  // The words under these two and the wrapper in the picture don't agree
  ["", /Peanut Butter Single \[48/, "", "Can you confirm which one this is, and what’s the case price?"], ["coconut water pulp", /Coconut Water Pulp \[12 × 1 L/, "", "Can you confirm which one this is, and what’s the case price?"],
  ["bangus", null, "", SOURCE], ["halal chicken", null, "", SOURCE], ["do you deliver to saipan", null, "", SOURCE],
];

/** The cutting form, on its own or opened from a search: [what, link or null, kind, what they change, rows, question]. */
const from = (typed, item, name) => ({ typed, item, name });
export const CUTS = [
  ["nothing picked", null, "meat", {}, "Cut to order: Meat", "What would you suggest, and what’s the price per pound?"],
  ["only an item", null, "meat", { item: "Beef brisket" }, "Cut to order: Beef brisket", "Can you do this, and what’s the price per pound?"],
  ["a blend", null, "meat", { item: "Ground beef", ways: ["grind"], tells: { grind: "chuck and brisket, 80/20" }, size: "5 lb packs" }, "Cut to order: Ground beef / To prepare: Ground or a custom blend / For the blend: chuck and brisket, 80/20 / To size: 5 lb packs", "Can you do this, and what’s the price per pound?"],
  ["a blend, then not", null, "meat", { item: "Ground beef", ways: ["repack"], tells: { grind: "chuck and brisket" } }, "Cut to order: Ground beef / To prepare: Repacked", "Can you do this, and what’s the price per pound?"],
  ["three ways", null, "meat", { item: "Pork loin, boneless", ways: ["slice", "repack", "label"] }, "Cut to order: Pork loin, boneless / To prepare: Sliced, repacked, under our label", "Can you do this, and what’s the price per pound?"],
  ["a specialty cut", null, "meat", { item: "Pork loin, boneless", ways: ["special"], tells: { special: "tied for roasting" } }, "Cut to order: Pork loin, boneless / To prepare: Tied for roasting", "Can you do this, and what’s the price per pound?"],
  ["trimmed, and another cut", null, "vegetables", { item: "Asparagus", ways: ["trim", "other"], tells: { other: "Thin slices for salads" } }, "Cut to order: Asparagus / To prepare: Trimmed, thin slices for salads", "Can you do this, and what’s the price?"],
  ["bags with no weight", null, "vegetables", { item: "Asparagus", ways: ["trim"], much: "16 bags a week" }, "Cut to order: Asparagus / To prepare: Trimmed / To order: 16 bags a week", "Can you do this, and what’s the price?"],
  // From a search: what they tapped, and their words in the question
  ["a kind of vegetable", from("shredded lettuce for saturday"), "vegetables", {}, "Cut to order: Vegetables", "shredded lettuce for saturday"],
  ["a weight", from("40 lbs of ribeye", /Ribeye/), "meat", { ways: ["portion"] }, "Cut to order: Sukarne Beef Ribeye Frozen / To prepare: Portioned", "40 lbs of ribeye"],
  ["a size and a day", from("ribeye 10 oz for friday", /Ribeye/), "meat", {}, "Cut to order: Sukarne Beef Ribeye Frozen", "ribeye 10 oz for friday"],
  ["two weights", from("sliced pork belly 1/4 inch, 30 lb for Friday"), "meat", {}, "Cut to order: Pork belly", "sliced pork belly 1/4 inch, 30 lb for Friday"],
  ["a share of an amount", from("sliced red onions 1/8 inch, 20 lb weekly"), "vegetables", {}, "Cut to order: Onions, red", "sliced red onions 1/8 inch, 20 lb weekly"],
  ["a day like a size", from("beef short ribs 30 lb for December 31", /Center Cut/), "meat", {}, "Cut to order: Beef Short Ribs (Center Cut)", "beef short ribs 30 lb for December 31"],
  ["two things", from("2 cs iceberg, 1 cs green onion chopped", null, "Green onion"), "vegetables", {}, "Cut to order: Green onion", "2 cs iceberg, 1 cs green onion chopped"],
  ["a dish", from("sliced beef for bulgogi"), "meat", {}, "Cut to order: Meat", "sliced beef for bulgogi"],
  ["a sentence", from("Can you dice 15 lb of yellow onions for Monday?"), "vegetables", {}, "Cut to order: Onions, yellow", "Can you dice 15 lb of yellow onions for Monday?"],
  ["only its name", from("ribeye", /Ribeye/), "meat", {}, "Cut to order: Sukarne Beef Ribeye Frozen", "ribeye"],
  // The grade and the pack come along, and go when they start with something else
  ["a grade", from("asparagus", /Asparagus Medium/), "vegetables", {}, "Cut to order: Asparagus Medium", "asparagus"], ["the other grade", from("asparagus", /Asparagus Large/), "vegetables", {}, "Cut to order: Asparagus Large", "asparagus"],
  ["a pack", from("party wings", /Party Wings IQF EE/), "meat", {}, "Cut to order: Party Wings IQF EE / Listed pack: 12 × 3 lb", "party wings"], ["another start", from("party wings", /Party Wings IQF EE/), "meat", { item: "Drumette" }, "Cut to order: Drumette", "party wings"],
];

/**
 * What the question box says about the row or the cut they picked, and whether the sheet asks before the message is made.
 * [name and pack, or the cut, what they typed, whether it asks]
 */
const RICE = ["8 × 5 lb", "1 × 15 lb", "4 × 10 lb", "1 × 50 lb"];
export const PICKED = [
  ...RICE.flatMap((pack) => [
    [["Diamond G Calrose Rice", pack], "Just the 15 lb bag, no 50 lb please", pack !== "1 × 15 lb"], [["Diamond G Calrose Rice", pack], "Can I get the 50 lb bag?", pack !== "1 × 50 lb"],
    [["Diamond G Calrose Rice", pack], "I need 50 lb a week", false], [["Diamond G Calrose Rice", pack], "How much for 3 cases?", false], [["Diamond G Calrose Rice", pack], "not this one", true],
  ]),
  [["Diamond G Calrose Rice", "1 × 50 lb"], "swap the 50 lb for the 15 lb", true], [["Diamond G Calrose Rice", "1 × 50 lb"], "the 50 lb is too big", true], [["Diamond G Calrose Rice", "1 × 50 lb"], "also the 15 lb", true],
  ...["Make that 15 lb instead.", "Make that 15 lb instead, we have plenty of the 50 lb bags", "15 lb please, we have plenty of the 50 lb", "Is the 50 lb bag cheaper than the 15 lb?"].map((typed) => [["Diamond G Calrose Rice", "1 × 50 lb"], typed, true]),
  ...["need the 50 lb, 15 lb is too small", "50 lb bag please, 15 lb isn’t enough", "no rush on the 50 lb bag"].map((typed) => [["Diamond G Calrose Rice", "1 × 50 lb"], typed, false]),
  ...["I changed my mind, no ribeye. I need brisket instead", "make that brisket", "actually chuck roll", "no beef, just pork belly"].map((typed) => ["Beef ribeye", typed, true]),
  ...["Can you do this, and what’s the price per pound?", "1 inch steaks, bone in, tied", "trim the fat, leave the bone", "vacuum pack them in 5 lb bags", "sliced thin for bulgogi", "no bone", "no fat", "fresh not frozen", "40 lb a week", "2 cases rib-eye for Friday", "marinated in garlic"].map((typed) => ["Beef ribeye", typed, false]),
  [["Mars Masterfoods PC Tomato Ketchup", "100 × 14 g"], "not the little packets", true], [["Mars Masterfoods PC Tomato Ketchup", "100 × 14 g"], "how many packets in a case?", false],
  ["Lettuce, romaine", "no romaine, green cabbage instead", true], ["Lettuce, romaine", "chopped 1 inch for salads", false], ["Pork belly", "skin on, 1 inch cubes for adobo", false],
];
