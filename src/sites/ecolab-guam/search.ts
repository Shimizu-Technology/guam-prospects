import { find as search, namedIn, type Found } from "./find.ts";
import { needs } from "./needs.ts";
import { askAboutProduct as ask, type AskAbout, type Pack } from "./questions.ts";
import { ruledOut } from "./ruled-out.ts";
import { PRODUCTS, type Product } from "./data.ts";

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
    return { asked, maybe: [], maybeStrips: false, rows: [], strips: false, unsure: [], needs: [], routes: [], without: new Set(), refused: new Set(), cant: [], notHere: [], both: [], none: [], others: false, softener: false, skin: false, leftNames: [], inside: new Map(), exact: false, shared: false, unknown: [], also: [], unread: true, understood: false, all: false };
  }
}

/** "Not this one", said about the item they tapped. */
const NOT_THIS = /\b(?:not|dont (?:want|need)|don['’]t (?:want|need)|instead of|rather than|forget|skip|cancel|drop|remove|without) (?:this|that|the first) (?:one|item|product)\b|\b(?:not|instead of|rather than|forget) this(?=\s*(?:$|[,.;!?\n]))/gi;
/**
 * They tapped one item, then wrote about something else: "no bleach, just the towels", "actually I need
 * Lime-A-Way instead, not this one". Any other product named in it counts, unless theirs is in it too.
 */
export function movedOn(item: string, typed: string, name = ""): boolean {
  const text = typed.replace(NOT_THIS, " ");
  if (text !== typed) return true;
  const found = find(text);
  if (!found || found.all) return false;
  if (found.refused.has(item)) return true;
  const listed = found.rows.length > 0 ? found.rows : found.maybe;
  const names = named(text);
  // Lime-A-Way was tapped, and now it's Scout: one row, two products.
  const inRow = names.filter((n) => n.p.id === item).map((n) => n.says);
  const tapped = PRODUCTS.find((p) => p.id === item);
  const inside = [...(tapped?.names ?? []), ...(tapped?.models ?? [])].find((says) => name === says || name === `${says} dish machine`);
  if (inside && inRow.length > 0 && !inRow.includes(inside) && !inRow.includes(tapped!.name)) return true;
  if (listed.some((p) => p.id === item) || inRow.length > 0 || ((found.strips || found.maybeStrips) && item === "strips")) return false;
  if (names.length > 0) return true;
  // "I need hand soap" is about something else. "Need this for the stainless counters" isn't.
  if (listed.length > 0 && !found.unsure.length && !/\b(?:this|it|these|them|for|with)\b/i.test(text) && /\b(?:need|want|order|send|get|looking for|\d+ ?(?:cs|cases?))\b/i.test(text)) return true;
  return (listed.length > 0 || found.strips) && /\b(?:only|just|instead|rather|actually|make (?:that|it)|switch|swap|scratch that|never ?mind|nvm|chang(?:e|ed) (?:my|our|the) (?:minds?|order))\b/i.test(text);
}

/** The products named in it that they don't say no to. */
function named(text: string) {
  try {
    return namedIn(ruledOut(text).rest);
  } catch {
    return [];
  }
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
