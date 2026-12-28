import { dayNumber, holidayOn, nextShopDay, weekdayIndex, type OrderClock } from "./order-clock.ts";

/** A day somebody typed, in a search or in a pickup field. */
export interface DayTyped {
  /** The real day, when their words settle on one. "Next week", "every Monday" and two days in a row don't. */
  day?: number;
  /** Each piece of the text that names a day or a time, to keep dates from being read as amounts. */
  spots: string[];
}

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const DAYS = ["su", "mo", "tu", "we", "th", "fr", "sa"];
const WEEKDAY = "(?:(?:sun|mon|tues?|wed(?:s|nes)?|wens|thu(?:rs?)?|fri|sat(?:ur|er)?)(?:day)?s?|(?:we[dn]{1,2}e?s?|tuse?s?|th[ru]{2}s|fir|frid)days?)";
const TIME = /\b(?:at |around |by )?(?:(?:[1-9]|1[0-2])(?::[0-5]\d)?\s*(?:am|pm|a\.m\.?|p\.m\.?)(?!\p{L})|noon\b|at (?:[1-9]|1[0-2])(?::[0-5]\d)?\b)|\b(?:in the )?(?:morning|afternoon|evening)s?\b/iu;
/** A clock time they typed, in minutes. "At 5" could be either half of the day, so it isn't one. */
export function timeIn(text: string): { minutes: number; typed: string } | null {
  const found = /\b(1[0-2]|[1-9])(?::([0-5]\d))?\s*(a\.?m\.?|p\.?m\.?)(?![\p{L}])/iu.exec(text);
  if (!found) return null;
  return { minutes: (Number(found[1]) % 12) * 60 + Number(found[2] ?? 0) + (/^p/i.test(found[3]!) ? 720 : 0), typed: `${found[1]}${found[2] ? `:${found[2]}` : ""} ${found[3]![0]!.toLowerCase()}m` };
}
/** When their own place opens: "our new cafe. Opening Jan 15". It isn't the day they'd pick up. "Are you open Jan 15" is another thing. */
export const OPENING = new RegExp(`(?:\\b(?:grand|we['’]?re|we are|which is|that is|thats|that['’]s)\\s+|(?<=[.!,;(]\\s*|\\b(?:cafe|restaurant|store|shop|place|location|branch|spot|bakery|truck)\\s+))opening\\s+(?:up\\s+)?(?:(?:on|in|this|next)\\s+)?(?:${MONTH}\\.?(?:\\s\\d{1,2}(?:st|nd|rd|th)?)?|\\d{1,2}\\/\\d{1,2}|${WEEKDAY}|soon|month|week|year)\\b(?!\\s*(?:hours|\\?))`, "gi");
const RELATIVE = /\b(?:the )?day after tomm?orr?ow\b|\b(?:tomm?orr?ow|tmrw?|tmw)(?: (?:morning|afternoon|evening|night))?\b|\btoday\b|\btonight\b|\bright now\b|\bthis (?:morning|afternoon|evening)\b/gi;

const relativeDay = (words: string, today: number) => today + (/after/i.test(words) ? 2 : /^t(?:om|m)/i.test(words) ? 1 : 0);

/** The next time a holiday comes round, by its name in the calendar. */
function nextHoliday(name: RegExp, today: number): number | undefined {
  for (let day = today; day < today + 370; day++) if (name.test(holidayOn(day) ?? "")) return day;
  return undefined;
}

/** What each kind of day stands for. The longer names come first, so "christmas eve" isn't Christmas. */
const KINDS: [RegExp, (words: string, now: OrderClock) => number | undefined][] = [
  [new RegExp(`\\b(?:every|each|next) (?:other )?${WEEKDAY}\\b`, "gi"), () => undefined],
  [/\b(?:every|each|next) (?:other )?(?:\w*day|week(?:end)?|month|morning)s?\b|\b(?:this |the )?weekends?\b|\b(?:a|per) (?:day|week|month)\b|\b(?:daily|weekly|monthly)\b/gi, () => undefined],
  [/\bchristmas eve\b/gi, (_, { today }) => dayNumber(today, 24, 12)],
  [/\bnew year['’]?s? eve\b|\bnye\b/gi, (_, { today }) => dayNumber(today, 31, 12)],
  [/\b(?:christmas|xmas)(?: day)?\b/gi, (_, { today }) => nextHoliday(/Christmas/, today)],
  [/\bnew year['’]?s?(?: day)?\b/gi, (_, { today }) => nextHoliday(/New Year/, today)],
  [/\b(?:4th|fourth) of july\b|\bindependence day\b/gi, (_, { today }) => nextHoliday(/Independence/, today)],
  [/\bliberation day\b/gi, (_, { today }) => nextHoliday(/Liberation/, today)],
  [/\bthanksgiving(?: day)?\b/gi, (_, { today }) => nextHoliday(/Thanksgiving/, today)],
  [/\beaster(?: sunday)?\b/gi, (_, { today }) => nextHoliday(/Easter/, today)],
  [new RegExp(`\\b${MONTH}\\.?\\s\\d{1,2}(?:st|nd|rd|th)?\\b|\\b\\d{1,2}(?:st|nd|rd|th)?\\s(?:of )?${MONTH}\\b`, "gi"), (words, { today }) => dayNumber(today, Number(/\d+/.exec(words)![0]), MONTHS.findIndex((m) => new RegExp(`\\b${m}`, "i").test(words)) + 1)],
  [/\b(?:1[0-2]|0?[1-9])\/(?:3[01]|[12]\d|0?[1-9])(?:\/\d{2,4})?\b(?!\s*(?:dozen|doz|cup|sheet|pan|size|cake|lb|pound|off))/g, (words, { today }) => dayNumber(today, Number(words.split("/")[1]), Number(words.split("/")[0]))],
  // "The 30th" is a date. "My mom's 40th", "her 21st" and "70th" are ages.
  [/(?<!(?:['’]s|\b(?:my|her|his|our|their|your|happy|a|moms?|dads?|sons?|sisters?|brothers?|daughters?|wifes?|husbands?|(?:grand?)?(?:ma|pa)s?|mamas?|papas?|nanas?|lolas?|lolos?|friends?|kids?))\s+)\b(?:the )?(?:3[01]|[12]\d|0?[1-9])(?:st|nd|rd|th)\b(?!\s*(?:birthday|b-?day|bday|anniversary|grade|wedding))/gi, (words, { today }) => dayNumber(today, Number(/\d+/.exec(words)![0]))],
  [RELATIVE, (words, { today }) => relativeDay(words, today)],
  [new RegExp(`\\b${WEEKDAY}\\b(?!['’]s)`, "gi"), (words, now) => {
    const first = nextShopDay(now);
    return first + ((DAYS.indexOf(words.slice(0, 2).toLowerCase()) - weekdayIndex(first) + 7) % 7);
  }],
];

/** The pieces that name the day, and the time beside them. */
const named = (spots: { at: string }[], rest: string) => [...spots.map(({ at }) => at), ...(TIME.exec(rest)?.slice(0, 1) ?? [])];
const NEXT = new RegExp(`\\bnext (${WEEKDAY})\\b`, "i");
const IN_WEEK = new RegExp(`\\bnext week\\s*,?\\s+(?:on )?(${WEEKDAY})\\b|\\b(${WEEKDAY})(?: of)? next week\\b`, "i");
const EVERY = new RegExp(`\\b(?:every|each) (${WEEKDAY})\\b`, "i");
const indexOf = (words: string) => DAYS.indexOf(words.slice(0, 2).toLowerCase());
/** The weekday in "next Fri", "next week Friday" and "every Friday". "Next Fri" could be either of two dates, so it brings both. */
export function weekdayIn(text: string, now: OrderClock): { weekday: number; either?: [number, number] } | null {
  const set = IN_WEEK.exec(text) ?? EVERY.exec(text);
  if (set) return { weekday: indexOf((set[1] ?? set[2])!) };
  const next = NEXT.exec(text);
  if (!next) return null;
  const on = indexOf(next[1]!);
  const first = now.today + 1 + ((on - weekdayIndex(now.today + 1) + 7) % 7);
  return { weekday: on, either: [first, first + 7] };
}

/** Reads the day out of what somebody typed. Null when there isn't one. */
export function dayIn(text: string, now: OrderClock): DayTyped | null {
  const spots: { at: string; day?: number }[] = [];
  let rest = text.replace(OPENING, " · ");
  for (const [pattern, read] of KINDS) {
    rest = rest.replace(pattern, (at) => {
      spots.push({ at, day: read(at, now) });
      return " · ";
    });
  }
  if (spots.length === 0) return null;
  // "Thursday, December 31" names one day twice, and after closing "Thursday" alone would be next week's.
  const dates = spots.filter(({ at, day }) => /\d/.test(at) && day !== undefined);
  const days = new Set(spots.map(({ at, day }) => dates.find((date) => !/\d/.test(at) && day !== undefined && weekdayIndex(date.day!) === weekdayIndex(day))?.day ?? day));
  // "Next Friday January 8" and "next week, Jan 8" give the date, unless the weekday is another one.
  const given = new Set(dates.map(({ day }) => day));
  const agrees = ({ at, day }: { at: string; day?: number }) => {
    const said = NEXT.exec(at)?.[1];
    return given.has(day) || /^next week$/i.test(at) || (!/^(?:every|each)\b/i.test(at) && indexOf(said ?? at) === weekdayIndex(dates[0]!.day!) && new RegExp(`^${WEEKDAY}$`, "i").test(said ?? at));
  };
  if (given.size === 1 && spots.every(agrees)) return { day: dates[0]!.day, spots: named(spots, rest) };
  const [only] = days;
  const day = days.size === 1 ? only : undefined;
  return { day, spots: named(spots, rest) };
}
