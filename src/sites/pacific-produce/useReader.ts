import { useEffect, useSyncExternalStore } from "react";
import type { Item } from "./data";
import type { Heard } from "./find";

/** `typing` is while the last word may not be finished. */
type Reader = (query: string, typing?: boolean) => Heard<Item>;

let reader: Reader | "failed" | null = null;
let loading = false;
let another: ((words: string, picked: { item?: Item; about?: string }) => false | "another" | "no") | undefined;
let inside: ((words: string, item: Item) => boolean) | undefined;

/** True when their words turn down something that could be in the picked food. */
export const asksInside = (words: string, item: Item) => inside?.(words, item) ?? false;
/** Whether their words in the sheet name another food than the one picked. Until the reader is here, nobody is asked. */
export const namesAnother = (words: string, picked: { item?: Item; about?: string }) => another?.(words, picked) ?? false;
const watching = new Set<() => void>();

/** Fetches what reads a search, once. After a failure the next call tries again. */
export function loadReader(): void {
  if (loading || typeof reader === "function") return;
  loading = true;
  const done = (now: Reader | "failed") => {
    reader = now;
    loading = false;
    watching.forEach((tell) => tell());
  };
  import("./reader").then(
    (file) => {
      another = file.namesAnother;
      inside = file.asksInside;
      done(file.hear);
    },
    () => done("failed"),
  );
}

const watch = (tell: () => void) => {
  watching.add(tell);
  return () => watching.delete(tell);
};

/** The reader, `null` while it loads, or "failed". The search box never waits for it, so nothing typed is lost. */
export function useReader(wanted: boolean): Reader | "failed" | null {
  useEffect(() => {
    if (wanted) loadReader();
  }, [wanted]);
  return useSyncExternalStore(watch, () => reader);
}
