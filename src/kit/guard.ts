/**
 * The last check before a row is shown. A site's own search decides what matches; this only takes rows away.
 *
 * `ruledOut(text, printed)` is true when the row prints every word of something the buyer said no to, leaving aside the words
 * they also asked for. "Arizona, hold the mango and the 22oz cans" rules out a row that prints "22 fl oz can", and
 * "no vinyl gloves or latex gloves" rules out both and keeps nitrile.
 * It knows words, not meanings: synonyms and what's in the food are still the site's job.
 */
import { spellNo } from "./diet.ts";

/** Words that start a no. */
const NO = new RegExp(
  "\\b(?:(?<!\\b(?:have|has|had|got|is|are|theres|there was) )no(?= more\\b)|no(?! (?:more\\b|rush|hurry|problem|prob|worries|biggie|idea|clue|matter|thanks|thank|later|need to|more than|less than|longer|one|preference|time|reply|answer|response)\\b)|" +
    "not(?! (?:sure|only|just|certain|too|so|much|later|before|until|yet|picky|urgent|a rush|in a|bad|a problem|have|get|got|a big|a huge|a large)\\b)|none of|never|without|w o|except(?:ing)?(?: for)?|excluding|exclude|" +
    "minus|hold(?: off(?: on)?)?(?: the| all)(?= )|hold off on|skip(?:ping)?|leave (?:out|off)|leaving out|omit|nix|scratch|ditch|drop(?! off)|remove|cancel|avoid|other than|instead of|rather than|in place of|" +
    "(?:any|every|all)(?:thing)?(?: \\w+){0,2} but|(?:do not|dont|does not|doesnt|cant|cannot|wont)(?: (?:want|need|like|send|include|add|bring|give|use|take|eat|do|carry|stock|sell))+(?: (?:me|us|any|the|more))*)\\b",
  "g",
);

/** Where a no stops: a new wish, an amount, or the end of the sentence. */
const STOP =
  /[;!?|\n)]|\.(?!\d)|(?<!\d(?:pack|piece|oz)),\s*\d+(?:pack|piece) (?!(?:or|and|nor)\b)[a-z]| - (?=\S)| \+ (?=\d)|(?:,| and| plus| but)?\s*\b(?:til|till|until|what|which|just|only|need|needs|want|wants|wanted|give|gimme|get|send|also|plus|but|instead|looking|look|ill|take|please|pls|plz|thanks|thank|for|is|are|ok|okay|fine|will|works?|then|so|because|cuz|coz|bc|b c|since|we|i|can|could|do|does|add|bring|order|quote|make|with|prefer|preferably|rather|ideally|lets|switch|go)\b|(?:,| and| or)\s*(?:\d+|an?|one|two|three|four|five|six|ten|dozen|some|more) (?:x |cs\b|cases?\b|cartons?\b|boxe?s?\b(?! )|pallets?\b|dozen\b|dz\b|bags? of\b|packs? of\b|(?!(?:oz|ounces?|fl|g|gram|kg|lbs?|pounds?|ml|l|liters?|litres?|gal|gallons?|in|inch|inches|ct|count|pc|pcs|pk|pack|qt|quart|mm|cm|percent|x)\b)[a-z])/;

/** Too common to set a row apart. */
const PLAIN = new Set(
  "little either flavor flavors flavored flavour flavoured product products pieces like please the a an and or nor any all other others else of in on at to for from with as it its that this these those them they some more kind kinds type types sort sorts style brand brands item items thing things stuff anything one ones my our your you us me we i please size sizes pack packs case cases cs ct count fl oz ounce ounces g gram grams kg lb lbs pound pounds ml l liter liters litre gal gallon gallons in inch inches pc pcs pk qt quart x per each new time today week month now already still following below".split(" "),
);

/** Plurals the endings below get wrong. A cookie isn't cooked and a brownie isn't brown. "Not from Korea" is also about a Korean one; china, chile, turkey and danish are things to buy, so they're left out. */
const ONE: Record<string, string> = Object.fromEntries("knives knife,loaves loaf,halves half,shelves shelf,leaves leaf,calves calf,hooves hoof,geese goose,buses bus,gases gas,lenses lens,octopuses octopus,teeth tooth,mice mouse,cookies cookie,cookie cookie,brownies brownie,brownie brownie,smoothies smoothie,smoothie smoothie,japanese japan,korean korea,thai thailand,polish poland,vietnamese vietnam,taiwanese taiwan,filipino philippine,filipina philippine,philippines philippine,mexican mexico,italian italy,spanish spain,german germany,brazilian brazil,indonesian indonesia,malaysian malaysia,australian australia,canadian canada,indian india".split(",").map((pair) => pair.split(" ")));
const stem = (word: string) => ending((Object.hasOwn(ONE, word) ? ONE[word] : undefined) ?? word.replace(/(?<=[a-z]{3}[tdgk])oes$/, "o").replace(/(?<=[a-z]{2})ies?$/, "y").replace(/(?<=[a-z]{2}ch)es?$/, ""));
const ending = (w: string) =>
  w.startsWith("caffein") ? "caffeine" : /^\d+s$/.test(w) ? w.slice(0, -1) : /^\d/.test(w) || w.length < 4 ? w : w.replace(/(?<=[a-z]{2})ies$/, "y").replace(/(?<=(?:ch|sh|ss|x|z))es$/, "").replace(/(?<=[a-z]{2}[^su])s$/, "").replace(/(?<=[a-z]{3}(?:t|c|k|p|d|g|z|n|l|r))(?:ed|y)$/, "");

/** Sizes that mean the same are spelled the same. */
const UNITS: [RegExp, string][] = [
  [/^(?:fl oz|oz|ounces?)$/, "oz"],
  [/^(?:lbs?|pounds?)$/, "lb"],
  [/^(?:g|grams?)$/, "g"],
  [/^(?:l|lt|liters?|litres?)$/, "l"],
  [/^(?:gal|gallons?)$/, "gal"],
  [/^(?:qt|quarts?)$/, "qt"],
  [/^(?:in|inch|inches|")$/, "in"],
  [/^(?:packs?|pks?|ct|count|to a pack|per pack)$/, "pack"],
  [/^(?:pcs?|pieces?|slices)$/, "piece"],
];
const UNIT = "(?:fl oz|oz|ounces?|lbs?|pounds?|kg|grams?|g|ml|lt|l|liters?|litres?|gal|gallons?|qt|quarts?|inch|inches|in|\"|mm|cm|packs?|pks?|ct|count|to a pack|per pack|pcs?|pieces?|slices)(?![a-z0-9])";
/** "8, 12 and 16 fl. oz" is three sizes: 8oz 12oz 16oz. */
const sizes = (text: string) => {
  const one = (t: string) => t.replace(new RegExp(`(\\d)[ -]?(${UNIT})`, "g"), (_, n: string, unit: string) => `${n}${UNITS.find(([like]) => like.test(unit))?.[1] ?? unit} `);
  const list = new RegExp(`(?<![\\d./])\\d+(?:\\.\\d+)?(?:(?:, | and | or | nor |, and |, or | & )\\d+(?:\\.\\d+)?)+(?=[ -]?(${UNIT}))`, "g");
  return one(text.replace(/(?<![\d./])\d+(?:\/\d+){2,}(?![\d/])/g, (many) => many.replaceAll("/", ", ")).replace(/\bfl\.? ?oz\b\.?/g, "fl oz").replace(list, (many, unit: string) => many.replace(/\d+(?:\.\d+)?(?= |,)/g, (n) => `${n} ${unit}`))).replace(/\bbig\b|(?<!\b(?:or|and) )\b(?:bigger|larger)\b(?! than\b)/g, "large").replace(/(?<!\b(?:or|and) )\bsmaller\b(?! than\b)/g, "small");
};

/** "- pita", "- buns" on every line is a list, not a no. */
const noBullets = (text: string) => {
  const lines = text.split("\n").filter((line) => line.trim() !== "");
  return lines.length > 1 && lines.every((line) => /^\s*[-\u2013\u2212\u2022*]/.test(line)) ? lines.map((line) => line.replace(/^\s*[-\u2013\u2212\u2022*]\s*/, "")).join("\n") : text;
};

const plainly = (text: string) =>
  noBullets(text)
    // Struck through.
    .replace(/~~([^~\n]+)~~/g, " ; no $1 ; ")
    // US beef, not "call us".
    .replace(/\bU\.S\.(?:A\.)?|\bUSA\b/g, "usa")
    .replace(/\bUS\b/g, (us) => (/[a-z]/.test(text) ? "usa" : us))
    .replace(/(?=[\u00bc-\u00be])/g, " ")
    // Or "Ultra San\u2122" is spelled "santm".
    .replace(/[\u2122\u00ae\u00a9\u2120]/g, "")
    // "Torani !vanilla"
    .replace(/(?<=^|[\s,(])!(?=[a-z]{3})/gi, " no ")
    // "Bacon \u2260 hormel"
    .replace(/\s*(?:\u2260|!=|<>)\s*/g, " no ")
    // "Taro > matcha": they'd rather have the first. "Swap taro > matcha" is an arrow, and "menu > cups" is a path.
    .replace(/(?<=[a-z]{3})\s+>\s+(?=[a-z]{3})/gi, (sign) => (text.split(">").length > 2 || /\b(?:swap|switch|change|replace|sub(?:stitute)?|menu|home|category)\b/i.test(text) ? sign : " no "))
    .normalize("NFKD")
    .toLowerCase()
    .replace(/(?<=[a-z])[\u0300-\u036f]+/g, "")
    .replace(/\s*\n\s*/g, " ; ")
    // A No. 10 can turns nothing down.
    .replace(/\bno\. ?(?=\d+ cans?\b|\d{3,}\b)/g, "")
    .replace(/(?<![\d/.])(?:(\d+)[ -])?([13])[/\u2044]([24])(?![\d/])/g, (_, n: string | undefined, a: string, b: string) => `${Number(n ?? 0) + Number(a) / Number(b)}`);

/** "Brisket x ribeye \u2713", "brisket? no ribeye? yes", "brisket: skip ribeye: 2 cs": a form they filled in. */
const formMarks = (text: string) =>
  (/^\s*[\u2713\u2714\u2611\u2705\u2717\u2718\u274c]/.test(text) ? text.replace(/[\u2713\u2714\u2611\u2705]\ufe0f?/g, " ; ").replace(/[\u2717\u2718\u274c]\ufe0f?/g, " ; no ") : /[\u2713\u2714\u2611\u2705\u2717\u2718\u274c]/.test(text) ? text.replace(/[ :-]*[\u2713\u2714\u2611\u2705]\ufe0f?/g, " yes ; ").replace(/[ :-]*(?:[\u2717\u2718\u274c]\ufe0f?| x(?= |$))/g, " no ; ") : text)
    .replace(/\?\s*(yes|no)\b(?=[\s,;.]*(?:$|[^?]{2,40}\?\s*(?:yes|no)\b))/g, " $1 ; ")
    .replace(/: ?(?:skip|none|no)(?=[\s,;]+[a-z][a-z ]{1,40}:)/g, " no ; ")
    // "Rice: x / nori: 3 cases"
    .replace(/(?<=[a-z]{3}) ?: ?(?:x|no|none|skip)(?=\s*[/;,])\s*[/;,]?/g, " no ; ")
    // "Taro x matcha ok"
    .replace(/(?<=^[a-z][a-z ]{2,40}) x (?=[a-z][a-z ]{2,40} (?:ok|okay|yes)\s*$)/g, " no ; ")
    // "Taro x, mango 2 cs"
    .replace(/(?<=(?:^|[,;/])\s*[a-z][a-z ]{2,40}) x(?=\s*[,;/])/g, " no ");

/** "Coke / no sprite / fanta" is a list: the no is about the sprite. In "no vanilla / chocolate" it's about both. */
const slashList = (text: string) => (/^\s*no\b/.test(text) || !/[a-z]{3}[^/]*(?:\/ ?no [a-z]| no ?\/ |\/ [^/]*[a-z] no\s*$)/.test(text) ? text : text.replace(/(?<!\bw) ?\/ (?!o\b)|\/(?=no )/g, " ; "));

const clean = (text: string) =>
  sizes(
    spellNo(slashList(formMarks(text)))
      // "Syrups sans vanilla"
      .replace(/\bsans (?=[a-z\d])(?!serif\b)/g, "without ")
      .replace(/['\u2019\u2018`\u00b4]/g, "")
      .replace(/\bnon[ -]fat\b/g, "nonfat")
      .replace(/\b(x{1,3}|extra)[ -]?(large|small)\b/g, "$1$2")
      .replace(/\bw\s?\/\s?o(?:ut)?\b/g, "without")
      .replace(/(^|[\s(,;:])[-\u2212\u2013](?=[a-z]{3})/g, "$1no ")
      // "X lager, only stout"
      .replace(/(^|[,;.!?(] ?)x (?=[a-z]{3}|dr |7up\b)(?!(?:large|small|case|pack|each|ray)[a-z]*\b)/g, "$1no ")
      // "Whole milk (low fat x)"
      .replace(/(?<=\([^()]*[a-z]{3}) x(?= ?\))/g, " no")
      // "Chips x doritos". "2 x taro", "2 cases x taro" and "x4" are amounts.
      .replace(/(?<=[a-z]{3}\)? ?[,(]?)(?<!\b\d[\d.]{0,6} ?[a-z]{1,8} ?) ?\bx (?=[a-z]{3}|dr |7up\b)(?!(?:(?:large|small|case|pack|each|box|bag)[a-z]*|lrg|med|sml|two|ten|six|one|for|and|the|per|pcs|pkg|ctn|doz|lbs|ray)\b)/g, " no ")
      .replace(/(?<=[a-z])[-/&+](?=[a-z])/g, " ")
      .replace(/[\u2010-\u2015\u2212]/g, " - ")
      .replace(/(?<=\d),(?=\d{3}\b)/g, "")
      .replace(/\s+/g, " "),
  ).replace(/ +(?=[ ,;.])/g, "");

/** "Brisket yes ribeye no tri tip yes", "kraft: yes / tyson: no", "eggs y ham n": each answer is about the words before it. */
const yesAndNo = (text: string) => answers(/[a-z] y\b/.test(text) && / n\s*$/.test(text) ? text.replace(/(?<=[a-z]) y(?= |$)/g, " yes").replace(/ n\s*$/, " no") : text);
const answers = (text: string) =>
  /^\W*(?:yes|no)\b/.test(text) || /\bno to\b/.test(text) || !/\byes\b/.test(text) || !/\w[\s:(-]*\bno\b/.test(text) ? text : text.replace(/[\s:(-]*\b(yes|no)\b\)?/g, " $1 ; ");

/** Whether `next` names another product than `about`: "sprite", "3 cs sprite". Not "3 cases", "friday", "large", or the same product again. */
const another = (next: string, about: string) => {
  const item = next.trim().replace(/^(?:make|change|switch|get|give|send|do|want|need|use|take|bring|have) (?:(?:it|that|me|us|to) )*/, "").replace(/^(?:(?:\d+(?:\.\d+)?|(?:cs|cases?|boxe?s?|bags?|cartons?|dozen|dz|lbs?|oz|ct|count|gal|inch|of|a|an|the|some|just|only)\b) ?)*/, "");
  return (
    /^[a-z]{3}/.test(item) &&
    !/^(?:more|any|another|someone|somebody|them|it|that|this|these|those|usual|same|driver|truck|asap|please|pls|today|tomorrow|tonight|now|by|help|deliver(?:y|ies)?|pick ?up|for|before|next|on|in|at|to|and|again|soon|(?:mon|tues|wednes|thurs|fri|satur|sun)days?|(?:mon|tue|wed|thu|fri|sat|sun)|morning|afternoon|call|email|text|cash|check)\b/.test(item) &&
    // "Hot dog buns, whole wheat instead" still wants hot dog buns.
    !/^(?:(?:diet|zero|light|lite|large|lrg|small|medium|mini|jumbo|big|bigger|smaller|larger|half|full|whole|wheat|white|red|green|yellow|black|brown|blue|clear|frozen|fresh|chilled|dry|dried|canned|cans?|bottles?|bottled|bags?|boxe?s?|cases?|sliced|unsliced|cooked|raw|boneless|bone|in|skinless|skin|organic|plain|sugar|free|low|fat|nonfat|skim|unsalted|salted|spicy|mild|hot|cold|regular|the|a|ones?|size|packs?|oz|lbs?|gal|gallons?|liters?|and|or|\d+(?:\.\d+)?) ?\b)+$/.test(item) &&
    // "Coke, diet coke instead" is still a coke. "Hot dog buns, hamburger buns instead" isn't the same bun.
    !about.replace(/\b(?:the|cs|cases?|boxe?s?|bags?|dozen|dz|lbs?|of|\d+)\b/g, "").split(" ").filter((w) => w.length > 2).every((w) => item.split(" ").includes(w))
  );
};
/** What came before "instead" or "no wait", when it's one plain item: turned down. "If you're out of coke, sprite instead" wants either. */
const traded = (about: string, next: string) => {
  const what = about.replace(/^\s*(?:(?:hi|hello|hey|ok|please|can|could|i|we|you|u|id|like|to|need|want|send|get|give|me|us|order|and|also) )+/, "").trim();
  return /[a-z]{3}/.test(what) && !/\b(?:no|not|dont|never|without|if|when|unless|or|out|instead|cant|isnt|arent|have|whats?|which|how|why|deliver(?:y|ies)?|pick ?up)\b/.test(what) && another(next, what) ? what : "";
};

/** Each pattern starts at a clause or a set word and has one open-ended part, or a long message without punctuation takes seconds.
 *  "Taro can wait", "we still got tons of taro", "ordered taro by mistake": a no without the word. */
const PLENTY = "(?:(?:tons|plenty|lots|loads|enough|too many|too much|a lot)(?: of)?)";
const unsaid = (text: string) => {
  if (/\b(?:match|same|beat|like that|again)\b/.test(text)) return text;
  // "Need matcha and taro can wait" is only about the taro.
  const no = (typed: string) => {
    const about = typed.replace(/^\s*(?:the |those |that )?(?:\d+ (?:(?:cs|cases?|boxe?s?|bags?|cartons?|dozen|dz) )?(?:of )?)?/, "");
    if (/^no /.test(about)) return typed;
    // "Nori 2 cs - rice not needed", "taro 3 cs matcha can wait": the no is about the last one.
    const apart = /^(.*[a-z]{3}(?<!\b(?:for|with|than|have|need|want|get|got|send|sent|give|bring|order|ordered|another|only|just|about|last|next|the|your|space|room)) (?:\d+(?:\.\d+)? ?(?:cs|cases?|boxe?s?|bags?|cartons?|ctns?|dozen|dz|lb|kg|each|ea|pack|piece)|- )(?: - )?) *(?!(?:and|or|but|of|for|to|in|is|are|please|pls)\b)([a-z]{3}.*)$/.exec(about);
    if (apart) return `${typed.slice(0, typed.length - about.length)}${apart[1] ?? ""} ; no ${apart[2] ?? ""} ; `;
    const wish = /^(.*\b(?:need|want|wanted|send|get|gimme|give|bring|order)\b.*?)(?:,| (?:and|but|so) )([^,]*)$/.exec(about);
    if (wish) return `${wish[1] ?? ""} ; no ${wish[2] ?? ""} ; `;
    // "Taro rolls but pita not needed" is only about the pita. "Everything but taro can wait" isn't split.
    const but = /^(.*[a-z]{2}) (?:but|though|while) (?:the |that |those )?(.*[a-z]{3}.*)$/.exec(about);
    return but && !/\b(?:everything|anything|nothing|all|any|none)$/.test(but[1] ?? "") ? `${typed.slice(0, typed.length - about.length)}${but[1] ?? ""} ; no ${but[2] ?? ""} ; ` : ` ; no ${about} ; `;
  };
  const SELF = "(?:i|we|ive|weve|im|were)";
  return text
    // "10 taro 5 matcha 0 pita". "Coke 0 sugar" is a drink.
    .replace(/(?<=\b[1-9]\d* [a-z][^;.!?]{0,200})\b0 (?=[a-z]{3})(?!(?:sugar|cal|carb|fat|trans|sodium|degree|proof)[a-z]*\b)/g, " ; no ")
    .replace(/\b(?:(?:i|we) (?:have|got) )?no (?:need|use|room|space) for (?=[a-z])/g, "no ")
    // "Not looking for cans or bottles", "my customers hate taro but love matcha"
    .replace(/\bnot (?:looking for|interested in|after|a fan of|big on) (?=[a-z\d])/g, "no ")
    .replace(/\b(?:(?:i|we|they|my|our|the|most|customers?|people|guests?|kids?|boss|chef|wife|husband) ){0,3}(?:hates?|(?:cant|cannot) stand) (?!(?:it|to|when|that|how|if|this|having|being|running|waiting|asking|calling)\b)(?=[a-z\d])/g, "no ")
    // "Cut the taro, 3 matcha", but not "cut the brisket in half" or "cut the romaine": some of them cut to order. "Take off taro", "take the taro off", "delete taro", "pause taro".
    .replace(/(?<!\b(?:you|u|they|who|to|i|we|not) )\bcut (?:out )?(?:the|all|all the|my|our) (?=[a-z\d])(?!(?:fat|bone|bones|skin|price|prices|cost|line|crap|crust|ends?|check)\b)(?![^,;.!?()]*\b(?:to|into|in|down|off|from|for|thin|thinner|thick|small|smaller|up|open|half|like|as|with|by)\b)(?=[^,;.!?()]*(?:[,;.] *(?:(?:and|just|only|add|send|need|keep|want|give|me|us|i|we|get) )*(?:\d+ (?:(?:cs|cases?|boxe?s?|bags?|lbs?|dz|dozen) )?(?:of )?)?(?!(?:please|pls|asap|thanks|thank|today|tomorrow|friday|monday|for|to|in|into|and|then|need|cs|cases?|lbs?)\b)[a-z]{3}| and (?:add|send|keep|give)\b| (?:out|from) (?:of )?(?:my|the|this|our) order))/g, "no ")
    .replace(/(?<!\b(?:i|we|they|you|u|to) )\btake off (?:the |all )?(?=[a-z])(?!(?:at|on|work|for|from|in|early|today|tomorrow|this|that|it)\b)/g, "no ")
    .replace(/(?<!\b(?:i|we|they|you|u|to|can|could) )\btake (?:the |all the |all )?([a-z][^,;.!?()%]{2,40}?) off(?= *(?:[,;.!?()]|$)| (?:and|of|from)\b| (?:my|the|this|our) (?:order|list)\b)(?: (?:(?:of|from) )?(?:my|the|this|our) (?:order|list))?/g, (_, about: string) => no(about))
    .replace(/(?<!\b(?:to|i|we|you|u) )\b(?:delete|pause) (?:the )?(?=[a-z])(?!(?:it|that|this|my|our|everything|all|order|delivery|deliveries)\b)/g, "no ")
    // "Wala low fat", "ayaw ko ng taro". "Wala kaming taro" is why they're here.
    .replace(/\b(?:walang|wala|ayaw|ayoko|huwag)(?: (?:ko|ng|nang|na|mga|muna|yung|po))* (?!(?:ko|ng|nang|na|mga|muna|yung|po|pa|pang|kami|kaming|ako|akong|kang|ka)\b)(?=[a-z])/g, "no ")
    .replace(/\bno need (?:of |for |the )*(?=[a-z])(?!(?:of|for|the|to|rush|hurry|worry|now|today|yet|anymore|thanks|thank)\b)/g, "no ")
    .replace(/\b(?:(?:i|we|im|were|ive|weve) )?(?:are |am |is |got )?over ?stocked (?:on|with) ([^,;.!?()]+?)(?= (?:and|but|so) (?:i |we )?(?:need|want|just|only|send)| *[,;.!?()]| *$)/g, (_, about: string) => no(about))
    .replace(/(?<!\b(?:not|have|there|got|get|isnt|nt|be) )\benough (?!(?:for|to|of)\b)([a-z][^,;.!?()]{2,40}?) (?:already|as it is)\b/g, (_, about: string) => no(about))
    // "Leave the taro out", "nobody buys taro". "Can I leave the taro out overnight" is a question.
    .replace(/(?<!\b(?:i|to|you|u|we|dont|not|cant|never) )\bleave (?:the |all the |all |my |our )?([a-z][^,;.!?()]{1,40}?) out(?= *(?:[,;.!?()]|$)| (?:and|but|of (?:it|this|my|the|our) ?(?:order|list|one)?)\b)(?: of (?:it|this|my|the|our) ?(?:order|list|one)?)?/g, (_, about: string) => no(about))
    .replace(/\b(?:nobody|no ?one|no body)(?: (?:here|ever|really))* (?:buys?|orders?|wants?|likes?|drinks?|eats?|touches|asks for) (?!(?:it|them|that|this|those|these)\b)(?=[a-z])/g, "no ")
    // "You don't sell taro?" asks for it.
    .replace(/\b(?:you|u|yall|they) (?:guys )?(?:dont|do not) (?:sell|carry|stock|have) (?=[^,;.!?]*\?)/g, " ")
    // "No longer need the taro", "don't want taro anymore"
    .replace(/\bno longer (?=(?:need|want|use|take|like)\b)/g, "dont ")
    .replace(/\b((?:dont|do not) (?:want|need|use|like)\b[^,;.!?()]*?) any ?more\b/g, "$1")
    // "2 cs taro scratch that 2 cs matcha" takes back what came before. "Taro scratch that matcha" can be read both ways, so it's a no to both.
    .replace(/(?<![^,;.!?()])([^,;.!?()]{3,200}?)[ ,;.]+(?:actually |no |wait |oops |sorry ){0,2}(?:scratch|cancel|forget|skip|drop|strike|nix|never ?mind) (?:that|it|this)\b(?! (?:off|at|if|by|in|for|on|to|with|when|unless|like|before|after|over)\b)( last one| one)?(?=( *(?:\d|[,;.!?()]|$|(?:i |we |just |make |give |need|send|get|want|lets |instead)))?)/g, (all, about: string, _, clear: string | undefined) => {
      const what = about.replace(/^\s*(?:(?:hi|hello|hey|ok|please|can|could|i|we|you|u|id|like|to|need|want|send|get|give|me|us|order) )+/, "");
      return /[a-z]{3}/.test(what) && !/\b(?:no|not|dont|never)\b/.test(what) ? `${no(what)}${clear === undefined ? all.slice(about.length) : " ; "}` : all;
    })
    // "Forget the taro", "never mind the taro", "changed my mind about the taro", "rather have matcha than taro"
    .replace(/(?<!\b(?:dont|cant|cannot|never|not|wont|didnt|i|we|you|u|to|ill) )(?:forget(?: about)?|never ?mind(?: about)?|nvm|scrap|lose) (?!(?:it|this|that|them|those|i|we|you|u|to|my|what|its|im|if|about)\b)(?=[a-z\d])/g, "no ")
    .replace(/\bchanged? (?:my|our) minds? (?:about|on) (?!(?:it|this|that)\b)/g, "no ")
    .replace(/\b(rather (?:have|get|take|do|go with|use) [^,;.!?()]+?) than (?=[a-z\d])/g, "$1 ; no ")
    .replace(/(?<![^,;.!?()])([^,;.!?()]+?)(?: (?:never ?mind|nvm)| (?:is|are|was|were)(?: not|nt) what (?:i|we) (?:want|need|wanted|needed|ordered|asked for))(?=\s*(?:[,;.!?()]|$))/g, (all, about: string) => (/[a-z]{3}/.test(about) ? no(about) : all))
    // "Taro not today", "taro is a no", "taro no good", "taro - 0"
    .replace(/(?<![^,;.!?()])([^,;.!?()]+?)(?: not (?:today(?!,? (?:but )?(?:tomorrow|next|on|mon|tue|wed|thu|fri|sat|sun))|tomorrow|now|yet|this (?:week|month|time|order))|(?: (?:is|are))? not (?:needed|wanted|required)(?: (?:today|this (?:week|month|time)))?| (?:is|are) (?:an? )?(?:(?:hard |big )?no(?: go)?|pass|out of the question|off the table|deal ?breaker)(?: (?:today|this (?:week|month|time)))?| (?:wont|dont|doesnt|does not|do not|will not|cant|cannot) work(?: (?:for|with) (?:us|me|my \w+|our \w+))?(?: today)?|(?: (?:is|are|was|were))? (?:no|not) (?:good|go|bueno|gd)(?: (?:today|this (?:week|month|time)))?| (?:is|are) over| no need(?: na)?| (?:(?:is|are|was|were)(?: not|nt)|not) (?:selling|moving)| (?:doesnt|dont|does not|do not|didnt|did not|never|hardly|barely) (?:ever )?(?:sells?|moves?)| ?[-:=] ?0)(?=\s*(?:[,;!?()]|\.(?!\d)|$))/g, (all, about: string) => (!/[a-z]{3}/.test(about) || /\b(?:why|is|are|do|did|have|can|if)\b/.test(about.replace(/^(?!.*\b(?:why|do|did|if)\b).* (?:but|though|while) (?=[^ ]*[a-z]{3})/, "")) ? all : no(about)))
    .replace(/(^|[,;.!?] ?)already (?:have|got) (?!(?:to|no|been|a|an)\b)([^,;.!?()]+?)(?= (?:and|but|so) (?:i |we )?(?:need|want|just|only|send)|[,;.!?()]|$)/g, (_, start: string, about: string) => `${start}${no(about)}`)
    .replace(/(?:(?<![^,;.!?()])|(?<= wait))([^,;.!?()]+?) (?:can|could|will have to|has to|have to) wait\b/g, (all, about: string) => (/[a-z]/.test(about) ? no(about) : all))
    .replace(new RegExp(`\\b(?:${SELF} )?(?:accidentally |already )?(?:ordered|got|bought|sent|sent us|sent me) ([^,;.!?()]+?) by (?:mistake|accident)\\b`, "g"), (_, about: string) => no(about))
    .replace(new RegExp(`(?<![^,;.!?()])([^,;.!?()]+?),? ${SELF} (?:(?:still|already) )?(?:have|got)(?: still)? ${PLENTY}(?: already| still| here| left)?(?=\\s*(?:[,;.!?()]|$))`, "g"), (all, about: string) => (/[a-z]/.test(about) ? no(about) : all))
    .replace(new RegExp(`\\b${SELF} (?:(?:still|already) (?:have|has|got)(?: ${PLENTY})?|(?:have|got)(?: got)?(?: still)? ${PLENTY}) (?!(?:no|to|not|a|an|been|had|for|tons|plenty|lots|loads|enough)\\b)([^,;.!?()]+?)(?= (?:and|but|so) ${SELF}?\\b ?(?:need|want|just|only|send)|[,;.!?()]|$)`, "g"), (all, about: string) => (/[a-z]{3}/.test(about) ? no(about) : all))
    // "Dove, we have bars, need other options", "we have jars, what else is there"
    .replace(new RegExp(`\\b${SELF} (?:already |still )?(?:have|got|stock|carry|use) (?!(?:no|to|not|been|had|a|an)\\b)([^,;.!?()]+?)(?=,? (?:(?:and|but|so) )?(?:(?:i |we )?(?:need|want|looking for|show us|show me|any|got any) (?:some )?(?:other|another|different|alternatives?|something (?:else|other|different))\\b|what else\\b|anything else\\b))`, "g"), (all, about: string) => (/[a-z]{3}/.test(about) ? no(about) : all))
    // "Out of rye so send wheat". "Out of rye so send more" and "out of rye so send 3 cases" want the rye.
    .replace(/\bout of (?!(?:stock|town|space|room|order|season)\b)([^,;.!?()]{2,40}?),? so,? (?:(?:i|we|just|please|pls|ill|well) )*(?:send|get|give|bring|take)(?: me| us)? (?=([^;.!?()]+))/g, (all, about: string, next: string) => {
      const item = next.replace(/^(?:\d+(?:\.\d+)? ?)?(?:(?:cs|cases?|boxe?s?|bags?|cartons?|dozen|dz|lbs?|of) ?\b)*/, "");
      return !/^[a-z]{3}/.test(item) || /^(?:more|some|any|another|someone|somebody|them|the (?:usual|same|driver|truck)|asap|please|pls|today|tomorrow|now|by|help|deliver(?:y|ies)?|for|before|this|next|by|on|in|at|to|and|again|soon|friday|monday|saturday|sunday)\b/.test(item) || about.split(" ").some((w) => w.length > 2 && w !== "the" && item.includes(w)) ? all : `${no(about)}send `;
    })
    // "Full on sprite, need coke", "we're ok on sprite. coke 5", "all set on taro". "We're ok with taro" takes it, and "ok on tuesday" is a day.
    .replace(new RegExp(`(?<![^,;.!?()] )(?:${SELF} (?:(?:are|am|still|already|pretty|totally) )*(?:good|ok|okay|full|all set|fine|stocked(?: up)?|covered)|(?:all |already |still )*(?:full|stocked(?: up)?)|all (?:good|set)) on (?!(?:it|that|this|these|those|time|price|the price|delivery|mon|tue|wed|thu|fri|sat|sun)[a-z]*\\b)([^,;.!?()]+?)(?= (?:and|but|so) ${SELF}?\\b ?(?:need|want|just|only|send)|\\s*[,;.!()]|\\s*$)`, "g"), (all, about: string) => (/[a-z]{3}/.test(about) && !/\b(?:if|or|unless|until|till|too|either|instead)\b/.test(about) ? no(about) : all))
    // "We have sprite already, coke 5", "we got sprite covered"
    .replace(new RegExp(`(?<![^,;.!?()] )${SELF} (?:have|got)(?: got)? (?!(?:no|to|not|been|had|a|an)\\b)([^,;.!?()]+?) (?:already|covered)(?=\\s*(?:[,;.!()]|$)| (?:and|but|so)\\b)`, "g"), (all, about: string) => (/[a-z]{3}/.test(about) ? no(about) : all))
    // "2 cases coke, get sprite instead", "coke - sprite instead", "coke... no wait, sprite"
    .replace(/(?<![^,;.!?()])([^,;.!?()]{3,60}?)(?:[ ,;.]*[,;.] *| - | (?=(?:but|then) ))(?=(?:(?:and|but|then|actually|or rather|just|please|pls|ok|i|we|id|ill|well|lets|can|could|you|u) )*(?:make (?:it|that)|change (?:it|that) to|switch (?:it|that)? ?to|get|give|send|do|want|need|use|take|bring|have|\d|[a-z]))(?:(?:and|but|then|actually|or rather|just|please|pls|ok|i|we|id|ill|well|lets|can|could|you|u) )*(?:(?:make (?:it|that)|change (?:it|that) to|switch (?:it|that)? ?to|get|give|send|do|want|need|use|take|bring|have)(?: me| us)? )?([^,;.!?()]{3,40}?),? instead(?! of)\b/g, (all, about: string, next: string) => {
      const what = traded(about, next);
      return what ? `${no(what)}send ${next}` : all;
    })
    .replace(/(?<![^,;.!?()])([^,;.!?()]{3,60}?)[ ,;.]+(?:oh |oops |sorry |actually )*(?:no,? wait|wait,? no|actually,? no)[ ,;.]+(?:(?:make (?:it|that)|get|give|send|want|need)(?: me| us)? )?(?=([^,;.!?()]+))/g, (all, about: string, next: string) => {
      const what = traded(about, next);
      return what ? `${no(what)}send ` : all;
    })
    // "Swap in sprite for the coke", "swap sprite in for coke" is the other way around.
    .replace(/(?<!\b(?:dont|not|never|wont|cant) )\b(?:swap|switch|sub|trade) (?:in (?:the |some )?([^,;.!?()]{3,40}?)|(?!(?:in|it|that|this|them)\b)([^,;.!?()]{3,40}?) in) for (?:the |my |our |all )?([^,;.!?()]+)/g, (all, first: string | undefined, second: string | undefined, about: string) => {
      const next = first ?? second ?? "";
      const what = traded(about, next);
      return what ? `send ${next} ; ${no(what)}` : all;
    })
    // "Swap the coke for sprite", "change coke to sprite". "Don't swap coke for sprite" keeps the coke.
    .replace(/(?<!\b(?:dont|not|never|wont|cant) )\b(?:swap|switch|replace|trade|exchange|change)(?: out)? (?!(?:it|that|this|them|to|from|in)\b)([^,;.!?()]{3,40}?)(?<! in)(?: orders?)? (?:for|to|with) (?=([^,;.!?()]+))/g, (all, about: string, next: string) => {
      const what = traded(about.replace(/^(?:the|my|our|all|that) (?:the )?/, ""), next);
      return what ? `${no(what)}send ` : all;
    })
    // "Sprite is out of the order"
    .replace(/(?<![^,;.!?()])([^,;.!?()]+?) (?:is|are) out of (?:the|this|my|our) (?:order|list)\b/g, (all, about: string) => (/[a-z]{3}/.test(about) && !/\b(?:why|if)\b/.test(about) ? no(about) : all))
    // "Sprite is out, send coke". "Sprite is out, send more" and "sprite is out, send 3 cases" want the sprite.
    .replace(/(?<![^,;.!?()])([^,;.!?()]{2,40}?) (?:is|are) out,? (?:so )?(?:(?:i|we|just|please|pls) )*(?:send|get|give|bring|need|want)(?: me| us)? (?=([^;.!?()]+))/g, (all, about: string, next: string) => {
      const item = next.replace(/^(?:\d+(?:\.\d+)? ?)?(?:(?:cs|cases?|boxe?s?|bags?|cartons?|dozen|dz|lbs?|of) ?\b)*/, "");
      return !/[a-z]{3}/.test(about) || !/^[a-z]{3}/.test(item) || /^(?:more|some|any|another|someone|somebody|them|the (?:usual|same|driver|truck)|asap|please|pls|today|tomorrow|now|by|help|deliver(?:y|ies)?|for|before|this|next|by|on|in|at|to|and|again|soon|friday|monday|saturday|sunday)\b/.test(item) || about.split(" ").some((w) => w.length > 2 && w !== "the" && item.includes(w)) ? all : `${no(about)}send `;
    })
    .replace(/(?<![^,;.!?()])enough (?!(?:for|to|of|is)\b)((?![^,;.!?()]* (?:for|to)\b)[a-z][^,;.!?()]{2,40}?)(?=[,;.] ?(?:(?:i|we|just|only) )*(?:need|send|want|get|give)\b)/g, (_, about: string) => no(about))
    // "Prefer coke over sprite", "said no to sprite, yes to coke", "stop the sprite order"
    .replace(/\b(prefer [^,;.!?()]+?) (?:over|to) (?=[a-z\d])/g, "$1 ; no ")
    .replace(/\b(?:says?|said|its|thats|hard|big) no to (?:the )?(?=[a-z]{3})(?!(?:go|that|this|it|them|these|those)\b)/g, "no ")
    .replace(/\b(?:stop|end|pause) (?:the |my |our )([^,;.!?()]+?) orders?\b/g, (all, about: string) => (/[a-z]{3}/.test(about) && !/\b(?:standing|whole|weekly|entire|last)\b/.test(about) ? no(about) : all))
    // "Coke 5, sprite 5, scratch last one"
    .replace(/(?<=[,;.] ?)([^,;.!?()]*[a-z]{3}[^,;.!?()]*)[,;.] ?(?:and |actually |no |wait )*(?:scratch|cancel|forget|skip|drop|strike|nix|remove|delete) (?:the |that )?last (?:one|item|line|thing)\b/g, (_, about: string) => no(about))
    .replace(/\b(?:returning|sending back) ([^,;.!?()]+?)(?= (?:and|but|so) (?:i |we )?(?:need|want|just|only|send)|[,;.!?()]|$)/g, (_, about: string) => no(about))
    .replace(/\b(?:my |our |the )?(?:other|last|old|regular|usual) (?:guy|vendor|supplier|company|distributor|place)s? (?:already |still |always )?(?:sent|sends?|brings?|brought|gave|gives|covers)(?: us| me)? ([^,;.!?()]+?)(?= (?:and|but|so) (?:i |we )?(?:need|want|just|only|send)|[,;.!?()]|$)/g, (_, about: string) => no(about));
};

/** Sentences with a "no" that turns nothing down. */
const notANo = (text: string) =>
  unsaid(yesAndNo(text))
    // "Why is there no mango", "how come no mango"
    .replace(/\b(?:why|how come)\b(?: \w+){0,3}? no (?=\w)/g, " ")
    // "We have no taro" is why they're here. "We have no use for taro" is a no.
    .replace(/\b(?:i|we|ive|weve|guy|vendor|supplier|company|distributor) (?:still )?(?:has|had|have|got)(?: got)? no (?!(?:need|use|room|space|interest|time|more)\b)(?=[a-z])/g, " ")
    // "Honeydew if no taro", "if not vanilla is fine"
    .replace(/\bif (?:(?:theres|there is|there are|its|(?:you|u|they) (?:have|got|are)) )?not?,? (?=\w)/g, " ; ")
    // "Is there no more taro?" asks for it.
    .replace(/\b(?:is|are) there no (?:more )?(?=[a-z])/g, " ")
    // "Drop the taro to 5 cases" is a new amount.
    .replace(/\bdrop (?=[^,;.!?]* to \d)/g, " ")
    // "Don't cancel the taro"
    .replace(/\b(?:dont|do not|never|not)(?: (?:want|need|have) to)? (?:cancel|drop|skip|remove|hold|leave (?:out|off)|exclude|omit|ditch|forget|scratch)\b/g, " ")
    // "Hold the rye for me": keep it for them.
    .replace(/\bhold (?=[^,;.!?]* for (?:me|us|pick ?up)\b)/g, " ")
    // "No taro left", "no more taro, need 2 cases": they ran out.
    .replace(/\bno (?:more )?(?=[^,;.!?]+ left\b)/g, " ")
    .replace(
      /\bno more (?=[^,;.!?]+[,;.] ?(?:so )?(?:(?:i|we) )?(?:need|want|send|get|(?:can|could) (?:i|we|you) (?:get|have|send))(?: me| us)? (?:\d+|a|an|some|more)(?: more)?(?: (?:cs|cases?|boxe?s?|bags?|cartons?|dozen|dz))?(?: (?:please|pls|asap|today|tomorrow))*\s*(?:[;.!?]|$))/g,
      " ",
    );

const words = (text: string) =>
  text
    .split(/[^a-z0-9.%]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter((w) => w !== "" && !PLAIN.has(w))
    .map(stem);

/** "No flavored coffee" is about every flavored one, and "no strawberry flavored syrup" about strawberry. */
const thingWords = (thing: string) => (/^\s*(?:(?:the|any|all|of) )*flavou?red [a-z]/.test(thing) ? ["flavored", ...words(thing)] : words(thing));

/** "Taro no", "taro (no)", "taro I don't want": the no is about the words before it. */
const AFTER = /^(?:no|skip|cancel|nix|scratch|drop|remove|omit|exclude|(?:do not|dont|does not|doesnt)(?: (?:want|need|like))+)$/;

/** What the buyer said no to, one list of words for each thing, and what's left of their words. */
export function refusals(text: string): { refused: string[][]; wanted: Set<string>; beside: string[][] } {
  const typed = notANo(clean(plainly(text.slice(0, 2000))));
  const refused: string[] = [];
  /** How much of `wanted` came before each no. */
  const said: number[] = [];
  /** "Diet Coke not Coke" tells two apart. "Maple bacon, no maple" is a no to both. */
  const apart = new Set<number>();
  let wanted = "";
  let at = 0;
  NO.lastIndex = 0;
  for (let m = NO.exec(typed); m !== null; m = NO.exec(typed)) {
    if (m.index < at) continue;
    const start = m.index + m[0].length;
    const rest = typed.slice(start);
    const before = typed.slice(at, m.index);
    if (AFTER.test(m[0].trim()) && /^\s*(?:[,;.!?)]|- |$)/.test(rest)) {
      const about = before.replace(/[\s(?-]*$/, "").replace(/(?: (?:is|are|was))?(?: (?:the|an?|something))?(?: (?:ones?|what|thing))?(?: (?:that|which))?(?: (?:i|we))?(?: really)?$/, "");
      const from = Math.max(...[...about.matchAll(/[,;!?()]|\.(?!\d)| (?:and|but|or|-) |(?<=[a-z]{3}) \d+ (?:cs|cases?|boxe?s?|bags?|cartons?|ctns?|dozen|dz) (?=[a-z]{3})/g)].map((x) => x.index + x[0].length), 0);
      wanted += ` ${about.slice(0, from)} `;
      refused.push(about.slice(from));
      said.push(wanted.length);
      at = start;
      NO.lastIndex = at;
      continue;
    }
    wanted += ` ${before} `;
    const stop = STOP.exec(rest);
    let end = stop === null || stop.index < 2 ? rest.length : stop.index;
    // "no fries, coke and sprite": after a comma it's a new item, unless an "or" further on ties the list together. "No gum or candy, chips" is done with its "or".
    const list = rest.slice(0, end);
    const comma = list.indexOf(",");
    if (comma > 0 && !/ (?:or|nor) /.test(list.slice(comma))) end = comma;
    // "No mango or taro, 24oz", "no foam cups, 8 or 12 oz": the sizes at the end are what they want.
    const size = /^(.*[a-z][^,]*?), ?\d[\d.]*[a-z]* ?(?:(?:, ?(?:and |or )?|(?:and|or) )\d[\d.]*[a-z]* ?)*$/.exec(rest.slice(0, end));
    if (size?.[1] !== undefined) end = size[1].length;
    // "shrimp no heads and squid no rings": the squid belongs to the next no.
    NO.lastIndex = 0;
    const next = NO.exec(rest.slice(0, end));
    if (next !== null) {
      const joins = [...rest.slice(0, next.index).matchAll(/,| (?:and|or|nor) /g)];
      const last = joins.at(-1);
      end = last === undefined || /^[\s,]*(?:and|or|nor)?\s*$/.test(rest.slice(last.index, next.index)) ? next.index : last.index;
    }
    // "No bone: ribeye, strip loin": the list after it is what they want. "None of these: ribeye" is the other way around.
    const colon = rest.slice(0, end).indexOf(":");
    if (colon > 0 && words(rest.slice(0, colon)).some((w) => !/^(?:following|list|below|week|order|need|sent|send)$/.test(w))) end = colon;
    // "No wheat 28 oz", "no wheat 5 texas toast": the size or the count after it is about what they want. "No 24 oz 28 oz only" too.
    const about = rest.slice(0, end);
    const after = /(?<=\b(?!(?:and|or|nor|the|any|all|of|than|over|under|size|sizes|number|either|both|your|those|these|in|by)\b)[a-z]{2,}) (?=\d+(?:\.\d+)?(?: [a-z]|[a-z]+\b))/.exec(about) ?? (/^ ?only\b/.test(rest.slice(end)) ? /(?<=\S) (?=\d[\d.]*[a-z]+ ?$)/.exec(about) : null);
    if (after !== null && after.index > 1) end = after.index;
    refused.push(rest.slice(0, end));
    // "Forks please, we have no forks" is a reason, not a change of mind.
    if (/^(?:not|rather than|instead of|other than|in place of)$/.test(m[0].trim())) apart.add(refused.length - 1);
    said.push(/\b(?:have|had|got|is|are|theres|there was|why|how come)\s*$/.test(before) ? 0 : wanted.length);
    at = start + end;
    NO.lastIndex = at;
  }
  const left = (wanted + typed.slice(at))
    // "The 24 oz is too small": only the size.
    .replace(/\b(\d+(?:\.\d+)?[a-z]+)(?: (?:one|ones|loaf|bag|size))?(?: (?:is|are|was|were|its|be))? (?:way |much |a bit |a little |kinda )?too (?:small|big|large|little|short|long|heavy|much)\b/g, (_, size: string) => {
      refused.push(size);
      return " ; ";
    })
    // "Non spicy": only the next word.
    .replace(/\bnon ([a-z]+)/g, (_, word: string) => {
      refused.push(word);
      return " ";
    });
  const keep = new Set(words(left));
  const asked = left.split(/[,;!?()]|\.(?!\d)| (?:and|plus|also) /).map((part) => new Set(words(part)));
  // "Ube cheesecake and guava cake, skip all cheesecake": the last word on cheesecake is no.
  const whole = wanted + typed.slice(at);
  const lastNo = (all: string[], i: number) => {
    const from = said[i];
    return from !== undefined && all.length > 0 && all.some((w) => /^[a-z]/.test(w)) && !words(whole.slice(from)).some((w) => all.includes(w));
  };
  const things = refused.flatMap((r, i) => r.split(/,|\b(?:and|or|nor)\b|[/&+]|(?<=\b\d[\d.]*[a-z]+) (?=\d[\d.]*[a-z]+\b)/).map((thing) => ({ thing, i }))).map(({ thing, i }) => {
    const all = thingWords(thing);
    const some = all.filter((w) => !keep.has(w));
    // "16 oz lids, 12 oz cups, no 12 oz lids": each word is wanted somewhere, but not together.
    const longer = apart.has(i) && asked.some((part) => part.size > all.length && all.every((w) => part.has(w)));
    const no = some.length === 0 && ((!longer && lastNo(all, i)) || (all.length > 1 && !asked.some((part) => all.every((w) => part.has(w))))) ? all : some;
    // "Ketchup, not plastic ketchup, and forks": it's the plastic ketchup, so plastic forks stay.
    return { no, beside: all.filter((w) => !no.includes(w) && /^[a-z]/.test(w)) };
  }).filter(({ no }) => no.length > 0);
  return { refused: things.map(({ no }) => no), wanted: keep, beside: things.map(({ beside }) => beside) };
}

/** What a row prints, without what it says it's free of: "Zero Sugar" and "powder free" don't print sugar or powder. */
const prints = (printed: string) =>
  words(
    clean(plainly(printed).replace(/[\u2010-\u2015-]/g, " "))
      .replace(/\b(zero|no|not|non|without|free of|free from|0%?) (?:added )?[a-z]+/g, " $1 ")
      .replace(/\b[a-z]+ (free|less)\b/g, " $1 "),
  );

interface Limit {
  n: number;
  unit: string;
  most: boolean;
  /** "No larger than 4" allows 4, "under 4" doesn't. */
  even: boolean;
}
const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const SIZE = "(\\d+(?:\\.\\d+)?)([a-z]+)\\b";
const MOST = "(?:max(?:imum)?(?: of)?|(?:no|not)(?: any)? (?:larger|bigger|wider|longer|heavier|more|over|greater)(?: than)?|nothing (?:larger|bigger|wider|longer|heavier|over)(?: than)?|up to|at most)";
const BELOW = "(?:under|below|less than|smaller than|fewer than|shorter than|lighter than)";
const LEAST = "(?:min(?:imum)?(?: of)?|(?:no|not)(?: any)? (?:fewer|less|smaller|shorter|under|lighter)(?: than)?|nothing (?:smaller|less|under|shorter)(?: than)?|at least)";
const ABOVE = "(?:over|above|more than|larger than|bigger than|wider than|longer than|greater than)";
/** "Max 4 inches", "no fewer than six per pack", "12 oz or bigger". A weight they need at least is an amount, not a size. */
function limits(text: string): Limit[] {
  const typed = clean(plainly(text.slice(0, 2000)).replace(new RegExp(`\\b(?:${NUMBER_WORDS.join("|")})\\b(?=[ -](?:per|to a|in a|inch|ounce|oz|ct|count|pack\\b|pieces?|a pack))`, "g"), (w) => String(NUMBER_WORDS.indexOf(w))))
    // "Six in a pack", "6 a pack"
    .replace(/(\d) (?:in a|a|each) pack\b/g, "$1pack")
    // "At least 6 packs of pita" is how many they need.
    .replace(/\d+(?:pack|piece)s? of\b/g, " ");
  const amounts = /\b\d+ ?(?:packs|pks|pieces|pcs)\b(?! (?:each|per))/.test(plainly(text));
  const found: Limit[] = [];
  const add = (n: string, unit: string, most: boolean, even: boolean) => {
    if (!most && /^(?:lb|kg|g|gal|l|ml|qt)$/.test(unit)) return;
    if (amounts && /^(?:pack|piece)$/.test(unit)) return;
    if (UNITS.some(([, name]) => name === unit) || /^(?:kg|ml|mm|cm)$/.test(unit)) found.push({ n: Number(n), unit, most, even });
  };
  const free = typed.replace(new RegExp(`\\b(?:(${MOST})|(${LEAST})) ${SIZE}`, "g"), (_, most: string | undefined, _least, n: string, unit: string) => {
    add(n, unit, most !== undefined, true);
    return " ";
  });
  for (const m of free.matchAll(new RegExp(`\\b(?:(${BELOW})|${ABOVE}) ${SIZE}`, "g"))) add(m[2] ?? "", m[3] ?? "", m[1] !== undefined, false);
  for (const m of free.matchAll(new RegExp(`\\b${SIZE} (?:(max(?:imum)?|or (?:less|smaller|under|fewer|below)|and (?:under|below|smaller))|min(?:imum)?|or (?:more|bigger|larger|over|up|above)|and (?:up|over|above|bigger|larger))\\b`, "g"))) add(m[1] ?? "", m[2] ?? "", m[3] !== undefined, true);
  return found;
}
/** Every size it prints in that unit is outside the limit. */
const outside = (row: string[], { n, unit, most, even }: Limit) => {
  const sizes = row.flatMap((w) => (/^\d/.test(w) && w.replace(/^[\d.]+/, "") === unit ? [Number.parseFloat(w)] : []));
  return sizes.length > 0 && sizes.every((size) => (even && size === n ? false : most ? size >= n : size <= n));
};

/** One search is checked against many rows. */
let last: (ReturnType<typeof refusals> & { text: string; limits: Limit[] }) | undefined;

/**
 * True when this row must not be shown for this search. `printed` is everything the row shows: name, brand, size, pack, kind.
 * Pass `typing` while they're still typing: "ramen no" may be on its way to "ramen noodles".
 */
export function ruledOut(typed: string, printed: string, typing = false): boolean {
  const text = typing ? typed.replace(/\s+(?:n|no|not|non)$/i, "") : typed;
  if (last?.text !== text) last = { text, ...refusals(text), limits: limits(text) };
  const { refused, wanted, beside } = last;
  if (refused.length === 0 && last.limits.length === 0) return false;
  const row = new Set(prints(printed));
  if (last.limits.some((limit) => outside([...row], limit))) return true;
  if (/\bflavou?red\b/i.test(printed)) row.add("flavored");
  // "No 10 pc" is about "10 to a pack" too. "No 12 packs" isn't about 12 pieces.
  for (const w of [...row]) if (/^\d+pack$/.test(w)) row.add(w.replace("pack", "piece"));
  // "No 22" is about any 22, whatever comes after it.
  const has = (w: string) => row.has(w) || (/^\d+(?:\.\d+)?$/.test(w) && [...row].some((r) => r.startsWith(w) && /^[a-z]/.test(r.slice(w.length))));
  return refused.some((thing, i) => {
    if (!thing.every(has)) return false;
    const named = beside[i] ?? [];
    // "No Coke Zero" isn't about Coke.
    if (named.some((w) => /^(?:zero|diet|lite|light)$/.test(w) && !row.has(w))) return false;
    return named.length === 0 || named.some((w) => row.has(w)) || ![...wanted].some((w) => /^[a-z]/.test(w) && !named.includes(w) && !thing.includes(w) && row.has(w));
  });
}

const MOVED = /\b(?:changed? (?:my|our) minds?|not (?:this|that) (?:one|item)|never ?mind|nvm|forget (?:it|this|that)|something else|(?:a )?different (?:one|item|product|thing)|wrong (?:one|item)|(?:swap|switch|trade|exchange|change) (?:this|it|that)|instead(?! of))\b/;

/**
 * For the question box, before Preview: true when their words turn down the item they tapped, or have moved on to something else without
 * naming it ("actually I want the matcha instead", "not this one"). Then ask "Still asking about ...?". Never use it to hide a row.
 * `name` is the item's own name, `printed` everything its row prints.
 */
export function turnsAway(typed: string, name: string, printed = name): boolean {
  if (ruledOut(typed, printed)) return true;
  if (!MOVED.test(clean(typed.toLowerCase()))) return false;
  // They name it and don't turn it down, so it's still the one they want.
  const said = new Set(words(clean(typed.toLowerCase())));
  const own = words(clean(name.toLowerCase()));
  return own.filter((word) => said.has(word)).length * 2 < own.length || own.length === 0;
}
