import { find, typedFor, type Typed } from "./find";
import { noticeText, type Item, type Page } from "./menu";
import { artisan, breadHoliday, cakeHoliday, dayName, holidayNote } from "./opening";
import { dayNumber, doors, holidayOn, holidayToday, longDate, nextShopDay, weekday, weekdayIndex, type OrderClock } from "./order-clock";
import { proper, reading, type Day } from "./reading";
import site from "./site.json";
import type { Asking } from "./state";

export const SHOP_EMAIL = site.contact.email;
const cakes = site.contact.cakeEmail;
const DEPOSIT: Row = ["Deposit", "50% when you order, in the shop or online"];

type Row = [label: string, value: string];
const IN_SHOP: Row = ["In the shop", "Most breads are, daily. Some are baked in small numbers"];
/** Cheesecake is on two of their menus, and each menu has its own address. */
const TWINS = { Cakes: "Cakes. The pies menu has a cheesecake too", Pies: "Pies. For one in a cake size, pick the one under Cakes" };
const PHOTO: Row = ["Photo", "Want a photo on top? Send it at least 24 hours ahead"];
const TERMS: Row = ["Regular orders", "Ask the bakery about days and terms"];
const DELIVERY: Row = ["Delivery", "Cakes can be delivered for a fee based on distance, with advance notice"];
/** Words that make an unlisted thing a cake order. Anything else goes to the shop. */
const ABOUT_CAKE = /cake|photo|picture|foto|birthday|wedding|decorat|frosting|fondant|topper|tres leches|gateau|torte|mousse|theme/i;
/** A custom cake has no notice of its own on the menu, only "advance notice", so it's warned like the slowest one. */
const CUSTOM_NOTICE = 4;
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
  /** The flavor they already typed. */
  flavor?: string;
  /** The day they already typed, put in the day field. */
  day?: string;
  /** The first line of the message, when it isn't the title. Empty when their own question says it all. */
  subject?: string;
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

/** Today, or the next time that day comes round. Undefined when their words don't settle on one. */
function resolve(day: Day | undefined, now: OrderClock): number | undefined {
  if (!day) return undefined;
  if (day.offset !== undefined) return now.today + day.offset;
  if (day.weekday !== undefined) {
    const first = nextShopDay(now);
    return first + ((day.weekday - weekdayIndex(first) + 7) % 7);
  }
  return day.date === undefined ? undefined : dayNumber(now.today, day.date, day.month);
}

const ONE = /(?:bagel|donut|doughnut|loaf|cake|pie|roll|bun|baguette|boule|scone|cookie|cupcake|box|turnover|eclair|tart|dozen|fritter|cheesecake|shortcake|challah|tray|platter)$/i;
/** Names that keep their capital in the middle of a sentence. */
const PROPER = /^(?:french|texas|spanish|german|oreo|neapolitan|black forest|guam|boston)/i;
/** "Vegan bagel" is "a vegan bagel" in a sentence. "Rye" and "2 dozen buns" stay as they are. */
function some(phrase: string): string {
  const head = phrase.split(/\s+(?:for|on|by|with|this|next|tomorrow|today|every)\b/i)[0]!;
  const one = /^half (?:dozen|doz)\b/i.test(head) || (ONE.test(head) && !/\d/.test(head) && !/^(?:an?|the|one|\d|some|my|our|half|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty)\b/i.test(head));
  const inside = PROPER.test(phrase) ? phrase : phrase.replace(/^\p{Lu}(?!\p{Lu})/u, (letter) => letter.toLowerCase());
  return proper(one ? an(inside) : inside);
}

/**
 * The first sentence, from what they typed. A question goes as it is, with nothing added. A plain
 * name adds nothing the title doesn't say. Anything that describes the item becomes "I’d like …",
 * and only words the menu doesn't cover are quoted.
 */
function opening(typed: Typed | null, words: string): { whole?: string; lead: string; close: boolean } {
  if (!typed) return { lead: "", close: false };
  const { read } = typed;
  if (typed.answered) return { lead: read.day?.words && read.day.offset !== 0 && words === read.phrase ? `I’d like this for ${read.day.words.replace(/^To(?=morrow)/, "to")}. ` : "", close: false };
  if (read.sentence) return { whole: read.typed, lead: "", close: false };
  if ((typed.only && !read.day) || !words) return { lead: "", close: false };
  if (typed.only && words !== read.phrase) return { lead: "", close: false };
  const amount = !read.rest && read.dozens > 0;
  // "A dozen for the office" is a dozen of these. "A dozen assorted" isn't.
  const said = some(words);
  const counted = amount && !/assort|mix/i.test(words) ? said.replace(/\b(?:dozens?|doz|dz)\b(?!\s+(?:box|of\b))/i, "$& of these") : said;
  if (typed.fits) return { lead: `I’d like ${counted}. `, close: false };
  return { lead: `I’m looking for “${words}”. `, close: true };
}

/** What a sheet says and asks. It always answers for the real time, whatever the slider on Home is showing. */
export function question(about: Asking, now: OrderClock): Question {
  const callRow = (holiday: number | null): Row[] => (holiday === null ? [] : [["Call first", `${holidayNote(holiday, now.today)}. Check pickup days before you order`]]);
  /** On and before a big holiday, every cake sheet says so, counting the days of notice it needs. */
  const cakeCall = (notice?: number) => callRow(cakeHoliday(now, notice));
  if (about.kind === "supply") {
    return {
      title: "Ask about regular orders",
      rows: [["For", "A restaurant, hotel or store"], TERMS, ...callRow(breadHoliday(now))],
      text: about.typed,
      hint: "How many, and which days?",
      example: "20 dozen hamburger buns a week, on Monday and Thursday",
    };
  }
  if (about.kind === "search") {
    const read = reading(about.page, about.words);
    const warn = about.page === "breads" ? callRow(breadHoliday(now)) : cakeCall(about.page === "cakes" ? CUSTOM_NOTICE : 1);
    const to = (ABOUT_CAKE.test(about.words) && (about.page === "cakes" || /cake/i.test(about.words))) || (about.page === "cakes" && (/^deliver/i.test(read.phrase) || !!find("cakes", read.rest).found[0]?.about)) ? cakes : SHOP_EMAIL;
    const when = about.page === "cakes" && !read.sentence ? { when: "optional" as const, day: read.day?.words } : {};
    // Their own question is the whole message.
    if (read.sentence) return { title: "Ask the bakery", subject: "", rows: warn, text: read.typed, to };
    const words = (when.day ? read.bare : read.phrase) || read.phrase;
    return { title: `Ask about “${proper(words)}”`, rows: warn, text: unlisted(about.page, read), ...when, to };
  }
  if (about.kind === "size") {
    const read = about.typed ? reading("cakes", about.typed) : null;
    // "Cake for 30" is answered by the size. "Birthday cake for 30" says more.
    const named = read ? find("cakes", about.typed!).found.find((cake) => cake.about && cake.name.toLowerCase().split(" ").every((word) => read.rest.toLowerCase().includes(word))) : undefined;
    const text = !read ? "" : read.sentence && (read.rest || !read.people) ? read.typed : !named && read.rest && !/^cakes?$/i.test(read.rest) ? read.bare : read.people ? `For ${read.crowd} people` : "";
    return {
      title: `Ask about ${an(about.size.replace(/\u00a0in\b/, "-\u2060inch"))} cake`,
      rows: [["Serves", about.servings], ...(about.stock ? ([["In the shop", about.stock]] as Row[]) : []), ["Order ahead", about.ahead], PHOTO, DELIVERY, ...cakeCall(about.notice), DEPOSIT],
      when: "needed",
      day: read?.day?.words,
      cake: { flavor: true },
      flavor: named?.name,
      text,
      example: "A unicorn theme. What would it cost?",
      to: cakes,
    };
  }

  const { item } = about;
  const typed = typedFor(item, about.typed);
  // "What breads do you have today" is the usual question already.
  const asked = typed?.answered && typed.read.day?.offset === 0 && item.page === "breads" ? undefined : typed?.read.day;
  const day = resolve(asked, now);
  if (item.page === "donuts") return donut(item, typed, day, now, cakeCall);

  const twin = (item.double || item.name === "Ultimate Chocolate Cake") && item.options;
  const title = `Ask about ${item.name}${twin ? ` (${item.options})` : ""}`;
  const choice: Row[] = item.options && !twin ? [["Comes as", item.options]] : [];

  if (item.page === "cakes") {
    const menus = item.twin ? ([["Menu", TWINS[item.twin]]] as Row[]) : [];
    const send: Row[] = item.twin ? [["Menu", item.twin]] : [];
    const { whole, lead } = opening(typed, typed?.read.bare ?? "");
    /** For a cake form, whose box is only for what the fields don't ask. */
    const extra = !typed || typed.answered ? "" : (whole ?? (typed.only ? "" : typed.fits && typed.read.people > 0 && typed.read.rest.split(" ").every((word) => new RegExp(word, "i").test(`${item.full} cake`)) ? `For ${typed.read.crowd} people` : typed.read.bare));
    if (item.custom) {
      return {
        title: "Ask about a custom or photo cake",
        rows: [
          ["Custom", "Decorated for your theme or occasion. Order ahead"],
          ["Photo", "Printed on any cake size. Send it and order at least 24 hours ahead, longer for some flavors and sizes. A same-day print may be possible for a rush fee, if there’s staff for it"],
          DELIVERY,
          ...cakeCall(CUSTOM_NOTICE),
          DEPOSIT,
        ],
        when: "needed",
        day: asked?.words,
        cake: { size: true, flavor: true, custom: true },
        size: typed?.size?.name,
        text: typed && !typed.answered ? (whole ?? typed.read.bare) : "",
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
        day: asked?.words,
        rows: [...menus, ...stocked, ...(stocked.length ? [] : choice), ...cakeCall(), ...(party ? [DELIVERY, DEPOSIT] : [])],
        ...(party
          ? { when: "needed", cake: {}, text: extra, hint: "How many, with any flavor, theme and wording", example: "24, chocolate, blue and white for a baby shower", to: cakes }
          : { when: "optional", text: whole ?? `${lead}How far ahead should I order, and what would it cost?` }),
      };
    }
    return {
      title,
      rows: [...menus, ["Made of", item.about], ["Order ahead", noticeText(item) ?? "Most flavors are ready made at 9 in. Ask about larger sizes"], PHOTO, DELIVERY, ...cakeCall(item.notice?.days), DEPOSIT],
      send,
      size: typed?.size?.name,
      day: asked?.words,
      text: extra,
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
      text: typed ? (typed.read.sentence ? typed.read.typed : proper(typed.read.phrase)) : "",
      hint: "How many, and which days?",
      example: "6 dozen, every Monday and Thursday",
    };
  }

  const { whole, lead, close } = opening(typed, typed?.read.phrase ?? "");
  const holiday = item.lead === "artisan" ? artisan(now).holiday : breadHoliday(now);
  const open = doors(now) === "open";
  /** The day is theirs. If it's sooner than the bakery can be sure of, the message asks, and the sheet shows the earliest day. */
  const theirs = (earliest: number): string => {
    const onHoliday = day === undefined ? null : holidayOn(day);
    if (onHoliday) return `Are you open on ${onHoliday}, and can I order that?`;
    if (day === now.today) return open ? "Do you have that in the shop?" : "Is that possible?";
    return day === undefined || day < earliest ? "Is that possible?" : "Can I order that, and how much is the deposit?";
  };
  /** Around a big holiday the date is the question, so nothing here names one. */
  const around = (near: number, first: Row[], ready: string): Question => ({
    title,
    rows: [...choice, ...first, ...callRow(near)],
    text: whole ?? (asked ? `${lead}${theirs(now.breadDay)}` : `${lead}${ready}hich days can I pick this up around ${holidayOn(near)}, and when should I order?`),
  });
  const stock = open ? "Do you have this in the shop today? And w" : holidayToday(now) ? "Are you open today? And w" : "W";
  /** Words the menu doesn't cover: one question about them, not the usual one. */
  const unsure = close ? (typed!.partly ? "Can you do that, and when could I pick it up?" : "Is this the closest you have?") : null;

  if (item.lead === "artisan") {
    const { day: earliest, check } = artisan(now);
    const order: Row = ["Order", "Two days ahead, with a deposit"];
    if (holiday !== null) return around(holiday, [...vegan, order], "W");
    const later = now.phase === "after-close";
    return {
      title,
      rows: [
        ...choice,
        ...vegan,
        order,
        later ? ["If you order tomorrow", `Earliest pickup ${longDate(earliest)}`] : ["If you order now", `Earliest pickup ${longDate(earliest)}`],
        ...(check ? ([["Past 2 pm", "Call to check the date"]] as Row[]) : []),
      ],
      text: whole ?? `${lead}${asked ? theirs(earliest) : (unsure ?? `Can I order this for pickup on ${longDate(earliest)}? How much is the deposit?`)}`,
    };
  }
  if (item.lead === "next") {
    if (holiday !== null) return around(holiday, [...vegan, ...(open ? [IN_SHOP] : [])], stock);
    const sure = longDate(now.breadDay);
    return {
      title,
      rows: [
        ...choice,
        ...vegan,
        IN_SHOP,
        now.phase === "after-close" ? ["If you order tomorrow", `By 2 pm with a deposit, it’s guaranteed for ${sure}`] : ["If you order now", `With a deposit, it’s guaranteed for ${sure}`],
      ],
      text: whole ?? `${lead}${asked ? theirs(now.breadDay) : (unsure ?? `${open ? "Do you have this in the shop today? If not, can I" : "Can I"} order it for pickup on ${sure}?`)}`,
    };
  }
  // Breakfast and savory: no lead time is published, so nothing here promises a day.
  const from: Row = ["From", item.group];
  if (holiday !== null) return around(holiday, [from], stock);
  const usual = `${open ? "Do you have this in the shop today" : `Will you have this in the shop ${dayName(nextShopDay(now), now.today)}`}, or should I order ahead?`;
  const onDay = day !== undefined && holidayOn(day) ? `Are you open on ${holidayOn(day)}?` : day === now.today ? "Do you have that in the shop?" : "Will you have that, or should I order ahead?";
  return { title, rows: [...choice, from], text: whole ?? `${lead}${asked ? onDay : (unsure ?? usual)}` };
}

/** A donut sheet. Two of them have their own days; the rest have none published. */
function donut(item: Item, typed: Typed | null, day: number | undefined, now: OrderClock, call: () => Row[]): Question {
  const title = `Ask about ${donutTitle(item.name)}${item.double && item.options ? ` (${item.options.toLowerCase()})` : ""}`;
  const asked = typed?.read.day;
  if (!item.days) {
    // The day goes in the field, so it's said once.
    const { whole, lead, close } = opening(typed, typed?.read.bare ?? "");
    const like = lead && !typed?.only ? lead : asked ? "I’d like these. " : "I’d like a box of these. ";
    return {
      title,
      rows: [...(item.options && !item.double ? ([["Comes as", item.options]] as Row[]) : []), ...call()],
      when: "optional",
      day: whole ? undefined : asked?.words,
      text: whole ?? (close ? `${lead}${typed!.partly ? "Can you do that, and should I order ahead?" : "Is this the closest you have?"}` : `${like}Do I need to order ahead?`),
    };
  }
  const { whole, lead, close } = opening(typed, typed?.read.phrase ?? "");
  const next = [0, 1, 2, 3, 4, 5, 6].map((n) => nextShopDay(now) + n).find((d) => item.days!.includes(weekdayIndex(d)))!;
  const made: Row = ["Made on", item.days[0] === 0 ? "Sunday and Wednesday" : "Tuesday and Thursday"];
  const theirs = day !== undefined && item.days.includes(weekdayIndex(day)) ? day : undefined;
  const shown = theirs ?? next;
  const holiday = holidayOn(shown);
  const dated = `${shown === now.today ? "Today, " : ""}${longDate(shown)}`;
  const when: Row = holiday ? ["Call first", holidayNote(shown, now.today)] : [theirs === undefined ? "Next" : "Your day", dated];
  const base = { title, rows: [made, when] };
  if (whole) return { ...base, text: whole };
  if (asked) {
    const off = theirs !== undefined && holidayOn(theirs);
    return { ...base, text: `${lead}${off ? `Are you open on ${off}, and will you have them?` : theirs === undefined ? "Is that possible?" : "Do I need to order ahead?"}` };
  }
  if (close) return { ...base, text: `${lead}Can you do that, and which day?` };
  if (holiday) return { ...base, text: `${lead}Are you open on ${holiday}, and can I get ${lead ? "them" : "a box of these"} that day?` };
  const on = next === now.today ? "today" : `on ${weekday(next)}`;
  return { ...base, text: lead ? `${lead}Can I pick that up ${on}, and do I need to order ahead?` : `I’d like a box of these ${on}. Do I need to order ahead?` };
}

/** A question for something that isn't on the page. The title already names it. */
function unlisted(page: Page, { topics, needs, day, rest, dozens, trade }: ReturnType<typeof reading>): string {
  if (topics.has("jobs")) return "Are you hiring? How do I apply?";
  if (trade && !rest) return "Do you take regular orders, and what are the terms?";
  if (topics.has("ready")) return "Do you have any ready made today?";
  if (topics.has("delivery")) return "Do you deliver this, and what would it cost?";
  if (topics.has("price")) return rest ? "How much is this?" : "Could you send me your prices?";
  if (topics.has("writing")) return "Can you do that on a ready-made cake?";
  if (topics.has("hours") || topics.has("place") || topics.has("deposit") || topics.has("ahead") || topics.has("keeping")) return "Could you tell me about this?";
  if (needs.length > 0) return `${rest ? "Can you make this" : `Do you have anything like this in your ${page}`}? If so, how far ahead should I order?`;
  if (topics.has("otherSize") && !rest) return "Which sizes can I get?";
  if (day) return page === "cakes" ? "Do you make this, and how far ahead should I order?" : "Do you make this, and could I have it then?";
  if (dozens > 0 && !rest) return "Which can I get, and how far ahead should I order?";
  return "Do you make this, and how far ahead should I order?";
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
export function message({ title, subject, send = [], cake, to = SHOP_EMAIL }: Question, { question: words, day = "", size = "", flavor = "", wording = "", photo, name, reply }: Answers): string {
  const lines = [...send, [cake ? "Pickup or delivery" : "Pickup", day], ["Size", size], ["Flavor", flavor], ["Wording and color", wording], ["Photo", photo ? `I’ll email it to ${to}` : ""]]
    .filter(([, value]) => value!.trim())
    .map(([label, value]) => `${label}: ${value}`);
  const about = subject ?? title.replace(/^Ask about/, "About");
  return [about, ...lines, ...(words.trim() ? ["", words.trim()] : []), "", `${name} · ${reply}`].join("\n").trimStart();
}
