import { guamNow } from "../../kit/guam-clock";
import { AS_OF, brandName, dateRow, sheetById, type Bread, type Sheet } from "./data";
import type { Found, Help } from "./find";

/** If the buyer typed anything, the question is exactly that. A plain one opens only when they typed nothing. */
export interface Ask {
  title: string;
  about: [string, string][];
  question: string;
  /** The search it came from, when the question is their own text. */
  typed?: string;
  /** Our plain question. Under theirs it's an offer; when it's the one in the box, the sheet knows it leaves with the item. */
  suggest?: string;
}

const PLAIN = "What does this cost, and is it available now?";
const question = (typed: string, standard: string) => (typed.trim() ? { question: typed.trim(), typed, suggest: standard } : { question: standard, suggest: standard });

export const askSheet = (s: Sheet, typed = "", today = guamNow().date): Ask => ({
  title: `Ask about the ${s.inline} sheet`,
  about: [
    ["Price sheet", s.name],
    dateRow(s, today).map((part, i) => (i === 1 ? `${part} (checked ${AS_OF})` : part)) as [string, string],
  ],
  ...question(typed, `Please send me the current ${s.inline} price sheet.`),
});

/** "For orders to", because Majuro is an atoll. The shared sheet keeps a row on the message when its label starts with "For". */
export const askIsland = (island: string): Ask => ({
  title: `Buying from ${island}`,
  about: [["For orders to", island]],
  question: `We’re on ${island}. How do we order from you, and how do orders get to us?`,
});

/** Case counts to confirm before ordering. */
const CHECK_COUNT = new Set(["svenhard-s-snack-packs-swedish-horns-6-count-2-oz", "svenhard-s-snack-packs-breakfast-claw-6-count-2-oz", "svenhard-s-snack-packs-breakfast-claws-swedish-horns-variety-pack-12-count-2-oz", "le-chef-bakery-bread-sandwich-ciabatta-square-4-x-4"]);
/** `close` says the row wasn't quite what they typed, so the two don't seem to disagree. */
export const askBread = (b: Bread, typed = "", close = false): Ask => ({
  title: `Ask about ${b.name}`,
  about: [
    [close ? "Closest item listed" : "Item", b.name],
    ["Brand", b.brand],
    ["Pack", (b.size ? `${b.size}, ${b.pack}` : b.pack) + (CHECK_COUNT.has(b.id) ? "\nCheck the case count with Sales." : "")],
  ],
  ...question(typed, PLAIN),
});

/** With no item beside it, "What does this cost" would point at nothing, so there's no suggestion. */
export const askAnything = (typed: string): Ask => ({ title: "Ask a question", about: [], question: typed.trim(), typed });

/** What an answer is about, for searches that asked nothing about an item. */
const ANSWERS: Record<Help, string> = { hours: "Office and pick-up hours", address: "Where we are", contact: "Phone, fax and email", accounts: "Accounting and Sales", join: "New customers", islands: "Where our customers are", sheets: "Price sheets" };

const KINDS: Record<string, string> = { bagel: "bagels", muffin: "muffins", croissant: "croissants", donut: "donuts", cookie: "cookies", scone: "scones", bun: "buns", loaf: "loaves", batter: "batters", brownie: "brownies", cheesecake: "cheesecakes" };

/** Read as one word; this is how they're written. */
const WRITTEN: Record<string, string> = { breadstick: "bread stick", breadroll: "bread roll", englishmuffin: "English muffin", creampuff: "cream puff", pandesal: "pan de sal", pandeleche: "pan de leche", tresleches: "tres leches" };
/** Asked once, when what follows a "no" may be wanted or refused. */
export const eitherOr = (words: string) => `Do you want ${words}, or no ${words}?`;

/** Says how much of the search was understood, and never what an item is. */
export function headline(found: Found): string {
  if (found.either && found.matches.length + found.closest.length === 0) return eitherOr(found.either);
  const { matches, all, clear, without, kind, browse, sheets, unlisted, closest, need, sheet, named, help, other, order, unsure, unsaid, absent, notHere } = found;
  if (need === "leave") return "Tell Sales what to leave out.";
  if (need === "order") return "We couldn’t match the whole order. Ask Sales with your exact wording.";
  if (need) return "We can’t tell from here. Ask us.";
  if (unsure) {
    const part = found.offer?.read;
    return part?.length ? `We understood ${new Intl.ListFormat("en-US").format(part.map((w) => `“${w}”`))}, but not the rest.` : "We couldn’t read all of that, so we haven’t guessed.";
  }
  if (browse) return `${matches.length} breads and pastries. Ask Sales about anything else.`;
  if (notHere) {
    const none = `There’s no ${new Intl.ListFormat("en-US", { type: "disjunction" }).format(notHere.map((w) => WRITTEN[w] ?? w))} on this list.`;
    if (absent || unsaid || matches.length === 0) return `${none} ${headline({ ...found, notHere: undefined })}`;
    return `${without?.length ? headline({ ...found, notHere: undefined }) : `${matches.length} ${matches.length === 1 ? "item" : "items"}`}. ${none}`;
  }
  if (sheets && matches.length + closest.length === 0) return `${sheets.length} price sheets`;
  if (absent) return `There’s no ${WRITTEN[absent] ?? absent} on this list. Ask Sales.`;
  if (unsaid) return `The list doesn’t say ${unsaid}. Ask Sales.`;
  if (clear) {
    const n = matches.length;
    // "Blueberry muffins, and croissants with no blueberry": one row here does say it.
    const left = (without ?? []).every((w) => !matches.some((b) => brandName(b) === w || b.name.toLowerCase().includes(w.replace(/s$/, ""))));
    if (without && without.length > 0 && left) return `${n} ${kind ? (n === 1 ? kind : KINDS[kind]) : n === 1 ? "item" : "items"}, leaving out ${new Intl.ListFormat("en-US").format(without.map((w) => w.replace("hotdog", "hot dog").replace("newyork", "New York")))}`;
    return `${n} ${n === 1 ? "item" : "items"} on the list.${order ? " Ask Sales about your order." : ""}`;
  }
  if (all) return matches.length === 0 ? "1 price sheet" : `${matches.length} ${matches.length === 1 ? "item" : "items"}`;
  if (matches.length + closest.length > 0) return "These come closest. Ask Sales if you don’t see yours.";
  if (sheet && named) return "1 price sheet";
  if (unlisted) return "Not on this list. Ask Sales.";
  if (sheet) return `The ${sheetById(sheet)?.name} sheet covers ${sheetById(sheet)?.covers}.`;
  if (help) return ANSWERS[help];
  if (other) return `This list is breads and pastries. Ask Sales about ${other}.`;
  return "We couldn’t match that wording. Ask us.";
}
