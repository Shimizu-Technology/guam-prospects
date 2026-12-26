import { useEffect, useState } from "react";

type Search = typeof import("./search");
let loaded: Search | null = null;

/** The search, with the words it knows. It's fetched apart from the page. */
export const loadSearch = () => import("./search").then((search) => (loaded = search));

/** The search once it's here, or null. What's typed before then stays in the box and is read as soon as it is. */
export function useSearch(wanted: boolean): Search | null {
  const [search, setSearch] = useState(loaded);
  useEffect(() => {
    if (search || !wanted) return;
    let here = true;
    let again = 0;
    const get = () =>
      loadSearch().then(
        (found) => here && setSearch(found),
        // No signal for a moment. Their words are still in the box.
        () => here && (again = window.setTimeout(get, 2000)),
      );
    void get();
    return () => {
      here = false;
      window.clearTimeout(again);
    };
  }, [search, wanted]);
  return search;
}
