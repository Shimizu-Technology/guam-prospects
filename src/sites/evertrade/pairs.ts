import { codeOf, item, subjectOf, type Subject } from "./lib";

/** What tells two codes of one paper cup apart. */
export const versionOf = (id: number) => (/white$/i.test(item(id).title) ? "white" : /generic$/i.test(item(id).title) ? "generic" : "");
/** The list calls the second one "Generic" and gives no color for it. */
export const GENERIC = "Generic cups have no color listed.";

/** White and generic versions of one cup are one question. `fits` is for a lid beside a cup it's listed for. */
export function pairSubject(ids: number[], rim?: string, fits = false): Subject {
  const kinds = ids.map(item);
  const base = subjectOf(kinds[0]!);
  if (fits) base.question = undefined;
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
  if (rim && !base.rows.some(([, v]) => v.includes(rim))) base.rows.splice(2, 0, ["Rim", rim]);
  return base;
}
