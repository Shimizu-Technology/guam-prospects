import { noticeText, type Item, type Page } from "./menu";
import { dayIn, timeIn } from "./days";
import { dayName, holidayNote, isPast } from "./opening";
import { clockTime, CLOSES, donutDays, doors, holidayToday, longDate, nextShopDay, OPENS, weekday, type OrderClock } from "./order-clock";
import { limitLines, rule, type Subject } from "./rules";
import { cakeNamed, datesFor, find, isCake, isRegular, read, ruledOut, sameDay, wordsFor, wrongDay } from "./search";
import site from "./site.json";
import { aboutSize, sizeFor, SIZES } from "./sizes";
import type { Asking } from "./state";

export const SHOP_EMAIL = site.contact.email;
const CAKE_EMAIL = site.contact.cakeEmail;

type Row = [label: string, value: string];
const DEPOSIT: Row = ["Deposit", "50% when you order, in the shop or online"];
const IN_SHOP: Row = ["In the shop", "Most varieties are. Some are baked in small numbers"];
/** Cheesecake is on two of their menus, and each menu has its own address. */
const TWINS = { Cakes: "Cakes. The pies menu has a cheesecake too", Pies: "Pies. For one in a cake size, pick the one under Cakes" };
const PHOTO: Row = ["Photo", "Printed on any cake size. Send it and order at least 24 hours ahead, longer for some flavors and sizes. A same-day print may be possible for a rush fee, if there’s staff for it"];
const TERMS: Row = ["Regular orders", "Ask the bakery to confirm the quantity and the day"];
const DELIVERY: Row = ["Delivery", "Cakes can be delivered for a fee based on distance, with advance notice"];
/** Words that make a question one for the cake address. On the cakes page, so do the cake policies. */
const ABOUT_CAKE = /cake|photo|picture|foto|birthday|wedding|decorat|frosting|filling|icing|fondant|topper|tres leches|gateau|torte|mousse|theme|sheet|tier|feed|serv/i;
const CAKE_POLICY = /deposit|refund|cancel|\bpay|deliver|notice|ahead|advance|custom/i;
/** What a custom cake is to `rule`: it needs notice, and the menu gives no number. */
export const CUSTOM: Subject = { name: "Custom cakes", page: "cakes", custom: true };
const an = (text: string) => (/^(8|11|18)\b|^[aeiou]/i.test(text) ? `an ${text}` : `a ${text}`);

/** The plain questions. They're only ever offered under the box, so nothing is in the message that the buyer didn't put there. */
const COST = "How far ahead should I order, and what would it cost?";
const REGULAR = "How do regular orders work, and what would it cost?";
const BREAD_COST = "What does it cost, and do I need to order ahead?";
const DONUT_COST = "What do these cost, and do I need to order ahead?";

export interface Question {
  title: string;
  /** What the buyer should know. It stays on the sheet: the bakery doesn't need its own rules sent back. */
  rows: Row[];
  /** On a cake, the bakery's terms, folded into one line. */
  terms?: Row[];
  /** What tells the item apart, when its name alone doesn't. */
  send?: Row[];
  /** What's in the box: everything they typed, exactly as typed. Empty when they only tapped. */
  text: string;
  /** Questions to add with a tap: a plain one, and when they've typed nothing, ones with a day in them. */
  offers: string[];
  /** Has a field for the day. It can always be left empty. */
  when?: boolean;
  /** Has the bakery's own list for a cake order. A size already tapped isn't asked again. */
  cake?: { size?: boolean; flavor?: boolean };
  /** The first line of the message, when it isn't the title. */
  subject?: string;
  /** The address it goes to. The shop's own, unless it's a cake order. */
  to: string;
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
/** A cake decorated to order, though it isn't on the list of flavors. */
const madeToOrder = (item: Item) => item.group === "For a party" && !item.stocked;

/** Which of the bakery's two addresses a question goes to. */
function addressFor(page: Page, typed: string, now: OrderClock): string {
  if (page !== "cakes") return /\bcakes?\b/i.test(typed) && !/cake donut/i.test(typed) ? CAKE_EMAIL : SHOP_EMAIL;
  const { people, size, photo } = read("cakes", typed, now);
  if (ABOUT_CAKE.test(typed) || people > 0 || size || photo || cakeNamed(typed)) return CAKE_EMAIL;
  const [first] = find("cakes", typed, now).rows;
  return CAKE_POLICY.test(typed) && (!first || isCake(first)) ? CAKE_EMAIL : SHOP_EMAIL;
}

/** What a sheet says and asks. It answers for the real time and says so. A later time on the slider is a second answer, never the only one. */
export function question(about: Asking, now: OrderClock, tried?: OrderClock, words = ""): Question {
  const typed = (about.kind === "search" ? about.words : about.typed)?.trim();
  /** Their own words, whole, whenever there are any. */
  const ask = (plain: string, days: string[] = []) => ({ text: typed ?? "", offers: typed ? [plain] : [plain, ...days] });

  if (about.kind === "supply") return { title: "Ask about regular orders", rows: [["For", "A restaurant, hotel or store"], TERMS], ...ask(REGULAR), to: SHOP_EMAIL };
  if (about.kind === "search") return { title: "Ask a question", subject: "", rows: [], text: typed!, offers: [], to: addressFor(about.page, typed!, now) };
  if (about.kind === "size") {
    return {
      title: `Ask about ${an(about.size.replace(/\u00a0in\b/, "-\u2060inch"))} cake`,
      rows: [["Serves", about.servings], ...(about.stock ? ([["In the shop", about.stock]] as Row[]) : [])],
      terms: [["Order ahead", about.ahead], PHOTO, DELIVERY, DEPOSIT],
      when: true,
      cake: { flavor: true },
      ...ask(COST),
      to: CAKE_EMAIL,
    };
  }

  const { item } = about;
  const title = titleOf(item);
  const near = typed && about.closest ? { subject: `Closest item listed: ${picked(about)}` } : {};
  const choice: Row[] = item.options && !twin(item) ? [["Comes as", item.options]] : [];

  if (item.page === "cakes") {
    const menus = item.twin ? ([["Menu", TWINS[item.twin]]] as Row[]) : [];
    const send: Row[] = item.twin ? [["Menu", item.twin]] : [];
    if (item.custom) return { title, ...near, rows: [["Custom", "Decorated for your theme or occasion. Order ahead"], PHOTO], terms: [DELIVERY, DEPOSIT], when: true, cake: { size: true, flavor: true }, ...ask(COST), to: CAKE_EMAIL };
    if (item.about) {
      return {
        title,
        ...near,
        rows: [...menus, ["Made of", item.about], ["Order ahead", noticeText(item) ?? "Most flavors are ready made at 9 in. Ask about larger sizes"]],
        terms: [PHOTO, DELIVERY, DEPOSIT],
        send,
        when: true,
        cake: { size: true },
        ...ask(COST),
        to: CAKE_EMAIL,
      };
    }
    const stocked = item.stocked ? ([["In the shop", item.stocked]] as Row[]) : [];
    const rows = [...menus, ...stocked, ...(stocked.length ? [] : choice)];
    if (madeToOrder(item)) return { title, ...near, rows: [...rows, DELIVERY, ...(isCake(item) ? [DEPOSIT] : [])], send, when: true, ...ask(COST), to: CAKE_EMAIL };
    return { title, ...near, rows, send, when: true, ...ask(COST), to: SHOP_EMAIL };
  }

  if (item.page === "donuts") {
    if (!item.days) return { title, ...near, rows: item.options && !item.double ? [["Comes as", item.options]] : [], when: true, ...ask(DONUT_COST), to: SHOP_EMAIL };
    const { day, holiday } = rule({ item, at: now }).donut!;
    const on = day === now.today ? "today" : `on ${weekday(day)}`;
    const text = holiday !== null ? `Are you open ${dayName(day, now.today) === "tomorrow" ? "tomorrow" : on}, and will you have these?` : `Can I pick these up ${on}, or do I need to order ahead?`;
    return { title, ...near, rows: [["Made on", donutDays(item.days)], ["Next", `${day === now.today ? "Today, " : ""}${longDate(day)}`]], ...ask(DONUT_COST, [text]), to: SHOP_EMAIL };
  }

  const vegan: Row[] = item.vegan ? [["On the menu", "Marked vegan-friendly"]] : [];
  if (about.kitchen) return { title, ...near, rows: [...choice, ...vegan, ["For", "A kitchen"], TERMS], send: [["For", "A kitchen"]], ...ask(REGULAR), to: SHOP_EMAIL };
  // The 2 pm rule is for a bread order. A regular order has no published terms, so nothing here is guaranteed for one.
  const regular = isRegular("breads", `${typed ?? ""} ${words}`);
  const { holiday, promise, earliest } = rule({ item, regular, at: now });
  const first: Row[] = item.lead === "artisan" ? [["Order", "Two days ahead. Ask about the deposit"]] : item.lead === "next" ? [IN_SHOP] : [["From", item.group]];
  /** The first day an order made then is for, and what it rests on. */
  const pickup = (at: OrderClock): Row | null => {
    const { holiday, promise, earliest, check, placed } = rule({ item, regular, at });
    // With no time picked, the note beside the form says it.
    if (holiday !== null) return tried && item.lead ? ["Call first", holidayNote(holiday, now.today)] : null;
    if (promise) return [`${weekday(promise.day)} pickup`, `Order with a deposit by 2\u00a0pm ${promise.by === now.today ? "today" : weekday(promise.by)}, and it’s guaranteed`];
    return earliest === null ? null : ["Earliest pickup", `${longDate(earliest)}${check ? ". It’s past 2\u00a0pm, so call to check" : placed > at.today ? ", if you order tomorrow" : ""}`];
  };
  const today = pickup(now);
  // The slider on Home may show another time. The sheet is about now, and says so.
  const later = tried && !isPast(now, tried) ? pickup(tried) : null;
  const at = ([label, value]: Row) => `${label}. ${value.replace(" It’s past", " That’s past")}`;
  const promised: Row[] = tried
    ? [...(today ? [["Ordering now", `${today[0]}. ${today[1]}`] as Row] : []), ...(later ? [[`Ordering ${tried.today === now.today ? "" : `${dayName(tried.today, now.today)} `}at ${clockTime(tried.minutes)}`, at(later)] as Row] : [])]
    : today ? [today] : [];
  const stock = doors(now) === "open" ? "Do you have this in the shop today?" : holidayToday(now) ? "Are you open today?" : "";
  const on = (day: number) => `Can I order this for pickup on ${longDate(day)}?`;
  const day = promise?.day ?? earliest;
  const then = later && tried ? rule({ item, regular, at: tried }) : null;
  const other = then?.holiday === null ? (then.promise?.day ?? then.earliest) : null;
  const around = (day: number) => `Which days can I pick this up around ${holidayNote(day, now.today).split(" is ")[1]}?`;
  const days =
    holiday !== null
      ? [item.lead === "artisan" ? "" : stock, around(holiday)]
      : day === null
        ? [stock || `Will you have this in the shop ${dayName(nextShopDay(now), now.today)}?`]
        : [promise && !then ? stock : "", on(day), then?.holiday ? around(then.holiday) : other !== null && other !== day ? on(other) : ""];
  return { title, ...near, rows: [...choice, ...vegan, ...first, ...(regular ? [TERMS, ...promised.filter(([, value]) => value.startsWith("Call first"))] : promised)], ...ask(BREAD_COST, days.filter(Boolean)), to: SHOP_EMAIL };
}

/** What they tapped, as the row with Remove on it. A kitchen's regular order has no one item to take off. */
export function picked(about: Asking): string | null {
  if (about.kind === "size") return `${about.size} cake`;
  if (about.kind !== "item") return null;
  return about.item.custom ? "Custom or photo cake" : `${about.item.name}${twin(about.item) ? ` (${about.item.options})` : ""}`;
}
/** The page a sheet's question is about. */
const pageOf = (about: Asking): Page => (about.kind === "item" ? about.item.page : about.kind === "search" ? about.page : about.kind === "size" ? "cakes" : "breads");

/** The same sheet once they've taken the item off: only their words, and whatever they filled in themselves. */
export function withoutItem(about: Asking, now: OrderClock, { question: words }: Answers): { asking: Asking; about: Question } {
  const whole = question(about, now);
  const page = pageOf(about);
  return {
    asking: { kind: "search", words: words.trim(), page },
    about: {
      title: "Ask a question",
      subject: "",
      rows: [],
      text: (about.kind === "search" ? about.words : about.typed)?.trim() ?? "",
      offers: [],
      when: whole.when,
      cake: whole.cake && { size: true, flavor: true },
      to: whole.to,
    },
  };
}

/** The bakery's other address, when that's where their words belong once the item is off. It's offered, and only a tap changes where the message goes. */
export function belongsTo(about: Asking, now: OrderClock, { question: words, size, flavor, wording, photo }: Answers): string {
  return words.trim() && !(size || flavor || wording || photo) ? addressFor(pageOf(about), words, now) : question(about, now).to;
}

/**
 * An item put back after they chose its size or its flavor for themselves. What they chose since is what goes,
 * and the item is only the cake around it, so the message never has two answers to one thing.
 * `own` is set by the tap on Put back, so nothing typed afterwards swaps the item.
 */
export function putBack(about: Asking, now: OrderClock, answers: Answers, own: boolean): { asking: Asking; about: Question; item: string; instead: string } | null {
  const { size = "" } = answers;
  if (about.kind === "size" && size && size !== about.size) {
    const chosen: Asking = { ...aboutSize(SIZES.find(({ name }) => name === size)!), typed: about.typed };
    return { asking: chosen, about: question(chosen, now), item: picked(chosen)!, instead: `You changed ${about.size} to ${size}.` };
  }
  if (about.kind !== "item" || !about.item.about || !own) return null;
  const { text, offers } = question(about, now);
  return {
    asking: withoutItem(about, now, answers).asking,
    about: { title: "Ask about a cake", rows: [], terms: [PHOTO, DELIVERY, DEPOSIT], text, offers, when: true, cake: { size: true, flavor: true }, to: CAKE_EMAIL },
    item: "Cake",
    instead: `The flavor you typed stands in for ${about.item.name}.`,
  };
}

/** What the buyer filled in. */
export interface Answers {
  question: string;
  day?: string;
  /** When they wrote the day, so "tomorrow" still means the same one after midnight. */
  dayAt?: OrderClock;
  size?: string;
  flavor?: string;
  wording?: string;
  photo?: boolean;
}

/**
 * What to know about their day, in the bakery's own rules. It stands beside the form and again over
 * the message, and never goes into it. A field they filled in comes first, then their own words.
 */
export function cautions(about: Asking, now: OrderClock, answers: Answers): string[] {
  const { question: words, day = "" } = answers;
  // The time in the field for it, or the one in their own words.
  const time = timeIn(day) ?? timeIn(saidBy(about, now, words));
  const shut = time && (time.minutes < OPENS || time.minutes >= CLOSES) ? [`The shop is open 6\u00a0am to 8\u00a0pm, so it’s closed at ${time.typed.replace(" ", "\u00a0")}.`] : [];
  const which = about.kind === "item" && dayIn(day || saidBy(about, now, words), now)?.day === undefined ? wrongDay([about.item], day || saidBy(about, now, words), now) : [];
  return [...which, ...dayLines(about, now, answers), ...shut];
}
/** What the buyer said for themselves. A question of ours they added with a tap, alone in the box, isn't that. */
const saidBy = (about: Asking, now: OrderClock, words: string) => (question(about, now).offers.includes(words.trim()) ? "" : words);
function dayLines(about: Asking, now: OrderClock, { question: words, day: when = "", dayAt = now, size: chosen = "", flavor = "", photo }: Answers): string[] {
  const typed = (about.kind === "search" ? about.words : about.typed)?.trim();
  const theirs = saidBy(about, now, words);
  const page = pageOf(about);
  // In a whole order, the size beside this item is the one that's about it.
  const said = read(page, about.kind === "item" ? wordsFor(about.item, theirs, now) : theirs, now);
  const day = dayIn(when, dayAt)?.day ?? (said.day ?? dayIn(theirs, now))?.day ?? (page === "cakes" ? sameDay(theirs, now) : undefined);
  const order = { day, size: (about.kind === "size" ? about.size : chosen) || (said.size ?? sizeFor(said.people))?.name, photo: photo || said.photo, at: now };

  if (about.kind === "search") {
    const { rows, dates, dated, held } = find(page, theirs, now);
    // The item is off. The cake they filled in, or the one in their words, still brings its own days.
    const cake = flavor || chosen || photo ? cakeNamed(flavor || ruledOut(theirs, now).keep) : undefined;
    if (cake) return limitLines([cake], order, true);
    if (flavor || chosen || photo) {
      // A custom cake is only named to someone who asked for one. A holiday is looked for as far ahead as one would need.
      const lines = limitLines([CUSTOM], order);
      return /custom/i.test(theirs) ? lines : [...lines.filter((line) => /so call first\.$/.test(line)), ...limitLines([{ page: "cakes" }], order)].filter((line, i, all) => all.indexOf(line) === i);
    }
    // The day in the field isn't in their words, so the lines for it are made here.
    if (rows.length > 0 && !held && day !== undefined) return when.trim() ? limitLines(rows, order) : dates;
    // Nothing is listed, and the day still has its rules: "cheesecake tomorrow, no fruit".
    if (day !== undefined && dated) return datesFor(page, dated, order);
    // With no day, a holiday is only near what they name now, not the item they took off or tapped before.
    if (day === undefined && !held && rows.length > 0) return rows.length > 3 ? [] : limitLines(rows, order);
    // A search for a bread we don't list is still an order for bread, most likely for the next day.
    if (day === undefined && !(page === "breads" && typed && !held)) return [];
    return limitLines([page === "cakes" ? CUSTOM : page === "breads" ? { lead: "next" } : {}], { ...order, size: undefined }).filter((line) => !/^Custom|guarantee has passed/.test(line));
  }
  if (about.kind === "supply") return limitLines([{ lead: "next" }], { ...order, regular: true });
  if (about.kind === "item" && !about.item.custom && !madeToOrder(about.item)) return limitLines([about.item], { ...order, regular: about.kitchen || isRegular(page, theirs) });
  // A flavor named on a custom cake or a size brings its own days.
  const named = cakeNamed(flavor || ruledOut(theirs, now).keep);
  const self: Subject = about.kind === "size" ? { name: "This size", page: "cakes" } : { ...CUSTOM, name: about.item.custom ? CUSTOM.name : about.item.name };
  return limitLines(named?.notice ? [named, self] : [self], order);
}

/** Our reading of the day they wrote, to show beside their words. Their words are what goes. */
export function dayRead(text: string, at: OrderClock): string | null {
  const day = dayIn(text, at)?.day;
  return day === undefined || text.includes(longDate(day).replace("\u00a0", " ")) ? null : `We read your day as ${longDate(day)}. Your message keeps your own words.`;
}

/** The message as it would arrive: the item, what they filled in, their words, and how to reach them. */
export function message({ title, subject, send = [], cake, to }: Question, { question: words, day = "", size = "", flavor = "", wording = "", photo, name, reply }: Answers & { name: string; reply: string }): string {
  const lines = [...send, [cake ? "Pickup or delivery" : "Pickup", day], ["Size", size], ["Flavor", flavor], ["Wording and color", wording], ["Photo", photo ? `I’ll email it to ${to}` : ""]]
    .filter(([, value]) => value!.trim())
    .map(([label, value]) => `${label}: ${value}`);
  const about = subject ?? title.replace(/^Ask about/, "About");
  return [about, ...lines, ...(words.trim() ? ["", "Question from the website:", words.trim()] : []), "", `${name} · ${reply}`].join("\n").trimStart();
}
