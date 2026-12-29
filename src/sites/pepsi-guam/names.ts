/**
 * What a buyer might call each thing on the list. lookup.ts reads a search with these.
 * The name, size, count and other words printed on a row are read from data.ts, so they aren't repeated here.
 */
export interface Words {
  /** Its brand or name. A search that names one isn't also about every other tea or can. */
  names?: string;
  /** What sort of drink it is. */
  kinds?: string;
  /** Shown only when one of these was typed. Every row that isn't on the page has some. */
  must?: string;
  /** Also shown for its name with "syrup", "bib" or its size, in any order. */
  poured?: true;
  /** Another way to say how it comes ("gas" for CO2). The row comes up, and the buyer's own words are the message. */
  loose?: string;
  /** Something else we'd answer with it, such as another company's cola. It goes under "Not the same, but close". */
  near?: string;
  /** Words on its name that make it a different drink. Without them typed, it is only close. */
  changes?: string;
  /** Worth showing under this one, as something else. */
  beside?: string[];
}

const PEPSI = "pepsi, pepsi cola, peps, pesi, pepsy, bepsi, pepci, bebsi, pepsie";
const DR = "dr pepper, doctor pepper, drpepper, dr p, d pepper, dr pep, dr pepr, dr peppr, dr pepp, dr ppper, dp, dr ppr, drp, dr peppa, doctor peppa, dokter pepper, dokter peppa, doktor pepper, docta pepper, doc pepper";
const DEW = "mountain dew, mtn dew, mt dew, mnt dew, mntn dew, dew, mtn due, mt due, mountain due, mountain doo";
const GATORADE = "gatorade, gator, gateraid, gatoraid, gatoraide, gaterade";
const CHAMORRO = "chamorro, chamoru, chammoro, chamoro";
const SODA = "soda, soft drink, pop, soda pop, carbonated drink, carbonated soda, carbonated beverage";
const COLA = `cola, kola, ${SODA}`;
const ROOT = `root beer, rootbeer, root ber, rut beer, rute beer, root bear, ${SODA}`;
const TEA = "tea, iced tea, sweet tea, black tea";
const LOCAL = "local, local drink, made in guam, made on guam, guam made, locally made, packaged on guam, packaged in guam, locally packaged";
const BOTTLED = "bottled on guam, bottled in guam, locally bottled";
const SEAL = "seal, guam seal, guam product seal, product seal, seal listing, product seal listing";
const MARCH = `${LOCAL}, ${BOTTLED}, ${SEAL}, march 2026, march listing, march 2026 listing`;
const JANUARY = `${LOCAL}, ${SEAL}, january 2026, jan 2026, january listing, january 2026 listing`;
const SPORT = "sports drink, sport drink, electrolyte, electrolyte drink, isotonic";
const COKE = "coke, coca cola, coca, coka cola, coco cola, coke cola, coke classic, rc cola, rc, vanilla coke";
const CITRUS = "sprite, sprit, spirte, sprtie, starry, sierra mist, mist twst, squirt, fresca";
const ORANGE = "fanta orange, orange fanta, sunkist orange, orange sunkist, orange slice, mirinda orange, orange mirinda, fanta, phanta, fanata, sunkist, mirinda, slice";
const FRUITY = "grape crush, pineapple crush, peach crush, grape fanta, grape soda, pineapple soda, peach soda, grape, pineapple, peach";
const SPORTY = "powerade, poweraid, power ade, bodyarmor, body armor, propel, pedialyte, electrolit";
const WATERS = "dasani, desani, aquafina, aqua fina, evian, fiji, fiji water, arrowhead, smartwater, smart water, vitamin water, vitaminwater, crystal geyser";
const TEAS = "nestea, snapple, arizona, pure leaf, gold peak, fuze, ito en";
const JUICY = "hic, kool aid, fruit juice, juice";
/** Drinks other companies sell. When that's all they typed, we can say it isn't on this list. */
export const OTHERS = ["strawberry fanta, fanta strawberry, grape fanta, fanta grape, pineapple fanta, fanta pineapple, strawberry sunkist, sunkist strawberry, sunkist grape, grape sunkist", COKE, CITRUS, ORANGE, SPORTY, WATERS, TEAS, "hawaiian sun, aloha maid, kool aid, minute maid, country time, barqs, barq, mr pibb, pibb, mello yello, mellow yellow, red bull, monster energy, pepsi zero, zero pepsi, pepsi max, diet mountain dew, diet mtn dew, diet mt dew, diet dew, mountain dew zero, mtn dew zero, dew zero, rockstar, rock star, rockstar energy, bubly, ginger ale, gingerale, canada dry, seagrams, diet coke, coke zero, diet sprite, sprite zero, powerade zero"].join(", ");
const BOXED = "syrup, bib, fountain, fountain drink, soda fountain, postmix, postmix syrup";
const POST = "concentrate";

const SUGAR_FREE_LIME = "sugar free lemon lime, lemon lime sugar free, diet lemon lime, lemon lime diet, zero lemon lime, lemon lime zero";
const DIET_PEPSI: Words = { names: "diet pepsi, pepsi diet, diet pepsi cola", kinds: "cola, fountain", must: "diet pepsi, pepsi diet", loose: "syrup", beside: ["sugar-free-cola-base", "diet-dr-pepper-cans"] };
const RASPBERRY_LIPTON: Words = { names: "raspberry lipton tea, raspberry lipton", kinds: "raspberry tea, tea, iced tea, fountain", must: "raspberry lipton, raspberry tea syrup, raspberry tea bib, raspberry syrup, raspberry bib, raspberry tea fountain, lipton raspberry tea syrup", loose: "syrup, brisk, lipton brisk, lipton raspberry tea, lipton", beside: ["brisk-raspberry"] };

export const WORDS: Record<string, Words> = {
  "pepsi-20oz": { names: PEPSI, kinds: COLA, near: COKE },
  "pepsi-cans": { names: PEPSI, kinds: COLA, near: COKE },
  "dr-pepper-20oz": { names: DR, kinds: SODA, near: "cherry coke, mr pibb, pibb" },
  "dr-pepper-cans": { names: DR, kinds: SODA, near: "cherry coke, mr pibb, pibb" },
  "aw-root-beer-20oz": { names: "aw", kinds: ROOT, near: "barqs, barq" },
  "aw-root-beer-cans": { names: "aw", kinds: ROOT, near: "barqs, barq" },
  "dew-cans": { names: DEW, kinds: SODA, near: "mello yello, mellow yellow, mello yellow" },
  "diet-dr-pepper-cans": { names: DR, kinds: `diet, ${SODA}` },
  "7up-cans": { names: "7up", kinds: `lemon lime, ${SODA}`, near: CITRUS },
  "orange-crush-cans": { names: "crush", kinds: SODA, near: `${ORANGE}, ${FRUITY}` },
  "strawberry-crush-cans": { names: "crush", kinds: SODA, near: `strawberry fanta, fanta strawberry, ${FRUITY}` },
  "hawaiian-punch-cans": { names: "hawaiian punch, hwn punch, hawaiian red punch, hawaiian red", kinds: "punch, fruit punch, red punch, fruit drink", near: JUICY },
  "brisk-lemon-cans": { names: "lipton, brisk, lipton brisk", kinds: `${TEA}, lemon tea, lemon iced tea, iced lemon tea`, near: TEAS },
  gatorade: { names: GATORADE, kinds: SPORT, near: SPORTY },
  "gatorade-2025": { names: GATORADE, kinds: SPORT },
  "gatorade-cool-blue": { names: GATORADE, kinds: SPORT, must: "cool blue, blue" },
  "gatorade-fruit-punch": { names: GATORADE, kinds: SPORT, must: "fruit punch" },
  "gatorade-lemon-lime": { names: GATORADE, kinds: SPORT, must: "lemon lime" },
  "gatorade-orange": { names: GATORADE, kinds: SPORT, must: "orange" },
  "gatorade-frost-glacier-freeze": { names: GATORADE, kinds: SPORT, must: "glacier, freeze, frost" },
  "gatorade-frost-glacier-cherry": { names: GATORADE, kinds: SPORT, must: "glacier, cherry, frost" },
  "gatorade-fierce-blue-cherry": { names: GATORADE, kinds: SPORT, must: "fierce, blue, cherry" },
  "gatorade-strawberry-watermelon": { names: GATORADE, kinds: SPORT, must: "strawberry, watermelon" },
  "gatorade-zero": { names: GATORADE, kinds: SPORT, must: "zero, diet, powerade zero", near: SPORTY },
  "baja-blast": { names: `baja blast, baja, ${DEW}`, kinds: SODA, changes: "baja, blast" },
  "brisk-raspberry": { names: "lipton, brisk, lipton brisk", kinds: TEA, near: TEAS },
  "tropicana-punch": { names: "tropicana, tropicana punch", kinds: "punch, red punch", near: JUICY },
  "lemon-lime-soda": { must: "lemon lime", kinds: SODA },
  "root-beer-soda": { must: "root beer, rootbeer", kinds: ROOT },
  "chamorro-punch": { names: CHAMORRO, kinds: `punch, ${MARCH}` },
  "chamorro-cha": { names: `${CHAMORRO}, cha`, kinds: `${TEA}, lemon tea, local, local drink, local tea` },
  "sealed-water": { kinds: `water, drinking water, bottled water, purified water, local water, ${MARCH}, ${JANUARY}`, near: WATERS },
  "hanom-water": { names: "hanom, hanum", kinds: "water, drinking water" },
  "drinking-water": { kinds: "water, drinking water", near: WATERS },
  ice: { kinds: `ice, iice, icce, ice cube, cube ice, cube, bag ice, bagged ice, ice bag, ${JANUARY}` },
  "sealed-tea": { must: `${MARCH}, local tea, bottled tea`, kinds: `tea, iced tea, ${MARCH}` },
  "sealed-soda": { must: `${MARCH}, local soda, local soft drink`, kinds: `${SODA}, ${MARCH}` },
  "pepsi-bib": { names: PEPSI, kinds: `${COLA}, ${BOXED}`, near: COKE, loose: POST },
  "dr-pepper-bib": { names: DR, kinds: `${SODA}, ${BOXED}`, near: `cherry coke, mr pibb, pibb`, loose: POST },
  "mug-bib": { names: "mug", kinds: `${ROOT}, ${BOXED}`, near: `barqs, barq`, loose: POST },
  "dew-bib": { names: DEW, kinds: `${SODA}, ${BOXED}`, near: `mello yello, mellow yellow, mello yellow`, loose: POST },
  "sugar-free-cola-base": { kinds: `sugar free, ${COLA}, fountain, fountain drink`, near: "diet pepsi, diet cola, pepsi zero, pepsi max, diet coke, coke zero, cola zero, diet rc" },
  "lemon-lime-base": { kinds: "lemon lime, fountain, fountain drink", near: CITRUS },
  "lemonade-base": { kinds: "lemonade, lemon ade, fountain, fountain drink", near: "minute maid, minute made, country time, pink lemonade, simply lemonade" },
  "orange-lemon-lime-base": { changes: "orange", kinds: "sugar free, fountain, fountain drink", near: "sprite zero, diet sprite, diet 7up, diet orange, fanta zero, diet crush" },
  "7up-loose": { names: "7up", kinds: `lemon lime, ${SODA}`, near: CITRUS, loose: "7up fountain, 7up for fountain, fountain 7up, 7up syrup, syrup 7up, 7up bib, bib 7up, 7up postmix" },
  co2: { names: "co2, cco2, coo2, co22, carbon dioxide, carbondioxide", kinds: "fountain, fountain system, soda fountain", loose: "co2 gas, gas, tank, cylinder, canister, carbonation, carb gas" },

  "diet-pepsi-3gal": DIET_PEPSI,
  "diet-pepsi-5gal": DIET_PEPSI,
  "pepsi-free": { names: "pepsi free", must: "pepsi free" },
  "pepsi-free-diet": { names: "pepsi free", must: "pepsi free diet, diet pepsi free", near: "diet pepsi free", beside: ["sugar-free-cola-base", "diet-dr-pepper-cans"] },
  "caffeine-free-cola": { must: "caffeine free", kinds: `caffeine free, sugar free, ${COLA}` },
  "wild-cherry": { names: "wild cherry pepsi, cherry pepsi, pepsi wild cherry, pepsi cherry, wild cherry", kinds: "fountain", must: "wild cherry, cherry pepsi, pepsi cherry, cherry cola", loose: "syrup, cherry cola", beside: ["pepsi-bib"] },
  "code-red": { names: `code red, ${DEW}`, kinds: "fountain", must: "code red", loose: "syrup", beside: ["dew-bib", "dew-cans"] },
  "gatorade-bib": { names: GATORADE, poured: true, loose: "syrup", beside: ["gatorade"] },
  g2: { names: `${GATORADE}, g2`, kinds: SPORT, must: "g2", beside: ["gatorade"] },
  "rain-berry": { names: GATORADE, kinds: SPORT, must: "rain berry, rain", beside: ["gatorade"] },
  "7up-20oz": { names: "7up", kinds: `lemon lime, ${SODA}`, must: "7up bottle, 7up 20oz, bottle 7up, 20oz 7up, 7up 24pk 20oz, 20oz bottle 7up, 20oz bottle of 7up, bottles of 7up", beside: ["7up-cans"] },
  "raspberry-lipton-3gal": RASPBERRY_LIPTON,
  "raspberry-lipton-5gal": RASPBERRY_LIPTON,
  "brisk-tea-bib": { names: "lipton, brisk, lipton brisk", kinds: "tea, iced tea, fountain", poured: true, must: "tea syrup, tea bib, tea fountain, fountain tea, tea 3gal", loose: "syrup", beside: ["brisk-lemon-cans", "brisk-raspberry"] },
  "sf-lemon-lime-base": { names: SUGAR_FREE_LIME, must: SUGAR_FREE_LIME, kinds: "lemon lime, fountain, fountain drink", beside: ["orange-lemon-lime-base"] },
  "chamorro-punch-base": { names: "chamorro punch, chamoru punch", must: "chamorro punch base, chamoru punch base, chamorro base, chamorro punch syrup, chamorro punch bib, chamorro punch fountain", loose: "syrup, bib, fountain", beside: ["chamorro-punch"] },
  "lemon-base": { must: "lemon base", beside: ["lemonade-base"] },
  "co2-20lb": { names: "co2, carbon dioxide, carbondioxide", must: "20lb", loose: "tank, cylinder, gas, canister, bottle", beside: ["co2"] },
};

/** The brands on our list that are PepsiCo's: "Pepsi products" means these. An order that gives no brand doesn't say, so those rows stay out of it. */
const PEPSICO = /^(?:pepsi|diet-pepsi|wild-cherry|dew-|baja-|code-red|mug-|gatorade|g2|rain-berry|brisk-|raspberry-lipton|tropicana-)/;
for (const [id, words] of Object.entries(WORDS)) if (PEPSICO.test(id)) WORDS[id] = { ...words, kinds: words.kinds ? `${words.kinds}, pepsico` : "pepsico" };
/** Rows that may or may not be PepsiCo's, by what to ask about. */
export const MAYBE_PEPSICO: [RegExp, string][] = [
  [/^7up-/, "7UP"],
  [/-crush-/, "Crush"],
  [/-base$|^(?:lemon-lime|root-beer)-soda$/, "the fountain bases"],
  [/^(?:drinking-water|sealed-)/, "water"],
];

/** A sugar-free one was asked for by a name that has none: what to show beside their words. */
export const DIET_CLOSE = ["sugar-free-cola-base", "diet-dr-pepper-cans", "orange-lemon-lime-base"];
export const DIET = "diet, sugar free, zero, max, lite, light";
/**
 * What someone can't have or won't drink. No row here says, so none is offered, whatever drink they name with it.
 * The kit knows the common foods, allergies and diets. These are what it leaves to a drinks list.
 */
export const NEEDS =
  "sugar, sugary, sugarless, sf, unsweetened, unsweet, sweetener, stevia, splenda, organic, natural, dairy, lactose, nut, peanut, soy, high fructose, corn syrup, caffeine, sodium, salt, salty, calorie, low carb, no carb, zero carb, non gmo, gmo, preservative, additive, ingredient, nutrition, nutritional, aspartame, sucralose, dye, coloring, phenylalanine, pku, pregnant, pregnancy, blood pressure, kidney, medication, healthy, health, safe, diabetic, diabetes, keto";

/** Things in a drink that people leave out. The kit already knows the common foods. */
export const LEFT_OUT = new Set("aspartame dye citrus".split(" "));

/** Two words that make something else. Neither one finds a drink. */
export const NOT_THESE =
  "air force base, naval base, navy base, military base, gas station, gas tank, water park, water tank, fish tank, soda machine, soda dispenser, drink machine, drink dispenser, vending machine, fountain machine, ice machine, ice maker, ice cream, ice coffee, iced coffee, ice candy, shave ice, shaved ice, dry ice, ice chest, ice bucket, ice box, club soda, soda water, baking soda, cream soda, coconut water, sparkling water, mineral water, tonic water, carbonated water, seltzer water, fizzy water, fizz water, water cooler, water dispenser, water heater, water filter, water bill, orange juice, apple juice, grape juice, cranberry juice, juice box, energy drink, milk tea, hot tea, bubble tea, root beer float, punch bowl, punch card, can opener, bottle opener, beer gas, nitrogen tank, nitro tank, nitrogen, nitro, helium tank, propane tank, tea bag, tea cup, water cup, free delivery, soda jerk, bottle deposit, can deposit, bottle return, crush ice machine, soda gun, bar gun";

/** What the drinks are for, and other plain words said about them. None of these can turn an order into its opposite. */
export const FOR_WHAT = new Set("btl btls wat kinda co calory tallboy twist voltage tropical snow welch welchs refil float slushie slushy icee cocktail rum whiskey vodka minibar craving crave boba minifridge mocktail milkshake smoothie soft".split(" "));

export const ADDRESS = "address, location, located, direction, map, where are you, where is your office, where is your warehouse, where is harmon, where is your, harmon, rojas street, where you at, find you, visit you";
export const SERVICE =
  "deliver, delivery, delivered, delivering, ship, shipping, pickup, pick up, hour, open, opening, close, closed, closing, phone, telephone, number, call, email, contact, job, hiring, career, apply, employment, repair, fix, broken, broke, leak, leaking, leaky, clogged, stopped, not working, not work, technician, service, maintenance, machine, dispenser, equipment, install, installation, rent, rental, lease, cooler, fridge, refrigerator, price, price list, pricing, cost, how much, account, credit, wholesale, distributor, minimum, minimum order, invoice, bill, payment, manager, owner, sponsor, donation, donate, tour, recycle, recycling, deposit, return, refund, soda machine, soda dispenser, drink machine, fountain machine, vending machine, soda gun, bar gun, free delivery, nozzle, valve, regulator, spare part, net 15, net 30, net 60, term, terms";

/** Something has stopped working. That's a call, whichever drink they name. */
export const TROUBLE = "broken, broke, leak, leaking, leaky, clogged, not working, not work, repair, technician, went flat, going flat, coming out flat, come out flat, comes out flat, came out flat, taste flat, tastes flat, soda flat, all flat, no fizz, not fizzy, too foamy, all foam, not pouring, wont pour";

/** "Pepsi phone number" is about us, not about a drink. */
export const US = new Set("pepsi cola guam bottling company office harmon tamuning phone telephone number hour address location direction map job hiring career email contact open opening close closing time what when".split(" "));
export const US_ASKED = "phone, telephone, number, hour, address, location, direction, map, job, hiring, career, email, contact, opening, closing";

/** Said around a request. Dropping one of these changes nothing. "No", "for", "every" and the like are never here. */
export const FILLER = new Set("myself should a an the i im id we us me my our you your do does have has got need want would like please pls plz thanks thank thx ty tysm tnx lol hi hello hey hafa adai any some of is are there it get buy order looking find carry sell supply could show see".split(" "));

/** Words that ask, place or time something. They stay in the message, but they don't say it is about another product. */
export const AROUND = new Set(
  "wedding party event fiesta christening rosary barbecue bbq birthday christmas fundraiser january february march april june july august september october november december keg kegs pallet pallets for in at to from by with without on per every each next this that these those now today tonight tomorrow asap monday tuesday wednesday thursday friday saturday sunday mon tue wed thu fri sat sun week weekly weekend month monthly year day daily morning available availability stock price cost much many how what which who when where why but except save quote estimate assorted mixed variety various excluding minus besides omit avoid nothing leave out keep skip come comes came will be been was were if not no yes deliver delivery delivered ship shipping pickup again also too still please urgent bulk wholesale cheap cheaper cheapest best new other else all more most less big small large cold contain contains made make has size flavor kind type brand sizes options option available carry include included including between so just only ever usually reorder same as last ba kayo jug case box food clean purified fresh around before after about possible tmrw tmr rn lol ty"
    .split(" "),
);

/** On the list, but too plain to be what someone meant by another word: "support" isn't a slip for "sport". */
export const TOO_PLAIN = new Set("product listing system march january local locally packaged sport drinking original black blue seal".split(" "));

/** Real words a slip of the finger away from a drink. They're never read as one. */
export const NOT_A_SLIP = new Set(
  "rush rushes rushed rushing brisket briskets range ranges ranger route routes port ports porter carton cartons calrose addition additions arch battles battled brittle bootleg boast boat boats beard beg bloom blooms blood bloody brood broad broadway brink proper popper poppers piper pepperoni chloride chlorine carbs caribou coal coals koala cooking cooling covering colored coder crusher crushers crushing cuban cubic diary diaries donator doctoral drank rink rinks drinker drinkers diameter dialect diets dropper droppers doubter faience frieze fruity glacial glazier grantor handsome healthily hearth heath lack lacks lemony limey meditation mediation mediator neutral naturally nurture organize organized organizer organizing organism organist organs orphan orphans paunch puncher punchy peep peeps pensive petrified postman postbox postfix pleasure pleasures presume pressed rainy ravine reed roost rooster sally salty sauteed silty sucrose surgery summary sweat sweats sweater sweaters sweep sweeps sweeping sleet sweetie sweeter sweetest sweetened stadium stadiums softly softer splendid splendor tropics wader waders wager wagers waker walker walkers watcher waste wasted waster waver wield wilds wide widow yellows oceanic nitration notation cheery charity cherish clarion crusade crunch crunchy cruise crusty courage orchard orchid origami outrage fuse fuses friar fries founding fondant funnel gateway gather gathered hanger hansom hanson jason lacrosse latte lattes lotion lantern lepton labels lately lacquer leman lemming lunches mocha mounted nature natures penny peppy perry peggy poppy puppy patty pepsin purifier rapid spots spot spout sprout sprouts sporty shorts shrub shrubs stirrup syringe wafter washer whisk whisks dolphin doctorate dolphins docket tropic topical typical turnip tuna tubes cubed cubs crude cruel brushes crushed spice spicy crust crusts crash wafer wafers later paper papers peppers prize pinch pint lunch bunch brush brick bricks risk crew cocoa cream crema grade great grape grapes origin crisp crisps chicken shrimp rice sauce salsa sugar salt sweet waiter waters daisy melon mango guava vanilla lime coconut banana kiwi watermelon passion red green yellow purple white black front frosty fresh house room rooms root roots table tables bar store shop market hotel hotels gym office school church party wedding event events restaurant cafe canteen truck trucks fan car sea seat seats seals low sun pan man win war straw straws cup cups lid lids napkin napkins monster cook cookie cookies cool cooler coolers coast lemonades mist mint milk maid aloha tropical bake base basic batch beach blast bless chart chase charge people guest guests month mouth fountains mountain mountains freezer freezers price pride tax tail tent tents test text taxi tab tap taps pump pumps handle nozzle nozzles hose hoses valve valves sign signs poster ice rental rent used refill refills leak leaking syrupy hospital island bring ring king prince pair pear chair short weather sheet block blocks blank code codes maintain battle blues bear bears cartoon beast barry robot walter drunk mounting based bases belfast steal hawaii mount package packages post posts star stars"
    .split(" "),
);

/** Beside "ice" or "tea" these are about another product: "ice tray", "tea cups", "root beer candy". Any word nobody knows is, too. */
export const THINGS = new Set(
  "cream tray cup tub bucket chest scoop pick candy cake pie cookie glass mug lid straw napkin spoon fork plate bowl dispenser maker machine cooler freezer fridge kettle pot pan leaf leaves powder baking cooking coconut grape cream pop bar bread milk juice wine beer coffee chicken beef pork fish rice noodle sauce soup salt sugar flour oil butter cheese egg fruit vegetable burger pizza sandwich hotdog taco steak snack chip cracker cereal popcorn pretzel pudding jelly jam honey glove towel tissue soap cleaner detergent sanitizer foil paper plastic hose filter pump tank truck table chair shirt hat"
    .split(" "),
);

/** Talk around a drink. Beside "ice" or "root beer" these say nothing about another product, as "ice cream" and "root beer candy" do. */
export const TALK = new Set(
  "minibar minifridge vending breakroom banquet catering concession lobby guestroom pool patio lounge canteen anything everything something u ur r left back once twice b4 hav online shipped supplier idea ideas keep keeps asking ask asked everyone everybody people somebody someone anyone been everywhere anywhere good pay paying cash start starting shop store mother father mom dad wife husband brother sister son daughter kid cousin friend neighbor boss guy guys recommended referred in law dinner lunch brunch breakfast buffet recommend food truck trailer stand biggest smallest home baker baking grab i got tell me about ready run running low out wait waiting come coming hall dining restaurant cafe bar hotel school office church clinic company business customer customers guest crew team staff boat fishing beach picnic game trip rota saipan tinian guam tumon tamuning dededo yigo mangilao barrigada harmon hagatna agana agat place put rush cheap sir maam bro lol rn ty thx sit land lands work ebt wic that throw go going drop squeeze pencil text again later soon early late noon midnight am pm hot melt melting fast ok okay yours mine himself herself myself"
    .split(" "),
);
