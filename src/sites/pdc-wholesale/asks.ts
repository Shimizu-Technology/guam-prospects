import { fold } from "../../kit/search";
import { cutBase, cutLink, KINDS, kindsOf, type Kind } from "./cutting";
import { fullName, type Item } from "./data";
import { atVolume, namedBrand, printed, proves, type Found, type Why } from "./find";
import type { Ask } from "./hooks";
import type { Amount, Request } from "./request";
import { folded, stem } from "./words";

/**
 * Every message a buyer can start from a search or the cutting form. It carries what they typed and picked,
 * and nothing they didn't: not the shelf they were on, and no choice that was only sitting there.
 */

export const FISH_RULE = "1 week ahead, 25 lb or more, can be mixed";
export const FISH_QUESTION = "How soon can you get this, and what’s the price per pound?";
type Rows = [label: string, value: string][];

const plural = (n: number | undefined, unit: string) => (n === 1 ? unit : unit === "box" ? "boxes" : unit === "bunch" ? "bunches" : `${unit}s`);
/** "10 cases", "a pallet", "16 bags a week", or just "12" */
function amountText({ n, unit, every, less }: Amount, full = false): string {
  const many = (less ? "fewer than " : "") + (!unit ? `${n ?? ""}` : n === undefined ? `a ${unit}` : n === 0.5 ? `half a ${unit}` : `${n} ${full ? "full " : ""}${plural(n, unit)}`);
  return every ? `${many} a ${every}` : many;
}

const FILLER = /^(a|an|and|or|of|the|for|with|x|in|size|sizes|count|pack|packs)$/;
/** Did they type something the item's own name and pack don't say? Any size counts, so it always reaches PDC. */
export function saysMore(item: Item, { text, sizes }: Request): boolean {
  if (sizes.length > 0) return true;
  const has = folded(printed(item)).split(" ").map(stem);
  const run = folded(printed(item)).replace(/ /g, "");
  return folded(text).split(" ").some((word) => word && !FILLER.test(word) && !has.includes(stem(word)) && !(word.length > 3 && run.includes(word)));
}

/** The day, the island and how many, which belong in any message. */
const extras = ({ amount, when, where }: Request): Rows => [
  ...(amount ? ([["Quantity", amountText(amount).replace(/^f/, "F")]] as Rows) : []),
  ...(when ? ([["Needed", when]] as Rows) : []),
  ...(where ? ([["Deliver to", where]] as Rows) : []),
];

export function askItem(item: Item, found?: Found): Ask {
  const name = fullName(item);
  const base = cutBase(item);
  const fish = item.category === "philippine";
  const request = found?.request.text ? found.request : undefined;
  const why: Why | undefined = found?.near.find(({ list }) => list.includes(item))?.why;
  const typed = request && `“${request.text}”`;
  const amount = request?.amount;
  const carry = Boolean(request) && !(found?.guess && request?.sizes.length === 0) && request !== undefined && saysMore(item, request);
  const offer = atVolume(item, amount);
  const only = item.volume?.only ? item.volume.cases : undefined;

  function question(): string {
    const quote = amount?.unit || amount?.n ? `can you quote ${amountText(amount)}` : "what’s the price";
    const then = fish && !amount ? ", how soon can you get it, and what’s the price per pound?" : `, and ${quote}?`;
    if (request?.diet && !proves(item, request.diet)) return `I’m looking for ${typed}. Can you confirm this is ${request.diet}${then}`;
    if (why === "confirm") return `I’m looking for ${typed}. Can you confirm this matches${then}`;
    if (why === "size") return `I’m looking for ${typed}. ${item.pack ? "Do you have it in that size" : "Can you do that"}${then}`;
    if (why === "total") return `I’m looking for ${typed}. Is that what the whole case comes to${then}`;
    if (why === "close") return `I’m looking for ${typed}. Is this the closest you have${then}`;
    if (why === "dish") return `This is for ${request?.text}. Is it available${then}`;
    if (found?.asked && base) return `I’m looking for ${typed}. Can you prepare it that way${then}`;
    if (amount && offer) {
      if (only) return `Can you quote ${amountText(amount, true)} of ${!request.words || saysMore(item, request) ? name : request.text}?`;
      return amount.unit === "pallet" ? `Is this available by the pallet, and what’s the price for ${amountText(amount)}?` : `Is this available at ${amountText(amount)}, and what’s the price at that volume?`;
    }
    if (only && amount?.unit === "case") return amount.less ? `Can we order fewer than ${amount.n} cases, and what’s the price?` : `Your list has this at ${only}+ cases. Can we order ${amountText(amount)}, and what’s the price?`;
    if (amount) return `Can you quote ${amountText(amount)} of ${name}?`;
    if (fish) return FISH_QUESTION;
    if (only) return `Is this available, and what’s the price for ${only} full cases or more?`;
    return item.pack ? "Is this available, and what’s the case price?" : "Is this available, how is it packed, and what’s the price?";
  }
  const after = [request?.when && `We need it ${request.when.replace(/^\w+(?=day$)/i, (day) => (/^(to|by|on)/i.test(day) ? day : `by ${day}`))}.`, request?.where && `It’s going to ${request.where}.`].filter(Boolean);
  return {
    title: `Ask about ${name}`,
    about: [
      ["Item", name],
      ...(item.pack ? ([["Pack", item.pack]] as Rows) : []),
      ...(offer && !only ? ([["Offer", item.volume?.pallet ? "Sold by the pallet" : `${item.volume?.cases}+ cases`]] as Rows) : []),
      ...(fish ? ([["Order rule", FISH_RULE]] as Rows) : []),
      ...(request ? extras(request) : []),
      ...(carry && request ? ([["Searched for", request.text]] as Rows) : []),
    ],
    cut: base && cutLink(base, undefined, undefined, { words: carry ? request?.text : "" }),
    question: [question(), ...after].join(" "),
  };
}

/** When the list has no answer, or not the one they were after: their words, and a question that fits them. */
export function askSource({ request, list }: Pick<Found, "request" | "list">): Ask {
  const { text, topic, diet, words } = request;
  if (topic) return { title: topic.title, about: [["Asking about", text], ...extras(request).filter(([label]) => label !== "Asking about")], question: topic.question };
  if (!text) return { title: "Ask us to source something", about: [["Looking for", "Something not on this list"]], question: "I’m looking for something I couldn’t find on your list. Can you source it for us?" };
  // They saw matches and still asked, so it isn't that nothing came up.
  if (list.length > 0) {
    return {
      title: "Ask for something else",
      about: [["Searched for", text], ...extras(request)],
      question: `I searched for “${text}”, but what I need isn’t on your list. Can you source it for us?`,
    };
  }
  return {
    title: `Ask about “${text}”`,
    about: [["Looking for", text], ...extras(request)],
    question: diet && !words ? `Which of your items are ${diet}?` : `I couldn’t find “${text}” on your list. Do you have it, or can you source it for us?`,
  };
}

export function askBrand(query: string, { request }: Pick<Found, "request">): Ask | undefined {
  const brand = namedBrand(query);
  if (!brand) return undefined;
  const asked = fold(request.text);
  const more = !fold(brand).includes(asked) && !asked.replace(/ /g, "").startsWith(fold(brand).replace(/ /g, "").slice(0, 8));
  return {
    title: `Ask about ${brand}`,
    about: [["Brand", brand], ...extras(request), ...(more ? ([["Searched for", request.text]] as Rows) : [])],
    question: `Which ${brand} items can I get, and in what case sizes?`,
  };
}

export interface Order {
  item: string;
  /** Any number of them, and none until they pick. */
  ways: string[];
  /** The blend, or the cut that isn't on the form. Sent only while that choice is picked. */
  tell: string;
  size: string;
  keep: string;
  week: string;
  /** What they typed on the list before coming here. Dropped once they change the item or take a choice back. */
  typed: string;
  /** "Shredded lettuce" says lettuce, but not which. */
  of: string;
}
export const BLANK: Order = { item: "", ways: [], tell: "", size: "", keep: "", week: "", typed: "", of: "" };

/** A changed choice clears the words that led to it. */
export function change(order: Order, next: Partial<Order>): Order {
  const now = { ...order, ...next };
  // Saying which lettuce doesn't take back "shredded lettuce". Any other change of item does.
  const which = Boolean(next.item && !order.item && order.of && fold(next.item).includes(fold(order.of).replace(/s$/, "")));
  if ((next.item !== undefined && next.item !== order.item && !which) || order.ways.some((id) => !now.ways.includes(id))) now.typed = "";
  return now;
}

/** "16 bags weekly" is 16 bags a week. */
function readWeek(typed: string) {
  const week = typed.trim().replace(/[\s,]*\b(?:(?:a|per|each|every) ?(?:week|wk)|weekly)\b\.?$/i, "").trim();
  const unit = /\b(bag|case|box|tray|sack|tub|carton|pack|head|crate)(?:e?s)?\b/i.exec(week)?.[1]?.toLowerCase();
  // Only when it reads as an amount: "not sure" goes along as they wrote it.
  return { week, unit, amount: /^\d/.test(week) ? week : "" };
}

export function askCut(kind: Kind, order: Order): Ask {
  const ways = KINDS[kind].ways.filter(({ id }) => order.ways.includes(id));
  const tell = order.tell.trim();
  // Another cut goes by the name they gave it.
  const wanted = ways.map(({ id, label, ours }) => (id === "other" && tell ? tell : (ours ?? label))).map((said, i) => (i === 0 ? said.charAt(0).toUpperCase() : said.charAt(0).toLowerCase()) + said.slice(1));
  const { week, unit, amount } = readWeek(order.week);
  const which = order.of && !order.item && kindsOf(order.of, kind).length > 0 ? order.of : "";
  const rows: Rows = [
    ["Start with", order.item || (which ? `${which[0]?.toUpperCase()}${which.slice(1)}, not sure which` : `Not sure yet (${KINDS[kind].label.toLowerCase()})`)],
    ["We want it",  wanted.join(", ") || "Not sure yet"],
    ["Blend", order.ways.includes("grind") ? tell : ""],
    [kind === "meat" ? "Size or weight" : "Size", order.size.trim()],
    ["Chilled or frozen", order.keep],
    ["A week", week],
    ["Searched for", order.typed],
  ];
  const price = amount && unit ? `can you quote ${amount} a week? How much does a ${unit} weigh?` : amount ? `can you quote ${amount} a week?` : kind === "meat" ? "what’s the price per pound?" : "what’s the price, and how is it packed?";
  const ask = order.item && ways.length > 0 ? (order.ways.includes("other") && !tell ? "What cuts can you do, and " : "") : order.item ? "What can you do with this, and " : which ? `Which ${which} would you use, and ` : "What would you suggest, and ";
  const done = price.startsWith("can") ? `C${price.slice(1)}` : `Can you do this, and ${price}`;
  return {
    title: order.item ? `${order.item}, cut to order` : `${KINDS[kind].label}, cut to order`,
    about: rows.filter(([, value]) => value),
    question: ask ? ask + price : done,
  };
}
