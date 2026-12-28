/**
 * Before anything else reads a search: words that only add weight come off, and a few ways of saying which ones they want are put plainly.
 * It's for matching only. What gets sent is always what they typed.
 */

/** "Rice, absolutely no bacon". None of these is a food, and none changes what's asked. */
const WEIGHT = /(?<=^|[\s,.;:(!])(?:absolutely|definitely|definately|defintely|really|totally|certainly|surely|seriously|honestly|literally|obviously|positively|truly)(?=$|[\s,.;:)!])[ ,]*/gi;

const WHICH = "frozen|fresh|canned|cooked|sliced|whole|ground|red|green|yellow|orange|brown|white|purple|raw|dry|big|small|large|lite|light";
const REWRITES: [RegExp, string][] = [
  [/\b(?:chx|chkn|chix)\b\.?/gi, "chicken"],
  // Slips that spell a word of their own.
  [/(\b(?:no|not|without|except|but) )(?:bans|bens)\b/gi, "$1beans"],
  [/(\b(?:no|not|without|except|but) )con\b(?! carne)/gi, "$1corn"],
  [/(\b(?:no|not|without|except|but) )pesa\b/gi, "$1peas"],
  [/(\b(?:no|not|without|except|but) )peaces?\b/gi, "$1peaches"],
  [/\b(?:grd|grnd)\b\.?(?= \p{L})/giu, "ground"],
  // "Apples x, bananas 2 cs", "no need bananas, apples lang", "cut the bananas, 3 cs apples"
  [/(^|[,;.\n]\s*)([\p{L}][\p{L} '’-]{2,40}?) x(?=\s*[,;.\n])/giu, "$1no $2"],
  [/(^|[,;.\n]\s*|\band )no need(?: of| for)?(?: the| any| po)* (?=(?!(?:to|rush|hurry|worry|now|today|yet|anymore|thanks)\b)\p{L}{3})/giu, "$1no "],
  [/(?<=\p{L}{3}) (?:na )?(?:lang|lng)(?: po)?(?=\s*(?:$|[,;.!\n]))/giu, ""],
  [/(^|[,;.\n]\s*)cut (?:out )?(?:all )?(?:the|my|our) ([\p{L}][\p{L} ]{2,30}?)(?=\s*[,;.\n]\s*(?:(?:just|only|add|send|need|keep|want|give me|i need|we need) )*(?:\d|\p{L}{3}))/giu, "$1no $2"],
  // "2 cs carrots, no frozen, 3 cs celery": the frozen goes with the carrots. "Ground turkey, no whole, 2 cs" is two cases of the turkey.
  [new RegExp(`(\\d+ ?(?:cs|cases?|bx|boxe?s?|bags?|lbs?) (?:of )?[\\p{L}][\\p{L} ]{2,30}), (no|not) (${WHICH})(?=\\s*(?:$|[,;.\\n]))`, "giu"), "$1 $2 $3"],
  [/(?<=\p{L}{3}[^;\n]*\b(?:no|not|without) \p{L}[^,;\n]*), *\d+ ?(?:cs|cases?|bx|boxe?s?)\s*$/iu, ""],
  // "Not normal corn" is "not regular corn".
  [/\b((?:no|not|without|except|minus|skip)(?: the| any| your| for| just)*) (?:normal|ordinary|reg)\b\.?(?= \p{L}{3})/giu, "$1 regular"],
  // "Ham, no canned ham"
  [new RegExp(`(^|[\\n;.]\\s*)([\\p{L}]{3,}), (no|not|without) (?:the |any )?(${WHICH}) \\2\\b`, "giu"), "$1$2, $3 $4 ones"],
  // "Beef, no canned cuts": the canned ones.
  [new RegExp(`\\b(no|not|without) (?:the |any )?(${WHICH}) cuts\\b`, "gi"), "$1 $2 ones"],
  // "Is there no more taro?" asks for it.
  [/^\W*(?:(?:hi|hello|hey|sorry)\W+)*(?:(?:is|are) there |(?:do )?(?:you|u)(?: guys)?(?: don['’]?t)? have |you got |got )?(?:no|any) ?more (?:of )?(?:the |those )?([^,;.\n?]+?)(?: left| in stock| available)?\s*\?+\W*$/iu, "$1"],
  // "Wings without breading and a case of fries"
  [/\b((?:no|without) [^,;:.\n]{3,30}?),? (?:and|&) (?=(?:an?|one|two|three|four|five|six|\d+) (?:cases?|cs|boxe?s?|bags?|sacks?|cans?|lbs?|pounds?)\b)/gi, "$1, plus "],
  // Fish with two words in their names. The reader takes them as one, and the page prints them the way they were typed.
  [/\b(parrot|sword|monk|reef|surgeon|unicorn|goat|rabbit|flying|trigger|squirrel|soldier|needle|butter|file) fish\b/gi, "$1fish"],
  // "Nvm the bacon. 2 cs ham", "forget the bacon"
  [/(^|[\n.;,!]\s*|\b(?:and|but|so|actually|ok|okay) )(?:nvm|nvmd|never ?mind|forget)(?: about)?(?: the| that| my)? (?=(?!it\b|that\b|this\b|to\b|my\b|about\b|i\b)\p{L}{3})/giu, "$1no "],
  // "Canned goods except anything with tomato", "no watermelon this month"
  [/\b(no|not|except(?: for)?|but|minus|without|skip|excluding|besides) (?:anything|everything|any ?things?|things|stuff|items|foods?) (?:with|that (?:has|have|contains?)|containing|made (?:with|from))(?: any| the)? (?=\p{L}{3})/giu, "$1 "],
  [/\b((?:no|without|skip)(?: more| the| any)? (?!(?:need|delivery|rush|order)\b)[^,;:.\n]{3,40}?) (?:this (?:week|month|time|order)|for now|right now|today)(?=\s*(?:$|[\n.;,!]))/gi, "$1"],
  // "Except for corn, all frozen vegetables"
  [/^(\W*(?:(?:hi|hello|hey|please|pls)\W+)*)(?:except(?: for)?|other than|apart from|aside from|besides|excluding) (?:the )?([^,;.\n]+), *((?:i |we )?(?:(?:need|want|send|get|give)(?: me| us)? )?(?:all|any|every)\b[^,;.\n]+)/i, "$1$3 except $2"],
  // "Broccoli but the frozen kind only", "peppers but only the red ones"
  [new RegExp(`(^|[\\n.;,]\\s*)([^,;.\\n]+?),? but (?:only |just )?(?:the |in )?(${WHICH})(?: (?:kinds?|ones?|types?|stuff|sort))? only\\b`, "gi"), "$1$3 $2 only"],
  [new RegExp(`(^|[\\n.;,]\\s*)([^,;.\\n]+?),? but (?:only|just) (?:the |in )?(${WHICH})(?: (?:kinds?|ones?|types?|stuff|sort))?(?=\\s*(?:$|[\\n.;,!]))`, "gi"), "$1$3 $2 only"],
  // "Grapes heck no"
  [/\b(?:heck|hell) no\b/gi, "no"],
  // "Green not needed"
  [/(^|[\n.;,!]\s*|\b(?:and|but) )((?!(?:it|that|this|no|not)\b)[\p{L}][\p{L} '’-]{1,40}?)(?: is| are)? not (?:needed|wanted|required|necessary)(?: (?:today|this time|this week))?(?=\s*(?:$|[\n.;,!]))/giu, "$1no $2"],
];

/** "Peppers red/yellow/orange": the slashes stand between the kinds, and only colors do that. */
const HUES = /\b(red|green|yellow|orange|purple|white|brown)\s*\/\s*(?=(?:red|green|yellow|orange|purple|white|brown)\b)/gi;

/** Why they don't want it isn't part of what they want: "no pears, our customers hate them", "make that 15 lb, we have plenty of the 50". */
const WHO = "(?:(?:our|my|the|some|most|all) )?(?:(?:customers?|kids?|children|people|guests?|staff|chefs?|boss|cooks?|crew|wife|husband|family|students|residents|everyone|everybody|nobody|no one|they|we|i) )";
const THEM = "(?: (?:it|them|those|that|these|the (?:taste|smell|price)))?";
const REASONS = [
  new RegExp(`[,;.–-]+\\s*(?:(?:because|cuz|coz|since|as|but) )?${WHO}(?:(?:all|just|really|always|never) )*(?:hates?|(?:don['’]?t|doesn['’]?t|won['’]?t|didn['’]?t) (?:like|want|eat|touch|buy|order)|(?:eats?|buys?|touch(?:es)?|orders?|likes?)|can['’]?t stand|complain(?:s|ed)?(?: about)?|(?:is|are) (?:picky|tired of|sick of))${THEM}(?=\\s*(?:$|[,;.!\\n]))`, "gi"),
  /[,;.–-]+\s*(?:(?:because|cuz|coz|since|as) )?(?:we|i)(?:['’]ve)? (?:still )?(?:have|got|have got) (?:plenty|enough|lots|loads|tons|too (?:much|many)|extra|some)(?: left| already| still)*(?: of (?:it|them|those|that|these|the \d+(?: ?(?:lbs?|cts?|packs?|oz))?s?))?(?: left| already| in (?:stock|back|the (?:back|freezer|walk-?in)))*(?=\s*(?:$|[,;.!\n]))/gi,
  /[,;.–-]+\s*(?:(?:because|cuz|coz|since|as) )?(?:it|they|those|these|that)(?:['’]s|['’]re| is| are| was| were| go| goes| went| get| gets| got| spoil| spoils)? ?(?:(?:way|always|just|so) )*(?:too (?:expensive|sweet|salty|spicy|messy|big|small|soft|slow|much)|bad|rotten|mushy|bruised|nasty|gross|spoils?|too fast|fast|bad fast|bad too fast)(?=\s*(?:$|[,;.!\n]))/gi,
];
const NUMBERS: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", twelve: "12", fifteen: "15", twenty: "20", "twenty four": "24", "twenty-four": "24", forty: "40", fifty: "50", ninety: "90", sixteen: "16", "thirty six": "36", "thirty-six": "36", "forty six": "46", "forty-six": "46" };
/** "Eight pack only" is "8 pack only". Only in front of a pack or a weight: "one is fine" isn't a size. */
const COUNTED = new RegExp(`\\b(${Object.keys(NUMBERS).sort((a, b) => b.length - a.length).join("|")})[ -](?=(?:packs?|pks?|counts?|cts?|lbs?|pounds?|oz|ounces?|gallons?|gals?|inch(?:es)?)\\b)`, "gi");
/** "Bananas 40 lb, make that 20 lb": the last amount is the one they want. */
const CHANGED = /(?:(?<=\p{L})[ ,:]*\d+ ?(?:lbs?|pounds?|cs|cases?|cts?|gal(?:lons?)?|oz)\b)?[\s,;.–-]*\b(?:actually |wait |no )?make (?:that|it) (?=\d+ ?(?:lbs?|pounds?|cs|cases?|cts?|gal(?:lons?)?|oz)\b)/giu;

export function tidy(typedNow: string): string {
  const counted = typedNow.replace(COUNTED, (_, n: string) => `${NUMBERS[n.toLowerCase()]!} `).replace(CHANGED, " ");
  const why = REASONS.reduce((text, reason) => text.replace(reason, ""), counted);
  const typed = /\p{L}{3}/u.test(why) ? why.trim() : counted;
  const light = typed.replace(WEIGHT, "");
  const said = /\p{L}{2}/u.test(light) ? light : typed;
  return REWRITES.reduce((text, [from, to]) => text.replace(from, to), said.replace(HUES, "$1, "));
}

/** Rows that print two versions, and the words for one of them. A no to one, or "only" the other, can't be settled from here. */
const VERSIONS: { id: string; food: string; one: string }[] = [
  { id: "luncheon-meat-lite-or-25-less-salt", food: "spam|luncheon(?: meats?)?|lunch ?meats?", one: "lite|light|lights|(?:25 ?%? )?(?:less|low(?:er)?|reduced)[ -](?:salt|sodium)" },
  { id: "popcorn-lite-butter", food: "pop ?corn", one: "natural(?: lite| light)?|(?:lite |light )?butter(?:ed|y)?" },
  { id: "pullman-ham-cooked", food: "(?:pullman )?hams?", one: "cans?|canned|tins?|logs?" },
  { id: "mini-corn-on-the-cob", food: "(?:mini )?corn(?: on the)? cobs?|corn on (?:the )?cob|mini corn", one: "(?:12|24)[ -]?(?:cts?|counts?|packs?|pks?)" },
  { id: "fruit-snacks-individual-packs", food: "(?:individual )?fruit snacks?(?: individual packs)?", one: "(?:36|40)[ -]?(?:cts?|counts?|packs?|pks?)" },
  { id: "soup-bowls-ready-to-eat-variety-pack", food: "soup(?:s| bowls?)?", one: "(?:7\\.5|15\\.5)[ -]?(?:oz|ounces?)|(?:8|12)[ -]?(?:cts?|counts?|packs?|pks?)" },
];
export const versionsOf = (id: string) => VERSIONS.some((one) => one.id === id);
const NO = "(?:but )?(?:no|not|non|without|w\\/o|skip|minus|never)(?: the| in| any| a)*[ -]";
const END = "(?: (?:ones?|kinds?|versions?|types?|please|pls|thanks))*(?=\\s*(?:$|[\\n.;,!?]|\\band\\b))";
const EITHER = VERSIONS.map(({ id, food, one }) => ({
  id,
  said: [
    new RegExp(`\\b(${food})\\b((?: (?:${one}))?),? *${NO}(?:${one})${END}`, "i"),
    new RegExp(`\\b${NO}(?:${one}) (${food})${END}`, "i"),
    new RegExp(`\\b(${food}),? (?:in )?(?:the )?(?:${one})(?: ones?)? only${END}`, "i"),
    new RegExp(`\\bonly (?:the )?(?:${one}) (${food})${END}`, "i"),
    new RegExp(`\\b(?:${one}) (${food}) only${END}`, "i"),
    new RegExp(`\\b(${food}),? only (?:the |in )?(?:${one})${END}`, "i"),
  ],
}));

/** "Spam not lite": the row that prints both, what they called it, and the rest of the search without it. */
export function versionOf(text: string): { id: string; called: string; rest: string } | null {
  for (const { id, said } of EITHER) {
    for (const way of said) {
      const found = way.exec(text);
      if (found) return { id, called: found[1]!, rest: `${text.slice(0, found.index)} ${text.slice(found.index + found[0].length)}`.replace(/^[\s,.;]+|[\s,;]+$/g, "") };
    }
  }
  return null;
}

export const GROUP = "fruits?|vegetables?|veggies|veg|meats?|seafoods?|snacks?|pastas?|starches|grains?|canned (?:goods|foods?|stuff)|produce|poultry";
/** "No bananas thanks. What other fruits?", "other fruits besides apples": the kind they ask about, and what it's other than. */
export function otherThan(text: string): { kind: string; not: string } | null {
  const after = new RegExp(`^\\W*(?:(?:hi|hello|hey|please|pls)\\W+)*(?:no|not|skip|without)(?: the| any| more)* ([^.;\\n?!,]+?)(?:,? *(?:please|pls|thanks|thank you|thx|tnx))*\\s*[.,;!?\\n-]+\\s*(?:(?:but|and|so) )?(?:(?:what|which|any|got any|got|do (?:you|u) have(?: any)?|have any|show me(?: the)?|what are the|what about) )*(?:the )?other (${GROUP})(?: (?:do|does|can|have|are|is|you|u|got|there|please|pls|thanks|then|carry|sell))*\\W*$`, "i").exec(text);
  if (after) return { not: after[1]!, kind: after[2]! };
  const before = new RegExp(`^\\W*(?:(?:what|which|any|got any|do (?:you|u) have(?: any)?|have any|show me(?: the)?|what about|need|want) )*(?:the )?other (${GROUP}) (?:(?:do (?:you|u) have|(?:are|is) there|(?:you|u) (?:have|got)) )?(?:besides|except(?: for)?|other than|apart from|than|but not|not) (?:the )?([^.;\\n?!]+?)(?: (?:do (?:you|u) have|please|pls|thanks))*\\W*$`, "i").exec(text);
  return before ? { kind: before[1]!, not: before[2]! } : null;
}

/**
 * "Apples, no pears, oranges": one food after the no is wanted. "Apples, no pears, oranges and grapes" can be read two ways.
 * With an amount, "also" or "plus" it's never in doubt, and "no pears, oranges or grapes" is no to all three.
 */
export function afterNo(text: string): { head: string; no: string; rest: string; items: string[] } | null {
  const found = /^(?:([^;\n]*?\p{L}[^;\n]*?)[ ,]+)?((?:but |and )?(?:no|not|without|skip|minus|w\/o) (?:the |any |more )?[^,;:.\n!?]+?), *(?:and )?([^;:.\n!?\d]+?)[\s.!]*$/iu.exec(text);
  if (!found || /\b(?:no|not|without|skip|minus|except|only|just|but)\b/i.test(`${found[1] ?? ""} ${found[3]!}`) || /\b(?:or|nor|also|plus|please|pls|thanks|then|need|want|send|give|add|get|with|for|is|are|was|were|it|they|we|i|you|one|two|three|four|five|six|ten|dozen|half|each|cases?|boxe?s?|bags?|today|tomorrow|asap)\b/i.test(found[3]!)) return null;
  const items = found[3]!.split(/\s*,\s*(?:and )?|\s+(?:and|&|n)\s+|\s*[/+]\s*/i).filter(Boolean);
  return items.length === 0 || items.some((it) => it.split(" ").length > 4) ? null : { head: found[1] ?? "", no: found[2]!, rest: found[3]!, items };
}

/** The names the page prints, put back the way they were typed, and with the cut in front: "sliced ham", "Gardetto party mix". */
export function asTyped(name: string, typed: string, isTalk: (word: string) => boolean): string {
  const fish = /^(\p{L}+)fish$/iu.exec(name);
  if (fish && new RegExp(`\\b${fish[1]!} fish\\b`, "i").test(typed)) return `${fish[1]!} fish`;
  const cut = /^(\p{L}+) (sliced|diced|shredded|chopped|cubed|crushed|smoked|grated|peeled|boneless)$/iu.exec(name);
  if (cut) return `${cut[2]!} ${cut[1]!}`;
  // "Mix" by itself says nothing. The words in front of it are its name.
  if (!/^(?:mix|bars?|chips?|snacks?|bites|sticks?|rolls?|cups?|balls?)$/i.test(name)) return name;
  const before = new RegExp(`((?:[\\p{L}'’&-]+ ){1,3})${name}\\b`, "iu").exec(typed)?.[1]?.trim().split(" ") ?? [];
  while (before.some(isTalk)) before.shift();
  return [...before, name].join(" ");
}
