import { useCallback, useEffect, useState } from "react";
import type { Item } from "./lib";
import type { Answer } from "./search";

type Finder = typeof import("./search");
let ready: Finder | undefined;
let coming: Promise<Finder> | undefined;
let missed = false;
/** Safari never asks twice for a file that failed, even after a reload, so the second try is a file with another name. */
const fetchIt = (): Promise<Finder> => {
  if (!missed) return import("./search");
  // @ts-expect-error The same file under a second name, which only the bundler knows.
  return import("./search?again") as Promise<Finder>;
};

/** The search and its word lists come down on their own, so no page waits for them to draw. */
export function loadFinder(): Promise<Finder> {
  coming ??= fetchIt().then(
    (all) => (ready = all),
    (error: unknown) => {
      coming = undefined;
      missed = !missed;
      throw error;
    },
  );
  return coming;
}
/** One search, or null when it breaks. Everything the page draws from an answer is tried here first, so none of it can take the page down. */
export function looksUp(find: Finder, query: string, group?: string): Answer | null {
  try {
    const answer = find.search(query, group);
    for (const one of [answer, ...(answer.held ? [answer.held] : [])]) {
      find.heading(one, "");
      find.askAnyway(one);
      for (const part of one.parts?.map((each) => each.answer) ?? [one]) for (const row of [...part.found, ...part.near, ...part.more.flatMap((more) => more.items)]) drawn(find, row, part);
    }
    return answer;
  } catch {
    return null;
  }
}
function drawn(find: Finder, one: Item, answer: Answer) {
  find.codesLeft(one, answer);
  find.codesAsked(one, answer);
  find.askFor(one, answer);
  find.sizeLeft(one, answer);
}
/** For what only shows once there's an answer, so the search is already here. */
export const finder = () => ready!;
/** What the question form asks before the preview. False until the search is here. */
export const turnsDown = (text: string, rows: [string, string][]) => ready?.turnsDown(text, rows) ?? false;

/** The search, once it's here. What's typed before then stays in the box and is looked up as soon as it is. */
export function useFinder(): { find: Finder | undefined; failed: boolean; again: () => void } {
  const [find, setFind] = useState(ready);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    loadFinder().then(
      (all) => setFind(all),
      () => setFailed(true),
    );
  }, []);
  useEffect(load, [load]);
  const again = useCallback(() => {
    setFailed(false);
    load();
  }, [load]);
  return { find, failed, again };
}
