import { ASK_WHICH, BY_NAME, covers, NO_LID, RIMS, type LidKind } from "./fit";
import { codeOf, item, subjectOf, type Subject } from "./lib";

/* ---------- The pair table ---------- */

export type Family = "clear" | "hot" | "tub" | "foam" | "squat" | "portion" | "bowl" | "container";
export interface CupLids {
  /** Every version of the cup. */
  ids: number[];
  family: Family;
  /** Its ounces. A "12–14 oz" cup has both ends. */
  low: number;
  high: number;
  mm?: number;
  /** Only the lids listed for this cup, each with its versions. */
  lids: number[][];
  /** The list gives the same ounces for these lids, and doesn't say they fit. */
  open?: boolean;
  /** Its lids are left out, because the list doesn't say what they're made of and the buyer ruled something out. */
  unsaid?: "material" | "kind of plastic" | "color" | "origin" | "brand" | "opening";
  /** They asked about the opening, and these lids are listed with nothing about one. */
  ask?: number[][];
  /** The kind of lid they asked for: "flat lid without a hole". */
  wants?: string;
}
const KIND_OF = { clear: "clear", paper: "hot", tub: "tub" } as const;
const ounces = (id: number) => (item(id).size ?? "").match(/\d+/g)!.map(Number);
const byName = (id: number): Family => (/^Styrofoam food bowl/.test(item(id).title) ? "bowl" : /food container/.test(item(id).title) ? "container" : /^Styrofoam/.test(item(id).title) ? "foam" : /^Squat/.test(item(id).title) ? "squat" : /^Portion/.test(item(id).title) ? "portion" : "hot");
const named = (cup: number, lids: number[]): CupLids => ({ ids: [cup], family: byName(cup), low: Math.min(...ounces(cup)), high: Math.max(...ounces(cup)), lids: lids.map((id) => [id]) });
/** Every cup and container sold without its lid, and the lids the list gives for it. The chart and the search both read the same lists. */
export const PAIRS: CupLids[] = [
  ...RIMS.flatMap((rim) => rim.cups.map((cup): CupLids => ({ ids: cup.ids, family: KIND_OF[rim.kind], low: cup.low ?? cup.oz, high: cup.oz, mm: rim.mm, lids: rim.lids.filter((lid) => covers(lid, cup)).map((lid) => lid.ids), open: rim.lids.every((lid) => lid.noRim) || undefined }))),
  ...BY_NAME.flatMap((set) => set.pairs).flatMap((pair) => pair.cups.map((cup) => named(cup, pair.lids))),
  ...ASK_WHICH.flatMap((pair) => pair.cups.map((cup) => ({ ...named(cup, pair.lids), open: true }))),
  ...NO_LID.map((cup) => named(cup, [])),
];
/** What kind of lid each one is. */
export const LID_KIND = new Map<number, LidKind | "straw" | "plain">([
  ...PAIRS.flatMap((cup) => cup.lids.flat()).map((id) => [id, /straw hole/.test(item(id).title) ? "straw" : "plain"] as const),
  ...RIMS.flatMap((rim) => rim.lids.flatMap((lid) => lid.ids.map((id) => [id, lid.kind] as const))),
]);

/** What a lid's own listing says about its opening. Most say nothing. */
export function openingOf(id: number): "none" | "straw" | "sip" | undefined {
  const { title } = item(id);
  return /\bno hole\b/i.test(title) ? "none" : /\bstraw hole\b/i.test(title) ? "straw" : /\bsipper\b/i.test(title) ? "sip" : undefined;
}

/* ---------- Asking about a cup or lid with two versions ---------- */

/** What tells two codes of one paper cup apart. */
export const versionOf = (id: number) => (/white$/i.test(item(id).title) ? "white" : /generic$/i.test(item(id).title) ? "generic" : "");
/** The list calls the second one "Generic" and gives no color for it. */
export const GENERIC = "Generic cups have no color listed.";

/** A cup that was picked, for a question about its lid. A size with a white and a generic code names both. */
export const cupNamed = (ids: number[], what: string) => (ids.length > 1 ? `the ${item(ids[0]!).size} ${what} (${ids.map((id) => `${codeOf(id)} ${versionOf(id)}`).join(" or ")})` : codeOf(ids[0]!));

/** The question for a lid once the cup is known. Only a cup the buyer picked goes in it. */
export function fitQuestion(lid: number, cup: string, sure: boolean): string {
  return sure ? `Do you have ${codeOf(lid)} for ${cup}, and what does it cost?` : `Does ${codeOf(lid)} fit ${cup}? What does it cost, and do you have it now?`;
}

/** White and generic versions of one cup ask which one first. `question` is for a lid beside a cup that was picked. */
export function pairSubject(ids: number[], rim?: string, question?: string): Subject {
  const kinds = ids.map(item);
  const base = subjectOf(kinds[0]!);
  if (question) base.question = question;
  if (ids.length > 1) {
    const kind = (title: string) => /white|generic|black/i.exec(title)?.[0] ?? title;
    const codes = [...new Set(ids.map(codeOf))];
    base.name = base.name.replace(/, (white|generic|black)$/i, "");
    base.rows = base.rows.map(([label, value]) => {
      if (label === "Item") return [label, `${value.replace(/, (white|generic|black)$/i, "")}, ${kinds.map((k) => kind(k.title).toLowerCase()).join(" or ")}`];
      if (label === "Code" && codes.length > 1) return ["Codes", kinds.map((k) => `${kind(k.title)}: ${codeOf(k.id)}`).join(", ")];
      return [label, value];
    });
  }
  base.rows = base.rows.filter(([label]) => label !== "Listed note");
  const withRim = (rows: Subject["rows"]) => (rim && !rows.some(([, v]) => v.includes(rim)) ? [...rows.slice(0, 2), ["Rim", rim] as [string, string], ...rows.slice(2)] : rows);
  base.rows = withRim(base.rows);
  if (new Set(ids.map(codeOf)).size > 1) {
    base.question = "Which do you have now, white or generic, and what do they cost?";
    base.pick = { kind: "versions", of: ids.map((id) => ({ label: versionOf(id).replace(/^./, (c) => c.toUpperCase()), code: codeOf(id), subject: { ...subjectOf(item(id)), rows: withRim(subjectOf(item(id)).rows.filter(([label]) => label !== "Listed note")) } })) };
  }
  return base;
}
