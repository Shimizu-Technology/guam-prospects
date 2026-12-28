import { useEffect, useState } from "react";
import type { Product } from "./data";
import type { Found } from "./lookup";

/*
 * The search knows a lot of words, so it comes on its own, just after the page. The box works from the start:
 * whatever is typed before the search arrives stays there, and is looked up when it does.
 */
type LookUp = (text: string, as?: string) => Found;
type WhileTyping = (text: string, found: Found) => Found | undefined;
let ready: LookUp | undefined;
let begun: WhileTyping | undefined;
let turnedDown: ((text: string, item: Product) => boolean) | undefined;
let movedOn: typeof turnedDown;
let namedByNo: ((text: string, items: Product[]) => string[]) | undefined;
let coming: Promise<void> | undefined;
export const load = () =>
  (coming ??= import("./typing").then(
    (m) => {
      ready = m.lookUp;
      begun = m.whileTyping;
      turnedDown = m.turnedDown;
      movedOn = m.movedOn;
      namedByNo = m.nearANo;
    },
    (error: unknown) => {
      coming = undefined;
      throw error;
    },
  ));

/** Whether these words turn this drink down. It comes with the search, so until then nothing is. */
export const refuses = (text: string, item: Product): boolean => turnedDown?.(text, item) ?? false;

/** The drinks named near a "no" that are still among these. */
export const nearANo = (text: string, items: Product[]): string[] => namedByNo?.(text, items) ?? [];

/** Whether these words, in the Ask box, turn this drink down or have moved on to something else. */
export const leaves = (text: string, item: Product): boolean => movedOn?.(text, item) ?? false;

/** The search, once it's here. `failed` when it couldn't be fetched; the next letter typed tries again. */
export function useSearch(query: string): { lookUp?: LookUp; whileTyping?: WhileTyping; failed: boolean } {
  const [state, setState] = useState({ here: ready !== undefined, failed: false });
  useEffect(() => {
    if (state.here) return;
    let gone = false;
    const get = () =>
      load().then(
        () => !gone && setState({ here: true, failed: false }),
        () => !gone && setState({ here: false, failed: true }),
      );
    // With nothing typed yet, the page finishes drawing first.
    const wait = query ? 0 : window.setTimeout(get, 400);
    if (query) void get();
    return () => {
      gone = true;
      window.clearTimeout(wait);
    };
  }, [query, state.here]);
  return { lookUp: ready, whileTyping: begun, failed: state.failed };
}
