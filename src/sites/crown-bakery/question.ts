import { typedFor } from "./find";
import { noticeText } from "./menu";
import { artisan, breadHoliday, cakeHoliday, dayName, holidayNote } from "./opening";
import { donutOn, doors, holidayOn, longDate, nextShopDay, weekday, type OrderClock } from "./order-clock";
import site from "./site.json";
import type { Asking, Trial } from "./state";

export const SHOP_EMAIL = site.contact.email;
const cakes = site.contact.cakeEmail;
const DEPOSIT: Row = ["Deposit", "50% when you order, in the shop or online"];

type Row = [label: string, value: string];
const IN_SHOP: Row = ["In the shop", "Most breads are, daily. Some are baked in small numbers"];
/** Cheesecake is on two of their menus, and each menu has its own address. */
const TWINS = { Cakes: "Cakes. The pies menu has a cheesecake too", Pies: "Pies. For one in a cake size, pick the one under Cakes" };
const PHOTO: Row = ["Photo", "Want a photo on top? Send it at least 24 hours ahead"];
const TERMS: Row = ["Regular orders", "Ask the bakery about days and terms"];
/** Words that make an unlisted thing a cake order. Anything else goes to the shop. */
const ABOUT_CAKE = /cake|photo|picture|foto|birthday|wedding|decorat|frosting|fondant|topper/i;
const an = (text: string) => (/^(8|11|18)\b|^[aeiou]/i.test(text) ? `an ${text}` : `a ${text}`);

export interface Question {
  title: string;
  /** What the buyer should know. It stays on the sheet: the bakery doesn't need its own rules sent back. */
  rows: Row[];
  /** What the bakery needs besides the title and the buyer's own words. */
  send?: Row[];
  /** A question ready to send. Without one the box starts empty and has to be filled. */
  text?: string;
  /** What goes in the box. */
  hint?: string;
  example?: string;
  /** Asks for the day and time in a field of its own. A cake made to order needs one; anything else can leave it out. */
  when?: "needed" | "optional";
  /** The bakery's own list for a cake order. A size or a flavor already picked isn't asked again. */
  cake?: { size?: boolean; flavor?: boolean; custom?: boolean };
  /** A cake size they already typed, picked for them. */
  size?: string;
  /** The address it goes to. The shop's own, unless it's a cake order. */
  to?: string;
}

/** "Ask about ube donuts" */
function donutTitle(name: string): string {
  if (/dozen$/i.test(name)) return "the half-half dozen";
  const kept = /Pebbles$/.test(name) ? name : name.toLowerCase();
  if (/donuts$/.test(kept)) return kept;
  return /(fritter|swirl)$/.test(kept) ? `${kept}s` : `${kept} donuts`;
}

/** What a sheet says and asks. It always answers for the real time, whatever the slider is showing. */
export function question(about: Asking, now: OrderClock, trial: Trial | null = null): Question {
  const callRow = (holiday: number | null): Row[] => (holiday === null ? [] : [["Call first", `${holidayNote(holiday, now.today)}. Check pickup days before you order`]]);
  /** On and before a big holiday, every cake sheet says so, counting the days of notice it needs. */
  const cakeCall = (notice?: number) => callRow(cakeHoliday(now, notice));
  if (about.kind === "supply") {
    return {
      title: "Ask about regular orders",
      rows: [["For", "A restaurant, hotel or store"], TERMS, ...callRow(breadHoliday(now))],
      hint: "How many, and which days?",
      example: "20 dozen hamburger buns a week, on Monday and Thursday",
    };
  }
  if (about.kind === "search") {
    return {
      title: `Ask about “${about.words}”`,
      rows: [["Looking for", about.words], ...(about.page === "breads" ? callRow(breadHoliday(now)) : cakeCall())],
      text: `I’m looking for “${about.words}”. Do you make it, and how far ahead should I order?`,
      ...(about.page === "cakes" && { when: "optional" }),
      to: ABOUT_CAKE.test(about.words) ? cakes : SHOP_EMAIL,
    };
  }
  if (about.kind === "size") {
    return {
      title: `Ask about ${an(about.size.replace(/\u00a0in\b/, "-\u2060inch"))} cake`,
      rows: [["Serves", about.servings], ...(about.stock ? ([["In the shop", about.stock]] as Row[]) : []), ["Order ahead", about.ahead], PHOTO, ...cakeCall(about.notice), DEPOSIT],
      when: "needed",
      cake: { flavor: true },
      text: about.typed,
      example: "A unicorn theme. What would it cost?",
      to: cakes,
    };
  }

  const { item } = about;
  /** What they typed, kept in their words where the question or the empty box starts, so they can still change it. */
  const { words, size } = typedFor(item, about.typed);
  const own = words ? `I’m looking for “${words}”. ` : "";
  if (item.page === "donuts") {
    const next = item.days ? [0, 1, 2, 3, 4, 5, 6].map((n) => nextShopDay(now) + n).find((day) => donutOn(day)?.toLowerCase() === item.name.toLowerCase()) : undefined;
    const title = `Ask about ${donutTitle(item.name)}${item.double && item.options ? ` (${item.options.toLowerCase()})` : ""}`;
    if (next === undefined) return { title, rows: [...(item.options && !item.double ? ([["Comes as", item.options]] as Row[]) : []), ...cakeCall()], when: "optional", text: `${own}I’d like a box of these. Do I need to order ahead?` };
    const holiday = holidayOn(next);
    const made: Row = ["Made on", item.days![0] === 0 ? "Sunday and Wednesday" : "Tuesday and Thursday"];
    if (holiday) return { title, rows: [made, ["Call first", holidayNote(next, now.today)]], text: `${own}Are you open on ${holiday}, and can I get a box of these that day?` };
    return {
      title,
      rows: [made, ["Next", `${next === now.today ? "Today, " : ""}${longDate(next)}`]],
      text: `${own}I’d like a box of these ${next === now.today ? "today" : `on ${weekday(next)}`}. Do I need to order ahead?`,
    };
  }

  const twin = (item.double || item.name === "Ultimate Chocolate Cake") && item.options;
  const title = `Ask about ${item.name}${twin ? ` (${item.options})` : ""}`;
  const choice: Row[] = item.options && !twin ? [["Comes as", item.options]] : [];
  /** Around a big holiday the date is the question, so nothing here names one. */
  const around = (holiday: number, first: Row[], ready: string): Question => ({
    title,
    rows: [...choice, ...first, ["Call first", `${holidayNote(holiday, now.today)}. Check pickup days before you order`]],
    text: `${own}${ready}hich days can I pick this up around ${holidayOn(holiday)}, and when should I order?`,
  });

  if (item.page === "cakes") {
    const menus = item.twin ? ([["Menu", TWINS[item.twin]]] as Row[]) : [];
    const send: Row[] = item.twin ? [["Menu", item.twin]] : [];
    if (item.custom) {
      return {
        title: "Ask about a custom or photo cake",
        rows: [
          ["Custom", "Decorated for your theme or occasion. Order ahead"],
          ["Photo", "Printed on any cake size. Send it and order at least 24 hours ahead, longer for some flavors and sizes. A same-day print may be possible for a rush fee, if there’s staff for it"],
          ...cakeCall(),
          DEPOSIT,
        ],
        when: "needed",
        cake: { size: true, flavor: true, custom: true },
        size,
        text: words,
        hint: "The theme, or what’s in the photo",
        example: "A unicorn with a gold horn, like the picture I’ll send",
        to: cakes,
      };
    }
    if (item.about === undefined) {
      const stocked = item.stocked ? ([["In the shop", item.stocked]] as Row[]) : [];
      const party = item.group === "For a party" && !item.stocked;
      return {
        title,
        send,
        rows: [...menus, ...stocked, ...(stocked.length ? [] : choice), ...cakeCall(), ...(party ? [DEPOSIT] : [])],
        ...(party
          ? { when: "needed", text: words, hint: "How many, with any flavor, theme and wording", example: "24, chocolate, blue and white for a baby shower", to: cakes }
          : { when: "optional", text: `${own}How far ahead should I order, and what would it cost?` }),
      };
    }
    return {
      title,
      rows: [...menus, ["Made of", item.about], ["Order ahead", noticeText(item) ?? "Most flavors are ready made at 9 in. Ask about larger sizes"], PHOTO, ...cakeCall(item.notice?.days), DEPOSIT],
      send,
      size,
      text: words,
      when: "needed",
      cake: { size: true },
      example: "Candles on the side. What would it cost?",
      to: cakes,
    };
  }

  const vegan: Row[] = item.vegan ? [["On the menu", "Marked vegan-friendly"]] : [];
  if (about.kitchen || about.bulk) {
    return {
      title,
      // From a search, all they've said is how much. Only the kitchen list says it's for a kitchen.
      rows: [...choice, ...vegan, ...(about.kitchen ? ([["For", "A kitchen"]] as Row[]) : []), TERMS, ...callRow(breadHoliday(now))],
      send: about.kitchen ? [["For", "A kitchen"]] : [],
      text: words,
      hint: "How many, and which days?",
      example: "6 dozen, every Monday and Thursday",
    };
  }
  if (item.lead === "artisan") {
    const { day, holiday, check } = artisan(now);
    const order: Row = ["Order", "Two days ahead, with a deposit"];
    if (holiday !== null) return around(holiday, [...vegan, order], "W");
    const later = now.phase === "after-close" ? "Order tomorrow" : null;
    return {
      title,
      rows: [
        ...choice,
        ...vegan,
        order,
        [later ?? "Pickup", later ? `For ${longDate(day)}` : `${longDate(day)} at the earliest`],
        ...(check ? ([["Past 2 pm", "Call to check the date"]] as Row[]) : []),
      ],
      text: `${own}Can I order this for pickup on ${longDate(day)}? How much is the deposit?`,
    };
  }
  if (item.lead === "next") {
    const day = longDate(now.breadDay);
    const holiday = breadHoliday(now);
    const open = doors(now) === "open";
    if (holiday !== null) {
      // The eve is an ordinary day in the shop, unless it's tomorrow's order they're asking about. The holiday itself may not be.
      const today = open && !(trial && trial.day > now.today);
      const start = today ? "Do you have this in the shop today? And w" : doors(now) === "holiday" ? "Are you open today? And w" : "W";
      return around(holiday, [...vegan, ...(today ? [IN_SHOP] : [])], start);
    }
    return {
      title,
      rows: [
        ...choice,
        ...vegan,
        IN_SHOP,
        ["To be sure", `Order by 2 pm ${dayName(now.orderDay, now.today)}, with a deposit, for ${day}`],
      ],
      text: `${own}${open ? "Do you have this in the shop today? If not, can I" : "Can I"} order it for pickup on ${day}?`,
    };
  }
  // Breakfast and savory: no lead time is published, so nothing here promises a day.
  const from: Row = ["From", item.group];
  const holiday = breadHoliday(now);
  const today = doors(now) === "open" && !(holiday !== null && trial && trial.day > now.today);
  if (holiday !== null) return around(holiday, [from], today ? "Do you have this in the shop today? And w" : doors(now) === "holiday" ? "Are you open today? And w" : "W");
  return { title, rows: [...choice, from], text: `${own}${today ? "Do you have this in the shop today" : `Will you have this in the shop ${dayName(nextShopDay(now), now.today)}`}, or should I order ahead?` };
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
export function message({ title, send = [], to = SHOP_EMAIL }: Question, { question: words, day = "", size = "", flavor = "", wording = "", photo, name, reply }: Answers): string {
  const lines = [...send, ["Pickup", day], ["Size", size], ["Flavor", flavor], ["Wording and color", wording], ["Photo", photo ? `I’ll email it to ${to}` : ""]]
    .filter(([, value]) => value!.trim())
    .map(([label, value]) => `${label}: ${value}`);
  return [title.replace(/^Ask about/, "About"), ...lines, ...(words.trim() ? ["", words.trim()] : []), "", `${name} · ${reply}`].join("\n");
}
