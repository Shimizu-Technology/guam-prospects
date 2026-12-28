/**
 * Words with a "no" or a swap in them that say something plainer. Each is rewritten letter for letter in the same places,
 * before anything else reads the line, and only for how it's read. What they typed is never changed.
 */
const blank = (words: string) => " ".repeat(words.length);
const A = String.raw`\p{L}[\p{L}\d'’ -]{1,40}?`;
const AMOUNT = String.raw`(?:\d+\s*(?:x|cases?|cs|ctns?|cans|bottles|packs?|boxes)?\s*(?:of\s+)?)?`;

/** "Swap mango in for the punch", "sub in mango for punch": mango comes, and the punch goes. */
const SWAPPED_IN = [
  new RegExp(String.raw`\b(?:swap|sub|substitute|switch|trade|change|put|bring|throw)(?=\s+(?:the\s+|some\s+)?${AMOUNT}${A}\s+in\s+(?:for|over|instead of|in place of)\s)(\s+${A.replace("\\p{L}", "[\\p{L}\\d]")})(\s+in\s+(?:for|over|instead of|in place of))(?=\s+\S)`, "giu"),
  new RegExp(String.raw`\b(?:swap|sub|substitute|switch|trade|put|bring|throw)\s+in(?=\s)(\s+${A.replace("\\p{L}", "[\\p{L}\\d]")})(\s+(?:for|over|instead of|in place of))(?=\s+(?!me\b|us\b)\S)`, "giu"),
];

/** Asked about, and wanted: "why is there no Treet", "how come no Treet", "you have no Treet?" */
const WHY_NONE = /^(\s*(?:(?:hi|hey|hello|so|ok)\b[\s,!.]*)*)(?:(?:why|how come)(?:\s+(?:is|are|was|were|isn['’]?t|aren['’]?t|do|don['’]?t))?(?:\s+(?:there(?:['’]?s| is| are)?|you(?: guys)?|u|yall))?(?:\s+(?:have|got|carry|sell|show|list))?\s+(?:no|any)(?:\s+more)?)(?=\s+\p{L})(?![^\n]*\b(?:sent|came|delivered|gave)\b)/iu;
const NONE_ASKED = /^(\s*(?:(?:hi|hey|hello|so|ok)\b[\s,!.]*)*)((?:you(?: guys)?|u|yall)\s+(?:(?:have|got)\s+(?:no|none of)|(?:don['’]?t|do not)\s+(?:have|carry|sell)(?:\s+any)?)(?:\s+(?:more|the))?)(?=\s+[^?.;!\n]{2,40}\?\s*$)/iu;

/** What isn't a no to anything of ours. */
const NOT_A_NO = [
  /\b(?:(?:i|we)\s+)?(?:(?:really\s+)?(?:do(?:n['’]?t| not)|never)\s+(?:want|wanna|like|need)(?:\s+to)?|(?:do(?:n['’]?t| not)|never)\s+let\s+(?:us|me)|(?:can['’]?t|cannot|must ?n['’]?t|better not)(?:\s+afford\s+to)?)\s+(?:run(?:ning)?|be(?:ing)?|get)\s+(?:low|short|out)\s+(?:of|on)(?=\s+\S)/giu,
  /(?:\s+fresh)?(?:\s*[,;.–—-]+\s*|\s+)(?:(?:please|pls|and|but)\s+)*(?:do(?:n['’]?t| not))\s+(?:be (?:late|slow)|forget|delay|take (?:too|so) long|make (?:me|us) wait|rush)(?=\s*(?:$|[.!,;\n]))/giu,
  /(?:\s+fresh)?(?:\s*[,;–—-]+\s*|\s+)never\s+(?:been\s+)?frozen(?=\s*(?:$|[.!,;\n]|\b(?:please|pls|thanks)\b))/giu,
];
/** Turned down for now, or left off by hand, and nothing we show. "No milk" by itself could be about what's in it. */
const TIMED = "(?:for now|today|(?:for )?(?:this|next) (?:time|week|month|order|round|trip))";
const FOODS = "(?:(?:french )?fries|milk|bread|buns?|eggs?|fish|shrimp|cheese|butter|flour|cereal|yogurt|candy|cookies|crackers|juice boxes|produce|vegetables|lettuce|tomatoes|onions|potatoes|steaks?|bacon|ham|turkey|seafood)";
const LEFT_OFF = [
  new RegExp(String.raw`(?<=\S)(?:\s*[,;.–—-]+\s*|\s+)(?:but\s+)?(?:no|skip|hold|minus|cancel|leave out|don['’]?t (?:need|want|send))(?: the| any| more)*\s+${FOODS}\s+${TIMED}(?=\s*(?:$|[.!;,\n]))`, "gi"),
  new RegExp(String.raw`(?<=\S)(?:\s*[,;.–—-]+\s*|\s+)(?:but\s+)?(?:skip|cancel|leave out|hold)(?: the| any| more)+\s+${FOODS}(?=\s*(?:$|[.!;,\n]))`, "gi"),
];

const WITH = " and";

/** Other ways to say no to one thing. The first group is the thing, and everything else in the match only says so. */
const NIXED = [
  // "None of that lemonade"
  new RegExp(String.raw`\bnone of (?:that|those|the|your|this)\s+(${A})(?=\s*(?:$|[,;.!)\n]))`, "giu"),
  // "All out of space for lemonade so only Treet"
  new RegExp(String.raw`(?<=^\s*|[,;.!\n]\s*)(?:(?:i|we)(?:['’]?re| are|['’]?m| am)?\s+)?(?:all\s+)?out of (?:space|room) for\s+(?:the\s+|more\s+)?(${A})\s*,?\s+so(?=\s+(?:only|just)\s)`, "giu"),
  // "My other guy brings the lemonade, I need Treet"
  new RegExp(String.raw`(?<=^\s*|[,;.!\n]\s*)(?:my|our|the) other (?:guy|vendor|supplier|distributor|rep|wholesaler) (?:brings|has|does|handles|covers|supplies|delivers|carries)\s+(?:(?:me|us)\s+)?(?:the\s+|my\s+|our\s+)?(${A})(?=\s*[,;.]\s*(?:(?:but|so|just)\s+)*(?:i|we|need|just|only|send|want)\b)`, "giu"),
  // "We ordered lemonade by mistake, wanted Treet"
  new RegExp(String.raw`(?<=^\s*|[,;.!\n]\s*)(?:i|we)\s+(?:ordered|bought|got|asked for|put down|wrote)\s+(?:the\s+)?(${A})\s+(?:by (?:mistake|accident)|accidentally)(?=\s*[,;.]\s*(?:(?:but|and)\s+)?(?:(?:i|we)\s+)?(?:want|need|meant|send)(?:ed)?\s)`, "giu"),
];
/** "Sub Treet for lemonade" has the lemonade go. "Swap Treet for lemonade" has the Treet go. */
const SUB_FOR = new RegExp(String.raw`\b(sub|substitute)(\s+${A})\s+for\s+(?!me\b|us\b|our\b|my\b)(${A})(?=\s*(?:$|[,;.!?\n]))`, "giu");
/** "Last guy sent lemonade, we need Treet not that" */
const SENT_WRONG = new RegExp(String.raw`^(\W*)((?:(?:the|your|my|our)\s+)?(?:last|other)\s+(?:guy|driver|rep|vendor|supplier)\s+(?:sent|brought|delivered|gave)(?:\s+(?:me|us))?(?:\s+the)?)(\s+${A})(?=\s*[,;.]\s*(?:i|we)\s+(?:need|want))([^;.!?\n]*?)(\s*,?\s+not (?:that|those|it))(\W*)$`, "iu");
/** "Not the lemonade ones, those are too big": why not. */
const WHY_NOT = new RegExp(String.raw`(\b(?:not|no|skip)\s+(?:the\s+)?${A})(\s+ones?)?(\s*,\s*(?:those|these|they|it)(?:['’]?re|['’]?s| are| is)\s+(?:(?:way|just|a bit|kinda|a little)\s+)*too\s+\p{L}+)(?=\s*(?:$|[,;.!\n]))`, "giu");
/** "Instead of lemonade what Treet do you recommend" */
const WHAT_INSTEAD = new RegExp(String.raw`^(\W*instead of\s+(?:the\s+)?${A})\s+(?:what|which)(\s+(?!(?:do|does|else|can|could|would|should|is|are|other|you|i|we)\b)${A})(\s+(?:do|would|can|could)\s+(?:you|u)(?: guys)?\s+(?:recommend|suggest|have|got|carry))(?=\s*\??\s*$)`, "iu");
/** "Lemonade - 2, Treet - 0": every line of it is a name, a dash and how many. */
const DASHED = /^\s*(?:\p{L}[\p{L}'’ ]*?\s+[-–—]\s*\d+\s*(?:x|cases?|cs|ctns?|boxes)?\s*(?:[,;\n]\s*|$)){2,}$/iu;
/** "No fewer than six per pack": six at the least, and one of ours comes six to a pack. */
const AT_LEAST = /\b(?:no|not) (?:fewer|less) than (six|eight|twelve|\d+) (?:per|to a|in a|a)[ -]pack\b/gi;
const WORDS_FOR: Record<string, number> = { six: 6, eight: 8, twelve: 12 };

/** "Hi" at the start and "thanks" at the end, in any number. */
const POLITE = "(?:hi|hey|hello|please|pls|plz|thanks|thank you|thx|tnx|ty|ok)";
const POLITE_FIRST = new RegExp(String.raw`^\W*(?:${POLITE}\b[\s,!.]*)+`, "i");
const POLITE_LAST = new RegExp(String.raw`(?:[\s,!.]+${POLITE}\b)+\W*$`, "i");
/** A no said in passing, put plainly. With none in it, the line comes back as it was. */
function inPassing(typed: string): string {
  const plain = typed.replace(POLITE_FIRST, blank).replace(POLITE_LAST, blank);
  let line = plain;
  for (const way of NIXED) line = line.replace(way, (words: string, thing: string) => {
    const at = words.lastIndexOf(thing);
    return "nix ".padStart(at) + thing + (words.length > at + thing.length ? ",".padEnd(words.length - at - thing.length) : "");
  });
  line = line.replace(SUB_FOR, (words, sub: string, thing: string, out: string) => blank(sub) + thing + ",nix ".padStart(words.length - sub.length - thing.length - out.length) + out);
  // "Ordered it by mistake, wanted Treet"
  if (/\b(?:by (?:mistake|accident)|accidentally)\b/i.test(plain)) line = line.replace(/\b(?:wanted|meant)(?=\s+\p{L})/giu, (words) => "want".padEnd(words.length));
  // "Treet (x lemonade)". "Treet (x 2 cases)" is how many.
  line = line.replace(/\s\(x\s+(?=(?!cases?\b|cs\b|ctns?\b)\p{L}[^()]*\))/giu, (words) => ",no ".padStart(words.length));
  line = line.replace(SENT_WRONG, (_, start: string, sent: string, thing: string, rest: string, not: string, end: string) => start + "nix".padEnd(sent.length) + thing + rest + blank(not) + end);
  line = line.replace(WHY_NOT, (_, no: string, ones: string | undefined, why: string) => no + blank(ones ?? "") + blank(why));
  line = line.replace(WHAT_INSTEAD, (words, of: string, thing: string, ask: string) => of + ",".padEnd(words.length - of.length - thing.length - ask.length) + thing + blank(ask));
  if (DASHED.test(line)) line = line.replace(/[-–—](?=\s*\d)/g, " ");
  line = line.replace(AT_LEAST, (words, n: string) => {
    const least = WORDS_FOR[n.toLowerCase()] ?? Number(n);
    return least < 6 ? words : `${least}-pack`.padEnd(words.length);
  });
  return line === plain ? typed : line;
}

export function asAsked(typed: string): string {
  let line = typed;
  for (const way of SWAPPED_IN) line = line.replace(way, (words, thing: string, join: string) => " ".repeat(words.length - thing.length - join.length) + thing + ",nix".padEnd(join.length));
  line = line.replace(WHY_NONE, (words, hi: string) => hi + blank(words.slice(hi.length)));
  line = line.replace(NONE_ASKED, (_, hi: string, none: string) => hi + blank(none));
  for (const way of [...NOT_A_NO, ...LEFT_OFF]) line = line.replace(way, (words) => (/^\s*[,;.]/.test(words) ? words.replace(/^(\s*[,;.])([\s\S]*)$/, (_, stop: string, rest: string) => stop + blank(rest)) : blank(words)));
  line = inPassing(line);
  // "Cleaning supplies" are cleaner.
  line = line.replace(/\bcleaning (?:supplies|supply|products?|stuff|items?|goods)\b/gi, (words) => "cleaner".padEnd(words.length));
  // "Not only Treet but also stew" is both.
  line = line.replace(/\bnot (?:only|just)(\s[^.;!?\n]*?)\s+but(?:\s+(?:also|as well))?(?=\s)/gi, (words, thing: string) => " ".repeat(words.length - thing.length - WITH.length) + thing + WITH);
  // "Stew 3, Treet -": in a list with amounts, a dash with nothing after it is none.
  if (/\d/.test(line) && /[,;\n]/.test(line)) line = line.replace(/(?<=(?:^|[,;\n])\s*\p{L}[\p{L} ]{1,40}) [-–—](?=\s*(?:$|[,;\n]|(?:please|pls|plz|thanks|thank you|thx|tnx|ty)\b))/giu, " 0");
  // "Order for Vienna's Kitchen: 3 cs stew": whose order it is.
  line = line.replace(/^(\W*(?:(?:hi|hey|hello)\b[\s,!.]*)?)((?:(?:this is )?(?:an? |the |my |our )?(?:new )?order (?:for|from)|(?:deliver|ship|bill|invoice|charge|send)(?: it| this)? to|customer|account|acct|store|for|from)\s*:?\s+[^:;,.\n]*?(?:['’]s\b|\b(?:kitchen|store|mart|market|cafe|café|restaurant|hotel|resort|shop|grill|deli|bakery|bar|diner|catering|school|church)\b)[^:;,.\n]*)(?=[:;,.\n])/iu, (_, hi: string, whose: string) => hi + blank(whose));
  // "Need sum Treet n Vienna 4 da weekend"
  line = line.replace(/(?<=\b(?:need|want|get|send|gimme|bring|have)\s+)sum(?=\s+\p{L})/giu, blank).replace(/\s4\s+(?:da|tha|the|my|our|us|me|dis|this)\b/gi, (words) => " for".padEnd(words.length));
  return line;
}

/** "No drinks, just mango": the first and the second, and where each stands. */
export const NO_JUST = new RegExp(String.raw`^(\s*(?:(?:hi|hey|hello|please|pls|ok|so)\b[\s,!.]*)*(?:no|not|skip)\s+(?:(?:the|any|more)\s+)*)(${A})(\s*[,;.–—-]?\s*(?:just|only)\s+(?:the\s+)?)([\p{L}\d][^,;\n]*?)[\s.!]*$`, "iu");
