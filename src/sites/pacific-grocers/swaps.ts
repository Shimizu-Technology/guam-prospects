/**
 * What a line says about one of our items besides asking for it: swapped for another ("fruit punch in lieu of mango",
 * "mango → watermelon"), on their shelf already ("I have mango in stock, need watermelon"), or turned down in a clause of
 * its own ("mango is the one I don't want"). Either way it isn't wanted, so it's read here once, for the picture, the rows,
 * the item they tapped and what each office gets.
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
const ENDS = String.raw`(?=\s*(?:$|[,;.!:\n)(–—-]|\b(?:but|so|and (?!◆)|just|need|want|only|now|then|please|pls|plz|thanks?|thank you|thx|tnx|ty|salamat|hi|send|get|give|bring|add|double|order|i|we|can|could|gonna|\d+)\b))`;
const SOON = "(?:already|still|left|here|in|right now|now|today|yesterday|this week|last week|covered|delivered|handled|ordered|coming|for now|on hand|in stock|(?:out |over |up )?(?:in|on|at) (?:the|our|my) (?:back|shelf|shelves|store|shop|cooler|freezer|pantry|kitchen|warehouse|stockroom|storeroom)|from (?:last|the last) (?:time|week|order|month)|from (?:mon|tues|wednes|thurs|fri|satur)day|to last)";
const MUCH = String.raw`(?:(?:still|already|currently|also|more than|just|like|about)\s+|(?:enough|plenty|lots|tons|loads|a lot|a bunch|too much|too many|a ton|some)(?:\s+of)?\s+)*`;
const HAVE = "(?:have|has|hv|got|carry)";

const way = (pattern: string) => new RegExp(pattern, "dgi");
const PAST = "(?:(?:last|previous|the other) (?:time|week|month|order|year|trip|round|shipment|delivery)|yesterday)";
const NOW = "(?:this (?:time|week|month|order|round|trip|shipment|delivery|one)|today|now)";
/** The first group is the one they're giving up. */
const SWAPS = [
  // "Last time Treet, this time stew", "Treet last time, stew this time"
  way(String.raw`\b(?:on (?:the|my|our) )?${PAST}(?:\s*[:,-])?\s+(?:(?:i|we)\s+(?:got|had|ordered|took|bought|did)\s+|(?:it )?was\s+)?${LIST}(?=\s*(?:[,;.–—-]|\b(?:but|and)\b)*\s*(?:but |and |so )?${NOW}\b[^;.\n]*◆)`),
  way(String.raw`${LIST}\s+${PAST}(?=\s*(?:[,;.–—-]|\b(?:but|and)\b)*\s*[^;.\n]*◆\s+(?:for )?${NOW}\b)`),
  // "Do not include Treet with my stew"
  way(String.raw`\b(?:do(?:n['’]?t| not)|never)\s+(?:include|send|put|bring|add|pack|ship|mix)\s+(?:in\s+)?${LIST}(?=\s+(?:with|in|on|to|into)\s+(?:my|our|the|this|that|his|her|their)\s+(?:order of\s+|\d+\s*(?:cases?|cs|ctns?|cans|bottles|packs?)?\s*(?:of\s+)?)?◆)`),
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
  way(String.raw`\b(?:(?:i['’]?m|we['’]?re|am|are|is)\s+)?(?:(?:all|pretty|still|already)\s+)*(?:good|set|fine|ok|okay|stocked|over-?stocked|covered|loaded|heavy|full)(?: up)? (?:on|with|for)\s+${LIST}(?:\s+${SOON})*${ENDS}`),
  way(String.raw`${LIST}(?:\s*,)?\s+(?:that\s+)?(?:i|we)(?:['’]?ve)?\s+${MUCH}${HAVE}\b(?:\s+${SOON}|\s+(?:enough|plenty|lots|tons|loads|a lot|a bunch|a ton|too much|too many)(?: of)?)*${ENDS}`),
  way(String.raw`${LIST}(?:\s+(?:is|are|was)|['’]s)?\s+(?:(?:still|already|all|just|now|also|pretty|doing|well|sitting)\s+)*(?:stocked(?: up)?|covered|fine|good|ok|okay|full|plenty|set|here|arrived|came|got (?:here|delivered)|delivered|showed up|handled|(?:in|on) (?=stock|the|our|my))(?:\s*(?:${SOON}|in stock|stock|(?:the|our|my) (?:back|shelf|shelves|store|shop|cooler|freezer|pantry|kitchen|warehouse|stockroom|storeroom)))*${ENDS}`),
];
const NOT = String.raw`(?:(?:do|did|would|wo|will|ca|can|could)(?:n['’]?t| not)|cannot|never|no longer)`;
const WISH = "(?:want|need|like|care for|use|order|take|buy)";
const REST = String.raw`(?:\s+(?:it|them|any|anymore|any more|more|again|at all|now|right now|today|yet|either|that|(?:this|for this|on this) (?:time|week|month|order|round|one|run)|for (?:us|me|now|a (?:bit|while))|last (?:time|week|month|order|year)|next (?:time|week|month|order|year)|(?:un)?till? (?:(?:next|the|after) )?(?:[a-z]+|\d+(?:st|nd|rd|th)?)|(?:from|for|says?|said) (?:(?:my|our|the) )?(?:boss|manager|owner|chef|customers|wife|husband)))*`;
/** Where a "no" ends. Tighter than ENDS: with another item straight after it, the "no" could be about either. */
const STOPS = String.raw`(?=\s*(?:$|[,;.!?\n)(–—-]|\b(?:but|so|and(?!\s+(?:the\s+)?◆)|just|send|give|bring|add|double|please|pls|plz|thanks?|thank you|thx|tnx|ty|salamat)\b))`;
/** What says no to the item it follows. */
const SAID_NO = [
  // "Mango is the one I don't want", "mango we don't need", "treet I won't be needing"
  String.raw`(?:(?:is|are|was)\s+|['’]s\s+)?(?:(?:the|an?)\s+)?(?:(?:ones?|thing|item|kind|flavou?r|brand|can|drink)s?\s+)?(?:(?:that|which)\s+)?(?:i|we|they|(?:my|our)\s+\w+)\s+(?:(?:really|definitely|just|also|still|actually)\s+)*${NOT}\s+(?:(?:really|actually|even|ever)\s+)?${WISH}`,
  String.raw`(?:is|are|was|['’]s)(?:n['’]?t|\s+not)\s+(?:(?:the (?:ones?|kind|item)|what)\s+(?:i|we)(?:['’]re| are| am|['’]m)?\s+(?:want|need|meant|mean|after|looking for)|needed|wanted|necessary|required|for (?:us|me)|on (?:the|our|my) list)`,
  String.raw`(?:(?:the|my|our)\s+)?(?:customers?|people|guests?|shoppers?|regulars|patrons|kids|students|crew|staff|folks|they|tourists)(?:\s+(?:here|really|just))*\s+(?:do(?:n['’]?t| not)|did(?:n['’]?t| not)|never|wo(?:n['’]?t)|(?:have |just )?(?:quit|stopped))\s+(?:(?:really|even|ever)\s+)?(?:like|want|buy|buying|drink|drinking|eat|eating|ask for|asking for|go for|care for|touch|pick)`,
  String.raw`not\s+(?:needed|wanted|necessary|required|this time|for (?:us|me))`,
  String.raw`(?:(?:is|are)\s+|['’]s\s+)?(?:an?\s+)?(?:(?:hard|big|definite)\s+)?(?:no(?:[\s-]go| thanks?| thank you| need| longer (?:needed|wanted|required))?(?!\.?\s*\d+(?!\s*(?:cases?|cs|ctns?|boxes|packs?|pallets?)\b))|nope|nah|a pass|unwanted|out of the question)`,
  // "Mango's out for us". "Treet is out" by itself is a shelf to fill.
  String.raw`(?:(?:is|are)\s+|['’]s\s+)?out for (?:us|me)`,
  String.raw`(?:(?:is|are)\s+|['’]s\s+)?(?:off|coming off)\s+(?:the|our|my|this)\s+(?:list|order|table|menu)`,
  String.raw`(?:i|we|you|u)(?:['’]ll|['’]d)?\s+(?:(?:can|could|will|would|should|may|might|want to|like to|rather)\s+)*(?:skip|pass(?: on)?|do without|leave (?:out|off)|cancel|omit|avoid)`,
  String.raw`(?:(?:can|could|should|to)\s+)be\s+(?:skipped|left out|left off|cancel+ed|removed|omitted|taken off|deleted)`,
  String.raw`(?:(?:please|pls|just)\s+)*(?:do(?:n['’]?t| not))\s+(?:send|bring|include|add|order|give|need|want|get|ship|pack)(?:\s+(?:me|us))?`,
  String.raw`(?:(?:did|does|do|is|are|was)(?:n['’]?t| not))\s+(?:sell|selling|move|moving|do|doing)(?: (?:well|great|good|much|any|here|at our store|(?:last|this) (?:time|week|month|year)))*`,
  String.raw`(?:just\s+)?(?:sits?|sitting|(?:is|are)(?:\s+just)?\s+sitting|collects? dust|(?:is|are) collecting dust)(?:\s+(?:there|here|around|(?:on|in) (?:the|our|my) (?:shelf|shelves|store|cooler|back)))?`,
  String.raw`(?:(?:can|could|will|should)\s+wait|(?:nobody|no one|no body)\s+(?:buys?|wants?|likes?|bought|drinks?|eats?|asks? for)|cancel(?:led|ed)?|skip|(?:is|are) cancel+ed)(?! (?:for|until|till|on)\b)`,
  String.raw`(?:ayaw(?: (?:ko|namin))?|(?:hu)?wag)(?: na)?`,
];
/** `sep` is what stands between the item and the "no": "mango, don't want it", "Mango? No." */
const AFTER = [
  // "Treet (skip), stew"
  way(String.raw`${LIST}\s*\(\s*(?:no|none|skip|pass|cancel|omit|hold(?: off)?|leave (?:it )?(?:out|off)|not? (?:needed|wanted|this time|thanks)|don['’]?t (?:want|need|send)(?: it)?|0)\s*\)`),
  way(String.raw`${LIST}(?:\s+ones?(?=\s))?(?<sep>\s*[,?–—-]+\s*|\s+|(?=['’]s\b))(?:${SAID_NO.join("|")})(?!\w)${REST}${STOPS}`)];
/** The same, said first, in a clause with nothing else of ours in it: "I don't want mango. Watermelon please." */
const BEFORE = [
  // "The customers don't like mango", "kids never drink the punch"
  way(String.raw`(?<=^|[,;.!?\n–—-]\s*|\b(?:but|so|and|cause|because|since|hi|hey|hello|please|pls|plz|thanks|thank you|thx|tnx|ty)\s+)(?:(?:the|my|our|these|those|local)\s+)*(?:customers?|people|guests?|shoppers?|regulars|patrons|kids|students|crew|staff|guys|folks|they|tourists|clients?)(?:\s+(?:here|at our store|over here|really|just|still))*\s+(?:do(?:n['’]?t| not)|did(?:n['’]?t| not)|never|wo(?:n['’]?t)|will not|are(?:n['’]?t| not)|(?:have |just )?(?:quit|stopped))\s+(?:(?:really|even|ever)\s+)?(?:like|love|want|buy|buying|bought|drink|drinking|eat|eating|ask for|asking for|going for|go for|care for|touch|pick|need|into)(?:\s+(?:the|any|that|our|your))*\s+${LIST}${REST}${STOPS}`),
  // "We're done with mango", "no need for treet this round", "forget the lemonade"
  way(String.raw`(?<=^|[,;.!?\n–—-]\s*|\b(?:but|so|and|hi|hey|hello)\s+)(?:(?:please|pls|just|and|but|so)\s+)*(?:(?:i|we)(?:['’]?re| are|['’]?m| am|['’]?ll| will)?\s+)?(?:(?:please|pls|really|actually|just|also)\s+)*(?:(?:all\s+)?(?:done|finished|through) with|return(?:ing)?|(?:sending|taking|bringing) back|passing on|pass on|skipping|dropping|cutting|leaving out|(?:nobody|no one)(?: here)? (?:buys?|wants?|likes?|drinks?|eats?|asks? for|touch(?:es)?|picks?|(?:is |['’]s )?(?:buying|asking for|drinking|eating))|not (?:really )?(?:interested in|a (?:big |huge )?fan of|after|looking for|in need of)|(?:have |got )?no (?:need|use|room|call|interest|demand) (?:for|in|of)|no more|(?:said|say) no(?: to)?|(?:no (?:thanks?|thank you)|(?:hard )?pass|nope) (?:on|to|for)|(?:got|get|been|were|was) burned (?:on|by|with)|hold(?:ing)? off(?: on)?|(?:scratch|scrap|drop|lose|nix|ditch|axe|kill|bin|cancel|remove|delete|strike|kick)(?: (?:out|off))?(?!\s+(?:\d|off\b))|forge?t(?: about)?|(?:do(?:n['’]?t| not)|no need to) (?:bother|worry) (?:with|about))\s+(?:(?:any|more|the|that)\s+)*${LIST}${REST}${STOPS}`),
  way(String.raw`\btake\s+(?:the\s+)?${LIST}\s+(?:off|out)(?:\s+(?:the|my|our)\s+(?:list|order))?${STOPS}`),
  way(String.raw`(?<=^|[,;.!?\n–—-]\s*|\b(?:but|so|and|hi|hey|hello)\s+)(?:(?:i|we|please|pls|really|actually|just)\s+)*(?:do(?:n['’]?t| not))\s+(?:(?:really|actually)\s+)?(?:want|need|send|bring|get|include|add|like|give|order|ship)(?:\s+(?:me|us))?(?:\s+(?:any|more|the|that))*\s+${LIST}${REST}${STOPS}`),
  way(String.raw`\b(?:the (?:ones?|thing|item|kind)|what)(?: that)?\s+(?:i|we)\s+(?:do(?:n['’]?t| not))\s+(?:want|need)\s+(?:is|are)\s+${LIST}${STOPS}`),
];
/** "Mango I don't need 2 cases of watermelon": the "no" stands between two, and only they know whose it is. */
const BETWEEN = new RegExp(String.raw`◆\s+(?:(?:is|are)\s+)?(?:(?:the\s+)?ones?\s+)?(?:(?:that|which)\s+)?(?:i|we)\s+${NOT}\s+${WISH}(?:\s+(?!but\b)[\w/]+){0,4}\s+◆`, "i");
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
  for (const { 0: text, index } of shape.matchAll(/◆(?:(?:\s+|-)?◆)*|[^◆]/gu)) {
    at.push(index);
    short += text.startsWith("◆") ? "◆" : text;
  }
  const { spans, unclear } = readShort(short, names);
  const back = (from: number, to: number): [number, number] => [at[from] ?? shape.length, to < at.length ? (at[to] ?? shape.length) : shape.length];
  return { unclear, spans: spans.map(({ thing, all }) => ({ thing: back(...thing), all: back(...all) })) };
}
/** "Need 10 more", "need 5 by Friday": more of what they have. "Need rice" isn't. */
export const ANOTHER = /(?:\b(?:need|want|send|get|give|bring|order|add|take)\s+(?:us\s+|me\s+)?(?:\d+\s*(?:cases?|cs|cans|bags?|boxes|bottles|packs?)?\s*(?:of\s+)?)?|\b\d+\s*(?:cases?|cs|cans|bags?|boxes|bottles|packs?)\s+(?:of\s+)?)(?!(?:\d+|more|another|it|them|those|that|this|the|same|some|please|pls|by|for|before|on|in|to|asap|today|tomorrow|tonight|now|soon|again|extra|last|next|cases?|cs|cans|bottles|packs?|and|or|a|left|here|already|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b)\p{L}{3,}/iu;
function readShort(shape: string, names: number): PassedOver {
  const none: PassedOver = { spans: [], unclear: false };
  // Nothing but names, amounts and commas says nothing more.
  if (!shape.includes("◆") || /^[◆\s,;.\d]*$/.test(shape)) return none;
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
  // "Treet and mango is the one I don't want", "send treet and mango I don't need": one of them, or both?
  let whose = BETWEEN.test(left);
  const alone = (found: RegExpMatchArray) => {
    const several = (found[1]?.match(/◆/g) ?? []).length > 1;
    const before = left.slice(0, found.index).split(/[;.!?\n–—-]|\bbut\b/).pop() ?? "";
    const listed = /◆\s*,\s*$/.test(before);
    const plural = /\bare\b|\b(?:both|them|neither)\b/i.test(found[0]);
    if (!several && !(listed && /[,?–—-]/.test(found.groups?.sep ?? "") && !/\b(?:it|that)\b/i.test(found[0]))) return true;
    if (plural || (several && !/,/.test(found[1] ?? "") && !/\bis\b|\bisn|['’]s\b/i.test(found[0]) && !ASKS.test(before))) return true;
    whose = true;
    return false;
  };
  take(AFTER, alone);
  take(BEFORE);
  const turned = spans.length > 0;
  take(SWAPS);
  // "No more fruit punch for us, switching to watermelon": the no is read, so what's left is only what they want.
  if (spans.length > 0) left = left.replace(/\b(?:switch|chang|mov|go)ing (?:over )?to(?=\s+(?:the\s+|\d+\s+\w+\s+)?◆)/gi, (words) => " ".repeat(words.length));
  const swapped = spans.length;
  const had = left;
  take(HAS, (found) => {
    const start = Math.max(...[",", ";", ".", "!", "?", "\n"].map((mark) => left.lastIndexOf(mark, (found.index ?? 0) - 1))) + 1;
    const end = (found.index ?? 0) + found[0].length;
    // "We don't have any Treet left", "if you're out of Treet, Vienna is fine"
    // "Got burned on potted meat last time. Treet is fine": beside a plain no, that one will do.
    if (turned && /\bis\s+(?:fine|ok|okay)$/i.test(found[0].trim())) return false;
    if (/n['’]?t\s*$|\b(?:not|never|no longer)\s*$/i.test(left.slice(start, found.index)) || (/\b(?:if|or)\b[^.;\n]*$/i.test(left.slice(0, found.index)) && /\b(?:fine|good|ok|okay)\b/i.test(found[0]))) return false;
    return !ASKED.test(left.slice(start, end)) && !/^[^,;.!\n]*\?/.test(left.slice(end));
  });
  if (spans.length > swapped && !left.includes("◆") && swapped === 0) {
    // "We have 5 cases of Treet, need 10 more" is all about the Treet.
    if (ASKS.test(left) && !ANOTHER.test(left)) return none;
  } else if (spans.length > swapped && MORE_OF_IT.test(left)) return { spans, unclear: true };
  if (names < 2) return { spans, unclear: false };
  return { spans, unclear: whose || SWAPPING.test(left) || (!ASKED.test(had) && !/\?\s*$/.test(had) && HAVING.test(left)) };
}
