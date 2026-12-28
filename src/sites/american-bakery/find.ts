/**
 * The search and its word lists load apart from the pages, so nobody waits for them to see the bread.
 */
import type { Found } from "./search";
export type { Found };
export type Find = typeof import("./search").find;
export type MovedOn = typeof import("./search").movedOn;

let loaded: Find | null = null;
let begun: typeof import("./search").soFar | undefined;
let turned: MovedOn = () => false;
let coming: Promise<Find> | undefined;

/** The search, if it's already here. */
export const ready = () => loaded;

/** Whether what they wrote is about another bread than the one they tapped. No until the search is here. */
export const movedOn: MovedOn = (text, from) => {
  try {
    return turned(text, from);
  } catch {
    return false;
  }
};

/** If the search ever breaks on something, the page stays up, the words stay in the box, and they can still ask. */
const BROKE: Found = { line: "We couldn’t search for that. Ask us.", unsure: true, breads: [], near: [] };
const safely =
  (find: Find): Find =>
  (query) => {
    try {
      return find(query);
    } catch {
      return BROKE;
    }
  };

/** The answer while a word is still being typed, or null when it's too soon to say. */
export const soFar = (text: string, find: Find): Found | null => {
  try {
    return begun ? begun(text, find) : find(text);
  } catch {
    return null;
  }
};

export function loadSearch(): Promise<Find> {
  coming ??= import("./search").then(
    (m) => {
      turned = m.movedOn;
      begun = m.soFar;
      return (loaded = safely(m.find));
    },
    (e: unknown) => {
      // The next search tries again.
      coming = undefined;
      throw e;
    },
  );
  return coming;
}
