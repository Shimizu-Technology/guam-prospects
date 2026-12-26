import { search } from "../find";

/** Where a search leads, in one line: the lines it shows, then what the message carries and under which subject. */
export function outcome(query: string): string {
  const { found, exact, alcohol, diet, topic } = search(query);
  const [first] = found;
  const subject = first?.subject;
  const lines = found.length > 4 ? `all ${found.every(({ line }) => line.group === "food") ? "food" : found.every(({ line }) => line.group === "goods") ? "supplies" : "lines"}` : found.map(({ line, maybe }) => line.id + (maybe ? "?" : "")).join(" ");
  return [
    lines || "nothing",
    first && !exact && "close",
    alcohol && "alcohol",
    diet && "diet",
    topic,
    !subject || "topic" in subject ? "as typed, no subject" : "product" in subject ? "by name" : subject.text !== undefined ? (subject.lines.length > 1 ? "as typed, every line" : "as typed") : "short",
  ]
    .filter(Boolean)
    .join(" · ");
}
