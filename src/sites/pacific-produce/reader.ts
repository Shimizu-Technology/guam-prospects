import { ITEMS } from "./data";
import { makeFinder } from "./find";

/** What reads a search. It's bigger than the page around it, so it has its own file and loads when somebody reaches for the box. */
const finder = makeFinder(ITEMS);

/** If a search ever trips it, the page says it couldn't match the request, keeps their words and still lets them ask. */
export const hear = (typed: string, typing = false): ReturnType<typeof finder.hear> => {
  try {
    return typing ? finder.hearTyping(typed) : finder.hear(typed);
  } catch {
    return { kind: "need", matches: [], near: [] };
  }
};

/** Whether the words in the sheet are about another food than the one it opened with. If that trips, the sheet asks nothing. */
export const asksInside: typeof finder.asksInside = (words, item) => {
  try {
    return finder.asksInside(words, item);
  } catch {
    return false;
  }
};
export const namesAnother: typeof finder.namesAnother = (words, picked) => {
  try {
    return finder.namesAnother(words, picked);
  } catch {
    return false;
  }
};
