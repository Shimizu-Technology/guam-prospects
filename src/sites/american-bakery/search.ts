import { fold, searchItems } from "../../kit/search";
import { BREADS, GROUPS, type Bread } from "./data";

/** Everything a buyer might type for one bread. "Piece" is left out, or "pie" would find it. */
const textOf = (b: Bread) => `${b.name} ${b.pack.replace("not sliced", "unsliced").replace(/(\d+) to a pack/, "$1 pack").replace(/\bpieces?\b/, "")} ${b.also ?? ""}`;
const groupOf = (b: Bread) => GROUPS.find((g) => g.id === b.group)?.name ?? "";

/** Breads they don't list by that name, and the nearest ones they do. */
const NEAREST: [RegExp, string[]][] = [
  [/\bsliders?\b/, ["Hamburger Buns", "Hamburger Buns with Seeds"]],
  [/\b(?:hoag(?:ie|y|ies)|subs?|submarines?)\b/, ["Hot Dog Buns", "Wheat Hot Dog Buns"]],
];
/** Their About page says they offer these too, though none is in the online list. */
const ALSO_BAKED = /\b(?:french|danish(?:es)?|cakes?|sandwich(?:es)?)\b/;

export interface Found {
  breads: Bread[];
  /** True when these are only the nearest breads, not what was asked for. */
  nearest?: boolean;
  /** True when they say they bake it but don't list it. */
  baked?: boolean;
}

export function find(query: string): Found {
  const typed = fold(query.replace(/["”″]/g, " inch "));
  const nearest = NEAREST.find(([word]) => word.test(typed));
  if (nearest) return { breads: BREADS.filter((b) => nearest[1].includes(b.name)), nearest: true };

  // Everything here is bread, so the word only counts when it's the whole question.
  const asked = typed.replace(/\bbreads?\b(?! crumb)/g, " ").trim() || typed;
  let breads = searchItems(BREADS, asked, textOf);
  if (breads.length) {
    // Breads with the word in their name come before those it only describes.
    const named = new Set(searchItems(breads, asked, (b) => b.name));
    breads = [...breads.filter((b) => named.has(b)), ...breads.filter((b) => !named.has(b))];
    if (typed !== asked) breads = [...breads.filter((b) => /bread/i.test(b.name)), ...breads.filter((b) => !/bread/i.test(b.name))];
  } else if (!ALSO_BAKED.test(typed)) {
    // Only a word that names no bread at all, like "pastries", falls back to a whole shelf.
    breads = searchItems(BREADS, asked, groupOf);
  }
  return { breads, baked: !breads.length && ALSO_BAKED.test(typed) };
}
