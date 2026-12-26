import { fold } from "../../kit/search";
import { cutBase, cutLink, KINDS, type Kind } from "./cutting";
import { fullName, type Item } from "./data";
import { namedBrand, printed, type Found } from "./find";
import type { Ask } from "./hooks";
import { hasSize, readSizes } from "./sizes";

/**
 * Every message a buyer can start from a search or the cutting form. It carries what they typed and picked,
 * and nothing they didn't: not the shelf they were on, and no choice that was only sitting there.
 */

export const FISH_RULE = "1 week ahead, 25 lb or more, can be mixed";
export const FISH_QUESTION = "How soon can you get this, and what’s the price per pound?";

const FILLER = /^(a|an|and|of|the|for|with|x|in|size|sizes|case|cases|pack|packs)$/;
const stem = (word: string) => word.replace(/(?<=[oxz]|ch|sh)es$|(?<!s)s$/, "").replace(/ies?$|y$/, "i");
/** Did they type something the item's own name and pack don't say? */
export function saysMore(item: Item, query: string): boolean {
  const { sizes, rest } = readSizes(query);
  if (sizes.some((size) => !hasSize(printed(item), size))) return true;
  const has = fold(printed(item)).split(" ").map(stem);
  const run = fold(printed(item)).replace(/ /g, "");
  return fold(rest).split(" ").some((word) => word && !FILLER.test(word) && !has.includes(stem(word)) && !run.includes(word));
}

export function askItem(item: Item, query = "", found?: Pick<Found, "list" | "why" | "guess">): Ask {
  const name = fullName(item);
  const base = cutBase(item);
  const typed = query.trim();
  const fish = item.category === "philippine";
  const other = Boolean(typed && found && found.why && found.why !== "name" && !found.list.includes(item));
  const carry = Boolean(typed) && !found?.guess && saysMore(item, typed);
  const tenCases = /10\+ cases/i.test(item.pack);
  return {
    title: `Ask about ${name}`,
    about: [
      ["Item", name],
      ...(item.pack ? ([["Pack", item.pack]] as [string, string][]) : []),
      ...(fish ? ([["Order rule", FISH_RULE]] as [string, string][]) : []),
      ...(carry ? ([["Searched for", typed]] as [string, string][]) : []),
    ],
    cut: base && cutLink(base, undefined, undefined, { words: carry ? typed : "" }),
    question: other
      ? found?.why === "size"
        ? `I’m looking for “${typed}”. Do you have it in that size, and what’s the price?`
        : `I’m looking for “${typed}”. Is this the closest you have, and what’s the price?`
      : fish
        ? FISH_QUESTION
        : tenCases
          ? "Is this available, and can we order fewer than 10 cases?"
          : item.pack
            ? "Is this available, and what’s the case price?"
            : "Is this available, how is it packed, and what’s the price?",
  };
}

export const askSource = (query: string): Ask => ({
  title: query ? `Ask about “${query}”` : "Ask us to source something",
  about: [["Looking for", query || "Something not in the catalog"]],
  question: query ? `I didn’t see “${query}” in your catalog. Can you source it for us?` : "I’m looking for something that isn’t in your catalog. Can you source it for us?",
});

export function askBrand(query: string): Ask | undefined {
  const brand = namedBrand(query);
  if (!brand) return undefined;
  const asked = fold(query);
  const more = !fold(brand).includes(asked) && !asked.replace(/ /g, "").startsWith(fold(brand).replace(/ /g, "").slice(0, 8));
  return {
    title: `Ask about ${brand}`,
    about: [["Brand", brand], ...(more ? ([["Searched for", query.trim()]] as [string, string][]) : [])],
    question: `Which ${brand} items can I get, and in what case sizes?`,
  };
}

export interface Order {
  item: string;
  /** Empty until they pick one. */
  way: string;
  size: string;
  keep: string;
  week: string;
  /** What they typed on the list before coming here. Dropped once they change the item or the way. */
  typed: string;
}

/** A changed choice clears what depended on it. */
export function change(order: Order, next: Partial<Order>): Order {
  const now = { ...order, ...next };
  if ((next.item !== undefined && next.item !== order.item) || (next.way !== undefined && next.way !== order.way)) now.typed = "";
  // A blend isn't a size, and a size isn't a blend.
  if (next.way !== undefined && (next.way === "grind") !== (order.way === "grind")) now.size = "";
  return now;
}

export function askCut(kind: Kind, order: Order): Ask {
  const way = KINDS[kind].ways.find(({ id }) => id === order.way);
  const rows: [string, string][] = [
    ["Start with", order.item || `Not sure yet (${KINDS[kind].label.toLowerCase()})`],
    ["We want it", way ? (way.ours ?? way.label) : "Not sure yet"],
    [order.way === "grind" ? "Blend" : kind === "meat" ? "Size or weight" : "Size", order.size.trim()],
    ["Chilled or frozen", order.keep],
    ["A week", order.week.trim()],
    ["Searched for", order.typed],
  ];
  return {
    title: order.item ? `${order.item}, cut to order` : `${KINDS[kind].label}, cut to order`,
    about: rows.filter(([, value]) => value),
    question: order.item && way ? "Can you do this, and what’s the price per pound?" : order.item ? "What can you do with this, and what’s the price per pound?" : "What would you suggest, and what’s the price per pound?",
  };
}
