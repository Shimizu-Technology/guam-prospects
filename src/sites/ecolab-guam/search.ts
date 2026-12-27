import { find as search, namedIn, type Found } from "./find.ts";
import { needs } from "./needs.ts";
import { askAboutProduct as ask, type AskAbout, type Pack } from "./questions.ts";
import { ruledOut } from "./ruled-out.ts";
import type { Product } from "./data.ts";

/*
 * Everything that reads a search for products, in a file of its own that loads after the page. What reads a
 * search for danger is in safety.ts, which is part of the page and never waits for this one.
 */

/** If reading the words ever fails, the page says it can't tell. Their words stay in the box, and Ask still takes them. */
export function find(query: string): Found | null {
  try {
    return search(query);
  } catch {
    const asked = query.trim();
    return { asked, maybe: [], maybeStrips: false, rows: [], strips: false, unsure: [], needs: [], routes: [], without: new Set(), refused: new Set(), cant: [], notHere: [], both: [], none: [], others: false, softener: false, inside: new Map(), exact: false, shared: false, unknown: [], also: [], unread: true, understood: false, all: false };
  }
}

/** They tapped one item, then wrote something else: "no bleach, just the towels", "make that 2 cs Orange Force only". */
export function movedOn(item: string, text: string): boolean {
  const found = find(text);
  if (!found || found.all) return false;
  if (found.refused.has(item)) return true;
  const listed = found.rows.length > 0 ? found.rows : found.maybe;
  if (listed.some((p) => p.id === item) || ((found.strips || found.maybeStrips) && item === "strips")) return false;
  return (listed.length > 0 || found.strips) && /\b(?:only|just|instead|rather|actually|make (?:that|it)|switch|swap|scratch that|never ?mind|nvm|chang(?:e|ed) (?:my|our|the) (?:minds?|order))\b/i.test(text);
}

/** The Ask button on a row, or one of its packs, with what was typed. `closest` is a row shown because nothing fit all the words. */
export const askAboutProduct = (p: Product, typed = "", pack?: Pack, closest = false): AskAbout =>
  ask(p, typed, pack, closest, typed.trim() ? heard(p, typed) : undefined);

function heard(p: Product, typed: string) {
  try {
    return { names: namedIn(ruledOut(typed).rest).filter((n) => n.p.id === p.id).map((n) => n.says), silver: needs(typed).includes("silver") };
  } catch {
    return undefined;
  }
}
