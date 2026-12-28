import { createContext, useContext } from "react";
import { olderOf, samePack, type Found } from "./found";
import { BRANDS, fullName, says, type Brand, type Posted } from "./names";

export interface Question {
  title: string;
  about: [label: string, value: string][];
  question: string;
  /** Above the buyer's own text in the message. */
  label?: string;
  /** Our plain question, which they can add with a tap. */
  suggest?: string;
  /** The question is their own words, so Remove leaves it whole. */
  typed?: boolean;
  /** Everything the tapped item says, or each of a brand's, to check against the words they send. */
  rows?: string[];
}

export const AskContext = createContext<(question: Question) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/* ---------- the message ---------- */

type Row = [label: string, value: string];

/** Something they typed isn't accounted for, so what's shown is only the closest. */
export const isClose = (found: Found) => found.kind === "close" || found.read || (found.left && !isDone(found));
/** Every word was understood, a "no" among them. */
const isDone = (found: Found) => Boolean(found.without) && !found.missed && !(found.none ?? found.untold ?? found.unsaid ?? found.unpacked ?? found.held ?? found.lost);

/** Whatever they typed is the question, exactly, with ours offered under it. When they only tapped, it starts with ours, which leaves again if they take the item off. */
const sheet = (typed: string, rows: Row[], ours: string, title = "Ask a question"): Question =>
  typed ? { title, about: rows, question: typed, label: "Question from the website:", suggest: ours, typed: true } : { title, about: rows, question: ours, suggest: ours };
/** When it isn't quite what they asked for, the item says it's only the closest. */
const about = (close: boolean, label: string, name: string): Row[] => [[close ? "Closest item listed" : label, name]];
/** More words around a name change nothing about the match. A slip, or a part of it we don't have, does. */
const near = (found: Found, brand?: Brand) => found.typed !== "" && (found.kind === "close" || found.read || (brand ? found.kind === "older" || found.short?.includes(brand.id) : found.missed) || Boolean(found.none ?? found.untold ?? found.unsaid ?? found.unpacked));

export const askBrand = (brand: Brand, found: Found): Question => ({
  ...sheet(found.typed, about(near(found, brand), "Brand", brand.name), brand.last ? "Do you still carry this, and what does it cost?" : "Which products are in stock, and what do they cost?", `Ask about ${brand.name}`),
  rows: brand.posted.flatMap((item) => says(brand, item)),
});
/** A tapped row. When they asked for a different size or flavor, it's only the closest. */
export const askItem = (brand: Brand, item: Posted, found: Found, size = item.size): Question => {
  const asked = found.asked.get(brand.id);
  const other = found.typed !== "" && asked !== undefined && !(found.posted.get(brand.id) ?? []).slice(0, asked).includes(item);
  const name = fullName(brand, item);
  const question = sheet(found.typed, about(near(found, brand) || other, "Item", size ? `${name}, ${size}` : name), brand.last || item.last ? "Do you still carry this, and how much is a case?" : "Is this in stock, and how much is a case?", `Ask about ${item.own ? item.name : brand.name}`);
  return { ...question, rows: says(brand, item) };
};
/** Only ever a full name from the old catalog, because the row says it was in there. */
export const askOlder = (name: string, found: Found): Question => ({ ...sheet(found.typed, near(found) ? about(true, "", `${name} (older catalog)`) : about(false, "Older catalog", name), "This was in an older catalog of yours. Do you still carry it?", `Ask about ${name}`), rows: [`${BRANDS.find((brand) => olderOf(brand).includes(name))?.name ?? ""} ${name}`] });
export const askText = (typed: string, ours = "What’s in stock, and what does it cost?") => sheet(typed, [], ours);
const a = (what: string) => `${/^[aeiou]/i.test(what) ? "an" : "a"} ${what} display`;
export const askDisplay = (typed = "", subject?: string) => sheet(typed, typed ? [] : [["About", "A display for our store"]], "Which brands could we put on display, and what would you need from us?", subject ? `Ask about ${a(subject)}` : typed ? undefined : "Ask about a display");
/** From under one of the two drawn displays. */
export const askLike = (display: string) => sheet("", [["About", `A display like ${display}`]], "Could we have one like this in our store, and what would you need from us?", "Ask for one like this");

/** The one button under an answer and the message behind it, the same wherever the text was typed. It only names a brand when that's all they asked about. */
export function mainAsk(found: Found): { button: string; question: Question } {
  const { kind, brands, older, typed, missed, picked, called, asked, posted, sized, ruled } = found;
  const [brand] = brands;
  if (kind === "display") return { button: "Ask about a display", question: askDisplay(typed, found.subject) };
  if (kind === "diet") {
    const label = "Could you check the label and tell me what it says?";
    return { button: "Ask Cosmos to check the label", question: picked && brand ? { ...askBrand(brand, found), suggest: label } : askText(typed, label) };
  }
  // They typed more than its name, and nothing was tapped, so the message is only what they typed.
  const guessed = isClose(found) && !picked && typed !== "";
  if (kind === "older" && older.length === 1 && !missed && !ruled) return { button: guessed ? "Ask Cosmos" : "Ask about this one", question: guessed ? askText(typed) : askOlder(older[0]!, found) };
  if (kind === "match" && brand && brands.length === 1 && (picked || (!missed && !ruled && older.every((name) => olderOf(brand).includes(name))))) {
    const items = (posted.get(brand.id) ?? []).slice(0, asked.get(brand.id) ?? 0);
    const [item] = items;
    // One item goes by its own name, with a size only when they gave one.
    const one = item && items.every(({ name }) => name === item.name) ? item : undefined;
    const button = !called ? `Ask about ${brand.name}` : called.length > 22 ? "Ask about this one" : `Ask about ${called}`;
    if (guessed) return { button, question: askText(typed, askBrand(brand, found).suggest) };
    return { button, question: one ? askItem(brand, one, found, sized && items.length === 1 ? one.size : "") : askBrand(brand, found) };
  }
  // Hours and delivery don't have a price.
  return { button: "Ask Cosmos", question: kind === "service" || kind === "all" ? askText(typed, "What would you need from us to order?") : askText(typed) };
}
/** Under a plain "Ask", where no brand was picked or put on the button: it only names what they named. */
export const plainAsk = (found: Found) => (found.named || found.picked ? mainAsk(found).question : { ...askText(found.typed), suggest: mainAsk(found).question.suggest });

/* ---------- what the page says about it ---------- */

export const DATED = (years: string) => `Cosmos posted these in ${years}. Ask if they still carry them.`;

const listing = (names: string[], last: "and" | "or" = "and") => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${last} ${names[names.length - 1]}`);

/** Under a sentence that may mean something else than what it matched. */
export const SHOW = "Show what we matched";
const SEND = "Send it to Cosmos as you typed it.";
/** From its About page, which names no brand for them. */
const CARRIES = "Cosmos says it carries canned goods and drinks.";
/** When no pack answers it: a heading and one line. */
export function said(found: Found): { title: string; line: string } | undefined {
  const { kind, older, unlisted, called, typed } = found;
  if (found.pending) return undefined;
  if (kind === "none" && found.range) return { title: CARRIES, line: "Ask what’s in." };
  if (kind === "none" && unlisted.length > 0 && unlisted.length < 4) return { title: `We didn’t find ${listing(unlisted, "or")} in this list.`, line: "Ask Cosmos." };
  if (kind === "none" && /^\S+$/.test(typed)) return { title: "We didn’t find that in this list.", line: "Ask Cosmos." };
  if (kind === "none") return { title: "That wording didn’t match a brand here.", line: SEND };
  if (kind === "guess") return { title: "We may have read that wrong, so we haven’t guessed.", line: SEND };
  if (kind === "unsure" && found.which) return { title: "We couldn’t tell which packs to leave out.", line: "Ask Cosmos with your original message." };
  if (kind === "unsure") return { title: "Ask Cosmos about this one.", line: "It goes as you wrote it." };
  if (kind === "diet") return { title: "We can’t tell from here.", line: SEND };
  if (kind === "service") return { title: "Ask Cosmos", line: "Cosmos takes orders, product questions and delivery questions by phone and email." };
  if (kind === "principal") return { title: `${called} is on Cosmos’s home page`, line: `Ask Cosmos which ${called} products are available today.` };
  if (kind === "display") return { title: `${found.subject ? a(found.subject).replace("a", "A") : "A display"} in your store`, line: `Ask which ${found.subject ? "ones" : "brands"} could go on display, and what it takes.` };
  if (kind === "older" && found.none) return { title: "In an older catalog", line: `Cosmos hasn’t posted ${listing(found.none.brands, "or")} ${found.none.what}. ${older.length > 1 ? "These were" : "This was"} online some time between 2014 and 2020.` };
  if (kind === "older") return { title: "In an older catalog", line: `Cosmos listed ${older.length > 1 ? "these" : "this"} online some time between 2014 and 2020. Ask if ${older.length > 1 ? "they’re" : "it’s"} still around.` };
  return undefined;
}

const rows = ({ brands, asked, posted }: Found) => brands.reduce((sum, { id }) => sum + (posted.get(id) ?? []).slice(0, asked.get(id)).length, 0);
/** "2 items", "31 items from 16 brands". One for every button, so a product in two sizes is two. */
function count(found: Found): string {
  const all = rows(found);
  return `${all} ${all === 1 ? "item" : "items"}${found.brands.length > 1 ? ` from ${found.brands.length} brands` : ""}`;
}

/** "Lysol hand soap": one item by its own name, more of them by the brand's. */
const shown = (found: Found) =>
  found.brands.map((brand) => {
    const [item, ...more] = (found.posted.get(brand.id) ?? []).slice(0, found.asked.get(brand.id) ?? 0);
    return item && more.length === 0 ? fullName(brand, item).replace(/(?<= )(?:Hand|Disinfectant|Toilet|Trigger|Bar|Deodorant|Petroleum|Dishwashing|Hazelnut|Crackers|Deep|Beauty)\b(?= [a-z]|$)/, (word) => word.toLowerCase()) : brand.name;
  });
/** What they asked for that found nothing. */
export function unmatched({ also, lost = [] }: Found, most = Infinity): string {
  const rest = also.length > most + 1 ? `${also.slice(0, most).join(", ")} or ${also.length - most} more` : listing(also, "or");
  if (lost.length > 0) return `We couldn’t match the ${listing([...lost, ...also])} ${lost.length + also.length > 1 ? "requests" : "request"}.`;
  return also.length > 0 ? `We couldn’t match ${rest}.` : "";
}
/**
 * Two sentences at most. The first says how many there are when every word was understood, or that these are the closest.
 * The second is what else they should know: a part that found nothing, then a delivery, then that their own words go as they are.
 * `most` is how many leftover parts there's room to name.
 */
export function status(found: Found, most = Infinity): string {
  const { kind, brands, older, typed, picked } = found;
  // Tapped and never typed: there's nothing to answer.
  if (!typed) return "";
  if (found.waiting && !picked) return found.waiting === "failed" ? "The search didn’t load. Type again to retry, or ask Cosmos as you typed it." : "Loading the search. You can ask Cosmos without it, as you typed it.";
  if (found.pending) return "Your question goes as you typed it.";
  if (kind === "all" && found.browse) return "Here’s the whole list. Your question goes as you typed it.";
  if (kind === "all") return `That wording didn’t match a brand here. ${SEND}`;
  if (found.choice && !picked) {
    const { choice, ...plain } = found;
    const first = status({ ...plain, without: plain.without }, most).split(/(?<=[.!?]) (?=[A-Z])/)[0]!;
    return `${first} Do you want ${choice.want}, or no ${choice.not}?`;
  }
  const gap = [unmatched(found, most), found.range && kind !== "none" ? CARRIES.replace(/\.$/, ", so ask what’s in.") : ""].filter(Boolean).join(" ");
  const others =
    gap
      ? gap
      : found.held?.length
        ? `Not shown: ${listing(found.held)}.`
        : found.none && !picked
          ? `Cosmos hasn’t posted ${listing(found.none.brands, "or")} ${found.none.what}.`
          : found.unsaid
            ? `${brands.length === 1 && rows(found) === 1 ? "This name doesn’t" : "These names don’t"} say ${found.unsaid}, so ask about ingredients.`
            : found.unpacked
              ? "Some names don’t say how they’re packed, so ask Cosmos."
              : found.untold
              ? `We can’t tell if ${brands.length === 1 && rows(found) === 1 ? "it’s" : "they’re"} ${found.untold}.`
              : "";
  const answer = kind === "older" ? undefined : said(found);
  if (answer) return `${answer.title}${/[.]$/.test(answer.title) ? "" : "."} ${others || answer.line}`.trim();
  const close = isClose(found);
  const catalog = older.length > 0 ? `${older.length} ${older.length === 1 ? "name" : "names"} from a 2014–2020 catalog` : "";
  const counted = picked || kind === "older" ? "" : count(found);
  const names = shown(found);
  const handed = found.handover && kind !== "older" ? { delivery: "Ask Cosmos about delivery.", pickup: "Ask Cosmos whether pickup is available.", both: "Ask Cosmos about delivery, and whether pickup is available." }[found.handover] : "";
  if (isDone(found) && kind !== "older") {
    const what = found.brands.length > 3 || found.brands.length === 0 ? count(found) : listing(brands.map(({ name }) => name));
    return [picked ? "" : `${what}, without ${listing(found.without!, "or")}.`, handed || (catalog ? `There ${older.length === 1 ? "is" : "are"} also ${catalog}.` : "")].filter(Boolean).join(" ");
  }
  const read = found.readAs?.length && close && kind !== "older" ? `We read ${found.readPart ? "part of that" : "that"} as ${listing(found.readAs)}` : "";
  const first = gap && !picked && kind === "match" && brands.length > 0 ? [`Found ${names.length > 3 ? count(found) : listing(names)}`, catalog] : kind === "older" ? [close ? `Closest: ${catalog}` : catalog] : close ? [read || (rows(found) + older.length < 2 ? "Closest match" : "Closest matches"), catalog] : [counted, catalog];
  return [first.filter(Boolean).join(", with "), others || handed || (close ? "Your question goes as you typed it." : "")].map((text) => (text === "" || text.endsWith(".") ? text : `${text}.`)).filter(Boolean).join(" ");
}
/** Words that name nothing, like "hello" or "do you sell to restaurants", can still be sent. */
export const loose = ({ kind, typed }: Found) => kind === "all" && typed !== "";
/** What stands over a row, when it starts what else the brand has. The same product in another pack comes first, then the rest. */
export function otherTitle(brand: Brand, { sized, asked, posted }: Found, at: number): string | undefined {
  const most = asked.get(brand.id);
  const items = posted.get(brand.id) ?? brand.posted;
  if (most === undefined || most === 0 || at < most) return undefined;
  const title = (i: number) => (sized && items.slice(0, most).some((one) => samePack(one, items[i]!)) ? "Other sizes" : `Also from ${brand.name}`);
  return at === most || title(at) !== title(at - 1) ? title(at) : undefined;
}
