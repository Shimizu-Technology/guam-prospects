import { fold, searchItems } from "../../kit/search";
import { BREADS, GROUPS, type Bread } from "./data";

/** Everything a buyer might type for one bread. "Piece" is left out, or "pie" would find it. */
const textOf = (b: Bread) => `${b.name} ${b.pack.replace("not sliced", "unsliced").replace(/(\d+) to a pack/, "$1 pack").replace(/\bpieces?\b/, "")} ${b.also ?? ""}`;
const groupOf = (b: Bread) => GROUPS.find((g) => g.id === b.group)?.name ?? "";
const named = (...names: string[]) => BREADS.filter((b) => names.includes(b.name));

/** Breads they don't list by that name, and the nearest ones they do. */
const NEAREST: [RegExp, Bread[]][] = [
  [/\b(?:sliders?|kaisers?|potato(?:es)?|pretzels?)\b/, named("Hamburger Buns", "Hamburger Buns with Seeds")],
  [/\b(?:hoag(?:ie|y|ies)|subs?|submarines?)\b/, named("Hot Dog Buns", "Wheat Hot Dog Buns")],
  [/\bciabattas?\b/, named("Focaccia")],
  [/\bpanko\b/, named("Bread Crumbs")],
  [/\bjapanese milk\b/, named("Japanese Pullman", "Japanese Pullman, Half Loaf", "Japanese Pullman, Uncut")],
  [/\bfrench toast\b/, named("Texas Toast, Regular", "Texas Toast", "Texas Toast, Uncut Loaf")],
];

/** Their About page names these too, though none of them is in the online list. */
const ALSO_BAKED: [RegExp, string, string][] = [
  [/\b(?:french|baguettes?)\b/, "French bread", "We bake French bread too, but it isn’t in our online list."],
  [/\bdanish(?:es)?\b/, "danishes", "We bake danishes too, but they aren’t in our online list."],
  [/\bcakes?\b/, "cakes", "We bake cakes too, but they aren’t in our online list."],
  [/\bsandwich(?:es)?\b/, "sandwiches", "We make sandwiches too, but they aren’t in our online list."],
];

/** "6 inch", "24 oz", "a dozen": a size or count someone adds to the bread they want. */
const SIZE = /\b\d+(?:\s\d+)?\s?(?:inch(?:es)?|in|oz|ounces?|lbs?|pounds?|cm|packs?|pk|ct|counts?|pieces?|pcs?)?\b|\b(?:half\s)?dozen\b/g;

export interface Found {
  /** What was asked for. */
  breads: Bread[];
  /** The nearest breads they list, when what was asked for isn't there or there's little of it. */
  closest: Bread[];
  /** Something they say they bake but don't list. */
  baked?: { name: string; line: string };
  /** The bread is listed, but not in the size that was typed. */
  otherSize?: boolean;
}

export function find(query: string): Found {
  const typed = fold(query.replace(/["”″]/g, " inch "));
  const none: Found = { breads: [], closest: [] };

  const nearest = NEAREST.find(([word]) => word.test(typed));
  if (nearest) return { ...none, closest: nearest[1] };

  // "Bread" alone means the loaves, white first.
  if (/^(?:breads?|loaf|loaves|bread loa(?:f|ves))$/.test(typed)) {
    const loaves = BREADS.filter((b) => b.group === "loaves");
    return { ...none, breads: [...loaves, ...BREADS.filter((b) => b.group !== "loaves" && /\bbread\b/i.test(b.name))] };
  }
  // Bread for a sandwich is a loaf; a sandwich on its own is lunch.
  if (/\b(?:sandwich|toast) (?:breads?|loaf|loaves)\b/.test(typed)) return { ...none, breads: searchItems(BREADS, /toast/.test(typed) ? "toast" : "sandwich", textOf) };

  const extra = ALSO_BAKED.find(([word]) => word.test(typed));
  // Everything here is bread, so the word only counts when it's the whole question.
  const asked = typed.replace(/\bbreads?\b(?! crumb)/g, " ").trim() || typed;
  const inOrder = (breads: Bread[]) => {
    // Breads with the word in their name come before those it only describes.
    const byName = new Set(searchItems(breads, asked, (b) => b.name));
    const sorted = [...breads.filter((b) => byName.has(b)), ...breads.filter((b) => !byName.has(b))];
    return typed === asked ? sorted : [...sorted.filter((b) => /bread/i.test(b.name)), ...sorted.filter((b) => !/bread/i.test(b.name))];
  };
  if (extra) {
    const loaves = extra[1] === "sandwiches" ? searchItems(BREADS, "sandwich", textOf) : [];
    return { ...none, closest: loaves, baked: { name: extra[1], line: extra[2] } };
  }

  const breads = inOrder(searchItems(BREADS, asked, textOf));

  // Only one loaf says whole wheat. The others just say wheat, so they're the nearest, not the same.
  const whole = asked.match(/\bwhole (?:wheat|grain)\b/);
  if (whole) {
    const wheat = asked.replace(/\bwhole (?:wheat|grain)\b/, "wheat");
    const near = searchItems(BREADS, wheat, (b) => b.name).filter((b) => !breads.includes(b) && (wheat !== "wheat" || b.group === "loaves"));
    return { ...none, breads, closest: near.filter((b) => !/raisin/i.test(b.name) || /raisin/.test(wheat)) };
  }
  if (breads.length) return { ...none, breads };

  // A size they don't publish shouldn't hide the bread itself.
  const plain = asked.replace(SIZE, " ").replace(/\s+/g, " ").trim();
  if (plain && plain !== asked) {
    const other = searchItems(BREADS, plain, textOf);
    if (other.length) return { ...none, closest: other, otherSize: true };
  }
  // Only a word that names no bread at all, like "pastries", falls back to a whole shelf.
  return { ...none, breads: searchItems(BREADS, asked, groupOf) };
}
