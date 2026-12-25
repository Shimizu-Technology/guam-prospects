import { fold, searchItems } from "../../kit/search";
import { ITEMS, searchText, shownText, type Item } from "./data";

export interface Found {
  /** Items whose own words, the ones on the page, match. */
  named: Item[];
  /** Names worth asking about, though the word itself isn't in them. */
  related: Item[];
  /** The one thing typed is the one thing found, so there's nothing left to ask. */
  exact: boolean;
}

/** Foods that change what's being asked for. "Fish burger" is not a question about beef patties, and corned beef is not one of these cuts. */
const ELSEWHERE = /\b(fish|shrimp|prawns?|salmon|tuna|mahi|squid|crab|lobster|clams?|seafood|tofu|vegan|veggie|lamb|goat|duck|turkey|corned)\b/;
/** Words that say how, or how much, but not what. */
const DESCRIBING = new Set("a an and the of for with in case cases box pack bulk frozen fresh whole sliced ground boneless bone raw cooked smoked grilled best good price prices foods food famous meat steak roast".split(" "));

const dishes = (item: Item) => (item.kind === "cut" ? item.dishes.map((d) => d.name) : []);
const same = (a: string, b: string) => a === b || `${a}s` === b || a === `${b}s`;

/** 3 for the name itself, 2 for a name that starts that way, 1 for the rest. */
function rank(item: Item, asked: string): number {
  const name = fold(item.name);
  if (same(name, asked) || same(name.replace(/ /g, ""), asked.replace(/ /g, ""))) return 3;
  return name.startsWith(`${asked} `) ? 2 : 1;
}

export function find(typed: string): Found {
  const asked = fold(typed);
  const all = searchItems(ITEMS, typed, searchText);
  const words = asked.split(" ");
  // A guess at a misspelling isn't a name on the page when a hidden word fits as typed.
  const fits = (item: Item) => words.every((w) => fold(searchText(item)).includes(w));
  const shown = searchItems(ITEMS, typed, shownText).filter((item) => all.includes(item) && (fits(item) || !all.some(fits)));
  const named = shown.map((item, order) => ({ item, order, score: rank(item, asked) })).sort((a, b) => b.score - a.score || a.order - b.order);
  const best = named[0];
  if (best) {
    const only = shown.length === 1 && all.length === 1 && ` ${fold(best.item.name)} `.includes(` ${asked} `);
    const exact = only || best.score === 3 || (best.item.kind === "brand" && best.score === 2) || same(asked, "cab") || shown.some((item) => dishes(item).some((d) => same(fold(d), asked)));
    return { named: named.map((n) => n.item), related: all.filter((item) => !shown.includes(item)), exact };
  }
  if (all.length > 0 || ELSEWHERE.test(asked)) return { named: [], related: all, exact: false };
  // "Chicken thighs" and "pork belly": nothing has both words, so the food itself decides.
  if (words.length > 3) return { named: [], related: [], exact: false };
  for (const word of words.filter((w) => w.length > 2 && !DESCRIBING.has(w))) {
    const related = ITEMS.filter((item) => fold(searchText(item)).split(" ").some((w) => same(w, word)));
    if (related.length > 0) return { named: [], related, exact: false };
  }
  return { named: [], related: [], exact: false };
}
