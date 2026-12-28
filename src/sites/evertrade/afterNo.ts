/**
 * "X, no Y, Z". One thing after the no is wanted: "forks, no knives, straws". A joined list after it can be read two ways,
 * and so can a lone material, color or size: "cups, no straws, napkins and gloves", "cups, no foam, plastic". Those are asked about.
 * An amount or an "also" says it's wanted.
 */
export interface AfterNo {
  /** What they do want: "forks". */
  wish: string;
  /** What was turned down: "knives". */
  off: string;
  /** Wanted as well, each on a line of its own. */
  also: string[];
  /** The part that can be read two ways. */
  open?: { said: string; each: string[]; /** Says what the first thing is like, and isn't a thing. */ like: boolean };
  /** Whatever comes on the next lines. */
  rest: string;
}
interface Known {
  thing: (word: string) => boolean;
  /** A material, a color, a size. */
  tells: (word: string) => boolean;
  counted: (text: string) => boolean;
}

const NO = /(?:^|[\s,(–—-])(?:(?:but|and) )?(?:no|not|without|w\/o|minus|except(?: for)?|skip|(?:i |we )?(?:do not|don['’]?t|dont) (?:want|need)(?: any)?) +(?:any |the )?/i;
const WANTED = /^(?:and |then |& )?(?:also|plus|then|yes|\+|&)\b|\b(?:also|plus|need|want|send|get|give|bring|add|order|please|pls|plz|yes|just|only|like|have)\b|\bx ?\d+\s*$|\bqty\b/i;
/** Words that go with a size or a name and say nothing alone. */
const SMALL = /^(?:\d[\d.,/x×½¼¾⅓⅔-]*(?:oz|in|inch|inches|mm|gal|mic|mil|ply|ft|c|comp)?|oz|ounces?|inch|inches|in|mm|gal|gallons?|mic|mil|ply|ft|″|"|and|or|&|the|a|an|of|for|with|ones?|size|sized|kind|colou?r|colou?red)$/i;
const words = (text: string) => text.toLowerCase().replace(/["″]/g, " in ").split(/[^a-z\d.#/½¼¾⅓⅔×-]+/).filter((word) => /[a-z\d½¼¾⅓⅔]/.test(word));

export function afterNo(typed: string, known: Known): AfterNo | undefined {
  if (typed.length > 600 || !typed.includes(",")) return undefined;
  const lines = typed.split(/([;\n]|\.(?=\s|$))/);
  for (let at = 0; at < lines.length; at += 2) {
    const parts = lines[at]!.split(/,(?!\d{3}(?!\d))/).map((part) => part.trim());
    const from = parts.findIndex((part) => NO.test(part));
    if (from < 0) continue;
    const hit = NO.exec(parts[from]!)!;
    const before = [...parts.slice(0, from), parts[from]!.slice(0, hit.index)].map((part) => part.trim()).filter(Boolean);
    const off = parts[from]!.slice(hit.index + hit[0].length).trim();
    // What they want can be on the line before: "cups; no straws, napkins and gloves".
    const ahead = before.length ? "" : lines.slice(0, at).join("").replace(/[;\n.\s]+$/, "");
    const wish = before.length ? before.join(", ") : ahead;
    if (!wish || !words(wish).some(known.thing) || !off || / but /.test(` ${off} `) || NO.test(wish) || !words(off).some((word) => known.thing(word) || known.tells(word))) return undefined;
    const after = parts.slice(from + 1);
    const last = after.findIndex((part) => NO.test(` ${part}`) && /^(?:(?:but|and) )?(?:no|not|without|w\/o|minus|except|skip|don|do not|we|i)\b/i.test(part));
    // "Forks, no knives, straws, no plastic": the second no is another matter.
    if (last >= 0) return undefined;
    const each = after.flatMap((part) => (/^(?:or|nor)\b/i.test(part) ? ["\0"] : part.split(/(?:^|\s+)(?:and|&)\s+(?!up\b|over\b)/i))).map((part) => part.trim()).filter(Boolean);
    // "No spoons, forks or straws" is one list of nos.
    if (!each.length || each.includes("\0") || each.some((part) => /\b(?:or|nor)\b/i.test(part) && !/^[\d\s.,/½¼¾⅓⅔]+(?:oz|in|inch|gal|mm)? (?:or|nor) \d/i.test(part))) return undefined;
    const open: string[] = [];
    let like: boolean | undefined;
    for (const part of each) {
      // It has a no of its own beside it: "16 oz cups no foam".
      const said = part.replace(new RegExp(`${NO.source}.*$`, "i"), "").trim();
      if (known.counted(said) || WANTED.test(said)) break;
      const mine = words(said);
      const thing = mine.some(known.thing);
      if (!thing && !mine.every((word) => known.tells(word) || SMALL.test(word))) return undefined;
      if (!mine.some((word) => known.thing(word) || known.tells(word) || /\d/.test(word))) return undefined;
      if (like !== undefined && like === thing) break;
      like = !thing;
      open.push(part);
    }
    if (!open.length || like === undefined) return undefined;
    const also = each.slice(open.length);
    const rest = lines.slice(at + 1).join("").replace(/^[;\n.\s]+/, "");
    // "Cups, no foam, napkins and gloves": the no says what they're made of, so it's no list of things.
    if (!like && !words(off).some(known.thing)) return undefined;
    if (!like && open.length === 1) return { wish, off, also: [...open, ...also], rest };
    return { wish, off, also, open: { said: listed(open.map((part) => part.replace(new RegExp(`${NO.source}.*$`, "i"), "").trim())), each: open, like }, rest };
  }
  return undefined;
}
const listed = (all: string[]) => (all.length > 1 ? `${all.slice(0, -1).join(", ")} and ${all.at(-1)}` : all[0]!);

/** The search each way of reading it comes to, one line for each thing. */
export const ways = ({ wish, off, also, open, rest }: AfterNo, thing: (word: string) => boolean): { yes: string; no: string; before: string } => {
  const lines = (...all: string[]) => [...all, ...also, rest].filter(Boolean).join("\n");
  // "Cups no foam" is about those cups. "Forks, no knives" is about the order.
  const no = wish.includes(",") || words(off).some(thing) ? `, no ${off}` : ` no ${off}`;
  const first = `${wish}${no}`;
  // "Trash bags, no 55 gal trash bags, 33 gal trash bags and 45 gal trash bags": the sizes say it all.
  const shed = (part: string) => {
    const all = part.split(" ");
    const at = all.findIndex((_, i) => i > 0 && /\d/.test(all.slice(0, i).join(" ")) && ` ${wish}`.toLowerCase().endsWith(` ${all.slice(i).join(" ").toLowerCase()}`));
    return at < 0 ? part : all.slice(0, at).join(" ");
  };
  if (!open) {
    // "Napkins, no clear bags, black bags": the black ones are said first, so the no isn't read into them.
    const same = !wish.includes("\n") && also.length > 0 && words(off).some((word) => thing(word) && words(also[0]!).includes(word));
    const all = same ? [`${wish}${words(wish).some((word) => thing(word) && words(off).includes(word)) ? "," : "\n"} ${also[0]}, no ${off}`, ...also.slice(1), rest].filter(Boolean).join("\n") : lines(first);
    return { yes: all, no: all, before: all };
  }
  const bare = open.each.map((part) => part.replace(new RegExp(`${NO.source}.*$`, "i"), "").trim());
  return {
    before: lines(first),
    yes: open.like ? lines(`${open.each.join(" or ")} ${first}`) : lines(first, ...open.each),
    no: lines(`${wish}${/^ no/.test(no) ? "" : ","} no ${[off, ...bare].map(shed).join(", no ")}`),
  };
};
