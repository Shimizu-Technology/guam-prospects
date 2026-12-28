/**
 * The search and its word lists load apart from the pages, so nobody waits for them to see the bread.
 */
import type { Bread } from "./data";
import type { Found } from "./search";
export type { Found };
export type Find = typeof import("./search").find;
export type MovedOn = typeof import("./search").movedOn;

let loaded: Find | null = null;
let begun: typeof import("./search").soFar | undefined;
let turned: MovedOn | undefined;
let refusing: typeof import("./search").refuses | undefined;
let coming: Promise<Find> | undefined;

/** The search, if it's already here. */
export const ready = () => loaded;

/** Words that may turn the bread down, for when the search never came. The sheet only asks, so it's no harm when they don't. */
const MAY_REFUSE = /(?<!\p{L})(?:no|not|none|without|minus|except|skip|hold|cancel|stop|drop|instead|rather|only|w\/o|\p{L}+n['’]?t)(?!\p{L})/iu;

/** Whether what they wrote turns down the bread they tapped, or is about another one. */
export const movedOn: MovedOn = (text, from) => {
  try {
    return turned ? turned(text, from) : MAY_REFUSE.test(text);
  } catch {
    return MAY_REFUSE.test(text);
  }
};
/** Whether a bread prints what they said no to: "pan de sal no 10 pc" and "10 to a pack". Such a bread never goes on a message by itself. */
export const refuses = (text: string, bread: Bread): boolean => {
  try {
    return !!refusing?.(text, bread);
  } catch {
    return MAY_REFUSE.test(text);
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
      refusing = m.refuses;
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
