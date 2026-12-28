/** Only its own words: "constructor" is a word somebody can type. */
const own = <T>(list: Record<string, T>): Record<string, T> => Object.assign(Object.create(null) as Record<string, T>, list);

/** The word lists behind the bread search. `find.ts` reads the request; these only say what a word is. */
const list = (text: string) => new Set(text.split(" "));

/**
 * Words that say nothing about what is wanted. Kept short on purpose: a word that isn't here, and isn't
 * part of the item, keeps the buyer's whole text as the message. "No", "for", "price" and "and" never belong here.
 */
export const FILLER = list(" a an the do does you have got carry sell any some please i we need of");

/** Everyday question words. They don't stop a match being a match, but they do stay in the message. */
export const TALK = list(
  "what whats which kind kinds type types sort flavor flavors is are was how much many price prices pricing cost costs can could would will i im id get where wheres find there to order buy want looking look for size sizes " +
    "come comes in left available stock today now guys hi hello hey hafa adai thanks thank us me my our your it its like still all show tell about right sir maam po opo check know if on this that they them with anyone someone anything something stuff item items product products per each one ones only just instead sales team desk idi boss attn attention dept",
);

/** More words of asking. They are never a misspelled item, and they keep the text as typed. */
export const ASKING = list(
  "what whats which how hows where wheres when who why do does did is are can could will would should may need needs want wants wanting looking send give get order buy tell let quote have i im id ill we were please deliver ship help bring make call",
);

/** The same word written another way. */
export const SAME: Record<string, string> = own({
  bred: "bread", brd: "bread", whte: "white", krosant: "croissant", krossant: "croissant", kroissant: "croissant", krosont: "croissant", krasant: "croissant", cooky: "cookie", cookys: "cookie", cookey: "cookie",
  doughnut: "donut", dognut: "donut", hotdog: "hotdog", burger: "hamburger", choc: "chocolate", choco: "chocolate", ny: "newyork", nature: "naturesown", lechef: "lechef",
  cwasant: "croissant", cwassant: "croissant", cwasont: "croissant", kwasant: "croissant", kwassant: "croissant", quasant: "croissant", crossant: "croissant", snoball: "snowball", crescent: "croissant", loave: "loaf", bunz: "bun", rollz: "roll", creme: "cream", capuccino: "cappuccino", snax: "snack", puf: "puff", oatmeal: "oat", weat: "wheat", wheet: "wheat", pnut: "peanut", pnuts: "peanut", choclate: "chocolate", bluberry: "blueberry", tastycake: "tastykake", tastykakes: "tastykake",
});

/** Two or three words that are one thing. Written as they're read: lowercase, no apostrophes, single spaces. */
export const PAIRS: [RegExp, string][] = [
  [/\b(do|did|are|is|will|can) (you|they|we) not (?=(?:have|carry|sell|stock|offer|open|get|deliver|ship)\b)/g, "$1 $2 "],
  [/\bif (you|u|yall|they) (?:dont|do not) (?=(?:have|carry|sell|stock|got)\b)/g, "if $1 "],
  // "Rice if you have it, if not bagels": the second is their second choice.
  [/\b(if (?:you|u|yall|they) (?:(?:do|still|got) )?(?:have|carry|sell|stock|got)\b(?: (?:it|them|any|some|that|those|in stock))*)(?: ;)? if not\b/g, "$1 ;"],
  // Run out, so they want more.
  [/\b(?:(?:we|i) )?(?:dont|do not|didnt|did not|never|not) (?:(?:quite|really|even) )?(?:(?:have|got|get|order) )?enough (?:of (?:the |our )?)?(?!(?:room|space|time|money|staff|people|help|info|information|storage|to)\b)(?=[a-z]{3})/g, "need "],
  [/\b(?:have|got) no ((?:[a-z]+ ){1,4}?)(?:at (?:home|the (?:shop|store|house|restaurant|office))|in the (?:house|kitchen|freezer|fridge|pantry))\b/g, "$1"],
  [/\b(?:(?:we|i) )?(?:lost|misplaced) (?:my|our|the|your) (?:(?:old|last|new) )?(?:price ?)?(?:list|sheet)s?\b(?=.*\bhow much\b)/g, " "],
  // Any will do, so it adds nothing to look for.
  [/\b(?:(?:we|i) )?(?:dont|do not) (?:really )?(?:care|mind) (?:about )?(?:which|what) (?:size|brand|kind|type|flavor|one|pack)s?\b/g, " "],
  [/\b(?:no more|no|not any|dont have any(?: more)?|(?:almost |nearly |all )?out of) (?!(?:room|space|use|time|need|money|budget)\b)((?:[a-z]+ ){1,4}?)left\b(?! out)/g, "$1"],
  [/\b(?:(?:we|i|weve|ive) )?(?:have |has |got |have got )all the ([a-z]+(?: [a-z]+){0,3}?) (?:we|i|they) (?:need|want|can (?:use|sell))\b/g, "without $1 ; need"],
  [/\b(?:(?:we|i|weve|ive) (?:have |ve )?)?already (?:have|got|had|bought|ordered) (?:(?:the|my|our|some|enough|all) )*/g, "without "],
  [/\b(?:not|nothing|none|no) (?:(?:one|ones|items?|products?) )?(?:from|by|made by) (?=[a-z])/g, "without "],
  [/\b(?:(?:we |i )?(?:are |am |ran |run |fell |falling )?out of love (?:for|with)|(?:taking |need |want )?a break from) (?:the )?(?=[a-z])/g, "without "],
  [/\bwith the exception of\b|\b(?:barring|excepting|aside from)\b/g, "except"],
  // Here "bar" and "proof" aren't the chocolate bar and the proofing of dough.
  [/\b(everything|anything|all|list|order|menu|lot|rest)((?: [a-z]+){0,4}) (?<!(?:chocolate|candy|granola|snack|breakfast|salad|coffee) )bar (?=[a-z])/g, "$1$2 barring "],
  [/(?<!\b(?:chocolate|candy|granola|snack|breakfast|salad|coffee|juice|sushi|wine) )\bbar (?=(?:the|any) )/g, "without "],
  // "Do the cinnamon rolls come iced or plain?" isn't about the plain bagel.
  [/(?<!\b(?:no|not|without|except|excluding|exclude|minus|besides|than|from|for|skip|hold|omit|avoid|the)(?: [a-z]+)? )\b(iced|glazed|frosted|topped|filled|seeded|sliced) or plain\b(?! [a-z])|(?<!\b(?:no|not|without|except|excluding|exclude|minus|besides|than|from|for|skip|hold|omit|avoid|the)(?: [a-z]+)? )\bplain or (iced|glazed|frosted|topped|filled|seeded|sliced)\b(?! [a-z])/g, "$1$2"],
  [/\b(for|make|making|our) subs\b/g, "$1 sandwiches"],
  [/\bsub (?=(?:rolls?|buns?|breads?|loaf|loaves)\b)/g, "hoagie "],
  [/\bproof\b(?= (?:and|or|them|it|time|times|box|the|at|overnight|before)\b)/g, "proofed"],
  // Ways of saying no, all read as "without". What none of these catch lists nothing at all (see `find`).
  [/\b(?:wihout|witout|withot|whithout|withuot|wihtout|witohut|withou|wthout|withought|exept|execpt|excpt|sans|neither)\b/g, "without"],
  [/\b(?:replace|swap|switch|trade)(?: out)? (?!(?:us|me|over|back)\b|(?:our |my )?(?:suppliers?|vendors?|distributors?|wholesalers?)\b)(?:the |my |our |those )?([a-z]+(?: [a-z]+){0,3}?) (?:with|for|to)\b/g, "without $1 ; need"],
  [/\b(?:(?:but |and )?(?:none|not any|no) of (?:the|those|these|your)|instead of|rather than|in place of|no more(?! than)|(?:no longer|dont|do not|(?<!you )not|never) (?:want|need|wants|needs|needing|wanting|looking for|like|eat|use|take|order|get|buy|have|had|having|send|sending|ship|deliver|include|including|show|showing|give|bring|add|put|carry)(?! (?:to|it|them|this|on|until|till|til|before|after|yet|today|tomorrow|(?:an? |our |any )*accounts?)\b)(?: (?:me|us|in|any|more|anymore))*|stop (?:sending|ordering|showing)(?: (?:me|us))?|no need to (?:send|include|add|bring|pack|put|order|ship)|(?:you )?(?:dont|do not) (?:have|need) to (?:send|include|add|bring|pack|put|ship)|cancel(?:led)?|remove|ditch|scratch|drop(?! [\ue000-\uf8ff]| (?:a|an|one|two|three|four|five|half) | off| ship| if| when| once| below| by| to\b)|(?:pass(?:ing)?|hold(?:ing)? off|hold back|go(?:ing)? easy|ease up) on(?: the)?|(?<!dont |do not |never )(?:lose|forget|ditching|dropping|removing|cancell?ing)(?: about)?(?: the)?|(?:not (?:a|big) fans?|sick|tired|had enough) of|not (?:interested in|into|keen on)|(?:cant|cannot|wont) (?:use|have|eat|sell|take)|no need for|(?:absolutely |definitely |strictly )?(?:zero|zilch|nada|nil|nix)|(?:we|i|weve|ive)(?: already)? (?:have |got |have got |carry |stock |bought |ordered |keep )?(?:already )?(?:(?:have |got )?(?:enough|plenty of|plenty|lots of|loads of|too many|too much|tons of))) (?=[a-z\ue000-\uf8ff])/g, "without "],
  [/\b(?:any ?thing|every ?thing|all|whatever) (?:but|except(?: for)?|other than|besides|minus)\b/g, "allbut"],
  // "Danish that isn't raisin", "bagels that aren't blueberry".
  [/\b(?:that|which) (?:isnt|arent|is not|are not|dont have|doesnt have)\b/g, "without"],
  [/\b(all|any|every) ([a-z]+) but\b/g, "$1 $2 without"],
  // "Keep the almond out", "with the almond left out", "Le Chef-free". The thing stays where it was, and what follows is wanted again.
  [/\b(?:keep|keeping|leave|leaving|take) (?:the |any |all )?([a-z]+(?: [a-z]+){0,6}?) (?:out|off)\b/g, "without $1 ; need"],
  [/\bwith (?:the |any |all )?([a-z]+(?: [a-z]+){0,6}?) (?:left|taken) out\b/g, "without $1 ; need"],
  [/\b([a-z]+) (?:left|taken) out\b/g, "without $1 ; need"],
  [/\b((?:hot ?dog |hamburger )?buns?|hot ?dogs?|le ?chef(?: bakery)?|natures? own|(?!(?:delivery|shipping|pickup|parking|is|it|this|that|for|get|be|any|one)\b)[a-z]+) free\b(?! (?:delivery|shipping|samples?|pickup|of|from))/g, "; without $1 ; need"],
  [/\bhold the\b(?!.*\b(?:until|till|til|for)\b)/g, "without"],
  [/\b(?:other than|besides|apart from|exclud(?:e|es|ing)|omit(?:s|ting)?|avoid(?:s|ing)?|skip(?:ping)?|leav(?:e|ing) (?:out|off)|free (?:of|from)|(?:nothing|none) (?:with|from|containing|by))\b/g, "without"],
  [/\bhot ?dogs? (?:rolls?)\b/g, "hotdog bun"],
  [/\b(?:ham)?burger rolls?\b/g, "hamburger bun"],
  [/\bhot ?dogs?\b/g, "hotdog"],
  [/\b(?:le|la) ?(?:ch|sh)(?:[ei]|ie|ei)ff?s?\b/g, "lechef"],
  [/\bs[vw]e?[nm] ?h[ae]r[dt]s?\b/g, "svenhard"],
  // "Chef Peter here" is a person.
  [/^chef$|\bchef (?=(?:bakery|brand|pricesheet|price|sheet|list)\b)/g, "lechef "],
  [/\bn[atu]{2,3}[rues]{2,5} own\b/g, "naturesown"],
  // The sheet's printed name.
  [/\bbreads? and snacks?\b/g, "snack"],
  // A place, not the snack packs.
  [/\b(for|at|to|in|our|my|the|a|new|school|hotel) snack (?:bars?|shops?|stands?|shacks?|trucks?|rooms?|counters?)\b/g, "$1 cafe"],
  [/\b(for|at|to|in|our|my|the|a|new) (?:sandwich|bagel|donut|muffin|cookie) (?:bars?|shops?|stands?|shacks?|trucks?|counters?|menus?)\b/g, "$1 cafe"],
  [/\bcoffee (?:shops?|houses?|stands?|trucks?|bars?)\b/g, "cafe"],
  // "The blueberry scone or the chocolate one" is two scones.
  [/\b(bagel|muffin|croissant|scone|cookie|danish|donut|brownie|cheesecake)(s?) ((?:(?!(?:no|not|without|except|allbut|minus)\b)[a-z;]+ ){1,4}?the [a-z]+) ones?\b/g, "$1$2 $3 $1"],
  // What the bread is for.
  [/\b(?:grilled cheese|cheese ?steaks?|(?:ham|egg|bacon) (?:and|n) cheese|peanut butter (?:and |n )?(?:jelly|jam)|pb ?(?:and )?j)s?(?: (?:sandwich(?:es)?|sandos?))?\b/g, "sandwiches"],
  [/\bpb\b/g, "peanut butter"],
  [/\bpancake (?=(?:breakfast|supper|social)s?\b)/g, ""],
  [/\bstrictly (?!no|zero)/g, "only "],
  // Wishes about the order. They never rule an item out.
  [/\b(?:no|not|without|except|minus) (?:(?:a|an|any|the|your|for) )*(?:(?:pric(?:e|es|ing)|quotes?)(?! (?:increase|hike|change|jump|rise)s?\b)(?! (?:is )?(?:needed |required |necessary )?(?:on|for) (?!(?:[a-z]+day|today|tomorrow|tonight|now|this|next)\b))|deliver(?:y|ies)|deliver(?:ed)?|shipping|invoices?|receipts?|rush|hurry|substitut\w*|subs|back ?orders?|deposits?|minimums?|contracts?)\b(?! ?(?:sheets?|lists?)\b)(?: (?:needed|required|necessary)\b)?/g, "pls"],
  [/\bnew york\b/g, "newyork"],
  // Not the start of "New York".
  [/\b(something|anything|stuff|things?|items?|whats|what is|try) new\b/g, "$1"],
  [/\btast(?:y|e|ie) ?[ck]akes?\b/g, "tastykake"],
  [/\bcheese cakes?\b/g, "cheesecake"],
  [/\bsno(?:w )?balls?\b|\bsno balls?\b/g, "snowball"],
  [/\bdo ?nuts?\b/g, "donut"],
  [/\bdonut powder(?:ed)?\b/g, "powdered donut"],
  [/\bmuffin mix(?:es)?\b/g, "muffin batter"],
  [/\b(?:petits? )?pains? au chocolate?s?\b|\bchocolatines?\b/g, "chocolate bar croissant"],
  [/\b(?:french |curly |steak |waffle )?fr(?:ies|ys)\b|\bfrench fry\b/g, "frenchfry"],
  [/\bhash ?browns?\b/g, "hashbrown"],
  [/\btater tots?\b/g, "tatertot"],
  [/\bwhite chips\b/g, "white chocolate chips"],
  [/\bswedish fish\b/g, "swedishfish"],
  [/\bbutter bread\b/g, "butterbread"],
  [/\b(cinnamon|sticky) buns?\b/g, "$1 roll"],
  [/\bprice ?(?:sheet|list)s?\b|\bpricing sheets?\b/g, "pricesheet"],
  [/\bair ?-?(?:flown|freight(?:ed)?)\b/g, "airflown"],
  [/\bpan de (sal|leche)\b/g, "pande$1"],
  [/\benglish muffins?\b/g, "englishmuffin"],
  [/\bstr(?:eudel|udle|uddle|oodle|udel)(s?)\b/g, "strudel$1"],
  [/\bcream puffs?\b/g, "creampuff"],
  [/\btres leches?\b/g, "tresleches"],
  [/\bbread ?sticks?\b/g, "breadstick"],
  [/\b(?:egg|spring|sushi|lumpia|california) rolls?\b/g, "otherroll"],
  [/\bdragon ?fruits?\b/g, "dragonfruit"],
  [/\bbitter ?melons?\b/g, "bittermelon"],
  [/\bpick(?:ing)? ?-?up\b/g, "pickup"],
  [/\b(dinner|hawaiian|kaiser|potato|soft|sub|hoagie|bread|sweet|french|italian|ciabatta) rolls?\b/g, "$1 breadroll"],
];

/** What each item is, from the last words of its name, plus other true names for the same thing. */
export const KINDS: [RegExp, string][] = [
  [/bagel$/, "bagel"],
  [/ciabatta/, "ciabatta bread"],
  [/loaf$/, "loaf bread"],
  [/buns$/, "bun bread"],
  [/croissant dough/, "dough"],
  [/croissant$/, "croissant pastry"],
  [/cheesecake$/, "cheesecake cake dessert"],
  [/cake$/, "cake dessert"],
  [/tiramisu/, "tiramisu"],
  [/brownie$/, "brownie dessert"],
  [/cookie$/, "cookie dessert"],
  [/muffin$/, "muffin"],
  [/batter$/, "batter"],
  [/roll$/, "roll pastry"],
  [/^puff pastry/, "puff pastry sheet"],
  [/dough sheet$/, "sheet"],
  [/scone$/, "scone pastry"],
  [/danish$/, "danish pastry"],
  [/claw danish$/, "claw"],
  [/napoleon$/, "napoleon pastry"],
  [/breakfast claw/, "claw pastry"],
  [/horns/, "horn pastry"],
  [/snails$/, "snail pastry"],
  [/donuts$/, "donut"],
  [/snowball$/, "snowball"],
];

/** What an item is made into or packed as. On its own it names nothing: "pizza dough" isn't croissant dough. */
export const FORMS = list("dough batter sheet pack square roll puff");

/** Foods and flavors that also turn up inside a name here. Typed alone, the items that name them are only close. */
export const FLAVORS = list("cheese cream butter peanut chocolate fudge nut almond blueberry banana apple oat chip cinnamon raisin custard cappuccino honey oreo hotdog hamburger bear mini large");

/** They help to sort, but a loaf without the word in its name is still what was asked for. */
export const SOFT = list("breakfast sandwich");

/** "Fish cake", "crab claw": the word before says it's another food. */
export const OTHER_BEFORE = list("fish crab rice shrimp ice beef pork chicken lobster sea toilet paper towel soap foil film layer tootsie salmon tuna turnip taro moon urinal baking cooling bed plastic wax parchment");
/** "Bread flour", "muffin tin": the word after says it's another thing. */
export const OTHER_AFTER = list("flour crumb crumbs tin tins pan pans mix mixes maker knife knives warmer soda juice milk sauce dressing syrup powder pudding liner liners board boards topper toppers box boxes bag bags cutter cutters patty patties meat machine oven mixer rack racks spread stuffing");

/** Breads and pastries a kitchen may ask for that aren't printed here. They only point at the bakery sheet. */
export const OTHER_BREADS = list(
  "tresleches mousse pandesal pandeleche ensaymada ensaimada sourdough brioche naan pita focaccia baguette batard boule rye pumpernickel challah flatbread lavash roti chapati paratha panettone stollen babka biscuit pretzel crumpet hopia monay malasada empanada " +
    "eclair profiterole tart strudel cannoli churro turnover cobbler pie tortilla titiyas titiya crouton breadstick breadroll kaiser hoagie bolillo toast waffle pancake cupcake cornbread englishmuffin creampuff phyllo filo panini",
);

/** The ones printed on IDI's Le Chef sheet. The rest are on neither bread sheet. */
export const ON_LECHEF = list("hoagie tresleches mousse sourdough");
/** The same for a kind that is on this page: a flavor or a size of it that only the sheet prints. */
export const ONLY_ON_LECHEF: [flavor: RegExp, kind: RegExp][] = [
  [/\bjalape(?:n|ñ)os?\b/, /\bbagels?\b/],
  [/\b(?:strawberr(?:y|ies)|spinach|kale|mini(?! ?mar(?:t|ket)s?\b))\b/, /\bcroissants?\b/],
  [/\b(?:mini(?! ?mar(?:t|ket)s?\b)|bran)\b/, /\bmuffins?\b/],
  [/\b(?:mini(?! ?mar(?:t|ket)s?\b)|raspberr(?:y|ies)|apricots?|assort\w*)\b/, /\bdanish(?:es)?\b/],
  [/\bwhite (?:choc|cookie|maca?d)|\bmaca?d[ae]mias?\b/, /\bcookies?\b/],
  [/\bdouble\b/, /\bbrownies?\b/],
];
/** The frank or the patty itself is on the Freeze sheet; the bun is here. */
export const ON_FREEZE = /\b(?:hotdogs?|hamburgers?)\b/;

/** Other makers and other words for breads and price lists. They match nothing; they only show that a sentence is a plain search. */
export const ABOUT_BREAD = list("glazed slider sliders pullman chocolat artisan bake bakes proofed proofing parbaked thaw thaws thawed thawing hostess entenmann entenmanns sara lee kings latest");

/** For one of those, the printed items nearest to it. */
export const KIN: Record<string, string> = own({
  tresleches: "cake", mousse: "cake", phyllo: "puff", filo: "puff", toast: "loaf", panini: "ciabatta", focaccia: "ciabatta", hoagie: "ciabatta", baguette: "ciabatta", breadroll: "bun", cupcake: "muffin", turnover: "danish", strudel: "danish", brioche: "bun",
});

/** Other ways to say a word that's printed on a sheet. */
export const SHEET_SAME: Record<string, string> = { veggie: "vegetable", veg: "vegetable", scallion: "onion", prawn: "shrimp", steak: "beef", seafood: "fish", berry: "blackberry", macaron: "macaroon", shiitake: "shitaki", mozarella: "mozzarella", bokchoy: "choy", capsicum: "pepper", frankfurter: "frank" };
/** Foods on none of the seven sheets when we read them, so it's Sales they ask. */
export const NO_SHEET = list(
  "frenchfry hashbrown tatertot chip swedishfish candy cracker popcorn iceberg veggieburger pumpkin corn pea peach plum nectarine cherry pomegranate tangerine calamansi kalamansi kangkong dragonfruit donne cassava breadfruit lemongrass okra pechay ampalaya bittermelon sitaw coconut guava lychee longan rambutan tamarind soursop jackfruit starfruit papaya persimmon jicama malunggay plantain watercress ricotta havarti tuna crab lobster squid octopus scallop clam oyster duck hazelnut goat ham jerky spam",
);
/** Words that describe one of those foods without turning it into something else. "Juice" and "sauce" aren't here. */
export const DESCRIBE = list(
  "fresh whole red green yellow white purple baby sweet organic local ripe seedless large small medium jumbo kettle corn bell russet roma vine gala fuji navel yukon gold napa butter blue goat cream american string snap hot bok tortilla airflown salad mixed smoked ground boneless skinless cooked raw peeled cherry button oyster round fuji honeycrisp granny smith delicious white dark semisweet bittersweet dijon whole grain instant",
);
/** What a food is made into, which no sheet prints: "potato salad", "chicken sandwich", "garlic powder". */
export const MADE_INTO = /^(?:salads?|sandwich(?:es)?|soups?|stews?|rolls?|sticks?|rings?|nuggets?|wraps?|pizzas?|pies?|powders?|juices?|sauces?|spreads?)$/;
/** These can follow it: "romaine hearts", "cheddar block". */
export const CUTS = list("leaf heart hearts slice sliced block wheel diced shredded grated bunch crumbled powder lb box case");

/** Real words that are near a word on this page, or start one, but mean something else. */
export const REAL = list(
  "bag bags ham pan can corn egg eggs rice better butler break hours hour house horse sweet sweets fresh crab cub clam claim coke beer wine meat milk mint mix party pasta pie place plate pork salt sauce shirt sheer short snake soap soda soup spice steak store storm sugar table towel train tray trays water whole white wheat wipe " +
    "case cases cane candy cans cheer cheers chess chest chew clean clear close closed cook cooks cooked cooking cool crust crush cream cup cups dry dish dishes down door dove hot butternut hotcake hotcakes pancake cupcake peas pear peach plum plan plane plain play point pony pound pounds powder power punch round route scone score snap snail start square street strict strip sushi swim sword tiles tire top total town " +
    // Everyday English that one or two slips would turn into an item or a food. From the 10,000 commonest words.
    "mine while network networks money write writes powered basic basics monday apply applied applies larger largest largely chinese opinion opinions grade grades battery batteries playing placing class classes classical peace stone stones theme themes chart charts charged brief briefs filed scene scenes scope broad romance romania pearl grace desert deserts lecture lectures graph graphs raising barry manga routine routines cricket remained stack stacks charm charms basin newport sheep bride donna breed breeds stolen carroll grave chelsea boulder chassis hamburg cindy apparatus rebound greene varied varies " +
    "loan roll role rolls rose bake baker baked baking bear bears beard board bond bone bonus box boxes bread breads bean beans beef blue black butter batter bottle bottles banner bandage crunchy frost frozen freeze freezer mufti muffler danger double daily donate dough donor packed packaged packing wrapped",
);

/** Things people order beside food. With the foods, they're what an unanswered part of an order is worth naming for. */
export const GOODS = list(
  "napkin towel tissue toilet paper cup plate bowl lid straw fork spoon knife utensil glove foil wrap container bag box tray candle tablecloth soap bleach detergent " +
    "rice noodle ramen pasta spaghetti macaroni flour sugar salt pepper oil vinegar sauce ketchup relish mustard mayo mayonnaise dressing syrup jam jelly honey spice soup broth cereal oatmeal bean lentil spam corned jerky " +
    "milk cream yogurt juice soda coke pepsi sprite water tea coffee beer wine drink ice creamer popsicle gelato ube kimchi tofu lumpia dumpling pizza taco burrito nacho fry fries nugget patty burger salad snack chip cracker popcorn candy gum",
);


/** Leaving one of these out also leaves out the names that all but say it. */
export const IMPLIES: Record<string, string[]> = own({ chocolate: ["fudge", "oreo", "brownie"], sesame: ["everything"], dough: ["puff"], cheese: ["cheesecake"], fruit: ["blueberry", "banana", "apple", "raisin"], berry: ["blueberry"] });

/** Names that don't say a flavor many of them have. With that flavor ruled out, these are left out and the page says why. */
export const MAYBE: Record<string, string[]> = own({ chocolate: ["frosted", "snowball", "tiramisu"], almond: ["claw"] });

/** Things nobody bakes into a bread, so a "no" to one of these takes nothing off the list. */
export const BESIDE = /^(?:napkin|towel|tissue|toilet|paper|cup|plate|bowl|lid|straw|fork|spoon|knife|utensil|glove|foil|candle|tablecloth|soap|bleach|detergent|rice|noodle|ramen|pasta|spaghetti|soda|coke|pepsi|sprite|beer)$/;

/** Eggs, meat and seafood. IDI's own sign-up form lists them; this page's list is breads and pastries. */
export const OTHER_SALES =
  /\b(?:eggs?|rib ?eyes?|sirloin|t bones?|porterhouse|tenderloin|filet mignon|(?:short|spare|baby back) ?ribs?|oxtails?|pork (?:belly|chops?|butt|shoulder|loin)|lechon|longani[sz]as?|tocino|chorizo|kielbasa|turkey tails?|(?:chicken )?(?:wings|thighs|drumsticks|leg quarters)|duck|goat|veal|ahi(?: tuna)?|mahi(?: mahi)?|marlin|wahoo|ono|snapper|grouper|parrot ?fish|milk ?fish|bangus|mackerel|sardines?|cod|halibut|catfish|swordfish|calamari|crawfish|sashimi|poke|(?:ground )?(?:beef|pork|turkey|chicken|lamb)|chickens?|poultry|meats?|seafood|shellfish|steaks?|ribs|brisket|bacon|ham|sausages?|salmon|tuna|fish|shrimps?|prawns?|crabs?|lobsters?|squid|octopus|scallops?|mussels?|clams?|oysters?|tilapia|mahi)\b/;

/** How something comes, which the list doesn't print for anything: things on or around it, and what it's like. Nothing here is in the food, except icing. */
export const TOPPINGS = list("icing frosting glaze sprinkle sprinkles topping toppings drizzle crust crusts wrapper wrappers wrapping packaging sticker stickers label labels logo logos plastic");
export const LOOKS = list("sliced unsliced presliced cut precut uncut split scored frozen thawed defrosted refrigerated chilled iced glazed toasted grilled parbaked proofed preproofed wrapped unwrapped bagged fresh stale old warm hot cold soft hard dry moist dense fluffy flaky crusty crispy chewy crumbly sticky gooey burnt burned dark overbaked underbaked thick thin tall flat long short big small huge tiny organic local imported homemade handmade artisan broken crushed smashed squashed expired greasy oily heavy rich");
/** Rows whose names say they're iced. */
export const ICED = /\bfrosted\b/i;
