import type { Found } from "./find";

/** Nothing listed and nothing lost: their words, and a way to ask. */
export const unread = (text: string, refused = true): Found => ({ text, items: [], like: [], respelled: false, started: false, whole: false, untold: false, unsure: false, known: false, refused, left: [], food: false, none: false, browse: false, tool: false, missing: [] });

/** If the search ever breaks on something they typed, the page stays up with their words in the box, and says it couldn't match them. */
export const safely =
  <P>(find: (products: P, text: string, typing?: boolean) => Found) =>
  (products: P, text: string, typing = false): Found => {
    try {
      return find(products, text, typing);
    } catch (error) {
      console.error(error);
      return unread(text, false);
    }
  };
