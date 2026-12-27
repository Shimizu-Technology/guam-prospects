import { search } from "../find";

/** Where a search leads, in one line: the lines it shows. The question is always what was typed, so there is nothing more to say here. */
export function outcome(query: string): string {
  const { found, exact, alcohol, diet, topic, also, rest, held, left } = search(query);
  const lines = found.length > 4 ? `all ${found.every(({ line }) => line.group === "food") ? "food" : found.every(({ line }) => line.group === "goods") ? "supplies" : "lines"}` : found.map(({ line, maybe }) => line.id + (maybe ? "?" : "")).join(" ");
  return [
    lines || "nothing",
    found.length > 0 && !exact && "close",
    alcohol && "alcohol",
    left ? "left out" : diet && "diet",
    held && "unsure",
    topic,
    rest && "whole message",
    also && `also ${also.join(" | ")}`,
  ]
    .filter(Boolean)
    .join(" · ");
}
