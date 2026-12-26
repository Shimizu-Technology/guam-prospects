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

const KNOWN = new Set(HELPERS.split(/\s+/));

/** "can go", "all set", "good on": two harmless words that aren't harmless together. */
const TOGETHER = /\b(?:good (?:on|for now|with(?:out)?)|all (?:set|good) (?:on|for|with)|set (?:on|for|with) (?:the )?|plenty|enough|too [a-z]+|stays? (?:home|out|away|behind)|credit (?:for|on)|(?:other|another|different|new) (?:supplier|vendor|distributor)|cut (?:from|out)|(?:only|just) (?:if|when)|used to|make(?:s)? (?:me|us|him|her|them)|take(?:s)? (?:it|them|that|this|those)|as if|like i(?:ve)? (?:said|told)|close(?:d)? (?:to|on)|why (?:is|are|do|does|did|would|the)|who (?:would|wants?|needs?|sent|ordered|put))\b/;

function near(word: string, knows: (word: string) => boolean): boolean {
  const known = (w: string) => KNOWN.has(w) || FOODS.has(w) || knows(w);
  if (known(word) || known(word.replace(/e?s$/, "")) || known(`${word}s`)) return true;
  if (word.length < 5) return false;
  // One slip of the finger in a longer word: "delivry", "frdiay", "restaurnt".
  for (let i = 0; i < word.length; i++) {
    if (word.length > 5 && known(word.slice(0, i) + word.slice(i + 1))) return true;
    if (i && known(word.slice(0, i - 1) + word[i] + word[i - 1] + word.slice(i + 1))) return true;
    for (const letter of "aeiouhlrsntckpymdbgfvw") {
      if (known(word.slice(0, i) + letter + word.slice(i)) || (word.length > 5 && known(word.slice(0, i) + letter + word.slice(i + 1)))) return true;
    }
  }
  return false;
}

/**
 * The words we don't know, or [] when the text reads as a plain search or order.
 * `knows` says whether a word is one of the site's own: every word in its names, brands, descriptions and search words.
 * `parts` are the order's items (`splitOrder`). A part that is only an amount and one or two unknown words is an item the site
 * doesn't list ("3 dragonfruit"), not a sentence, so it doesn't count. Pass `matched` to say whether a part holds a listed item.
 */
export function unsureWords(text: string, knows: (word: string) => boolean, parts: readonly string[] = [text], matched: (part: string) => boolean = () => true): string[] {
  const words = (part: string) => withoutHarmless(part.normalize("NFKD").toLowerCase().replace(/(?<=[a-z])[\u0300-\u036f]+/g, "").replace(/['’‘`´]/g, "").replace(/([a-z]{3,})-less\b/g, "$1less")).match(/[a-z]+/g) ?? [];
  const unsure: string[] = [];
  for (const part of parts) {
    const typed = words(part);
    const strange = typed.filter((word) => !near(word, knows));
    if (strange.length && !matched(part) && typed.length - typed.filter((word) => KNOWN.has(word)).length <= 2 && typed.length <= 4) continue;
    unsure.push(...strange);
  }
  if (!unsure.length) unsure.push(...(words(text).join(" ").match(TOGETHER)?.slice(0, 1) ?? []));
  return unsure;
}
