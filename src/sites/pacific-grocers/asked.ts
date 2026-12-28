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
  /(?:\s*[,;.–—-]+\s*|\s+)(?:(?:please|pls|and|but)\s+)*(?:do(?:n['’]?t| not))\s+(?:be (?:late|slow)|forget|delay|take (?:too|so) long|make (?:me|us) wait|rush)(?=\s*(?:$|[.!,;\n]))/giu,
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

export function asAsked(typed: string): string {
  let line = typed;
  for (const way of SWAPPED_IN) line = line.replace(way, (words, thing: string, join: string) => " ".repeat(words.length - thing.length - join.length) + thing + ",nix".padEnd(join.length));
  line = line.replace(WHY_NONE, (words, hi: string) => hi + blank(words.slice(hi.length)));
  line = line.replace(NONE_ASKED, (_, hi: string, none: string) => hi + blank(none));
  for (const way of [...NOT_A_NO, ...LEFT_OFF]) line = line.replace(way, (words) => (/^\s*[,;.]/.test(words) ? words.replace(/^(\s*[,;.])([\s\S]*)$/, (_, stop: string, rest: string) => stop + blank(rest)) : blank(words)));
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
