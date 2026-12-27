/**
 * What's typed, before anything is looked up: short words read as the long ones, talk that names nothing to buy taken out,
 * and a "no" that comes after several names read as a no to every one of them.
 */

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

const SHORT: [RegExp, string][] = [
  [/(?<![\w'’&-])(?:y['’]?all|ya['’]ll|you all)(?![\w'’-])/gi, "you"],
  [/(?<![\w'’&-])u(?![\w'’&-])/gi, "you"],
  [/(?<![\w'’&-])ur(?![\w'’&-])/gi, "your"],
  [/(?<![\w'’&-]|\d )r(?![\w'’&-])/gi, "are"],
  [/\b(?:do )?you (?:guys )?got\b/gi, "do you have"],
  // "Something to scoop rice, like a #8 or #10".
  [/\b(?:something|anything|stuff|things?|a tool|tools?)(?: (?:i|we) can use)?(?: to| for) (?:scoop(?:ing)?|dish(?:ing)? out|portion(?:ing)?)(?: (?!(?:like|such|in|size)\b)[a-z]+){0,3}(?=\s*(?:$|[,.;!?\n]|like\b|such\b|in\b|size\b))(?:,? (?:like|such as|maybe|in|size)(?= (?:(?:an?|the|size) )?#?\d))?(?: (?:an?|the|size)(?= #?\d))?/gi, "scoop"],
  [/\b((?:scoop|disher)s? )#?(\d{1,2}) (?:or|and|&) (?:an? )?#?(\d{1,2})\b(?! ?(?:oz|cs|cases?|in|″|"))/gi, "$1#$2, $1#$3"],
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

/** Where they are, when it isn't Guam. Same-day delivery is for Guam. */
const FAR = /\b(?:saipan|rota|tinian|cnmi|(?:northern )?marianas|palau|koror|chuuk|pohnpei|kosrae|yap|fsm|micronesia|majuro|marshall islands|hawai['’]?i|honolulu|manila|philippines)\b/gi;
const FAR_SAID = new RegExp(`(?:\\b(?:we(?:['’]?re| are)|i(?:['’]?m| am)|our (?:[a-z]+ ){1,2}is|located|based)\\b ?)?(?:\\b(?:over |out |down |up )?(?:to|in|on|from|for|at)\\b ?)?(?:\\bthe )?${FAR.source}(?:(?: ?(?:,|&|\\/|and|or) ?)(?=${FAR.source}))?`, "gi");
const NAMED_FAR: Record<string, string> = { cnmi: "the CNMI", fsm: "the FSM", philippines: "the Philippines", "marshall islands": "the Marshall Islands", marianas: "the Marianas", "northern marianas": "the Northern Marianas" };

export interface Heard {
  text: string;
  /** Places off Guam they named: "Saipan and Rota". */
  far?: string;
}
/** The search in plain words. Anything it takes out names nothing on the list, and what's sent is always as typed. */
export function heard(typed: string, words: Words): Heard {
  let text = SHORT.reduce((all, [short, long]) => all.replace(short, long), typed).replace(/\b(do|did|can|will) do you have\b/gi, "do you have");
  const left = (next: string) => (/[a-z]{3}/i.test(next.replace(/\b(?:thanks|thank you|thx|please|pls|hi|hello|cases?|need|send)\b/gi, "")) ? next : text);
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
  "\\s(?:(?:are|is|were|was)(?: (?:all|both|now|just|also|totally|definitely|a))? (?:off (?:the|our|my) (?:list|menu|order|table)|(?:hard |big )?no(?:[- ]?go(?:e?s)?)?|pass|out|the ones? (?:that |which )?(?:we|i)(?: all)? (?:do not|don['’]?t) (?:want|need|like)|not (?:needed|wanted|necessary|happening)|no longer (?:needed|wanted)|cancell?ed)|(?:(?:did not|didn['’]?t|do not|don['’]?t|does not|doesn['’]?t) sell|(?:are not|aren['’]?t|is not|isn['’]?t) (?:needed|wanted|selling))(?: well| much)?)(?: (?:any ?more|this time|for us|for now|here|today|at all|now|right now))*(?=\\s*(?:$|[,.;!\\n)]|[-–—] |(?:so|but|and|please|pls|just)\\b))",
  "gi",
);
/** "Gloves (skip)", "bowls & lids (skip both)". */
const NO_IN_BRACKETS = /\s?\(\s*(?:skip|no|none|cancel|out|not (?:needed|now|this time)|no need|no thanks|0)(?: (?:it|this|that|one|(both|all|these|those|them)(?: \w+)?))?\s*\)/gi;
/** Out of it, so they need it: "gloves and napkins are sold out here, send 2 cases". */
const SOLD_OUT = /\s(?:are|is)(?: (?:all|both|completely|almost|now))? (?:sold out|out of stock|all out|all gone|gone|running low|running out|low)(?: (?:here|again|already|now|today|at (?:our|the) \w+|in (?:our|the) \w+|on our end))*(?=\s*(?:$|[,.;!\n]|[-–—] |(?:so|and|please|pls)\b))/gi;
const MAYBE = /\b(?:if|unless|when|whether|in case|until|till|once)\b/i;
const ASKED_FOR = /\b(?:need|want|get|send|give|order|bring|like|take|just|only|yes|please|pls|some|few|couple|have|do|can|could|would|how)\b/i;
const POINTS = /^(?:it|they|them|those|these|this|that|both|all|everything|the rest|we|i|you|he|she|which|what|who)$/i;
const JOIN = /\s*,\s*(?:(?:and|or|plus|&)\s+)?|\s*[&+]\s*|(?<=[a-z])\s*\/\s*(?=[a-z])|\s+(?:and|or|n|plus|nor)\s+/gi;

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
  const named = (piece: string) => wordsOf(piece).some((word) => words.kind(word)) || words.names(piece) !== "" || piece.split(/\s+/).some(words.code);
  const asks = (piece: string) => words.counted(piece) || ASKED_FOR.test(piece);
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
      const pieces = piecesOf(before, start);
      const last = pieces.at(-1)!;
      if (POINTS.test(last.said.trim()) || (!brackets && asks(last.said) && !words.counted(last.said))) continue;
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
      const head = text.slice(0, at).replace(/(?:[ \t,;&+/–—-]|\b(?:and|or|but|plus|so|because|since|though)\b)+$/i, "");
      const tail = text.slice(from).replace(/^(?:[ \t,;.!&+–—-]|\b(?:and|or|but|so|then)\b)+/i, "");
      text = `${head}${head && tail && !/[\n.!?]$/.test(head) && !tail.startsWith("\n") ? ", " : head && tail ? " " : ""}${tail}`;
      from = head.length;
    }
  }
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
