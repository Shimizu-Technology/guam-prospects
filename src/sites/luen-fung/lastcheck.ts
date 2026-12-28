import { refusals, ruledOut, turnsAway } from "../../kit/guard";
import { readPack, spellOut } from "./plain";
import { alsoCalled } from "./names";
import { notFrom } from "./asides";
import { asTypedWord, named, plainly } from "./theirno";
import type { Found, Line } from "./find";

/** Everything a row prints. "Head off" says there's no head, so it doesn't count as printing one. */
export const printed = (l: Line) => `${l.category === "Frozen" ? "frozen " : ""}${l.description} ${spellOut(l.description)} ${l.brand} ${l.packSize} ${readPack(l)}`.replace(/\b(?:head|shell|tail|skin|bone)s?[ -](?:off|out)\b/gi, " ").replace(/\bless (?=[a-z])/gi, "low ").replace(/^((?:SARDINE|MACKEREL)\b.*\bTOMATO)\b(?! SAUCE)/, "$1 SAUCE"); // LESS SODIUM is less of the sodium, and still soy sauce.
const HAS_NO = /\b(?:non?|not|without|w\/o(?:ut)?|less)\b/;
/**
 * Non-food is one of our own shelves, and no no to food. In "PLASTIC TRASH BAG TALL 13 GAL -ING002740016", typed as it's
 * printed, the dash belongs to the number. And the NO in "PLASTIC STRAW FLEXIBLE NO WRAP" is part of its name.
 */
const said = (typed: string, rows: Line[]) =>
  rows.reduce((text, l) => {
    const name = l.description.toLowerCase();
    return HAS_NO.test(name) && text.includes(name) ? text.replace(name, name.replace(new RegExp(HAS_NO, "g"), "with")) : text;
  }, plainly(typed).text.toLowerCase().replace(/\s\+\s/g, " plus "))
    // "Shrimp no tails 16/20": the count is what they want.
    .replace(/\b((?:heads?|tails?|shells?)(?:[ -]o(?:n|ff))?) (?=\d+ ?[/-] ?\d+)/g, "$1, ")
    .replace(/\bnon[- ]?foods?\b/gi, "shelf").replace(/(?<=\s)-([a-z][a-z\d]+)/gi, (code: string, number: string) => (rows.some((l) => l.description.toLowerCase().includes(code.toLowerCase())) ? number : code));

/** Words that go around any name at all: "the napkins instead" is no other kind of napkin. */
const ANY_KIND = new Set(
  ("the a an some any more my our your this that these those it one ones of for on in at by with and or but not no if so as from get got want wanted need have send give order buy take try see add keep make about just only same case cases cs box boxes bag bags " +
    "pack packs lb lbs oz please pls like do does did is are was to i we you us me can could would will what how much many when where actually instead anymore longer forget never mind nvm changed cancel skip drop scratch remove dont don t " +
    "today tomorrow now later again soon asap thanks thank hi hello hey monday tuesday wednesday thursday friday saturday sunday week weekend month rather also too then").split(" "),
);
const ABOUT_THIS = /\b(?:this|these|it|its|them|those|that|also|too|as well|plus|with|besides|like)\b/i;
const root = (w: string) => w.replace(/(?<=[a-z]{3})(?:es|s)$/, "");
/**
 * Whether what they wrote turns this one down, or has moved on to something else. The Ask form asks about it before the
 * preview, and nothing is hidden for it. People say "napkins" for any of ours, so that's still this one, and "lunch
 * napkins" isn't when it's the cocktail kind they tapped.
 */
export function turnsDown(text: string, line: Line): boolean {
  const words = said(text, [line]);
  const row = printed(line);
  if (ruledOut(words, row)) return true;
  const own = new Set((`${row} ${alsoCalled(line.description).join(" ")}`.toLowerCase().match(/[a-z]+/g) ?? []).map(root));
  /** Every name in it, word by word: "lunch napkins", "chicken thighs". */
  const names = words.replace(/['’]/g, "").split(/[^a-z ]+/).flatMap((half) => half.split(" ").reduce<string[][]>((all, w) => { if (ANY_KIND.has(w)) all.push([]); else if (w) all.at(-1)?.push(root(w)); return all; }, [[]]));
  // "Forget the napkins, 2 cases lunch napkins": by itself, the first half turns it down.
  if (!turnsAway(words, "") && !words.split(/[,;.!?\n]/).some((half) => ruledOut(half, row))) {
    // "4 cases of eggs by Friday", on a beef rib. "Will this go with rice?" is still about this one.
    if (ABOUT_THIS.test(words)) return false;
    const others = names.map((name) => (name.length > 0 ? named(name.join(" ")) : null)).filter((its) => its !== null);
    return others.length > 0 && others.every((its) => !its.has(line.id));
  }
  const near = names.filter((name) => name.some((w) => own.has(w)));
  return near.length === 0 || near.some((name) => name.some((w) => !own.has(w)));
}

/** The rows this has taken off a page, for the checks to read. */
export const hidden = { rows: 0, on: new Map<string, string[]>() };

/**
 * The very last thing done to any answer, after the search and all its own care: a row that prints the whole of something
 * they said no to isn't shown, however it got there. It only takes rows away. With none left, it's a question for a person.
 */
export function lessRefused(found: Found, typed: string, typing = false): Found {
  const rows = [...found.lines, ...found.close, ...found.parts.flatMap((p) => p.lines)];
  const words = said(typed, rows);
  const { refused } = refusals(words);
  const from = notFrom(plainly(typed).text)?.prints ?? [];
  if (refused.length === 0 && from.length === 0) return found;
  // "No soy sauce and jasmine rice" is a no to both, so the second half is nothing to look up, whatever it came up with.
  const no = refused.map((stems) => new RegExp(`^\\W*(?:(?:no|or|and|nor|any) )*${stems.map(asTypedWord).join("\\W+")}\\W*$`, "i"));
  if (found.parts.some((p) => p.lines.length > 0 && no.some((is) => is.test(p.typed)))) {
    const parts = found.parts.map((p) => (no.some((is) => is.test(p.typed)) ? { ...p, kind: "unsure" as const, lines: [], missed: undefined, gone: undefined } : p));
    if (parts.every((p) => p.lines.length === 0)) return { ...found, kind: "unsure", lines: [], close: [], parts: [], leftOut: [], missed: undefined, gone: undefined, guess: false, no: true };
    return lessRefused({ ...found, parts, no: true }, typed, typing);
  }
  const read = new Map<Line, boolean>();
  const out = (l: Line) => {
    let is = read.get(l);
    if (is === undefined) read.set(l, (is = from.some((country) => country.test(`${l.description} ${l.brand}`)) || ruledOut(words, printed(l), typing)));
    return is;
  };
  const wrong = rows.filter(out);
  if (wrong.length === 0) return found;
  hidden.rows += wrong.length;
  if (hidden.on.size < 2000) hidden.on.set(typed, wrong.map((l) => l.description));
  if (wrong.length === rows.length) return { ...found, kind: "unsure", lines: [], close: [], parts: [], leftOut: [], missed: undefined, gone: undefined, guess: false, no: true };
  const keep = (lines: Line[]) => lines.filter((l) => !out(l));
  return {
    ...found,
    no: true,
    lines: keep(found.lines),
    close: keep(found.close),
    parts: found.parts.map((p) => {
      const left = keep(p.lines);
      return left.length === p.lines.length ? p : { ...p, lines: left, ...(left.length === 0 ? { kind: "unsure" as const, missed: undefined } : {}) };
    }),
  };
}
