/**
 * What buyers type, and what has to come back. Run by try-searches.mjs.
 * [typed, first result, extra]
 *   first result: a pattern for the first item listed. null: nothing comes up. "brand": PDC names it, with no items. "topic": a question for the office.
 *   "unsure": an allergy, a diet or a food to leave out. Or { why, near }: nothing counts, and what's near sits under that heading.
 *   extra: a pattern for the cutting link, or { not, cut, has }: what may not be counted, the link, and a heading that has to be there too.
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
  ["chopped romaine", /Romaine/, /romaine.*how=chop/], ["shredded cabbage", /Cabbage/, /how=other&tell=shredded/], ["sliced onions", /Onion/, /how=other&tell=sliced/], ["diced onion", /Onion/, /how=other&tell=diced/],
  ["shredded lettuce", /Lettuce/, /how=other&tell=shredded/], ["trimmed romaine", /Romaine/, /how=trim/], ["precut carrots", /Carrots/, /how=chop/], ["peeled and diced potatoes", /Potato/, /how=other&tell=peeled, diced/],
  ["peeled garlic", /^Garlic/, /how=other&tell=peeled/], ["peeled potatoes", /Potato/, /how=other&tell=peeled/], ["sliced mushrooms", /Mushroom/, /how=other&tell=sliced/], ["diced tomatoes", /Tomato/, /how=other&tell=diced/],
  ["diced jalapenos", /Jalapeno/, /how=other&tell=diced/], ["cole slaw", /Cabbage/, /how=other&tell=shredded/], ["cubed beef", /Beef/, /how=dice/], ["ground chuck", /Chuck/, /how=grind/], ["burger blend", /Ground Beef/, /how=grind/],
  ["ground beef 80/20", confirm(/80%/)], ["diced chicken", /Diced/, /breast/], ["ribeye", /Ribeye/, /ribeye/], ["romaine", /Romaine/, /romaine/], ["duck", /Duck/, /Duck/], ["chicken breast", /Chicken Breast/, /breast/],
  ["pork loin", /Pork Loin/, /loin/], ["pork shoulder", confirm(/Pork Butt/), /butt/], ["kalbi", confirm(/Short Ribs/), /item=Beef short ribs&for=kalbi$/], ["steak", /Ribeye|Striploin/], ["sliced turkey", close(/Turkey/)],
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
  ["ribeye 10 oz", size(/Ribeye/), /item=Beef ribeye&size=10 oz$/], ["whiskas", null], ["tuna steaks", close(/Tuna Loin/)], ["peanut m&ms", /Peanut Candy/],
  ["sliced ham", close(/Chopped Ham/)], ["beef tenderloin", null], ["prime 500 ml", /PRIME/], ["8/12 shrimp head on", /8\/12 \(Head On\)/], ["mackerel", /Mackerel/], ["orange soda", null], ["gummy bears", close(/Gumm/)],
  ["snapper", null], ["red snapper", null], ["pig feet", /Pork Fresh Feet/], ["sweet corn", /Corn on the Cob/, { not: /Turtle/ }], ["sugar free gum", /SF Gum/], ["coconut milk", null], ["iceburg lettuce", /Iceberg/],
  ["lettuce 24 ct", size(/Lettuce/)], ["10 lb rice", /4 × 10 lb/], ["frozen peas", /Green Peas/],
  // What they rule out is never the answer, and an everyday word is never a slip for an item
  ["chicken, no tyson", /Chicken/, { not: /Tyson/ }], ["strawberries but not driscolls", /Strawberr/, { not: /^Driscolls/ }], ["ice cream no baskin robbins", /Lucerne/, { not: /Baskin/ }], ["chips except orion", /Heartland/, { not: /Orion/ }],
  ["gum, not eclipse", /Gum/, { not: /Eclipse/ }], ["tyson chicken but no feet", /Tyson/, { not: /Feet/ }], ["romaine not sure how many", /Romaine/], ["minutes", null], ["could", null], ["tongue", null], ["servings", null], ["a couple of cases", null],
  ["hindi baboy", "unsure"], ["muslim friendly", "unsure"],
  // Sixty written before the site had answered any of them
  ["you guys got any brisket left? need 3 for a party saturday", /Brisket/], ["2 bxs lemons", /^Lemon/], ["one pallet of coconut water for the hotel", /Coconut Water/],
  ["6 cases oj, thursday am", /Orange Juice/], ["price on snickers", /Snickers/], ["snickers 36ct", /Snickers/], ["what flavors of ice cream do you have", /Ice Cream|Baskin|Lucerne/],
  ["pork belly skin on", confirm(/Pork Belly/)], ["pork belly for lechon", /Pork Belly/], ["lechon", null], ["thin cut ribeye for bulgogi", confirm(/Ribeye/)], ["pork chops", /Pork Chop/],
  ["boneless chicken thigh 10 cs", /Thighs Boneless/], ["frozen shrimp 5 lb bag", confirm(/Shrimp/)], ["do you have organic bananas", diet(/Bananas/)],
  ["is your ground beef fresh or frozen", confirm(/Ground Beef/)], ["where does your beef come from", null], ["tomatoes roma 25 lb", size(/Roma/)], ["cherry tomatos", /Tomato Cherry/],
  ["avocados 48 ct", size(/Avocado/)], ["mangoes and papayas", /Mango/], ["papaya", /Papaya/], ["pineapple", /Pineapple/], ["pineaple", /Pineapple/], ["cilantro", /Cilantro/],
  ["parsley and cilantro", /Parsley|Cilantro/], ["kale 1 case weekly tuesdays", /Kale/], ["spring mix", null], ["baby carrots", confirm(/Carrots/)], ["hawaiian rolls", /King's Hawaiian/],
  ["kings hawaiian buns for sliders 10 cases by the 4th of july", /King's Hawaiian/], ["cream cheese", /Cream Cheese/], ["mozzarella", /String Cheese/], ["string cheese", /String/], ["gum", /Gum/],
  ["m and ms", /M&M/], ["whats in the bagels", /Bagels/], ["contains peanuts?", "unsure"], ["my son is allergic to shellfish", "unsure"], ["pork free", "unsure"], ["no pork no lard", "unsure"],
  ["keto snacks", "unsure"], ["can i pick up my order today", "topic"], ["phone number", "topic"], ["open sunday?", "topic"], ["are you hiring", "topic"], ["do you take credit cards", null],
  ["can i come look at the warehouse", null], ["mahimahi fillet 12kg", /Mahi/], ["10 kilos parrotfish", /Parrot/], ["tilapia", /Tilapia/], ["bistek", dish(/./)], ["tinola", dish(/./)],
  ["chicken kelaguen", dish(/Chicken/)], ["red rice", close(/Calrose/)], ["ube ice cream", close(/Ice Cream|Baskin|Lucerne/)], ["4 cases lettuce 2 cases tomato 1 case onion", /Lettuce|Tomato|Onion/],
  ["eggs xl 30 doz x 4", /XL Eggs/], ["beef short ribs flanken cut 1/2 inch", confirm(/Short Ribs/)], ["ground pork 90 lean", confirm(/Ground Pork/)],
];

/** [typed, item picked (or null for the general Ask), rows after Item and Pack, message]. */
const whole = (typed, pick, says = "") => [typed, pick, says, typed];
const FISH = "Order rule: 1 week ahead, 25 lb or more, can be mixed";
export const MESSAGES = [
  // Only an item, or an item and one plain amount
  ["ribeye", /^Sukarne Beef Ribeye/, "", "Is this available, how is it packed, and what’s the price?"],
  ["do you have eggs?", /XL Eggs/, "", "Is this available, and what’s the case price?"],
  ["galunggong", /^Galunggong/, FISH, "How soon can you get this, and what’s the price per pound?"],
  ["5 cases of romaine", /^Lettuce Romaine$/, "Quantity: 5 cases", "Can you quote 5 cases of Lettuce Romaine?"],
  ["40 lbs of ribeye", /^Sukarne Beef Ribeye/, "Quantity: 40 lbs", "Can you quote 40 lbs of Sukarne Beef Ribeye Frozen?"],
  ["25 lb of galunggong", /^Galunggong/, `${FISH}, Quantity: 25 lb`, "Can you quote 25 lb of Galunggong, and how soon can you get it?"],
  ["10 cases boneless pork butt", /10\+ Cases/, "Quantity: 10 cases", "Can you quote 10 cases of Pork Butt Boneless?"],
  ["Milk-Bone", null, "Brand: Milk-Bone", "Which Milk-Bone items can I get, and in what case sizes?"],
  ["", null, "", ""],
  // Two products: neither one gets an amount
  whole("2 cases of chicken wings and 3 cases of rice", /Party Wings IQF ED/),
  whole("2 cases of chicken wings and 3 cases of rice", /1 × 50 lb/),
  whole("3 cases of rice and 2 cases of chicken wings", /1 × 50 lb/),
  whole("3 cases of rice and 2 cases of chicken wings", /Party Wings IQF ED/),
  whole("onion green and pepper jalapeno", /^Onion Green/),
  // Days, how often, and amounts that aren't one whole number
  whole("I need 3 cases of chicken wings for 12/31", /Party Wings IQF ED/),
  whole("20 lbs chicken wings next week", /Party Wings IQF ED/),
  whole("Can I get 25 lb of galunggong by January 8?", /^Galunggong/, FISH),
  whole("need 200 lb ground beef every week", /80% Processed/),
  whole("ground beef weekly", /80% Processed/), whole("half a pallet of eggs", /XL Eggs/), whole("5-6 cases of romaine", /^Lettuce Romaine$/), whole("2 1/2 cases of eggs", /XL Eggs/),
  whole("eggs under $40", /XL Eggs/), whole("50 lb rice delivery Monday", /1 × 50 lb/), whole("how much is a 40 lb case of Dole bananas for Monday?", /Dole/),
  // "California or Mexico" doesn't say which
  ["avocado", /^Avocado/, "", "Is this available, how is it packed, and what’s the price?"], whole("mexico avocado", /^Avocado/), whole("oxtail for sunday", /Oxtail/),
  // Any other word
  whole("ribs without bones", /Spareribs/, "Also sold: At 50+ cases"), whole("halal chicken", null), whole("dairy free", null), whole("chicken for kelaguen", /Boneless Skinless Tray Pack/), whole("bangus", null),
  whole("do you deliver to saipan", null), whole("how do i open an account", null), whole("dog food", null, "Brand: Milk-Bone"), whole("Milk-Bone for Friday", null, "Brand: Milk-Bone"),
];

/** The cutting form, on its own or opened from a search: [what, link or null, kind, what they change, rows, question]. */
const from = (typed, item, kind) => ({ typed, item, kind });
export const CUTS = [
  ["nothing picked", null, "meat", {}, "Start with: Not sure yet (meat) / We want it: Not sure yet", "What would you suggest, and what’s the price per pound?"],
  ["only an item", null, "meat", { item: "Beef brisket" }, "Start with: Beef brisket / We want it: Not sure yet", "What can you do with this, and what’s the price per pound?"],
  ["a blend", null, "meat", { item: "Ground beef", ways: ["grind"], tells: { grind: "chuck and brisket, 80/20" }, size: "5 lb packs" }, "Start with: Ground beef / We want it: Ground or a custom blend / Blend: chuck and brisket, 80/20 / Size or weight: 5 lb packs", "Can you do this, and what’s the price per pound?"],
  ["a blend, then not", null, "meat", { item: "Ground beef", ways: ["repack"], tells: { grind: "chuck and brisket" } }, "Start with: Ground beef / We want it: Repacked", "Can you do this, and what’s the price per pound?"],
  ["three ways", null, "meat", { item: "Pork loin", ways: ["slice", "repack", "label"] }, "Start with: Pork loin / We want it: Sliced, repacked, under our label", "Can you do this, and what’s the price per pound?"],
  ["a specialty cut with no name", null, "meat", { item: "Pork loin", ways: ["special"] }, "Start with: Pork loin / We want it: Not sure yet", "What can you do with this, and what’s the price per pound?"],
  ["a specialty cut", null, "meat", { item: "Pork loin", ways: ["special"], tells: { special: "tied for roasting" } }, "Start with: Pork loin / We want it: Tied for roasting", "Can you do this, and what’s the price per pound?"],
  ["another cut, left blank", null, "vegetables", { item: "Asparagus", ways: ["other"] }, "Start with: Asparagus / We want it: Not sure yet", "What can you do with this, and what’s the price?"],
  ["trimmed, and another cut", null, "vegetables", { item: "Asparagus", ways: ["trim", "other"], tells: { other: "Thin slices for salads" } }, "Start with: Asparagus / We want it: Trimmed, thin slices for salads", "Can you do this, and what’s the price?"],
  ["bags with no weight", null, "vegetables", { item: "Asparagus", ways: ["trim"], much: "16 bags a week" }, "Start with: Asparagus / We want it: Trimmed / How much, and when: 16 bags a week", "Can you do this, and what’s the price? How much does a bag weigh?"],
  ["bags with a weight", null, "vegetables", { item: "Asparagus", ways: ["trim"], size: "5 lb bags", much: "16 bags a week" }, "Start with: Asparagus / We want it: Trimmed / Size: 5 lb bags / How much, and when: 16 bags a week", "Can you do this, and what’s the price?"],
  ["a day from the search", from("shredded lettuce for saturday"), "vegetables", {}, "Start with: Lettuce, not sure which / We want it: Shredded / How much, and when: for Saturday", "Which lettuce would you use, and what’s the price?"],
  ["a weight from the search", from("40 lbs of ribeye", /Ribeye/), "meat", { ways: ["portion"] }, "Start with: Beef ribeye / We want it: Portioned / How much, and when: 40 lbs", "Can you do this, and what’s the price per pound?"],
  ["a size and a day", from("ribeye 10 oz for friday", /Ribeye/), "meat", {}, "Start with: Beef ribeye / We want it: Not sure yet / Size or weight: 10 oz / How much, and when: for Friday", "What can you do with this, and what’s the price per pound?"],
  ["words with no box of their own", from("romaine without the core", /^Lettuce Romaine$/), "vegetables", {}, "Start with: Lettuce, romaine / We want it: Not sure yet", "romaine without the core"],
];
