/** One search result as a short line: "=" for matches, "~" for closest. */
export const shows = (a) =>
  [a.named.length && `= ${a.named.join(" ")}`, a.closest.length && `~ ${a.closest.join(" ")}`, !a.rows.length && "none", a.unsure && "can't tell", a.island && `on ${a.island}`, a.see && `see ${a.see}`].filter(Boolean).join("; ");
export const LINE = "\nCan you help with this?";
/** The message, or how it carries their own text. */
export const says = (q, text) => (text === q ? "as typed" : text === q + LINE ? "as typed, then the line" : text);
