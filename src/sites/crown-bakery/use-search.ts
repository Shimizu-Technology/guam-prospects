import { useEffect, useState } from "react";

/** A part of the site that's fetched apart from the page. `use` gives null until it's here, and keeps trying when there's no signal for a moment. */
function later<T>(fetch: () => Promise<T>) {
  let loaded: T | null = null;
  const load = () => fetch().then((part) => (loaded = part));
  function use(wanted: boolean): T | null {
    const [, setReady] = useState(loaded !== null);
    useEffect(() => {
      if (loaded || !wanted) return;
      let here = true;
      let again = 0;
      const get = () =>
        load().then(
          () => here && setReady(true),
          () => here && (again = window.setTimeout(get, 2000)),
        );
      void get();
      return () => {
        here = false;
        window.clearTimeout(again);
      };
    }, [wanted]);
    return loaded;
  }
  return { load, use };
}

/** The search, with the words it knows. What's typed before it's here stays in the box and is read as soon as it is. */
const search = later(() => import("./search"));
export const loadSearch = search.load;
export const useSearch = search.use;

/** The sheet. It's drawn on the tap once it's here, so Back always has something to close. */
const sheet = later(() => import("./Ask"));
export const loadAsk = sheet.load;
export const useAsk = sheet.use;
