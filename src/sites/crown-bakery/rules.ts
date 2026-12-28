import type { Item } from "./menu.ts";
import { CLOSES, CUTOFF, donutDays, holidayOn, longDate, nextShopDay, weekday, weekdayIndex, type OrderClock } from "./order-clock.ts";

/**
 * Every date on the site comes from `rule`. Nothing else adds days up.
 *
 * What Crown Bakery publishes:
 *  - its bread is baked fresh daily, and most varieties are in the shop, 6 am to 8 pm
 *  - a bread order with a deposit by 2 pm is guaranteed for pickup the next day
 *  - the four artisan breads take two days
 *  - regular and wholesale orders have no published terms, and breakfast and savory items no notice, so nothing is promised for either
 *  - some cakes take 3 or 4 days, some only from 8 × 12 in up. Custom and large cakes need notice, with no number given
 *  - a photo cake needs its order and picture 24 hours ahead, some longer. A same-day print depends on staff, for a rush fee
 *  - maple bacon donuts are made Sunday and Wednesday, ube Tuesday and Thursday
 *  - the shop is open "most holidays", and doesn't say which
 */
export type Subject = Partial<Pick<Item, "name" | "lead" | "days" | "notice" | "custom" | "page">>;

export interface Order {
  item?: Subject;
  /** The size's name, when one is picked. */
  size?: string;
  /** With a photo printed on top. */
  photo?: boolean;
  /** A kitchen's regular order. The bakery publishes no terms for one. */
  regular?: boolean;
  /** The day they asked for. */
  day?: number;
  /** When the order is made. The slider passes the time it shows. */
  at: OrderClock;
}

/** What stands in the way of a day. More than one can be true at once, and then all of them are said. */
export type Kind = "holiday" | "closed" | "not-made" | "too-soon" | "check" | "late" | "photo" | "notice";
export interface Limit {
  kind: Kind;
  /** The bakery's rule in one line, with the days it leads to. */
  text: string;
}

export interface Rule {
  /** The day the order counts from: today until the shop closes, then tomorrow. */
  placed: number;
  /** After 2 pm and before 8. */
  past2: boolean;
  /** Days ahead the bakery asks for at this size. Null when it gives no number, or when only some sizes need days and none is picked. */
  notice: number | null;
  /** The first day that notice allows. */
  earliest: number | null;
  /** The bakery's one promise, for standard bread: order by 2 pm on `by`, with a deposit, for pickup on `day`. */
  promise: { by: number; day: number } | null;
  /** Artisan bread ordered after 2 pm: two days may not be enough, so the shop has to say. */
  check: boolean;
  /** The big holiday the first possible pickup runs into. Then nothing is promised, and the page says to call first. */
  holiday: number | null;
  /** For a donut with its own days: the next one from now, and the big holiday it runs into. */
  donut: { day: number; holiday: number | null } | null;
  /** Everything to know about the day they asked for, or about the first possible one when they gave none. */
  limits: Limit[];
}

const isRound = (size: string) => size.startsWith("9");
const isLargest = (size: string) => size.startsWith("18");
/** Custom and the largest cakes need notice, and the menu gives no number. Their holidays are counted like the slowest cake's. */
const UNSAID = 4;

/** "Friday, January 1 is New Year’s Day. The shop is open most holidays, so call first." */
export const holidayLine = (holiday: number) => `${longDate(holiday)} is ${holidayOn(holiday)}. The shop is open most holidays, so call first.`;

export function rule({ item = {}, size, photo, regular, day, at }: Order): Rule {
  const { today, minutes } = at;
  const placed = nextShopDay(at);
  const past2 = minutes > CUTOFF && minutes < CLOSES;
  const by = minutes <= CUTOFF ? today : today + 1;
  const promise = item.lead === "next" && !regular ? { by, day: by + 1 } : null;
  const sized = !item.notice?.from || (size !== undefined && !isRound(size));
  const notice = item.lead === "artisan" ? 2 : item.notice && sized ? item.notice.days : null;
  const earliest = notice === null ? null : placed + notice;
  const check = item.lead === "artisan" && past2;
  const onRequest = !!item.custom || (size !== undefined && isLargest(size));

  /** The days from the order to the pickup. After 2 pm bread is for the day after next, and today still counts. A size not picked yet could still be one that needs days. */
  const work = item.lead === "next" ? (past2 ? 2 : 1) : (notice ?? (size === undefined ? item.notice?.days : undefined) ?? (onRequest ? UNSAID : 0));
  /** The first big holiday from the day of the order to the day after pickup. */
  const near = (pickup: number): number | null => {
    for (let on = Math.min(pickup, Math.max(placed, pickup - work)); on <= pickup + 1; on++) if (holidayOn(on)) return on;
    return null;
  };

  let donut: Rule["donut"] = null;
  if (item.days) {
    let on = placed;
    while (!item.days.includes(weekdayIndex(on))) on++;
    donut = { day: on, holiday: near(on) };
  }
  const first = promise?.day ?? donut?.day ?? placed + work;
  const holiday = near(first);
  const found = { placed, past2, notice, earliest, promise, check, holiday, donut };
  if (day === undefined) return { ...found, limits: holiday === null ? [] : [{ kind: "holiday", text: holidayLine(holiday) }] };

  const limits: Limit[] = [];
  /** Every day these lines name is checked for a holiday, not only the one they asked for. */
  const named = [day];
  const closed = day === today && minutes >= CLOSES;
  const made = !item.days || item.days.includes(weekdayIndex(day));
  if (closed) limits.push({ kind: "closed", text: "The shop has closed for today." });
  if (donut && (closed || !made)) {
    named.push(donut.day);
    limits.push({ kind: "not-made", text: `Made on ${donutDays(item.days!)}${made ? "" : `, not ${weekday(day)}`}. Next is ${donut.day === today ? "today" : longDate(donut.day)}.` });
  }
  const days = notice ?? (size === undefined ? item.notice?.days : undefined);
  if (days !== undefined && day < placed + days) {
    named.push(placed + days);
    const needs = item.lead === "artisan" ? "Artisan breads take two days" : `${notice === null ? `Sizes from ${item.notice!.from} need` : item.notice!.from ? "This size needs" : "Any size needs"} ${days} days`;
    limits.push({ kind: "too-soon", text: `${needs}, so ${longDate(placed + days)} at the earliest.` });
  } else if (item.notice?.from && size !== undefined && isRound(size) && day < placed + item.notice.days) {
    limits.push({ kind: "notice", text: `Ask about availability for the ${size.replace("\u00a0in", "-\u2060inch")}.` });
  } else if (onRequest && day < placed + UNSAID) {
    limits.push({ kind: "notice", text: `${item.custom ? "Custom cakes need" : "This size needs"} advance notice, so ask how much.` });
  }
  if (check && day === earliest) limits.push({ kind: "check", text: `Artisan breads take two days, and it’s past 2\u00a0pm. Call to check ${weekday(day)}.` });
  if (promise && day > today && day < promise.day) {
    named.push(promise.day);
    limits.push({ kind: "late", text: `${weekday(day)}’s guarantee has passed.${near(promise.day) === null ? ` Call to check stock, or order with a deposit by 2\u00a0pm ${weekday(promise.by)} for ${weekday(promise.day)}.` : ""}` });
  }
  if (photo && day <= placed + 2) {
    limits.push({ kind: "photo", text: "For a photo cake, send the order and the picture at least 24 hours ahead. Some flavors and sizes need longer. A same-day print may be possible for a rush fee, if there’s staff for it." });
  }
  const ahead = named.map(near).find((on) => on !== null) ?? null;
  if (ahead !== null) limits.unshift({ kind: "holiday", text: holidayLine(ahead) });
  return { ...found, limits };
}

/** These say themselves what they're about, or are about the whole shop. */
const NAMES_ITSELF = /^(?:Ask about|Custom|For a photo|The shop)/;
/** A day of the week keeps its capital after a name. */
const DAY_FIRST = /^(?:Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day/;
/** The four artisan breads are the only ones these are about. Beside any other bread, the line names the one it means. */
const ARTISAN = /^Artisan/;
const list = (names: string[]) => (names.length > 3 ? `${names[0]}, ${names[1]} and ${names.length - 2} more` : names.join(", ").replace(/, ([^,]*)$/, " and $1"));

/** The same lines for several items at once. When a line isn't true of all of them, or there's more in the order, it names the ones it's about. */
export function limitLines(items: Subject[], order: Omit<Order, "item">, named = false): string[] {
  const about = new Map<string, string[]>();
  let holiday: string | undefined;
  for (const item of items) {
    for (const { kind, text } of rule({ ...order, item }).limits) {
      if (kind === "holiday") holiday ??= text;
      else about.set(text, [...new Set([...(about.get(text) ?? []), item.name ?? ""])]);
    }
  }
  const all = new Set(items.map(({ name }) => name)).size;
  const lines = [...about].map(([text, names]) => ((!named && names.length === all) || NAMES_ITSELF.test(text) || (ARTISAN.test(text) && names.length === 4) ? text : `${list(names)}: ${DAY_FIRST.test(text) ? text : `${text[0]!.toLowerCase()}${text.slice(1)}`}`));
  // That the donut isn't made that day comes before anything about a holiday on it.
  const first = lines.filter((line) => /, not \w+day\. Next is /.test(line));
  return holiday ? [...first, holiday, ...lines.filter((line) => !first.includes(line))] : lines;
}

/** Whether 2 pm or closing time went by between two moments. */
export function crossed(from: OrderClock, to: OrderClock): "cutoff" | "closing" | null {
  const minute = ({ today, minutes }: OrderClock) => today * 1440 + minutes;
  const between = (mark: number) => {
    for (let day = from.today; day <= to.today; day++) if (minute(from) < day * 1440 + mark && minute(to) >= day * 1440 + mark) return true;
    return false;
  };
  if (between(CLOSES)) return "closing";
  return between(CUTOFF + 1) ? "cutoff" : null;
}
