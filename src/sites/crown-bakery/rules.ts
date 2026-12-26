import type { Item } from "./menu.ts";
import { CLOSES, CUTOFF, donutDays, holidayOn, longDate, nextShopDay, weekday, weekdayIndex, type OrderClock } from "./order-clock.ts";

/**
 * Every date on the site comes from `rule`. Nothing else adds days up.
 *
 * What Crown Bakery publishes:
 *  - most breads are in the shop daily, 6 am to 8 pm
 *  - a bread order with a deposit by 2 pm is guaranteed for pickup the next day
 *  - the four artisan breads take two days
 *  - some cakes take 3 or 4 days, some only from 8 × 12 in up. Custom and large cakes need notice, with no number given
 *  - a photo cake needs its picture 24 hours ahead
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
  /** The day they asked for. */
  day?: number;
  /** When the order is made. The slider passes the time it shows. */
  at: OrderClock;
}

/** Why the asked-for day may not work. */
export type Conflict = "closed" | "holiday" | "not-made" | "too-soon" | "check" | "eve" | "late" | "notice" | "photo";

export interface Rule {
  /** The day the order counts from: today until the shop closes, then tomorrow. */
  placed: number;
  /** After 2 pm and before 8. */
  past2: boolean;
  /** Days ahead the bakery asks for. Null when it gives no number. */
  notice: number | null;
  /** The first day that notice allows. */
  earliest: number | null;
  /** The bakery's one promise, for standard bread: order by 2 pm on `by`, with a deposit, for pickup on `day`. */
  promise: { by: number; day: number } | null;
  /** Artisan bread ordered after 2 pm: two days may not be enough, so the shop has to say. */
  check: boolean;
  /** The first big holiday between ordering and picking up. */
  holiday: number | null;
  /** For a donut with its own days: the day in question, and whether it's one of them. */
  donut: { day: number; made: boolean; /** A big holiday on that day or the one after it. Then nothing says it's made. */ holiday: number | null } | null;
  conflict: Conflict | null;
}

/** The first big holiday between two days, both counted. */
function holidayFrom(first: number, last: number): number | null {
  for (let day = first; day <= last; day++) if (holidayOn(day)) return day;
  return null;
}

const isRound = (size: string) => size.startsWith("9");
const isLargest = (size: string) => size.startsWith("18");

function noticeFor({ lead, notice }: Subject, size?: string): number | null {
  if (lead === "artisan") return 2;
  if (!notice) return null;
  return !notice.from || (size && !isRound(size)) ? notice.days : null;
}

export function rule({ item = {}, size, photo, day, at }: Order): Rule {
  const { today, minutes } = at;
  const placed = nextShopDay(at);
  const past2 = minutes > CUTOFF && minutes < CLOSES;
  const by = minutes <= CUTOFF ? today : today + 1;
  const promise = item.lead === "next" ? { by, day: by + 1 } : null;
  const notice = noticeFor(item, size);
  const earliest = notice === null ? null : placed + notice;
  const check = item.lead === "artisan" && past2;

  // A size not picked yet could still be one that needs days, so its holidays count too.
  const reach = Math.max(by + 1, placed + (notice ?? item.notice?.days ?? 0));
  const holiday = holidayFrom(placed, reach) ?? (day !== undefined && holidayOn(day) ? day : null);

  let donut: Rule["donut"] = null;
  if (item.days) {
    let on = day ?? placed;
    while (day === undefined && !item.days.includes(weekdayIndex(on))) on++;
    donut = { day: on, made: item.days.includes(weekdayIndex(on)), holiday: holidayFrom(on, on + 1) };
  }

  const conflict = (): Conflict | null => {
    if (day === undefined) return null;
    if (day === today && minutes >= CLOSES) return "closed";
    if (holidayOn(day)) return "holiday";
    if (donut && !donut.made) return "not-made";
    if (donut && donut.holiday !== null) return "eve";
    if (earliest !== null && day < earliest) return "too-soon";
    if (check && day === earliest) return "check";
    if (promise && day > today && day < promise.day) return "late";
    if (photo && day === today) return "photo";
    if ((item.custom || (size && isLargest(size))) && day <= today + 1) return "notice";
    return null;
  };
  return { placed, past2, notice, earliest, promise, check, holiday, donut, conflict: conflict() };
}

/** The bakery's rule for a day that may not work, in one line. Their day stays as they wrote it, and this stands beside it. */
export function conflictLine(order: Order): string | null {
  const { item = {}, size, day, at } = order;
  const found = rule(order);
  const name = item.name ?? "This";
  const next = item.days && rule({ item, at }).donut!.day;
  const nextMade = next ? ` The next day for ${name.toLowerCase()} is ${next === at.today ? "today" : longDate(next)}.` : "";
  switch (found.conflict) {
    case "closed":
      return `The shop has closed for today.${nextMade}`;
    case "holiday":
      return `${longDate(day!)} is ${holidayOn(day!)}. The shop is open most holidays, so call first.`;
    case "eve":
      return `${longDate(day! + 1)} is ${holidayOn(day! + 1)}, so call before you come.`;
    case "not-made":
      return `${name} is made on ${donutDays(item.days!)}.${nextMade}`;
    case "too-soon":
      return item.lead === "artisan"
        ? `Artisan breads take two days, so ${longDate(found.earliest!)} at the earliest.`
        : `${name} needs ${found.notice} days${item.notice?.from ? " at this size" : ", any size"}, so ${longDate(found.earliest!)} at the earliest.`;
    case "check":
      return `Artisan breads take two days, and it’s past 2 pm. Call to check ${weekday(day!)}.`;
    case "late":
      return `The cutoff for ${weekday(day!)} was 2 pm today. Order by 2 pm tomorrow, with a deposit, and it’s guaranteed for ${longDate(found.promise!.day)}.`;
    case "photo":
      return "A photo cake needs its picture at least 24 hours ahead. A same-day print may be possible for a rush fee.";
    case "notice":
      return size && isLargest(size) ? "Cakes this size need advance notice, so ask how much." : "Custom cakes need advance notice, so ask how much.";
    default:
      return null;
  }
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
