import { useEffect, useState } from "react";
import { readAhead, type Line } from "./find";
import { wordsFor, type CatalogItem } from "./sort";

let lines: Line[] | null = null;
let loading: Promise<Line[]> | null = null;

/** Reads each line once ahead of time, half a frame's worth at a time, so the first letter typed is as quick as the tenth. */
function warm(all: Line[]) {
  let at = 0;
  const step = () => {
    const stop = performance.now() + 8;
    while (at < all.length && performance.now() < stop) {
      const line = all[at];
      if (line) readAhead(line);
      at += 1;
    }
    if (at < all.length) window.setTimeout(step, 8);
  };
  window.setTimeout(step, 900);
}

/** Fetches the 2,239-line list the first time anyone needs it. */
export function loadList(): Promise<Line[]> {
  loading ??= import("./catalog.json").then(
    (file) => {
      lines = (file.default.items as CatalogItem[]).map((item) => {
        const words = wordsFor(item);
        return { ...item, places: words.length ? words : ["rest"] };
      });
      warm(lines);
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
