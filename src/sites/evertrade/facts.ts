import { ITEMS, type Item } from "./lib";
import type { Words } from "./heard";

/**
 * What each item's own listing says about it, read once. Whatever a search is about to show is checked against these:
 * a row that has what the buyer turned down never shows, and one whose listing doesn't say stands apart, to ask about.
 */

/** Yes, no, or the listing doesn't say. */
type Says = boolean | undefined;
interface Listed {
  wrapped: Says;
  /** Every number of compartments it comes in. */
  compartments: number[];
  powderFree: boolean;
  heavy: boolean;
  nonstick: boolean;
  madeIn?: string;
  /** "Round", "square", "rectangular", "oval", or "box" for a box that doesn't say which. */
  shape?: string;
  /** Every word of its name and its note, one way each: "handles" is "handle". */
  words: ReadonlySet<string>;
  /** A dispenser, a rack or a blade: it goes with the thing and isn't one. */
  part: boolean;
}
const plain = (word: string) => (/(?:ss|us|is)$/.test(word) || word.length < 4 ? word : word.replace(/ies$/, "y").replace(/(ch|sh|x|ss)es$/, "$1").replace(/s$/, "")).replace(/^(?:wooden|hardwood)$/, "wood").replace(/^pebbled$/, "pebble").replace(/^styrofoam$/, "foam").replace(/^knive$/, "knife");
const wordsOf = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(plain);
/** What its name and size say of its shape. A bowl or a cup is round, and so is whatever has a rim in millimeters, unless its name says otherwise. */
function shapeOf(one: Item): string | undefined {
  const named = /\b(round|square|rectang(?:ular|le)|oval)\b/i.exec(one.title)?.[1]?.toLowerCase();
  if (named) return named.replace("rectangle", "rectangular");
  if (one.group === "napkins" || (one.group === "knives" && !/^Cutting board/.test(one.title)) || one.group === "gloves") return undefined;
  if (one.group === "glass" || /\b(?:bowls?|cups?|tumblers?|glass)\b/i.test(one.title.replace(/\bfor\b.*/i, "")) || /\bmm rim\b/.test(one.detail ?? "") || (one.group === "lids" && /^\d+ mm$/.test(one.size ?? ""))) return "round";
  const sides = /^([\d.]+)[″"]? × ([\d.]+)/.exec(one.size ?? "");
  return sides ? (sides[1] === sides[2] ? "square" : "rectangular") : /\bbox\b/i.test(one.title.split(",")[0]!) ? "box" : undefined;
}
const FACTS = new Map<number, Listed>(
  ITEMS.map((one) => {
    const said = `${one.title}. ${one.detail ?? ""}`;
    return [
      one.id,
      {
        wrapped: /\bunwrapped\b/i.test(said) ? false : one.group !== "wraps" && /\bwrap(?:ped)?\b/i.test(said) ? true : undefined,
        compartments: [...said.matchAll(/(\d) compartments?\b/g)].map(([, n]) => Number(n)),
        powderFree: /powder free/i.test(said),
        heavy: /heavy duty|extra heavy/i.test(said),
        nonstick: /non-stick/i.test(said),
        madeIn: /\((China|Japan|Taiwan)\)/.exec(said)?.[1] ?? (/\bU\.S\. made\b/.test(said) ? "USA" : undefined),
        shape: shapeOf(one),
        words: new Set(wordsOf(said)),
        part: /^(?:Dispenser for|Knife holder part|Can opener blade|Cutting board rack|Parchment pan liner)/.test(one.title),
      },
    ] as const;
  }),
);
export const factsOf = (one: Item): Listed => FACTS.get(one.id)!;

/** One thing they turned down, or the only thing they'll take. */
export interface Rule {
  no: boolean;
  /** The things it's about: "straw". Empty when it's about everything asked for. */
  of: string[];
  /** As a heading has it: "wrap", "3 compartments". */
  name: string;
  says: (one: Item, no?: boolean) => Says;
  /** What to call the rows whose listing doesn't say. Without it, not saying is a no. */
  gap?: { title: string; head: string };
  /** What's true of every row that was left out: "paper wrapped". */
  are: string;
  /** Said beside one code of several, so only those codes go: "24 × 1000, heavy duty". */
  label?: RegExp;
}
type Fact = Omit<Rule, "no" | "of">;
const gap = (what: string, head: string) => ({ title: `${what} not listed: ask Evertrade`, head: `The list doesn't say ${head}. Ask Evertrade.` });
const HUES = "black|white|clear|red|blue|green|yellow|tan|beige|brown|gray|grey|purple|orange";
const COUNT: Record<string, number> = { single: 1, one: 1, two: 2, double: 2, three: 3, triple: 3, four: 4 };
/** Each kind of wrapper a listing names. "Unwrapped" has none, and one that only says "wrapped" doesn't say which. */
const WRAPPER: Record<string, RegExp> = { paper: /\bpaper wrap/i, poly: /\bpoly wrap/i, cello: /\bcello wrap/i, plastic: /\b(?:poly|cello|plastic) wrap/i };
const wrapper = (kind: string, name: string): Fact => ({
  name,
  are: name.replace(/wrap(?:pers?|s)?$/, "wrapped"),
  says: (one) => {
    const said = `${one.title}. ${one.detail ?? ""}`;
    return WRAPPER[kind]!.test(said) ? true : factsOf(one).wrapped === false || Object.values(WRAPPER).some((each) => each.test(said)) ? false : undefined;
  },
  gap: gap("Wrapping", factsHead),
});
const factsHead = "what these are wrapped in";
const NAMED: { said: RegExp; fact: (hit: RegExpExecArray) => Fact; only?: boolean }[] = [
  { said: /^(paper|poly|plastic|cello|cellophane)[ -]wrap(?:ped|pers?|pings?)(?![a-z])/i, fact: (hit) => wrapper(hit[1]!.toLowerCase().replace("phane", ""), `${hit[1]!.toLowerCase()} wrapped`) },
  { said: /^(?:(?:(?:individually|individual|paper|poly|plastic|cello|cellophane)[ -])*wrap(?:s|ped|per|pers|ping|pings)?|individually packed)(?![a-z])/i, fact: () => ({ name: "wrap", are: "wrapped", says: (one) => factsOf(one).wrapped, gap: gap("Wrapping", "whether these are wrapped") }) },
  {
    said: /^(\d|single|one|two|double|three|triple|four)[ -]?(?:c|comps?|compts?|compartments?|compartmented|sections?)(?![a-z])/i,
    // "No 3 compartment" is read with the other numbers.
    only: true,
    fact: (hit) => {
      const n = COUNT[hit[1]!.toLowerCase()] ?? Number(hit[1]);
      const name = `${n} compartment${n === 1 ? "" : "s"}`;
      return { name, are: name, says: (one) => (factsOf(one).compartments.length ? factsOf(one).compartments.includes(n) : undefined), gap: gap("Compartments", "how many compartments these have") };
    },
  },
  { said: /^powder[ -]?free(?![a-z])/i, fact: () => ({ name: "powder free", are: "powder free", says: (one) => (one.group === "gloves" && factsOf(one).powderFree ? true : undefined), gap: gap("Powder", "whether these have powder") }) },
  { said: /^(?:extra[ -]heavy|heavy[ -]?duty)(?:[ -]duty)?(?![a-z])/i, fact: () => ({ name: "heavy duty", are: "heavy duty", label: /heavy duty/i, says: (one) => factsOf(one).heavy }) },
  {
    // "Chef knives, white handle only".
    said: new RegExp(`^(${HUES})[ -](?:color(?:ed)? )?handles?(?![a-z])`, "i"),
    fact: (hit) => {
      const hue = hit[1]!.toLowerCase();
      return {
        name: `${hue} handle`,
        are: `${hue} handled`,
        says: (one, no) => {
          const handle = /[^.;(]*\bhandles?\b/i.exec(`${one.detail ?? ""}. ${one.title}`)?.[0].toLowerCase() ?? "";
          const all: string[] = handle.match(new RegExp(`\\b(?:${HUES})\\b`, "g")) ?? [];
          // One that comes in several has another to give.
          return all.length ? all.includes(hue) && !(no && all.length > 1) : undefined;
        },
        gap: gap("Handle color", "what color the handles are"),
      };
    },
  },
  { said: /^generic(?![a-z])/i, fact: () => ({ name: "generic", are: "generic", says: (one) => factsOf(one).words.has("generic") }) },
  { said: /^pocket(?![a-z])/i, fact: () => ({ name: "pocket", are: "pocket", says: (one) => factsOf(one).words.has("pocket") }) },
  { said: /^pebbled?(?![a-z])/i, fact: () => ({ name: "pebble", are: "pebble", says: (one) => factsOf(one).words.has("pebble") }) },
  { said: /^non[ -]?stick(?![a-z])/i, fact: () => ({ name: "non-stick", are: "non-stick", says: (one) => factsOf(one).nonstick }) },
  {
    said: /^(round|square|rectangular|rectangle|oval)(?:[ -]shaped?)?(?![a-z])/i,
    fact: (hit) => {
      const name = hit[1]!.toLowerCase().replace("rectangle", "rectangular");
      return {
        name,
        are: name,
        says: (one) => {
          const { shape } = factsOf(one);
          // A box has corners, whichever kind it is.
          return shape === undefined || (shape === "box" && !/round|oval/.test(name)) ? undefined : shape === name;
        },
        gap: gap("Shape", "what shape these are"),
      };
    },
  },
  {
    said: /^(?:(?:made|from) (?:in |from )?)?(china|chinese|japan|japanese|taiwan|taiwanese)(?:[- ]made)?(?![a-z])/i,
    fact: (hit) => {
      const place = /^c/i.test(hit[1]!) ? "China" : /^j/i.test(hit[1]!) ? "Japan" : "Taiwan";
      return { name: `made in ${place}`, are: `made in ${place}`, says: (one) => (factsOf(one).madeIn ? factsOf(one).madeIn === place : undefined), gap: gap("Origin", "where these are made") };
    },
  },
];
/** Two words of an item's name that say one thing about it: "wide mouth", "thin probe", "iced tea". */
const TOGETHER = new Set(
  ITEMS.flatMap((one) => {
    const heads = one.title.split(/,|\bfor\b|\bwith\b|\band\b|\(/).map(wordsOf);
    return heads.flatMap((words, at) => words.slice(1).flatMap((word, i) => (at > 0 || i + 2 < words.length ? [`${words[i]} ${word}`] : [])));
  }),
);
/** "Plastic handles": a plastic tong has one, whether or not its title names the handle. */
const throughout = (one: Item, run: string[]) => run.length === 2 && run[1] === "handle" && MADE_OF.test(run[0]!) && !factsOf(one).words.has("handle") && factsOf(one).words.has(run[0]!);
const generic = (run: string[], said: string): Fact => ({ name: said, are: said, says: (one) => !factsOf(one).part && (run.every((word) => factsOf(one).words.has(word)) || throughout(one, run)) });
const MADE_OF = /^(?:foam|plastic|paper|bagasse|latex|vinyl|nitrile|poly|wood|bamboo|aluminum|glass|metal|steel|stainless|rubber|cotton|rayon|fiberglass|kraft)$/;
const EVERY_WORD = new Set([...FACTS.values()].flatMap((one) => [...one.words]));

const NO = /(?<![\w-])(?:(?:but|and|with|that(?:['’]s| are| is)?|are|is|must be|in|come|comes?) )*(?:no|not|non|without|w\/o|with ?out|minus|except(?: for)?|zero|sans|(?:do not|don['’]?t) (?:want|need|like)|never|nothing|any(?:thing)? (?:but|except|other than)|avoid|skip|can(?:['’]t|not) (?:be|have))[ -]+(?:(?:any|the|a|an|in|with|from|individual) )*/gi;
const TAIL = /^(?:(?: ones?| kinds?| types?| please| pls| at all| for (?:me|us)| thanks?| thank you)+)?(?=\s*(?:$|[,;.!?\n)&+:]|(?:and|but|or|nor|then|plus)\b|\d))/i;
const ENDS = /^\s*(?:$|[,;.!?\n)&+:]|(?:and|but|then|plus|please|pls|thanks)\b)/i;

/** The fact that's said at this place in the text, and how long it is. */
function factAt(text: string, words: Words, only: boolean): { length: number; fact: Fact } | undefined {
  for (const one of NAMED) {
    const hit = !one.only || only ? one.said.exec(text) : null;
    if (hit) return { length: hit[0].length, fact: one.fact(hit) };
  }
  const run = [...text.matchAll(/[ -]?([a-z]+)/gi)].slice(0, 3);
  let to = 0;
  const said: { word: string; to: number }[] = [];
  for (const hit of run) {
    if (hit.index !== to || (to === 0) !== /^[a-z]/i.test(hit[0])) break;
    to += hit[0].length;
    said.push({ word: plain(hit[1]!.toLowerCase()), to });
  }
  for (let n = said.length; n > (only ? 0 : 1); n -= 1) {
    const mine = said.slice(0, n).map((one) => one.word);
    // Materials, colors, makers and sizes have a reading of their own.
    if (!mine.every((word) => EVERY_WORD.has(word)) || mine.some(words.kind) || (n === 1 && (words.tells(mine[0]!) || !words.names(mine[0]!) || mine[0]!.length < 4))) continue;
    if (n > 1 && !TOGETHER.has(mine.join(" ")) && !(n > 2 && TOGETHER.has(mine.slice(0, 2).join(" ")) && TOGETHER.has(mine.slice(1).join(" ")))) continue;
    // "Handle only" says nothing about the handle.
    if (n === 1 && /^(?:handle|blade|grip|size|color|kind)$/.test(mine[0]!)) continue;
    if ((n > 1 && mine.every(words.tells)) || mine.some((word) => /^(?:size|scotch|brite|dorado|grove)$/.test(word))) continue;
    // "No foam food containers" is about the foam. "No wooden handles" is about the handles.
    if (n > 1 && MADE_OF.test(mine[0]!) && !/^(?:handle|blade|bristle|base|core|wrapped|spiral|reed)$/.test(mine[n - 1]!)) continue;
    const length = said[n - 1]!.to;
    return { length, fact: generic(mine, text.slice(0, length).toLowerCase()) };
  }
  return undefined;
}

/** The text without what it says no to, or limits itself to, and each of those as a rule for the rows. */
export function rulesIn(typed: string, words: Words, thing: (word: string) => boolean): { text: string; rules: Rule[] } {
  let text = typed;
  const rules: Rule[] = [];
  const kinds = (said: string) => (said.toLowerCase().match(/[a-z]+/g) ?? []).map(plain).filter((word) => (words.kind(word) || thing(word)) && !/^(?:wrap|handle|blade)$/.test(word));
  const clauseOf = (from: number, to: number) => {
    const start = Math.max(...[",", ";", "\n", "&", "+", ". ", "? ", ": "].map((mark) => text.lastIndexOf(mark, from - 1))) + 1;
    return { before: text.slice(start, from), after: /^[^,;\n&+]*/.exec(text.slice(to))![0], start };
  };
  const cut = (from: number, to: number) => {
    const [head, tail] = [text.slice(0, from).replace(/\s+$/, ""), text.slice(to).replace(/^\s+/, "")];
    text = `${head}${/^[,;.!?)\n]/.test(tail) || !tail || !head ? "" : " "}${tail}`.replace(/([,;])\s*(?=[,;.]|$)/g, "").replace(/^[\s,;.]+/, "").replace(/\(\s*\)/g, "");
  };
  /** What it's about: the thing beside it, or everything when it stands alone. */
  const about = (from: number, to: number): string[] => {
    const { before, after } = clauseOf(from, to);
    const mine = kinds(before);
    return mine.length ? mine : kinds(after);
  };
  for (let from = 0, turns = 0; turns < 12; turns += 1) {
    NO.lastIndex = from;
    const hit = NO.exec(text);
    if (!hit) break;
    from = hit.index + hit[0].length;
    const facts: Fact[] = [];
    let to = from;
    for (;;) {
      const next = factAt(text.slice(to), words, false);
      if (!next) break;
      facts.push(next.fact);
      to += next.length;
      const join = /^\s*(?:,\s*)?(?:or|nor|\/)\s*(?:(?:no|not|any)\s+)?/i.exec(text.slice(to));
      if (!join || !factAt(text.slice(to + join[0].length), words, false)) break;
      to += join[0].length;
    }
    if (!facts.length) continue;
    const rest = text.slice(to);
    const tail = TAIL.exec(rest);
    const noun = /^[ -]([a-z]+(?:[ -][a-z]+){0,3})/i.exec(rest)?.[1] ?? "";
    const others = kinds(text.slice(0, hit.index) + (tail ? rest : rest.slice(noun.length + 1)));
    if (!others.length && !kinds(noun).length) continue;
    // "Napkins, no wrapped straws": no straws were asked for.
    if (!tail && (!kinds(noun).length || (others.length > 0 && !/\d/.test(clauseOf(hit.index, to).before)))) {
      if (!kinds(noun).length || !kinds(noun).some((word) => others.includes(word))) continue;
      to += ENDS.test(rest.slice(noun.length + 1)) ? noun.length + 1 : 0;
    }
    const of = about(hit.index, to);
    // A plastic wrap is a thing of its own.
    if (facts.some((one) => /wrap/.test(one.name)) && /^(?:film|plastic wrap|cling)/i.test(text.slice(from)) && !kinds(text).some((word) => /^(?:straw|stirrer|toothpick|pick|chopstick|cutlery|fork|spoon|knife|spork|utensil|kit|napkin)$/.test(word))) continue;
    rules.push(...facts.map((fact) => ({ ...fact, no: true, of })));
    cut(hit.index, to + (tail?.[0].length ?? 0));
    from = hit.index;
  }
  // "9x9" is a box, though it doesn't say so.
  // "Single compartment only", "only the wrapped ones", "wide mouth only".
  for (const hit of [...text.matchAll(/\b(?:only|just|strictly|exclusively)\b/gi)].reverse()) {
    const lead = Math.max(...[",", ";", "\n", "&", "+", ". ", "? "].map((mark) => text.lastIndexOf(mark, hit.index - 1))) + 1;
    const before = text.slice(lead, hit.index).replace(/\s+$/, "");
    const starts = [...before.matchAll(/[a-z\d][a-z\d-]*/gi)].map((one) => one.index);
    let found: { from: number; to: number; fact: Fact } | undefined;
    for (const at of starts) {
      const next = factAt(before.slice(at), words, true);
      const over = next && /^(?:\s(?:ones?|kinds?|please|pls))*$/i.exec(before.slice(at + next.length));
      if (next && over) {
        found = { from: lead + at, to: hit.index + hit[0].length, fact: next.fact };
        break;
      }
    }
    if (!found) {
      const at = hit.index + hit[0].length + /^\s*(?:(?:the|in|with|want|need) )*/i.exec(text.slice(hit.index + hit[0].length))![0].length;
      const next = factAt(text.slice(at), words, true);
      const tail = next && TAIL.exec(text.slice(at + next.length));
      const noun = next && kinds(/^[ -][a-z]+(?: [a-z]+)?/i.exec(text.slice(at + next.length))?.[0] ?? "").length > 0;
      if (next && (tail || noun)) found = { from: hit.index, to: at + next.length + (tail?.[0].length ?? 0), fact: next.fact };
    }
    if (!found || (!kinds(text.slice(0, found.from) + text.slice(found.to)).length && !/\d ?[x×] ?\d/i.test(text)) || /\b(?:no|not|if|have|has|sell|carry)\s*$/i.test(text.slice(0, hit.index))) continue;
    rules.push({ ...found.fact, no: false, of: about(found.from, found.to) });
    cut(found.from, found.to);
  }
  return { text, rules };
}

/** What the rules make of one row: it breaks one, one can't be answered from its listing, or it's fine. */
export function verdict(one: Item, rules: Rule[]): "ok" | "out" | Rule {
  let open: Rule | undefined;
  for (const rule of rules) {
    const mine = rule.label ? (one.codes ?? []).filter(([label]) => rule.label!.test(label)).length : 0;
    const says = mine ? !rule.no || mine === one.codes!.length : rule.says(one, rule.no);
    if (says === undefined && rule.gap) open ??= rule;
    else if (Boolean(says) === rule.no) return "out";
  }
  return open ?? "ok";
}
/** The codes of an item that keep to the rules. */
export const codesKept = (codes: [string, string][], rules: Rule[]) =>
  rules.reduce((left, { label, no }) => {
    const next = label && left.some(([said]) => label.test(said)) ? left.filter(([said]) => label.test(said) !== no) : left;
    return next.length ? next : left;
  }, codes);
export const sayRules = (rules: Rule[]) => {
  const none = [...new Set(rules.filter((one) => one.no).map((one) => one.name))];
  const only = [...new Set(rules.filter((one) => !one.no).map((one) => (one.name === "wrap" ? "wrapped" : one.name)))];
  return [none.length ? `no ${none.length > 1 ? `${none.slice(0, -1).join(", ")} or ${none.at(-1)}` : none[0]}`.replace(/no (?=made in|powder free|\w+ wrapped|non-stick|round|square|rectangular|oval|giant|jumbo|regular|tall|squat|generic|flexible)/, "not ") : "", only.length ? `${only.join(", ")} only` : ""].filter(Boolean).join(", ");
};
