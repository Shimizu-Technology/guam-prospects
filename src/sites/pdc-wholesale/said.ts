/**
 * What a buyer types around the names of things: a PO number, who's asking, "cancel the oxtail keep the tripe", "frozen only: mango, peas".
 * Nothing here knows the list. It finds the pieces, and find.ts decides what they are.
 */

/** "PO 5521", "P.O.# 881", "invoice 4471", "order #5521", "acct 20031". Not "order 300 lbs rice" or "po 5 cs eggs". */
const OF_THEIRS = "(?:p\\.? ?o\\.?(?: box)?|purchase order|invoice|inv\\.?|acc(?:oun)?t\\.?|a\\/c|confirmation|customer|cust\\.?|ref(?:erence)?\\.?|ticket)";
const NUMBER_SIGN = "(?:#|no\\.? ?#?|num(?:ber)?\\.? ?#?)";
const AMOUNT_NEXT = "(?![\\w/-]| ?(?:cs|cases?|lbs?|pounds?|bx|box(?:es)?|bags?|kgs?|oz|ct|pcs?|sacks?|pallets?|dozen)\\b)";
const REF = new RegExp(
  `[\\s,;(-]*(?<![a-z\\d])(?:(?:our|my|the|for|under|on|re|per|please|use)[\\s:]+)*(?:${OF_THEIRS}(?: ?${NUMBER_SIGN})?(?: is)?[\\s:-]*(?:[a-z]{1,4}-?)?\\d{3,}|(?:${OF_THEIRS}|order) ?${NUMBER_SIGN}(?: is)?[\\s:]*(?:[a-z]{1,4}-?)?\\d+)(?:-\\d+)?[a-z]?${AMOUNT_NEXT}\\)?[\\s,;:.\\u2013\\u2014-]*`,
  "gi",
);
export const refs = (text: string) => [...text.matchAll(REF)].map((found) => [found.index, found.index + found[0].length] as const);

/** "Mosa's - 4 cs ribeye": the name in front of the dash is who it's for. */
const WHO = /^\s*(?:(?:hi|hello|hey|h[aå]fa adai|for|from|this is)[\s,]+)*([A-Z][\w'’&.]*(?: [\w'’&.]+){0,4})\s*(?:\s[-–—]+\s*|[-–—]\s+)(?=\d|an? )/;
/** "Its ana from the hilton. 5 cs pineapple": who's writing, up to the first stop. */
export const FROM_WHOM = /^\W*(?:(?:hi|hello|hey)[\s,!]+)?(?:this is|it['’]?s|i['’]?m) [a-z]+ (?:here )?(?:from|at|with|of) (?:the )?[a-z][a-z'’& ]{1,30}?[.,:;!]\s*(?=\d|an? |need|we need|can|please)/i;
export const whoFor = (text: string) => WHO.exec(text);

/** An amount, a date or a number is never a thing they asked for: "4 cs now", "2 cs by Friday", "po 5521". */
const NOT_GOODS =
  /\b(?:\d[\d./x-]*|an?|one|two|three|four|five|six|seven|eight|nine|ten|dozen|half|cs|cases?|bx|box(?:es)?|bags?|sacks?|lbs?|pounds?|kgs?|kilos?|oz|ct|pcs?|pieces?|packs?|pallets?|each|ea|qty|quantity|of|more|now|right|today|tonight|tomorrow|tmrw|asap|soon|later|please|pls|thanks?|thx|by|on|for|at|before|after|until|till?|the|this|next|week|month|morning|afternoon|noon|am|pm|(?:mon|tues?|wed(?:nes)?|thur?s?|fri|sat(?:ur)?|sun)(?:day)?s?|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|p\.? ?o\.?|order|invoice|account|acct|number|no|send|need|want|us|me|and|only|instead|total)\b/gi;
export const onlyNumbers = (said: string) => !/[a-z]{3}/i.test(said.replace(NOT_GOODS, " "));

/** "Shrimp 21/25 5 cs or 16/20 if out": either size will do. */
export const OR_SIZE = /(\d+\/\d+)(?: (?:x ?)?\d+ ?(?:cases?|cs|bx|boxes|bags?|lbs?))?,? or (?:the )?(\d+\/\d+)(?:,? if (?:(?:you|u|it|they|those|that)(?:['\u2019]?(?:re|s)| are| is)? )?(?:all )?(?:out|sold out|none|not (?:available|in|there)|unavailable|no stock)(?: of (?:it|them|stock|those))?)?/gi;
/** "No 50 lb calrose, just 15 lb": the size they don't want, the thing, and the size they do. */
const A_SIZE = "\\d+(?:\\.\\d+)?(?:\\/\\d+| ?-?(?:#|lbs?|pounds?|oz|ounces?|ct|count|kgs?|gal|gallons?|ml|l))";
export const OTHER_SIZE = new RegExp(`^\\s*(?:(?:please|pls) )?(?:no|not|skip|cancel|forget|hold|instead of|(?:don['’]?t|do not) (?:want|need|send|include|give me|bring))(?: the| any)? (${A_SIZE}) (?:bags? (?:of )?)?([a-z][a-z ]*?)[\\s,.;]+(?:(?:but|and) )?(?:just|only|(?:i |we )?(?:need|want)|send|get|give me)(?: the| need| want| send| just| only| me| us| a)* (${A_SIZE})(?: ones?| size| bags?)?[\\s.!]*$`, "i");
/** "Vanilla, chocolate and neapolitan ice cream": what's before the kinds, the kinds, and the last one with its name. */
export const EACH_KIND = /^(\W*(?:(?:hi|hello|hey|can|could|you|u|i|we|get|need|want|send|quote|me|us|please|pls|do|have|a|an|\d+|cases?|cs|box|boxes|bag|bags|each|of)[\s,]+)*)([a-z]+(?:, ?[a-z]+)*)(?:,? (?:and|&) |, ?)([a-z]+(?: [a-z]+){1,2})(?=\s*(?:$|[.?!]))/i;
/** "Tim Tam dark, original, white": what's before the thing, the thing with its first kind, and the other kinds. */
export const EACH_AFTER = /^(\W*(?:(?:hi|hello|hey|can|could|you|u|i|we|get|need|want|send|quote|me|us|please|pls|do|have|a|an|\d+|cases?|cs|box|boxes|bag|bags|each|of)[\s,]+)*)([a-z]+(?: [a-z]+){0,2}) ([a-z]+)((?:, ?(?!and |or )[a-z]+)*(?:,? (?:and|&|or) |, ?)[a-z]+)(?=\s*(?:$|[.?!]))/i;
/** "Not Korean", "nothing from Japan": where it's from, which the list hardly ever prints. US and New Zealand are read apart. */
const NATION = "(?:korean?|japan(?:ese)?|chinese|china|filipino|pinoy|philippines?|thai(?:land)?|vietnam(?:ese)?|taiwan(?:ese)?|india|mexican|mexico|australian?|aussie|canad(?:a|ian)|brazil(?:ian)?|indonesian?|malaysian?|asian?|european?|foreign|imported|domestic|local)";
export const NOT_FROM = new RegExp(`\\b(?:no|not|non|without|w\\/o|never|nothing|none|(?:any(?:thing)?|everything|all) but|except|other than|avoid|(?:is|are|do|does)n['\u2019]?t(?: want)?|(?:do not|dont|don['\u2019]?t) (?:want|need|send|like))[ -](?:(?:anything|any|the|ones?|stuff|things?|made|product|of|in|from|a) )*${NATION}(?=[\\s.!?)]*$|\\s*[,;.!?)\\n]|[ -](?:ones?|kinds?|types?|brands?|made|products?|stuff|items?|origin|please|pls|thanks?|and|or|nor|if|for|but|chips?|snacks?|cand(?:y|ies)|cookies|ice cream|drinks?|beef|pork|chicken|meat|fish|seafood|fruit|produce|vegetables|rice)\\b)`, "i");
/** "Fish, not the ones with head": the ones that have it are what they don't want. */
export const ONES_WITH = /\b(?:not|no|without|except|skip)(?: the| any| those)?(?: (?:ones?|kinds?|types?|sorts?|stuff))?(?: (?:with|w\/|that (?:have|has|come with)|having))(?: the| an?| any)? (?=[a-z]{3})/gi;
/** "Corn, not on the cob". */
export const ON_THE_COB = /\b(?:not|no|never)(?: the| any)?(?: (?:ones?|kind|type))? (?:on|in) the (?=cobs?\b)/gi;

/* ---- One kind, for every line ---- */

const JUST = "(?:only|just|(?:(?:all|both|everything)(?: of (?:it|them))?(?: (?:of them|are|is|in|as|only))*(?: (?:must|has to|have to|should|needs? to) be)?)|strictly|exclusively|must (?:all )?be|has to be|have to be)";
const MANNER = "(?:please|pls|plz|thanks?|thank you|ok|okay)";
/** "Frozen only: mango, peas", "only boneless pork butt and thighs", "chuck roll, flank steak, US only". What's asked, and the lines it's about. */
export function onlyKind(text: string, kinds: string): { kind: string; rest: string; clear: boolean } | undefined {
  const many = `${kinds}(?:(?: and | |, ?|\\/)${kinds}){0,2}`;
  const front = new RegExp(`^\\s*(?:(?:hi|hello|hey|need|want|we need|i need|send|get|give me|please|pls)[\\s,]+)*(?:${JUST} (?:the )?(${many})(?: (?:only|ones?|stuff|items?|please))*\\s*[:,\\u2013\\u2014-]?|(${many})(?: (?:ones?|stuff|items?))? ${JUST}(?: (?:please|pls))?\\s*[:,\\u2013\\u2014-]?|(${many})(?: (?:ones?|stuff|items?))?\\s*:)\\s+(?=\\S)`, "i").exec(text);
  if (front) return { kind: front[1] ?? front[2] ?? front[3] ?? "", rest: text.slice(front[0].length), clear: true };
  const end = new RegExp(`(?<!\\b(?:no|not|without|except|never))[\\s,.;(\\u2013\\u2014-]+(?:(?:and|but|please|pls|from|it|they|them|has|have|to|be) )*(?:${JUST} (?:the )?(${many})(?: (?:only|ones?|please|pls))*|(${many})(?: (?:ones?|stuff|items?|please|pls))* (?:only|strictly|exclusively)|(?<=\\()(${many}))\\)?(?:[\\s,.!]+${MANNER})*[\\s.!]*$`, "i").exec(text);
  return end && end.index > 0 ? { kind: end[1] ?? end[2] ?? end[3] ?? "", rest: text.slice(0, end.index), clear: /^\s*[,.;(–—-]/.test(end[0]) } : undefined;
}

/** "No pork: ribs, ground, belly": it's off every line under it. Not "no: ribs, ground", which is a list of what they don't want. */
const NO_FOR_ALL = /^\s*(?:(?:hi|hello|hey|please|pls)[\s,]+)*(?:absolutely |definitely )?(?:no|not|without|skip(?: the)?|hold the)\s+((?!(?:these|the following|list|items?|need)\b)[a-z][a-z'’-]*(?: [a-z][a-z'’-]*){0,2})(?: (?:please|pls|for (?:any|all)(?: of (?:it|these|them))?))?\s*(?::|\s[-–—]\s)\s*(?=[a-z\d])/i;
/** "Chuck roll, flank steak, no NZ": after a comma, it’s about both, the same as it is in front. */
const NOT_FROM_LAST = /^(.*[a-z\d)]\s*[,.;–—-]\s*)(?:(?:and|but|please|pls) )*(?:no|not|nothing|none)(?: from)?(?: the)? (u\.?s\.?a?\.?|american|n\.?z\.?|new zealand|boneless|bone[- ]in)(?: ones?| beef)?(?:[\s,]+(?:please|pls|thanks?))*[\s.!]*$/i;
/** "Ribs, ground, belly, no pork" */
const NO_MEAT_LAST = /^(.*[a-z\d)])[\s,.;–—-]+(?:(?:and|but|please|pls) )*(?:no|not|without) (pork|beef|chicken|turkey|lamb)(?:[\s,]+(?:please|pls|thanks?|at all))*[\s.!]*$/i;
/** "No pork ground, thighs, ribs": every one of them is only a cut, so the pork is off them all. */
const CUT_OF = "(?:ribs?|spareribs|ground|belly|loins?|chops?|feet|liver|thighs?|wings?|breasts?|shoulder|butt|shanks?|steaks?|legs?|hocks?|neck ?bones?|stew(?: meat)?)";
const NO_MEAT_CUTS = new RegExp(`^\\s*(?:no|not|without) (pork|beef|chicken|turkey|lamb)[\\s,]+(${CUT_OF}(?:\\s*(?:,|\\band\\b|\\bor\\b)+\\s*${CUT_OF}){2,})[\\s.!]*$`, "i");
export function noForAll(text: string): { no: string; rest: string } | undefined {
  const first = NO_FOR_ALL.exec(text);
  if (first) return { no: first[1] ?? "", rest: text.slice(first[0].length) };
  const same = NO_MEAT_CUTS.exec(text);
  if (same) return { no: same[1] ?? "", rest: same[2] ?? "" };
  const last = NO_MEAT_LAST.exec(text) ?? NOT_FROM_LAST.exec(text);
  return last ? { no: last[2] ?? "", rest: last[1] ?? "" } : undefined;
}

/* ---- "Cancel the oxtail keep the tripe" ---- */

const LET_GO =
  "(?:(?:please|pls|can you|could you) )?(?:(?:(?:cancel|drop|lose|nix|scratch|skip|ditch|remove|hold(?: off)?(?: on)?|pass on|forget(?: about)?|(?<![\\d.])86(?= (?:the|all) ))(?: (?:the|all the|all|my|our|any))?)|(?:no,? )?(?:thanks?|thank you)(?: but)? (?:no )?(?:on|to|for) (?:the )?|no thanks? (?:on|to|for)(?: the)?|(?:(?:i|we)(?:['\\u2019]?m|['\\u2019]?re| am| are)? )?(?:really )?not (?:really )?(?:an? |the )?(?:big |huge )*fans? of(?: the)?|(?:(?:i|we)(?:['\\u2019]?m|['\\u2019]?re| am| are)? )?(?:still )?(?:all )?(?:good|set|fine|stocked(?: up)?|loaded(?: up)?|covered) (?:on|with|for)(?: the)?)";
const KEEP = "(?:(?:keep|double(?: up on)?|triple|send|need|want|get|give (?:me|us)|add|bring|just|only)(?: (?:me|us))?(?: (?:the|just|only|some))*)";
/** One of the two has to be said this way before any of it is read like that. */
const STARTS = new RegExp(`(?:^|[\\s,.;:!-]+)(?:(?:so|but|and|then|or) )*(?=(?:${LET_GO}|(?:keep|double|triple|just|only)(?: the)?) [a-z\\d])|[\\s,.;:!-]+(?:and|but|so|then) (?=(?:send|need|get|give|bring|add) )`, "gi");
const A_NAME = /^[a-z][a-z'\u2019&-]*(?: (?!(?:and|or|but|no|not|the|we|i|you|it|until|order|deliver\w*)\b)[a-z][a-z'\u2019&-]*){0,3}$/i;
const NOT_A_NAME = /\b(?:no|not|without|need|want|send|give|get|have|only|just|but|we|i|you|it|they|them|this|that|those|these|one|order|delivery|everything|all|rest|off|out|back|phone|line|both)\b/i;
const WHEN_BACK = /,? (?:(?:until|till|til|for|after) [^,]*|(?:for )?(?:now|today|this (?:week|time|order|month))|please|pls|thanks?|right now|at the moment)$/i;
const PUT_OFF = /^([a-z].*?),? (?:not (?:until|till|til|before) .+|can wait(?: .*)?|(later(?: on)?|next (?:week|month|year|time|order)|(?:some )?(?:other|another) (?:time|day)))(?: please| pls| thanks?)?$/i;
const ONLY_THEM = /^(?:(?:(?:i|we)(?:['’]?(?:re|m|ve|ll))?|are|am|have|got|all|still|really|so|but|and|just|please|pls|then|hi|hello|hey|for (?:now|today)|thanks?)(?:\s+|$))+$/i;
/** What they let go of and what they keep, when every piece of it says which. */
export function letGo(text: string): { wanted: string; names: string[]; sure: boolean } | undefined {
  const pieces = text.replace(STARTS, "\n").split(/[\n;]+|[.!?]+(?:\s+|$)/).map((piece) => piece.trim().replace(/^[\s,-]+|[\s,-]+$/g, "")).filter((piece) => /[a-z\d]/i.test(piece) && !ONLY_THEM.test(piece));
  const names: string[] = [];
  const wanted: string[] = [];
  const no = new RegExp(`^${LET_GO} `, "i");
  const yes = new RegExp(`^${KEEP} `, "i");
  for (const piece of pieces) {
    if (no.test(piece)) {
      const [said = "", ...more] = piece.replace(no, "").replace(/^(?:last|this|next) (?:week|month|time)['’]?s? /i, "").split(/,\s*/);
      const dropped = said.replace(WHEN_BACK, "").split(/\s+(?:and|or|&)\s+/i).map((name) => name.trim());
      if (!dropped.every((name) => A_NAME.test(name) && !NOT_A_NAME.test(name))) return undefined;
      // "Cancel the oxtail, tripe 2 cs": the tripe has its own amount.
      if (more.some((one) => !/^\d|\d+ ?(?:cs|cases?|lbs?|bx|boxes|bags?)(?: (?:right )?now)?$/i.test(yes.test(one) ? "1" : one))) return undefined;
      names.push(...dropped);
      wanted.push(...more.map((one) => one.replace(yes, "").replace(/,? (?:right )?now$| instead\b/gi, "")));
    } else for (const one of piece.split(/,\s*/)) {
      const [, name = "", soon] = PUT_OFF.exec(one) ?? [];
      // "2 cs ribeye, brisket next week" may be two deliveries. "Brisket next week, ribeye now" isn't.
      if (!name || (soon && !/\b(?:now|today|for now)\b|\b(?:just|only) /i.test(text))) wanted.push(one.replace(yes, "").replace(/,? (?:right )?now$| instead\b/gi, ""));
      else if (A_NAME.test(name) && !NOT_A_NAME.test(name)) names.push(name.replace(/^the /i, ""));
      else return undefined;
    }
  }
  // "Hold the milk" may be about what's in the bagels. "Hold the milk, keep the bagels" is two lines of an order.
  // So is "5 cs bagels; hold milk", with an amount on the bagels and the hold on a line of its own.
  // Nobody holds an order of peanuts or gluten here: that's still about what's in the food.
  const apart = /[;\n]/.test(text) && !names.some((name) => /nuts?\b|almond|cashew|pecan|soy|wheat|gluten|dairy|lactose|fish|shrimp|sesame|sugar|salt|msg/i.test(name)) && !/\b(?:hold|skip|remove|without|86) (?:the|all|any)\b/i.test(text) && wanted.every((one) => /^\d/.test(one));
  const sure = apart || pieces.some((piece) => yes.test(piece)) || !/\b(?:hold|skip|remove|without|86)\b/i.test(text);
  return names.length > 0 && wanted.some((one) => /[a-z]{3}/i.test(one)) ? { wanted: wanted.join(", "), names, sure } : undefined;
}

/** "Remove the ice cream, keep the butter and mangoes": said outright, both ways, and nothing else in it. */
const CANCELS = "^\\W*(?:(?:hi|hello|hey|please|pls|can you|could you)[\\s,]+)*(?:cancel|remove)";
const CANCEL_KEEP = new RegExp(`${CANCELS} (?:(?:the|my|our|all|any) )*([a-z\\d][a-z\\d'\u2019&, -]*?)(?:\\s*[,;.!?:\u2013\u2014-]+\\s*|\\s+)(?:(?:and|but|so|then|just|please|pls) )*keep (?:(?:the|my|our) )*([^.!?;\\n]+?)(?:[\\s,]+(?:please|pls|thanks?|thank you))*[\\s.!]*$`, "i");
/** "Cancel the orange juice" and no more, or as far as "keep": there's nothing in it they do want yet. */
const ONLY_CANCELS = new RegExp(`${CANCELS}(?: ([a-z\\d'\u2019&, -]*?))?[\\s,;.]*(?:\\b(?:(?:and|but|so|then|just|please|pls) )*(?:k|ke|kee|keep(?: (?:t|th|the|my|our))?))?(?:[\\s,]+(?:please|pls|thanks?|thank you))*[\\s.!]*$`, "i");
const CANCELS_AND_KEEPS = new RegExp(`${CANCELS}\\b[^]*\\bkeep\\b`, "i");
const MORE_THAN_THAT = /\b(?:no|not|without|cancel|remove|keep|skip|drop|hold|except|instead|only|just|need|want|send|add|get|give|bring|double|make|change|switch|swap|replace|but|if|until|later|next|it|them|this|that|these|those|everything|all|rest|others?|out|off|away|separate|cold|frozen|fresh|closed|in|for|to|on|at|from)\b/i;
/** Said with another no. What's listed for those is read elsewhere, as a no may also be about what's in something. */
const DROPS = /^(\W*(?:(?:please|pls) )?)(?:drop|skip|no|scratch) /i;
/** The two halves, or "ask" when it starts that way and can't be read for certain. */
export function cancelKeep(typed: string, drops = false): { cancelled: string; kept: string } | "ask" | undefined {
  // However it ends, "?" or "!!" or "…", it's the same order. A closing bracket stays if one was opened.
  const said = typed.replace(/(?:[^\p{L}\p{N}]+(?:please|pls|thanks?|thank you|thx))+[^\p{L}\p{N}]*$/iu, "");
  const text = said.replace(said.includes("(") ? /[^\p{L}\p{M}\p{N}%)]+$/u : /[^\p{L}\p{M}\p{N}%]+$/u, "");
  const [, cancelled = "", kept = ""] = CANCEL_KEEP.exec(drops ? text.replace(DROPS, "$1cancel ") : text) ?? [];
  if (cancelled && kept && !MORE_THAN_THAT.test(cancelled) && !MORE_THAN_THAT.test(kept)) return { cancelled, kept };
  if (CANCELS_AND_KEEPS.test(text)) return "ask";
  const only = ONLY_CANCELS.exec(text);
  const name = (only?.[1] ?? "").replace(/^(?:(?:the|my|our|all|any) )+/i, "");
  return only && !MORE_THAN_THAT.test(name) && !/\bthe\b|,/i.test(name) && name.split(" ").length < 5 ? "ask" : undefined;
}

/** "Ribeye or eggs but no eggs", "brisket and tripe, scratch tripe": the last word on it is no. */
const LAST_NO = /^(.*[a-z\d)])[\s,.;]+(?:(?:but|and|then|actually|oh|wait)[\s,]+)*(?:no|not|skip|scratch|drop|cancel|minus|lose|nix|hold|without|take off)(?: the)? ([a-z][a-z'\u2019& -]*?)(?:[\s,]+(?:please|pls|thanks?|after all|actually))*[\s.!]*$/i;
export function lastNo(text: string): { wanted: string; no: string } | undefined {
  const found = LAST_NO.exec(text);
  return found ? { wanted: (found[1] ?? "").replace(/(?:[\s,.;]+(?:but|and|then|actually|oh|wait))+$/i, ""), no: found[2] ?? "" } : undefined;
}
/** "Ribeye and brisket, just the second one". */
export const WHICH_ONE = /[\s,.;]+(?:(?:but|and|actually) )?(?:just|only)(?: want| need| send)? the (first|1st|second|2nd|last) (?:one|item|of (?:them|those))?(?: only| please| pls)*[\s.!]*$/i;

/** "Milk, no lactaid", "romaine but not crunchy", "brisket or frobnitz": a word or two at the end of a line, for find.ts to know or not. */
export const AT_THE_END = /(?:(?<!\b(?:the|an?|our|my|is|are|was|were|been|says?|said|on))[\s,(]+(?:(?:but|and|with|please) )*(no|without|w\/o|or|skip|hold|drop|cancel|forget|leave (?:out|off))|(?:,\s*(?:but )?|\s+but )(not))(?: the| any| an?| that| too| so| very)* ([a-z][a-z'’-]{3,}(?: [a-z][a-z'’-]{2,})?)\)?(?=\s*(?:$|[,.;!\n]))/gi;
/** Said after a name, these turn it down or say nothing about it: "ribeye, no bueno", "romaine, not interested". */
export const TURNS_DOWN = /^(?:[a-z]+(?:ing|able)\b|been|interested|needed?|want(?:ed)?|any ?more|more|required|necessary|bueno|thanks?|thank|please|again|working|selling|sell|moving|good|great|happy|ours|mine|yours|yet|ready|sure|rush|hurry|worries|problem|idea|clue|later|longer|today|tonight|tomorrow|now|this|that|those|these|them|anything|nothing|everything|either|really|exactly|necessarily|urgent|important|bother(?:ing)?|dice|deal|chance|reason|luck|order(?:s|ing)?|deliver(?:y|ies)|call(?:s|ing)?|email|substitut\w*|subs?|swaps?|replace\w*|back ?orders?|partial\w*|receipts?|signature|invoices?|both|until|before|after|unless|because|from|with|going|doing|buying|using|paying|worth|cheap|expensive|priced?|money|budget|just|only|even|also|what|when|where|which|whatever|will|shall|going)\b/i;

/** "No thanks on ketchup, chuck roll please": where what they do want starts. Nothing when there are more commas to choose from. */
const THEN_PLEASE = new RegExp(`^\\s*${LET_GO} [a-z][a-z'’ -]*?(\\s*,\\s*)[^,;.]*[a-z][^,;.]* (?:please|pls|plz|thanks|thank you)[\\s.!]*$`, "i");
export function thenPlease(text: string): [number, number] | undefined {
  const comma = THEN_PLEASE.exec(text)?.[1];
  return comma ? [text.indexOf(comma), text.indexOf(comma) + comma.length] : undefined;
}

/* ---- "2 cs iceberg, no cucumbers" ---- */

const A_FOOD = "(?!(?:and|or|nor|no|not|the|any|need|send|want|just|only|please|pls)\\b)[a-z][a-z'\u2019-]*(?: (?!(?:and|or|nor|no|not|but|please|pls|thanks?|today|this|at|either|though|tho|on|in|for|with|we|i|need|send|want|just|only)\\b)[a-z][a-z'\u2019-]*){0,2}";
/** A no and what it names, up to where the next thing starts. */
export const NO_THING = new RegExp(
  `(?:^|[\\s,;(.]+)(?:(?:and|but|with|please|pls|just) )*(?:(?:i|we) )?(?:no(?: more)?|not|without|w\\/o|minus|except(?: for)?|skip|hold|omit|cancel|drop|leave (?:out|off)|(?:do not|don['\u2019]?t) (?:want|need|send|add|include)(?: me| us)?)(?: (?:any|the|those))? (${A_FOOD}(?:(?:,? (?:or|nor|and) | ?[&/] ?)(?:no |any |the )*${A_FOOD}){0,4})(?: (?:please|pls|thanks?|today|this (?:time|week)|either|at all|though|tho))*\\)?(?=\\s*(?:$|[,.;:!\\n)]|(?:and |plus )?(?:\\d|(?:just|only|need|send) )))`,
  "gi",
);
export const eachOf = (names: string) => names.split(/,? (?:or|nor|and) | ?[&/] ?/i).map((name) => name.replace(/^(?:(?:no|any|the) )+/i, "").trim()).filter(Boolean);

const FORM = "(?:canned|smoked|dried|roasted|pickled|marinated|breaded|cooked|precooked|powdered|shredded|sliced|grated|crushed|fermented|toasted|grilled|baked|steamed|boiled|crumbled|cubed|chopped|diced|minced)";
/** "Cheddar, not shredded", "no pre-shredded please": how it shouldn't come. */
export const NOT_FORM = new RegExp(`[\\s,(]+(?:(?:and|but|just|that['\u2019]?s|that is|which is|it) )*(?:not|no|never|nothing|isn['\u2019]?t|(?:do not|don['\u2019]?t) (?:want|need|send)(?: it| me)?)(?: (?:the|any|that|already|be))*[ -](?:pre[- ]?)?(${FORM})(?:(?: or | nor )(?:pre[- ]?)?(${FORM}))?(?: (?:kind|ones?|type|stuff|version))?(?: (?:please|pls|thanks?))*\\)?(?=\\s*(?:$|[,.;!\\n]))`, "gi");
/** "Unshredded cheddar", "not shredded cheddar". */
export const UNFORMED = new RegExp(`\\b(?:un|non[- ]?|not (?:pre[- ]?)?)(${FORM}) (?=[a-z]{3})`, "gi");
/** An item that says how it does come. */
export const SAYS_FORM = /\b(?:chunks?|blocks?|sliced?|string|whole|diced|iws|shredded|grated)\b/i;

/** "Oxtail(no) tripe(yes)", "oxtail: no tripe: yes", "oxtail no tripe yes 2 cs": every name has its own yes or no. */
export function yesAndNo(text: string): { wanted: string; names: string[]; sure: boolean } | undefined {
  const said = text.replace(/^\W*(?:(?:hi|hello|hey|ok|so)\b\W*)+/i, "");
  const one = /\s*([a-z][a-z0-9'\u2019&/ -]*?)\s*(?:[:=(?-]+\s*|\s)\(?(yes|yep|yeah|yup|y|ok|okay|no|nope|nah|n)(?![a-z])\)?((?:[ ,x-]+\d+ ?(?:cs|cases?|lbs?|boxes|box|bags?)?(?![a-z\d]))?)(?: (?:please|pls|thanks?))*\s*(?:[,;.\n/]+|(?=\s)|$)/iy;
  const wanted: string[] = [];
  const names: string[] = [];
  let at = 0;
  while (at < said.length) {
    one.lastIndex = at;
    const [all = "", name = "", answer = "", amount = ""] = one.exec(said) ?? [];
    if (!all || !/[a-z]{3}/i.test(name) || /\b(?:no|not|yes|need|want|send|is|are|we|i|you|if|do|does|can)\b/i.test(name)) return undefined;
    if (/^n/i.test(answer)) names.push(name.trim());
    else wanted.push(`${amount.replace(/^[\s,x-]+/, "")} ${name.trim()}`.trim());
    at += all.length;
  }
  return wanted.length > 0 && names.length > 0 ? { wanted: wanted.join(", "), names, sure: true } : undefined;
}

const TIMES = "(?:time|week|month|order|delivery|year)";
/** "Last time 2 cs eggs, this time 3 cs romaine" and "eggs last time, romaine this time": only this time's. With "same", "also" or a no in it, it isn't that plain. */
export function thisTime(text: string): [from: number, to: number][] {
  if (/\b(?:same|again|repeat|usual|also|too|plus|more|less|double|twice|half|forgot|missing|short|owe|like last|as last|since last|than last)\b/i.test(text)) return [];
  const first = new RegExp(`^[^;\\n]{0,80}?\\blast ${TIMES}\\b(?!['\u2019]?s\\b)[^;\\n]*?[\\s,.;]+(?:(?:and|but|so|for)\\s+)*this ${TIMES}\\b[\\s,:]*(?:(?:it['\u2019]?s|its|is|just|only|we|i|want|need|take|send|get|order|do|please|pls)\\s+)*(?=[a-z\\d])`, "i").exec(text);
  if (first) return [[0, first[0].length]];
  const after = new RegExp(`^[^;\\n]*?[a-z] last ${TIMES}[\\s,.;]+(?:(?:and|but|so)\\s+)*(?=[a-z\\d])`, "i").exec(text);
  const now = after && new RegExp(`(?<=[a-z\\d])[\\s,]+this ${TIMES}(?=[\\s,.!]*(?:$|(?:please|pls|thanks?|tnx|thank you)\\b))`, "i").exec(text);
  return after && now && now.index > after[0].length ? [[0, after[0].length], [now.index, now.index + now[0].length]] : [];
}
/** "Besides eggs we also need romaine", "besides ribeye we need brisket too": both. Asking what else there is isn't that. */
export const BESIDES = /^(\W*(?:(?:hi|hello|hey|so|and|please|pls|tnx|thx|thanks?|good (?:morning|afternoon|evening|day))[\s,!.]+)*)(?:besides|aside from|other than) (?:the |our |my )?([a-z\d][^.;?!\n]*?),? (?:(?:we|i)(?:['\u2019]?d| would| will)?|please|pls|can (?:you|we|i))(?: (?:also|still|really|like))*(?: (?:to )?(?:need|want|get|send|add|have|take|order|like))+(?: also)?(?: some| the)? (?=[a-z\d])/i;
/** "Besides ribeye, what steaks do you have" */
export const WHAT_ELSE = /^(\W*(?:(?:hi|hello|hey|so|and|please|pls|tnx|thx|thanks?|good (?:morning|afternoon|evening|day))[\s,!.]+)*)(?:besides|aside from|other than) (?:the |our |my )?([a-z\d][^,.;?!\n]*?),? (?=(?:what|which|any|do you|got)\b)([^.;!\n]+?)(?:[\s?.!]|\b(?:please|pls|tnx|thx|thanks?|hi|hello)\b)*$/i;
export const ADDS = /\b(?:also|too|as well)\b/i;
/** "Nobody buys tripe, send oxtail" */
export const NOBODY = /\b(?:(?:the|our|my) )?(?:nobody|no one|noone|no customers?|customers? (?:never|don['\u2019]?t|do not|dont|won['\u2019]?t))(?: (?:here|ever|really|even))* (?:buys?|wants?|likes?|eats?|orders?|takes?)(?: (?:the|our|any))? (?=[a-z][^,.;\n]*[,.;\n]+\s*(?:(?:so|just|please|pls|instead) )*(?:send|need|want|get|give|we|i|\d))/gi;
