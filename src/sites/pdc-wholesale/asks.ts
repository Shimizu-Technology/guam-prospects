import { fold } from "../../kit/search";
import { cutBase, cutLink, KINDS, kindsOf, type Kind, type Order } from "./cutting";
import { fullName, type Item } from "./data";
import { namedBrand } from "./find";
import type { Ask } from "./hooks";
import { asTyped, leftOver, read } from "./say";

/**
 * Every message a buyer can start from a search or the cutting form. The item's own facts go in rows. The question is
 * a short one when that's all they asked, and otherwise what they typed, word for word (see say.ts).
 */

export const FISH_RULE = "1 week ahead, 25 lb or more, can be mixed";
export const FISH_QUESTION = "How soon can you get this, and what’s the price per pound?";
type Rows = [label: string, value: string][];

export function askItem(item: Item, typed = ""): Ask {
  const name = fullName(item);
  const base = cutBase(item);
  const fish = item.category === "philippine";
  const { amount, text } = read(typed, item);
  const only = item.volume?.only ? item.volume.cases : undefined;

  function question(): string {
    if (text) return asTyped(text);
    if (amount) return `Can you quote ${amount} of ${name}${fish ? ", and how soon can you get it" : ""}?`;
    if (fish) return FISH_QUESTION;
    if (only) return `Is this available, and what’s the price for ${only} full cases or more?`;
    return item.pack ? "Is this available, and what’s the case price?" : "Is this available, how is it packed, and what’s the price?";
  }
  return {
    title: `Ask about ${name}`,
    about: [
      ["Item", name],
      ...(item.pack ? ([["Pack", item.pack]] as Rows) : []),
      ...(item.volume && !only ? ([["Also sold", item.volume.pallet ? "By the pallet" : `At ${item.volume.cases}+ cases`]] as Rows) : []),
      ...(fish ? ([["Order rule", FISH_RULE]] as Rows) : []),
      ...(amount ? ([["Quantity", amount]] as Rows) : []),
    ],
    cut: base && cutLink(base, undefined, typed),
    question: question(),
  };
}

/** No item picked: what they typed, and nothing made of it. */
export const askSource = (typed: string): Ask => ({ title: "Ask a question", about: [], question: typed.trim() ? asTyped(typed) : "" });

export function askBrand(typed: string): Ask | undefined {
  const brand = namedBrand(typed);
  if (!brand) return undefined;
  return {
    title: `Ask about ${brand}`,
    about: [["Brand", brand]],
    question: leftOver(typed, brand).length > 0 ? asTyped(typed) : `Which ${brand} items can I get, and in what case sizes?`,
  };
}

export const BLANK: Order = { item: "", ways: [], tells: {}, size: "", keep: "", much: "", typed: "", of: "" };

/** A changed choice clears the words that led to it. */
export function change(order: Order, next: Partial<Order>): Order {
  const now = { ...order, ...next };
  // Saying which lettuce doesn't take back "shredded lettuce". Any other change of item does.
  const which = Boolean(next.item && !order.item && order.of && fold(next.item).includes(fold(order.of).replace(/s$/, "")));
  if (next.item !== undefined && next.item !== order.item && !which) now.typed = "";
  return now;
}

const CONTAINER = /\b(bag|case|box|tray|sack|tub|carton|pack|head|crate)(?:e?s)?\b/i;
const WEIGHT = /\d\s*(?:lbs?|pounds?|#|oz|ounces?|kgs?|kilos?|g|grams?)\b/i;

export function askCut(kind: Kind, order: Order): Ask {
  const ways = KINDS[kind].ways.filter(({ id }) => order.ways.includes(id));
  const told = (id: string) => (ways.some((way) => way.id === id) ? (order.tells[id] ?? "").trim() : "");
  // A cut of their own goes by the name they gave it. Without one there's nothing to say yet.
  const wanted = ways.flatMap(({ id, label, ours, tell }) => (tell?.must ? (told(id) ? [told(id)] : []) : [ours ?? label])).map((said, i) => (i === 0 ? said.charAt(0).toUpperCase() : said.charAt(0).toLowerCase()) + said.slice(1));
  const which = order.of && !order.item && kindsOf(order.of, kind).length > 0 ? order.of : "";
  const [much, size] = [order.much.trim(), order.size.trim()];
  const rows: Rows = [
    ["Start with", order.item || (which ? `${which[0]?.toUpperCase()}${which.slice(1)}, not sure which` : `Not sure yet (${KINDS[kind].label.toLowerCase()})`)],
    ["We want it", wanted.join(", ") || "Not sure yet"],
    ["Blend", told("grind")],
    [kind === "meat" ? "Size or weight" : "Size", size],
    ["Chilled or frozen", order.keep],
    ["How much, and when", much],
  ];
  const about = rows.filter(([, value]) => value);
  const typed = order.typed.trim();
  // "16 bags" says how many, not how much, unless a weight is on here somewhere.
  const unit = CONTAINER.exec(much)?.[1]?.toLowerCase();
  const weigh = unit && !WEIGHT.test(`${much} ${size} ${wanted.join(" ")} ${typed}`) ? ` How much does a ${unit} weigh?` : "";
  const price = kind === "meat" ? "what’s the price per pound?" : "what’s the price?";
  const first = order.item ? (wanted.length > 0 ? "Can you do this" : "What can you do with this") : which ? `Which ${which} would you use` : "What would you suggest";
  return {
    title: order.item ? `${order.item}, cut to order` : `${KINDS[kind].label}, cut to order`,
    about,
    question: typed ? asTyped(typed) : `${first}, and ${price}${weigh}`,
  };
}
