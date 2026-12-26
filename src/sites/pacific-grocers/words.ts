/** The words a request is made of, sorted by what each one does. Anything on none of these lists is kept, never guessed at. */

const list = (words: string) => new Set(words.trim().split(/\s+/));

/** Said around any request. Only these may be left out of a message; `requests.test.mjs` holds the same list, so it can't grow unnoticed. */
export const FILLER = list(
  "do does you u yall guys i im ive we weve were me us have has got get carry sell stock need needs want wants order buy the a an some any more please pls thanks thank hi hello hey yo hafa adai in of to is are there",
);
/** Filler only when it's said together: "looking for" is, "for 300 people" isn't. */
export const FILLER_PHRASES = [
  "looking for", "ran out", "run out", "running out", "running low on", "running low", "low on", "out of", "good morning", "good afternoon", "good evening", "thank you",
  "can i", "can we", "can you", "can u", "could i", "could we", "could you", "may i", "may we", "would like", "id like", "wed like",
].map((phrase) => phrase.split(" "));

/** Said about any item, so they don't make it a different one. They stay in the message. */
export const NEUTRAL = list("and or plus with by from size sizes sized flavor flavors flavored flavour flavoured brand brands product products item items kind kinds type types can cans tin tins bottle bottles btl btls pack packs package packages each per case cases come comes anything something everything other");

export const TIME = list(
  "today tonight tomorrow morning afternoon evening night noon midnight week weeks weekend weekends weekday weekdays weekly daily month months monthly year years day days hour hours minutes monday tuesday wednesday thursday friday saturday sunday mondays tuesdays wednesdays thursdays fridays saturdays sundays mon tue tues wed thu thur thurs fri sat sun am pm oclock now asap urgent urgently early earlier late later soon time times when until till by before after on at every next this last through between holiday holidays christmas thanksgiving january february march april june july august september october november december jan feb apr aug sept sep oct nov dec",
);
const VILLAGES = list(
  "guam tumon tamuning dededo yigo mangilao barrigada hagatna agana sinajana chalan pago ordot asan maina piti agat santa rita sumay talofofo inarajan inalahan merizo malesso umatac humatak yona mongmong toto maite harmon anderson andersen afb malojloj ipan nimitz base navy naval airport gpo micronesia",
);
const SAIPAN = list("saipan garapan susupe cnmi capitol kagman");
const EXPORTS = list("chuuk kosrae pohnpei");
const ELSEWHERE = list("rota tinian palau koror yap majuro marshall marshalls kwajalein fsm hawaii honolulu manila philippines japan korea australia usa mainland island islands");
export const isPlace = (word: string) => VILLAGES.has(word) || SAIPAN.has(word) || EXPORTS.has(word) || ELSEWHERE.has(word);

/** Ordinary words of a sentence. Next to an item's name they don't change which item it is; "brush" would. */
const SENTENCE = list(
  "my our your his her their mine ours it its this that these those here my for to at on out off up down about around into over under than then too also just only but if so because as no not dont doesnt didnt cant wont without except minus instead very really still ever yet again once twice " +
    "every all both another different same cheap cheaper cheapest best much many more most less few enough what whats which who whose where wheres when whens why how hows was be been am did done doing could would should will shall might must let lets know ask asking tell say said see give gimme send bring sent call email text fax number phone telephone contact talk speak person someone anyone people guests kids family friend friends " +
    "party parties event events wedding fiesta funeral picnic catering caterer restaurant restaurants hotel hotels store stores shop shops cafe bakery market markets school schools kitchen church office offices home house customer customers staff boss manager business wholesale retail discount discounts deal deals sale sales special specials promo promotion sample samples " +
    "price prices pricing priced cost costs fee fees charge charges free quote invoice invoices bill tax pay paying payment cash check cheque card credit terms term net account accounts open minimum minimums min maximum max limit available availability left inside large " +
    "contain contains containing made make makes expire expires expiration expired date dates last lasts keep keeps ship ships shipping shipped shipment export exports deliver delivers delivering delivery deliveries delivered pickup pick closed close closes closing opening opens hours address location located directions job jobs hiring hire rep reps representative salesman catalog catalogue list lists merchandising merchandiser merchandisers sampling demo demos walk walkin emergency " +
    "line lines ordered orders ordering reorder delay delayed missing wrong damaged return refund replace replaced confirm confirmed asap mr mrs ms maam sir good ok okay yes hope having think wondering wonder help helping using use used cook cooking serve serving like likes prefer usual usually regular if",
);
export const DIET = list("halal kosher vegan vegetarian organic gluten allergy allergies allergic allergen allergens ingredient ingredients nutrition msg contain contains preservatives preservative");
export const isContext = (word: string) => SENTENCE.has(word) || TIME.has(word) || DIET.has(word) || isPlace(word);
export const NEGATIONS = list("no not without except minus dont excluding wo");
export const QUESTION = /^(?:(?:hi|hello|hey|yo|hafa adai|h[aå]fa adai|good (?:morning|afternoon|evening))\b[\s,!.]*)*(?:do|does|did|can|could|would|will|is|are|have|has|how|hows|what|whats|what['’]s|when|where|wheres|where['’]s|which|who|why)\b/i;
export const GREETING = /^\s*(?:hi|hello|hey|yo|h[aå]fa adai|good (?:morning|afternoon|evening))\b/i;

/** "need 5 cases by Friday", "please call me about rice", "deliver to Merizo": already asks for something. */
export const REQUEST = /\b(?:i|we|i['’]?m|we['’]?re|i['’]?d|we['’]?d|need|needs|want|wants|please|pls|looking for|ran out|run out|running (?:low|out))\b|^\W*(?:order|get|buy|send|give|gimme|let|call|bring|deliver|ship|quote|hold|save|tell|check|add|cancel|out of|low on)\b/i;

/** What Pacific Grocers publishes, said in answer to a question about it. */
export interface Said {
  lead: string;
  more: string;
}
interface Topic {
  /** One of these makes it the question. */
  is: Set<string>;
  /** These may be in it too. Any other word, and we can't be sure what's being asked, so nothing is answered. */
  may: Set<string>;
  say: (has: (word: string) => boolean, typed: string) => Said | null;
}
const AROUND = "your youre my our it this that all any anywhere everywhere much how what whats when where which will would be for and or on at from about give tell know ask offer offers available possible";
const REST = "Ask us the rest.";
const HOURS: Said = { lead: "Monday to Friday 8 am to 5 pm, Saturday 8 am to noon, closed Sunday.", more: "The same on Guam and Saipan. Call ahead on holidays." };

const TOPICS: Topic[] = [
  {
    is: list("export exports exporting ship ships shipping shipment shipments"),
    may: list(`${AROUND} air sea cargo ocean freight container containers cost costs fee fees price prices order orders minimum store restaurant hotel island islands off to`),
    say: (has) => ([...VILLAGES].some((v) => v !== "micronesia" && has(v)) && ![...SAIPAN, ...EXPORTS].some(has) ? null : { lead: "We export to Saipan, Chuuk, Kosrae and Pohnpei.", more: [...ELSEWHERE].some(has) ? "Ask us about anywhere else." : "By air cargo and by sea." }),
  },
  {
    is: list("deliver delivers delivering delivery deliveries delivered"),
    may: list(`${AROUND} free charge charges cost costs fee fees price prices minimum minimums order orders emergency emergencies rush same whole island wide islandwide local store stores restaurant restaurants hotel hotels shop business home house office village villages area south southern north northern go service services also still run runs truck trucks`),
    say: (has, typed) => {
      // Delivery is only published for Guam.
      if ([...SAIPAN, ...EXPORTS, ...ELSEWHERE].some((place) => !place.startsWith("island") && has(place))) return null;
      const simple = !["how", "much", "minimum", "minimums", "when", "what", "whats", "or"].some(has) && !/\d/.test(typed) && ![...TIME].some((word) => !NOT_TIMES.has(word) && has(word));
      const yes = simple && /^[^a-z]*(?:(?:hi|hello|hey|yo|hafa adai|good \w+)\b[\s,!.]*)*(?:do|can|could|will|would) (?:you|u|yall|you guys|you all)(?: guys| all| also| still| do| offer| have)* (?:free )?(?:deliver|delivery|deliveries)\b/i.test(typed);
      return { lead: yes ? "Yes, free anywhere on Guam." : "Local delivery is free anywhere on Guam.", more: `Emergency runs included.${simple ? "" : ` ${REST}`}` };
    },
  },
  {
    is: list("hours open opens opening openings close closes closed closing"),
    may: list(`${AROUND} business office offices branch branches warehouse store shop still today late early now until usual regular normal`),
    say: () => HOURS,
  },
  {
    is: list("pickup pick walk walkin walkins collect"),
    may: list(`${AROUND} up in ins order orders myself customer customers welcome allowed warehouse store same come go by pickup`),
    say: (has) => ([...SAIPAN, ...EXPORTS, ...ELSEWHERE].some(has) ? null : { lead: "Walk-in and pickup customers are welcome.", more: `At the Barrigada warehouse, 196 Juan C. Fejeran St. ${has("when") || [...TIME].some((word) => !NOT_TIMES.has(word) && has(word)) ? "Monday to Friday 8 am to 5 pm, Saturday 8 am to noon." : ""}`.trim() }),
  },
  {
    is: list("address addresses location locations located directions wheres where"),
    may: list(`${AROUND} business office offices branch branches warehouse store shop building company place find mailing street exactly wheres`),
    say: (has) =>
      has("mailing") || [...SAIPAN].some(has)
        ? { lead: "Saipan mail goes to PMB 717 Box 10000, Saipan, MP 96950.", more: "For directions, call (670) 288-1231." }
        : [...EXPORTS, ...ELSEWHERE].some(has) ? null : { lead: "196 Juan C. Fejeran St., Barrigada, GU 96913.", more: "Walk-in and pickup customers are welcome." },
  },
  {
    is: list("phone telephone number numbers contact fax email"),
    may: list(`${AROUND} office offices branch call reach address business main warehouse store info information details`),
    say: (has) => {
      if (has("fax")) return { lead: "Guam (671) 649-6980. Saipan (670) 288-1239.", more: "Those are the fax numbers." };
      if (has("email")) return { lead: "service@pacificgrocers.com", more: "That reaches our Guam office. For Saipan, call (670) 288-1231." };
      return { lead: "Guam (671) 649-6978. Saipan (670) 288-1231.", more: "More numbers are under Hours and contact." };
    },
  },
  {
    is: list("merchandising merchandise merchandiser merchandisers restocking"),
    may: list(`${AROUND} help support service services shelf shelves store supermarket have`),
    say: () => ({ lead: "Our merchandisers restock and organize the shelves that hold our goods.", more: "In local supermarkets. Ask us about yours." }),
  },
  {
    is: list("sampling samplings demos"),
    may: list(`${AROUND} food event events store in help support service services`),
    say: () => ({ lead: "Our marketing team sets up food sampling in the store.", more: "Ask us about yours." }),
  },
];
/** On the time list for reading a sentence, but no time by themselves. */
const NOT_TIMES = list("this on at by last every through between");

/** The published answer, only when every word of the question is one we understand. `known` says yes to the words of a matched item. */
export function publishedFor(words: readonly string[], typed: string, known: (word: string) => boolean): Said | null {
  const has = (word: string) => words.includes(word);
  for (const topic of TOPICS) {
    if (!words.some((word) => topic.is.has(word))) continue;
    if (["account", "accounts", "job", "jobs"].some(has)) continue;
    if (!words.every((word) => topic.is.has(word) || topic.may.has(word) || FILLER.has(word) || TIME.has(word) || /^\d/.test(word) || isPlace(word) || known(word))) continue;
    return topic.say(has, typed);
  }
  return null;
}
export const namesSaipan = (words: readonly string[]) => words.some((word) => SAIPAN.has(word)) && !words.includes("guam");
export const isTopic = (word: string) => TOPICS.some((topic) => topic.is.has(word));
export const TOPIC_WORDS = TOPICS.flatMap((topic) => [...topic.is]);
