/**
 * Order shorthand, written out: "pan de sal !pullman", "cut the donuts, 3 dz pan de sal" and "rye bread we still got tons" all
 * say "no" to something by its name. Only a name on the menu is ever read this way. A food by itself may be about an allergy, so
 * the rest of the search reads it as typed.
 */
const PLENTY = "(?:tons|plenty|lots|loads|enough|too (?:many|much)|a (?:lot|bunch|ton))";
const WE = "(?:i|we|i['’]?ve|we['’]?ve|i['’]?m|we['’]?re|we are|i am)";
const WHO = "(?:(?:my|our|the|most|some)\\s+)?(?:customers?|people|guests?|clients?|kids?|staff|crew|boss|chef|family|everyone|everybody|they|nobody|no one)";
/** "Until the new year", "this week", "for now". */
const WHILE = "(?:\\s*,?\\s*(?:(?:un)?till?\\s+.+|for (?:now|today|a while|this .+)|this (?:time|week|month|order|round)|today|right now|already|as it is|any ?more|please|pls|po|na|muna|thanks|(?:off|from|out of) (?:the|my|our|this) (?:order|list)))*";
const clause = (words: string) => new RegExp(`^\\s*(?:(?:and|but|so|also|please|pls|hi|hello)\\s+)*${words}\\s*$`, "iu");
const X = "(?:the |all the |all |my |our |any |any more |more )?(.+?)";
/** A clause that turns down what it names. */
const TURNS_DOWN = [
  `(?:cut(?: out)?|delete|pause|take off|hold off(?: on)?|hold|skip|stop|nix|drop|scratch|strike|never ?mind(?: about)?|nvm|forget(?: about)?|scrap|leave (?:out|off)|x) ${X}${WHILE}`,
  `(?:take|leave|cut) ${X} (?:off|out)${WHILE}`,
  `no need(?: (?:of|for|na))*(?: ng)? ${X}${WHILE}`,
  `no more ${X}${WHILE.slice(0, -1)}+`,
  `(?:wala(?:ng)?|ayaw|ayoko|huwag)(?: (?:ko|ng|nang|na|mga|muna|yung|po))* ${X}${WHILE}`,
  `(?:nobody|no one)(?: (?:here|ever|really))* (?:buys?|orders?|wants?|likes?|eats?|touches) ${X}${WHILE}`,
  `${WHO} (?:really )?(?:hates?|can['’]?t stand|don['’]?t (?:like|want|buy)|never (?:buys?|orders?)) ${X}${WHILE}`,
  `not (?:looking for|interested in|after) ${X}${WHILE}`,
  `(?:${WE}\\s+)?(?:(?:still|already|all|totally)\\s+)*(?:over ?stocked|stocked up|loaded(?: up)?|set|good|full)(?: (?:on|with|for|of))+ ${X}${WHILE}`,
  `(?:${WE}\\s+)?(?:(?:still|already)\\s+)*(?:have |has |got |have got )?(?:still )?${PLENTY} (?:of )?${X}${WHILE}`,
  `(?<!\\d\\s*)0 ${X}`,
].map(clause);
/** And one with the no after the name. */
const TURNED_DOWN = [
  `${X} ${WE}(?: (?:still|already))*(?: (?:have|got|have got))?(?: still)? ${PLENTY}(?: (?:of (?:it|them|that|those)|already|still|here|left))*`,
  `${X}(?: (?:is|are|was|were))? (?:out of the question|off the table|over|no good|not (?:good|working|selling|moving)|no bueno|a (?:no|pass)|(?:isn|aren|wasn|weren)['’]?t (?:selling|moving|working))${WHILE}`,
  `${X} (?:won['’]?t|will not|doesn['’]?t|don['’]?t|does not|do not|didn['’]?t|did not) (?:work|sell|move)(?: (?:for|with) (?:us|me|our .+))?(?: (?:well|at all|here))?${WHILE}`,
  `${X} (?:never|hardly|barely) (?:ever )?(?:sells?|moves?)${WHILE}`,
  `${X} (?:can|has to|have to|will have to) wait${WHILE}`,
  `${X} not (?:this (?:week|month|time|order)|today|now|right now|yet)`,
  `${X}(?:\\s*[-–:=]\\s*|\\s+)(?:0|zero|none|n)`,
  `${X} (?:is |are )?(?:way |just |a bit )?too (?:messy|sweet|dry|hard|heavy|expensive|pricey|much)`,
  `${X}(?:\\s*[:=-]\\s*|\\s+)x`,
  `~~${X}~~`,
].map(clause);
/** Why they don't want it. A reason that may be about somebody's health isn't in here, and it still keeps the list shut. */
const WHY = new RegExp(`^\\s*(?:(?:because|since|cuz|coz|bc|as)\\s+)?(?:${WHO} (?:really |just )?(?:hates?|don['’]?t (?:like|want|buy)|didn['’]?t (?:like|want|buy)|never (?:buys?|orders?|likes?)|can['’]?t stand|complain(?:s|ed)?(?: about)?|wants?|likes?)(?: (?:it|them|that|those))?|(?:it|they|that|those)(?:['’]?s| is| are)? ?(?:never|don['’]?t|doesn['’]?t|didn['’]?t|not|isn['’]?t|aren['’]?t) (?:sells?|selling|moves?|moving|go(?:es)?(?: over)?(?: well)?)|(?:it|they|that|those)(?: (?:was|were|is|are)|['’]?s|['’]?re) (?:too|so|way too|always) (?:sweet|dry|hard|big|small|heavy|messy|expensive|pricey|much)|${WE} (?:(?:still|already) )?(?:have|got) ${PLENTY}(?: (?:of (?:it|them|that|those)|already|left))*)\\s*$`, "iu");
const NOW_IT_ENDS = "(?=\\s*(?:$|[,.;!?]))";

/** "Pan de sal no 10 per bag" is about the bag. The menu gives no count, so the bread is listed and the bakery is asked about the rest. */
export const PER_BAG = /[\s,;]*\b(?:no|not)\s+\d+\s*(?:(?:per|to a|in a|a|\/)\s*(?:bag|pack|packet|package)|(?:packs?|ct|counts?)\b)(?=\s*(?:$|[,.;!?]))/giu;
/** `isName` is true for the name of something the menu has, or a list of them. */
export function shorthand(typed: string, isName: (piece: string) => boolean): string {
  const no = (name: string) => `no ${name.replace(/^\s*(?:\d+\s+(?:(?:cs|cases?|dz|doz|dozens?|loaves|boxe?s?|trays?)\s+)?(?:of\s+)?)?/i, "").replace(/\s*(?:,|&|\band\b)\s*/gi, " or ").trim()}`;
  const named = (name: string) => name.trim().length > 2 && !/^(?:it|this|that|them|those|these|one|ones)$/i.test(name.trim()) && name.split(/\s*(?:,|&|\bor\b|\band\b)\s*/i).filter(Boolean).every(isName);
  // "Sourdough / no rye / challah" is a list, with the no on its own part.
  const slashes = (words: string) => {
    const pieces = words.split(/\s*\/\s*/);
    const bare = pieces.map((piece) => piece.replace(/^\s*no\s+|\s+no\s*$/gi, ""));
    return pieces.length > 1 && !/^\s*no\b/i.test(words) && bare.some((piece, i) => piece !== pieces[i]) && bare.every(named) ? pieces.map((piece, i) => (piece === bare[i] ? piece : `no ${bare[i]}`)).join("; ") : words;
  };
  let text = slashes(/^\s*[-–−]\s*\p{L}/u.test(typed) ? typed.replace(/\s+\+\s*(?=\p{L})/gu, "; ") : typed)
    // "Wheat bread sans rye"
    .replace(/\bsans\s+(?=\p{L})/giu, "without ")
    .replace(PER_BAG, " ")
    .replace(/~~([^~\n]+)~~/g, (all: string, name: string) => (named(name) ? ` ; no ${name} ; ` : all))
    .replace(/(\d)(?=(?:dz|doz|dozens?|cs|cases?|loaves|pcs?|trays?)\b)/gi, "$1 ")
    // "Pan de sal !pullman", "rye ≠ pullman"
    .replace(/(?<=^|[\s,(])!(?=\p{L}{3})/gu, " ; no ")
    .replace(/\s*(?:≠|!=|<>)\s*/g, " ; no ")
    // "Rye > pullman": they'd rather have the first.
    .replace(/^([^>;]{3,}?)\s+>\s+([^>;]{3,}?)$/u, (all: string, one: string, other: string) => (named(one) && named(other) && !/\b(?:swap|switch|change|replace|sub)\b/i.test(one) ? `${one} ; no ${other}` : all))
    // "Ensaymada x, pan de sal 3 dz" crosses out the first. "Ensaymada x pan de sal" is a no to the second.
    .replace(/^\s*(\p{L}[^,.;!?\d]*?)\s+x\s+(\p{L}[^,.;!?\d]*?)(\s+\d.*)?$/iu, (all: string, one: string, other: string, many?: string) => (named(one) && named(other) ? (many ? `no ${one}; ${other}${many}` : `${one}; no ${other}`) : all))
    // "Rye, pan de sal na lang": that's all they'd like.
    .replace(/(?<=\p{L})\s+(?:na\s+)?lang\b(?:\s+(?:po|muna))?/giu, "")
    // "Is there no more pan de sal?" asks for it, and so does "why don't you have rye".
    .replace(/\b(?:(?:why|how come)\s+)?(?:is|are) there no (?:more )?(?=\p{L})/giu, "do you have ")
    .replace(new RegExp(`^\\s*no more\\s+([^,.;!?]+?)\\s*\\?+\\s*$`, "iu"), (all: string, name: string) => (named(name) ? `do you have ${name}?` : all))
    // "Pullman if no rye bread" is two things they'd take, and so is "if no challah, rye".
    .replace(new RegExp(`(\\p{L}[^,.;!?]*?)\\s*,?\\s*\\bif (?:there(?:['’]?s| is| are) |you have |you['’]?re out of )?(?:no |not )?(?:more )?([^,.;!?]+?)${NOW_IT_ENDS}`, "giu"), (all: string, one: string, other: string) => (/\bif (?:[^,.;!?]*\b)?(?:no|not|out of)\b/i.test(all) && named(one) && named(other) ? `${one} or ${other}` : all))
    .replace(/^\s*if (?:there(?:['’]?s| is| are) |you have )?no (?:more )?([^,.;!?]+?)\s*,\s*(?:then )?([^,.;!?]+?)\s*[.!?]*$/iu, (all: string, one: string, other: string) => (named(one) && named(other) ? `${one} or ${other}` : all))
    // "No rye bread 5 donuts": the amount starts something new.
    .replace(/\b(no|without|minus|skip(?: the)?)\s+([^,.;!?\d]+?)\s+(?=(\d+\s*(?:x|dz|doz|dozens?|cs|cases?|loaf|loaves|boxe?s?|trays?|packs?)?\s*(?:of\s+)?\p{L}[^,.;!?\d]*?)(?:\s+(?:no|and|&|\+)\s|\s*(?:$|[,.;!?\d])))/giu, (all: string, word: string, name: string, next: string) =>
      named(name) && named(next) && !/^\d+\s*(?:in|inch|inches|grains?)\b/i.test(next) ? `; ${word} ${name}; ` : all,
    );
  // "Rye out, challah in", "stop the rye, start challah"
  text = text
    .replace(/^\s*([^,.;!?]+?) out\s*[,;]?\s*(?:and\s+)?([^,.;!?]+?) in\s*[.!]*$/iu, (all: string, one: string, other: string) => (named(one) && named(other) ? `${no(one)}; ${other}` : all))
    .replace(/(?<=^|[,;]\s*)(?:and\s+)?(?:start|keep) (?:the )?(?=([^,.;!?]+))/giu, (all: string, name: string) => (named(name) ? "" : all))
    // "Pan de sal (hold hoagies)", "sourdough y, rye n"
    .replace(/\s*\((?:hold|cut|skip|drop) (?:the )?([^()]+)\)(?:\s*and\b)?(?=\s*(\S)?)/giu, (all: string, name: string, more?: string) => (named(name) ? `; ${no(name)}${more ? ";" : ""}` : all))
    .replace(/^\s*([^,.;!?]+?) y\s*[,;]?\s+([^,.;!?]+?) n\s*$/iu, (all: string, one: string, other: string) => (named(one) && named(other) ? `${one}; ${no(other)}` : all));
  // "Rye ✓ challah ✗ pullman ✓"
  if (/[✓✔☑✅✗✘❌]\ufe0f?\s*$/u.test(text)) {
    const marked = [...text.matchAll(/([^✓✔☑✅✗✘❌]+?)[\s:-]*([✓✔☑✅✗✘❌])\ufe0f?/gu)];
    if (marked.length > 1 && marked.every(([, name]) => named(name!))) text = marked.map(([, name, mark]) => (/[✗✘❌]/u.test(mark!) ? no(name!) : name!.trim())).join("; ");
  }
  // "Rye 2 challah 0 pullman 3"
  const counted = [...text.matchAll(/\s*(\p{L}[^,;:=\d]*?)\s*[:=-]?\s*(\d+)\s*(?:[,;]\s*|(?=\s\p{L})|$)/gu)];
  if (counted.length > 1 && counted.some(([, , many]) => Number(many) === 0) && counted.map(([all]) => all).join("") === text && counted.every(([, name]) => named(name!))) {
    return counted.map(([, name, many]) => (Number(many) === 0 ? no(name!) : `${many} ${name}`)).join("; ");
  }
  // "2 rye scratch that 2 challah" takes the rye back, and "2 rye scratch that 3 rye" is three.
  text = text.replace(/^\s*(.+?)[\s,;.]+(?:(?:actually|no|wait|oops|sorry)\s+)*(?:scratch|cancel|forget|strike|nix|never ?mind) (?:that|it)\b[\s,;.:]*(\S.*)$/isu, (all: string, first: string, next: string) => {
    if (!named(first) || /^(?:if|at|for|on|by|when|unless|to)\b/i.test(next)) return all;
    const bare = first.replace(/^\s*\d+\s*(?:(?:dz|doz|dozens?|cs|cases?|loaves)\s+)?(?:of\s+)?/i, "").trim().toLowerCase();
    return next.toLowerCase().includes(bare) ? next : `${no(first)}; ${next}`;
  });
  let turned = false;
  const parts = text.split(/(\s*(?:[,;!?\n]|\.(?!\d))+\s*|\s+\+\s*)/u);
  const said = parts.map((part, i) => {
    if (i % 2 === 1 || !part.trim() || part.length > 160) return part;
    const name = [...TURNS_DOWN, ...TURNED_DOWN].map((words) => words.exec(part)?.[1]).find((one) => one !== undefined && named(one));
    // "Rye, pan de sal didn't sell" is about both, and the search reads it that way as typed.
    if (/^\s*,\s*$/.test(parts[i - 1] ?? "") && /\b(?:did|do|are|were)(?:n['’]?t| not)?\b/i.test(part) && !/^\s*\d+(?![\s-]*grain)/i.test(parts[i - 2]!) && named(parts[i - 2]!)) return part;
    // "Drop the rye, challah and bagels" may be three to drop, and then they're asked.
    if (name !== undefined && /,/.test(parts[i + 1] ?? "") && !/\d/.test(parts[i + 2] ?? "") && /\p{L}\s+(?:and|&)\s+\p{L}/u.test(parts[i + 2] ?? "") && named(parts[i + 2]!)) return `drop the ${name}`;
    if (name !== undefined && !/^\s*(?:do|can|could|is|are|will|what|which|how)\b/i.test(part)) {
      turned = true;
      return no(name);
    }
    if (/\bno\b|\bnot\b/i.test(part)) turned = true;
    return turned && WHY.test(part) ? "" : part;
  });
  return said
    .map((part, i) => {
      if (i % 2 === 0) return part;
      const [before, after] = [said[i - 1] ?? "", said[i + 1] ?? ""];
      if (before.startsWith("drop the ")) return part;
      const changed = before !== parts[i - 1] || after !== parts[i + 1];
      return changed && !/\?/.test(part) ? "; " : part;
    })
    .join("")
    .replace(/(?:\s*[,;]\s*){2,}/g, "; ")
    .replace(/^[\s,;]+|[\s,;]+$/g, "");
}
