/** "Peppers but not the red ones": "one" and "ones" mean the food just named. This puts that food back in, before anything else reads the search. */

interface Words {
  /** Names a food, or a group of them. */
  isFood: (word: string) => boolean;
  /** Says which one: a color, a cut, how it comes, a size, or the name of a kind. */
  saysWhich: (word: string) => boolean;
  /** A whole name of a food: "bell peppers", "cup noodles". */
  isName: (words: string) => boolean;
  /** Any other way of saying no. */
  saysNo: (text: string) => boolean;
}

/** One kind they don't want: "red" of "peppers". */
export interface NotThis {
  which: string;
  /** The foods named before it, nearest first. */
  foods: string[];
}

const NO =
  "(?:no more|no|not|nor|without|w\\/o|minus|except(?: for)?|excluding|exclude|skip|omit|avoid|hold off on|hold|leave (?:out|off)|leaving out|cancel|drop|remove|scratch|take (?:off|out)|never|besides|apart from|aside from|other than|instead of|rather than|(?:any|every|all)(?:thing)? but|nothing with|none of|not interested in|(?:do not|don['’]?t|didn['’]?t) (?:send|want|need|include|add|bring|give|get|like|use|take|put|order)(?: me| us)?|hates?)";
const SMALL = "(?:(?:any|of|the|a|an|my|our|your|those|these|that|more|them|please|pls)\\s+)*";
/** A "no" that reaches the words right after it. */
const REACHES = new RegExp(`(?:[,(]?\\s*\\b(?:but|and|or|just|please|pls|i|we)\\b)*\\s*(?<![\\p{L}\\d'’])${NO}\\s+${SMALL}$`, "iu");
/** What comes after one of these is what they do want. */
const WANTS = /(?<!n['’]?t |not |never |no )\b(?:just|only|instead|want|need|send|give|get|prefer)\b(?!.*\b(?:just|only|instead|want|need|send|give|get|prefer)\b)/iu;
const ARTICLE = /^(?:the|a|an|any|those|these|that|no)$/i;
const NAY = new RegExp(`(?<![\\p{L}\\d'’])${NO}\\s`, "iu");
const JOINS = /^(?:or|and|nor|&|\/)$/i;
/** "One case", "need one", "the last one": a number, or nothing that says which food. */
const COUNTS = /^\s*(?:more\s+)?(?:cases?|cs|bx|box(?:es)?|bags?|sacks?|cans?|cartons?|ctns?|packs?|pieces?|lbs?|pounds?|heads?|dozen|gal\w*|of|for|day|week|time|thing|more|each|\d)\b/i;

export function readOnes(text: string, { isFood, saysWhich, isName, saysNo }: Words): { text: string; not: NotThis[]; lost: boolean } {
  const not: NotThis[] = [];
  let rest = text;
  let lost = false;
  for (let guard = 0; guard < 20; guard += 1) {
    // The last one first, so "the orange ones or yellow ones" is read as one list.
    const one = [...rest.matchAll(/(?<![\p{L}\d'’-])ones?(?![\p{L}\d'’-])/giu)].at(-1);
    if (!one) break;
    const at = one.index;
    const end = at + one[0].length;
    const many = /s$/i.test(one[0]);
    const before = rest.slice(0, at);
    const after = rest.slice(end);
    const skip = () => {
      // Out of the way while the others are read. It goes back as it was.
      rest = `${before}${one[0].replace(/o/i, (o) => (o === "o" ? "\ue000" : "\ue001"))}${after}`;
    };
    if (!many && (COUNTS.test(after) || /\b(?:no|fiber|either|any|whichever)\s+$/i.test(before))) {
      skip();
      continue;
    }
    const tokens = [...before.matchAll(/\S+/g)].map((m) => ({ raw: m[0], at: m.index, word: m[0].toLowerCase().replace(/^[^\p{L}\p{N}#]+|[^\p{L}\p{N}#%]+$/gu, "") }));

    // "Not the orange or yellow ones": every word back to the article or the "no" says which.
    let from = tokens.length;
    const which: { word: string; at: number }[] = [];
    let strange = false;
    while (from > 0) {
      const token = tokens[from - 1]!;
      if (/[.;:!?]$/.test(token.raw)) break;
      const next = tokens[from];
      const listed = next !== undefined && (/,$/.test(token.raw) || JOINS.test(next.raw));
      if (/,$/.test(token.raw) && from === tokens.length) break;
      // "No frozen carrots, fresh ones": the carrots are the food just named.
      if (/,$/.test(token.raw) && isFood(token.word) && token.word !== "orange") break;
      if (JOINS.test(token.raw)) from -= 1;
      else if (ARTICLE.test(token.word)) {
        const earlier = tokens[from - 2];
        from -= 1;
        if (token.word === "no" || !earlier || !(JOINS.test(earlier.raw) || (/,$/.test(earlier.raw) && saysWhich(earlier.word)))) {
          if (token.word === "no") from += 1;
          break;
        }
      } else if (/^\d/.test(token.word) || saysWhich(token.word) || /^ones?$/.test(token.word)) {
        if (/,$/.test(token.raw) && !listed) break;
        which.unshift({ word: token.word, at: token.at });
        from -= 1;
      } else break;
    }
    const saysWhichOnly = (word = "") => saysWhich(word) && !isFood(word);
    const cue = (start: number) => {
      const stop = Math.max(...[".", ";", "\n", "!", "?"].map((mark) => before.lastIndexOf(mark, start - 1))) + 1;
      const said = before.slice(stop, start);
      const wants = WANTS.exec(said);
      return { said: wants ? said.slice(wants.index + wants[0].length) : said, off: stop + (wants ? wants.index + wants[0].length : 0) };
    };
    let start = tokens[from]?.at ?? before.length;
    let { said, off } = cue(start);
    // "I want peppers, red or green ones": with no "no" and no article, the first of them is the food.
    while (which.length > 1 && !REACHES.test(`${said.replace(/\s*$/, "")} `) && !ARTICLE.test(tokens[from]?.word ?? "") && isFood(which[0]!.word)) {
      which.shift();
      start = which[0]!.at;
      from = tokens.findIndex((t) => t.at === start);
      ({ said, off } = cue(start));
    }
    if (which.length === 0) strange = tokens.length > 0 && !ARTICLE.test(tokens.at(-1)!.word) && !/,$/.test(tokens.at(-1)!.raw);
    const no = REACHES.exec(`${said.replace(/\s*$/, "")} `) ?? (strange ? new RegExp(`${NO}\\s+${SMALL}[\\p{L}-]+\\s+$`, "iu").exec(`${said.replace(/\s*$/, "")} `) : null);
    const refuses = no !== null || saysNo(`${said.split(",").at(-1)!} x`);

    // The food just named, whole: "bell peppers". When none came before, the one that comes after.
    const names = tokens.slice(0, from).map((t) => t.word);
    const foods: string[] = [];
    for (let i = names.length - 1; i >= 0; i -= 1) {
      if (!isFood(names[i]!)) continue;
      const last = i;
      while (i > 0 && last - i < 3 && isName(names.slice(i - 1, last + 1).join(" "))) i -= 1;
      foods.push(names.slice(i, last + 1).join(" "));
    }
    const later = foods.length > 0 ? undefined : after.toLowerCase().split(/[^\p{L}]+/u).find((w) => w.length > 2 && isFood(w));
    if (later) foods.push(later);
    const food = foods[0];

    // "The one with beans", "the ones in cans".
    const tail = which.length === 0 ? /^\s+(?:with|in|from)\s+(?:the\s+|a\s+)?[^.,;\n]{2,30}/i.exec(after) : null;
    if (!refuses) {
      if (!food || (which.length === 0 && !tail) || /^(?:next|last|first|other|same|this|that|each|every|which|another)$/.test(which.at(-1)?.word ?? "")) skip();
      else if (which.some((w) => /^ones?$/.test(w.word)) || which.length === 0) rest = `${before}${food}${after}`;
      // "Peppers, red ones": one food, and this is which.
      else if (names.length > 0 && names.at(-1) === food.split(" ").at(-1) && !NAY.test(before) && !saysWhichOnly(tokens[from - 1 - food.split(" ").length]?.word) && /[,(]\s*(?:(?:just|only|the)\s+)*$/i.test(before.slice(0, start)))
        rest = `${before.slice(0, tokens[from - food.split(" ").length]!.at)}${kinds(before.slice(start)).map((kind) => `${kind} ${food}`).join(" and ")}${after}`;
      // Kinds with an "or" between them each need the food after them.
      // After "no frozen carrots", a comma would carry the "no" on to them.
      else rest = `${before.slice(0, start).replace(/,\s*(?:the\s+)?$/i, NAY.test(before) ? "\n" : "$&")}${kinds(before.slice(start)).map((kind) => `${kind} ${food}`).join(" and ")}${after}`;
      continue;
    }
    if (!food || !no || (which.length === 0 && !tail)) {
      lost = true;
      skip();
      continue;
    }
    if (tail) not.push({ which: tail[0].trim(), foods });
    else for (const kind of kinds(before.slice(start))) not.push({ which: kind, foods });
    rest = `${before.slice(0, off + no.index)} ${after.slice(tail?.[0].length ?? 0)}`;
  }
  return { text: rest.replace(/\ue000/g, "o").replace(/\ue001/g, "O"), not, lost };
}

const kinds = (text: string) =>
  text
    .split(/\s*(?:[,&/]|\b(?:or|and|nor)\b)\s*/i)
    .map((kind) => kind.replace(/\bones?\b/gi, " ").replace(/^\W*(?:(?:the|a|an|any|those|these|no|not)\s+)*/i, "").replace(/\s+/g, " ").trim())
    .filter(Boolean);
