/**
 * What's typed, before anything is looked up: short words read as the long ones, talk that names nothing to buy taken out,
 * and a "no" that comes after several names read as a no to every one of them.
 */
import { signature } from "../../kit/diet";
import { withoutHeading } from "../../kit/order";
import { traded } from "./trades";

/** What the list knows. */
export interface Words {
  /** The words in it that name something on the list. */
  names: (text: string) => string;
  /** One word for a kind of thing: "gloves", "lid". */
  kind: (word: string) => boolean;
  /** One word that only tells things apart: "foam", "black". */
  tells: (word: string) => boolean;
  /** One word that is a code on the list. */
  code: (word: string) => boolean;
  /** Has an amount to buy in it: "2 cs forks". */
  counted: (text: string) => boolean;
}
const wordsOf = (text: string) => text.toLowerCase().split(/[^a-z]+/).filter(Boolean);

/** "I'm a private chef, need 2 trash bags", "Circle K Tamuning, dome lids 2 cs". */
const WHO_FOR = /^(?:(?:hi|hello|hey|hafa adai)[ ,!.]+)?(?:(?:i['’]?m|i am|we['’]?re|we are) (?:a|an|the) (?:[a-z]+ ){1,4}?(?=(?:and |so )?(?:i |we )?(?:need|want|looking|order)\b)|(?:circle k|k-?mart|cost-?u-?less|pay-?less|abc stores?|7[- ]?(?:11|eleven)|foremost|mobil|shell)(?: (?:tamuning|tumon|dededo|yigo|maite|mangilao|agana|hagatna|hagåtña|sinajana|barrigada|agat|yona|harmon|oka|micronesia mall))?(?: here)?[\s,:–—-]+)/i;
/** "Leave at the back door", "gate code 1234". */
const AT_THE_DOOR = /(?:^|[.,;\n–—-])\s*(?:(?:and|please|pls|just) )*(?:leave (?:it |them |everything |the order )?(?:at|by|in|with|on|inside|outside) (?:the |our |my )?[a-z ]{3,30}|knock|ring the (?:bell|doorbell)|use the (?:back|side|front|loading) (?:door|dock|entrance)|park (?:in|at|by) (?:the )?[a-z ]{3,20}|(?:gate|door) code \S+)(?=\s*(?:$|[.,;!?\n]))/gi;
/** "Wedding for 300: plates, forks": what it's for, before the list. */
const FOR_WHAT = /^(?!.*\b(?:no|not|without|except|skip|cancel|only)\b[^:]*:)([a-z][^:,;\n]{3,50}):\s+(?=[a-z\d])/i;
/** "2 cs forks, call before delivery - ask for Joe", "text me when ready". */
const CALL_FIRST = /[\s,;.–—-]+(?:and |then )?(?:please |pls )?(?:call|text|ring|phone|buzz)(?: (?:me|us|the (?:kitchen|office|front desk|store|manager)))?(?: (?:first|when (?:ready|it['’]?s ready|you(?:['’]re| are)? (?:here|outside|arrive|there)|done)|before (?:delivery|you (?:come|deliver)|delivering|coming|drop(?:ping)?(?: off)?)|on arrival))(?:[\s,;.–—-]+(?:and )?ask for [a-z]+)?(?=\s*(?:$|[,.;!?\n]))/gi;
const SHORT: [RegExp, string | ((all: string, word: string) => string)][] = [
  [/^(?:aloha|buenas(?: (?:yan )?h[aå]fa adai)?|good day|greetings|yo|sup|howdy)[\s,!.]+(?=[a-z\d])/i, ""],
  // "I need to replace our old mop heads", "replace 6 broken hi-ball glasses". "Replace A with B" is a swap, and it's read as one.
  [/(?<!(?:not|never|n['’]t|no need) (?:to )?)\b(?:(?:need|want|have|got|trying|time) to |gotta |must )?replac(?:e|ing) (?=[^,.;!?\n]*[a-z]{3})(?![^.;!?\n]*\b(?:with|for|by|instead)\b)(?!(?:it|them|that|those|these|this|all|everything)\b(?! [a-z]))/gi, "need "],
  [/(?<=(?:\bneed |^)(?:(?:our|my|the|some|those|these|a|an|\d+|two|three|four|five|six|all) ){0,3})(?:old|broken|busted|cracked|chipped|worn[- ]?out|damaged|missing|lost|stolen|melted|beat[- ]up) (?=[a-z]{2})(?!fashioned)/gi, ""],
  // "A thermometer to check chicken": which food doesn't tell one from another.
  [/(\bthermometers?\b(?: \w+)?),? (?:to|for) (?:check(?:ing)?|test(?:ing)?|temp(?:ing)?|prob(?:e|ing)|measur(?:e|ing)|tak(?:e|ing) (?:the )?temp(?:erature)?s?(?: of)?)(?: (?:the|our|my))?(?: temps?(?: of)?)?(?: (?!(?:fridge|refrigerator|freezer|cooler|walk|oven|oil|no|not)\b)[a-z]+){1,2}(?=\s*(?:$|[,.;!?\n]))/gi, "$1 for meat"],
  [/ for (?:our |my |the |about )?\d+ (?:tables?|booths?|seats?|stations?|rooms?)(?=\s*(?:$|[,.;!?\n]))/gi, ""],
  [/\bsalt (?:and|&|n|\+|\/) pepper (?=shakers?\b)/gi, "salt pepper "],
  // "Wine glasses 16 oz or close to it".
  [/(?<=\d ?(?:oz|ounces?|in|inch|inches|gal|gallons?|″|"|qt|quarts?)),? (?:or (?:so|close(?: to (?:it|that))?|near(?: it| that)?|similar|thereabouts|around (?:there|that)|the closest(?: you have| to it)?|something (?:close|similar)(?: to (?:it|that))?)|give or take|ish)(?=\s*(?:$|[,.;!?\n]))/gi, ""],
  [/\b(?:hoagie|sub|hero|grinder)(?: sandwich)? bags?\b/gi, "sandwich bags"],
  [/\bbutter kni(fe|ves)\b/gi, "dinner kni$1"],
  [/\b(?:long|wooden|kitchen|safety|(?:box(?:es)?|books?) of) matches\b|^matches\b(?=\s*(?:$|,|or\b|and\b))/gi, "matchsticks"],
  // "Beer mugs, glass not plastic".
  [/^((?:(?!(?:no|not|skip|without|cancel|never|hold)\b)[a-z\d]+ )*?)(mugs?|pitchers?|tumblers?|cups?|bowls?|plates?|ashtrays?|shakers?),? glass(?= (?:not?|only|please|pls)\b|\s*$)/gi, "$1glass $2"],
  // "Large bibs for crab night".
  [/ for (?:a |an |the |our |my )?[a-z]+ (?:night|day|party|event|season|fiesta|week)(?=\s*(?:$|[,.;!?\n]))/gi, ""],
  // "Foam cups 12z".
  [/(?<=(?:^|[^\w.-])\d{1,2}) ?z(?![\w-])/gi, " oz"],
  // "Cleaning supplies: broom, mop".
  [/(?:^|(?<=\n))(?:(?:my|our|the|some|need|we need|i need) )?(?:clean(?:ing|[- ]?up)?|kitchen|paper|party|bar|catering|to[- ]?go|takeout|restaurant|janitorial|disposable|office|restroom|weekly|monthly|event) (?:supplies|supply|stuff|things|items|needs|goods|products|list|order)(?: (?:list|order|needed|for [a-z ]{3,30}))?\s*[:–—-]\s+(?=[a-z\d])/gi, ""],
  [/(?<=^|\bneed |[,;\n] ?)(two|three|four|five|six|seven|eight|nine|ten|twelve) (?=[a-z]{2})(?!(?:oz|in|inch|inches|ounces?|ply|gal|gallons?|quarts?|qt|comp\w*|sections?|dozen|people|guests|of|or|and|to|foot|feet|ft|piece|x|by)\b)/gi, (_all, word: string) => `${{ two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 }[word.toLowerCase()]} `],
  // "Mop heads #24, handle too".
  [/(\bmop heads?\b[^;.\n]*?(?:,| and| &| plus)\s*(?:the |with |a )*)(handles?)\b(?!\s+(?:only|no))/gi, "$1mop $2"],
  [/\b(?:or )?else (?:just |only )?(?:the )?(?=[a-z]{3})/gi, "if not "],
  // "A few napkins" and "a few cases of napkins" are napkins.
  [/\b(?:(?:a )?few|a couple(?: of)?|several) (?:cases?|cs|boxes|packs?|cartons?|rolls?) of (?=[a-z]{3,})/gi, ""],
  [/\b(?:(?:a )?few|a couple(?: of)?|several|a (?:bunch|handful|lot|ton) of|(?:lots|tons|loads) of) (?=[a-z]{3,})(?!(?:of|days?|weeks?|months?|years?|hours?|minutes?|things?|items?|people|guests|customers|kids|orders|times|questions?|more|other|others|different|hundred|thousand|dozen|cases?|boxes of|packs?|cartons?|rolls?|ideas|options|options|events|parties|catering|the|these|those|them|our|your|my|stuff|supplies)\b)/gi, ""],
  [/(?<![\w'’&-])(?:y['’]?all|ya['’]ll|you all)(?![\w'’-])/gi, "you"],
  [/(?<![\w'’&-])u(?![\w'’&-])/gi, "you"],
  [/(?<![\w'’&-])ur(?![\w'’&-])/gi, "your"],
  [/(?<![\w'’&-]|\d )r(?![\w'’&-])/gi, "are"],
  [/\b(?:do )?you (?:guys )?got\b/gi, "do you have"],
  [/\b(?:(?:we|i) (?:have|get|got|expect) )?(?:tons|lots|loads|plenty) of (?:guests|people|customers|kids|orders|catering|events|parties)\b/gi, " "],
  [/\b(?:please |pls )?(?:don['’]?t|do not) (?:forget|skip|drop|cancel|leave out|miss)(?: about| to (?:send|add|include|bring))? (?=[a-z\d])/gi, ""],
  // "Something to scoop rice, like a #8 or #10".
  [/\b(?:something|anything|stuff|things?|a tool|tools?)(?: (?:i|we) can use)?(?: to| for) (?:scoop(?:ing)?|dish(?:ing)? out|portion(?:ing)?)(?: (?!(?:like|such|in|size)\b)[a-z]+){0,3}(?=\s*(?:$|[,.;!?\n]|like\b|such\b|in\b|size\b))(?:,? (?:like|such as|maybe|in|size)(?= (?:(?:an?|the|size) )?#?\d))?(?: (?:an?|the|size)(?= #?\d))?/gi, "scoop"],
  [/\b((?:scoop|disher)s? )#?(\d{1,2}) (?:or|and|&) (?:an? )?#?(\d{1,2})\b(?! ?(?:oz|cs|cases?|in|″|"))/gi, "$1#$2, $1#$3"],
];

/** What happens to things in a kitchen. None of it turns anything down: they're gone, so they're needed again. */
const LOST = "(?:broke|broken|smashed|shattered|cracked|chipped|busted|lost|misplaced|stole|stolen|took|taken|burn(?:ed|t) through|went through|gone through|ran through|goes through|used up|finished|melted|ruined|wrecked|bent|snapped|wore out|worn out|dropped(?= \\d))";
const STORY: [RegExp, string][] = [
  // "Dog ate our last box of nitrile gloves", "the hotel just called, they need 3 pitchers".
  [/^(?:(?:the|our|my) )?[a-z]+ (?:ate|chewed(?: up| through)?|destroyed|threw out|tossed) (?:our|the|my|all (?:our|the|my)) (?:(?:last|only|whole) )?(?:(?:box|case|pack|bag|roll|set)s? of )?(?=[a-z\d])/gi, ""],
  [/^(?:(?:the|our|my|a) )?[a-z]+(?: [a-z]+)? (?:just )?(?:called|texted|emailed|messaged|walked in|came in)(?: us| me| in)?,? (?:and |so )?(?:they|he|she) (?:need|want)s? /gi, "need "],
  // "Our server broke 10 wine glasses", "someone stole all our tongs". A "we dropped foam cups" may be about the menu.
  [new RegExp(`(?<![\\w'’])(?:(?:one of )?(?:our|my|the|a|an|some|new) (?:[a-z]+ ){0,2}?[a-z]+|someone|somebody|they|he|she|guests?|customers?|kids|people)(?: keeps?)?(?: (?:just|has|have|had|already|almost|accidentally|all))* ${LOST}(?: up)? (?=(?:all |most |half |some |a |another |about |like |maybe |of |our |my |the |\\d)[^,.;!?\\n]*[a-z])(?![^,.;!?\\n]*\\b(?:off|out|from (?:the|our|my) (?:menu|order|list))\\b)(?:(?:all|most|half|some|about|like|maybe|of|our|my|the) )*`, "gi"), "need "],
  [new RegExp(`(?<![\\w'’])(?:we|i)(?:['’]ve| have| had)?(?: (?:just|already|almost|accidentally))* (?:broke|broken|smashed|shattered|cracked|chipped|lost|misplaced|burn(?:ed|t) through|went through|gone through|ran through|used up|finished|melted|ruined|bent|snapped|wore out)(?: up)? (?=(?:all |most |half |some |a |another |about |like |maybe |of |our |my |the |\\d)[^,.;!?\\n]*[a-z])(?:(?:all|most|half|some|about|like|maybe|of|our|my|the) )*`, "gi"), "need "],
];
/** The rest of the story, once it's known to be one: "last night, need replacements". */
const SO_IT_GOES: [RegExp, string][] = [
  [/[,.;–—-]?\s*(?:\b(?:so|and|then|now) )*\b(?:(?:i|we) )?(?:need|want|looking for|gotta (?:get|buy|order)|have to (?:get|buy|order)|must (?:get|buy|order)|can (?:i|we) (?:get|buy|order))(?: to (?:get|buy|order))? (?:(?:some|the|a few) )?(?:replacements?|new ones?|more|others?)(?: (?:asap|soon|please|pls|today|now|quick|fast|for (?:them|it|those)))*(?=\s*(?:$|[,.;!?\n]))/gi, ""],
  [/[,.;–—-]?\s*(?:\b(?:so|and|then|now) )*\b(?:(?:i|we) )?(?:need|want|have|gotta)(?: to)? replace (?:them|it|those|these|all of (?:them|it))(?: (?:asap|soon|please|pls|today|now))*(?=\s*(?:$|[,.;!?\n]))/gi, ""],
  [/ (?:(?:the other|last|this|on|at|during|in|for) (?:the |our |a )?)?(?:(?:last |the other )?(?:night|week|weekend|month|yesterday|morning|party|wedding|fiesta|rush|event|(?:lunch|dinner|breakfast)(?: (?:rush|service))?|service)|(?:mon|tues|wednes|thurs|fri|satur|sun)day(?: night)?)(?=\s*(?:$|[,.;!?\n]|so\b|and\b))/gi, ""],
];
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DATED = new RegExp(`\\b${MONTH}\\b|\\b(?:soon|next (?:week|month|year)|this (?:week|month|year|spring|summer|fall|winter)|\\d{1,2}\\/\\d{1,2})\\b`, "i");
/** Every word a clause about a date has. "Opening Jan 15", "our grand opening is in March". */
const ABOUT_A_DATE = new RegExp(`^(?:we|we['’]?re|are|is|it['’]?s|our|my|the|a|an|this|grand|soft|new|opening|opens?|event|party|wedding|fiesta|launch|move|moving|date|day|starts?|starting|will|be|on|by|in|at|for|around|about|early|late|mid|end|of|next|soon|year|week|month|spring|summer|fall|winter|${MONTH}\\.?|\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?|20\\d\\d)$`, "i");
const ACCOUNT = /^(?:hi |sorry |also |btw |and |but |so |ps )*(?:(?:we|i)(?:['’](?:re|m|ve)| are| am| do not| don['’]?t| have not| haven['’]?t| already| just| still)* (?:have |got |had |set up |opened |made )*(?:an? |any |our |no |your )?(?:[a-z]+ ){0,2}?accounts?|no (?:[a-z]+ )?account)(?: (?:yet|already|here|before|now|with (?:you|evertrade)|on file|set up))*$/i;
const NEW_HERE = /^(?:(?:we|i)(?:['’](?:re|m)| are| am) (?:a )?|(?:it['’]?s |this is )?(?:our|my) )?(?:new here|(?:new|first[- ]time) (?:customers?|buyers?|clients?)|first (?:time )?(?:order|ordering)(?: (?:here|from (?:you|evertrade)|with (?:you|evertrade)))?)$/i;
const NAME = "[A-Z][\\p{L}'’]+(?: [A-Z][\\p{L}'’]*\\.?){0,2}";
/** "- Ben", "Thanks, Ben", "Ben here", "my name is Ben". */
const SIGNED = new RegExp(`(?:(?<=[.!?,;\\n]\\s*|\\b(?:[Tt]hanks|[Tt]hank you|[Tt]hx|THANKS)[!.,]*\\s*)[-–—~]\\s*|(?<=\\b(?:[Tt]hanks|[Tt]hank you|[Tt]hx|[Rr]egards|[Cc]heers|THANKS)[!.,]*\\s+))(${NAME})(?:,? (?:from|at) ${NAME})?\\s*$`, "u");

/** "Mosa's - 4 cs forks", "P.O. 4471 - 12 bx gloves": who's asking, or their own number, before the order. */
const WHO_ASKS = /^\s*(\p{Lu}[\p{L}'’&.]*(?: [\p{L}'’&.]+){0,5})\s*(?:\s[-–—]\s|:\s)\s*(?=\d|(?:(?:we|i|please|pls) )?(?:need|want|order|send)\b)/u;
const THEIR_PO = /(?<![\w-])p\.? ?o\.?(?: ?(?:#|no\.?|number))? ?#?\s?\d[\w-]{0,15}(?:\s*[-–—:,;](?=\s)|\.(?=\s))?/gi;
const AMOUNT = "(?:\\d+ ?(?:more )?|(?:some |a few )?more ?|another ?\\d* ?)(?:cs|cases?|boxes|box|bx|packs?|bags?|rolls?)?";
/** "No gloves left, send 4", "no gloves on the shelf, need 3 cases": out of them, so they need them. */
const NONE_HERE = new RegExp(`\\b(?:no|zero)(?: more)? ((?:[a-z\\d/″".-]+ ){1,4}?)(?:left(?: (?:in|at|on) (?:the |our |my )?[a-z]+)?|(?:in|at|on|behind) (?:the|our|my) [a-z]+)\\s*[,.;!–—-]*\\s*(?:(?:so|and|we|i|pls|please|can|you) )*(?:need|send|get|bring|order|want)(?: us| me)? ${AMOUNT}(?=\\s*(?:$|[.!\\n]|please|pls|asap|today|tomorrow|soon|thanks))`, "gi");
/** "Can you drop 5 cases forks tomorrow" asks for them. "Drop 5 cases forks from my order" doesn't. */
const DROP_BY = /\b((?:can|could|will|would) you (?:please |pls )?)drop(?= \d[^,.;!?\n]*)(?![^,.;!?\n]*\b(?:from|off|out)\b)/gi;

/** Where they are, when it isn't Guam. Same-day delivery is for Guam. */
const FAR = /\b(?:saipan|rota|tinian|cnmi|(?:northern )?marianas|palau|koror|chuuk|pohnpei|kosrae|yap|fsm|micronesia|majuro|marshall islands|hawai['’]?i|honolulu|manila|philippines)\b/gi;
const FAR_SAID = new RegExp(`(?:\\b(?:we(?:['’]?re| are)|i(?:['’]?m| am)|our (?:[a-z]+ ){1,2}is|located|based)\\b ?)?(?:\\b(?:over |out |down |up )?(?:to|in|on|from|for|at)\\b ?)?(?:\\bthe )?${FAR.source}(?:(?: ?(?:,|&|\\/|and|or) ?)(?=${FAR.source}))?`, "gi");
const NAMED_FAR: Record<string, string> = { cnmi: "the CNMI", fsm: "the FSM", philippines: "the Philippines", "marshall islands": "the Marshall Islands", marianas: "the Marianas", "northern marianas": "the Northern Marianas" };

/** "Deliver to 123 Marine Corps Dr": where it goes. */
const TO_THEM = /[,;.–—-]?\s*(?:\b(?:and|please|pls|can you|could you) )*\b(?:deliver|delivered|delivery|ship|send|drop off|bring)(?: (?:it|this|them|that|all|everything))?(?: (?:over|all))? (?:to|at) (?:us at )?#?\d{1,5}[A-Z]? (?:[NSEW]\.? )?(?:\p{Lu}[\p{L}'’.]*(?: |(?=\W|$))){1,6}(?:, ?(?:Tamuning|Tumon|Dededo|Harmon|Hag[aå]t[nñ]a|Mangilao|Barrigada|Yigo|Mongmong|Maite|Piti|Agat|Yona|Sinajana|Guam|GU)(?: \d{5})?)*/gu;

export interface Heard {
  text: string;
  /** Places off Guam they named: "Saipan and Rota". */
  far?: string;
}
/** The search in plain words. Anything it takes out names nothing on the list, and what's sent is always as typed. */
export function heard(typed: string, words: Words): Heard {
  let text = SHORT.reduce((all, [short, long]) => all.replace(short, long as string), typed).replace(/\b(do|did|can|will) do you have\b/gi, "do you have");
  // "Napkins, straws too".
  if (!ANY_NO.test(text) && !/\b(?:out|off|gone|enough|plenty|stop|done|over)\b/i.test(text)) text = text.replace(/(?<=[a-z]) (?:too|also|as well)(?=\s*(?:$|[,;.!?\n]))/gi, (all, at: number) => ((words.kind(wordsOf(text.slice(0, at)).at(-1) ?? "") || /\bmop handles?$/i.test(text.slice(0, at))) && !/\blids?\s*$/i.test(text.slice(0, at)) ? "" : all));
  text = traded(text.replace(CALL_FIRST, "").replace(AT_THE_DOOR, "").replace(FOR_WHAT, (all, what: string) => (words.names(what) || wordsOf(what).some((word) => words.kind(word) || words.tells(word)) ? all : "")).replace(WHO_FOR, (all) => (all.length < text.length ? "" : all)), words);
  text = text.replace(/\b(?:replacement|spare|backup) (?=[a-z])(?!(?:me|us|you|the|them|it|no|any)\b)|(?<=[a-z]) replacements?(?=\s*(?:$|[,.;!?\n]))(?<!\b(?:need|want|get|order|some|the|for|a|few|buy) replacements?)/gi, "");
  const story = STORY.reduce((all, [ask, plainly]) => all.replace(ask, plainly), text);
  // "The wine glasses broke", "two mugs got stolen".
  const gone = story.replace(new RegExp(`(?<=[a-z]) (?:(?:all|just|both|have|has|had|are|were|got|get|keep|keeps) )*(?:${LOST}|breaking|went missing|walked off|disappeared|disappearing|died|quit working|stopped working)(?=\\s*(?:$|[,.;!?\\n]|so\\b|and\\b|last\\b|yesterday\\b|at\\b|on\\b|during\\b))`, "gi"), (all, at: number) => (words.kind(wordsOf(story.slice(0, at)).at(-1) ?? "") && !/\b(?:no|not|never|without)\b/i.test(story.slice(0, at)) ? "" : all));
  if (gone !== text || /\bneed (?:some )?(?:replacements?|new ones?)\b/i.test(text)) text = SO_IT_GOES.reduce((all, [ask, plainly]) => all.replace(ask, plainly), gone).trim();
  const left = (next: string) => (/[a-z]{3}/i.test(next.replace(/\b(?:thanks|thank you|thx|please|pls|hi|hello|cases?|need|send)\b/gi, "")) ? next : text);
  text = left(text.replace(WHO_ASKS, (all, name: string) => (words.names(name) ? all : "")));
  text = left(text.replace(THEIR_PO, " "));
  text = text.replace(NONE_HERE, (all, name: string) => (words.names(name) ? `need ${name}` : all)).replace(DROP_BY, "$1send");
  // "Maria from Hyatt here, need 2 cs forks".
  const order = withoutHeading(text);
  const who = text.endsWith(order) ? text.slice(0, text.length - order.length) : "";
  if (/\b(?:this is|it['’]?s|i['’]?m|i am|name is|names|here)\b/i.test(who) && !words.names(who)) text = left(order);
  // "2 cs napkins -Joe", "(Joe @ Proa)".
  const by = signature(text);
  if (by && !words.names(by)) text = left(text.slice(0, text.length - by.length));
  text = left(text.replace(TO_THEM, ""));
  text = left(text.replace(SIGNED, (all, name: string) => (words.names(name) ? all : " ")));
  text = left(
    text.replace(/[^.,;!?\n]+(?:[.!](?=\s|$)|(?=[,;\n]|$))/g, (all) => {
      const said = all.trim().replace(/[.!]+$/, "");
      const dated = DATED.test(said) && said.split(/\s+/).every((word) => ABOUT_A_DATE.test(word)) && /[a-z]{3}/i.test(said);
      return dated || ACCOUNT.test(said) || NEW_HERE.test(said) ? " " : all;
    }),
  );
  const places = [...new Set((text.match(FAR) ?? []).map((one) => NAMED_FAR[one.toLowerCase()] ?? one.toLowerCase().replace(/^[a-z]/, (c) => c.toUpperCase())))];
  if (!places.length) return { text };
  return { text: text.replace(FAR_SAID, " "), far: places.length > 1 ? `${places.slice(0, -1).join(", ")} and ${places.at(-1)}` : places[0] };
}

/** A no said after what it's about: "gloves are a no go", "lids didn't sell". */
const NO_AFTER = new RegExp(
  "\\s(?:(?:are|is|were|was)(?: (?:all|both|now|just|also|totally|definitely|a))? (?:off (?:the|our|my) (?:list|menu|order|table)|(?:hard |big )?no(?:[- ]?go(?:e?s)?)?|pass|out|the ones? (?:that |which )?(?:we|i)(?: all)? (?:do not|don['’]?t) (?:want|need|like)|dead to us|a mistake|not (?:needed|wanted|necessary|happening)|no longer (?:needed|wanted)|cancell?ed)|(?:(?:did not|didn['’]?t|do not|don['’]?t|does not|doesn['’]?t) sell|(?:are not|aren['’]?t|is not|isn['’]?t) (?:needed|wanted|selling|happening)|(?:is not|isn['’]?t|are not|aren['’]?t|was not|wasn['’]?t) what (?:we|i|we['’]?re|i['’]?m)(?: all)? (?:want|need|after|looking for|asked for|wanted|needed)|(?:that )?(?:we|i) (?:do not|don['’]?t) (?:want|need)|(?:that |which )?(?:we['’]?re|we are) (?:all |so |still )?(?:drowning in|loaded (?:up )?(?:with|on)|overstocked (?:on|with|in)|sick of|tired of|done with|good on|full of|set on|stocked up on)|(?:got|were|was|have been|has been) (?:cut|dropped|removed|scratched)(?: from (?:the|our|my) [a-z]+)?|(?:hard no|nah|nope)|(?:we|i) (?:still |already )?have (?:tons|plenty|lots|loads|enough)(?: (?:of (?:those|them|it|these)|left))?)(?: well| much)?)(?: (?:any ?more|this time|for us|for now|here|today|at all|now|right now))*(?=\\s*(?:$|[,.;!\\n)]|[-–—] |(?:so|but|and|please|pls|just)\\b))",
  "gi",
);
/** "Gloves (skip)", "bowls & lids (skip both)". */
const NO_IN_BRACKETS = /\s?\(\s*(?:skip|no|none|cancel|out|not (?:needed|now|this time)|no need|no thanks|0)(?: (?:it|this|that|one|(both|all|these|those|them)(?: \w+)?))?\s*\)/gi;
/** A no said before it that takes it off: "scratch the napkins", "no thanks on gloves", "we're loaded with forks". */
const NO_BEFORE = /(?<!\b(?:don['’]?t|do not|never|not|can['’]?t|won['’]?t) |\()\b(?:(?:please|pls|actually|just|then|so) )*(?:scratch(?! pads?\b)|drop|skip|cancel|forget(?: about)?|remove|delete|nix|ditch|(?:leave|cut) (?:out|off)|take (?:out|off)(?= (?:the|those|all) (?!trash|garbage|food))|no thanks (?:on|to|for)|not (?:really |exactly )?(?:a )?(?:big |huge )?fans? of|(?:we['’]?re|we are|i['’]?m|i am) (?:all |already |still |really )*(?:good|loaded|stocked|set|fine|full)(?: up)? (?:on|with|for|of)|(?:(?:i|we)(?:['’](?:d|ll))? )?pass on|(?:don['’]?t|do not) bother with|hold off on) (?=[a-z\d])([^,.;!?\n()]{2,80})/gi;
/** Where the names after it end. */
const ENDS = /\s(?:[-–—]\s|(?:so|but|just|only|please|pls|need|send|add|we|i|from|instead|because|since|for|(?:un)?till?|this time|thanks|thx|today|now|and (?:just|only|send|add|get|give|keep|need|\d))\b)/i;
/** "Till January": how long they'll do without it. */
const UNTIL = /^\s*(?:un)?till? [^,;.!?\n]{2,20}(?=\s*(?:$|[,;.!?\n]))/i;
const OFF_THE_ORDER = /^\s*(?:from|off|on) (?:the|my|our|this|that) (?:order|list|menu|po)\b/i;
const PLAIN_NO = /\b(?:no|not|without|minus|except|excluding)(?: (?:the|any))? ((?:[a-z\d″"./-]+ ){0,3}?[a-z]{3,})(?=\s*(?:$|[,.;!?\n]|please|pls|plz|thanks|thank|thx|tnx|ty\b))/gi;
const NO_SORT = /[,.;–—-]?\s*(?:\bbut )?\b(?:no|not|without|scratch|drop|skip|cancel|nix|forget)(?: (?:the|any))? ([a-z]+)(?: (?:ones?|kinds?))?(?=\s*(?:$|[,.;!?\n]|please|pls|thanks))/gi;
const BUYS = /^\d+ ?(?:(?:cs|cases?|bx|boxes|packs?|bags?|rolls?) (?:of )?)/i;
const JUST_ONE = /[,.;–—-]?\s*\b(?:just|only) (?:the )?(first|former|second|last|latter)(?: (?:one|item|two))?(?: (?:please|pls|thanks))?\s*[.!]*\s*$/i;

/** Out of it, so they need it: "gloves and napkins are sold out here, send 2 cases". */
const SOLD_OUT = /\s(?:are|is)(?: (?:all|both|completely|almost|now))? (?:sold out|out of stock|all out|all gone|gone|running low|running out|low)(?: (?:here|again|already|now|today|at (?:our|the) \w+|in (?:our|the) \w+|on our end))*(?=\s*(?:$|[,.;!\n]|[-–—] |(?:so|and|please|pls)\b))/gi;
const MAKE_THAT = /(?:[,.;!\n–—-]\s*|\s)(?:(?:actually|no|sorry|wait|oops),? )*make (?:that|it) (?:just |only )?(?!(?:by|before|on|for|out|to|quick|fast|snappy|stop)\b)(?=[^,.;!\n]*[a-z]{3})/i;
const EITHER_BUT = /\b((?:[a-z\d″"./-]+ ){0,3}[a-z\d-]+) or ((?:[a-z\d″"./-]+ ){0,3}[a-z\d-]+),? but (?:not|no) (?!only)((?:the |any )?(?:[a-z]+ ){0,3}[a-z]{3,})(?=\s*(?:$|[,.;!?\n]))/gi;
/** "Napkins or straws", with no "no" anywhere near it. */
const EITHER = /\b([a-z]+) or (?=(?:[a-z\d″"./-]+ ){0,3}?([a-z]+)\s*(?:$|[,.;!?\n]))/gi;
const ANY_NO = /\b(?:no|not|nor|never|none|without|skip|except|but|other than|besides|instead|rather|hold|cancel|leave|drop|avoid|minus|free|\w+n['’]?t|only|just)\b|w\/o/i;
const HOW_MANY_NOW = /[,.;–—-]?\s*\b(?:actually,? )?make (?:that|it) \d+(?: ?(?:cs|cases?|boxes|bxs?|packs?))?(?: (?:instead|please|pls))?(?=\s*(?:$|[,.;!?\n]))/gi;
const ALL_BUT = /\b((?:any|all|every)(?: of)?(?: the| your)? (?:[a-z]+ )?([a-z]+)),? but (?=(?:the )?[a-z]+(?: (?:ones?|kind))?\s*(?:$|[,.;!?\n]))/gi;
const PLUS_LESS = /(\+[^\n.;!?]{1,60}?) [-–—] ?((?:[a-z]+ ){0,3}[a-z]{3,})(?=\s*(?:$|[,.;!?\n+]))/gi;
const MAYBE = /\b(?:if|unless|when|whether|in case|until|till|once)\b/i;
const ASKED_FOR = /\b(?:need|want|get|send|give|order|bring|like|take|just|only|yes|please|pls|some|few|couple|have|do|can|could|would|how)\b/i;
const POINTS = /^(?:it|they|them|those|these|this|that|both|all|everything|the rest|we|i|you|he|she|which|what|who)$/i;
const JOIN = /\s*,\s*(?:(?:and|or|plus|&)\s+)?|\s*[&+]\s*|(?<=[a-z])\s*\/\s*(?=[a-z])|\s+(?:and|or|n|plus|nor)\s+/gi;

/** "Next month", "later", "in January": not on this order. */
const LATER = new RegExp(`(?:\\b(?:(?:are|is|can|could|will|we['’]?ll|i['’]?ll|to|should|please|pls|maybe|probably) )*(?:(?:be|wait|do|get|need|order|come|go|for|until|till|not until) )*)?\\b(?:next (?:week|month|year|time|order|quarter)|later(?: on)?|some ?other (?:time|day)|another (?:time|day|week|month)|in (?:a (?:few )?|a couple (?:of )?|\\d+ |two |three )(?:days?|weeks?|months?)|(?:in|after|till|until) ${MONTH})\\b(?: (?:please|pls|thanks|instead))?`, "i");
const REFUSED = /\b(?:no|not|nor|never|none|without|skip|except|but|other than|besides|instead|hold|cancel|leave|drop|avoid|minus|\w+n['’]?t)\b|w\/o/i;
/** "Napkins for next week's party" are for now. */
const NOT_YET = /\bfor (?:the |our )?next (?:week|month|year)\b|\bnext (?:week|month|year|time)['’]s\b/i;
const NOW = /\b(?:right now|now|today|asap|this (?:week|month|order|time)|right away|immediately|tomorrow)\b/i;
/** What a clause about an order names, without who's ordering or how many: "we need 2 cs forks". */
const JUST_NAME = /^\W*(?:(?:hi|hello|please|pls|we|i|need|want|order|get|send|do|just|the|our|my|some|and|but|then|also|us|me|\d+|cs|cases?|boxes|box|bx|packs?|of) )*/i;

const AS_WELL = /^[\s,.;!&–—-]*(?:(?:and|or) )?(?:[^\s,.;!?\n]+ ){0,4}(?:too|also|as well|same|either|neither|likewise|ditto)\b|^[\s,.;!&–—-]*(?:and )?(?:so (?:are|is)|nor|neither|either|also|same)\b/i;
export interface Turned {
  /** What's left to look for. */
  text: string;
  /** What they turned down, one name each. */
  no: string[];
  /** It may cover something they asked for as well: "2 cs forks and gloves are out". */
  unsure: boolean;
  /** What's left reads plainly, so it can be shown when they ask. */
  open: boolean;
}
export function turnedDown(typed: string, words: Words): Turned {
  let text = typed.replace(SOLD_OUT, (all, at: number) => (MAYBE.test(sentenceBefore(typed, at)) || /\?/.test(typed.slice(at, at + all.length + 2)) ? all : ""));
  const no: string[] = [];
  let unsure = false;
  let open = true;
  /** Takes them out of the text, with whatever joined them to the rest. */
  const cut = (at: number, to: number): number => {
    const joined = text.slice(0, at).replace(/(?:[ \t,;&+/–—-]|\b(?:and|or|but|plus|so|because|since|though|actually|oh|wait|sorry|oops)\b)+$/i, "");
    const tail = text.slice(to).replace(/^(?:[ \t,;.!&+–—-]|\b(?:and|or|but|so|then)\b)+/i, "");
    const head = tail ? joined : joined.replace(/[\s.,;!]+$/, "");
    text = `${head}${head && tail && !/[\n.!?]$/.test(head) && !tail.startsWith("\n") ? ", " : head && tail ? " " : ""}${tail}`;
    return head.length;
  };
  const named = (piece: string) => wordsOf(piece).some((word) => words.kind(word)) || words.names(piece) !== "" || piece.split(/\s+/).some(words.code);
  const kindIn = (piece: string) => wordsOf(piece).some((word) => words.kind(word));
  /** Names a thing, and not only what it's made of. */
  const itemIn = (piece: string) => kindIn(piece) || words.names(piece).split(" ").some((word) => word && !words.tells(word));
  const asks = (piece: string) => words.counted(piece) || ASKED_FOR.test(piece);
  // "Forks next month, napkins now": the later one isn't on this order.
  if (LATER.test(text)) {
    const now = NOW.test(text);
    const split = (said: string) => (now && NOW.test(said) && LATER.test(said) ? said.split(/\s*\b(?:and|but|then)\b\s*/i) : [said]);
    const clauses = text.split(/\s*(?:[,;\n]|\.(?=\s|$)|\s[-–—]\s)\s*/).flatMap(split).filter((one) => /[a-z\d]/i.test(one));
    const isLater = clauses.map((one) => LATER.test(one) && itemIn(one.replace(LATER, " ")) && !NOT_YET.test(one) && !REFUSED.test(one.replace(LATER, " ")));
    // "Forks, knives and spoons next month, napkins now": the whole list before it is for later.
    if (now) for (let i = clauses.length - 1; i > 0; i -= 1) if (isLater[i] && /\band\b/i.test(clauses[i]!) && !NOW.test(clauses[i - 1]!) && itemIn(clauses[i - 1]!)) isLater[i - 1] = true;
    const rest = clauses.filter((_, i) => !isLater[i]);
    if (rest.length < clauses.length && rest.some((one) => named(one) && !REFUSED.test(one))) {
      no.push(...clauses.filter((_, i) => isLater[i]).flatMap((one) => one.replace(LATER, " ").split(JOIN)).map((one) => one.trim().replace(JUST_NAME, "").trim()).filter(named));
      text = rest.map((one) => one.replace(new RegExp(`,?\\s*${NOW.source}(?=\\W*$)`, "i"), "").replace(new RegExp(`^${NOW.source},?\\s+`, "i"), "")).join(", ");
    }
  }
  // "2 cs forks, make that 2 cs napkins only": what came before it is no longer wanted.
  const change = MAKE_THAT.exec(text);
  if (change && named(text.slice(change.index + change[0].length))) {
    const [before, after] = [text.slice(0, change.index), text.slice(change.index + change[0].length)];
    const again = new Set(words.names(after).split(" "));
    const pieces = piecesOf(before, 0).map((piece) => piece.said.trim()).filter(named);
    if (pieces.length > 1 && !/\b(?:only|just|instead)\b/i.test(change[0] + after)) [unsure, open] = [true, false];
    no.push(...pieces.filter((piece) => !words.names(piece).split(" ").some((word) => again.has(word))));
    text = after.replace(/\s*\b(?:only|instead)\b(?=\W*$)/i, "");
  }
  // "Gloves or forks but not straws" wants two things, and "forks + napkins - gloves" takes one off.
  const off = (less: string) => {
    const said = less.trim().replace(/^(?:the|any) /i, "");
    if (!itemIn(said)) return false;
    no.push(said);
    return true;
  };
  text = text.replace(HOW_MANY_NOW, "");
  text = text.replace(EITHER_BUT, (all, a: string, b: string, less: string) => (itemIn(a) && itemIn(b) ? `${a}, ${b}${off(less) ? "" : `, no ${less}`}` : all));
  text = text.replace(PLUS_LESS, (all, before: string, less: string) => (itemIn(less) && !words.counted(less) && !ASKED_FOR.test(less) && off(less) ? before : all));
  text = text.replace(ALL_BUT, (all, before: string, kind: string) => (kindIn(kind) ? `${before} other than ` : all));
  // "Forks + napkins - gloves": after a plus, a dash takes something off.
  text = text.replace(PLUS_LESS, (all, before: string, less: string) => (kindIn(less) && !words.counted(less) && !ASKED_FOR.test(less) ? `${before}, no ${less}` : all));
  for (const [pattern, brackets] of [[NO_IN_BRACKETS, true], [NO_AFTER, false]] as const) {
    let from = 0;
    for (;;) {
      pattern.lastIndex = from;
      const hit = pattern.exec(text);
      if (!hit) break;
      from = hit.index + hit[0].length;
      const all = brackets && hit[1] !== undefined;
      const before = all ? text.slice(0, hit.index) : sentenceBefore(text, hit.index);
      if (!before.trim() || MAYBE.test(before) || /^\s*\?/.test(text.slice(from))) continue;
      const start = hit.index - before.length;
      const pieces = piecesOf(before.replace(/[\s,:?!.–—-]+$/, ""), start);
      const last = pieces.at(-1)!;
      if (POINTS.test(last.said.trim()) || (!brackets && asks(last.said) && !words.counted(last.said))) continue;
      // "Trash bags, black is out" is only about the black ones, and that's read already.
      const onlySort = (piece: string) => wordsOf(piece).length > 0 && wordsOf(piece).every(words.tells);
      if (!brackets && pieces.length > 1 && onlySort(last.said) && /^\s*,\s*$/.test(last.join) && !onlySort(pieces.at(-2)!.said)) continue;
      let first = pieces.length - 1;
      let held = false;
      if (all) first = 0;
      else
        for (; first > 0; first -= 1) {
          const one = pieces[first - 1]!;
          const tied = !/^\s*,\s*$/.test(pieces[first]!.join);
          if (brackets && !tied) break;
          if (!asks(one.said)) continue;
          // "2 cs forks, gloves and napkins are out" is only the last two. "2 cs forks and gloves are out" could be all of it.
          const list = pieces.slice(first + 1);
          held = tied || (list.length > 0 && /^\s*,\s*$/.test(list.at(-1)!.join));
          break;
        }
      // "Gloves are out. Napkins too" goes on to the next thing.
      const goesOn = AS_WELL.test(text.slice(from));
      // "Forks, gloves I don't need" may be about the gloves alone.
      if (!brackets && first < pieces.length - 1 && /^\s(?:that )?(?:we|i)\b/i.test(hit[0]) && /^\s*,\s*$/.test(pieces.at(-1)!.join)) held = true;
      const refused = pieces.slice(first);
      if (!refused.some((piece) => named(piece.said))) continue;
      // "Foam and plastic are out" is about what things are made of, and "no foam or plastic" is read already.
      const plain = refused.map((piece) => piece.said.trim().replace(/^(?:the|our|those|these|any|sorry|so|but|and)\s+/i, ""));
      const at = refused[0]!.from;
      if (plain.every((one) => wordsOf(one).every((word) => words.tells(word)) && !/\d/.test(one))) {
        if (plain.length < 2) continue;
        const said = `no ${plain.join(" or ")}`;
        text = text.slice(0, at) + said + text.slice(from);
        from = at + said.length;
        continue;
      }
      unsure ||= held || goesOn;
      open &&= !goesOn;
      no.push(...(refused.some((piece) => !wordsOf(piece.said).some((word) => words.kind(word))) ? [plain.join(" and ")] : []), ...plain.filter((one) => wordsOf(one).some((word) => words.kind(word)) || /\d/.test(one)));
      from = cut(at, from);
    }
  }
  for (let from = 0; ; ) {
    NO_BEFORE.lastIndex = from;
    const hit = NO_BEFORE.exec(text);
    if (!hit) break;
    const start = hit.index + hit[0].length - hit[1]!.length;
    from = start;
    const said = hit[1]!.slice(0, ENDS.exec(hit[1]!)?.index ?? hit[1]!.length).replace(/\s+(?:and|or)$/i, "");
    let to = start + said.length;
    to += UNTIL.exec(text.slice(to))?.[0].length ?? 0;
    const rest = OFF_THE_ORDER.exec(text.slice(to));
    if (MAYBE.test(sentenceBefore(text, hit.index)) || /^\s*\?/.test(text.slice(to))) continue;
    const pieces = piecesOf(said, start);
    // "Scratch the gloves and 2 cs forks please": an amount starts the order again.
    const next = pieces.findIndex((piece, i) => i > 0 && asks(piece.said));
    const mine = next < 0 ? pieces : pieces.slice(0, next);
    const plain = mine.map((piece) => piece.said.trim().replace(/^(?:(?:the|our|those|these|any|all|my|of)\s+)+/i, ""));
    if (!plain.length || !plain.every(itemIn) || (words.counted(plain[0]!) && !rest) || /\b(?:order|delivery|holes?|slots?)\b/i.test(plain.join(" "))) continue;
    if (mine.length < pieces.length) to = mine.at(-1)!.from + mine.at(-1)!.said.length;
    else if (rest) to += rest[0].length;
    if (AS_WELL.test(text.slice(to))) [unsure, open] = [true, false];
    no.push(...plain);
    from = cut(hit.index, to);
  }
  const one = JUST_ONE.exec(text);
  if (one) {
    const pieces = piecesOf(text.slice(0, one.index), 0).filter((piece) => named(piece.said));
    if (pieces.length === 2) {
      const at = /first|former/i.test(one[1]!) ? 0 : 1;
      no.push(pieces[1 - at]!.said.trim().replace(BUYS, ""));
      text = pieces[at]!.said.trim();
    } else if (pieces.length > 2) [unsure, open] = [true, false];
  }
  // "Paper cups and foam cups, drop the foam ones": it takes off the ones it names, and only when others are left.
  for (const hit of [...text.matchAll(NO_SORT)]) {
    const sort = hit[1]!.toLowerCase();
    if (!words.tells(sort)) continue;
    const pieces = piecesOf(text.slice(0, hit.index), 0).filter((piece) => kindIn(piece.said));
    const those = pieces.filter((piece) => wordsOf(piece.said).includes(sort));
    if (!those.length || those.length === pieces.length || those.some((piece) => ANY_NO.test(piece.said))) continue;
    cut(text.indexOf(hit[0]), text.indexOf(hit[0]) + hit[0].length);
    for (const piece of those.reverse()) {
      no.push(piece.said.trim().replace(BUYS, ""));
      cut(piece.from, piece.from + piece.said.length);
    }
  }
  // "Skip the plastic forks, wooden ones please": the ones are forks.
  const kind = no.length === 1 ? wordsOf(no[0]!).filter((word) => words.kind(word)).at(-1) : undefined;
  if (kind && !kindIn(text)) text = text.replace(/\bones?\b/i, kind);
  // "Gloves and napkins, no napkins": a no beats a yes, wherever else they typed it.
  for (const hit of [...text.matchAll(PLAIN_NO)]) {
    const said = hit[1]!;
    const last = wordsOf(said).at(-1)!;
    if (!itemIn(said) || !itemIn(last) || /\b(?:only|just|more|than|sure|for|with|in|on|at|to|need)\b/i.test(said)) continue;
    const again = text.slice(0, hit.index).toLowerCase();
    if (!again.includes(said.toLowerCase().trim())) continue;
    no.push(said.trim());
    cut(text.indexOf(hit[0]), text.indexOf(hit[0]) + hit[0].length);
  }
  // "Paper cups and lids, scratch the lids": the first mention goes with the second.
  for (const one of new Set(no)) {
    const again = new RegExp(`(^|[,;.!?&+/\\n]|\\b(?:and|or|plus|need|send|want|order))(\\s*(?:\\d+ ?(?:cs|cases?|bx|boxes|packs?|bags?|rolls?)? ?(?:of )?)?)${one.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=\\s*(?:$|[,;.!?&+/\\n]|(?:and|or|plus|please|pls)\\b))`, "i");
    const hit = again.exec(text);
    if (hit) cut(hit.index + hit[1]!.length, hit.index + hit[0].length);
  }
  if (!ANY_NO.test(text)) text = text.replace(EITHER, (all, a: string, b: string) => (itemIn(a) && itemIn(b) && a.toLowerCase() !== b.toLowerCase() ? `${a}, ` : all));
  return { text, no: [...new Set(no)], unsure, open };
}
function sentenceBefore(text: string, at: number): string {
  const before = text.slice(0, at);
  const start = Math.max(before.lastIndexOf("\n"), before.lastIndexOf(";"), before.lastIndexOf("? "), before.lastIndexOf("! "), before.lastIndexOf(". ")) + 1;
  // "Forks yes but gloves are out": the no starts after the "but".
  const turn = [...before.slice(start).matchAll(/\b(?:but|however|though|because|since|cause)\b/gi)].at(-1);
  return before.slice(start + (turn ? turn.index + turn[0].length : 0));
}
function piecesOf(text: string, start: number): { said: string; from: number; join: string }[] {
  const out: { said: string; from: number; join: string }[] = [];
  let from = 0;
  let join = "";
  for (const hit of text.matchAll(JOIN)) {
    out.push({ said: text.slice(from, hit.index), from: start + from, join });
    from = hit.index + hit[0].length;
    join = hit[0];
  }
  out.push({ said: text.slice(from), from: start + from, join });
  return out.filter((piece, i) => piece.said.trim() || i === out.length - 1);
}
