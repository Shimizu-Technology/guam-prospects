import { noticeText, type Item } from "./menu";
import { dayName, holidayNote } from "./opening";
import { donutDays, doors, holidayToday, longDate, nextShopDay, weekday, type OrderClock } from "./order-clock";
import { rule, type Subject } from "./rules";
import { asTyped, cakeNamed, leftOver, read, type Read } from "./search";
import { sizeFor } from "./sizes";
import site from "./site.json";
import type { Asking } from "./state";

export const SHOP_EMAIL = site.contact.email;
const CAKE_EMAIL = site.contact.cakeEmail;

type Row = [label: string, value: string];
const DEPOSIT: Row = ["Deposit", "50% when you order, in the shop or online"];
const IN_SHOP: Row = ["In the shop", "Most breads are, daily. Some are baked in small numbers"];
/** Cheesecake is on two of their menus, and each menu has its own address. */
const TWINS = { Cakes: "Cakes. The pies menu has a cheesecake too", Pies: "Pies. For one in a cake size, pick the one under Cakes" };
const PHOTO: Row = ["Photo", "Printed on any cake size. Send it and order at least 24 hours ahead, longer for some flavors and sizes. A same-day print may be possible for a rush fee, if there’s staff for it"];
const TERMS: Row = ["Regular orders", "Ask the bakery about days and terms"];
const DELIVERY: Row = ["Delivery", "Cakes can be delivered for a fee based on distance, with advance notice"];
/** Words that make a question one for the cake address. Anything else goes to the shop. */
const ABOUT_CAKE = /cake|photo|picture|foto|birthday|wedding|decorat|frosting|filling|icing|fondant|topper|tres leches|gateau|torte|mousse|theme|sheet|tier|feed|serv/i;
/** A custom cake has no notice of its own on the menu, only "advance notice", so its holidays are counted like the slowest one's. */
export const CUSTOM: Subject = { name: "A custom cake", page: "cakes", custom: true, notice: { days: 4, from: "8 × 12" } };
const an = (text: string) => (/^(8|11|18)\b|^[aeiou]/i.test(text) ? `an ${text}` : `a ${text}`);

export interface Question {
  title: string;
  /** What the buyer should know. It stays on the sheet: the bakery doesn't need its own rules sent back. */
  rows: Row[];
  /** On a cake, the bakery's terms, folded into one line. */
  terms?: Row[];
  /** What the bakery needs besides the title and the buyer's own words. */
  send?: Row[];
  /** What's in the box: their search exactly as typed, or a plain question when they only named the item. */
  text: string;
  hint?: string;
  example?: string;
  /** Asks for the day and time in a field of its own. A cake made to order needs one; anything else can leave it out. */
  when?: "needed" | "optional";
  /** The bakery's own list for a cake order. A size or a flavor already picked isn't asked again. */
  cake?: { size?: boolean; flavor?: boolean; custom?: boolean };
  size?: string;
  flavor?: string;
  /** The day they typed, for the day field. */
  day?: string;
  photo?: boolean;
  /** The first line of the message, when it isn't the title. */
  subject?: string;
  /** The address it goes to. The shop's own, unless it's a cake order. */
  to: string;
  /** What `rule` needs to check their day, and the day itself when the sheet has no field for it. */
  item?: Subject;
  asked?: number;
}

/** "Ask about ube donuts" */
function donutTitle(name: string): string {
  if (/dozen$/i.test(name)) return "the half-half dozen";
  const kept = /Pebbles$/.test(name) ? name : name.toLowerCase();
  if (/donuts$/.test(kept)) return kept;
  return /(fritter|swirl)$/.test(kept) ? `${kept}s` : `${kept} donuts`;
}
function titleOf(item: Item): string {
  if (item.custom) return "Ask about a custom or photo cake";
  if (item.page === "donuts") return `Ask about ${donutTitle(item.name)}${item.double && item.options ? ` (${item.options.toLowerCase()})` : ""}`;
  return `Ask about ${item.name}${twin(item) ? ` (${item.options})` : ""}`;
}
/** The options are in the title when two items share a name. */
const twin = (item: Item) => (item.double || item.name === "Ultimate Chocolate Cake") && item.options;

/**
 * What a search puts on an item's sheet. If the item, an amount and the form's own fields say all of it, the
 * box keeps its plain question. If anything is left over, even one word, their whole text goes in as typed.
 */
function carry(item: Item, typed: string | undefined, now: OrderClock): { read: Read; text: string; amount?: string } | null {
  if (!typed?.trim()) return null;
  const said = read(item.page, typed, now);
  const title = titleOf(item);
  const fields = item.page === "cakes" && (item.about || item.custom);
  if (fields) {
    const moved = [...(said.day?.day !== undefined ? said.day.spots : []), said.size ? said.sizeWords : ""];
    const rest = moved.reduce((text, words) => (words ? text.replace(words, " ") : text), said.typed).replace(/\b(?:for|on|by|at)\s*$/i, "").replace(/\bphoto\b/i, " ");
    return { read: said, text: leftOver(rest, title, "cakes") ? asTyped(said.typed) : "" };
  }
  const bare = said.amount ? said.typed.replace(said.amount, " ") : said.typed;
  if (leftOver(bare, title, item.page)) return { read: said, text: asTyped(said.typed) };
  return { read: said, text: "", amount: said.amount };
}

/** What a sheet says and asks. It always answers for the real time, whatever the slider on Home is showing. */
export function question(about: Asking, now: OrderClock): Question {
  /** On and before a big holiday, every sheet says so. */
  const callFirst = (item: Subject, day?: number): Row[] => {
    const { holiday, donut, conflict } = rule({ item, day, at: now });
    // Their own day already says it.
    if (conflict === "holiday" || conflict === "eve") return [];
    const near = holiday ?? donut?.holiday ?? null;
    return near === null ? [] : [["Call first", `${holidayNote(near, now.today)}. Check pickup days before you order`]];
  };
  if (about.kind === "supply") {
    const typed = about.typed?.trim();
    return {
      title: "Ask about regular orders",
      rows: [["For", "A restaurant, hotel or store"], TERMS, ...callFirst({ lead: "next" })],
      text: typed ? asTyped(typed) : "",
      hint: "How many, and which days?",
      example: "20 dozen hamburger buns a week, on Monday and Thursday",
      to: SHOP_EMAIL,
    };
  }
  if (about.kind === "search") {
    const typed = about.words.trim();
    const cake = about.page === "cakes" ? ABOUT_CAKE.test(typed) || read("cakes", typed, now).people > 0 || !!cakeNamed(typed) : /\bcakes?\b/i.test(typed) && !/cake donut/i.test(typed);
    return { title: "Ask a question", subject: "", rows: callFirst(about.page === "cakes" ? CUSTOM : { lead: "next" }), text: asTyped(typed), to: cake ? CAKE_EMAIL : SHOP_EMAIL };
  }
  if (about.kind === "size") {
    const said = about.typed?.trim() ? read("cakes", about.typed, now) : null;
    const flavor = about.typed ? cakeNamed(about.typed) : undefined;
    return {
      title: `Ask about ${an(about.size.replace(/\u00a0in\b/, "-\u2060inch"))} cake`,
      rows: [["Serves", about.servings], ...(about.stock ? ([["In the shop", about.stock]] as Row[]) : []), ...callFirst(CUSTOM)],
      terms: [["Order ahead", about.ahead], PHOTO, DELIVERY, DEPOSIT],
      when: "needed",
      day: said?.day?.words,
      cake: { flavor: true },
      size: about.size,
      flavor: flavor?.name,
      photo: said?.photo,
      text: said ? asTyped(said.typed) : "",
      example: "A unicorn theme. What would it cost?",
      to: CAKE_EMAIL,
      item: { page: "cakes" },
    };
  }

  const { item } = about;
  const title = titleOf(item);
  const said = carry(item, about.typed, now);
  const asked = said?.read.day?.day;
  const choice: Row[] = item.options && !twin(item) ? [["Comes as", item.options]] : [];
  const amount: Row[] = said?.amount ? [["How many", said.amount]] : [];

  if (item.page === "cakes") {
    const menus = item.twin ? ([["Menu", TWINS[item.twin]]] as Row[]) : [];
    const send: Row[] = [...(item.twin ? ([["Menu", item.twin]] as Row[]) : []), ...amount];
    const size = said ? (said.read.size ?? sizeFor(said.read.people))?.name : undefined;
    const form = { size, day: said?.read.day?.words, photo: said?.read.photo, text: said?.text ?? "", when: "needed" as const, to: CAKE_EMAIL };
    if (item.custom) {
      const flavor = said ? cakeNamed(said.read.typed) : undefined;
      return {
        title,
        rows: [["Custom", "Decorated for your theme or occasion. Order ahead"], ...callFirst(CUSTOM)],
        terms: [PHOTO, DELIVERY, DEPOSIT],
        ...form,
        cake: { size: true, flavor: true, custom: true },
        flavor: flavor?.name,
        hint: "The theme, or what’s in the photo",
        example: "A unicorn with a gold horn, like the picture I’ll send",
        item: { ...CUSTOM, notice: undefined },
      };
    }
    if (item.about) {
      return {
        title,
        rows: [...menus, ["Made of", item.about], ["Order ahead", noticeText(item) ?? "Most flavors are ready made at 9 in. Ask about larger sizes"], ...callFirst(item)],
        terms: [PHOTO, DELIVERY, DEPOSIT],
        send,
        ...form,
        cake: { size: true },
        example: "Candles on the side. What would it cost?",
        item,
      };
    }
    const stocked = item.stocked ? ([["In the shop", item.stocked]] as Row[]) : [];
    const rows = [...menus, ...stocked, ...(stocked.length ? [] : choice), ...amount, ...callFirst(item)];
    if (item.group === "For a party" && !item.stocked) {
      return { title, rows: [...rows, DELIVERY, DEPOSIT], send, when: "needed", cake: {}, day: said?.read.day?.words, text: said?.text ?? "", hint: "How many, with any flavor, theme and wording", example: "24, chocolate, blue and white for a baby shower", to: CAKE_EMAIL, item: { ...CUSTOM, name: item.name, notice: undefined } };
    }
    return { title, rows, send, when: "optional", day: said?.read.day?.words, text: said?.text || "How far ahead should I order, and what would it cost?", to: SHOP_EMAIL, item };
  }

  const yours: Row[] = asked === undefined ? [] : [["Your day", longDate(asked)]];
  const base = { title, send: amount, to: SHOP_EMAIL, item, asked };
  if (item.page === "donuts") {
    const box = said?.amount || /dozen/i.test(item.name) ? "" : "I’d like a box of these";
    if (!item.days) {
      return { ...base, rows: [...(item.options && !item.double ? ([["Comes as", item.options]] as Row[]) : []), ...amount, ...yours, ...callFirst(item, asked)], when: "optional", day: asked === undefined ? undefined : said!.read.day!.words, asked: undefined, text: said?.text || `${box && `${box}. `}Do I need to order ahead?` };
    }
    const next = rule({ item, at: now }).donut!;
    const on = `${next.day === now.today ? "Today, " : ""}${longDate(next.day)}`;
    const text = next.holiday !== null ? `Are you open ${dayName(next.day, now.today) === weekday(next.day) ? `on ${weekday(next.day)}` : dayName(next.day, now.today)}, and will you have these?` : `${box ? `${box} ${next.day === now.today ? "today" : `on ${weekday(next.day)}`}` : `Can I pick these up ${next.day === now.today ? "today" : `on ${weekday(next.day)}`}`}${box ? "." : "?"} Do I need to order ahead?`;
    return { ...base, rows: [["Made on", donutDays(item.days)], ...(yours.length ? yours : ([["Next", on]] as Row[])), ...amount, ...callFirst(item, asked)], text: said?.text || text };
  }

  const vegan: Row[] = item.vegan ? [["On the menu", "Marked vegan-friendly"]] : [];
  if (about.kitchen) {
    return { ...base, rows: [...choice, ...vegan, ["For", "A kitchen"], TERMS, ...callFirst({ lead: "next" })], send: [["For", "A kitchen"]], text: "", hint: "How many, and which days?", example: "6 dozen, every Monday and Thursday" };
  }
  const { holiday, promise, earliest, check, placed } = rule({ item, at: now });
  const call = callFirst(item, asked);
  const open = doors(now) === "open";
  const first: Row[] = item.lead === "artisan" ? [["Order", "Two days ahead, with a deposit"]] : item.lead === "next" ? [IN_SHOP] : [["From", item.group]];
  const promised: Row[] =
    holiday !== null
      ? []
      : promise
        ? [[`Order by 2 pm${promise.by === now.today ? "" : " tomorrow"}`, `With a deposit, it’s guaranteed for ${longDate(promise.day)}`]]
        : earliest !== null
          ? [["Earliest pickup", `${longDate(earliest)}${check ? ". It’s past 2 pm, so call to check" : placed > now.today ? ", if you order tomorrow" : ""}`]]
          : [];
  const stock = open ? "Do you have this in the shop today?" : holidayToday(now) ? "Are you open today?" : "";
  const day = promise?.day ?? earliest;
  const text =
    holiday !== null
      ? `${item.lead === "artisan" ? "" : `${stock} `}Which days can I pick this up around ${holidayNote(holiday, now.today).split(" is ")[1]}?`
      : day === null
        ? open
          ? `${stock} Or should I order ahead?`
          : `Will you have this in the shop ${dayName(nextShopDay(now), now.today)}, or should I order ahead?`
        : `${promise && stock ? `${stock} If not, can I order it` : "Can I order this"} for pickup on ${longDate(day)}?`;
  return { ...base, rows: [...choice, ...vegan, ...amount, ...first, ...promised, ...yours, ...call], text: said?.text || text.trim() };
}

/** What the buyer filled in. */
export interface Answers {
  question: string;
  day?: string;
  size?: string;
  flavor?: string;
  wording?: string;
  photo?: boolean;
  name: string;
  reply: string;
}

/** The message as it would arrive: what it's about, their answers, their words, and how to reach them. */
export function message({ title, subject, send = [], cake, to }: Question, { question: words, day = "", size = "", flavor = "", wording = "", photo, name, reply }: Answers): string {
  const lines = [...send, [cake ? "Pickup or delivery" : "Pickup", day], ...(cake?.size || !cake ? [["Size", size]] : []), ["Flavor", flavor], ["Wording and color", wording], ["Photo", photo ? `I’ll email it to ${to}` : ""]]
    .filter(([, value]) => value!.trim())
    .map(([label, value]) => `${label}: ${value}`);
  const about = subject ?? title.replace(/^Ask about/, "About");
  return [about, ...lines, ...(words.trim() ? ["", words.trim()] : []), "", `${name} · ${reply}`].join("\n").trimStart();
}
