import { codeOf, item, subjectOf, type Subject } from "./lib";

/** What tells two codes of one paper cup apart. */
export const versionOf = (id: number) => (/white$/i.test(item(id).title) ? "white" : /generic$/i.test(item(id).title) ? "generic" : "");
/** The list calls the second one "Generic" and gives no color for it. */
export const GENERIC = "Generic cups have no color listed.";

/** A cup that was picked, for a question about its lid. A size with a white and a generic code names both. */
export const cupNamed = (ids: number[], what: string) => (ids.length > 1 ? `the ${item(ids[0]!).size} ${what} (${ids.map((id) => `${codeOf(id)} ${versionOf(id)}`).join(" or ")})` : codeOf(ids[0]!));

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
