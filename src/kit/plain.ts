/**
 * Tells a plain search or order ("2 cs brisket for Friday") from a sentence that might mean anything ("the brisket has to go").
 *
 * No list of refusals is ever finished: "we're cutting brisket", "brisket stays home", "I changed my mind about brisket".
 * So this works the other way round. It knows the words people use to look for things and to order them.
 * A word it doesn't know, beside a product, means we may have misread the sentence.
 *
 * Use it last, after `dietRequest`, the site's own "leave out" reading and `saysNo`:
 * Give it what's left after that reading ("brisket, no ribeye" is read, so pass "brisket").
 *   If it returns words and the search matched something, list nothing. Say "We may have read that wrong, so we haven't guessed.",
 *   offer Ask with their words, and a button, "Show what we matched", that lists the matches. A new search closes it again.
 */

import { FOODS, withoutHarmless } from "./diet.ts";

/** Words that only ever help a search or an order along. Nothing here can turn one into a "no": so no "go", "back", "less", "hold", "was" or "over". */
const HELPERS =
  "a an the this these those some any all each every both another more extra please pls plz thanks thank thx salamat arigato hi hello hey hafa adai buenas good morning afternoon evening day sir maam team guys there here " +
  "i im id ill ive we were weve wed well us our ours my mine me you your yours u ur ya yall it its they them their someone somebody anyone anybody who " +
  "do does did is are be am can could would will may might should have has having got get getting gotta need needs needed needing want wants wanted wanting wanna looking look find finding search searching shop shopping interested " +
  "buy buying purchase purchasing order orders ordering ordered reorder restock stock stocked instock carry sell sells selling supply supplies supplying supplier suppliers offer offers provide deliver delivers delivered delivery deliveries ship shipped shipping send sending bring pick pickup picking collect give gimme add adding include including included " +
  "take make makes made making start starting set help know tell show see check ask asking quote quotes quotation price prices pricing priced cost costs much many long often soon asap urgent rush how what whats which where wheres when whens why kind kinds type types sort sorts size sizes sized brand brands flavor flavors flavour flavours color colors options option choice choices selection variety varieties assorted mix mixed match list menu catalog catalogue catalogs brochure sample samples sampler info information details detail item items product products line lines goods stuff things thing " +
  "and or plus also with for of to in on at by from near around about per into inside than as if so then too same similar like such eg ie etc vs versus between only just maybe probably possibly actually really very quite exactly approx approximately roughly up least most max maximum minimum min at total altogether together separate separately either " +
  "one two three four five six seven eight nine ten eleven twelve twenty thirty forty fifty hundred dozen dozens half halves quarter quarters third couple few several single singles double triple pair pairs set sets lot lots bunch enough plenty amount amounts quantity quantities qty number numbers no# " +
  "case cases cs box boxes boxed bx carton cartons ctn ctns crate crates pack packs pk pks packed packs packaged packaging package packages bag bags bagged sack sacks sacked bundle bundles bin bins bulk pallet pallets container containers can cans canned bottle bottles bottled jar jars jug jugs tub tubs tube tubes tin tins tray trays flat flats sheet sheets roll rolls sleeve sleeves stick sticks bar bars piece pieces pcs pc pce ea unit units count ct ctn loaf loaves slice slices sliced block blocks brick bricks wheel cup cups bowl bowls plate plates head heads bib bibs keg kegs tank tanks drum drums pail pails bucket buckets cylinder cylinders refill refills pouch pouches packet packets portion portions portioned serving servings " +
  "oz ozs ounce ounces lb lbs pound pounds pounder g gr gram grams kg kgs kilo kilos kilogram ton tons gal gals gallon gallons qt qts quart quarts pt pint pints l lt ltr liter liters litre litres ml cl fl in inch inches ft feet foot cm mm sq x by dz doz pk wt weight weigh weighs " +
  "am pm noon midnight today tonight tomorrow tmr tmrw now later week weeks weekly weekend weekends month months monthly year years yearly daily next every hour hours minute minutes early late before after until till during monday tuesday wednesday thursday friday saturday sunday mon tue tues wed weds thu thur thurs fri sat sun mondays tuesdays wednesdays thursdays fridays saturdays sundays january february march april june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec christmas xmas thanksgiving easter eve halloween valentines fourth holiday holidays season seasonal new years summer lent liberation " +
  "breakfast lunch dinner brunch supper snack snacks dessert desserts meal meals party parties wedding weddings birthday birthdays christening baptism baptismal fiesta fiestas nobena novena rosary funeral fundraiser fundraisers event events festival fair carnival bbq bbqs barbecue barbeque picnic beach graduation reunion shower baby anniversary potluck banquet buffet catering cater cocktail reception conference meeting concert game games tournament sale " +
  "restaurant restaurants resto cafe cafes coffee shop shops store stores market markets supermarket supermarkets grocery groceries mart minimart hotel hotels motel resort resorts bar bars club clubs pub kitchen kitchens bakery bakeries school schools daycare preschool church churches hospital clinic clinics office offices company business businesses base military navy army marine marines corps airforce coast guard government gov govguam agency agencies boat boats ship ships truck trucks foodtruck cart stand stands stall booth gym gyms spa salon laundry laundromat farm ranch team teams crew staff employees workers people persons person guests guest customers customer kids kid children child students student families family friends adults adult head bowling alley pool poolside room rooms bathroom bathrooms restroom restrooms lobby front desk vending machine machines cooler coolers freezer freezers fridge fridges refrigerator warehouse warehouses home house housekeeping cafeteria canteen deli counter " +
  "guam guams saipan tinian rota cnmi palau yap chuuk pohnpei kosrae majuro kwajalein marshall marshalls micronesia fsm hagatna agana tamuning tumon harmon dededo yigo mangilao barrigada mongmong toto maite sinajana agat santa rita asan piti chalan pago ordot yona talofofo inarajan merizo umatac malesso hagat island islands islandwide local locally village villages north south central upper lower downtown route road street marine drive address location located map directions " +
  "open opens opening closed close closing owner manager chef chefs cook cooks buyer buyers account accounts credit card cards cash check cheque invoice invoices terms payment pay net wholesale wholesaler wholesalers retail distributor distributors discount discounts deal deals special specials promo promotion promotions cheap cheaper cheapest affordable budget best better popular favorite favourites top quality premium standard regular basic classic original traditional usual normal real whole complete full empty " +
  "phone telephone number call text email contact talk speak message website online facebook instagram whatsapp " +
  "large lg big bigger biggest huge giant jumbo xl xxl extra medium med md small sm smaller smallest mini tiny little short shorter tall taller thick thicker thin thinner wide wider narrow long longer longest heavy light round square rectangular oval flat deep shallow high low high heavyweight lightweight duty individual individually wrapped family king super mega regular " +
  "fresh frozen chilled cold hot warm iced refrigerated dry dried wet raw cooked uncooked precooked pre ready eat made baked unbaked fried grilled grilling smoked smoking roasted roasting steamed steaming boiled toasted toasting seasoned unseasoned marinated breaded unbreaded battered salted unsalted sweetened unsweetened sweet sour salty spicy mild bitter plain natural organic ripe unripe green red white black brown blue yellow orange purple pink gold golden silver clear colored dark lean tender juicy soft hard crispy crunchy chewy smooth chunky creamy thickcut cut cuts chopped diced shredded grated ground minced cubed crushed peeled unpeeled deveined boneless bonein bone skinless skinon skin seedless seeded shelled shell headless pitted halved quartered split trimmed untrimmed mashed pureed powdered instant concentrate concentrated imported domestic american usa us japanese korean chinese filipino philippine hawaiian chamorro chamoru italian mexican french spanish thai vietnamese indian asian european australian zealand " +
  "food foods drink drinks beverage beverages meat meats seafood fish produce vegetable vegetables veggie veggies veg fruit fruits dairy bread breads grain grains rice noodle noodles pasta sauce sauces soup soups salad salads spice spices seasoning seasonings condiment condiments oil oils cheese milk water juice juices soda sodas tea teas egg eggs butter sugar flour salt pepper ice cream cake cakes pie pies cookie cookies candy candies chips cracker crackers cereal cereals sandwich sandwiches burger burgers pizza pizzas taco tacos hotdog hotdogs steak steaks sausage sausages stew curry kelaguen kelaguin finadene pancit lumpia adobo kare sinigang tinala musubi sushi sashimi ramen udon bento katsu teriyaki tempura chowder chili barbeque smoothie smoothies shake shakes " +
  "thigh thighs drumstick drumsticks wing wings breast breasts leg legs rib ribs loin tenderloin ribeye sirloin brisket chop chops patty patties nugget nuggets filet fillet fillets spam corned hash bologna salami pepperoni frank franks wiener wieners ham bacon anchovies tilapia mahi bangus milkfish balut " +
  "lettuce iceberg romaine leaf spinach cabbage kale carrot carrots celery cucumber cucumbers tomato tomatoes potato potatoes onions broccoli cauliflower zucchini squash eggplant pumpkin corn cob pea peas beans bean okra radish ginger garlic cilantro parsley basil rosemary scallion scallions avocado avocados apple apples banana bananas grape grapes mango mangos mangoes papaya pineapple pineapples melon melons watermelon cantaloupe honeydew honeydews peach peaches pear pears plum plums kiwi kiwis strawberry strawberries blueberry blueberries raspberry cherry lemon lemons lime limes dragon dragonfruit calamansi coconut raisin raisins applesauce olives pickles relish mushrooms taro ube " +
  "mayo mayonnaise ketchup mustard vinegar soy shoyu syrup jam jelly honey peanut almond maple vanilla chocolate caramel cinnamon oatmeal oats spaghetti macaroni mac yogurt cheddar mozzarella parmesan provolone swiss tortilla tortillas pita bagel bagels bun buns croissant croissants muffin muffins donut donuts danish brownie brownies pudding dough crumb crumbs crouton croutons toast popcorn pretzel pretzels waffle waffles pancake pancakes cone cones shortening baking powder purpose stuffing gravy broth bouillon puree wine beer liquor sprite coke cola pepsi sparkling purified drinking energy electrolyte calorie calories sodium " +
  "certified usda grade prime fed grass style label come comes coming time times under dollar dollars life shelf mom pop public tourist tourists resale trip fishing movie night available emailed arrive arrives containers origin country difference recommend last lasts run stay stays sold prefer w th st nd rd r n " +
  "may ba kayo po ng ang magkano meron mayroon kayong gusto bili bibili pabili sana kao guaha guahu guaguan si yuus maase con de la el los las del y quiero necesito tiene tienen cuanto cuesta " +
  "paper plastic foam glass metal steel stainless wooden wood aluminum foil cleaning cleaner cleaners soap detergent sanitizer napkin napkins towel towels tissue gloves glove utensil utensils fork forks spoon spoons knife knives straw straws lid lids equipment supply tool tools";

/** Who it's for, what the occasion is and where it's going. Names of people, events and places, so none of them can refuse anything. */
const OCCASIONS =
  "mom moms mother mothers mum dad dads father fathers parent parents grandma grandmas grandpa grandparents grandmother grandfather nana tata auntie aunty aunt uncle cousin cousins brother brothers sister sisters son sons daughter daughters husband wife wifes girlfriend boyfriend fiance bride groom nephew niece neighbor neighbors roommate roommates coworker coworkers colleague colleagues boss coach teacher teachers baker bakers caterer caterers waiter waiters bartender server servers barista supervisor assistant secretary intern interns naval professor principal pastor priest father nurse nurses doctor doctors soldier soldiers sailor sailors airmen troops veteran veterans senior seniors elder elders toddler toddlers infant infants teen teens teenager teenagers boy boys girl girls men women man woman lady ladies guy resident residents villagers villager mayor mayors volunteer volunteers member members player players patient patients inmate inmates passenger passengers visitor visitors driver drivers firefighters police contractor contractors carpenters " +
  "grab recital recitals hula dance dancers dancing photo photos booth costume communion confirmation luncheon luncheons gala social mixer tasting popup bazaar flea auction raffle exhibit exhibition reopening swearing inauguration audit inspection quinceanera quince debut cotillion prom homecoming orientation retirement sleepover playdate reveal engagement anniversaries bake bakesale marathon triathlon run race regatta practice soccer football baseball softball basketball volleyball golf tennis rugby wrestling swim swimming league leagues playoffs championship finals field scout scouts camp camps camping hike hiking bingo karaoke trivia movie film concert show expo tradeshow convention seminar workshop training retreat ceremony blessing mass service vigil wake memorial choir youth ministry parish congregation sunday festival parade block housewarming thirtieth superbowl july new noche buena simbang gabi despedida mothers fathers liberation chamorro month labor memorial president presidents independence hanukkah ramadan eid diwali lunar mardi gras typhoon storm hurricane emergency " +
  "class classes classroom classrooms course culinary college university campus uog gcc gdoe doe pta ptso ptsa jrotc rotc rotary lions elementary middle dorm dorms barracks galley commissary exchange housing mess dining hall halls ballroom terminal airport lounge lounges airline airlines cabin port harbor marina dock docks yacht cruise charter tour tours tourism villa villas condo condos apartment apartments airbnb rental rentals garage garden park parks playground pavilion stage theater theatre cinema arcade museum library courthouse capitol embassy courts court mall malls plaza gas station stations kiosk concession concessions concessionaire snackbar drivethru franchise chain bistro diner diners grill grille eatery eateries izakaya teppanyaki steakhouse pizzeria creamery brewery nightclub nightlife construction site sites jobsite project projects factory plant plants workshop studio salon barbershop dialysis nursing hospice rehab shelter pantry nonprofit charity foundation association organization org club union " +
  "hyatt hilton dusit nikko westin sheraton outrigger rihga lotte tsubaki fiesta inn costco payless kmart ypao matapang gun beach paseo ypaopao latte heights macheche airai koror babeldaob garapan susupe chalankanoa andersen aafb nbg nctams blaz nimitz polaris orote finegayan dodea micronesian marianas mariana saipanese palauan chuukese asia hawaii honolulu philippines manila japan korea okinawa australia mainland states america";

/** Everyday words of asking and planning. */
const ASKING =
  "usually normally typically basket baskets hamper hampers gift gifts giveaway giveaways hav wanting try trying tried asked asks asking think thinking thought plan plans planning planned hope hoping wonder wondering curious question questions quick quickly idea ideas suggest suggestion suggestions recommendation recommendations advice advise prefer preferably ideally hopefully possible please kindly dear regards sincerely cheers greetings hiya welcome " +
  "pax charge charges charged bid bids bidding tender proposal proposals bringing love loves loved loving enjoy enjoys enjoyed feed feeding feeds serve serves served fill filling host hosting hosted celebrate celebrating launch launching expand expanding grow growing increase increasing double doubling up stocking heard hear hearing read reading noticed found googled referred recommended told mentioned word " +
  "that these which whose what's something anything everything everywhere anywhere somewhere someplace place places everyone everybody anybody people group groups first second third fourth fifth once twice again around across along big great nice awesome amazing delicious yummy tasty favorite beautiful pretty cute fancy fun simple easy proper decent ok okay yes yeah yep sure " +
  "money cost cents bucks compare comparable comparison match matching competitive carries stocks makes made making maker makers producer producers grower growers importer importers vendor vendors source sources sourcing sourced supplied quantity volume tier minimums case-price unitprice monthly biweekly fortnight recurring standing routine schedule scheduled scheduling date dates calendar deadline within least ahead advance soonest earliest latest starting begin beginning beginner started turning turns years-old old birthday heat humidity humid weather sun outdoor outdoors indoor inside outside car van storage store storing kept thaw thawing thawed defrost reheat reheating heating oven microwave stove grill fryer fryers mixer machine";

const KNOWN = new Set(`${HELPERS} ${OCCASIONS} ${ASKING}`.split(/\s+/));

/** Phrases that are safe whole, though a word in them isn't: "do you still have", "once a week", "croissants to go with coffee". */
const SAFE = [
  // Who's writing: "John here from Island Grind.", "this is Ana with Tumon Bay Cafe", "for Bayside Grill"
  /^(?:(?:hi|hello|hey|hafa adai|good morning|good afternoon)[ ,!]*)?(?:this is |its )?[a-z]+(?: [a-z]+)? (?:here )?(?:from|at|with|of) (?:[a-z&]+ ?){1,4}(?=[.,!?;\n])(?<=\b(?:here|this is|its) .*)/g,
  /\b(?:at|from|for|with) (?:the )?(?!(?:the|our|my|a|an|your|this)\b)[a-z]+ (?:[a-z]+ )?(?:cafe|restaurant|grill|bakery|diner|bistro|hotel|bar|resort|coffee shop|bbq)\b/g,
  /(?:^|[.!?,;\n] ?)(?:getting |we are |were )?low on\b/g,
  /\b(?:would|will|does|do|can) (?:the |it |this |that )?(?:\w+ )?work (?=(?:in|for|with|on) )/g,
  /\b[a-z]+ [a-z]+ (?:said|says|told (?:me|us)) (?:that )?(?=(?:youre|you (?:are|have|sell|carry|stock)|to (?:call|ask|try))\b)/g,
  // "still need that quote", "where do I put the rinse aid", "running a snack stand"
  /\bexplain (?!why\b)|\b(?:for|at) (?:a|an|the|my|our) (?:\w+ )?venue\b/g,
  /\bstill (?=(?:need|want|waiting|looking|interested|hoping)\b)|\bwhere (?:do|should|can|does) (?:i|we|it|the \w+) (?:put|go)\b|\b(?:running|run|runs) an? (?:\w+ ){1,2}(?:stand|truck|shop|booth|cafe|kitchen|store|business|bakery|market)\b/g,
  // "hold 3 cases for me until Saturday", "Thursday's drop", "is 6 cases enough for 150"
  /\bhold (?=.{2,40} for (?:me|us) (?:until|till|til)\b)|\b(?:mon|tues|wednes|thurs|fri|satur|sun)days? drop\b|\bis (?=\d[^,;.]{2,40} enough\b)(?=.*)|(?<=\b\d+ (?:cs|cases?|boxes|bags|lbs?) (?:of )?(?:\w+ ){1,4}(?:is )?)enough\b/g,
  // "goes through 300 a week", "burned through the soy sauce", "hooked on", "you're the place for"
  /\b(?:go|goes|going|went|burn|burns|burned|burning|run|runs|ran|blow|blew|tear|tore) through (?=(?:about |around |like |almost |nearly |over )?(?:\d|a (?:lot|ton|case|dozen)|the \w|our \w|so much|tons|cases|bags|boxes))/g,
  /\bhooked on\b|\b(?:youre|you are|yall are) the (?:place|people|ones?|guys|best) (?=for|to|in)|\bquick q\b|\b(?:last|this) (?:year|month|week|time) we (?:bought|ordered|got|had) (?=\d)/g,
  // "my sister says yours is the best", "sent me to get", "we use a lot of", "is it too late to order", "can the driver bring"
  /\b(?:my|our|the) \w+ (?:says|said) (?=(?:your|yours|you|its|these|we|they)\b)|\bsent (?:me|us) (?=to|for|over|here)|\bcoming over\b|\b(?:we|i|they|you) (?:also |usually |normally |mostly |always )?use (?!up\b|another|other|someone|a different|to\b)|^use (?=.{2,30} for (?:our|my|the)\b)|\bis it too late (?=to (?:order|get|add|buy))|\bcan the (?:driver|truck|office|store|kitchen|bakery|warehouse|delivery guy) (?=(?:bring|deliver|call|make|pack|slice|hold)\b)|\bvenmo\b|\bmr\b|\bmrs\b/g,
  // "shrimp big enough to stuff", "whatever limes look good", "call me before you load it", "come tossed in anything"
  /\b(?:big|large|small|thick|thin|soft|good|long|wide|strong) enough (?:to|for)\b|\bwhatever (?=(?:\w+ ){1,3}(?:looks?|is|are|you) )|\bbefore (?:you|u|they) (?:load|leave|ship|deliver|pack|send|head)(?: (?:it|them|out|up))?\b|\b(?:come|comes|sold|served) tossed (?:in|with)\b/g,
  /\b(?:do|does|are|is|will) (?:you|u|ya|yall|you guys|they|it) still (?:have|carry|sell|stock|get|make|offer|open)\b/g,
  /\bback (?:in stock|door|dock|gate|entrance|order|office|kitchen|of (?:the )?(?:house|building|store))\b|\bwhen (?:will|are|is|do|does)\b.{1,40}\bback$/g,
  /\b(?:go|goes|going) (?:well |good |great |nicely |best )?with\b|\b(?:go|going|run|went) through (?=(?:about |around )?\d|a (?:lot|ton|case|dozen))/g,
  /\bthat (?:will |can |would )?(?:hold|holds) up\b|\bhow long (?:do|does|will|can) (?:\w+ ){1,4}(?:keep|last|hold)\b/g,
  /\b(?:almost|nearly|about) out of\b|\brunning low on\b|\b(?:just|recently) moved (?:here|to|back|from)\b/g,
  /\bthrowing (?:a|an|my|our) \b|\b(?:farewell|sendoff|send off|going away) (?=party|dinner|lunch|event|brunch)|\bschool board\b|\b(?:photo|movie|film|video) shoot\b/g,
  /\b(?:in[ -]laws?|break ?room|down to (?:our|my|the) last)\b|\b(?:any|some) (?:\w+ ){1,4}left\b(?= ?(?:$|\?|in stock|for))|\bsomething close(?: to (?:it|that|this|them))?\b|\bbeen asking\b/g,
  /\b(?:swing|drop|stop|come|pass) by\b(?= (?:with|and|to|for|at|today|tomorrow|this|on)\b)|\bany chance (?=(?:you|u|we|i)\b)|\bfollow(?:ing)? up on\b|\bshort notice(?:,? but)?\b|\bcom(?:e|es|ing) (?:our|my|this) way\b|\b(?:after|at|from|for|to) work\b|\bworking (?=(?:in|on|at|late|outside|all|the)\b)/g,
  /\b(?:can|could|will|would) (?:you|u) drop (?:it |them )?off\b(?!.* from\b)|\bdropped (?:off )?at\b|\brunning late\b|\bco ?2\b|\b(?:it|this) (?:is|s) (?=[a-z]+ (?:from|at|with)\b)|\bhook up\b/g,
  /\b(?:by any|any) chance\b|\bgave (?=me|us)|\bput (?:me|us) down for\b|\bput(?:ting)? together\b|\bhook (?:me|us) up\b|\bhows it going\b|\b(?:drop|dropping) off (?=an? |some |the |\d)|\b(?:running|getting) (?:\w+ )?low on\b|\bcall (?:me|us) back\b|\bsave (?:me|us) (?=an? |some |the |\d)|\bready to go\b|\bbig \w+ (?:\w+ )?fan\b(?= |$)|\bbest way to\b|\b(?:running|run|doing) (?=an? (?:promo|special|sale|event|booth|stand|daycare|store|shop|cafe|school|hotel|restaurant|small|little|new|food|b and b))|\bwhatever (?=(?:size|kind|brand|type|flavou?r|you (?:have|got)|is (?:in stock|available|cheapest)))|\byoure (?=(?:outside|here|open|ready|close|near|on the way)\b)|\bwhen (?:you|u) get a chance\b|\bspot price\b|\bobsessed with\b|\btrying to figure\b|\bbreak(?:ing)? down (?=(?:the |your )?(?:price|cost|bill|quote))|\bhappen to (?=have|carry|sell|stock|know)|\bswears? by\b|\benough for (?=\d|\w+ (?:people|guests|kids))|\balready (?=cut|sliced|cooked|made|baked|seasoned|marinated|packed|frozen|portioned)|\bwas (?:so |really |very )?(?:perfect|great|good|amazing|delicious|awesome)\b|\bswing past\b|\bset aside\b|\b(?:put|set) (?=.{2,30} aside for (?:me|us)\b)|(?<!\b(?:good|set|fine|okay|ok) )\bon hand\b|\b(?:would|will|does) (?=(?:\w+ ){1,3}work (?:for|as|in|with) )|\bwork (?=(?:for|as) an? )|\baccept (?=\w+ for\b)|\bcan (?:i|we) use (?=\w+ (?:for|to (?:buy|pay|order))\b)|\bwhen (?=(?:\w+ ){1,3}(?:lands|arrives|comes in)\b)|\blands\b(?= ?(?:$|on|by|before|in|at|this|next|tomorrow|today))/g,
  /\bthrow(?:ing)? in (?=an? |some |\d)|\b(?:put|adding|add) (?=.{2,40} (?:on|to) (?:our|my|the) (?:\w+ )?(?:order|menu|tab|account|list|quote|invoice)\b)|\bcan we go to (?=\d)|\bleft (?:from|in stock|over from)\b|\bsaw (?=.{2,40} (?:on|in|at) [a-z])|\bon the way\b|\bdown here\b|\b(?:pick|picking) (?:it |them )?up .*ourselves\b|\bbut want to (?=order|buy|try)|\balmost empty\b|\b(?:storm|typhoon) hits\b|\border direct\b|\bput an? (?=.{2,30}\b(?:machine|cooler|fridge|freezer|display|rack)\b)/g,
  /\b(?:keep|keeps|kept) (?:asking|coming back) for\b|\bbeen (?:looking|searching|trying|hoping|wanting)\b|\bsaw (?:your|you)\b/g,
];

/** "can go", "all set", "good on": two harmless words that aren't harmless together. */
const TOGETHER = /\bis for (?:amateurs|losers|rookies|chumps|the birds)\b|\b(?:yuck|yucky|eww*|ick|blech|haters?)\b|\bsmells? like\b|\bcome collect\b|\bcollect (?:this|that|your)\b|\bend (?:the|our|my|this) (?:\w+ ){0,3}(?:contract|subscription|order|deal|service|account)\b|\bdoes (?:anyone|anybody) (?:even |actually |really |still )?(?:like|want|use|need|buy|eat|drink)\b|\blast thing (?:this|our|my|the|that) \w+ needs?\b|\bexchange (?:the|this|my|our|these|\w+(?: \w+)? for)\b|\b(?:i|we) thought (?:i|we) (?:wanted|needed|liked)\b|\bdo (?:we|i|they) (?:really |even )?have to (?:take|buy|get|keep|use|order|eat|drink)\b|\bhard to (?:love|like|justify|swallow)\b|^(?:please |just |lets )?bin (?:the|that|this|those|all|my|our)\b|\bstays? (?:in|at|on|with) (?:your|the)\b|\b(?:list|menu|page|everything|all|anything) bar (?:the )?\w+(?: \w+){0,2}$|^(?:please )?bump .* (?:from|off) (?:the|our|my)\b|\bi said\b|\blook (?:at|into) (?:the|my|our|this) (?:\w+ ){1,3}(?:charges?|bill|invoice|refund)\b|\bnormal for\b.* to (?:smell|taste|look|leak|be)\b|\band (?:i|we) broke\b|\b(?:a|the) break\b.*\bfrom\b|\bstay(?:s|ing)? with (?:you|them|us)\b|\bare \w+(?: \w+)? (?:required|needed|necessary)$|\b(?:please|pls|thanks|buns|rolls|cases?|lbs?|cs) can the \w+$|\bdo we need \w+(?: \w+)? really$|\b(?:we|i|lets|please|had to|have to|need to|want to) (?:just )?cut (?!of\b|up\b)|\bcut (?:\w+ ){1,3}(?:from|off) (?:the|our|my|this)\b|^(?:so )?do (?:we|i) (?:(?:really|even|still|actually) )?(?:need|want|have to have)\b(?! (?:to|an?|new|any) )|^(?:please )?can the \w+(?: \w+)?$|^(?:is|are) .*\b(?:required|needed|necessary|really|that good)$|\b(?:who (?:says|said|even|cares)|(?:is|are|its|theyre) (?:just |pure |total |such )?(?:garbage|trash)|have to have|last thing (?:i|we) (?:need|want)|(?:last|yesterdays) years? news|all (?:this|that|these|those) [a-z]+$|who (?:drinks|eats|buys|uses)|we sold (?:the|our)|going with (?:another|a different|someone)|(?:looking for|want|need) an? (?:good )?replacement for (?!the|my|our|an?\b)|that beats?|un ?load|proof$|like (?:yesterdays (?:trash|news|garbage)|a hole)|(?:vacation|break|rest|holiday) from|sub (?:something|anything|it|them|out)|(?:alternatives?|substitutes?|replacements?)$|and (?:us|me|i|we) (?:are|were|r) (?:finished|done|through|over|history|enemies|breaking|divorced)|as much as an?|life after|buyers? for (?:our|my)|(?:making|makes?|made) (?:people|everyone|everybody|kids|folks) (?:ill|sick)|to (?:our|the|a|your) competitors?|take a (?:hike|rest|break|vacation)|the boot|get out of|out of (?:my|our|the) (?:walk ?in|store|shop|kitchen|house|freezer|fridge|life|way)|(?:everything|anything|list|menu|lot) (?:(?!our|your|the|my|a)\w+ ){0,3}bar (?!in|on|at|for|and|or|with|by|near|soap|stools?|mix|food|snacks?|suppl\w*|needs?|wants?|is|has|orders?|menu|owner|manager)[a-z]+$|send .*\bpacking|elses? (?:truck|store|shop|menu|order)|ever (?:get|taste) (?:better|good)|be any [a-z]+er|(?:my|our) money (?:for|on|back)|good (?:on|for now|with(?:out)?)|all (?:set|good) (?:on|for|with)|set (?:on|for|with) (?:the )?|plenty|enough|too [a-z]+|stays? (?:home|out|away|behind)|credit (?:for|on|us|me)|hold(?: the)? \w+$|spare (?:us|me)|left behind|trade (?:the|our|my|in)|people who (?:like|want) (?:it|them)|keeps? (?:showing|turning|popping) up|(?:other|another|different|new) (?:supplier|vendor|distributor)|cut (?:from|out)|(?:only|just) (?:if|when)|used to|make(?:s)? (?:me|us|him|her|them)|take(?:s)? (?:it|them|that|this|those)|as if|like i(?:ve)? (?:said|told)|close(?:d)? (?:to|on)|why (?:is|are|do|does|did|would|the)|who (?:would|wants?|needs?|sent|ordered|put)|once bitten|been there|g[eo]t sick|yeah right|wrong (?:order|item|one)|sat (?:on|in|there|around)|chopping block|(?:tried|used|made|loved) .*(?:and|but)|(?:last|first|only|one) time .*(?:was|were|made|got|had)|(?:made|make|makes) (?:people|everyone|everybody|my|our|customers|guests|kids)|be fine with|full of|from (?:another|a different|some(?:where|one)|other)|for (?:the )?(?:garbage|trash|others)|th(?:ink|inking|ought) (?:again|twice)|second thoughts?|(?:my|our|the|his|her|their) \w+ (?:supplies|brings?|provides?|sells?|makes(?! an? (?:loud|weird|funny|strange|awful|grinding|odd)| (?:noise|noises))|got us)|in place of|maybe later|later maybe|(?:we|i) sell|(?:im|i am|were|we are) selling|sell (?:you|u|to you)|(?:send|give) .*(?:home|(?:some|any)one|other (?:store|shop|place|branch)))\b/;

/** A word that spoils even a plain ask: "I need the Sprite gone", "can we get coke, kidding". */
const SPOILS = /\b(?:gone|gon|rid|off|out|away|back|instead|than|without|never|none|nobody|nothing|no|not|nope|stop\w*|quit\w*|enough|less|fewer|lose|losing|lost|drop\w*|cut\w*|dump\w*|trash\w*|garbage|landfill|toss\w*|throw\w*|remov\w*|return\w*|refund\w*|cancel\w*|credited|replac\w*|switch\w*|swap\w*|substitut\w*|alternativ\w*|kidding|joking|jk|psych|sike|nvm|nevermind|scratch|necessary|optional|mandatory|bad|worse|worst|awful|terrible|gross|disgusting|nasty|sick|hat(?:e|es|ed|ing)|recall\w*|expired|rotten|mold\w*|stale|dispos\w*|destroy\w*|complain\w*|wrong|mistak\w*|wish\w*|vanish\w*|disappear\w*|haul\w*|rerout\w*|postpon\w*|credit(?: us| me)?|void\w*|spoil\w*|ended|ending|cure|reject\w*|downsiz\w*|unsubscribe|spare|trad(?:e|es|ed|ing)|hold|holding|offload\w*|block\w*|eras\w*|opt|wean|quietly|boring|bored|unload\w*|leftovers?|goodbye|farewell|retire\w*|ban(?:ned|s)?|allerg\w*|dies?|dead|over|past|after all|as if|like (?:i|we)|dont|doesnt|didnt|cant|wont|shouldnt|wouldnt|isnt|arent|wasnt)\b/;
/** The next key over, or one vowel for another. "Killing" isn't a slip for "filling". */
const KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
function slipOf(typed: string, meant: string): boolean {
  if (/[aeiou]/.test(typed) && /[aeiou]/.test(meant)) return true;
  const at = (letter: string) => KEYS.map((row, y) => [row.indexOf(letter), y] as const).find(([x]) => x >= 0) ?? [99, 99];
  const [x1, y1] = at(typed);
  const [x2, y2] = at(meant);
  return Math.abs(y1 - y2) <= 1 && (y1 === y2 ? Math.abs(x1 - x2) === 1 : y1 < y2 ? x1 - x2 === 0 || x1 - x2 === 1 : x2 - x1 === 0 || x2 - x1 === 1);
}

function near(word: string, knows: (word: string) => boolean): boolean {
  const known = (w: string) => KNOWN.has(w) || FOODS.has(w) || knows(w);
  // Not the plural of "los".
  if (word === "loses" && !knows(word)) return false;
  if (known(word) || known(word.replace(/e?s$/, "")) || known(`${word}s`)) return true;
  // "Garbage" isn't "garage", "tasted" isn't "toasted", "vanish" isn't "danish".
  if (word.length < 5 || word.length > 16 || SPOILS.test(word) || /^(?:tasted|tastes|leaving|says|fired|tired|dreading|souring|soured|swearing|wearing|fearing|cursing|parked|burning|burned|wasting|wasted|hating|ending|killing|losing|moving|stopping)$/.test(word)) return false;
  // One slip of the finger in a longer word: "delivry", "frdiay", "restaurnt".
  for (let i = 0; i < word.length; i++) {
    if (word.length > 5 && known(word.slice(0, i) + word.slice(i + 1))) return true;
    if (i && known(word.slice(0, i - 1) + word[i] + word[i - 1] + word.slice(i + 1))) return true;
    for (const letter of "aeiouhlrsntckpymdbgfvwz") {
      if (known(word.slice(0, i) + letter + word.slice(i)) || (word.length > 5 && slipOf(word[i] ?? "", letter) && known(word.slice(0, i) + letter + word.slice(i + 1)))) return true;
    }
  }
  return false;
}

/** Everyday words builders and graders met in real orders. None can turn an item away. */
const MORE =
  "whoever popsicle turmeric mineral cooktop diesel shipyard seaport gentle gentlest stain stains cloudy wet whatsapp vintage flutes restocking restock pong divider dividers compartment compartments abuela abuelo blender reordering dishwasher cookout poke lenten rehearsal chef package packages alot pto pta inquiring inquire enquiring manamko manamo lol pic chow junior tita trunk graders reordering program stuffing yet she he her him his hers yo lol haha rn btw tysm ty lmk uh uhh um sis bro gonna tryna lets fast faster fastest yesterday earlier recently newly homes household thirsty hungry appreciate appreciated expiry expiration refill refills refilled refilling " +
  "volunteered volunteering recyclable recycle directly topping toppings sundae sundaes recipe recipes ingredient ingredients nutrition nutritional barcode upc receipt tax freight truckload apply application license permit sponsor sponsors sponsorship donation donations " +
  "sharing split shave space bill billed setup latte lattes espresso cappuccino requesting request requests governor governors mayor mayors bureau reply replied exist sweeter sweetest answered fit married forgot picture pictures freshest avg average trim trimmed untrimmed higher packer sorry youll mam random playing lodge luau flaked omg heyy hii hiii sup wassup aight bet kiddos bridal finally talked yay whichever dunno lil mascot ppl tooth stronger strongest folks outfit remodeling remodel remodelling vessel salesperson spec specs dive availability said grilling carinderia reserve reserved kindly pencil pencilled match matched advise thaw tenants crowd picking welders cruz galley sailors ring ebt wic military ball landlord pig roast bash perfect thawed thaw refreeze double bump squeeze process cleanup comparing sharp shipment shipments tab table tables redoing comparison instagram survive ride boat gate gates handles supposed selfpickup overnight storage store storing process craving cravings lunchbox lunchboxes walk isang " +
  "grab checking confirm confirming confirmed status deposit opened happy program programs dispenser dispensers lead carrying surprise signed lease driver drivers smallest root ale float floats volunteers press conference warehouse";
for (const word of MORE.split(" ")) KNOWN.add(word);

/**
 * Brands and kitchen words buyers put in front of a food: "Heinz ketchup", "crinkle cut fries".
 * They only count beside one of the site's own words, spelled right, and never turn a sentence into a "no" or out of one.
 * Leave out brands that are also something you might do to an item, like Glad, Bounty, Dash, Cut or Swift.
 */
const BESIDE = new Set((
  "tyson hormel heinz kraft tillamook skippy jif folgers dole barilla kokuho libby libbys simplot lamb weston mccain ore ida darigold foremost meadow gold smithfield perdue butterball land lakes oscar mayer meyer sysco " +
  "del monte foster farms kirkland costco sams tulip nestle nescafe maxwell hills bros starbucks lipton arizona pepsi coke coca cola sprite fanta gatorade powerade aquafina dasani fiji evian frito lays doritos cheetos pringles ruffles oreo oreos nabisco " +
  "kelloggs quaker campbells progresso hunts contadina prego ragu knorr mccormick tabasco sriracha huy fong lee kum kikkoman aloha yamasa datu puti silver swan mama sita argentina purefoods magnolia nissin maruchan sapporo ichiban shin nongshim " +
  "hellmanns hidden ranch frenchs grey poupon philadelphia sargento velveeta borden dannon yoplait chobani haagen dazs dreyers breyers eggo aunt jemima bisquick pillsbury crocker betty bobs mill goya bumble bee starkist chicken sea jimmy dean johnsonville farmer " +
  "farmland boars wagyu angus ibp excel cargill jbs seaboard hatfield swanson gordon tysons hormels rich richs sara otis spunkmeyer wonder kings hawaiian dixie solo dart georgia pacific kleenex scott charmin clorox lysol reynolds ziploc torani monin ghirardelli hersheys " +
  "applewood hickory maple crinkle shoestring waffle curly wedge steakhouse tater parboiled calrose jasmine basmati russet yukon idaho iqf vac vacuum packed jumbo colossal deveined peeled ppd pd shredded diced sliced minced crumbled marinated seasoned breaded panko " +
  "boneless skinless bonein precooked parcooked halved quartered butterflied portioned center style thick thin side whole john"
).split(/\s+/));

/** What a plain ask starts with, up to the item: "we need", "can I get", "do you guys carry", "looking for". */
const ASKS = /(?:^|\b(?:i|we|id|wed|ill|well|and|so|but|please|pls|plz|to|will|also|really|just|would|gonna) )(?:need|want|like|love|order|buy|get|try|have|add|send|bring)\b|\b(?:can|could|may|might|will|would|should|do|does) (?:i|we|you|u|ya|yall|they|he|she|someone|anyone)(?: (?:guys|please|pls|also|still|even|just|possibly|maybe|ever))* (?:need|want|get|have|has|order|buy|try|carry|sell|stock|offer|make|send|bring|add|deliver|ship|supply|quote)\b|\b(?:looking for|look for|searching for|interested in|requesting|craving|quote (?:for|on)|prices? (?:for|on|of)|how much (?:is|are|for)|who (?:sells|has|carries|stocks|makes)|needs|wants|needing|wanting|buying|ordering)\b/g;
/** "Is the Sprite", "how long does the milk", "would you happen to have": a question rules nothing out, unless a word in SPOILS or TOGETHER says so. */
const ABOUT = /^(?:(?:hi|hello|hey|ok|okay|so|and|also|yo|sir|maam|manager|po|hafa|adai|good|morning|afternoon|evening|day|there|guys|question|quick|just|wondering|curious|if|please|pls) )*(?:is|are|do|does|did|can|could|would|will|any|whats|whos|wheres|hows|what|when|which|where|how|who (?:do|has|sells|carries|handles|makes|can)|got|have you|you guys)\b(?!.* still (?:eat|eats|buy|buys|want|like)\b)/;
const AMOUNT_OF = /\b(?:couple|few|dozen|two|three|four|five|six|ten|twenty|more|extra) (?:more )?(?:case|box|pack|bag|tray|pallet) of |\b(?:cases|boxes|packs|bags|trays|lbs|pounds|gallons|pallets|cs) (?:of )?[a-z]/;
const JOINS = /^(?:for|by|at|in|on|before|when|while|because|since|cause|cuz|so|until|during|from|as|if|once|and|or|we|i|my|our|which|who|whats|how|please|pls|plz)$/;
const BARS_ITEM = /^(?:to|from|on|with|about|than|like|as|that|it|is|are|help|rather|talk|speak|this|him|her|them|over|if)$/;

/**
 * "Need 3 cases of Sprite for my niece's cotillion" asks for Sprite whatever a cotillion is.
 * True when the item comes straight after the asking words, and nothing we don't know touches it.
 */
function asksFor(words: string[], known: (word: string) => boolean, item: (word: string) => boolean): boolean {
  const text = words.join(" ");
  if (SPOILS.test(text)) return false;
  for (const ask of text.matchAll(ASKS)) {
    const start = text.slice(0, ask.index).split(" ").filter(Boolean);
    if (!start.every(known)) return false;
    const rest = text.slice(ask.index + ask[0].length).split(" ").filter(Boolean);
    let at = 0;
    while (at < rest.length && !item(rest[at] ?? "") && KNOWN.has(rest[at] ?? "") && !BARS_ITEM.test(rest[at] ?? "")) at++;
    if (!item(rest[at] ?? "")) continue;
    const strange = rest.findIndex((word, i) => i > at && !known(word));
    return strange < 0 || rest.slice(at + 1, strange).some((word) => JOINS.test(word));
  }
  // "Sprite for my niece's cotillion", "can you squeeze in 4 cases of Sprite"
  const first = words.findIndex(item);
  const strange = words.findIndex((word) => !known(word));
  if (first >= 0 && strange > first && words.slice(first + 1, strange).some((word) => /^(?:for|before)$/.test(word))) return true;
  // "Could you jettison the Sprite": in a question about doing something, we have to know what.
  const doing = [...text.matchAll(/\b(?:i|we|you|u|yall|way to|how to|time to|like to|want to|it to) (?:guys |please |pls |kindly |just |also |still |possibly |maybe |ever )*(\w+)/g)].every((found) => known(found[1] ?? ""));
  return (doing && ABOUT.test(text)) || (/^(?:.* )?(?:can you|could you|please|pls)\b/.test(text) && AMOUNT_OF.test(text));
}

/**
 * The words we don't know, or [] when the text reads as a plain search or order.
 * `knows` says whether a word is one of the site's own: every word in its names, brands, descriptions and search words.
 * A site may put "item" in place of its own names first. `parts` are the order's items (`splitOrder`). A part that is only an amount and one or two unknown words is an item the site
 * doesn't list ("3 dragonfruit"), not a sentence, so it doesn't count. Pass `matched` to say whether a part holds a listed item.
 */
export function unsureWords(text: string, knows: (word: string) => boolean, parts: readonly string[] = [text], matched: (part: string) => boolean = () => true): string[] {
  const words = (part: string) => {
    const typed = part.normalize("NFKD").toLowerCase().replace(/(?<=[a-z])[\u0300-\u036f]+/g, "").replace(/['’‘`´]/g, "").replace(/([a-z]{3,})-less\b/g, "$1less").replace(/\bb4\b/g, "before")
      .replace(/\bland o ?lakes\b/g, "lakes").replace(/\bp ?(?:&|n|and|\/) ?d\b/g, "peeled").replace(/\b(crinkle|straight|steak|waffle|curly|shoestring|french|julienne|cent(?:er|re)|thick|thin|fresh|pre|precision|bone)[ -]cut\b/g, "$1");
    return withoutHarmless(SAFE.reduce((left, safe) => left.replace(safe, " "), typed)).match(/[a-z]+/g) ?? [];
  };
  // One word alone is a search, however it's spelled.
  if (/^\s*[a-z'’-]+\s*$/i.test(text)) return [];
  // Beside one of the site's own words, "Hormel" is a brand of it. On its own it's a word we don't know.
  const beside = (word: string, around: readonly string[]) => BESIDE.has(word) && around.some((other) => other !== word && knows(other));
  const all = words(text);
  const known = (word: string) => near(word, knows) || beside(word, all);
  const item = (word: string) => (word === "item" || FOODS.has(word) || knows(word)) && !BARS_ITEM.test(word) && matched(word);
  /** News beside a plain ask ("nobody answered, I need 4 cases of Sprite"), unless it points back at the item. */
  const asked = () => {
    const said = text.split(/[.!?;\n]+|,(?!\d)|\b(?:but|so|and)\b(?= (?:i|we|need|want|can|could|do|please)\b)/i).filter((part) => /[a-z]/i.test(part)).map((part) => ({ typed: words(part), holds: matched(part) }));
    const clear = said.map(({ typed }) => typed.every(known) && !SPOILS.test(typed.join(" ")));
    return said.every(({ typed, holds }, i) => clear[i] || (holds ? asksFor(typed, known, item) : !SPOILS.test(typed.join(" ")) && !/\b(?:it|its|that|thats|this|them|they|those|these|one|ones|but|though|except|only)\b/.test(typed.join(" ")))) &&
      said.some(({ typed, holds }) => holds && asksFor(typed, known, item));
  };
  const unsure: string[] = [];
  for (const part of parts) {
    const typed = words(part);
    const strange = typed.filter((word) => !near(word, knows) && !beside(word, typed));
    if (strange.length && !matched(part) && typed.length - typed.filter((word) => KNOWN.has(word)).length <= 2 && typed.length <= 4 && !SPOILS.test(typed.join(" "))) continue;
    unsure.push(...strange);
  }
  const together = words(text).join(" ").match(TOGETHER)?.slice(0, 1) ?? [];
  if (unsure.length && !together.length && asked()) return [];
  if (!unsure.length) unsure.push(...together);
  return unsure;
}
