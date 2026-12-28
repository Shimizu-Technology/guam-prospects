import { saysNo } from "../../kit/diet";
import { alsoCalled } from "./names";
import { spellOut } from "./plain";
import { plainText } from "./read";
import { lessRefused } from "./lastcheck";
import type { Found, Line, OrderPart } from "./find";

/**
 * A name that's only half typed. "Ice cr" and "ox" are on their way to something, so while someone's typing any
 * beginning of a listed name finds it, and nothing's called missing until they've stopped.
 */

const simple = (text: string) => plainText(text).replace(/'/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const known = new Map<string, string[]>();
/** Every way of saying what a line is, each to be read from its first letter. */
function namesOf(line: Line): string[] {
  let names = known.get(line.id);
  if (!names) {
    const printed = [line.description, `${line.brand} ${line.description}`, `${line.description} ${line.brand}`, spellOut(line.description), ...alsoCalled(line.description), line.itemNumber];
    known.set(line.id, (names = [...new Set(printed.map(simple))].filter(Boolean)));
  }
  return names;
}
const ASKING = /^(?:(?:hi|hello|hey|please|pls|need|want|send|get|we|i|can|could|you|do|have|sell|carry|looking for|any|some|the|a|an|\d{1,3} (?:cs|cases?|bx|box(?:es)?|x) (?:of )?|\d{1,3} (?=[a-z]{2})) ?)+(?=[a-z\d])/;

/** The lines with a name, or a word in one, that starts the way this does. */
export function startingWith(all: Line[], typed: string): Line[] {
  const whole = simple(typed);
  const at = (said: string) => {
    if (!said) return [];
    const first = all.filter((l) => namesOf(l).some((name) => name.startsWith(said)));
    // "No" may be the start of "noodle". "No c" is a no, unless it's how a name begins.
    if (saysNo(typed)) return first;
    const inside = all.filter((l) => !first.includes(l) && namesOf(l).some((name) => name.includes(` ${said}`)));
    if (first.length + inside.length > 0) return [...first, ...inside];
    const words = said.split(" ");
    return words.length < 2 ? [] : all.filter((l) => namesOf(l).some((name) => words.every((w) => ` ${name}`.includes(` ${w}`))));
  };
  const found = at(whole);
  return found.length > 0 ? found : at(whole.replace(ASKING, ""));
}

const failed = ({ kind, lines, missed }: Pick<OrderPart, "kind" | "lines" | "missed">) => !!missed || kind === "none" || kind === "unsure" || (kind === "closest" && lines.length > 0);

/** "Ramen no" may be on its way to "ramen noodles", so while they're typing it's still only "ramen". */
export const asFar = (typed: string, typing: boolean) => (typing ? typed.replace(/(?<=[a-z\d]) +(?:n|no|not|non) *$/i, "") : typed);

/** The answer while they're typing, and once they've stopped. `wait` says there's nothing to say yet. */
export function asTyped(all: Line[], typed: string, found: Found, typing: boolean): { found: Found; wait: boolean } {
  const answer = soFar(all, typed, found, typing);
  // Nothing's added after this, so whatever got here, a row that prints what they said no to doesn't reach the page.
  const kept = lessRefused(answer.found, typed, typing);
  const none = kept !== answer.found && kept.lines.length + kept.close.length + kept.parts.length === 0;
  return { found: kept, wait: answer.wait || (typing && none) };
}
function soFar(all: Line[], typed: string, found: Found, typing: boolean): { found: Found; wait: boolean } {
  const fails = (a: Found) => !!a.guess || !!a.missed || !!a.gone || !!a.unlisted || !!a.unclear || a.kind === "none" || a.kind === "unsure" || a.kind === "closest" || a.parts.some((p) => !!p.gone || !!p.cant || failed(p));
  const says = (a: Found) => ({ found: a, wait: typing && fails(a) });
  if (!typed.trim()) return { found, wait: false };
  const starts = startingWith(all, typed);
  // "Cater" may be a catering pan, or a question about catering. It's answered once they've stopped.
  if (found.kind === "service" && (!typing || starts.length === 0)) return { found, wait: false };
  const nothing = !found.guess && found.lines.length + found.close.length === 0 && found.parts.every((p) => p.lines.length === 0);
  const refused = saysNo(typed) || found.no || found.leftOut.length > 0;
  const only = (kind: "all" | "closest"): Found => ({ kind, lines: starts, close: [], leftOut: [], facts: [], parts: [], produce: false, no: false, guess: false });
  if (starts.length > 0) {
    if (!typing) return { found: nothing && !refused && (found.kind === "none" || found.kind === "unsure") && !found.produce && found.facts.length === 0 && /[a-z]$/i.test(typed.trim()) ? only("closest") : found, wait: false };
    if (found.kind !== "all") return { found: only("all"), wait: false };
    const shown = new Set([...found.lines, ...found.close]);
    const more = starts.filter((l) => !shown.has(l));
    return says(more.length > 0 ? { ...found, close: [...found.close, ...more] } : found);
  }
  // "Forks, nap": the last of an order is still being typed.
  const last = found.parts.at(-1);
  if (typing && last && failed(last) && !saysNo(last.typed)) {
    const its = startingWith(all, last.typed);
    if (its.length > 0) return says({ ...found, unclear: undefined, parts: [...found.parts.slice(0, -1), { ...last, kind: "all", lines: its, missed: undefined }] });
  }
  return says(found);
}
/** Whether a part has something to say that can wait until they've stopped. */
export const partWaits = (p: OrderPart) => !!p.gone || !!p.cant || failed(p);
