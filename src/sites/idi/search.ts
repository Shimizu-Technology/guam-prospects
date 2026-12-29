import type { Pick } from "./afterNo";
import type { SheetId } from "./data";
import type { Found } from "./find";

export type Find = (typed: string, pick?: Pick) => Found;

/** The search has long word lists, so it loads apart from the pages. */
let search: Find | null = null;

export const ready = (): Find | null => search;
/** Whatever they type, a fault in the reading never takes the page down. It finds nothing, their words stay in the box, and they can still ask. */
const safely =
  (find: Find): Find =>
  (typed, pick) => {
    try {
      return find(typed, pick);
    } catch (fault) {
      console.error(fault);
      return { typed, matches: [], all: false, several: false, closest: [], byName: false, maybe: [], need: false, missed: [] };
    }
  };

let another: ((typed: string, tapped: string) => boolean) | null = null;
/** Whether what they wrote names another thing than the one they tapped. When the search isn't here, or can't tell, nobody is asked. */
export const namesAnother = (typed: string, tapped: string): boolean => {
  try {
    return another?.(typed, tapped) ?? false;
  } catch {
    return false;
  }
};

let there: ((typed: string, name: string) => boolean) | null = null;
/** Whether one line of what they typed asks for just this item. */
export const namedThere = (typed: string, name: string): boolean => {
  try {
    return there?.(typed, name) ?? false;
  } catch {
    return false;
  }
};

let picture: Picture | null = null;
type Picture = (typed: string, id: SheetId, pick?: Pick) => boolean;
/** Whether they turn down what's in a sheet's picture: croissants or pastries for Le Chef. Before the search is here, any "no" beside one is enough. */
export const noPicture: Picture = (typed, id, pick) => {
  if (!typed.trim()) return false;
  try {
    if (picture) return picture(typed, id, pick);
  } catch {
    // Without a reading, the picture goes.
  }
  return /cro|crs|past/i.test(typed) && turnsDown(typed);
};

const A_NO = /\b(?:no|not|non|without|w\/o|skip|minus|except|hold|cancel|drop|never|don['’]?t)\b|(?:^|\s)[-!][a-z]|\s[x>]\b/i;
/** Whether they've turned anything down, so a link from the search keeps their words. */
export const turnsDown = (typed: string): boolean => A_NO.test(typed);

let partway: ((typed: string, found: Found) => Found | null) | null = null;
/** What to show between two letters. Null while there's nothing to say yet. */
export const midway = (typed: string, found: Found): Found | null => {
  try {
    return partway?.(typed, found) ?? null;
  } catch {
    return null;
  }
};

/** Null when it couldn't load. The page then offers to try again, and asking still works. */
export const loadSearch = (): Promise<Find | null> =>
  import("./find").then(
    (m) => {
      another = m.namesAnother;
      there = m.namedThere;
      partway = m.midway;
      picture = m.noPicture;
      return (search = safely(m.find));
    },
    () => null,
  );

/** Safari remembers a file that failed and won't ask for it again, even on a fresh page, so each one is fetched anew first. */
export async function retrySearch() {
  const files = performance.getEntriesByType("resource").map((entry) => entry.name).filter((name) => /\/assets\/[^/]+\.js$/.test(name));
  const links = [...document.querySelectorAll<HTMLLinkElement>("link[rel=modulepreload]")].map((link) => link.href);
  await Promise.allSettled([...new Set([...files, ...links])].map((file) => fetch(file, { cache: "reload" })));
  // The words are in the address, so they're still in the box.
  window.location.reload();
}
