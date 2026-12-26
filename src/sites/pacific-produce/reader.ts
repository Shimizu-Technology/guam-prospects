import { ITEMS } from "./data";
import { makeFinder } from "./find";

/** What reads a search. It's bigger than the page around it, so it has its own file and loads when somebody reaches for the box. */
export const { hear } = makeFinder(ITEMS);
