import { AskSheet } from "../../kit/AskSheet";
import { noticeText } from "./menu";
import { clockTime, CUTOFF, donutOn, doors, holidayOn, longDate, nextShopDay, weekday } from "./order-clock";
import site from "./site.json";
import { useShop, type Asking } from "./state";

const PHONE = "(671) 734-4826";
const shop = { label: "Crown Bakery", email: site.contact.email, phone: PHONE };
const cakes = { label: "Cake orders", email: site.contact.cakeEmail, phone: PHONE };

type Row = [label: string, value: string];
const an = (text: string) => (/^(8|11|18)\b|^[aeiou]/i.test(text) ? `an ${text}` : `a ${text}`);

/** One question about one thing. The kit's sheet shows a preview; nothing is sent. */
export function Ask({ about, onClose }: { about: Asking; onClose: () => void }) {
  const { now, shown, trial } = useShop();
  const sheet = (title: string, rows: Row[], question: string, contact = shop) => (
    <AskSheet title={title} about={rows} contact={contact} question={question} nameLabel="Name or business" onClose={onClose} />
  );

  if (about.kind === "supply") {
    return sheet(
      "Ask about regular orders",
      [["About", "Bread for a restaurant, hotel or store"]],
      "We’d like to order bread regularly. Can you tell me how your buns and rolls are packed, and what a regular order would cost?",
    );
  }
  if (about.kind === "search") {
    return sheet(`Ask about “${about.words}”`, [["Looking for", about.words]], `Do you make ${about.words}, and how far ahead should I order?`);
  }
  if (about.kind === "size") {
    return sheet(
      `Ask about ${an(about.size)} cake`,
      [["Serves", about.servings], ...(about.stock === "Order ahead" ? [] : ([["In the shop", about.stock]] as Row[])), ["To order", about.ahead], ["Deposit", "50% when you order"]],
      `I need ${an(about.size)} cake for (date and time). Which flavors can you do, and what would it cost?`,
      cakes,
    );
  }

  const { item } = about;
  const title = `Ask about ${item.name}${/^(Dinner Rolls|Butter Rolls|Chocolate|Vanilla Glazed|Hamburger Buns|Hot Dog Buns|Cinnamon Raisin Rolls|Ultimate Chocolate Cake)$/.test(item.name) && item.options ? ` (${item.options})` : ""}`;
  const choice: Row[] = item.options && !title.includes("(") && !item.days ? [["Comes as", item.options]] : [];

  if (item.page === "cakes") {
    const cake = item.about !== undefined || item.group === "For a party";
    if (!cake) return sheet(title, [["From", item.group], ...choice], "I need these for (date). How far ahead should I order, and what would they cost?");
    const notice = noticeText(item);
    return sheet(
      title,
      [...(item.about ? ([["Made of", item.about]] as Row[]) : choice), ["Notice", notice ?? (item.about ? "Most flavors are ready made at 9 in. Ask about larger sizes" : "Ask the shop")], ["Deposit", "50% when you order"]],
      "I need this for (date and time), for (number) people, with (words) written on it. What would it cost?",
      cakes,
    );
  }
  if (item.page === "donuts") {
    const next = item.days ? [0, 1, 2, 3, 4, 5, 6].map((n) => nextShopDay(now) + n).find((day) => donutOn(day)?.toLowerCase() === item.name.toLowerCase()) : undefined;
    return sheet(
      title,
      [...choice, ...(next === undefined ? [] : ([["Made on", item.days![0] === 0 ? "Sunday and Wednesday" : "Tuesday and Thursday"], ["Next", longDate(next)]] as Row[]))],
      next === undefined ? "I’d like a box of these for (date). Do I need to order ahead?" : `I’d like a box of these on ${weekday(next)}. Do I need to order ahead?`,
    );
  }

  const at = trial === null ? null : `at ${clockTime(shown.minutes)}${shown.today > now.today ? " tomorrow" : ""}`;
  const by = at ?? (now.minutes < CUTOFF ? "by 2 pm today" : "by 2 pm tomorrow");
  if (item.lead === "artisan") {
    const day = longDate(shown.artisanDay);
    const holiday = holidayOn(shown.artisanDay);
    return sheet(
      title,
      [...choice, ["Order", `Two days ahead, with a deposit`], [`Ordered ${at ?? "now"}`, `Ready ${day}`], ...(holiday ? ([["Call first", `That’s ${holiday}`]] as Row[]) : [])],
      `Can I order this for pickup on ${day}? How much is the deposit?`,
    );
  }
  if (item.lead === "next") {
    const day = longDate(shown.breadDay);
    const holiday = holidayOn(shown.breadDay);
    const today = doors(now) === "closed" ? "" : `Do you have this in the shop today? If not, can I`;
    return sheet(
      title,
      [...choice, ["In the shop", "Most breads are, every day"], ["To be sure", `Order ${by}, with a deposit, for ${day}`], ...(holiday ? ([["Call first", `That’s ${holiday}`]] as Row[]) : [])],
      `${today || "Can I"} order it for pickup on ${day}?`,
    );
  }
  return sheet(title, [...choice, ["From", "Breakfast and savory"]], "Do you have these in the shop today, or should I order ahead?");
}
