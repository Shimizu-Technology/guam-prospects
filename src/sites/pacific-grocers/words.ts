import { fold } from "../../kit/search.ts";
import { formatList } from "./data.ts";
import { rightNow } from "./hours.ts";
import { ELSEWHERE, EXPORTS, isPlace, list, placeIn, routeOf } from "./places.ts";

/** The words a request is made of, sorted by what each one does. Anything on none of these lists is kept, never guessed at. */

/** Said around any request. Any other word beside an item, and it only comes close. `requests.test.mjs` holds the same list, so it can't grow unnoticed. */
export const FILLER = list(
  "do does you u yall guys i im ive we weve were me us have has got get carry sell stock need needs want wants order buy the a an some any more r please pls plz thanks thank thx tnx ty tysm salamat hi hello hey yo hafa adai in of to is are there",
);
/** Filler only when it's said together: "looking for" is, "for 300 people" isn't. */
export const FILLER_PHRASES = [
  "looking for", "ran out", "run out", "running out", "running low on", "running low", "low on", "out of", "good morning", "good afternoon", "good evening", "thank you",
  "can i", "can we", "can you", "can u", "could i", "could we", "could you", "may i", "may we", "would like", "id like", "wed like",
].map((phrase) => phrase.split(" "));

/** Said about any item, so they don't make it a different one. */
export const NEUTRAL = list("and or plus with w by from size sizes sized flavor flavors flavored flavour flavoured brand brands product products item items kind kinds type types can cans tin tins bottle bottles bottled btl btls pack packs package packages each per case cases cs pallet pallets come comes anything something everything other");

export const TIME = list(
  "today tonight tomorrow morning afternoon evening night noon midnight week weeks weekend weekends weekday weekdays weekly daily month months monthly year years day days hour hours minutes monday tuesday wednesday thursday friday saturday sunday mondays tuesdays wednesdays thursdays fridays saturdays sundays mon tue tues wed thu thur thurs fri sat sun am pm oclock now asap urgent urgently early earlier late later soon time times when until till til by before after on at every next this last through between holiday holidays christmas thanksgiving easter labor memorial liberation independence january february march april june july august september october november december jan feb apr aug sept sep oct nov dec",
);
/** Ordinary words of a sentence. Next to an item's name they don't change which item it is; "brush" would. */
const SENTENCE = list(
  "besides aside apart though although carrying carries my our your ur r stuff thing things his her their mine ours it its this that these those here my for to at on out off up down about around into over under than then too also just only but if so because as no not dont doesnt didnt cant wont without except minus instead very really still ever yet again once twice " +
    "every all both another different same cheap cheaper cheapest best much many more most less few enough what whats which who whose where wheres when whens why how hows was be been am did done doing could would should will shall might must let lets know ask asking tell say said see give gimme send bring sent call email text fax number phone telephone contact talk speak person someone anyone people guests kids family friend friends " +
    "party parties event events wedding fiesta funeral picnic catering caterer restaurant restaurants hotel hotels store stores shop shops cafe bakery market markets school schools kitchen church office offices home house customer customers staff boss hold holds holding reserve reserved manager business wholesale retail discount discounts deal deals sale sales special specials promo promotion sample samples " +
    "price prices pricing priced cost costs fee fees charge charges free quote invoice invoices bill tax pay paying payment cash check cheque card credit terms term net account accounts open minimum minimums min maximum max limit available availability left inside large " +
    "contain contains containing made make makes expire expires expiration expired date dates last lasts keep keeps ship ships shipping shipped shipment export exports deliver delivers delivering delivery deliveries delivered pickup pick closed close closes closing opening opens hours address location located directions job jobs hiring hire rep reps representative salesman catalog catalogue list lists merchandising merchandiser merchandisers sampling demo demos walk walkin emergency " +
    "line lines ordered orders ordering reorder delay delayed missing wrong damaged return refund replace replaced confirm confirmed asap mr mrs ms maam sir good ok okay yes hope having think wondering wonder help helping using use used cook cooking serve serving like likes prefer usual usually regular if " +
    "abt needed needing required require accept accepts take takes took taking taken go goes going gone went come coming came start starts starting put puts find found looking look looks try trying tried change changed changes set sets add added sorry hey maybe perhaps actually already almost always never sometimes often later sooner quick quickly fast rush ready happy great nice new old first second third next previous same total amount number both half full whole part rest set able unable must could well youre youve theyre thats theres isnt arent wasnt werent havent hasnt havent ill ive hes shes were problem question questions issue reply answer respond response back forward please regards sincerely attn dear team folks anybody everybody somebody nobody somewhere ebt snap wic visa mastercard amex venmo zelle paypal credit receipt receipts vat gst per plus including include includes included such like similar equivalent alternative alternatives substitute substitutes option options kind type usd dollar dollars buck bucks cent cents under below above between near nearest close far roughly approximately approx total " +
    "cards invoicing refunds returns apply application resume vacancy parking website online app portal login instagram facebook whatsapp owner owners membership member members donation donations sponsor sponsorship insurance license permit w9 certificate coupon coupons financing loan statement statements wholesaler distributor zip code discontinued recall recalled dock loading forklift barbecue bbq jalapeno buffalo individual individuals public " +
    "lol lmao haha hahaha hehe lmk omg btw fyi tho thru tmrw b4 po opo ko na ang lang naman din nga nangga siguro bro bruh sis cuz dude boss hubby wifey tita tito nino nina ate kuya lola lolo nephew niece pic pics photo photos gcash cashapp apple gonna gotta wanna kinda sorta love loves loving corner downstairs upstairs yesterday hii hiii gm lil lemme tryna trynna layaway surprise display displays supplier booth feed feeds airport cargo kayo ba may meron saw ad ads n nd thx tnx ty restock restocking crazy ppl coop waiting maam/sir chance machine vending cafeteria highschool plates grab double thru busy them mixed assorted kao guaha guahu pabili pahingi magkano isang dalawang tatlong ng nang appointment strictly solely exclusively purely olny onyl whichever whatever either getting",
);
/** How it's packed. On its own it's still something they want to buy. */
const PACKING = list(
  "dozen oz ozs ounce ounces fl fluid ml gal gals gallon gallons quart quarts pint pints liter liters litre lb lbs pound pounds kg gram grams jar jars jug jugs bag bags box boxes carton cartons crate tray trays packed large larger big bigger small smaller mini jumbo family bulk full half",
);
/** Ordinary business that no product answers: "do you take cards", "minimum order", "who do I talk to". */
const BUSINESS = list("card cards credit account accounts minimum minimums min payment payments pay paying terms invoice invoices invoicing bill job jobs hiring hire apply application resume vacancy parking refund refunds return returns receipt receipts ebt snap wic visa mastercard amex venmo zelle paypal cash check cheque owner owners website online app membership financing donation donations sponsorship insurance license stamps dock forklift individual individuals public");
/** Asked about us, not about something to buy. `strange` is any word we can't place. */
export function isBusiness(words: readonly string[], typed: string, strange: boolean): boolean {
  if (/^(?:(?:hi|hello|hey|hafa adai|good \w+)\b[\s,!.]*)*(?:who|whos|who['’]s|why|when|what time|how(?! (?:much|many|big|large)\b))\b/i.test(typed)) return true;
  if (/\bprice ?lists?\b|\bcatalog(?:ue)?s?\b/i.test(typed)) return true;
  if (strange) return QUESTION.test(typed) && words.some((word) => BUSINESS.has(word));
  return words.some((word) => isContext(word) && !PACKING.has(word) && !/\d/.test(word));
}
/** Foods to leave out, and who a food is safe for, are the kit's to read (`dietRequest`). These are the other things a label prints and we don't. */
const LABEL = list("organic ingredient ingredients nutrition calorie calories sodium caffeine cholesterol unsweetened sweetened halal kosher vegan vegetarian gluten allergy allergies allergic allergen allergens msg");
const HELD_BACK = "sugar|salt|sodium|fat|caffeine|cholesterol|calories?|carbs?|sweeteners?|bleach|scent|fragrance";
/** What it's made of: the item they ask about can stand there while they ask. */
export const asksContents = (typed: string) => /\b(?:ingredients?|nutrition\w*|calories?)\b|\bwhat(?:['’]?s| is)(?: \w+)? (?:in|inside)(?! (?:stock|season|store|guam|saipan|there|your|the (?:store|case|warehouse|catalog))\b) \w/i.test(typed);
/**
 * "Does vienna have chicken?" asks what's inside, as "is there pork in treet?" does. "Do you have" asks about us, and "does it
 * have a bigger size" about how it's packed. Gives the words they ask after. `ours` knows an item's words from a brand's.
 */
export function asksInside(typed: string, ours: (word: string) => boolean): string[] | null {
  const [, what = "", inside = ""] = /\b(?:do|does|did)\s+(?!(?:you|u|ya|y['’]?all|yall|they|we|i|guam|saipan)\b)([^,;?!.\n]{2,60}?)\s+(?:have|has|got|contain|contains|include|includes)\s+([^;!.\n]+)/i.exec(typed) ?? [];
  if (!what || !fold(what).split(" ").some(ours)) return null;
  const after = fold(inside).split(" ").filter((word) => word && !FILLER.has(word) && !NEUTRAL.has(word) && (!isContext(word) || LABEL.has(word)));
  return after.length > 0 ? after : null;
}
/** What it has to be: "sugar-free lemonade", "low sodium". Nothing we show prints that, so nothing is offered. "Diet Coke" is a name. */
export const asksClaim = (typed: string) =>
  new RegExp(`\\b(?:organic|unsweetened|sugarless|unsalted|decaf\\w*|low[ -]cal|lower|diet(?! (?:coke|pepsi|sprite|dr|7|mountain|soda|cola|root)))\\b|\\b(?:${HELD_BACK})[ -]?free\\b|\\b(?:no|not|low|less|zero|0|without|reduced|non|light)[ -](?:any |added |in |much )*(?:${HELD_BACK})\\b`, "i").test(typed);
export const isContext = (word: string) => SENTENCE.has(word) || PACKING.has(word) || NEGATIONS.has(word) || TIME.has(word) || LABEL.has(word) || isPlace(word);
/** Ordinary words that can turn a sentence around: "send it back", "over it", "treet has to go", "leave it off". */
const TURNS = list(
  "over under off out up down about around into around back less few fewer instead without except minus no not dont doesnt didnt cant wont isnt arent wasnt werent havent hasnt shouldnt couldnt wouldnt never ever yet again once twice hold holds holding keep keeps last lasts left leave go goes going gone went was be been being did done doing return returns refund refunds replace replaced recall recalled wrong damaged missing delay delayed problem problems issue change changed changes " +
    "different another nobody somewhere unable stop use used discontinued sometimes close closed far sorry rather put puts substitute substitutes alternative alternatives nothing taken took already still expire expires expired skip omit omitting avoid avoiding exclude excluding wo end ends lost lose had else both only just but if because as how why who whos too very really so",
);
export const mayTurn = (word: string) => TURNS.has(word) || NEGATIONS.has(word);
/** Ordinary asking and ordering, and nothing that could mean no. */
export const isPlain = (word: string) => isContext(word) && !TURNS.has(word) && !NEGATIONS.has(word);
/** Beside a brand and one of its items ("Arizona, just the mango by Friday"), these don't turn that one away. */
const ONLY = list("just only also too especially mostly mainly like such as including include includes for to at on by my our this that these those here what which whats how much many is it be deliver delivers delivery delivered price prices pricing cost costs quote thats first second both all every another different if send bring");
export const singlesOut = (word: string | undefined, typed: string) => (word ? ONLY.has(word) || TIME.has(word) || isPlace(word) || PACKING.has(word) || /^x?\d|^x$/.test(word) : /^[$@%#"'“”‘’]+$/.test(typed));
export const NEGATIONS = list("no not without except minus dont excluding exclude wo avoid avoiding omit omitting skip nothing never");
export const QUESTION = /^(?:(?:hi|hello|hey|yo|hafa adai|h[aå]fa adai|good (?:morning|afternoon|evening))\b[\s,!.]*)*(?:do|does|did|can|could|would|will|is|are|r|have|has|how|hows|what|whats|what['’]s|when|where|wheres|where['’]s|which|who|why)\b/i;

/** What Pacific Grocers publishes, said in answer to a question about it. */
export interface Said {
  lead: string;
  more: string;
  /** What the button says, when the plain one would be vague. */
  ask?: string;
  /** `more` is what's still theirs to ask, so it's said last. */
  asks?: boolean;
  /** It's about this minute, so it's read off the clock again whenever it's drawn. */
  now?: boolean;
}
/** What they named, and when. */
interface Asked {
  has: (...words: string[]) => boolean;
  typed: string;
  /** Their own words said Saipan and not Guam, or the other way round. */
  office: ReturnType<typeof placeIn>;
  /** They want it shipped off Guam: "Chuuk", "the other islands", "Micronesia". */
  abroad: boolean;
  /** Nothing else was asked, so there's room to say all of it. */
  alone: boolean;
}
interface Topic {
  name: "deliver" | "export" | "pickup" | "address" | "contact" | "merchandising" | "sampling" | "hours" | "base";
  /** One of these makes it the question. */
  is: Set<string>;
  /** These may be in it too. Any other word, and we can't be sure what's being asked, so nothing is answered. */
  may: Set<string>;
  say: (asked: Asked) => Said;
}
const AROUND = "around r your ur youre my our it this that all any anywhere everywhere much how what whats when where which will would be for and or on at from about give tell know ask offer offers available possible if so just also still really";
const COUNTS = "zero one two three four five six seven eight nine ten eleven twelve".split(" ");
const DAY = /\b(?:(by|for|on|this|next)\s+)?(mon|tues|wednes|thurs|fri|satur|sun)day\b|\b(?:(by|for)\s+)?(today|tomorrow)\b/gi;
/**
 * What they still have to ask, in their own terms: "Ask Guam to confirm four cases for Friday." A number or a day is said
 * only when it's the one number or the one day in the line, and nothing around it could make it mean something else.
 */
export function toConfirm(typed: string, who: string): string {
  const plain = !/\b(?:no|not|don['’]?t|never|or|about|around|maybe|between|before|after|until|till?|since|last|every|each|except|instead|\d+\s*(?:-|–|to)\s*\d+)\b|[/$?½¼¾]|\d[.,]\d/i.test(typed);
  const numbers = typed.match(new RegExp(String.raw`\d+|\b(?:${COUNTS.slice(1).join("|")})\b`, "gi")) ?? [];
  const [, n = ""] = new RegExp(String.raw`(?<![\w#@-])(\d{1,2}|${COUNTS.slice(1).join("|")})\s*(?:cases?|cs|cse)\b`, "i").exec(typed) ?? [];
  const count = plain && numbers.length === 1 && n && Number(n) !== 0 ? `${COUNTS[Number(n)] ?? n.toLowerCase()} case${/^(?:1|one)$/i.test(n) ? "" : "s"}` : "";
  const days = [...typed.matchAll(DAY)];
  const [[, how, , near, soon] = []] = days;
  const [[day = ""] = []] = days;
  const named = day.replace(/^\s*(?:by|for|on|this|next)\s+/i, "").toLowerCase();
  const when = plain && days.length === 1 && (how ?? near ?? "for").toLowerCase();
  const said = !when ? "" : `${when === "by" ? "by" : when === "next" ? "for next" : "for"} ${soon ? named : named.charAt(0).toUpperCase() + named.slice(1)}`;
  const what = [count, said].filter(Boolean).join(" ");
  return what ? `Ask ${who} to confirm ${count ? what : `it ${what}`}.` : `Ask ${who} to confirm the details.`;
}
const ISLANDS = "We export to Saipan, Chuuk, Kosrae, and Pohnpei.";
const GUAM_ADDRESS = "196 Juan C. Fejeran St., Barrigada, GU 96913.";
const SAIPAN_MAIL = "PMB 717 Box 10000, Saipan, MP 96950.";

const SHIPPING = "Ask about shipping";
/** "Do you deliver to Okinawa": a place we publish nothing about, so it's neither a yes nor a no. */
function somewhereElse(words: readonly string[], typed: string, understood: (word: string) => boolean): Said | null {
  const place = words.filter((word) => !understood(word));
  if (place.length === 0 || place.length > 3 || !new RegExp(`\\b(?:to|in|into|reach)(?: the)? ${place.join(" ")}\\b`).test(fold(typed))) return null;
  return { lead: "Ask us about that one.", more: "The exports we publish are to Saipan, Chuuk, Kosrae, and Pohnpei.", ask: SHIPPING };
}

const exporting = ({ has, typed, office }: Asked): Said => {
  if (office === "saipan" && ![...EXPORTS].some((place) => has(place)) && !/\bislands\b/i.test(typed)) return { lead: ISLANDS, more: "By air cargo and by sea. Ask our Saipan office about delivery there.", ask: SHIPPING };
  const elsewhere = [...ELSEWHERE].some((place) => !/^(?:islands?|micronesia)$/.test(place) && has(place));
  return { lead: ISLANDS, more: `By air cargo and by sea. ${elsewhere ? "Ask us about anywhere else." : "Ask us for freight terms."}`, ask: SHIPPING };
};
const delivering = (asked: Asked): Said => {
  const { has, typed } = asked;
  if (asked.abroad || asked.office === "saipan") return exporting(asked);
  // The published words are about local orders from a business, so a home is the office's to confirm.
  if (has(...HOME)) return { lead: "“We charge NO delivery fees for all local orders.”", more: "That’s what we publish for Guam. Ask the office to confirm your address." };
  const simple = !has("how", "much", "minimum", "minimums", "when", "what", "whats", "or", "time", "hours") && !/\d/.test(typed.replace(/\b969\d\d\b/g, "")) && !namesTime(has);
  return { lead: "Local delivery is free anywhere on Guam.", more: `Emergency runs included.${simple ? "" : ` ${toConfirm(typed, "us")}`}`, asks: !simple };
};
/** An order that says where on Guam it goes. */
export const DELIVERED: Said = { lead: "Local delivery is free anywhere on Guam.", more: "", asks: true };
const HOME = "home homes house houses apartment apartments condo residence residential residences doorstep door".split(" ");

/** "Are you open now", "r u open?", "still open today". Any other day or hour in it, and it's the week they want. */
const ASKS_NOW = /^(?![^]*\b(?:tomorrow|tonight|until|till?|every|holidays?|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|weekends?|christmas|new year\S*|what|when|hours)\b)(?![^]*\d)[^]*(?:\b(?:are|r|is)\b[^]*\bopen(?:ed)?\b|\b(?:open|closed)\b[^]*\b(?:now|today)\b|\bstill open\b|\b(?:you|u|yall|you guys) (?:open|closed)\b)/i;
/** "How do I order", "where can we place an order", "can I order online". With an item in it, it's an order. */
const HOW_TO_ORDER = /^(?!.*\bwhere(?:['’]?s| is| are)\b)\W*(?:(?:hi|hey|hello|ok|so)\b[\s,!.]*)*(?:(?:how|where|who|can|could|may|do|does|is|what|whats|what['’]s)\b[\s']*)+(?:(?:do|does|can|could|would|should|may|to|i|we|you|u|a|the|my|our|store|customer|someone|one|there|way|best|it|possible|need|want|have|like|guys|go|call|contact|talk)\s+)*(?:(?:place|make|put in|send in|submit|start|take|accept|for|about|with|by)\s+)*(?:an?\s+|my\s+|our\s+|the\s+|your\s+)?(?:(?:online|phone|new|first)\s+)?(?:re)?order(?:s|ing)?(?:\s+(?:online|on ?line|by (?:phone|email|text)|over the phone|on (?:the|your|this) (?:website|site|web)|here|from(?: (?:you|u|yall|you guys|pacific grocers|here))?|with (?:you|u)|for (?:my|our|a|the) (?:store|shop|restaurant|hotel|business|kitchen|cafe)|(?:in|on|from|for|at)?\s*(?:both\s+)?(?:guam|saipan)(?:\s+(?:and|or|&)\s+(?:in |on )?(?:guam|saipan))?|please|pls|now|today|stuff|something|products?|items?|supplies|food|groceries))*\W*$/i;
/** "I'm in Saipan, how do I order" */
const FROM_WHERE = /^\W*(?:(?:i|we)(?:['’]?m|['’]?re| am| are)\s+)?(?:in|on|from)\s+(?:guam|saipan)\b[\s,.!-]*/i;
/** "Ordering in Saipan", "place an order Saipan" */
const ORDER_THERE = /^\W*(?:(?:to\s+)?place\s+(?:an?\s+)?orders?|(?:how to |to )?order(?:ing)?)\s+(?:(?:in|on|from|for)\s+)?(?:guam|saipan)\W*$/i;
/** Phone and sales-rep orders are published for Guam only, so Saipan's own office has to say how it takes them. */
function howToOrder(typed: string): Said {
  const office = placeIn(typed);
  if (office === "saipan") return { lead: "Call Saipan at (670) 288-1231 to confirm how to order.", more: "" };
  if (office === "guam") return { lead: "Order by phone, or through your sales rep.", more: "Guam (671) 649-6978." };
  return { lead: "On Guam, order by phone, or through your sales rep.", more: "Guam (671) 649-6978. To confirm for Saipan, call (670) 288-1231." };
}
const TOPICS: Topic[] = [
  {
    name: "base",
    is: list("military base bases commissary commissaries"),
    may: list(`${AROUND} deliver delivers delivering delivery deliveries delivered supply supplies supplying service services store stores retailer retailers food customer customers go run runs army navy marine marines naval air force andersen anderson afb camp blaz orders order islandwide onto`),
    // What we publish is that we supply them. How it gets through the gate is for the office to say.
    say: () => ({ lead: "We supply food retailers on base.", more: "Ask us about delivery there." }),
  },
  {
    name: "deliver",
    is: list("deliver delivers delivering delivery deliveries delivered"),
    may: list(`${AROUND} ${HOME.join(" ")} free charge charges cost costs fee fees price prices minimum minimums order orders emergency emergencies rush same whole other outer nearby island islands wide islandwide local store stores restaurant restaurants hotel hotels shop business office village villages area south southern north northern go service services run runs truck trucks air sea off boat plane barge cargo freight neighbor neighboring overseas outside zip code`),
    say: delivering,
  },
  {
    name: "export",
    is: list("export exports exporting ship ships shipping shipment shipments freight"),
    may: list(`${AROUND} other outer nearby neighbor neighboring overseas outside zip code boat plane barge air sea cargo ocean freight container containers cost costs fee fees price prices quote order orders minimum store restaurant hotel island islands off to`),
    say: (asked) => (asked.office === "guam" && !asked.abroad ? delivering(asked) : exporting(asked)),
  },
  {
    name: "pickup",
    is: list("pickup pick walk walkin walkins collect curbside"),
    may: list(`${AROUND} curbside curb side up in ins both either order orders myself customer customers welcome allowed warehouse store same come go by`),
    say: ({ office, abroad, typed }) => (office === "saipan" || abroad ? { lead: "", more: "" } : /\bcurb ?-?side\b/i.test(typed) ? { lead: "Walk-in and pickup customers are welcome on Guam.", more: "Ask us about curbside pickup." } : { lead: "Walk-in and pickup customers are welcome on Guam.", more: routeOf(typed).to.includes("Saipan") ? "To confirm for Saipan, call (670) 288-1231." : `Our Guam address is ${GUAM_ADDRESS}` }),
  },
  {
    name: "address",
    is: list("address addresses location locations located directions wheres where mailing"),
    may: list(`${AROUND} business office offices branch branches warehouse store shop building company place find mail street exactly`),
    say: ({ office, abroad }) => {
      if (abroad) return { lead: "", more: "" };
      if (office === "saipan") return { lead: `Saipan mail goes to ${SAIPAN_MAIL}`, more: "For directions, call (670) 288-1231." };
      if (office === "guam") return { lead: GUAM_ADDRESS, more: "That’s our Guam office." };
      return { lead: `Guam: ${GUAM_ADDRESS}`, more: `Saipan mail: ${SAIPAN_MAIL}` };
    },
  },
  {
    name: "contact",
    is: list("phone telephone number numbers contact fax email"),
    may: list(`${AROUND} office offices branch call reach address business main warehouse store info information details order orders ordering place placing send sending submit take accept both`),
    say: ({ has, office, typed }) => {
      // Neither the mailbox nor the fax is published as a way to order.
      if (has("fax", "email") && /\b(?:re)?order(?:s|ing)?\b/i.test(typed)) return howToOrder(typed);
      if (has("fax")) return office === "saipan" ? { lead: "Saipan fax: (670) 288-1239.", more: "" } : office === "guam" ? { lead: "Guam fax: (671) 649-6980.", more: "" } : { lead: "Guam (671) 649-6980. Saipan (670) 288-1239.", more: "Those are the fax numbers." };
      if (has("email")) return office === "saipan" ? { lead: "Call Saipan on (670) 288-1231.", more: "That office lists no email." } : { lead: "service@pacificgrocers.com", more: "That reaches our Guam office. For Saipan, call (670) 288-1231." };
      const more = "More numbers are under Hours and contact.";
      return { lead: office === "saipan" ? "Saipan (670) 288-1231." : office === "guam" ? "Guam (671) 649-6978." : "Guam (671) 649-6978. Saipan (670) 288-1231.", more };
    },
  },
  {
    name: "merchandising",
    is: list("merchandising merchandise merchandiser merchandisers restocking restock restocks"),
    may: list(`${AROUND} stock stocks stocking help support service services shelf shelves store stores supermarket supermarkets have can could team staff people`),
    say: () => ({ lead: "Our merchandisers restock and organize the shelves that hold our goods in local supermarkets.", more: "Ask us about yours." }),
  },
  {
    name: "sampling",
    is: list("sampling samplings demos"),
    may: list(`${AROUND} food event events store in help support service services`),
    say: () => ({ lead: "Our marketing team sets up food sampling in the store.", more: "Ask us about yours." }),
  },
  {
    name: "hours",
    is: list("hours open opens opening openings close closes closed closing sunday sundays"),
    may: list(`${AROUND} business office offices branch branches warehouse store shop today late early now rn right currently guys until usual regular normal holiday holidays new good year years eve black`),
    say: ({ has, typed, alone }) => {
      if (alone && ASKS_NOW.test(typed)) return { ...rightNow(), now: true };
      const both = alone ? "The same on Guam and Saipan. Call ahead on holidays." : "";
      if (has("sunday", "sundays", "sun")) return { lead: "Closed Sunday.", more: `Monday to Friday 8 am to 5 pm, Saturday 8 am to noon. ${both}` };
      if (has("weekend", "weekends")) return { lead: "Saturday 8 am to noon, closed Sunday.", more: `Monday to Friday 8 am to 5 pm. ${both}` };
      if (has("saturday", "saturdays", "sat")) return { lead: "Saturday 8 am to noon.", more: `Monday to Friday 8 am to 5 pm, closed Sunday. ${both}` };
      if (/\bholidays?\b|\bchristmas\b|\bthanksgiving\b|\beaster\b|\bnew year|\bgood friday\b|\b(?:labor|memorial|liberation|independence) day\b|\bblack friday\b|\b4th of july\b|\bjuly (?:4|4th|fourth)\b/i.test(typed)) return { lead: "Call ahead on holidays.", more: "Our usual week, on Guam and Saipan: Monday to Friday 8 am to 5 pm, Saturday 8 am to noon, closed Sunday." };
      return { lead: "Monday to Friday 8 am to 5 pm, Saturday 8 am to noon, closed Sunday.", more: both };
    },
  },
];
/** Anywhere we'd ship to rather than drive to. */
const OFF_GUAM = /\b(?:islands|(?:any|another|other|outer|nearby|neighbor(?:ing)?|different)(?: other)? island|(?:off|outside|out)[ -](?:of )?(?:the )?(?:island|guam)|overseas|micronesia(?! mall)|9694[0-4]|96951|96952|96960|96970)\b|\b(?:by|via) (?:air|sea|boat|plane|barge|ocean|ship)\b|\b(?:air|sea|ocean) (?:cargo|freight)\b/i;
/** On the time list for reading a sentence, but no time by themselves. */
const NOT_TIMES = list("this on at by last every through between");
const namesTime = (has: Asked["has"]) => has(...[...TIME].filter((word) => !NOT_TIMES.has(word)));

/**
 * The published answer, only when every word of the question is one we understand. Two questions in one get both
 * answers. `known` says yes to the words of a matched item.
 */
export function publishedFor(words: readonly string[], typed: string, known: (word: string) => boolean): Said | null {
  if (HOW_TO_ORDER.test(typed.replace(FROM_WHERE, "")) || ORDER_THERE.test(typed)) return howToOrder(typed);
  const going = shippedTo(words, typed, known);
  if (going !== undefined) return going;
  const has = (...some: string[]) => some.some((word) => words.includes(word));
  let asked = TOPICS.filter((topic) => words.some((word) => topic.is.has(word)));
  // "Do you stock our shelves"
  if (/\bstock(?:s|ing)? (?:(?:our|the|my|your) )?shel(?:f|ves)\b/i.test(typed)) asked = [...asked, ...TOPICS.filter((topic) => topic.name === "merchandising" && !asked.includes(topic))];
  // "Treet for the commissary" is an order.
  if (words.some((word) => known(word) && !NEUTRAL.has(word))) asked = asked.filter((topic) => topic.name !== "base");
  const names = (name: Topic["name"]) => asked.some((topic) => topic.name === name);
  // An island or a village by itself: whether we get there is the likeliest question.
  if (asked.length === 0 && words.length > 0 && words.every(isPlace)) asked = TOPICS.filter((topic) => topic.name === "deliver");
  if (asked.length === 0 || has("account", "accounts", "job", "jobs")) return null;
  // "Sunday" is a question about hours only beside another one: "pickup on Sunday", but not "need rice Sunday".
  if (asked.length === 1 && names("hours") && !has("hours", "open", "opens", "opening", "openings", "close", "closes", "closed", "closing")) return null;
  if (names("base")) asked = asked.filter((topic) => topic.name !== "deliver");
  const understood = (word: string) => asked.some((topic) => topic.is.has(word) || topic.may.has(word)) || FILLER.has(word) || TIME.has(word) || /^\d/.test(word) || isPlace(word) || known(word);
  if (!words.every(understood)) {
    const place = asked.every((topic) => topic.name === "deliver" || topic.name === "export") ? somewhereElse(words, typed, understood) : null;
    // "Deliver to Costco Guam" is a local delivery.
    if (!place || placeIn(typed) !== "guam") return place;
  }

  // "Can I pick up on Saturday?" needs the hours too.
  const hours = TOPICS.find((topic) => topic.name === "hours");
  if (hours && names("pickup") && !names("hours") && (has("when", "time") || namesTime(has))) asked = [...asked, hours];
  if (names("contact") && /\b(?:e-?mail|fax|phone|telephone)\s+(?:number\s+)?address/i.test(typed)) asked = asked.filter((topic) => topic.name !== "address");
  if (names("pickup") || names("deliver")) asked = asked.filter((topic) => topic.name !== "address");
  if (names("deliver")) asked = asked.filter((topic) => topic.name !== "export");
  const first = (topic: Topic) => (topic.name === "hours" && has("sunday", "sundays", "sun") ? -1 : words.findIndex((word) => topic.is.has(word)));
  const about: Asked = {
    alone: asked.length === 1,
    has,
    typed,
    office: placeIn(typed),
    abroad: OFF_GUAM.test(typed) || has(...EXPORTS, ...[...ELSEWHERE].filter((place) => !/^(?:islands?|micronesia)$/.test(place))),
  };
  const [lead, ...rest] = asked.sort((a, b) => first(a) - first(b)).map((topic) => topic.say(about)).filter((said) => said.lead);
  if (!lead) return null;
  return { ask: asked.length === 1 ? lead.ask : undefined, asks: rest.length === 0 ? lead.asks : undefined, lead: lead.lead, more: [lead.more, ...rest.flatMap((said) => [said.lead, said.more])].map((said) => said.trim()).filter(Boolean).join(" ").replace(/Ask us[^.]*\.\s*(?=.*Ask us)/g, "") };
}
/** What else can stand in a question about getting goods to an island. */
const CARRIED = list(`${AROUND} send sends sending sent fly flies flying bring brings bringing mail mailing haul move moving transport stuff goods product products item items food supply supplies cargo air sea ocean boat plane barge container containers freight cost costs fee fees charge charges price prices order orders office offices warehouse store stores restaurant hotel business we based located but both only then over there between also local emergency need get gets getting other island islands off my way of free have has are can could go goes shipment shipments service services minimum either`);
/**
 * "Do you deliver from Guam to Saipan?" is about Saipan, wherever it starts. With Guam and another island in it, each gets
 * its own sentence, and nothing says the trip between them is free. Undefined is a question for the topics above.
 */
function shippedTo(words: readonly string[], typed: string, known: (word: string) => boolean): Said | null | undefined {
  const { to, from } = routeOf(typed);
  const exports = to.filter((place) => place !== "Guam");
  const going = /\b(?:deliver\w*|ship\w*|send\w*|sent|fly|flies|flying|bring\w*|export\w*|freight|cargo|mail|haul|transport)\b/i.test(typed);
  if (to.length === 0 || (!going && !/\bto\b/i.test(typed) && to.length < 2 && from.length === 0)) return undefined;
  const topic = (word: string) => TOPICS.some(({ name, is, may }) => (name === "deliver" || name === "export") && (is.has(word) || may.has(word)));
  if (!words.every((word) => CARRIED.has(word) || topic(word) || isPlace(word) || FILLER.has(word) || TIME.has(word) || /^\d/.test(word) || known(word))) return undefined;
  // From Saipan to Guam: nothing we publish.
  if (exports.length === 0) return from.some((place) => place !== "Guam") ? null : undefined;
  if (to.includes("Guam")) return { lead: "Local delivery is free anywhere on Guam.", more: `We export to ${formatList(exports)} by air cargo and by sea, so ask us for freight terms.`, ask: exports.length === to.length ? SHIPPING : undefined };
  return { lead: ISLANDS, more: `By air cargo and by sea. ${exports.join() === "Saipan" ? "Ask our Saipan office about delivery there." : "Ask us for freight terms."}`, ask: SHIPPING };
}
export const TOPIC_WORDS = TOPICS.flatMap((topic) => [...topic.is]);
