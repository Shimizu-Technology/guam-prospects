/**
 * Formats a buyer's typed shelf query into at most two clean stenciled lines
 * for the plain question-marked carton inside the empty shelf gap, preserving
 * generous horizontal breathing room inside the dashed carton border.
 */
export function formatCartonLines(raw: string, maxPerLine: number): string[] {
  const clean = raw.trim().replace(/\s+/g, " ");
  if (!clean) return [];

  const withQ = clean.endsWith("?") ? clean : `${clean}?`;
  const words = withQ.split(" ");
  const lines: string[] = [];
  let current = "";
  let consumedAll = true;

  for (let idx = 0; idx < words.length; idx += 1) {
    const word = words[idx] ?? "";
    const piece = word.length > maxPerLine ? `${word.slice(0, maxPerLine - 1)}…` : word;
    if (word.length > maxPerLine && idx < words.length - 1) consumedAll = false;

    if (!current) {
      current = piece;
      continue;
    }
    if (current.length + 1 + piece.length <= maxPerLine) {
      current = `${current} ${piece}`;
    } else {
      lines.push(current);
      if (lines.length === 2) {
        consumedAll = false;
        current = "";
        break;
      }
      current = piece;
    }
  }

  if (lines.length < 2 && current) {
    lines.push(current);
  }

  if (!consumedAll && lines.length === 2) {
    const last = lines[1] ?? "";
    if (!last.endsWith("…")) {
      lines[1] = last.length >= maxPerLine ? `${last.slice(0, maxPerLine - 1)}…` : `${last}…`;
    }
  }

  return lines.slice(0, 2);
}
