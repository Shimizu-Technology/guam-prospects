import { find, namedIn, onlyNames } from "./find.ts";
import { needs } from "./needs.ts";
import { askAboutProduct as ask, type AskAbout, type Pack } from "./questions.ts";
import { ruledOut } from "./ruled-out.ts";
import type { Product } from "./data.ts";

/*
 * Everything that reads a search for products, in a file of its own that loads after the page. What reads a
 * search for danger is in safety.ts, which is part of the page and never waits for this one.
 */

export { find, onlyNames };

/** The Ask button on a row, or one of its packs, with what was typed. `closest` is a row shown because nothing fit all the words. */
export const askAboutProduct = (p: Product, typed = "", pack?: Pack, closest = false): AskAbout =>
  ask(p, typed, pack, closest, typed.trim() ? { names: namedIn(ruledOut(typed).rest).filter((n) => n.p.id === p.id).map((n) => n.says), silver: needs(typed).includes("silver") } : undefined);
