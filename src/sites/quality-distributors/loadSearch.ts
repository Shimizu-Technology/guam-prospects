import { useEffect, useState } from "react";

/** The search and its word lists come in their own file, so no page waits for them. */
type Search = typeof import("./search");
let ready: Search | undefined;
let coming: Promise<Search> | undefined;

/** The search, if it's here. */
export const searchNow = () => ready;

export function load(): Promise<Search> {
  coming ??= import("./search").then(
    (search) => (ready = search),
    (error: unknown) => {
      // The next letter typed tries again.
      coming = undefined;
      throw error;
    },
  );
  return coming;
}

/** The search as soon as it's here. Until then `late` says whether it failed, and what's typed can still be asked. */
export function useSearch(query: string): { search?: Search; late: boolean } {
  const [search, setSearch] = useState(() => ready);
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (search) return;
    let here = true;
    load().then(
      (it) => here && setSearch(() => it),
      () => here && setLate(true),
    );
    return () => {
      here = false;
    };
  }, [search, query]);
  return { search, late };
}
