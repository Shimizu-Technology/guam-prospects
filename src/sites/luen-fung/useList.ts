import { useEffect, useState } from "react";
import { searchItems } from "../../kit/search";
import { searchText } from "./plain";
import { wordsFor, type CatalogItem, type PlaceId } from "./sort";

export interface Line extends CatalogItem {
  places: PlaceId[];
}

let lines: Line[] | null = null;
let loading: Promise<Line[]> | null = null;

/** What the search reads for each line, worked out the first time it's wanted. */
const texts = new Map<string, string>();
function textOf(line: Line): string {
  let text = texts.get(line.id);
  if (text === undefined) texts.set(line.id, (text = searchText(line, line.places.join(" "))));
  return text;
}

/** Reads each line once ahead of time, a few at a time, so the first letter typed is as quick as the tenth. */
function warm(all: Line[]) {
  let from = 0;
  const step = () => {
    searchItems(all.slice(from, from + 120), "zq", textOf);
    from += 120;
    if (from < all.length) window.setTimeout(step, 16);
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
    },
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
      () => here && setFailed(true),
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

const plainWord = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
const stem = (s: string) => (s.length > 3 ? s.replace(/(es|s)$/, "") : s);

/**
 * The kit's search, closest first. Lines that open with the first word typed go in ahead of
 * the rest, so among equals "beef" starts with beef and not beef-flavored noodles.
 */
export function findLines(all: Line[], typed: string): { found: Line[]; exact: boolean } {
  const words = typed.toLowerCase().split(/\s+/).map(plainWord).filter(Boolean);
  const first = stem(words[0] ?? "");
  const opens = (line: Line) => first.length > 2 && plainWord(line.description).startsWith(first);
  const found = searchItems(first ? [...all.filter(opens), ...all.filter((l) => !opens(l))] : all, typed, textOf);
  const top = plainWord(found[0] ? textOf(found[0]) : "");
  return { found, exact: words.every((w) => top.includes(stem(w))) };
}
