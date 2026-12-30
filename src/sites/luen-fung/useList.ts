import { useEffect, useState } from "react";
import type { Line } from "./find";
import { wordsFor, type CatalogItem } from "./sort";
// A file of its own, fetched when someone reaches for the list. As a module, the build packs shared code in with it.
import listFile from "./catalog.json?url";

/** The search is half of this site's code, and only the list needs it, so it comes with the list. */
type Search = typeof import("./find");
let search: Search | null = null;
let lines: Line[] | null = null;
let loading: Promise<Line[]> | null = null;

/** Getting ready early is only for speed. If it trips, the search still opens. */
function safely(work: () => void) {
  try {
    work();
  } catch {
    // The search says so itself when it's asked.
  }
}
let read = false;
let soon = 0;
const waiting = new Set<() => void>();
/** Reads each line once, half a frame's worth at a time, so a search never holds up the door or the keyboard. */
function step(all: Line[], at = 0) {
  const stop = performance.now() + 8;
  let i = at;
  while (i < all.length && performance.now() < stop) {
    const line = all[i];
    if (line) safely(() => search?.readAhead(line));
    i += 1;
  }
  if (i < all.length) window.setTimeout(step, 4, all, i);
  else look(all);
}
function look(all: Line[], at = 0) {
  const first = search?.FIRST_LOOKS[at];
  if (first) {
    safely(() => first(all));
    window.setTimeout(look, 4, all, at + 1);
    return;
  }
  read = true;
  waiting.forEach((tell) => tell());
}
function begin(wait: number) {
  if (read || !lines || soon < 0) return;
  window.clearTimeout(soon);
  const all = lines;
  soon = window.setTimeout(() => {
    soon = -1;
    step(all);
  }, wait);
}

async function fetchList(): Promise<CatalogItem[]> {
  const answer = await fetch(listFile);
  if (!answer.ok) throw new Error(`The list answered ${answer.status}`);
  return ((await answer.json()) as { items: CatalogItem[] }).items;
}

/** Fetches the 2,239-line list the first time anyone needs it. */
export function loadList(): Promise<Line[]> {
  loading ??= Promise.all([fetchList(), import("./find")]).then(
    ([items, found]) => {
      search = found;
      lines = items.map((item) => {
        const words = wordsFor(item);
        return { ...item, places: words.length ? words : ["rest"] };
      });
      // Straight away if someone has already typed. Otherwise once the door has gone up.
      begin(waiting.size > 0 ? 0 : 900);
      return lines;
    },
    (error: unknown) => {
      loading = null;
      throw error;
    }
  );
  return loading;
}
/** Fetches it ahead of time, as soon as someone reaches for it. */
export const getReady = () => void loadList().catch(() => undefined);

export function useList(needed: boolean): { list: Line[] | null; failed: boolean; retry: () => void } {
  const [list, setList] = useState(lines);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (!needed || list) return;
    let here = true;
    loadList().then(
      (all) => here && setList(all),
      () => here && setFailed(true)
    );
    return () => {
      here = false;
    };
  }, [needed, list, tries]);
  return {
    list,
    failed: failed && !list,
    retry: () => {
      setFailed(false);
      setTries((n) => n + 1);
    },
  };
}

/** The search, once the list has been read through and is ready for it. Asking for it starts the reading. */
export function useSearch(needed: boolean): Pick<Search, "findLines" | "asFar" | "asTyped" | "partWaits"> | null {
  const [ready, setReady] = useState(read);
  useEffect(() => {
    if (!needed || ready) return;
    const tell = () => setReady(true);
    if (read) return tell();
    waiting.add(tell);
    begin(0);
    return () => void waiting.delete(tell);
  }, [needed, ready]);
  return ready ? search : null;
}
