import { cutBase, cutFrom, KINDS, type Kind, type Order } from "./cutting";
import { fullName, type Item } from "./data";
import type { Ask } from "./hooks";

/**
 * Every message a buyer can start from a search or the cutting form. The rows hold the item they picked and what they
 * chose on the form, and nothing worked out from their words. If they typed anything, that's the question, exactly as
 * typed, and a plain one of ours is only offered under it. Our question opens the box when they typed nothing, and
 * the sheet is told it's ours, so it leaves with the item when they take that off.
 */
export const asking = (typed: string, plain: string) => ({ question: typed.trim() || plain, suggest: plain, typed: typed.trim() !== "" });

export const FISH_RULE = "1 week ahead, 25 lb or more, can be mixed";
export const FISH_QUESTION = "How soon can you get this, and what’s the price per pound?";
type Rows = [label: string, value: string][];

/** `closest`: they typed something this item only comes near, and the row says so. */
export function askItem(item: Item, typed = "", closest = false): Ask {
  const name = fullName(item);
  const base = cutBase(item);
  const fish = item.category === "philippine";
  const only = item.volume?.only ? item.volume.cases : undefined;
  const plain = /confirm which/i.test(item.note ?? "")
    ? "Can you confirm which one this is, and what’s the case price?"
    : fish
    ? FISH_QUESTION
    : only
      ? `Is this available, and what’s the price for ${only} full cases or more?`
      : item.pack
        ? "Is this available, and what’s the case price?"
        : "Is this available, how is it packed, and what’s the price?";
  return {
    title: `Ask about ${name}`,
    about: [
      [closest ? "Closest item listed" : "Item", name],
      ...(item.pack ? ([["Pack", item.pack]] as Rows) : []),
      ...(fish ? ([["Order rule", FISH_RULE]] as Rows) : []),
    ],
    picked: { id: item.id },
    cut: base && cutFrom(item, base, typed),
    ...asking(typed, plain),
  };
}

/** No item picked. What's offered fits what they were after: a thing to buy, one for someone with an allergy, or a word with the office. */
export const askSource = (typed: string, about: "item" | "brand" | "diet" | "office" = "item"): Ask => ({
  title: "Ask a question",
  about: [],
  ...asking(typed, about === "item" ? "Can you get this, and what’s the price?" : about === "brand" ? "Can you get this from another brand, and what’s the price?" : about === "diet" ? "Which items would work for this?" : "Can someone call me about this?"),
});

export const BLANK: Order = { item: "", ways: [], tells: {}, size: "", keep: "", much: "", typed: "", ours: "", at: -1 };

/** Only what they picked or filled in. A box they left alone isn't in the message. */
export function askCut(kind: Kind, order: Order): Ask {
  const ways = KINDS[kind].ways.filter(({ id }) => order.ways.includes(id));
  const told = (id: string) => (ways.some((way) => way.id === id) ? (order.tells[id] ?? "").trim() : "");
  // A cut of their own goes by the name they gave it. Without one there's nothing to say yet.
  const wanted = ways.flatMap(({ id, label, ours, tell }) => (tell?.must ? (told(id) ? [told(id)] : []) : [ours ?? label])).map((said, i) => (i === 0 ? said.charAt(0).toUpperCase() : said.charAt(0).toLowerCase()) + said.slice(1));
  // Taken off the message, it's still there to put back.
  const { item, listed } = order.off ?? order;
  // "For" and "To" rows stay on the message when they take the cut off it. They're the buyer's own words and choices.
  const rows: Rows = [
    ["Cut to order", item || KINDS[kind].label],
    ["Listed pack", (item === listed?.name && listed?.pack) || ""],
    ["To prepare", wanted.join(", ")],
    ["For the blend", told("grind")],
    ["To size", order.size.trim()],
    ["To arrive", order.keep],
    ["To order", order.much.trim()],
  ];
  // Once they've written around our question it stays as it was, whatever they change on the form.
  const plain = (order.at >= 0 || order.off?.gone ? order.ours : "") || `${item || wanted.length > 0 ? "Can you do this" : "What would you suggest"}, and what’s the price${kind === "meat" ? " per pound" : ""}?`;
  const question = order.typed.trim() || order.off ? order.typed : plain;
  return {
    title: `${item || KINDS[kind].label}, cut to order`,
    about: rows.filter(([, value]) => value),
    picked: item ? { cut: item, ...(item === listed?.name && { pack: listed.pack }) } : undefined,
    question,
    suggest: plain,
    typed: order.typed.trim() !== "" && order.at < 0,
    draft: { text: question, at: question === plain && !order.typed.trim() ? 0 : order.at, off: Boolean(order.off), gone: order.off?.gone },
  };
}
