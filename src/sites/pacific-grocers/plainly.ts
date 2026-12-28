/**
 * What a sign or a shorthand says, in words, before anything else reads the line: "Treet ≠ Vienna", "mango x, watermelon 2 cs",
 * "Lemonade, no mango, Vienna". Only for how it's read. What they typed is never changed, and it's what Ask sends.
 */
export interface Reader {
  /** Something we show is asked for, by its name or by its kind. */
  wanted: (words: string) => boolean;
  /** The items each piece of a line names, one list for each name. */
  names: (words: string) => string[][];
  /** A thing someone orders, ours or not, and nothing else beside it. */
  thing: (words: string) => boolean;
  /** An item's own name: "Mucho Mango", which can't be taken for the fruit. */
  short: (id: string) => string;
  /** This way of putting it brings out something of each name they want, and nothing they don't. */
  finds: (line: string, wants: string[][], not: string[]) => boolean;
}
/** "Lemonade, no mango, bleach and Treet": the no may be about the last two as well, and only they can say. */
export interface Which {
  /** "bleach and Treet" */
  them: string;
  one: boolean;
  /** The line as it reads if they want them. */
  yes: string;
  /** The items it's about. Not shown until they say so. */
  ids: string[];
}
export interface Plain {
  line: string;
  which?: Which;
}

const COUNTED = "(?:cases?|cs|ctns?|cartons?|boxes|packs?|pcs|bottles?|cans?)";
const MANY = String.raw`(?:\d{1,3}|six|eight|ten|twelve|twenty ?four)[\s-]*`;
const TO_A_PACK = String.raw`(?:counts?|ct|cans?|pieces?|pcs?|pks?|bottles?|btls?)\b\.?`;
/** "12 per box", "12/case", "12 cans to a tray": how many come in one. "2 per store" isn't. */
const IN_EACH = String.raw`(?:(?:counts?|ct|cans?|pieces?|pcs?|bottles?|btls?|packs?|pks?|units?|each|ea)\b\.?\s*)?(?:(?:per|an?|each|(?:to|in|for)\s+(?:an?|the|each|every|one))\s+|\/\s*)(?:box(?:es)?|bx|cases?|cs|cartons?|ctns?|trays?|packs?|pks?|flats?|sleeves?|bundles?)\b\.?`;
/** "Juice no bleach": the bottle, as "no Clorox" is. "Bleach free" and "no bleach in it" are about what's inside. */
const BLEACH_OFF = /(\b(?:no|not|without|w\/o|minus|skip|except|hold|cancel|drop|remove|omit|leave out|instead of|rather than|(?<=\b(?:everything|anything|all) )but|(?:do ?n['’]?t|do not) (?:want|need|include|send|add|bring|give|put in))\s+(?:(?:me|us|any|the|more|of)\s+)*)bleach\b(?!-?\s*(?:free|in\b|inside|ingredients?|content|based|added|products?|byproducts?|or\b|allerg|smell|at all\b|of any))|\bbleach(?=\s+(?:is|['’]s|=)?\s*(?:a no|no|out|off|not needed|cancell?ed)\b)/gi;
const IS_OFF = /,\s+(?:is|['’]s|=)?\s*(?:a no|no|out|off|not needed|cancell?ed)\b/gi;
const CLEANER = /\b(?:clorox|cleaners?|cleaning|toilet|bowl)\b/i;
const SIGNS: [RegExp, string][] = [
  [/\s{0,3}(?:≠|!==?|<>|=\/=)\s{0,3}/g, " no "],
  [/(^|[\s,;(+&])!+(?=\p{L})/gu, "$1no "],
  // "Mango x, watermelon 2 cs". "3 cases x" is how many.
  [new RegExp(String.raw`(?<=(?<!\p{L})(?!${COUNTED}\b)\p{L}{3,20})\s+x(?=\s*(?:[,;\n]|$))`, "giu"), " no"],
  // "Treet > Vienna": the Treet over the Vienna.
  [/(?<=[\p{L}\d)]\s*)(?<![-=><])(?<!<[^>]{0,40})>(?![>=])(?=\s*\p{L})/gu, " no "],
  // "Only want the 12 per box", "must be 12 per box": only that one.
  [new RegExp(String.raw`\b(?:(?:only|just)\s+(?:want|need|take|buy|sell|get|use|order)|(?:must|has to|have to|needs? to)\s+be)\s+(?=(?:(?:in|the|a)\s+)*${MANY}(?:${IN_EACH}|(?:pack|pk|count|ct)\b(?!\s+of\b)))`, "gi"), "only "],
  // "Cases of 24 only", "only boxes of 12"
  [new RegExp(String.raw`(\b(?:only|just|strictly)\s+(?:(?:in|the)\s+)*)(?:cases|boxes|packs|cartons|trays)\s+of\s+(\d{1,3})\b(?!\s*(?:oz|fl|lbs?)\b)`, "gi"), "$1$2 pack"],
  [/\b(?:case|box|pack|carton|tray)(?:s|es)?\s+of\s+(\d{1,3})(?=\s+only\b)/gi, "$1 pack"],
  // "24s only"
  [/\b(6|8|12|24|36|48)['’]?s(?=\s+only\b)/gi, "$1 pack"],
  // "Vienna 12 per box only", "only the 12 per box": a pack of that many. With no "only", it's left as they put it.
  [new RegExp(String.raw`(\b(?:only|just|strictly)\s+(?:(?:in|the|a)\s+)*${MANY})${IN_EACH}`, "gi"), "$1 pack"],
  [new RegExp(String.raw`(\b${MANY})${IN_EACH}(?=,?\s+(?:please,?\s+|pls,?\s+)?only\b(?!\s+\d))`, "gi"), "$1 pack"],
  // "24 ct only", "no 6 count", "vienna 48 cans only": how many to a pack, whatever they call it.
  [new RegExp(String.raw`(\b(?:no|not|without|only|just|strictly|except|minus|skip)\s+(?:(?:in|the|any|a)\s+)*${MANY})${TO_A_PACK}(?!\s+of\b)`, "gi"), "$1 pack"],
  [new RegExp(String.raw`(\b${MANY})${TO_A_PACK}(?=\s+(?:only|please only|pls only)\b)`, "gi"), "$1 pack"],
  [new RegExp(String.raw`(\b${MANY})(?:count|ct)\b\.?(?!\s+of\b)`, "gi"), "$1 pack"],
  // "24 pack, only", "24 pack please only", "24 pack case only"
  [new RegExp(String.raw`(\b${MANY}(?:pack|pk))(?:,?\s+(?:please|pls|cases?|box(?:es)?))?,?\s+only\b(?!\s+(?:\d|the\b|\p{L}+\s+\d))`, "giu"), "$1 only"],
  // "Arizona tall cans only": a tall can, and not a Tall Boy.
  [/(\b(?:arizonas?|drinks?|juices?|beverages?|teas?)\s*,?\s+(?:in\s+|only\s+)*)tall\s+(?=(?:cans?|bottles?)\b)/gi, "$1"],
  // "Bottle only" is bottles.
  [/\b(can|bottle)(?=\s+only\b)/gi, "$1s"],
  // "Drinks, bottles only", "drinks, only cans"
  [/\b(drinks?|beverages?|juices?)\s*,\s*(?:in\s+)?(?:(?:only|just)\s+(bottles|cans)|(bottles|cans)\s+only)\b/gi, "$1 in $2$3 only"],
  // "Is there no more Treet?" asks for it.
  [/^(\s*(?:(?:hi|hey|hello|so|ok|please)\b[\s,!.]*)*)(?:is|are)(?:n['’]?t)?\s+there\s+(?:(?:no|not|any|anymore)\s+)+(?:more\s+)?(?:of\s+)?(?:(?:the|your)\s+)?(?=[^?.;!\n]{2,40}\?\s*$)/i, "$1"],
];
/** "Treet / no Vienna / Mango": each slash starts the next thing. "No Vienna/Mango" could be a no to both, and "12/box" is how many. */
function slashed(line: string): string {
  if (/\s\/\s+(?:no|not|without|skip|minus)\s/i.test(line)) return line.replace(/\s+\/\s+/g, ", ");
  return /\p{L}{3}\/(?:no|not|without|skip|minus)\s/iu.test(line) ? line.replace(/(?<=\p{L}{3})(?<!\band)\/(?!or\b)(?=[\p{L}\d])/giu, ", ") : line;
}
/** "8 pack only", "only 12 oz": no other size will do, so none is shown. */
export const SIZE_ONLY = /\b(?:only|just|strictly)\s+(?:in\s+|the\s+)*(?:\d[\d.]*|six|eight|ten|twelve)[\s-]*(?:fl\.?\s*)?(?:oz|ounces?|packs?|pks?|lbs?|ct|count)\b|(?:\d[\d.]*|\b(?:six|eight|ten|twelve))[\s-]*(?:fl\.?\s*)?(?:oz|ounces?|packs?|pks?|lbs?|ct|count)(?:\s+(?:cans?|bottles?|sizes?|ones?))?\s+only\b/i;
const HAS_NO = /\b(?:no|not|without|skip|minus|except|scratch|cancel|drop|hold|nix|remove|cut|don['’]?t|never)\b/i;
/** "…, our customers hate it", "… because of the ban": why, and nothing on the order. */
const REASON = /(?:\s*[,;–—-]\s*|\s+)(?:(?:because|cuz|coz|bc|since)\b[^.;!?\n]*|(?:(?:our|my|the)\s+)?(?:customers?|kids|guests|regulars|people|they|nobody|no one|it|that one|those)\s+(?:just\s+)?(?:hates?|(?:do(?:es)?(?:n['’]?t| not)|never|wo n['’]?t|won['’]?t)\s+(?:like|want|buy|sell|move|touch|eat|drink)s?|sells?|buys?|likes?|wants?|is(?:n['’]?t| not) selling)(?:\s+(?:it|them|that|those|here|well|at all|anymore))*)(?=\s*(?:$|[.;!?\n]))/gi;

const NO = String.raw`(?:no|not|without|skip|minus|except(?:\s+for)?|but\s+not|but\s+no|hold|drop|scratch|nix|cancel|leave out)`;
/** Everything before the last no, what it's about, and the list after it. */
const THEN = new RegExp(String.raw`^(?:([\s\S]*?\S)\s*[,;]?\s+|\s*)(${NO})\s+((?:(?:the|any)\s+)?)([^,;.!?\n]{3,40})\s*,\s*([^;.!?\n]{3,120}?)(\s*(?:[;.!\n][\s\S]*)?)$`, "iu");
/** "Lemonade no mango vienna" */
const RUN_ON = new RegExp(String.raw`^([\s\S]*?\S)\s*[,;]?\s+(${NO})\s+((?:(?:the|any)\s+)?)([^,;.!?\n]{6,60})(\s*(?:[;.!\n][\s\S]*)?)$`, "iu");
const POLITE = /(?:[\s,]+(?:please|pls|plz|thanks|thank you|thx|tnx|ty|asap))+\s*$/i;
const INSIDE = /^(?:(?:the|any)\s+)?(?:chicken|beef|pork|meat|bleach|sugar|soy|lemon)$/i;
/** An amount, or a word that says it's one more thing. */
const SURE = /\d|\b(?:also|plus|too|as well|add|need|want|send|give|get|bring|an?|some|more|one|two|three|four|five|six|seven|eight|nine|ten|dozen)\b/i;
const JOINED = /\s(?:and|n|&|\+)\s/i;
const SPELLED: Record<string, string> = { treet: "Treet", armour: "Armour", arizona: "AriZona", clorox: "Clorox", vienna: "Vienna" };
const tidy = (words: string) => words.trim().replace(/\s+/g, " ").replace(/\p{L}+/gu, (word) => (Object.hasOwn(SPELLED, word.toLowerCase()) ? (SPELLED[word.toLowerCase()] ?? word) : word));
const listed = (pieces: string[]) => (pieces.length < 3 ? pieces.join(" and ") : `${pieces.slice(0, -1).join(", ")}, and ${pieces.at(-1)}`);

function afterNo(line: string, reader: Reader): Plain {
  const { names, thing } = reader;
  if (line.length > 300) return { line };
  const as = { line };
  const [, before = "", , , not = "", list = "", rest = ""] = THEN.exec(line) ?? [];
  if (!not) {
    const [, ahead = "", , , run = "", end = ""] = RUN_ON.exec(line) ?? [];
    if (!ahead || names(ahead).length === 0 || JOINED.test(run) || SURE.test(run) || /\bor\b/i.test(run) || names(run).length !== 2) return as;
    const words = run.replace(POLITE, "").split(/\s+/);
    for (let at = 1; at < words.length; at++) {
      const [out, more] = [words.slice(0, at).join(" "), words.slice(at).join(" ")];
      if (names(out).length === 1 && names(more).length === 1 && thing(out) && thing(more) && !INSIDE.test(out) && !INSIDE.test(more)) return ask(ahead, out, [more], end, reader);
    }
    return as;
  }
  if (HAS_NO.test(not) || HAS_NO.test(list) || /\bor\b/i.test(`${not} ${list}`) || JOINED.test(not) || INSIDE.test(not.replace(POLITE, "")) || /\b(?:if|when|have|has|got|there['’]?s|is|are|why)$/i.test(before) || !thing(not)) return as;
  const inFront = names(before);
  if (inFront.length === 0 && (before || reader.finds(line, [], names(not).flat()))) return as;
  const pieces = list.replace(POLITE, "").split(/\s*,\s*(?:(?:and|&|\+|plus|also)\s+)?|\s+(?:and|n|&|\+)\s+/i).map((piece) => piece.replace(/^(?:also|plus|and)\s+/i, "").trim()).filter(Boolean);
  if (pieces.length === 0 || !pieces.every((piece) => thing(piece) && !INSIDE.test(piece.replace(/^bleach$/i, "clorox")))) return as;
  const sure = SURE.test(list);
  // "Armour, no Treet, Stew": the Stew is one of the Armour already.
  const within = pieces.some((piece) => names(piece).flat().some((id) => inFront.some((ids) => ids.length > 1 && ids.includes(id))));
  if (!sure && (within || (pieces.length > 1 && JOINED.test(list)))) return ask(before, not, pieces, rest, reader);
  return { line: wanted(before, not, pieces, rest, reader, line) };
}
/** All of them wanted, in the first of these ways that reads so. */
function wanted(before: string, not: string, pieces: string[], rest: string, { names, short, finds }: Reader, asTyped?: string): string {
  const out = names(not).flat();
  const [only] = out;
  const no = `no ${only && out.length === 1 ? short(only) : not}`;
  const start = before ? `${before}, ` : "";
  const ways = [...(asTyped ? [asTyped] : []), `${start}${pieces.join(", ")}, ${no}${rest}`, `${start}${no}, plus ${pieces.join(", ")}${rest}`, `${start}${pieces.join(", ")}. ${no}${rest}`];
  const wants = [...names(before), ...pieces.flatMap(names)];
  return ways.find((way) => finds(way, wants, out)) ?? asTyped ?? ways[0] ?? "";
}
function ask(before: string, not: string, pieces: string[], rest: string, reader: Reader): Plain {
  return {
    line: `${before ? `${before}, ` : ""}no ${not}${rest}`,
    which: { them: listed(pieces.map(tidy)), one: pieces.length === 1, yes: wanted(before, not, pieces, rest, reader), ids: pieces.flatMap((piece) => reader.names(piece).flat()) },
  };
}
/** "Lemonade - 2, watermelon - 0, bleach - 3": every line is a name and how many, and one of them is none. */
const TALLY = /^\s*(\p{L}[\p{L}'’ ]*?)\s*[-–—:=x]?\s*(\d{1,3})\s*(?:cs|cases?|ctns?|x)?\s*$/iu;
function tallied(line: string, reader: Reader): string {
  const lines = line.replace(POLITE, "").split(/[,;\n]/).map((each) => TALLY.exec(each));
  if (lines.length < 2 || !lines.every(Boolean)) return line;
  const some = lines.flatMap((found) => (found?.[1] && Number(found[2]) > 0 ? [`${found[2]} ${found[1]}`] : []));
  const none = lines.flatMap((found) => (found?.[1] && Number(found[2]) === 0 ? [found[1]] : []));
  if (some.length === 0 || none.length === 0) return line;
  const out = none.flatMap((name) => reader.names(name).flat());
  const wants = some.flatMap((name) => reader.names(name));
  const said = none.map((name) => { const [id, ...more] = reader.names(name).flat(); return `no ${id && more.length === 0 ? reader.short(id) : name}`; });
  return [line, `${some.join(", ")}, ${said.join(", ")}`].find((way) => reader.finds(way, wants, out)) ?? line;
}
/** "Mango scratch that watermelon and fruit punch" */
const SCRATCHED = new RegExp(String.raw`^\s*([^,;.!?\n]{3,40}?)\s+(?:scratch|cancel|strike|skip|nix|forget|drop|delete|undo|remove)\s+that\s+(?!(?:one|item|order|line|part|and|i|we|send|give|make|just|please|pls|need|want|get|add|do|change|let|instead|bring|order|if|unless|by)\b)([^\d;.!?\n]{3,80})$`, "iu");
function scratched(line: string, reader: Reader): Plain | undefined {
  const { names, thing } = reader;
  const [, was = "", next = ""] = SCRATCHED.exec(line) ?? [];
  if (!was || names(was).length !== 1 || JOINED.test(was) || HAS_NO.test(was) || HAS_NO.test(next) || SURE.test(next) || /\bor\b/i.test(next)) return undefined;
  const pieces = next.replace(POLITE, "").split(/\s*,\s*(?:and\s+)?|\s+(?:and|n|&|\+)\s+/i).map((piece) => piece.trim()).filter(Boolean);
  if (pieces.length === 0 || !pieces.every(thing) || pieces.some((piece) => names(piece).flat().some((id) => names(was).flat().includes(id)))) return undefined;
  const gone = was.replace(/^\s*(?:\d+\s*)?(?:cases?|cs)?\s*(?:of\s+)?/i, "");
  return pieces.length > 1 && JOINED.test(next) ? ask("", gone, pieces, "", reader) : { line: wanted("", gone, pieces, "", reader) };
}

export function plainOf(typed: string, reader: Reader): Plain {
  // A long gap says no more than a short one, and nobody's sign is in the middle of a page of text.
  let line = typed.replace(/[^\S\n]{4,}/g, "   ").replace(/\n{4,}/g, "\n\n\n");
  if (line.length > 2000) return { line: typed };
  for (const [sign, words] of SIGNS) line = line.replace(sign, words);
  line = slashed(line);
  if (/\bbleach\b/i.test(line) && !CLEANER.test(line) && reader.wanted(line.replace(BLEACH_OFF, ", ").replace(IS_OFF, ", ").replace(/\bbleach\b/gi, " "))) line = line.replace(BLEACH_OFF, (_, no: string | undefined) => `${no ?? ""}clorox`);
  if (HAS_NO.test(line) && line.length <= 300) {
    line = line.replace(REASON, (words, at: number) => {
      const said = reader.names(line.slice(0, at)).flat();
      return HAS_NO.test(line.slice(0, at)) && reader.names(words).flat().every((id) => said.includes(id)) ? "" : words;
    });
    // "Arizona without mango and a case of Treet": an amount starts the next thing.
    line = line.replace(new RegExp(String.raw`(\b${NO}\s+[^,;.!?\n]{3,40}?)\s+(?:and|&|\+|plus)\s+(?=(?:\d+|an?|one|two|three|four|five|six|ten)\s*${COUNTED}\b)`, "giu"), "$1; ");
  }
  return scratched(line, reader) ?? afterNo(tallied(line, reader), reader);
}
