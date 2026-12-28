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
 *   offer Ask with their words, and a button, "Show what we matched", that lists the matches for `partsToShow` only. A new search closes it again.
 */

import { FIRST_NAMES, FOODS, putOff, RAN_OUT, saysNo, signature, spellNo, withoutHarmless } from "./diet.ts";

/** Words that only ever help a search or an order along. Nothing here can turn one into a "no": so no "go", "back", "less", "hold", "was" or "over". */
const HELPERS =
  "a an the this these those some any all each every both another more extra please pls plz thanks thank thx tnx thnx tnks tks thanx salamat arigato hi hello hey hafa adai buenas good morning afternoon evening day sir maam team guys there here " +
  "i im id ill ive we were weve wed well us our ours my mine me you your yours u ur ya yall it its they them their someone somebody anyone anybody who " +
  "do does did is are be am can cud wud shud cld wld shld could would will may might should have has having got get getting gotta need needs needed needing want wants wanted wanting wanna looking look find finding search searching shop shopping interested " +
  "buy buying purchase purchasing order orders ordering ordered reorder restock stock stocked instock carry sell sells selling supply supplies supplying supplier suppliers offer offers provide deliver delivers delivered delivery deliveries ship shipped shipping send sending bring pick pickup picking collect give gimme add adding include including included " +
  "take make makes made making start starting set help know tell show see check ask asking quote quotes quotation price prices pricing priced cost costs much many long often soon asap urgent rush how what whats which where wheres when whens why kind kinds type types sort sorts size sizes sized brand brands flavor flavors flavour flavours color colors options option choice choices selection variety varieties assorted asst mix mixed match list menu catalog catalogue catalogs brochure sample samples sampler info information details detail item items product products line lines goods stuff things thing " +
  "and or plus also with for of to in on at by from near around about per into inside than as if so then too same similar like such eg ie etc vs versus between only just maybe probably possibly actually really very quite exactly approx approximately roughly up least most max maximum minimum min at total altogether together separate separately either " +
  "one two three four five six seven eight nine ten eleven twelve twenty thirty forty fifty hundred dozen dozens half halves quarter quarters third couple few several single singles double triple pair pairs set sets lot lots bunch enough plenty amount amounts quantity quantities qty number numbers no# " +
  "case cases cs csa crt crts skd skds dzn box boxes boxed bx carton cartons ctn ctns crate crates pack packs pk pks packed packs packaged packaging package packages pkg pkgs bg bgs bag bags bagged sack sacks sacked bundle bundles bin bins bulk pallet pallets container containers can cans canned bottle bottles bottled jar jars jug jugs tub tubs tube tubes tin tins tray trays flat flats sheet sheets roll rolls sleeve sleeves stick sticks bar bars piece pieces pcs pc pce ea unit units count ct ctn loaf loaves slice slices sliced block blocks brick bricks wheel cup cups bowl bowls plate plates head heads bib bibs keg kegs tank tanks drum drums pail pails bucket buckets cylinder cylinders refill refills pouch pouches packet packets portion portions portioned serving servings " +
  "oz ozs ounce ounces lb lbs pound pounds pounder g gr gram grams kg kgs kilo kilos kilogram ton tons gal gals gallon gallons qt qts quart quarts pt pint pints l lt ltr liter liters litre litres ml cl fl in inch inches ft feet foot cm mm sq x by dz doz pk wt weight weigh weighs " +
  "bossman am pm noon midnight today tonight tomorrow tmr tmrw now later week weeks weekly weekend weekends month months monthly bimonthly year years yearly daily next every hour hours minute minutes early late before after until till til during monday tuesday wednesday thursday friday saturday sunday mon tue tues wed weds thu thur thurs fri sat sun mondays tuesdays wednesdays thursdays fridays saturdays sundays january february march april june july august september october november december jan feb mar apr jun jul aug sep sept oct nov dec christmas xmas thanksgiving easter eve halloween valentines fourth holiday holidays season seasonal new years summer lent liberation " +
  "breakfast lunch dinner brunch supper snack snacks dessert desserts meal meals party parties wedding weddings birthday birthdays christening baptism baptismal fiesta fiestas nobena novena rosary funeral fundraiser fundraisers event events festival fair carnival bbq bbqs barbecue barbeque picnic beach graduation reunion shower baby anniversary potluck banquet buffet catering cater cocktail reception conference meeting concert game games tournament sale " +
  "restaurant restaurants resto cafe cafes coffee shop shops store stores market markets supermarket supermarkets grocery groceries mart minimart hotel hotels motel resort resorts bar bars club clubs pub kitchen kitchens bakery bakeries school schools daycare preschool church churches hospital clinic clinics office offices company business businesses base military navy army marine marines corps airforce coast guard government gov govguam agency agencies boat boats ship ships truck trucks foodtruck cart stand stands stall booth gym gyms spa salon laundry laundromat farm ranch team teams crew staff employees workers people persons person guests guest customers customer kids kid children child students student families family friends adults adult head bowling alley pool poolside room rooms bathroom bathrooms restroom restrooms lobby front desk vending machine machines cooler coolers freezer freezers fridge fridges refrigerator warehouse warehouses home house housekeeping cafeteria canteen deli counter " +
  "guam guams saipan tinian rota cnmi palau yap chuuk pohnpei kosrae majuro kwajalein marshall marshalls micronesia fsm hagatna agana tamuning tumon harmon dededo yigo mangilao barrigada mongmong toto maite sinajana agat santa rita asan piti chalan pago ordot yona talofofo afb nctams nsa inarajan inalahan humatak assan maina hagatna tomhom tumhom sumai dedidu barigada malojloj merizo umatac malesso hagat island islands islandwide local locally village villages north south central upper lower downtown route road street marine drive address location located map directions " +
  "open opens opening closed close closing owner manager chef chefs cook cooks buyer buyers account accounts credit card cards cash check cheque invoice invoices terms payment pay net wholesale wholesaler wholesalers retail distributor distributors discount discounts deal deals special specials promo promotion promotions cheap cheaper cheapest affordable budget best better popular favorite favourites top quality premium standard regular basic classic original traditional usual normal real whole complete full empty " +
  "phone telephone number call text email contact talk speak message website online facebook instagram whatsapp " +
  "large lg big bigger biggest huge giant jumbo xl xxl extra medium med md small sm smaller smallest mini tiny little short shorter tall taller thick thicker thin thinner wide wider narrow long longer longest heavy light round square rectangular oval flat deep shallow high low high heavyweight lightweight duty individual individually wrapped family king super mega regular " +
  "aloe live maine fresh frozen chilled cold hot warm iced refrigerated dry dried wet raw cooked uncooked precooked pre ready eat made baked unbaked fried grilled grilling smoked smoking roasted roasting steamed steaming boiled toasted toasting seasoned unseasoned marinated breaded unbreaded battered salted unsalted sweetened unsweetened sweet sour salty spicy mild bitter plain natural organic ripe unripe green red white black brown blue yellow orange purple pink gold golden silver clear colored dark lean tender juicy soft hard crispy crunchy chewy smooth chunky creamy thickcut cut cuts chopped diced shredded grated ground minced cubed crushed peeled unpeeled deveined boneless bonein bone skinless skinon skin seedless seeded shelled shell headless pitted halved quartered split trimmed untrimmed mashed pureed powdered instant concentrate concentrated imported domestic american usa us japanese korean chinese filipino philippine hawaiian chamorro chamoru italian mexican french spanish thai vietnamese indian asian european australian zealand " +
  "food foods drink drinks beverage beverages meat meats seafood fish produce vegetable vegetables veggie veggies veg fruit fruits dairy bread breads grain grains rice noodle noodles pasta sauce sauces soup soups salad salads spice spices seasoning seasonings condiment condiments oil oils cheese milk water juice juices soda sodas tea teas egg eggs butter sugar flour salt pepper ice cream cake cakes pie pies cookie cookies candy candies chips cracker crackers cereal cereals sandwich sandwiches burger burgers pizza pizzas taco tacos hotdog hotdogs steak steaks sausage sausages stew curry kelaguen kelaguin finadene pancit lumpia adobo kare sinigang tinala musubi sushi sashimi ramen udon bento katsu teriyaki tempura chowder chili barbeque smoothie smoothies shake shakes " +
  "thigh thighs drumstick drumsticks wing wings breast breasts leg legs rib ribs loin tenderloin ribeye sirloin brisket chop chops patty patties nugget nuggets filet fillet fillets spam corned hash bologna salami pepperoni frank franks wiener wieners ham bacon anchovies tilapia mahi bangus milkfish balut " +
  "lettuce iceberg romaine leaf spinach cabbage kale carrot carrots celery cucumber cucumbers tomato tomatoes potato potatoes onions broccoli cauliflower zucchini squash eggplant pumpkin corn cob pea peas beans bean okra radish ginger garlic cilantro parsley basil rosemary scallion scallions avocado avocados apple apples banana bananas grape grapes mango mangos mangoes papaya pineapple pineapples melon melons watermelon cantaloupe honeydew honeydews peach peaches pear pears plum plums kiwi kiwis strawberry strawberries blueberry blueberries raspberry cherry lemon lemons lime limes dragon dragonfruit calamansi coconut raisin raisins applesauce olives pickles relish mushrooms taro ube " +
  "mayo mayonnaise ketchup mustard vinegar soy shoyu syrup jam jelly honey peanut almond maple vanilla chocolate caramel cinnamon oatmeal oats spaghetti macaroni mac yogurt cheddar mozzarella parmesan provolone swiss tortilla tortillas pita bagel bagels bun buns croissant croissants muffin muffins donut donuts danish brownie brownies pudding dough crumb crumbs crouton croutons toast popcorn pretzel pretzels waffle waffles pancake pancakes cone cones shortening baking powder purpose stuffing gravy broth bouillon puree wine beer liquor sprite coke cola pepsi sparkling purified drinking energy electrolyte calorie calories sodium " +
  "certified usda grade prime fed grass style label come comes coming time times under dollar dollars life shelf mom pop public tourist tourists resale trip fishing movie night available emailed arrive arrives containers origin country difference recommend last lasts run stay stays sold prefer w th st nd rd r n " +
  "pa yung mag paki pakisuyo pwede puwede bukas ngayon kailangan nyo ninyo inyo dito namin natin kami lang salamat ulit "+
  "may ba kayo po ng ang magkano meron mayroon kayong gusto bili bibili pabili sana kao guaha guahu guaguan si yuus maase con de la el los las del y quiero necesito tiene tienen cuanto cuesta " +
  "paper plastic foam glass metal steel stainless wooden wood aluminum foil cleaning cleaner cleaners soap detergent sanitizer napkin napkins towel towels tissue gloves glove utensil utensils fork forks spoon spoons knife knives straw straws lid lids equipment supply tool tools";

/** Who it's for, what the occasion is and where it's going. Names of people, events and places, so none of them can refuse anything. */
const OCCASIONS =
  "mom moms mother mothers mum dad dads father fathers parent parents grandma grandmas grandpa grandparents grandmother grandfather nana tata auntie aunty aunt uncle cousin cousins brother brothers sister sisters son sons daughter daughters husband wife wifes girlfriend boyfriend fiance bride groom nephew niece neighbor neighbors roommate roommates coworker coworkers colleague colleagues boss coach teacher teachers baker bakers caterer caterers waiter waiters bartender server servers barista supervisor assistant secretary intern interns naval professor principal pastor priest father nurse nurses doctor doctors soldier soldiers sailor sailors airmen troops veteran veterans senior seniors elder elders toddler toddlers infant infants teen teens teenager teenagers boy boys girl girls men women man woman lady ladies guy resident residents villagers villager mayor mayors volunteer volunteers member members player players patient patients inmate inmates passenger passengers visitor visitors driver drivers firefighters police contractor contractors carpenters " +
  "btl btls pkt pkts det platter platters charcuterie board boards grab recital recitals hula dance dancers dancing photo photos booth costume communion confirmation luncheon luncheons gala social mixer tasting popup bazaar flea auction raffle exhibit exhibition reopening swearing inauguration audit inspection quinceanera quince debut cotillion prom homecoming orientation retirement sleepover playdate reveal engagement anniversaries bake bakesale marathon triathlon run race regatta practice soccer football baseball softball basketball volleyball golf tennis rugby wrestling swim swimming league leagues playoffs championship finals field scout scouts camp camps camping hike hiking bingo karaoke trivia movie film concert show expo tradeshow convention seminar workshop training retreat ceremony blessing mass service vigil wake memorial choir youth ministry parish congregation sunday festival parade block housewarming thirtieth superbowl july new noche buena simbang gabi despedida mothers fathers liberation chamorro month labor memorial president presidents independence hanukkah ramadan eid diwali lunar mardi gras typhoon storm hurricane emergency " +
  "stockroom storeroom foodservice dept department departments mostly mainly premade varied variety convenience aisle aisles locker squad nationals derby payday wow hmm hmmm lola lolo shack cheapest running class classes classroom classrooms course culinary college university campus uog gcc gdoe doe pta ptso ptsa jrotc rotc rotary lions elementary middle dorm dorms barracks galley commissary exchange housing mess dining hall halls ballroom terminal airport lounge lounges airline airlines cabin port harbor marina dock docks yacht cruise charter tour tours tourism villa villas condo condos apartment apartments airbnb rental rentals garage garden park parks playground pavilion stage theater theatre cinema arcade museum library courthouse capitol embassy courts court mall malls plaza gas station stations kiosk concession concessions concessionaire snackbar drivethru franchise chain bistro diner diners grill grille eatery eateries izakaya teppanyaki steakhouse pizzeria creamery brewery nightclub nightlife construction site sites jobsite project projects factory plant plants workshop studio salon barbershop dialysis nursing hospice rehab shelter pantry nonprofit charity foundation association organization org club union " +
  "hyatt hilton dusit nikko westin sheraton outrigger rihga lotte tsubaki fiesta inn costco payless kmart ypao matapang gun beach paseo ypaopao latte heights macheche airai koror babeldaob garapan susupe chalankanoa andersen aafb nbg nctams blaz nimitz polaris orote finegayan dodea micronesian marianas mariana saipanese palauan chuukese asia hawaii honolulu philippines manila japan korea okinawa australia mainland states america";

/** Everyday words of asking and planning. */
const ASKING =
  "kao guaha pabili meron mixed bday bdays kinda lil ig tn rn omg wats bestfriend bestfriends breakup fluffy mitzvah grad grads congrats unsliced tiniest unreal visiting coworker coworkers usually normally typically basket baskets hamper hampers gift gifts giveaway giveaways hav wanting try trying tried asked asks asking think thinking thought plan plans planning planned hope hoping wonder wondering curious question questions quick quickly idea ideas suggest suggestion suggestions recommendation recommendations advice advise prefer preferably ideally hopefully possible please kindly dear regards sincerely cheers greetings hiya welcome " +
  "pax charge charges charged bid bids bidding tender proposal proposals bringing love loves loved loving enjoy enjoys enjoyed feed feeding feeds serve serves served fill filling host hosting hosted celebrate celebrating launch launching expand expanding grow growing increase increasing double doubling up stocking heard hear hearing read reading noticed found googled referred recommended told mentioned word " +
  "that these which whose what's something anything everything everywhere anywhere somewhere someplace place places everyone everybody anybody people group groups first second third fourth fifth once twice again around across along big great nice awesome amazing delicious yummy tasty favorite beautiful pretty cute fancy fun simple easy proper decent ok okay yes yeah yep sure " +
  "money cost cents bucks compare comparable comparison match matching competitive carries stocks makes made making maker makers producer producers grower growers importer importers vendor vendors source sources sourcing sourced supplied quantity volume tier minimums case-price unitprice monthly biweekly fortnight recurring standing routine schedule scheduled scheduling date dates calendar deadline within least ahead advance soonest earliest latest starting begin beginning beginner started turning turns years-old old birthday heat humidity humid weather sun outdoor outdoors indoor inside outside car van storage store storing kept thaw thawing thawed defrost reheat reheating heating oven microwave stove grill fryer fryers mixer machine";

const KNOWN = new Set(`${HELPERS} ${OCCASIONS} ${ASKING}`.split(/\s+/));

/** Phrases that are safe whole, though a word in them isn't: "do you still have", "once a week", "croissants to go with coffee". */
const SAFE = [
  // "St. Anthony school: 5 cs", "we ran thru our milk, need 5 more", "canoe club"
  /\bst\.? ?(?:anthony|john|paul|joseph|jude|francis|fidelis|peter|mary|teresa|therese|michael|andrew)(?:['\u2019]?s)?\b|\bst\.? ?[a-z]+(?:['\u2019]?s)? (?=(?:[a-z]+ )?(?:school|church|parish|academy|hospital|clinic|cafeteria)\b)|\bran (?:thru|through) (?=(?:our|my|the|all)\b)|\b(?:canoe|paddling) (?=club\b)/g,
  // "mango anything, whatever u have", "same coffee as last time, I think it was Colombian"
  /\bwhatever (?:you|u|ya|yall) (?:guys )?(?:have|got|carry|sell)\b|\ba (?:price )?break on (?=(?:the |a )?(?:price|pricing|case|\d))|\bi (?:think|believe) (?:it|that|they) (?:was|were)\b(?! (?:too|so|bad|gross|stale|old|dry|awful|off|not|no|nasty|spoiled|expired|terrible|the worst|over\w*|under\w*)\b)/g,
  // "whatever Trident u got", "grand opening Friday need ice cream"
  /\bwhatever (?=(?:[\w&']+ ){1,3}(?:you|u|ya|yall) (?:guys )?(?:have|got|get|carry|sell)\b)|\bgrand (?=(?:re ?)?opening\b)/g,
  // "our regular guy is off island, can you cover 5 cs", "we go thru a ton of rice"
  /\boff[- ]island\b|\bcan (?:you|u|yall) (?:guys )?(?:please )?(?:cover|fill in)\b(?! (?:up|for|with)\b)|\b(?:go|going|went|run|running) (?:through|thru) (?=(?:about |around )?(?:a (?:ton|lot|bunch|case|bag|box)|tons|lots|\d))/g,
  // "still water", "still and sparkling"
  /\bstill (?=(?:and|or|n|&|\/)? ?(?:sparkling|water|waters|mineral|spring|bottled water|bottled still)\b)|(?<=(?:^|[,.;\n]|\b(?:need|want|cs|cases?|of|some|have|got)) *)still (?=item\b)/g,
  // "abt 5 lb", "3 different kinds of mushrooms", "tilapia already cleaned", "whatever cheese melts best"
  /\babt(?= ?\d)|\b(?:\d+|two|three|four|five|six|few|couple|some|any|of) different (?=(?:kinds?|types?|sizes?|flavou?rs?|colou?rs?|brands?|varieties|styles?|cuts?|items?|ones)\b)|\balready (?=(?:cleaned|cut|sliced|peeled|cooked|chopped|diced|shredded|frozen|thawed|packed|portioned|marinated|deveined|seasoned|washed|deboned|filleted|ground|mixed|made|baked|boxed|wrapped|bagged)\b)|\bmelts? (?=(?:best|well|good|nice|nicely|easy|easily)\b)/g,
  // "Andersen Air Force Base needs X", "ran short on X", "Dr. Santos clinic needs X", "I'd like X, but if you're out, Y works"
  /\bair force(?= (?:base|station|commissary|exchange|dining|galley|ball|unit|squadron)\b)|\b(?:ran|run|running|getting|came up) (?:a (?:bit|little) |really |very |super )?short (?:on|of)\b|\b(?:dr|doc)\.? (?!pep)[a-z]+s? (?=(?:\w+ )?(?:clinic|office|dental|practice|surgery center)\b)|\bbut (?=if (?:you|u|ya|yall|they) ?(?:a?re|r)? ?(?:all )?(?:sold )?out\b)|(?<=\bif (?:you|u|ya|yall|they) ?(?:are|re|r)? ?(?:all )?(?:sold )?out,? (?:[a-z]+ ){1,4})works?(?: (?:too|also|fine|for (?:us|me)|instead))?(?= ?(?:$|[.,;!?]))|(?<=^\s*(?!(?:nothing|nobody|none|no|never|if|as|like|sure|who|what|it|that|this)\b)(?:[a-z]+ ){1,3})(?:would |will |also )?works?(?: (?:too|also|fine|for (?:us|me)|instead))?(?= ?[.!]?$)/g,
  // "we ran completely out of X, need 6 cases", "Do you still carry X? We used to order 10 cases a month"
  /\b(?:ran|run|running) (?:(?:just|all|almost|nearly|completely|totally|clean|plum) )+out of\b|\b(?:we|i) used to (?:order|get|buy|carry|take) (?:about |around )?\d+ (?:cases?|cs|boxes|bags?|packs?|bottles|lbs?)(?: (?:a|per|every|each) \w+)?(?= ?(?:$|[.,;!?]))/g,
  // "Hyatt Regency Guam bakery needs 2 cases": before the hotel's name is taken out below.
  /^\s*(?!(?:no|non|nobody|none|nothing|neither|never|who|which|what|any\w*|every\w*|some\w*)\b)(?=(?:\w+ ){0,3}(?:marriott|hyatt|hilton|westin|dusit|nikko|tsubaki|rihga|sheraton|hotel|resort|restaurant|cafe|bakery|catering|kitchen|school|market|store|mart|grill|bar|deli)\b)(?:[a-z&]+ ){1,6}(?:needs|wants|would like|is looking for)(?= )/g,
  // "tried calling but no answer", "I was wondering if", "depends on the price but 2 cs", "had it at a party", "what ever brand", "2 kaso ng" (kaso alone is "but")
  /\btried (?:calling|to call|texting|emailing|ringing)(?: (?:you|u|guys|earlier|today|twice|yesterday))*(?: (?:but|and))?(?= (?:there was |theres |i got |got )?no ?(?:answer|one|body|reply|response)\b)|\bwas (?:just )?wondering (?=(?:if|whether|about|what|how|do|can|when|where)\b)|\bdepend(?:s|ing)? on (?:the |your )?(?:price|cost|size|pricing|quote|total|lead time|delivery)(?: (?:but|though))?\b|\bhad (?:it|them|this|these|some) (?=(?:at|last|from)\b)|\bwhat ever(?= (?:brand|size|kind|you|u|is|works|flavor|color)\b)|(?<=\d )kaso(?= (?:ng|nang|of)\b)/g,
  // "need the following asap: rice, nori"
  /\b(?:the )?following(?: (?:items?|products?|things|stuff|list|order))?(?: asap| please| pls)?(?= ?:)|\b(?:need|want|order|get|send(?: (?:me|us))?|quote(?: (?:me|us))?|price|looking for|like) the following\b(?! (?:gone|out|off|removed|cut|taken|left|cancel\w*))/g,
  // "we lost our supplier", "lost my old list", "enough to cover the weekend", "we burn through napkins", "like crazy", "been crazy busy"
  /\blost (?:our|my|the) (?:\w+ ){0,2}(?:supplier|vendor|distributor|list|order form|catalog|price list|sheet|email|number|contact|rep)\b(?! (?:because|over|due))|\benough (?=(?:\w+ ){1,4}to cover (?:the|this|a|our|my|next) (?!cost|budget|bill|price|debt))|\bto cover (?=(?:the|this|a|our|my|next) (?:\w+ ){0,2}(?:weekend|week|month|holidays?|event|party|wedding|banquet|fiesta|rush|shift|season|crowd|function)\b)|\b(?:we|i|they|guests|customers|kids) (?:really |just |always )?(?:burn|go|blow|tear) through (?!(?:\w+ )?(?:budget|money|funds)\b)(?=[^.,;!?]+)|\blike crazy\b|\bspare ?ribs?\b|\b(?:no (?:rush|hurry|worries|problem)|not (?:urgent|a rush|in a (?:rush|hurry)))[ ,.;-]*but (?=(?:how|do|can|could|would|when|what|whats|where|need|we need|i need|id like|wed like|please|pls|send)\b)|^but (?=(?:how (?:much|many|soon|long|big)|(?:can|could|would) (?:you|we|i|u)|when can|we need|i need)\b)|\b(?:(?:its|it has|been|has been|have been|weve been|were|we are) )+(?:so |super |really )?crazy(?: busy)?\b/g,
  // "it's been great working with you", "nice doing business with you", "we never ordered sake before, want to try 2 cases"
  /\b(?:(?:its|it has|has|have) been (?:a |so |really )?)?(?:great|good|nice|pleasure|love|loved|enjoyed|enjoy) (?:working|doing business|dealing) with (?:you|u|yall|your team)\b|\bnever (?:ordered|tried|bought|carried|had|used|sold)(?= (?:[^\s,.;!?|]+ ){0,4}before\b)|\bnothing (?:too|super|very|crazy|really) (?:expensive|pricey|costly|fancy|big|crazy)(?= ?(?:[,.;!?)|]|$))/g,
  // "Proa needs 4 cases", "Denny's in Harmon wants a quote"
  /^(?!(?:no|non|nobody|none|nothing|neither|never|hardly|barely|nah|nope|not|zero|who|which|what|noone|nada|wala|few|any\w*|every\w*|some\w*)\b)[a-z]+(?: (?:in|at|from) [a-z]+)? (?:needs|wants|would like|is looking for)(?= )/g,
  // "hi sales, we need", "attn sales desk: 3 cs", "to whom it may concern"
  /\b(?:hi|hey|hello|dear|attn|attention|good (?:morning|afternoon|evening|day)|hafa adai|gm|to(?= sales (?:team|desk|dept|department|office)))[ ,:]* (?:the )?(?:sales|orders?|ordering|wholesale|purchasing|customer service)(?: (?:team|desk|dept|department|office|rep|staff|folks|people|guys))?(?=[ ,.;:!]|$)|\bto whom (?:it|this) may concern\b/g,
  // "coke postmix", "2 cs X nlt Friday" (no later than).
  // "we had 2 cs last week, same again", "it's been great", "been using it for years"
  /\b(?:had (?=\d+ (?:cs|cases?|bags?|box(?:es)?|lbs?|packs?|cans?|tubs?|dozen|dz)\b)|(?:has|have|its|theyve|weve|hes|shes|ive) been (?:great|good|excellent|awesome|perfect|popular|selling (?:great|well|fast|good|like crazy))\b(?! (?:without|until|till|but))|(?:have |ive |weve |theyve |has )?been (?:using|buying|ordering|getting|carrying|selling|serving) (?=.{2,40} (?:for (?:years|months|ages|a while|a long time|\d+)|since)\b))/g,
  /\bif (?:its |it is |thats )?not too (?:late|much trouble|early|busy|far)\b|\b(?:dont|do not) worry (?:if|about) (?:its|it is|it|the (?:date|time|timing|delivery|day|invoice|paperwork)|that)\b/g,
  // "5 cs X. Invoice to Joe's Diner", "I'm a private chef"
  /\b(?:invoice|bill|receipt|charge)(?: (?:it|this|us|goes|made out))? to (?:(?!(?:no|not|without|and|or|but|also|plus|need|send|skip|hold|cancel|minus)\b)[a-z]+ ?){1,4}(?=$|[.,;:!?|])|\bprivate (?=(?:chef|cook)s?\b)|\bcircle k\b|\bito ?en\b|\boi ocha\b|\babc stores?\b/g,
  // "3 cs X Friday. Call Mike.", "text Joe when it's on the way"
  new RegExp(`\\b(?:call|text|contact|message|msg|email|phone|notify) (?:${FIRST_NAMES.toLowerCase()})(?= ?(?:$|[.,!;:|\\n]|at |when |if |before |after |once |on |for (?:the )?(?:details|info|delivery|payment|pick ?up)|please|pls|thanks?|or |\\d))`, "g"),
  // "nothing but Pepsi" is only Pepsi. "12OZ CN 24/CS"
  /\bnothing but\b|\bcn(?= ?(?:\d|[,.;]|$))/g,
  /\b(?:load(?:ing)? (?:me|us) up (?:on|with)|(?:drop|dropping) off (?=(?:\S+ ){1,5}(?:at|by|to) (?:the|our|my) (?:dock|gate|door|back|kitchen|loading|side|store|shop|restaurant|office|warehouse|hotel|school|port|pier|house)\b)|(?:has|have|did|if) (?=.{2,40}\blanded\b)|(?<=\b(?:has|have|did|if) .{2,40})landed(?= ?(?:yet|already|today|this week|[?.!,]|$)))/g,
  /\b(?:post ?mix|nlt|n l t|f\.?o\.?b\.?(?= [a-z])|dt(?= [a-z]))\b/g,
  // "add X to the order I sent yesterday".
  /\b(?:order|list|email|text|message|po|request|quote)(?: that)? (?:i|we) (?:just |already )?(?:sent|emailed|texted|placed|made)(?: (?:in|over|you|guys|earlier|already|yesterday|today|this morning|last night))*/g,
  // "attn Maria", "c/o Joe Cruz", and the hotels on Guam and Saipan.
  /\b(?:attn|c\/o)[: ]+(?:(?:ms|mr|mrs|chef)\.? )?[a-z]+(?: [a-z]+)?(?= ?(?:[.,!;\n]|$))/g,
  /\b(?:marriott|hyatt|hilton|westin|dusit(?: thani| beach)?|nikko|tsubaki|rihga|sheraton|hoshino|risonare|leopalace|crowne plaza|holiday (?:inn|resort)|outrigger|reef hotel|bayview|fiesta resort|kensington|aqua resort)\b/g,
  // CHamoru greetings and thanks.
  /\b(?:biba|si yu?u?os ma ?ase|buenas (?:dias|noches|tat?des)|put fabot?|kao sina|saina ma ?ase)\b/g,
  // "we're outta X, need 3", "omw", "I'm in the parking lot". Not "get it outta here".
  /\b(?:im|i am|were|we are|we r|almost|nearly|running|ran|all) outta\b|\b(?:omw|otw|on my way|parking lot)\b|\bkey(?= lime)/g,
  // "Checking if you still carry X" asks; "we still have X" doesn't.
  /\bif (?:you|u|yall|you guys|yous|they) still (?:carry|have|sell|got|stock|get|do|offer)\b/g,
  // "free delivery, right?"
  /\b(?:right|correct) ?\?/g,
  // "we ran through our eggs faster than expected", "the navy used to get X from you", "customer is waiting"
  /\bran thr(?:u|ough) (?:all )?(?:our|my|the) (?!(?:budget|money|funds|cash|patience)\b)(?=.{2,40}(?:faster|quicker|sooner|already|need|send|more))|\b(?:faster|quicker|sooner) than (?:we |i )?(?:expected|planned|thought)\b|\bused to (?:get|buy|order) (?=.{2,40} from (?:you|yall|here)\b(?! (?:but|until|till|before)))|\b(?:customers?|guests?|crew|boss|chef)(?: is| are)? waiting\b/g,
  // "we go thru 3 cs a week", "$50 worth of taro", "enough to cover 200 plates", "almost gone, send 2 cs", "they lost our order"
  /\b(?:go|going|goes|went) thr(?:u|ough)(?= (?:about |around |like |at least )?\d)|\braved? about\b|\bworth of\b|\benough (?=(?:\w+ ){1,4}to cover \d)|\bto cover (?=\d)|\balmost gone\b(?! from)|\blost (?:our|my|the) (?:\w+ )?(?:order|price ?list|list|invoice|number|receipt|paperwork|phone)\b/g,
  // "keep us stocked with napkins", "the boss insists on napkins"
  /\bkeep (?:us|me) (?:well |fully )?(?:stocked|supplied)\b|\binsist(?:s|ed)? on\b/g,
  // "ex. large"
  /\bex\.? ?(?=(?:large|lg|small|sm|strong|hot|long|thin|thick|tender|virgin)\b)/g,
  // "is trash bags available", "33 gal trash liners"
  /\b(?:trash|garbage) (?=(?:bag|can|liner|bin|sack)s?\b)/g,
  // "sorry im late replying, yes to the 5 cases", "yo is the baja blast back", "I was told to ask here about", "want to keep water in our cooler"
  /\bsorry (?:i|im|we|were) (?:am |are )?(?:so |a (?:bit|little) )?late(?: (?:replying|responding|answering|getting back(?: to (?:you|u))?|on this))?\b|\bback(?<=(?:^|\b(?:yo|hey|hi|hello|so|when|and) )(?:is|are|when is|when are) (?:the |your )?(?:\w+ ){1,4}back)(?= ?$| (?:yet|now|in stock)\b)|\b(?:i|we) (?:was|were) told to (?:ask|call|email|text|contact|check|message)(?: (?:here|you|u|yall))?\b|\bwant to keep (?=(?:\w+ ){1,8}(?:in|at) (?:our|my|the) (?:cooler|fridge|store|shop|chiller|office|kitchen|stock|break ?room|lobby)\b(?!.*\b(?:but|not|no|out)\b))/g,
  // "do I have to order ahead", "do you still make taro? my kids used to love those", "my uncle misses your taro", "ready to pick up right now"
  /\bdo (?:i|we) (?:have|need) to (?:order|call|book|reserve|pre ?order)\b(?=(?: \w+){0,4} (?:ahead|in advance|beforehand|early|first|the day before)\b)|\bused to (?:love|like|eat|get|buy) (?:those|them|that|it|these)\b(?<=\bdo (?:you|yall) (?:guys )?(?:still )?(?:make|have|carry|sell|bake|get|stock)\b[^!.]*)(?!.*\b(?:but|now|anymore|until)\b)|(?:\bmisses your\b|\b(?:i|we) (?:really )?miss your\b)(?<!\b(?:nobody|noone|no one|never|hardly|barely) (?:\w+ ){1,5}your)|\b(?:pick ?up|available|ready) right now\b|\bsend over (?<!\b(?:dont|not|never|no need to|stop) send over )(?=(?:me |us )?(?:the |a |an |your |some )?(?:pric\w+|quotes?|cost|costs|info\w*|details?|list|catalog\w*|menu|samples?|\d+ ))/g,
  // "write up a quote", "is X back in", "send someone with samples", "taro keeps well", "add it to my acct", "sari-sari store"
  /\bwrite (?:up |me |us )+(?=an? |the )|\bback in\b(?= ?(?:$|yet|now|stock|this|today|soon))|\bsend (?:someone|somebody|anyone) (?=with|to|over|by)|\bkeeps? (?=well\b|long\b|fresh\b|asking\b)|\bacct\b|\bsari[ -]sari\b|\b(?:dont|do not) have (?:any|much|many) (?:more )?(?!(?:room|space|use|need|demand|budget|money|patience|interest)\b)(?:\w+ ){1,3}left\b(?! for)|\bloading (?:area|zone|dock|bay)\b|\bcar wash\b|\bparking (?:lot|ticket)\b|\bmeet (?:me |us |you )?(?:at|in|by) (?:the )?|\b(?:lil|little) bit of\b|\b(?:burger|lunch|breakfast|food|coffee|local|little|small|new|taco|bbq|boba) spot\b|\b(?:hubby|lemme|layaway|spilled|lookin)\b|\b(?:weekly|monthly|daily|next|usual|morning|regular) drop\b(?! (?:it|the|that|them|off)\b)|(?<=[a-z] )(?:ko|po)\b/g,
  // "wat kine taro you got", "the taro the navy used to get". Not "we used to get taro, now pita".
  /\bwa[th]t? kine?\b|(?<=\bthe (?:\w+ ){2,5})used to (?:get|buy|order|have|carry|use|sell|stock)\b(?!.*\b(?:but|now|anymore|instead|stopped|switched|until)\b)/g,
  // "if you don't have taro, pita is fine". Not "no pita is fine".
  /(?<=\b[a-z]+ )(?:is|are|would be|will be) (?:also |just |totally |perfectly )?(?:fine|ok|okay)\b(?= ?(?:$|[,.;!]|too\b|instead\b|with (?:us|me)\b|please\b|thanks?\b))/g,
  /^ ?if (?:you|u|yall|you guys|they) (?:dont|do not) (?:have|carry|got) (?:any )?(?=[\w&]+(?: [\w&]+){0,3} ?$)/g,
  // "our kids go crazy for taro", "do you accept EBT", "hey bud", "I'm doing orders now"
  /\bgo(?:es)? (?:crazy|nuts|wild) (?:for|over)\b|\baccept(?:s|ing)? (?=(?:ebt|snap|wic|cards?|credit|checks?|cash|visa|amex|food stamps)\b)|\b(?:hey|hi|yo|thanks|thank you) (?:bud|buddy|man|bro|boss|dude|pal|friend|sis|chief)\b|\bdoing (?:the |our |my )?(?:orders?|ordering|inventory)\b/g,
  // "your taro is the bomb", "graveyard shift", "book club", "bat mitzvah", "still have taro?"
  /\b(?:is|are|was|were) (?:the|da) bomb\b|\b(?:graveyard|night|day|morning|swing) shift\b|\bbook club\b|\bbat (?=mitzvah)|^ ?(?:do |u |you |yall |guys )*still (?:have|got|get|sell|selling|make|making|carry|stock)(?= .*\?)/g,
  // "C&H brown sugar", "Arm & Hammer"
  /\bc ?(?:&|and|n) ?h (?=[a-z])/g,
  // "deliver to 123 Marine Corps Dr", "ship to 145 Chalan San Antonio, Tamuning"
  /\b(?:(?:deliver(?:y|ed)?|ship(?:ped|ping)?|send|bring|drop(?:ped)? off|were|we are|im|located|store|shop|kitchen)(?: (?:it|them|this|everything|is))? )?(?:to|at|on|address(?: is)?) (?:\d{1,5}[a-z]? )?(?:(?:north|south|east|west|n|s|e|w) )?(?:chalan(?: \w+){1,3}|(?!(?:no|not|without|skip)\b)[a-z]+(?: (?!(?:no|not|without|skip|and|or|but)\b)[a-z]+){0,3} (?:st|street|ave|avenue|rd|road|dr|drive|blvd|boulevard|hwy|highway|ln|lane|ct|court|route|rte)\b)(?: (?:unit|suite|ste|bldg|building|room|rm|apt) ?\w{1,4}\b)?/g,
  // Who's writing: "John here from Island Grind.", "this is Ana with Tumon Bay Cafe", "for Bayside Grill"
  /^(?:(?:(?:hi|hello|hey|yo) there|hi|hello|hey|yo|hafa adai|good morning|good afternoon|good evening)[ ,!]*)?(?!(?:this is |its )?(?:(?:so|very|just|really|too|pretty|kinda?|all|always) )?(?:awful|bad|worse|worst|horrible|terrible|gross|nasty|disgusting|garbage|trash|rubbish|junk|waste|sick|mush\w*|dry|bland|stale|soggy|bitter|weird|useless|pointless|too|not|no|off|out|dead|done|over)\b)(?:this is |its )?[a-z]+(?: [a-z]+)? (?:here )?(?:from|at|with|of) (?:[a-z&]+ ?){1,4}(?=[.,!?;\n]|$)(?<=\b(?:here|this is|its) .*)/g,
  /\b(?:at|from|for|with) (?:the )?(?!(?:the|our|my|a|an|your|this)\b)[a-z]+ (?:[a-z]+ )?(?:cafe|restaurant|grill|bakery|diner|bistro|hotel|bar|resort|coffee shop|bbq|steak ?house|eatery|pizzeria|catering|tavern|lodge|inn)\b/g,
  /(?:^|[.!?,;\n] ?)(?:getting |we are |were )?low on\b/g,
  /\b(?:would|will|does|do|can) (?:the |it |this |that )?(?:\w+ )?work (?=(?:in|for|with|on) )/g,
  /\b[a-z]+ [a-z]+ (?:said|says|told (?:me|us)) (?:that )?(?=(?:youre|you (?:are|have|sell|carry|stock)|to (?:call|ask|try))\b)/g,
  // "closed on Liberation Day?", "close to expiry", "kids go crazy for", "my rep came by", "we bought Lysol last year"
  /\bouter islands?\b|\b(?:open|closed) on (?=\w+ day\b|(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b|the \w+|christmas|new years|thanksgiving|easter|holidays?)|\bclose to (?=(?:expiry|expiring|expiration|expired|us|tumon|harmon|the (?:date|base|airport|hotel))\b)|\bone more stop\b|\bwe met (?=(?:at|in|on|last)\b)|\btrade (?:show|fair|expo)\b|\b(?:go|goes|went|going) (?:crazy|nuts|wild|bananas) (?=for\b)|\btrick or treat(?:ers?|ing)?\b|\b(?:my|our|your|the) rep (?:came by|stopped by|visited|called|told (?:me|us))\b|\b(?:bought|ordered|brought) (?=.{2,40} last (?:year|month|week|time|christmas|summer|fiesta)\b)/g,
  // "Joe's Diner needs 5 bags of rice"
  /^(?!(?:no|the|who|which)\b)(?:[a-z]+ ){1,3}(?:diner|grill|cafe|kitchen|restaurant|bakery|bistro|hotel|bar|market|store|mart|resort|catering|school|deli) (?:needs|wants|would like|is looking for) /g,
  // "our bread guy didn't show up", "but this time make it 4", "whichever is cheaper", "stone ground"
  /\b(?:guy|driver|vendor|supplier|truck|delivery|order|shipment) (?:didnt|never) (?:show(?: up)?|come|arrive)\b|\bbut (?:this|next) time (?=(?:make|get|send|give|bring|add|i|we)\b)|\bwhichever (?:is |one is |ones are |are )?(?=(?:cheap|cheaper|cheapest|fast|faster|in stock|available|closer|fresher|better|easier)\b)|\bstone ground\b|\bstacks? of\b/g,
  // "kitchen floor is disgusting, need floor cleaner": the mess, not the goods
  /\b(?:floors?|kitchen|grills?|ovens?|hoods?|walls?|drains?|bathrooms?|toilets?|counters?|dishes|glasses|sinks?|tables?|windows?|fryers?|carpets?|tiles?|grout) (?:is|are|looks?|smells?|gets?) (?:so |really |very |super |pretty |always )?(?:disgusting|filthy|gross|nasty|dirty|greasy|sticky|grimy|bad)\b/g,
  // "moving into our new location", "mahalo", "my boss says 3 cases", "the bacon we had was good", "St Johns"
  /\bmoving (?:in ?to|to) (?:our|a|the) (?:new |bigger |other )?(?:location|place|space|spot|building|store|kitchen|shop|site)\b|\bmahalo(?: nui loa)?\b|\b(?:boss|chef|manager|owner|wife|husband|mom|dad|partner|cook) (?:says|said) (?=\d|we need|to (?:get|order|ask|buy|call)|get\b|order\b)|\bwe had (?=(?:was|were) (?:good|great|nice|perfect|delicious|excellent|so good|really good)\b|last\b|before\b)|\bst johns?\b|\bcajas? (?:de )?|\bpepper jack\b|\bgarbage (?=(?:bags?|can|cans|liners?)\b)|\b(?:is|are|got|just got) fixed\b|\b(?:our|my) (?:\w+ ){1,2}(?:is|are) (?:all |almost |nearly |basically )?gone\b/g,
  // "still need that quote", "where do I put the rinse aid", "running a snack stand"
  /\bexplain (?!why\b)|\b(?:for|at) (?:a|an|the|my|our) (?:\w+ )?venue\b/g,
  /\bstill (?=(?:need|want|waiting|looking|interested|hoping)\b)|\bwhere (?:do|should|can|does) (?:i|we|it|the \w+) (?:put|go)\b|\b(?:running|run|runs) an? (?:\w+ ){1,2}(?:stand|truck|shop|booth|cafe|kitchen|store|business|bakery|market)\b/g,
  // "hold 3 cases for me until Saturday", "Thursday's drop", "is 6 cases enough for 150"
  /\bhold (?=.{2,40} for (?:me|us) (?:until|till|til)\b)|\b(?:mon|tues|wednes|thurs|fri|satur|sun)days? drop\b|\bis (?=\d[^,;.]{2,40} enough\b)(?=.*)|(?<=\b\d+ (?:cs|cases?|boxes|bags|lbs?) (?:of )?(?:\w+ ){1,4}(?:is )?)enough\b/g,
  // "goes through 300 a week", "burned through the soy sauce", "hooked on", "you're the place for"
  /\b(?:go|goes|going|went|burn|burns|burned|burning|run|runs|ran|blow|blew|tear|tore) through (?!(?:all )?(?:our|my|the) (?:whole |entire )?(?:budget|money|funds)\b)(?=(?:about |around |like |almost |nearly |over )?(?:\d|a (?:lot|ton|case|dozen)|the \w|our \w|so much|tons|cases|bags|boxes))/g,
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
  /\bthrow(?:ing)? in (?=an? |some |\d)|(?<!\bwho )\b(?:put|adding|add) (?=.{2,40} (?:on|to) (?:our|my|the) (?:\w+ )?(?:order|menu|tab|account|list|quote|invoice)\b)|\bcan we go to (?=\d)|\bleft (?:from|in stock|over from)\b|\bsaw (?=.{2,40} (?:on|in|at) [a-z])|\bon the way\b|\bdown here\b|\b(?:pick|picking) (?:it |them )?up .*ourselves\b|\bbut want to (?=order|buy|try)|\balmost empty\b|\b(?:storm|typhoon) hits\b|\border direct\b|\bput an? (?=.{2,30}\b(?:machine|cooler|fridge|freezer|display|rack)\b)/g,
  /\b(?:keep|keeps|kept) (?:asking|coming back) for\b|\bbeen (?:looking|searching|trying|hoping|wanting)\b|\bsaw (?:your|you)\b/g,
];

/** "can go", "all set", "good on": two harmless words that aren't harmless together. */
const TOGETHER = /\b(?:just|only) (?:the )?(?:first|second|third|1st|2nd|3rd|last|latter|former|other)(?: (?:one|item|two))?(?= ?(?:$|please|pls|thanks?))|\bthe (?:first|second|third|1st|2nd|3rd|last|latter|former) (?:one|item)? ?only\b|\b(?:time|ready|due|looking) for (?:a change|something (?:new|else|different))\b|\b(?:we|i) (?:already |usually |always |just )?(?:bake|make|grow|cook|brew|raise|roast|smoke|cut|do|have) (?:our|my) own\b|\b(?:is|are|were) (?:all |already )?(?:handled|taken care of|sorted out|covered (?=(?:for|by) (?:us|now|this)))|\b(?:can (?:just |all )?stay (?:where|in|at|on|there|put|with|behind|home)\b|keep (?:\w+ ){1,4}in (?:your|the|ur) (?:own )?(?:freezer|warehouse|cooler|truck|store|shop|fridge|walk ?in|container|building|stockroom)\b)|\b(?:burned|burnt|blew|blown|went|used up|ran) (?:through )?(?:all )?(?:our|my|the) (?:whole |entire )?(?:budget|money|funds) on\b|\bwho (?:the \w+ )?asked\b|\b(?:again|\w{3,}) really$|\b(?:park|shelve|bench) (?:the|our|that|those|all) (?!(?:truck|van|car|forklift|trailer|container|rig|bus)s?\b)|(?:^|[a-z] )(?:so|sooo?) last (?:year|season|week)\b|\blast on (?:my|our|the) list\b|\bcan the (?!(?:\w+ ){1,3}(?:(?:buy|order|purchase|shop|ship)(?= (?!(?:for|this|please|pls|on|from|today|tomorrow|now|by|until|till|next|again|last|and|or|mon|tue|wed|thu|fri|sat|sun|\w+day)\b)\w)|pick up|come (?:by|in|get)|arrive|make it by|be (?:delivered|ready|shipped|sliced|cut|cooked|split|here|sent|picked))\b)(?:\w+ ){1,5}\w+$(?<!\b(?:for|to|in|at|on|with|by) (?:\w+ ){1,3}\w+)|\bin (?:hot water|trouble)\b|\bhard (?:sell|pass)\b|\bwho (?:put|added|adds|puts|keeps|kept) \b|\bdo you (?:guys )?(?:really |still |always )?have to (?:send|bring|include|add|put|give|charge)\b|\bfor (?:somebody|someone|people|anyone) (?:that|who) cares?\b|\b(?:were|we are|we r|im|i am) (?:all )?good\b(?! (?:to|for|with|until|till|if|at)\b)|\b(?:is|are) all good\b(?!$| quality)|\b(?:is|are|im|were|we are|already|all|we|i|got) stocked (?:up )?(?:on|with)\b|^stocked (?:up )?on\b|\bn a\b|\b(?:we|i) (?:already |always |usually )?(?:get|buy|source|order) (?:our|my) .{2,40} (?:from|at) (?!(?:you|u|yall|your)\b)|\b(?:we|i) (?:\w+ ){1,2}in ?house\b|\bactually (?:lets |just |can (?:you|we|u) )?(?:make|change|switch|swap|do) (?:that|it|this|those|them) (?:to )?(?!(?:cases?|cs|bags?|box|boxes|lbs?|pounds?|packs?|dozen|for|by|a|an|the|one|two|three|four|five|six|on|at|with|large|small|next|today|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|please)\b)|\bjust (?:sit|sits|sat|sitting) (?:there|here)\b|\bdo(?:es)? .{2,30} even (?:move|sell|work)\b|\blooks? like (?:we|i) (?:need|want)\b|\b(?:is|are) (?:anyone|anybody) (?:even |actually |really |still )?(?:buying|using|eating|drinking|ordering)\b|\b(?:our|my) (?:ears|eyeballs)\b|\bburned (?:on|by)\b|\bdo you (?:really|honestly|actually|seriously) (?:think|believe)\b|\bwhat (?:would|will|are|am|do) (?:we|i) (?:going to |gonna |supposed to )?do with\b|\b(?:a )?way (?:around|out of)\b|\bway to (?:block|stop|skip|avoid)\b|\b(?:up to (?:our|my) (?:necks?|ears|eyeballs)|drowning) in\b|\bcount (?:me|us|him|her|them) out\b|\bis for (?:someone|somebody|anyone|anybody) else\b|\b(?:contract|deal|agreement) (?:with|for|on) (?:\w+ ){1,3}(?:is|has) (?:up|over|ended|expired)\b|^who (?:asked for|ordered|wanted)\b|^sorry (?!to\b|for\b|but\b|about\b|can\b|do\b|need\b|we\b|i\b|cs\b|cases?\b|box|bag|one\b|its\b|is\b|are\b)(?!.*\bplease$)(?:\w+ ?){1,3}$|\bcan stay(?:$| there| behind| home| on the (?:truck|shelf|dock|boat))|\bis for (?:amateurs|losers|rookies|chumps|the birds)\b|\b(?:yuck|yucky|eww*|ick|blech|haters?)\b|\bsmells? like\b|\bcome collect\b|\bcollect (?:this|that|your)\b|\bend (?:the|our|my|this) (?:\w+ ){0,3}(?:contract|subscription|order|deal|service|account)\b|\bdoes (?:anyone|anybody) (?:even |actually |really |still )?(?:like|want|use|need|buy|eat|drink)\b|\blast thing (?:this|our|my|the|that) \w+ needs?\b|\bexchange (?:the|this|my|our|these|\w+(?: \w+)? for)\b|\b(?:i|we) thought (?:i|we) (?:wanted|needed|liked)\b|\bdo (?:we|i|they) (?:really |even |still )*have to (?:take|buy|get|keep|use|order|eat|drink)\b|\bhard to (?:love|like|justify|swallow)\b|^(?:please |just |lets )?bin (?:the|that|this|those|all|my|our)\b|\bstays? (?:in|at|on|with) (?:your|the)\b|\b(?:list|menu|page|everything|all|anything) bar (?:the )?\w+(?: \w+){0,2}$|^(?:please )?bump .* (?:from|off) (?:the|our|my)\b|\bi said\b|\blook (?:at|into) (?:the|my|our|this) (?:\w+ ){1,3}(?:charges?|bill|invoice|refund)\b|\bnormal for\b.* to (?:smell|taste|look|leak|be)\b|\band (?:i|we) broke\b|\b(?:a|the) break\b.*\bfrom\b|\bstay(?:s|ing)? with (?:you|them|us)\b|\bare \w+(?: \w+)? (?:required|needed|necessary)$|\b(?:please|pls|thanks|buns|rolls|cases?|lbs?|cs) can the \w+$|\bdo we need \w+(?: \w+)? really$|\b(?:we|i|lets|please|had to|have to|need to|want to) (?:just )?cut (?!of\b|up\b)|\bcut (?:\w+ ){1,3}(?:from|off) (?:the|our|my|this)\b|^(?:so )?do (?:we|i) (?:(?:really|even|still|actually) )?(?:need|want|have to have)\b(?! (?:to|an?|new|any) )|^(?:please )?can the \w+(?: \w+)?$|^(?:is|are) .*\b(?:required|needed|necessary|really|that good)$|\b(?:who (?:says|said|even|cares)|(?:is|are|its|theyre) (?:just |pure |total |such )?(?:garbage|trash)|have to have|last thing (?:i|we) (?:need|want)|(?:last|yesterdays) years? news|all (?:this|that|these|those) [a-z]+$|who (?:drinks|eats|buys|uses)|we sold (?:the|our)|going with (?:another|a different|someone)|(?:looking for|want|need) an? (?:good )?replacement for (?!the|my|our|an?\b)|that beats?|un ?load|proof$|like (?:yesterdays (?:trash|news|garbage)|a hole)|(?:vacation|break|rest|holiday) from|sub (?:something|anything|it|them|out)|(?:alternatives?|substitutes?|replacements?)$|and (?:us|me|i|we) (?:are|were|r) (?:finished|done|through|over|history|enemies|breaking|divorced)|as much as an?|life after|buyers? for (?:our|my)|(?:making|makes?|made) (?:people|everyone|everybody|kids|folks) (?:ill|sick)|to (?:our|the|a|your) competitors?|take a (?:hike|rest|break|vacation)|the boot|get out of|out of (?:my|our|the) (?:walk ?in|store|shop|kitchen|house|freezer|fridge|life|way)|(?:everything|anything|list|menu|lot) (?:(?!our|your|the|my|a)\w+ ){0,3}bar (?!in|on|at|for|and|or|with|by|near|soap|stools?|mix|food|snacks?|suppl\w*|needs?|wants?|is|has|orders?|menu|owner|manager)[a-z]+$|send .*\bpacking|elses? (?:truck|store|shop|menu|order)|ever (?:get|taste) (?:better|good)|be any [a-z]+er|(?:my|our) money (?:for|on|back)|good (?:on|for now|with(?:out)?)|all (?:set|good) (?:on|for|with)|set (?:on|for|with) (?:the )?|plenty|enough|too [a-z]+|stays? (?:home|out|away|behind)|credit (?:for|on|us|me)|hold(?: the)? \w+$|spare (?:us|me)|left behind|trade (?:the|our|my|in)|people who (?:like|want) (?:it|them)|keeps? (?:showing|turning|popping) up|(?:other|another|different|new) (?:supplier|vendor|distributor)|cut (?:from|out)|(?:only|just) (?:if|when)|used to|make(?:s)? (?:me|us|him|her|them)|take(?:s)? (?:it|them|that|this|those)|as if|like i(?:ve)? (?:said|told)|close(?:d)? (?:to|on)|why (?:is|are|do|does|did|would|the)|who (?:would|wants?|needs?|sent|ordered|put)|once bitten|been there|g[eo]t sick|yeah right|wrong (?:order|item|one)|sat (?:on|in|there|around)|chopping block|(?:tried|used|made|loved) .*(?:and|but)|(?:last|first|only|one) time .*(?:was|were|made|got|had)|(?:made|make|makes) (?:people|everyone|everybody|my|our|customers|guests|kids)|be fine with|full of|from (?:another|a different|some(?:where|one)|other)|for (?:the )?(?:garbage|trash|others)|th(?:ink|inking|ought) (?:again|twice)|second thoughts?|(?:my|our|the|his|her|their) \w+ (?:supplies|brings?|provides?|sells?|makes(?! an? (?:loud|weird|funny|strange|awful|grinding|odd)| (?:noise|noises))|got us)|in place of|maybe later|later maybe|(?:we|i) sell|(?:im|i am|were|we are) selling|sell (?:you|u|to you)|(?:send|give) .*(?:home|(?:some|any)one|other (?:store|shop|place|branch)))\b|\b(?:is|are) on (?:its|their) own\b|\b(?:is|are) (?:all )?handled$|\blet (?:the|those|that|them) .{2,40}? (?:ride|slide|sit|be)\b|\bswimming in\b|\bwho (?:told|says|said) (?:you|u|yall|to you)\b|\b(?:now|already) (?:get|buy|order|source|bring in) (?:.{2,40} )?from (?!(?:you|yall|u|here)\b)|\b(?:get|buy|order|source) .{2,40} from (?!(?:you|yall|u|here)\b).{2,30} (?:now|already|these days|nowadays)\b|\brethink\w*|\bcan wait\b|\bpf+t?\b|\bhah\b(?! seng\b)|^(?!(?:send|need|want|get|take|deliver|bring|price|order|have|quote|got|thats|is|for|and|yes|give|add|love|like|on|with|bag|pack|box|wrap|ship|include|of)\b)[a-z]+ (?:all (?:of )?(?:that|it|this|those|them|these)|(?:it|them|that) all)$/;

/** A word that spoils even a plain ask: "I need the Sprite gone", "can we get coke, kidding". */
const SPOILS = /\b(?:horrible|gone|gon|rid|nix\w*|veto\w*|trouble\w*|headaches?|grief|hard time|regret\w*|disappoint\w*|unhappy|ditch\w*|axed?|scrap\w*|refus\w*|forb(?:id|ade)\w*|declin\w*|den(?:y|ied)|off|out|away|back|instead|than|without|never|none|nobody|nothing|no|not|nope|stop\w*|quit\w*|enough|less|fewer|lose|losing|lost|drop\w*|cut\w*|dump\w*|(?:trash(?:ed|es|ing)?|garbage)\b(?! (?:bag|can|liner|bin|sack)s?\b)|landfill|toss\w*|throw\w*|remov\w*|return\w*|refund\w*|cancel\w*|credited|replac\w*|switch\w*|swap\w*|substitut\w*|alternativ\w*|kidding|joking|jk|psych|sike|nvm|nevermind|scratch|necessary|optional|mandatory|bad|worse|worst|awful|terrible|gross|disgusting|nasty|sick|hat(?:e|es|ed|ing)|recall\w*|expired|rotten|mold\w*|stale|dispos\w*|destroy\w*|complain\w*|wrong|mistak\w*|wish\w*|vanish\w*|disappear\w*|haul\w*|rerout\w*|postpon\w*|credit(?: us| me)?|void\w*|spoil\w*|ended|ending|cure|reject\w*|downsiz\w*|unsubscribe|spare|trad(?:e|es|ed|ing)|hold|holding|offload\w*|block\w*|eras\w*|opt|wean|quietly|boring|bored|unload\w*|leftovers?|goodbye|farewell|retire\w*|ban(?:ned|s)?|allerg\w*|dies?|dead|over|past|after all|as if|like (?:i|we)|dont|doesnt|didnt|cant|wont|shouldnt|wouldnt|isnt|arent|wasnt)\b/;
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
  // "leggs", "eggss": a letter typed twice.
  if (/([a-z])\1/.test(word) && known(word.replace(/([a-z])\1/, "$1"))) return true;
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
  "prep via tower regency industrial suites plaza centre plt plts skid skids cse cses sk sks orig reg whoever popsicle turmeric mineral cooktop diesel shipyard seaport gentle gentlest stain stains cloudy wet whatsapp vintage flutes restocking restock pong divider dividers compartment compartments abuela abuelo blender reordering dishwasher cookout poke lenten rehearsal chef package packages alot pto pta inquiring inquire enquiring manamko manamo lol pic chow junior tita trunk graders reordering program stuffing yet she he her him his hers yo lol haha rn btw tysm ty lmk uh uhh um sis bro gonna tryna lets fast faster fastest otherwise yesterday earlier recently newly homes household thirsty hungry appreciate appreciated expiry expiration refill refills refilled refilling " +
  "volunteered volunteering recyclable recycle directly topping toppings sundae sundaes recipe recipes ingredient ingredients nutrition nutritional barcode upc receipt tax freight truckload apply application license permit sponsor sponsors sponsorship donation donations " +
  "sharing split shave space bill billed setup latte lattes espresso cappuccino requesting request requests governor governors mayor mayors bureau reply replied exist sweeter sweetest answered fit married forgot picture pictures freshest avg average trim trimmed untrimmed higher packer sorry youll mam random playing lodge luau flaked omg heyy hii hiii sup wassup aight bet kiddos bridal finally talked yay whichever dunno lil mascot ppl tooth stronger strongest folks outfit remodeling remodel remodelling vessel salesperson spec specs dive availability said grilling carinderia reserve reserved kindly pencil pencilled match matched advise thaw tenants crowd picking welders cruz galley sailors ring ebt wic military ball landlord pig roast bash perfect thawed thaw refreeze double bump squeeze process cleanup comparing sharp shipment shipments tab table tables redoing comparison instagram survive ride boat gate gates handles supposed selfpickup overnight storage store storing process craving cravings lunchbox lunchboxes walk isang " +
  "tech techs code codes friendly grab checking confirm confirming confirmed status deposit opened happy program programs dispenser dispensers lead carrying surprise signed lease driver drivers smallest root ale float floats volunteers press conference warehouse ap bf beens";
for (const word of MORE.split(" ")) KNOWN.add(word);

/**
 * Brands and kitchen words buyers put in front of a food: "Heinz ketchup", "crinkle cut fries".
 * They only count beside one of the site's own words, spelled right, and never turn a sentence into a "no" or out of one.
 * Leave out brands that are also something you might do to an item, like Glad, Bounty, Dash, Cut or Swift.
 */
const BESIDE = new Set((
  "choc choco chocolatey glaze franz oroweat orowheat arnold natures own pepperidge thomas brownberry sunbeam bimbo entenmanns daves killer rainbo roman schwebels martins udis canyon bakehouse schar gardenia goldilocks red ribbon bays villaggio aunt millies holsum lovin loves diannes " +
  "palm motts arm hammer sunny select ballpark rosarita minute maid krusteaz hillshire tropicana bays mission egglands best hebrew national trident domino wesson chef boyardee nathans ocean spray welchs nature valley post general mills ritz stouffers marie callenders rhodes king arthur medal badia argo crystal franks cholula lea perrins armour bob evans pierre koch pilgrims wayne sanderson gortons kamps fisher viking cavendish lynden alexia birds eye pictsweet norpac bridgford guerrero banderita miguel ling rana cecco ronzoni mahatma botan nishiki lundberg riceland maid planters peter pan smuckers guldens plochmans kens wishbone newmans log cabin butterworths karo mazola snowdrift international delight yuban lion mjb alpen geyser arrowhead deer park pepper lucerne challenge plugra kerrygold cloverdale harris creekstone snake river omaha " +
  "zep dawn purell gojo hobart diversey windex ajax comet tide palmolive febreze swiffer oxiclean scotch brite scotchbrite brillo sos hefty rubbermaid kimberly clark tyson hormel heinz kraft tillamook skippy jif folgers dole barilla kokuho libby libbys simplot lamb weston mccain ore ida darigold foremost meadow gold smithfield perdue butterball land lakes oscar mayer meyer sysco " +
  "del monte foster farms kirkland costco sams calpico calpis suntory pokka sangaria mogu tulip nestle nescafe maxwell hills bros starbucks lipton arizona pepsi coke coca cola sprite fanta gatorade powerade aquafina dasani fiji evian frito lays doritos cheetos pringles ruffles oreo oreos nabisco " +
  "kelloggs quaker campbells progresso hunts contadina prego ragu knorr mccormick tabasco sriracha huy fong lee kum kikkoman aloha yamasa datu puti silver swan mama sita argentina purefoods magnolia nissin maruchan sapporo ichiban shin nongshim " +
  "hellmanns hidden ranch frenchs grey poupon philadelphia sargento velveeta borden dannon yoplait chobani haagen dazs dreyers breyers eggo aunt jemima bisquick pillsbury crocker betty bobs mill goya bumble bee starkist chicken sea jimmy dean johnsonville farmer " +
  "farmland boars wagyu angus ibp excel cargill jbs seaboard hatfield swanson gordon tysons hormels rich richs sara otis spunkmeyer wonder kings hawaiian dixie solo dart georgia pacific kleenex scott charmin clorox lysol reynolds ziploc torani monin ghirardelli hersheys " +
  "applewood hickory maple crinkle shoestring waffle curly wedge steakhouse tater parboiled calrose jasmine basmati russet yukon idaho iqf vac vacuum packed jumbo colossal deveined peeled ppd pd shredded diced sliced minced crumbled marinated seasoned breaded panko " +
  "roma vine beefsteak heirloom campari kumato plum fuji granny smith braeburn honeycrisp pink lady mcintosh navel valencia cara satsuma clementine mandarin cavendish ataulfo champagne haas hass bartlett bosc anjou concord thompson globe vidalia maui walla bermuda cipollini shallot kennebec fingerling creamer romaine iceberg butterhead bibb crimini cremini portobello shiitake enoki oyster button persian english kirby napa savoy bok choy tri tricolor bicolor assorted arborio koshihikari glutinous sushi " +
  "sause sauses souce rise ryce meet meets grn grnd portagee portugee portugeese chedder cheder mozarella mozerella parmesean mayonaise mayonnaise ketsup catsup vinager vinigar bannana bananna letuce lettuse brocolli brocoli cauliflour potatoe tomatoe " +
  "chkn chkin ckn chix chx prem premo lunchmeat veg vegs frsh frzn frz bnls sknls " +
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

/** No word is this long. Many of the patterns below would take seconds over one that is. */
const LONG_WORD = /([a-z]{40})[a-z]+/g;

function wordsOf(part: string, ranOut = false): string[] {
  // "Hi, this is Ana. Is shrimp in?": a name, by its capital.
  const unnamed = part.replace(/\b([Tt]his is|[Mm]y name is|[Mm]y name['’]?s|[Ii] am|[Ii]['’]?m|[Ii]t['’]?s) [A-Z][a-zñ]+(?: [A-Z][a-zñ]+)?(?=[.,!;\n]| (?:from|with|here|at)\b)/g, "$1");
  const typed = spellNo(unnamed.normalize("NFKD").toLowerCase().replace(LONG_WORD, "$1")).replace(/(?<=[a-z])[\u0300-\u036f]+/g, "").replace(/['’‘`´]/g, "").replace(/(?<=[a-z]{3})-less\b/g, "less").replace(/\bb4\b/g, "before").replace(/(?<=\d ?)z\b/g, "oz").replace(/\bp\. ?o\.? ?(?=#|\d|no\b|number\b)/g, "po ").replace(/\be[- ]mail/g, "email").replace(/(?<=\d)s\b/g, "").replace(/(?<=\d )c s\b/g, "cs").replace(/\bc\/s\b/g, "cs").replace(/(?<![a-z\d])[a-z] ?& ?[a-z]s?(?![a-z\d])/g, " ")
  .replace(/\bland o ?lakes\b/g, "lakes").replace(/\bp ?(?:&|n|and|\/) ?d\b/g, "peeled").replace(/\b(crinkle|straight|steak|waffle|curly|shoestring|french|julienne|cent(?:er|re)|thick|thin|fresh|pre|precision|bone)[ -]cut\b/g, "$1");
  const said = ranOut ? typed.replace(/^ ?(?:(?:hi|hey|hello|we|i|so|ok|sorry)[ ,.!]*)*(?:dont|do not) have enough (?=(?:[\w&]+(?![\w&]) ?){1,4}$)|\b(?:is|are|were|was) (?:all |completely |totally )?out ?$|\bno (?=(?:[\w&]+ ){1,3}(?:in|at|on|behind) (?:the|our|my) (?:cooler|fridge|bar|freezer|stockroom|storeroom|back|pantry|kitchen|store|shop|shelf|shelves|counter|case|chiller)\b)|^ ?(?:(?:hi|hey|hello|weve got|theres|there is|we|have|got|so|ok)\b[ ,.!]*)*no more (?=.* (?:on|at|in|behind) |(?:[\w&]+(?![\w&]) ?){1,3}$)|\bno (?:more )?(?=(?:[\w&]+ ){1,3}left\b)|(?<=\bno (?:more )?(?:[\w&]+ ){1,3})left\b/g, " ") : typed;
  return withoutHarmless(SAFE.reduce((left, safe) => left.replace(safe, " "), said)).match(/[a-z]+/g) ?? [];
}

/** "Sorry, chicken patties not beef", "actually, just rice", "make that just rice", "sorry, only rice", "change it to rice", "actually rice": what came before is no longer wanted. */
const INSTEAD = /\b(?:sorry|oops|whoops|my bad|i mean|i meant|we meant)\b[\s,.:-]*(?=[^.;!?\n]{2,60}\bnot\b)|\b(?:(?:actually|hold on|sorry|oops|whoops|nvm|never ?mind|wait|hmm+|second thoughts?|lets (?:do|go with)|let['’]s (?:do|go with)|make (?:it|that|them)|i mean|i meant|we meant)\b[\s,.:-]*(?:(?:make (?:it|that|them)|lets (?:do|go with)|let['’]s (?:do|go with)|it['’]?s|i|we|ill|i['’]ll|need|want|take|get|please|pls|maybe|can|do) )*(?:just|only)|(?:make (?:it|that|them)|chang(?:e|ing) (?:it|that|them|those|my order|our order|the order) to|(?:i|we) meant(?! to))|no,? wait|wait,? no|(?:lets|let['’]s) (?:do|go with)|(?<!\b(?:any ?one|any ?body|some ?one|people|customers|guests|kids|no ?body|no one|who|is|are|was|were|does|did|do|has|that|it|they|never|not) )actually(?: make (?:it|that|them))?)\b[\s,.:]*(?!\d|just\b|only\b)(?=[a-z])/g;
/** "…and rice, just the rice", "… rice. Rice only": counts only when it names again one of the things asked for. */
const JUST = /(?:[.,;!?…\n]|-{1,2} |[–—])\s*(?:just|only)\b(?! ?\d)(?=[ a-z])/g;
const NAMED_ONLY = /[.,;!?…\n]\s*(?:the )?(?:[a-z'’]+ ){1,3}only\b/g;

/** "nah.", "no thanks.", "pass": a no that names nothing. */
const BARE_NO = /^\s*(?:(?:no|nah|nope|naw|never ?mind|nvm|not (?:today|tonight|now|this time|really)|no (?:thanks?|thank you|more|way|need|good)|(?:no longer|not) (?:needed|wanted|required)(?: any ?more)?|(?:i['’]?ll |we['’]?ll |hard |gonna )?pass)[\s,]*(?:thanks?|thank you|please|pls|po)?)\s*(?:$|[.!?;,])/i;

/** Where the order starts over ("bacon and rice. Actually, just rice"), or -1. `matched` says whether a piece holds a listed item. */
function startsOver(text: string, matched: (part: string) => boolean): number {
  const typed = text.toLowerCase();
  const pieces = (said: string) => said.split(/[.,;!?…\n]+|\b(?:and|or|n|plus)\b|&|\+/).filter((piece) => /[a-z]{2}/.test(piece));
  const first = (at: number) => (typed.slice(at).split(/[.,;!?…\n]/).find((piece) => /[a-z]{2}/.test(piece)) ?? "");
  let found = -1;
  for (const match of typed.matchAll(INSTEAD)) {
    const from = match.index + match[0].length;
    const next = first(from);
    if (/\b(?:also|too|add\w*|as well|another|more|plus|both|all|everything)\b/.test(next) || !matched(next)) continue;
    if (pieces(typed.slice(0, match.index)).some(matched)) found = Math.max(found, from);
  }
  for (const match of [...typed.matchAll(JUST), ...typed.matchAll(NAMED_ONLY)]) {
    const from = match.index + (/^[^a-z]+/.exec(match[0])?.[0].length ?? 0);
    const again = (first(from).match(/[a-z]{3,}/g) ?? []).filter((word) => !/^(?:just|only|the|for|please|pls)$/.test(word) && matched(word));
    const before = pieces(typed.slice(0, match.index)).filter(matched);
    if (again.some((word) => before.some((piece) => piece.includes(word)) && before.some((piece) => !piece.includes(word)))) found = Math.max(found, from);
  }
  return found;
}

/** "I have mango in stock. need watermelon": what they have isn't what they're asking for. Not "I have an order for mango, need it Friday". */
const THEY_HAVE = /(?:^|[.,;!?\n])\s*(?:(?:hi|hey|hello|ok|so|and|but)\W+)*(?:(?:i|we|i['\u2019]ve|we['\u2019]ve) (?:already |still |do )?(?:have|got)|got) ((?!(?:to|you|your|a question|questions?|no|an? (?:order|request|quote|list|event|party|customer|restaurant|store|shop|cafe|bakery|hotel|bar|school))\b)[^.,;!?\n]+?)(?=[.,;!\n]+\s*(?:(?:i|we|so|but|just|please|pls|only|now)\s+)*(?:need|want|send|get|give|order|looking|can|could)\b(?! (?:(?:me|us|we|i|you|u|get|send|have|some|a few|\d+) )*(?:more|another)(?: (?:cases?|cs|boxes|bags?|packs?|asap|please|pls|today|tomorrow|soon|by \w+|for \w+))*[ .!?]*$))/i;
const NOT_STOCK = /\b(?:orders?|requests?|quotes?|events?|part(?:y|ies)|customers?|guests?|weddings?|asking|for|coming|people|left|been|used|bought|ordered|\d+)\b/i;
function whatTheyHave(text: string, matched: (part: string) => boolean): string | null {
  const said = THEY_HAVE.exec(text)?.[1];
  return said && !NOT_STOCK.test(said) && matched(said) ? said : null;
}

/** "2 cs eggs. sorry romaine": each sentence is read alone too. */
const sentences = (text: string) => { const all = text.split(/[.!?;\n]+\s+|\n+/).filter((said) => /[a-z]{2}/i.test(said)); return all.length > 1 ? all : []; };

/** In an order we're unsure of, words that may mean "not this one": "shrimp can wait", "we still have shrimp", "last time you sent shrimp". */
const DOUBT = /\b(?:subtract\w*|deduct\w*|delet\w*|eliminat\w*|withh[eo]ld\w*|banish\w*|purg(?:e|es|ed|ing)|shun\w*|str(?:ike|iking|uck|icken)(?! anywhere)|rescind\w*|retract\w*|evict\w*|weed(?:ed|ing)? out|(?:has|have|gotta|needs?) to go(?! (?:to|out|with|in|on|by)\b)|reek\w*|stink\w*|suck\w*|smell\w*|waits?|waited|waiting|still|already|later|pause\w*|skip\w*|avoid\w*|sent|before|was|were|had|but|except|whatever|only if|unless|sitting|full of|stocked up|plenty|no(?!odles?\b|ri\b|rth|tice|tes?\b|vember|rmal|zzle|n[a-z]|vel|w\b|on\b|ugat|isette|pal)[a-z]{4,})\b/;

/** "last week 2 cs taro, this week 3 cs pita": the pieces about last time. With "same" or "again" we can't tell, so every piece counts. */
function lastTime(parts: readonly string[]): readonly string[] {
  const PAST = /^\W*(?:(?:so|but|and|we|i) )*last (?:time|week|month|order|delivery|year)\b(?!['\u2019]?s)|(?<!\b(?:like|as|from|since|than|the|our|my|your) )\blast (?:time|week|month|order|delivery|year)(?: (?:so|and|but|then))?\W*$/i;
  const NOW = /\bthis (?:time|week|month|order|delivery|year|round)\b/i;
  // "got taro, wanted pita", "you sent taro, we ordered pita"
  const GOT = /^\W*(?:(?:hi|hello|hey|so|but|and|we|i|you|u|they|guys|just)[\s,]+)*(?:got|received|sent(?: us| me)?|delivered) (?:(?:the|some|a|\d+|cs|cases?) )*\p{L}[^?]*$/iu;
  const WANTED = /^\W*(?:(?:but|and|we|i|had|actually) )*(?:wanted|ordered|asked for) (?=[\p{L}\d])/iu;
  const got = parts.filter((part) => GOT.test(part) && !WANTED.test(part));
  if (got.length && parts.some((part) => WANTED.test(part))) return got;
  const past = parts.filter((part) => PAST.test(part) && !NOW.test(part));
  if (!past.length || !parts.some((part) => NOW.test(part) && !PAST.test(part))) return [];
  return parts.some((part) => /\b(?:same|again|repeat|more|another|usual)\b/i.test(part)) ? parts : past;
}

/** "Besides taro we also need pita": they want both, so we read it as "with taro". Not "besides taro, what else do you have?" */
const ALSO_NEED = /^(\W*(?:(?:hi|hello|hey|so|and|please|pls|good (?:morning|afternoon|evening|day))[\s,]+)*)(?:besides|aside from|other than)(?= [^.;?\n]{2,60}\b(?:also|too|as well)\b)(?![^.;\n]*\b(?:what|which|any|anything|else|no|not|never|don['\u2019]?t)\b)/i;

/** "cups and plates all non foam", "forks, spoons both without plastic": a no at the end that covers every item. Not "that's all, no lids". */
const ALL_OF_THEM = /(?<!\b(?:that['\u2019]?s|thats|that is|is|at|above|after|first of) )\b(?:all|everything|both|each|every one)(?: of (?:it|them|those|these))?(?: (?:to be|be|is|are|must be|should be|has to be|have to be))? (?:non|no|not|without|w\/?o|minus)\b[^,;.!?\n]*[.!\s]*$/i;

/**
 * What "Show what we matched" may list when `unsureWords` found something: the items of the order that read plainly on their own.
 * "rice only, shrimp can wait" gives ["rice only"]. Match only these, never the whole text. When it gives [], leave the button out and offer Ask.
 * Pass `knows`, the same one `unsureWords` gets, so a part with a word nobody knows stays out too.
 * Pass the whole `text` last, so "No shrimp. Rice please" can show rice; without it "no shrimp and rice please" looks the same, and neither does.
 */
export function partsToShow(all: readonly string[], matched: (part: string) => boolean, knows?: (word: string) => boolean, text?: string): string[] {
  const asking = knows && whoAsks(all[0] ?? "", knows).trimStart();
  if (asking) return partsToShow([(all[0] ?? "").trimStart().slice(asking.length), ...all.slice(1)], matched, knows, text);
  if (text && ALSO_NEED.test(text)) return partsToShow(all.map((part) => part.replace(/\b(?:besides|aside from|other than)\b/i, "with")), matched, knows, text.replace(ALSO_NEED, "$1with"));
  if (all.length > 1 && ALL_OF_THEM.test(text ?? all.join(" , "))) return [];
  const last = all.at(-1) ?? "";
  const signed = knows && (signOff(last, knows) || (text && all.length > 1 && last === signOff(text, knows).replace(/^[\s,.!-]+/, "") ? last : ""));
  if (signed) return partsToShow([...all.slice(0, -1), last.slice(0, last.length - signed.length)].filter((part) => /[\p{L}\d]/u.test(part)), matched, knows, text?.slice(0, text.length - signOff(text, knows).length));
  const have = whatTheyHave(all.join(" , "), matched);
  const over = startsOver(all.join(" , "), matched);
  let end = -3;
  const parts = all.flatMap((part) => {
    const start = end + 3;
    end = start + part.length;
    if (end <= over) return [];
    // "Tyson? Pass." comes as one piece.
    return (start < over ? part.slice(over - start) : part).split(/(?<=\?)\s+(?=\S)/)
      // "we don't do pork here. need turkey 40 lb", "rice only. bacon next month": one piece, but the second sentence stands alone.
      .flatMap((piece) => {
        const said = piece.split(/(?<=[a-z\d)][.!;])\s+(?=\S)/i);
        const [first = "", second = ""] = said;
        if (said.length !== 2) return [piece];
        if (putOff(text ?? all.join(" , ")).some((put) => second.toLowerCase().startsWith(put) || first.toLowerCase().trim().startsWith(put))) return said;
        return saysNo(first) && matched(first) && /^(?:what|which|do (?:you|u) (?:guys )?(?:have|carry|sell|got)|can (?:i|we) (?:get|have|order)|could (?:i|we) (?:get|have)|got any|how about) (?!else\b)[a-z\d]|^(?:(?:i|we|pls|please|so|but|just) )*(?:need|want|send|give me|get me|quote|how much|order)\b|^(?!(?:and|or|nor|n|also|same|either|neither|not|no)\b)(?:[\w'\u2019-]+ ){1,6}(?:please|pls|instead|only)\W*$|^(?:\d+ (?:cases?|cs|boxes|bags?|packs?|lbs?) (?:of )?(?:[\w'\u2019-]+ ?){1,3}|(?!(?:and|or|nor|n|also|same|either|neither|not|no)\b)(?:[\w'\u2019-]+ ){1,3}\d+ (?:cases?|cs|boxes|bags?|packs?|lbs?))\W*$/i.test(second) && matched(second) ? said : [piece];
      })
      // "no milk just ice cream"
      .flatMap((piece) => { const cut = /^\s*(?:no|not|skip|cancel|without|minus|dont (?:need|want)|don['\u2019]t (?:need|want)) (?:[\w&]+ ){1,3}(?=(?:just|only) (?!like|in|for|because|now|as|the same|if|when)[a-z])/i.exec(piece); return cut && matched(cut[0]) ? [cut[0], piece.slice(cut[0].length)] : [piece]; });
  });
  const late = putOff(text ?? all.join(" , "));
  const putLater = (part: string) => late.some((put) => part.toLowerCase().replace(/^\W+/, "").startsWith(put));
  // "rice + milk - carrot cake": cut at the plus, "milk - carrot cake" no longer looks like a no.
  const dashed = /\S ?\+ ?\S/.test(text ?? all.join(" + ")) && saysNo(text ?? all.join(" + "));
  // "no X, Y instead", "X is too expensive, Y instead": a thing they want, once they've said what it replaces.
  const REPLACED = /\b(?:too (?:expensive|pricey|costly|much|sweet|salty|spicy|big|small)|no|not|skip|cancel|drop|without|hold|out of)\b/i;
  // "cancel X. keep Y", "keep Y, drop X"
  const KEEP = /^\W*(?:(?:and|but|just|please|pls) )*keep (?:the |my |our )?(?=\p{L})(?!(?:it|them|this|that|these|those|both|all|everything|me|us|in)\b)/iu;
  const sideOfSwap = (part: string) => KEEP.test(part) && !REPLACED.test(part) && parts.some((other) => other !== part && REPLACED.test(other)) ? part.replace(KEEP, "") : (REPLACED.test(parts[parts.indexOf(part) - 1] ?? "") && !REPLACED.test(part) ? part.replace(/ instead(?=\W*(?:(?:please|pls|thanks?)\W*)?$)/i, "") : part);
  const wanted = (part: string) => part.replace(/^\W*(?:(?:please|pls|can you|could you|and|but|just) )*(?:swap|sub|substitute|switch|trade) (?:in )?|^\W*but /iu, "").replace(/ in\s*$/i, "");
  const past = lastTime(parts);
  // "swap Y in for the X", "swap in Y for X": the first is what they want, the second goes. "substitute X with Y": the other way round.
  const IN_FOR = /^\W*(?:(?:please|pls|can you|could you|and|but|just) )*(?:swap|sub|substitute|switch|trade) (?:in [^.,;!?\n]+|[^.,;!?\n]+ in)\s*$/iu;
  const SUB_WITH = /(?<!\p{L})(?:sub|substitute) (?!in\b)[^.,;!?\n]+$/iu;
  const swapped = (at: number) => (/^\W*for \p{L}/iu.test(parts[at + 1] ?? "") && IN_FOR.test(parts[at] ?? "")) || (/^\W*but \p{L}/iu.test(parts[at] ?? "") && /^\W*(?:(?:we|i) (?:want|need) )?not \p{L}[^.;!?\n]*$/iu.test(parts[at - 1] ?? ""));
  const goes = (at: number) => at >= 0 && ((/^\W*for \p{L}/iu.test(parts[at] ?? "") && swapped(at - 1)) || (/^\W*with \p{L}/iu.test(parts[at + 1] ?? "") && SUB_WITH.test(parts[at] ?? "")));
  const clear = (part: string) => {
    if (goes(parts.indexOf(part))) return false;
    if (swapped(parts.indexOf(part))) part = wanted(part);
    if (past.includes(part) || /^\W*(?:besides|aside from|other than)\b/i.test(part)) return false;
    part = sideOfSwap(part);
    if (dashed && /[a-z\d)] [-\u2013\u2014] ?[a-z]/i.test(part)) return false;
    // "2 cs X before Friday", "call before delivery": a time, not something they had before.
    const typed = wordsOf(part).join(" ").replace(/\bbefore (?=(?:(?:the|this|next|our|my|coming) )*(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|satur|sat|sun)(?:day)?\b|(?:the |this |our |your |my )?(?:weekend|holidays?|christmas|xmas|new years?|thanksgiving|fiesta|party|event|noon|lunch|dinner|breakfast|opening|closing|service|deliver(?:y|ing)|drop ?off|pick ?up|coming|dropping|arriving|unloading|end of)\b|(?:\d{1,2} ?(?:am|pm)?|jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)\b)/g, "by ");
    if (have && part.includes(have.trim())) return false;
    // "hold sprite until next month, coke 4 cases now", "coke 5 / sprite 0 / fanta 2"
    if (parts.length > 1 && (/\bhold (?!(?:my|our|the) (?:order|delivery)\b)(?:(?!\d)[\w&]+ ){1,4}(?:until|till|til)\b/i.test(part) || (/[a-z)] ?x?0\W*$/i.test(part) && parts.some((other) => other !== part && /(?<![\d.])[1-9]/.test(other))))) return false;
    if (putLater(part)) return false;
    // "milk is all good, just need rice", "milk again? really?", "milk? in this economy?"
    if (/\b(?:is|are) (?:all |still )?(?:good|fine|okay|ok|set) ?$|\beconomy\b/.test(typed) || /\bagain ?\?/i.test(part)) return false;
    return !saysNo(part) && !SPOILS.test(typed) && !sentences(part).some((said) => TOGETHER.test(wordsOf(said).join(" "))) && !TOGETHER.test(typed) && !DOUBT.test(typed);
  };
  // "chicken. cancel that": a piece that may be a no and names nothing of ours could be about any of them.
  // "taro and pita, no lids": when the site has no such thing, that's how they want it packed, and says nothing about the rest.
  const PACKING = /^(?:(?:and|but|also|plus|with|just|please|pls) )*(?:no|without|skip|hold|leave out|(?:i |we )?(?:dont|do not) (?:need|want|send|include)|(?:i |we )?wont need) (?:the |any |more |extra )*(?:(?:plastic|paper|foam|extra|disposable) )?(?:lids?|straws?|utensils?|cutlery|napkins?|forks?|spoons?|knives|chopsticks|bags|shopping bags?|cup sleeves?|sleeves|stirrers?|carriers?|trays|box|boxes|ice|condiments|menus?|flyers?|labels|stickers)(?: (?:or|and) (?:lids?|straws?|utensils?|cutlery|napkins?|forks?|spoons?|knives|bags|sleeves|ice))*(?: (?:needed|necessary|required|please|pls|thanks?|this time|with (?:it|that|them|this)))*$/;
  const packing = (part: string) => !matched(part) && PACKING.test(wordsOf(part).join(" "));
  if (parts.some((part) => !matched(part) && !clear(part) && !packing(part))) return [];
  // "Pepsi, changed my mind. Dr Pepper only": what came before the change is no longer wanted.
  const MIND = /\b(?:changed? (?:my|our|his|her|their) minds?|(?:on|having) second thoughts?|actually|scratch that|correction)\b/;
  const turned = parts.reduce((last, part, at) => (MIND.test(part.toLowerCase()) ? at : last), -1);
  if (turned >= 0 && /\b(?:minds?|thoughts?) (?:about|on)\b/i.test(parts[turned] ?? "")) return [];
  // "Tyson, no thanks. Hormel please": a bare refusal is about what came before it, and we can't tell how much of it.
  const bare = parts.reduce((last, part, at) => (at > 0 && BARE_NO.test(part) ? at : last), -1);
  // "Tyson? Pass. How about Hormel?": what follows the refusal in the same piece still counts.
  const after = bare > 0 ? (parts[bare] ?? "").replace(BARE_NO, "").trim() : "";
  if (after) return partsToShow([after, ...parts.slice(bare + 1)], matched, knows, text);
  // "steaks other than ribeye and tbone" is cut before "tbone": after a no, a bare item may belong to it until they ask for something.
  let refusing = false;
  // "no pork - beef and chicken only": they want both. We never show one and drop the other without a word.
  let hanging = false;
  // "2 cs bleach and ammonia free cleaner": the "free" may cover both. An amount before that starts the list.
  const freed = new Set<number>();
  parts.forEach((part, at) => {
    if (!/^\W*(?:[\p{L}'\u2019]+[\s-]+){1,3}free\b(?! (?:delivery|shipping|samples?|of charge))/iu.test(part)) return;
    for (let i = at - 1; i >= 0; i--) {
      freed.add(i);
      if (/\d|\b(?:one|two|three|four|five|six|eight|ten|twelve|case|box|bag|couple|few|dozen|some)\b/i.test(parts[i] ?? "")) break;
    }
  });
  const newSentence = (part: string) => text !== undefined && /[.!?;\n]\s*$/.test(text.slice(0, Math.max(0, text.indexOf(part))));
  // "IPA and stout are off the list": the no covers every name joined to it, up to one with an amount or an ask of its own.
  parts.forEach((part, at) => {
    if (clear(part) || !/^\W*(?!(?:i|we|you|u|they|he|she|it|my|please|pls|no|not|dont|don['\u2019]t|sorry|but|so)\b)(?:[\p{L}\d'\u2019-]+ ){1,4}(?:are|r|were|aren['\u2019]?t|weren['\u2019]?t|have|haven['\u2019]?t|do|don['\u2019]?t|didn['\u2019]?t|won['\u2019]?t|can|can['\u2019]?t|need|needs|has|gotta|got|get|both|all|is|isn['\u2019]?t)\b/iu.test(part)) return;
    for (let i = at - 1; i >= 0 && !newSentence(parts[i + 1] ?? ""); i--) {
      if (/\d|\?|\b(?:one|two|three|four|five|six|eight|ten|twelve|case|box|bag|couple|few|dozen|some|need|want|get|send|give|order|bring|like|take|just|only|yes|please|pls)\b/i.test(parts[i] ?? "")) break;
      freed.add(i);
    }
  });
  // "gin, rum (skip), vodka": in brackets, the no is about that one, and about what "and" ties to it. "(skip both)" is about everything before it.
  const bracketed = new Set<number>();
  parts.forEach((part, at) => {
    const [, no = "", all] = /[\p{L}\d] ?(\((?:skip|no|none|cancel|out|not (?:needed|now|this time)|no need|0)(?: (?:it|this|that|one|(both|all|these|those|them)(?: \w+)?))?\))\W*$/iu.exec(part) ?? [];
    if (!no || clear(part) || !clear(part.slice(0, part.lastIndexOf(no)))) return;
    bracketed.add(at);
    for (let i = at - 1; i >= 0; i--) {
      const from = text?.lastIndexOf(parts[i + 1] ?? "") ?? -1;
      if (!all && from > 0 && !/(?:\b(?:and|n|or)|[&+/])\s*$/i.test((text ?? "").slice(0, from))) break;
      freed.add(i);
    }
  });
  // "taro and brisket, drop the taro": an item a no names stays out wherever else they typed it.
  const names = (part: string) => (part.toLowerCase().match(/[\p{L}\d'\u2019]{3,}/gu) ?? []).filter((word) => matched(word));
  const refused = parts.filter((part, at) => (saysNo(part) || goes(at)) && !clear(part)).map(names).filter((words) => words.length);
  return parts.filter((part, at) => {
    if (at < turned || at <= bare || freed.has(at)) return false;
    if (putLater(part)) return false;
    if (bracketed.has(at)) return false;
    // "swap X for Y", "instead of X, Y": the no is about X alone.
    if (/^\W*(?:for|with|to) \p{L}/iu.test(part) && !goes(at) && /(?<!\p{L})(?:swap|switch|replace|trade|change|sub|substitute) [^.;!?\n]*$/iu.test(parts[at - 1] ?? "")) refusing = false;
    else if (swapped(at)) refusing = false;
    else if (sideOfSwap(part) !== part) refusing = false;
    // "X, no Y, plus Z": the plus after a comma starts something they want.
    else if (text !== undefined && at > 0 && /[,;.]\s*(?:and )?(?:plus|also)\s*$/i.test(text.slice(0, Math.max(0, text.lastIndexOf(part))))) refusing = false;
    // "do not include X with my Y", "last time X, this time Y"
    else if (matched(part) && /^\W*with (?:my|our|this) /i.test(part) && /\b(?:don['\u2019]?t|do not) (?:include|send|put|add|bring) [^,.;!?\n]*$/i.test(parts[at - 1] ?? "")) refusing = false;
    else if (past.length && past.length < parts.length && /\bthis (?:time|week|month|order|delivery|year|round)\b|^\W*(?:(?:but|and|we|i|had|actually) )*(?:wanted|ordered|asked for) /i.test(part) && !past.includes(part)) refusing = false;
    else if (/^\W*(?:(?:so|but|and|please|pls) )?instead of [^,.;!?\n]*$/i.test(parts[at - 1] ?? "") && at === 1 && parts.length === 2) refusing = false;
    if (packing(part)) {
      refusing = true;
      return false;
    }
    if (!clear(part)) {
      refusing = true;
      hanging = /\s[-\u2013\u2014]\s+[a-z]/i.test(part);
      return false;
    }
    // A closing "please", or "on this order", isn't an ask of its own: "no rice and shrimp please", "no rice and shrimp on this order".
    if (/\d|^\s*(?:some|one|two|three|four|five|six|eight|ten|twelve|a (?:case|box|bag|couple|few|dozen)|(?:(?:and|but|then|instead|can you|please|pls),? )*add(?! (?:to|it|them|that|this)\b))\b|\b(?:yes|need|want|get|send|give|order|bring|just|only|lang|nalang|lamang|please|pls|have|like|take|how much|(?:whats|what['\u2019]?s|what is) the price|price (?:on|for|of)|quote (?:me|us|on|for))\b/i.test((newSentence(part) ? part : part.replace(/(?<=[a-z]\W+)(?:please|pls|plz)[\s.!]*(?:(?:thanks?|thank you|tnx|thx|po)[\s.!]*)?$/i, "")).replace(/\b(?:on|in|from|with|for|to) (?:this|the|that|my|our|today['\u2019]?s?|this week['\u2019]?s?) (?:\w+ )?order\b/gi, " "))) {
      if (refusing && hanging && /\b(?:only|lang|nalang|lamang)\W*(?:(?:please|pls|po|thanks?)\W*)?$/i.test(part)) return false;
      refusing = false;
    } else if (refusing && matched(part)) hanging = true;
    // "Ease up on the rye": with the site's words we can tell it holds one we don't know.
    return !refusing && matched(part) && !refused.some((words) => words.every((word) => part.toLowerCase().includes(word))) && (!knows || unsureWords(sideOfSwap(swapped(at) ? wanted(part) : part), knows, [sideOfSwap(swapped(at) ? wanted(part) : part)], matched).length === 0);
  });
}

/** "Mosa's - 4 cs Pepsi", "Tumon Bay Mall: need 2 cs": who's asking, before the first amount. Never one of the site's own words or a word that may be a no. */
const WHO_ASKS = /^\s*(\p{Lu}[\p{L}'\u2019&.]*(?: [\p{L}'\u2019&.]+){0,5})(?:\s+[-\u2013\u2014]\s+|\s*:\s+)(?=\d|(?:(?:[Ww]e|[Ii]|[Pp]lease|[Pp]ls) )?(?:[Nn]eed|[Ww]ant|[Oo]rder|[Ss]end)\b)/u;
/** "Unwanted: 2 cs taro", "Overstock: …", "Damaged: …": a list of what they don't want more of, not a customer. */
const NOT_WHO = /\b(?:un(?:wanted|used|sold|needed|opened)|over(?:stock(?:ed)?|sent|shipped|supply|age)|excess|surplus|leftovers?|returns?|returned|returning|refunds?|credits?|complaints?|damaged?|damages|broken|spoil(?:ed|age)|expired|recall(?:ed|s)?|missing|short(?:ed|age)?|wrong|mistakes?|waste|donat\w*|discontinu\w*|sold|out|disposal|dispose|paused?|on pause|postponed?|later|received|have|on hand|in stock)\b/i;
function whoAsks(text: string, knows: (word: string) => boolean): string {
  const [head = "", name = ""] = WHO_ASKS.exec(text) ?? [];
  if (!head || saysNo(name) || NOT_WHO.test(name) || SPOILS.test(name.toLowerCase()) || wordsOf(name).some((word) => knows(word) || FOODS.has(word))) return "";
  return head;
}

/** "Thanks! - Ben", "Thank you. Maria from Jeff's": who's writing. Only with a capital, and never one of the site's own words or a word that may be a no. */
const SIGNED = /(?<=\b(?:[Tt]hanks?|THANKS|[Tt]hank [Yy]ou|[Tt]hx|[Tt]nx|[Tt]y|[Ss]alamat|[Mm]a['\u2019]?[aå]se['\u2019]?|[Rr]egards|[Cc]heers)(?: (?:so much|again|a lot|very much|po))?[\s.!,]*)(?:[\s.!,]|[-\u2013\u2014~]\s)[-\u2013\u2014~]?\s*(?!(?:No|Not|None|Nothing|Nada|Never|Nix|Skip|Cancel|Hold|Stop|Minus|Without|Less|Except|But|Instead|Wait|Forget|Scratch|Drop|Remove|Leave|Avoid|Ditch|Refrain|Abstain|Stay|Free|Only|Just|Actually)\b)\p{Lu}[\p{L}'\u2019.]+(?: \p{Lu}[\p{L}'\u2019.]*)?(?:,? (?:from|at|with|of) (?:the )?\p{Lu}[\p{L}'\u2019&. -]{1,40})?[\s.!]*$/u;
function signOff(text: string, knows: (word: string) => boolean): string {
  const tail = signature(text) || (SIGNED.exec(text)?.[0] ?? "");
  return tail && tail.length < text.length && !wordsOf(tail).some(knows) ? tail : "";
}

/**
 * The words we don't know, or [] when the text reads as a plain search or order.
 * `knows` says whether a word is one of the site's own: every word in its names, brands, descriptions and search words.
 * A site may put "item" in place of its own names first. `parts` are the order's items (`splitOrder`). A part that is only an amount and one or two unknown words is an item the site
 * doesn't list ("3 dragonfruit"), not a sentence, so it doesn't count. Pass `matched` to say whether a part holds a listed item.
 */
export function unsureWords(text: string, knows: (word: string) => boolean, parts: readonly string[] = [text], matched: (part: string) => boolean = () => true): string[] {
  const asking = whoAsks(text, knows);
  if (asking) return unsureWords(text.slice(asking.length), knows, parts.map((part, at) => (at === 0 && part.startsWith(asking.trimStart()) ? part.slice(asking.trimStart().length) : part)), matched);
  const signed = signOff(text, knows);
  if (signed) return unsureWords(text.slice(0, -signed.length), knows, parts.map((part, at) => (at === parts.length - 1 && part.endsWith(signed.trimEnd()) ? part.slice(0, -signed.trimEnd().length) : part)).filter((part) => /[\p{L}\d]/u.test(part)), matched);
  if (ALSO_NEED.test(text)) return unsureWords(text.replace(ALSO_NEED, "$1with"), knows, parts.map((part) => part.replace(/\b(?:besides|aside from|other than)\b/i, "with")), matched);
  if (lastTime(parts).length) return ["last"];
  // The order may be cut between "Treet is out" and "need 3 cases", so this one is read from the whole text.
  const ranOut = text.toLowerCase().search(RAN_OUT) >= 0;
  const words = (part: string) => wordsOf(part, ranOut);
  if (whatTheyHave(text, (part) => matched(part) && wordsOf(part).some((word) => word === "item" || knows(word)))) return ["have"];
  // One word alone is a search, however it's spelled.
  if (/^\s*[a-z'’-]+\s*$/i.test(text)) return [];
  if (startsOver(text, (part) => matched(part) && wordsOf(part).some((word) => word === "item" || knows(word))) >= 0) return ["just"];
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
  // Once over the whole text and once over each item: "lettuce 2 cs, can the bacon, onions 3 cs".
  const together = [text, ...(parts.length > 1 ? parts : []), ...sentences(text).filter((said) => matched(said))].map((part) => words(part).join(" ").match(TOGETHER)?.[0]).filter((found) => found !== undefined).slice(0, 1);
  if (unsure.length && !together.length && asked()) return [];
  if (!unsure.length) unsure.push(...together);
  return unsure;
}
