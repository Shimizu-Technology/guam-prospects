/**
 * What a line says about one of our items besides asking for it: swapped for another ("fruit punch in lieu of mango",
 * "mango → watermelon"), or on their shelf already ("I have mango in stock, need watermelon"). Either way it isn't wanted,
 * so it's read here once, for the picture, the rows, the item they tapped and what each office gets.
 *
 * It reads the line's shape: every letter of our own names is a ◆, so the ways to say it are written once for all of them.
 */
export interface PassedOver {
  /** `thing` is the item, and `all` everything that says so. */
  spans: { thing: [from: number, to: number]; all: [from: number, to: number] }[];
  /** It talks of a swap or of what they have, and we can't tell which item is which. */
  unclear: boolean;
}

const ONE = String.raw`(?:(?:the|my|our|your|any|all|some|of|that|those|this|usual|extra|leftover|more)\s+|\d+\s*(?:cases?|cs|cans|bottles|packs?|ctns?|boxes)\s+|\d+\s+)*◆`;
const LIST = String.raw`(${ONE}(?:\s*,\s*${ONE})*(?:\s*,?\s*(?:and|or|&|n)\s+${ONE})|${ONE})`;
/** Where a thought ends, or the next one starts. */
const ENDS = String.raw`(?=\s*(?:$|[,;.!:\n)(–—-]|\b(?:but|so|and (?!◆)|just|need|want|only|now|then|please|pls|plz|thanks?|thank you|thx|tnx|ty|salamat|hi|send|get|give|bring|order|i|we|can|could|gonna|\d+)\b))`;
const SOON = "(?:already|still|left|here|in|now|today|yesterday|this week|last week|covered|delivered|handled|ordered|coming|for now|on hand|in stock|(?:out |over |up )?(?:in|on|at) (?:the|our|my) (?:back|shelf|shelves|store|shop|cooler|freezer|pantry|kitchen|warehouse|stockroom|storeroom)|from (?:last|the last) (?:time|week|order|month)|from (?:mon|tues|wednes|thurs|fri|satur)day|to last)";
const MUCH = String.raw`(?:(?:still|already|currently|also|more than|just|like|about)\s+|(?:enough|plenty|lots|tons|loads|a lot|a bunch|too much|too many|a ton|some)(?:\s+of)?\s+)*`;
const HAVE = "(?:have|has|hv|got|carry)";

const way = (pattern: string) => new RegExp(pattern, "dgi");
/** The first group is the one they're giving up. */
const SWAPS = [
  way(String.raw`\bin\s?(?:lieu|lue|place)\s+of\s+${LIST}`),
  way(String.raw`\b(?:rather than|(?:in|as)(?: an?)? (?:sub|substitute|substitution|replacement|swap|stand[ -]?in|alternative|exchange) (?:for|to|of))\s+${LIST}`),
  way(String.raw`\b(?:switch|swap|swop|trad|exchang|chang|replac|convert|mov|flip)(?:e|es|ed|ing|ping|ped)?(?:\s+(?:out|over|me|us|it|that|this|(?:my|our|the)(?: \w+)? order|from))*\s+${LIST}(?=\s*(?:order\s+)?(?:for|to|with|into|by|→|-+>|=+>)(?!\w))`),
  way(String.raw`\b(?:sub|substitute)\s+(?:out\s+)?${LIST}(?=\s+(?:with|by)\b)`),
  way(String.raw`\bfrom\s+${LIST}(?=\s+(?:to|over to|into)\s+${ONE})`),
  way(String.raw`${LIST}\s*(?:→|➡\uFE0F?|⇒|-+>|=+>)`),
  way(String.raw`${LIST}\s+(?:is |are |goes |go )?out\b\s*[,;]?\s*(?:and\s+)?(?=${ONE}\s+(?:is |are |goes |go )?in\b)`),
  way(String.raw`\bout with\s+${LIST}(?:\s*[,;]?\s*(?:and\s+)?in with\b)?`),
  way(String.raw`\b(?:(?:to|will|would|should|can|could|that|which)\s+)?(?:replace|replaces|replacing|take the place of|takes the place of)\s+${LIST}(?!\s*(?:with|by|for)\b)`),
  way(String.raw`(?<=◆\s+)over\s+${LIST}`),
  way(String.raw`\b(?:swap|sub|switch|trade|put|bring)\s+in\s+${ONE}\s+(?:for|over)\s+${LIST}`),
  way(String.raw`\bnot\s+${LIST}\s*,?\s*but\b(?!\s+(?:also|not)\b)`),
  way(String.raw`\brather (?:have|get|take|do|see|want)\s+(?:\d+ \w+ )?${ONE}\s+than\s+${LIST}`),
  way(String.raw`\bnot\s+${LIST}(?<=\busual\s+[◆\s-]+)`),
  way(String.raw`${LIST}\s+(?:(?:is|are|was|were|gets?|getting|being|to be)\s+)+(?:replaced|swapped|switched|subbed|changed)(?: out)?\s+(?:by|with|for|to)\b`),
  way(String.raw`\bused to (?:get|buy|order|carry|take|have|stock)\s+${LIST}(?=[^.;\n]*\b(?:now|but)\b)`),
  way(String.raw`\bwhere\s+${LIST}\s+(?:was|were|is|used to be|goes|usually goes|normally goes)\b`),
  // "Drop the mango and send watermelon". "Drop 2 cases" is a delivery.
  way(String.raw`\b(?:drop|ditch|lose|scrap|nix|cut|cancel|scratch)\s+(?!\d|off\b)${LIST}(?=\s*(?:[,;.]|and\b|but\b)?\s*(?:(?:and|then|i|we|just|please)\s+)*(?:need|want|send|get|give|bring|add|order|do|make it)\b[^◆]*◆)`),
  way(String.raw`\b(?:turn|make)\s+${LIST}(?=\s+(?:into|to|an?)\s+(?:\d+\s+\w+\s+)?◆)`),
];
const HAS = [
  // "Treet: have. Vienna: need"
  way(String.raw`${LIST}\s*:\s*(?:have|got|good|ok|okay|full|plenty|enough|stocked|in stock)\b(?:\s+${SOON})*${ENDS}`),
  way(String.raw`\b(?:(?:i|we)(?:['’]?re| are|['’]?m| am)?\s+)?(?:(?:the|our|my)\s+)?(?:(?:shelf|shelves|cooler|freezer|pantry|stockroom)\s+(?:is|are)\s+)?(?:full of|sitting on|loaded with|swimming in|drowning in)\s+${LIST}(?:\s+${SOON})*${ENDS}`),
  way(String.raw`${LIST}\s+(?:i['’]?m|we['’]?re|we are|i am)\s+(?:(?:all|still|pretty)\s+)*(?:fine|good|ok|okay|set|covered|stocked)(?: (?:on|with|for))?(?:\s+${SOON})*${ENDS}`),
  way(String.raw`${LIST}\s+(?:has|have|is|are)(?:n['’]?t| not)(?: yet)? (?:run out|sold out|out|low|short)(?: yet)?${ENDS}`),
  way(String.raw`\b(?:i|we)(?:['’]?ve)?\s+${MUCH}${HAVE}\s+${MUCH}${LIST}(?:\s+${SOON})*${ENDS}`),
  way(String.raw`\b(?:i|we)['’]ve\s+${MUCH}${LIST}(?:\s+${SOON})*${ENDS}`),
  // Without "we", it takes an "already", a "plenty" or a place to say it's theirs. "Got Treet?" is a question.
  way(String.raw`\b(?:still|already)\s+(?:${HAVE}\s+)${MUCH}${LIST}(?:\s+${SOON})*${ENDS}`),
  way(String.raw`\b(?:${HAVE}\s+)?(?:still\s+|already\s+)?(?:enough|plenty|lots|tons|loads|a lot|a bunch|too much|too many)(?:\s+of)?\s+${LIST}(?:\s+${SOON})*${ENDS}`),
  way(String.raw`\b(?:${HAVE}|received|bought|ordered|picked up)\s+${LIST}(?:\s+${SOON})+${ENDS}`),
  way(String.raw`\b(?:(?:i['’]?m|we['’]?re|am|are|is)\s+)?(?:(?:all|pretty|still|already)\s+)*(?:good|set|fine|ok|okay|stocked|covered|loaded|heavy|full)(?: up)? (?:on|with|for)\s+${LIST}(?:\s+${SOON})*${ENDS}`),
  way(String.raw`${LIST}(?:\s*,)?\s+(?:that\s+)?(?:i|we)(?:['’]?ve)?\s+${MUCH}${HAVE}\b(?:\s+${SOON}|\s+(?:enough|plenty|lots)(?: of)?)*${ENDS}`),
  way(String.raw`${LIST}(?:\s+(?:is|are|was)|['’]s)?\s+(?:(?:still|already|all|just|now|also|pretty|doing|well|sitting)\s+)*(?:stocked(?: up)?|covered|fine|good|ok|okay|full|plenty|set|here|arrived|came|got (?:here|delivered)|delivered|showed up|handled|(?:in|on) (?=stock|the|our|my))(?:\s*(?:${SOON}|in stock|stock|(?:the|our|my) (?:back|shelf|shelves|store|shop|cooler|freezer|pantry|kitchen|warehouse|stockroom|storeroom)))*${ENDS}`),
];
/** Asked, and not told: "do you have treet in stock", "is treet still on the shelf?" */
const ASKED = /^\s*(?:(?:hi|hello|hey|so|ok|please|pls|and|good (?:morning|afternoon|evening))\b[\s,!.]*)*(?:do|does|did|can|could|would|will|is|are|have you|has|how|what|when|where|which|who|why|any|got any)\b/i;
/** Something else is asked for besides what they have. */
const ASKS = /\b(?:need|want|send|get|give|bring|order|add|take|deliver|\d+)\b/i;
/** "We have Treet, need 10 more and Vienna": more of which? */
const MORE_OF_IT = new RegExp(String.raw`\b(?:more|another|same|both|it|them|those|that)\b(?!\s*(?:\d+\s*)?(?:cases?|cs|cans|bottles|packs?|of|the|\s)*◆)`, "i");
/** Talk of a swap, or of what they have, that none of the ways above took in. */
const SWAPPING = /\blieu\b|\bin place\b|\b(?:switch|swap|swop|trad(?:e|ing)|exchang|replac|substitut|convert)\w*|\bsub\b|→|➡|⇒|-+>|=+>|◆\s*>+\s*(?=.*◆)|\brather\b|\bused to\b(?=[^.;\n]*◆)|\bno longer\b|\b(?:usually|normally)\b|\bwhere\b[^.;\n]{0,20}◆[◆\s]*(?:was|were|is|goes|used)\b|\bout with\b|(?<=◆\s+)over\b|◆\s+to\s+(?:the\s+|\d+\s+\w+\s+)?◆|\b(?:before|ahead of|above)\s+(?:the\s+)?◆/i;
const HAVING = new RegExp(String.raw`\b(?:i|we)(?:['’]?ve)?\s+(?:\w+\s+){0,2}?(?:have|got)\b[^,;.\n]{0,20}◆|◆\s+(?:i|we)\s+(?:\w+\s+)?(?:have|got)\b|\b(?:already|plenty|enough|stocked|arrived|came in)\b|(?<!\b(?:what ?ever|whichever|which|what|if)(?:['’]?s| is| it['’]?s| are| (?:you|u|ya|yall) (?:have|got))? )\bin stock\b|\bon (?:the|our|my) shel(?:f|ves)\b|\bstill (?:have|got)\b|\breceived\b|◆\s*[:,-]?\s*(?:check\b(?!\s+(?:on|if|for|the|price|avail))|[✓✔✅])|\bnot (?:out|short|low)\b|\bon hand\b|\b(?:got|had|received|bought|ordered|delivery of)\b[^,;.\n]{0,25}◆(?=[^◆]*[,;.][^◆]*\b(?:need|want|send|bring)\b[^◆]*◆)|\bour ◆[◆\s]*(?:is|are)\b`, "i");

/** `shape` is the line with ◆ for each letter of our own names, and `names` how many of our items stand in it. */
export function passedOver(shape: string, names: number): PassedOver {
  // Each name is one ◆ while it's read, however long it is, so a long line takes no longer than its words.
  const at: number[] = [];
  let short = "";
  for (const { 0: text, index } of shape.matchAll(/◆(?:[\s-]*◆)*|[^◆]/gu)) {
    at.push(index);
    short += text.startsWith("◆") ? "◆" : text;
  }
  const { spans, unclear } = readShort(short, names);
  const back = (from: number, to: number): [number, number] => [at[from] ?? shape.length, to < at.length ? (at[to] ?? shape.length) : shape.length];
  return { unclear, spans: spans.map(({ thing, all }) => ({ thing: back(...thing), all: back(...all) })) };
}
/** "Need 10 more", "need 5 by Friday": more of what they have. "Need rice" isn't. */
const ANOTHER = /(?:\b(?:need|want|send|get|give|bring|order|add|take)\s+(?:us\s+|me\s+)?(?:\d+\s*(?:cases?|cs|cans|bags?|boxes|bottles|packs?)?\s*(?:of\s+)?)?|\b\d+\s*(?:cases?|cs|cans|bags?|boxes|bottles|packs?)\s+(?:of\s+)?)(?!(?:\d+|more|another|it|them|those|that|this|the|same|some|please|pls|by|for|before|on|in|to|asap|today|tomorrow|tonight|now|soon|again|extra|last|next|cases?|cs|cans|bottles|packs?|and|or|a|left|here|already|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b)\p{L}{3,}/iu;
function readShort(shape: string, names: number): PassedOver {
  const none: PassedOver = { spans: [], unclear: false };
  if (!shape.includes("◆")) return none;
  const spans: PassedOver["spans"] = [];
  let left = shape;
  const take = (ways: RegExp[], inside: (found: RegExpMatchArray) => boolean = () => true) => {
    for (const each of ways)
      for (const found of left.matchAll(each)) {
        const [all, thing] = found.indices ?? [];
        if (!all || !thing || !inside(found)) continue;
        // "We have enough Treet but need Vienna": the "but" only turns to what they do want.
        const end = all[1] + (/^\s*,?\s*but\b(?!\s+(?:not|no)\b)/i.exec(left.slice(all[1]))?.[0].length ?? 0);
        const from = thing[0] + Math.max(0, shape.slice(...thing).indexOf("◆"));
        spans.push({ thing: [from, thing[1]], all: [all[0], end] });
        left = left.slice(0, all[0]) + " ".repeat(end - all[0]) + left.slice(end);
      }
  };
  take(SWAPS);
  const swapped = spans.length;
  const had = left;
  take(HAS, (found) => {
    const start = Math.max(...[",", ";", ".", "!", "?", "\n"].map((mark) => left.lastIndexOf(mark, (found.index ?? 0) - 1))) + 1;
    const end = (found.index ?? 0) + found[0].length;
    // "We don't have any Treet left", "if you're out of Treet, Vienna is fine"
    if (/n['’]?t\s*$|\b(?:not|never|no longer)\s*$/i.test(left.slice(start, found.index)) || (/\b(?:if|or)\b[^.;\n]*$/i.test(left.slice(0, found.index)) && /\b(?:fine|good|ok|okay)\b/i.test(found[0]))) return false;
    return !ASKED.test(left.slice(start, end)) && !/^[^,;.!\n]*\?/.test(left.slice(end));
  });
  if (spans.length > swapped && !left.includes("◆") && swapped === 0) {
    // "We have 5 cases of Treet, need 10 more" is all about the Treet.
    if (ASKS.test(left) && !ANOTHER.test(left)) return none;
  } else if (spans.length > swapped && MORE_OF_IT.test(left)) return { spans, unclear: true };
  if (names < 2) return { spans, unclear: false };
  return { spans, unclear: SWAPPING.test(left) || (!ASKED.test(had) && !/\?\s*$/.test(had) && HAVING.test(left)) };
}
