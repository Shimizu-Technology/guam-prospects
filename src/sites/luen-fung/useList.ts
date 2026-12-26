import { useEffect, useState } from "react";
import { readAhead, type Line } from "./find";
import { wordsFor, type CatalogItem } from "./sort";

let lines: Line[] | null = null;
let loading: Promise<Line[]> | null = null;

let read = false;
let soon = 0;
const waiting = new Set<() => void>();
/** Reads each line once, half a frame's worth at a time, so a search never holds up the door or the keyboard. */
function step(all: Line[], at = 0) {
  const stop = performance.now() + 8;
  let i = at;
  while (i < all.length && performance.now() < stop) {
    const line = all[i];
    if (line) readAhead(line);
    i += 1;
  }
  if (i < all.length) window.setTimeout(step, 4, all, i);
  else {
    read = true;
    waiting.forEach((tell) => tell());
  }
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

/** Fetches the 2,239-line list the first time anyone needs it. */
export function loadList(): Promise<Line[]> {
  loading ??= import("./catalog.json").then(
    (file) => {
      lines = (file.default.items as CatalogItem[]).map((item) => {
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

/** Whether the list has been read through, ready to search. Asking for it starts the reading. */
export function useRead(needed: boolean): boolean {
  const [ready, setReady] = useState(read);
  useEffect(() => {
    if (!needed || ready) return;
    const tell = () => setReady(true);
    if (read) return tell();
    waiting.add(tell);
    begin(0);
    return () => void waiting.delete(tell);
  }, [needed, ready]);
  return ready;
}
