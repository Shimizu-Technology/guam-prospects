import { useCallback, useEffect, useState } from "react";

type Finder = typeof import("./search");
let ready: Finder | undefined;
let coming: Promise<Finder> | undefined;

/** The search and its word lists come down on their own, so no page waits for them to draw. */
export function loadFinder(): Promise<Finder> {
  coming ??= import("./search").then(
    (all) => (ready = all),
    (error: unknown) => {
      coming = undefined;
      throw error;
    },
  );
  return coming;
}
/** For what only shows once there's an answer, so the search is already here. */
export const finder = () => ready!;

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
