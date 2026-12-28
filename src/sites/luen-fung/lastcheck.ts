import { refusals, ruledOut } from "../../kit/guard";
import { readPack, spellOut } from "./plain";
import type { Found, Line } from "./find";

/** Everything a row prints. "Head off" says there's no head, so it doesn't count as printing one. */
const printed = (l: Line) => `${l.description} ${spellOut(l.description)} ${l.brand} ${l.packSize} ${readPack(l)}`.replace(/\b(?:head|shell|tail|skin|bone)s?[ -](?:off|out)\b/gi, " ").replace(/\bless (?=[a-z])/gi, "low "); // LESS SODIUM is less of the sodium, and still soy sauce.
const HAS_NO = /\b(?:non?|not|without|w\/o(?:ut)?|less)\b/;
/**
 * Non-food is one of our own shelves, and no no to food. In "PLASTIC TRASH BAG TALL 13 GAL -ING002740016", typed as it's
 * printed, the dash belongs to the number. And the NO in "PLASTIC STRAW FLEXIBLE NO WRAP" is part of its name.
 */
const said = (typed: string, rows: Line[]) =>
  rows.reduce((text, l) => {
    const name = l.description.toLowerCase();
    return HAS_NO.test(name) && text.includes(name) ? text.replace(name, name.replace(new RegExp(HAS_NO, "g"), "with")) : text;
  }, typed.toLowerCase())
    // "Shrimp no tails 16/20": the count is what they want.
    .replace(/\b((?:heads?|tails?|shells?)(?:[ -]o(?:n|ff))?) (?=\d+ ?[/-] ?\d+)/g, "$1, ")
    .replace(/\bnon[- ]?foods?\b/gi, "shelf").replace(/(?<=\s)-([a-z][a-z\d]+)/gi, (code: string, number: string) => (rows.some((l) => l.description.toLowerCase().includes(code.toLowerCase())) ? number : code));

/** Whether what they wrote turns this one down. The Ask form asks about it before the preview. */
export const turnsDown = (text: string, line: Line) => ruledOut(said(text, [line]), printed(line));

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
  if (refused.length === 0) return found;
  // "No soy sauce and jasmine rice" is a no to both, so the second half is nothing to look up, whatever it came up with.
  const no = refused.map((stems) => new RegExp(`^\\W*(?:(?:no|or|and|nor|any) )*${stems.map((w) => `${w.replace(/[^a-z0-9]/g, "")}[a-z]*`).join("\\W+")}\\W*$`, "i"));
  if (found.parts.some((p) => p.lines.length > 0 && no.some((is) => is.test(p.typed)))) {
    const parts = found.parts.map((p) => (no.some((is) => is.test(p.typed)) ? { ...p, kind: "unsure" as const, lines: [], missed: undefined, gone: undefined } : p));
    if (parts.every((p) => p.lines.length === 0)) return { ...found, kind: "unsure", lines: [], close: [], parts: [], leftOut: [], missed: undefined, gone: undefined, guess: false, no: true };
    return lessRefused({ ...found, parts, no: true }, typed, typing);
  }
  const read = new Map<Line, boolean>();
  const out = (l: Line) => {
    let is = read.get(l);
    if (is === undefined) read.set(l, (is = ruledOut(words, printed(l), typing)));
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
