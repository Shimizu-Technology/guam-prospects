import { useLocation } from "react-router";
import { breadAt } from "./address";
import type { GroupId } from "./data";
import { kept } from "./kept";

const KEY = "ruled-out";
/** The search on the list of bread, while it rules something out. An empty one means they cleared it. */
export const ruleOut = (words: string) => kept.set(KEY, words);

/** Links to the list of bread. What they ruled out there stays out until they clear it. On the list itself, the whole search stays. */
export function useBreadAt() {
  const { pathname, search } = useLocation();
  const words = (pathname.startsWith(breadAt()) ? new URLSearchParams(search).get("q") : kept.get(KEY)) ?? "";
  return (show?: GroupId) => breadAt(words, show);
}
