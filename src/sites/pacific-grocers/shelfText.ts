/**
 * Formats a buyer's typed shelf query into at most two clean stenciled lines
 * for the plain question-marked carton inside the empty shelf gap.
 */
export function formatCartonLines(raw: string, maxPerLine: number): string[] {
  const clean = raw.trim().replace(/\s+/g, " ");
  if (!clean) return [];

  const withQ = clean.endsWith("?") ? clean : `${clean}?`;
  const words = withQ.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const piece = word.length > maxPerLine ? `${word.slice(0, maxPerLine - 1)}…` : word;
    if (!current) {
      current = piece;
      continue;
    }
    if (current.length + 1 + piece.length <= maxPerLine) {
      current = `${current} ${piece}`;
    } else {
      lines.push(current);
      current = piece;
      if (lines.length === 2) break;
    }
  }

  if (lines.length < 2 && current) {
    lines.push(current);
  }

  if (lines.length === 2) {
    const joined = lines.join(" ");
    const last = lines[1];
    if (last !== undefined && joined.length < withQ.length) {
      lines[1] = last.length >= maxPerLine ? `${last.slice(0, maxPerLine - 1)}…` : `${last}…`;
    }
  }

  return lines.slice(0, 2);
}
