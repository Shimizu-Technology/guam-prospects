import { search } from "../find";

/** Where a search leads, in one line: the lines it shows, then how the message is written. */
export function outcome(query: string): string {
  const { found, alcohol, diet, topic, other } = search(query);
  const [first] = found;
  const plain = found.length > 0 && !first!.word && first!.text === undefined;
  const lines = plain && found.length > 4 ? `all ${found.every(({ line }) => line.group === "food") ? "food" : "supplies"}` : found.map(({ line, maybe }) => line.id + (maybe ? "?" : "")).join(" ");
  return [
    lines || "nothing",
    alcohol && "alcohol",
    diet && "diet",
    topic,
    !first ? ("product" in other ? "by name" : other.topic === "general" && other.brief ? "as typed, then help" : "as typed") : first.text !== undefined ? (first.brief ? "as typed, then help" : "as typed") : first.sized ? "short, sized" : "short",
  ]
    .filter(Boolean)
    .join(" · ");
}
