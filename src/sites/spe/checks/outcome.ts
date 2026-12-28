import { search } from "../find";

/** Where a search leads, in one line: the lines it shows. The question is always what was typed, so there is nothing more to say here. */
export function outcome(query: string): string {
  const { found, exact, alcohol, diet, topic, also, rest, held, hold, left, unlisted = [] } = search(query);
  const beside = also?.filter((part) => !unlisted.includes(part));
  const lines = found.length > 4 ? `all ${found.every(({ line }) => line.group === "food") ? "food" : found.every(({ line }) => line.group === "goods") ? "supplies" : "lines"}` : found.map(({ line, maybe, subject }) => line.id + (maybe ? "?" : "") + ("as" in subject && subject.as ? ` as ${subject.as}` : "")).join(" ");
  return [
    lines || "nothing",
    found.length > 0 && !exact && "close",
    alcohol && "alcohol",
    left ? "left out" : diet && "diet",
    held && "unsure",
    hold && `hold ${hold.join(" | ")}`,
    topic,
    rest && "whole message",
    beside?.length && `also ${beside.join(" | ")}`,
    unlisted.length > 0 && `not listed ${unlisted.join(" | ")}`,
  ]
    .filter(Boolean)
    .join(" · ");
}
