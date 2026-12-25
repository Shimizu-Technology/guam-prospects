/** Lowercase, no accents, and every hyphen, slash, apostrophe or dot treated as a buyer would type it. */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’‘`.™®©]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** True when the two words differ by one letter added, dropped, changed or swapped with its neighbor. */
function oneSlipApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  if (i === a.length && i === b.length) return true;
  const restA = a.slice(i);
  const restB = b.slice(i);
  if (restA.slice(1) === restB.slice(1)) return true;
  if (restA.slice(1) === restB || restA === restB.slice(1)) return true;
  return restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2);
}

/**
 * Find items by every word typed, in any order. Exact word starts win; only when nothing
 * matches does it forgive one slip per word of four letters or more ("lavaza", "earl gray").
 */
export function searchItems<T>(items: readonly T[], query: string, textOf: (item: T) => string): T[] {
  const words = fold(query).split(" ").filter(Boolean);
  if (words.length === 0) return [...items];
  const indexed = items.map((item) => {
    const text = fold(textOf(item));
    return { item, joined: text.replace(/ /g, ""), tokens: text.split(" ") };
  });
  const starts = (tokens: string[], word: string) => tokens.some((t) => t.startsWith(word));
  const exact = indexed.filter(({ tokens }) => words.every((w) => starts(tokens, w)));
  if (exact.length > 0) return exact.map(({ item }) => item);

  // "7up" for "7 Up", "poundcake" for "pound cake".
  const run = words.join("");
  const joined = run.length >= 3 ? indexed.filter((entry) => entry.joined.includes(run)) : [];
  if (joined.length > 0) return joined.map(({ item }) => item);

  return indexed
    .filter(({ tokens }) =>
      words.every(
        (w) =>
          starts(tokens, w) ||
          (w.length >= 4 && tokens.some((t) => oneSlipApart(w, t) || (t.length > w.length && oneSlipApart(w, t.slice(0, w.length))))),
      ),
    )
    .map(({ item }) => item);
}
