/*
 * Ordinary words a store, hotel or kitchen types. They print in lower case, and they are never
 * "corrected" into a brand: "paste" is not a slip for "pasta".
 */
export const THINGS = new Set(
  (
    "water sparkling soda pop cola juice beer wine liquor vodka rum whiskey sake cider energy drink drinks beverage beverages coffee tea creamer milk cream butter margarine cheese yogurt egg eggs ice " +
    "rice noodle noodles ramen pasta spaghetti macaroni bread bun buns toast flour sugar sweetener salt pepper spice spices oil olive vegetable canola vinegar soy sauce sauces ketchup mustard relish mayo mayonnaise dressing ranch syrup honey jam jelly peanut nut nuts almond almonds cashew cashews " +
    "chicken beef pork ham bacon sausage sausages meat steak fish tuna salmon shrimp seafood crab turkey lamb frozen canned fresh fruit fruits produce apple apples orange oranges banana bananas lemon lemons lime limes mango mangoes pineapple coconut strawberry strawberries grape grapes watermelon melon berry berries plum lychee cherry onion onions garlic ginger tomato tomatoes potato potatoes carrot carrots cabbage lettuce corn bean beans pea peas mushroom mushrooms spinach " +
    "soup soups broth stock bouillon cereal oatmeal oats granola snack snacks chip chips cracker crackers cookie cookies biscuit biscuits cake cakes pie pastry donut brownie muffin muffins popcorn pretzel pretzels candy candies chocolate chocolates gum gummy gummies mint mints dessert pudding caramel caramels jerky seaweed kimchi tofu paste powder baking yeast vanilla cocoa cinnamon " +
    "hot dog dogs burger burgers patties tortilla tortillas taco pizza sushi baby formula food foods pet cat dog litter " +
    "paper towel towels toilet tissue tissues napkin napkins plate plates cup cups lid lids straw straws fork forks spoon spoons knife knives foil wrap film container containers bag bags trash garbage liner liners glove gloves mask masks apron hairnet toothpick toothpicks bleach disinfectant cleaner cleaners cleaning degreaser polish wax mop mops broom brooms bucket sponge sponges scrubber brush brushes detergent laundry softener fabric dish dishwasher dishes soap soaps hand sanitizer sanitiser wipe wipes air freshener insecticide roach spray battery batteries bulb bulbs candle candles lighter lighters matches charcoal " +
    "shampoo conditioner lotion lotions deodorant toothpaste toothbrush floss mouthwash razor razors shaving cologne perfume makeup sunscreen sunblock diaper diapers pads tampons cotton swabs bandage bandages vitamin vitamins medicine aspirin amenities slippers linen linens sheets pillow pillows blanket cars tires cigarettes tobacco cooking bottled canned corned plastic foam dryer dishwashing laundromat liquid rust stain remover floor glass carpet furniture plug plugs plugin scented powdered spread dip syrup seasoning tablets tabs pods mac salsa sheet scrub gel serum oil balm"
  ).split(" "),
);

/** Names Cosmos doesn't list, so a miss prints them the way they're written. Run together to look up. */
const OTHER_NAMES =
  "Tide,Gain,Downy,Bounce,Cheer,Persil,Purex,Ariel,Surf,Breeze,Arm & Hammer,OxiClean,Clorox,Ajax,Comet,Pine-Sol,Fabuloso,Windex,Pledge,Febreze,Glade,Swiffer,Scrubbing Bubbles,Mr. Clean,Mrs. Meyer’s,Dawn,Joy,Palmolive,Cascade,Finish,Simple Green,WD-40,Raid,Baygon,Off,Spic and Span,Ecolab," +
  "Charmin,Bounty,Scott,Kleenex,Cottonelle,Angel Soft,Brawny,Puffs,Quilted Northern,Huggies,Pampers,Luvs,Kotex,Always,Tampax,Depend,Dixie,Solo,Hefty,Glad,Ziploc,Reynolds,Saran," +
  "Colgate,Crest,Sensodyne,Listerine,Oral-B,Aquafresh,Close-Up,Gillette,Schick,Bic,Nivea,Olay,Jergens,Aveeno,Cetaphil,Neutrogena,Dial,Irish Spring,Ivory,Safeguard,Softsoap,Head & Shoulders,Pantene,Herbal Essences,Garnier,L’Oréal,Old Spice,Secret,Rexona,Banana Boat,Coppertone,Tylenol,Advil,Purell,Palmers," +
  "Coca-Cola,Coke,Diet Coke,Pepsi,Sprite,Fanta,7Up,Dr Pepper,Mountain Dew,A&W,Red Bull,Monster,Rockstar,Gatorade,Powerade,Vitaminwater,Dasani,Aquafina,Fiji,Evian,Perrier,Snapple,Arizona,Nestea,Tropicana,Minute Maid,Budweiser,Bud Light,Heineken,Corona,San Miguel,Asahi,Milo,Nescafé,Folgers,Maxwell House,Starbucks,Coffee-mate,Swiss Miss,Ovaltine,Tang,Kool-Aid," +
  "Hellmann’s,Duke’s,Spam,Heinz,Hunt’s,Del Monte,Dole,Kraft,Campbell’s,Chef Boyardee,Hormel,Libby’s,Goya,Barilla,Prego,Kikkoman,Datu Puti,Silver Swan,Mama Sita’s,Lee Kum Kee,Tabasco,Sriracha,McCormick,Lawry’s,Skippy,Jif,Smucker’s,Hidden Valley,French’s,Miracle Whip,Philadelphia,Velveeta,Crisco,Pam,Wesson,Calrose,Hinode,Nissin,Maruchan,Cup Noodles,Lucky Me,Indomie,Shin Ramyun," +
  "Kellogg’s,Frosted Flakes,Froot Loops,Rice Krispies,Special K,Quaker,Cap’n Crunch,Post,Honey Bunches of Oats,Fruity Pebbles,Cream of Wheat,Pop-Tarts,Eggo,Aunt Jemima,Pillsbury,Duncan Hines,Krusteaz," +
  "Doritos,Lay’s,Cheetos,Ruffles,Fritos,Tostitos,Pringles,Sun Chips,Kettle,Oreo,Ritz,Chips Ahoy,Nabisco,Triscuit,Wheat Thins,Goldfish,Pepperidge Farm,Keebler,Cheez-It,Little Debbie,Hostess,Cinnabon,Pocky,Jack ’n Jill,Oishi,Piattos,Rebisco,Fita,Hi-Ro,Planters,Blue Diamond,Slim Jim,Jack Link’s,Clif,Kind," +
  "Haribo,Sunkist,Sunlight,Jolly Rancher,Airheads,Laffy Taffy,Swedish Fish,Twizzlers,Red Vines,Ring Pop,Chupa Chups,Dum Dums,Tootsie Roll,Lindt,Ghirardelli,Godiva,Toblerone,Cadbury,Milka,Russell Stover,PayDay,Extra,Orbit,Eclipse,Big Red,Ice Breakers,Pez,Hi-Chew,Meiji,Ricola,Vicks," +
  "Purina,Pedigree,Friskies,Whiskas,Iams,Similac,Enfamil,Gerber,Duracell,Energizer,Kingsford,Zonrox,Champion,Bear Brand,Alaska,Carnation,Jell-O,Kirkland";

const bare = (text: string) =>
  text
    .normalize("NFD")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]/g, "");

export const OTHERS = new Map(OTHER_NAMES.split(",").map((name) => [bare(name), name]));
const ALSO: Record<string, string> = { hellmans: "hellmanns", helmans: "hellmanns", helmanns: "hellmanns", hellmann: "hellmanns", cocacola: "cocacola", ziplock: "ziploc", clorax: "clorox", kleenix: "kleenex", pringle: "pringles" };
const known = (key: string) => OTHERS.get(ALSO[key] ?? key);
export const other = (text: string) => known(bare(text)) ?? known(bare(text).replace(/s$/, ""));

/** Some of those are ordinary words too. In a longer request they stay as the buyer typed them. */
export const PLAIN = new Set("gain,bounce,cheer,surf,breeze,comet,pledge,dawn,joy,cascade,finish,raid,off,bounty,scott,puffs,always,depend,dixie,solo,hefty,glad,crest,dial,ivory,safeguard,secret,monster,rockstar,fiji,arizona,corona,tang,dole,pam,post,quaker,kettle,ritz,hostess,planters,kind,extra,orbit,eclipse,champion,alaska,carnation,energizer,goldfish,milo,schick".split(","));

/** Not theirs and not the same, but near enough to offer beside the question. */
export const NEAR: Record<string, string> = { hellmanns: "best-foods" };
export const near = (text: string) => NEAR[bare(other(text) ?? "")];
