import type { PrintedItem } from "./art/Printed";
import { opening, type Ask } from "./ask";

export const PRINTABLE: { item: PrintedItem; label: string }[] = [
  { item: "cups", label: "Disposable cups" },
  { item: "jackets", label: "Java jackets" },
  { item: "tumblers", label: "Tumblers" },
  { item: "napkins", label: "Napkins" },
  { item: "packaging", label: "Other packaging" },
];

export function askPrint(item: string, name: string, typed = ""): Ask {
  return {
    title: `Ask about printed ${item === "Other packaging" ? "packaging" : item.toLowerCase()}`,
    about: [["Printing", item], ...(name ? ([["Name to print", name]] as [string, string][]) : [])],
    ...opening(typed, "What sizes can you print, what’s the minimum, and how long does it take?"),
    business: name,
  };
}

/** What a reader sees as single characters. A family emoji is one, however many code points it takes. */
export function letters(text: string): string[] {
  if (typeof Intl.Segmenter === "function") return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (part) => part.segment);
  return Array.from(text);
}
