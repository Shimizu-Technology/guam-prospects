import type { OrderClock } from "./order-clock";
import { cautions, dayRead, message, picked, putBack, question, withoutItem, type Answers, type Question } from "./question";
import type { Asking } from "./state";

/** What they've filled in on a sheet. Nothing here is ever filled in for them. */
export interface Draft {
  words?: string;
  day?: string;
  /** When they wrote it: "tomorrow" is counted from here. */
  dayAt?: OrderClock;
  size?: string;
  flavor?: string;
  wording?: string;
  photo?: boolean;
  /** They took the item they tapped off the message. */
  off?: boolean;
  /** Our questions they added with a tap. A buyer can type the same words. */
  added?: string[];
  /** What Remove took out of the box with the item, and what it left. */
  cut?: { before: string; after: string };
  /** When they last changed the question, to tell whether 2 pm or closing has gone by since. */
  since?: OrderClock;
}

/** Everything the form shows, and nothing it doesn't. Preview is made from this alone. */
export interface Form {
  about: Question;
  /** What the sheet is about now: the item, or only their words once it's off. */
  asked: Asking;
  /** The item's row, or what Put back would bring back. */
  item: string | null;
  off: boolean;
  /** Said beside the item when something they chose since stands in for part of it. */
  instead: string | null;
  words: string;
  offers: string[];
  /** The fields on the form with what's in them. A field that isn't there has no entry. */
  fields: { day?: string; size?: string; flavor?: string; wording?: string; photo?: boolean };
  /** The bakery's rules for their day, and how we read the day they wrote. */
  notes: string[];
}

const startsWithTheirs = (asking: Asking) => asking.kind === "search" || !!asking.typed?.trim();

export function formFor(asking: Asking, draft: Draft, now: OrderClock, tried?: OrderClock): Form {
  const tapped = picked(asking);
  const off = tapped !== null && !!draft.off;
  const whole = question(asking, now, tried);
  // Until they change it, the plain question follows the clock. It's about the item, so it leaves with it. Anything they typed stays.
  const words = draft.words ?? (off && !startsWithTheirs(asking) ? "" : whole.text);
  const { day = "", dayAt = now, size = "", flavor = "", wording = "", photo = false } = draft;
  const filled: Answers = { question: words, day, dayAt, size, flavor, wording, photo };
  // What they chose after taking the item off stays chosen when it comes back.
  const again = tapped === null ? null : putBack(asking, now, filled);
  const { asking: asked, about } = off ? withoutItem(asking, now, filled) : (again ?? { asking, about: whole });
  const { when, cake } = about;
  const fields: Form["fields"] = {
    ...(when && { day }),
    // A field they've used stays in sight. A size that was tapped is the item itself, so the field only changes it.
    ...(cake && (cake.size || size) && { size: asked.kind === "size" ? asked.size : size }),
    ...(cake && (cake.flavor || draft.flavor !== undefined) && { flavor }),
    ...(cake && { wording, photo }),
  };
  const shown: Answers = { question: words, dayAt, ...fields };
  const reading = fields.day ? dayRead(fields.day, dayAt) : null;
  return {
    about,
    asked,
    item: again?.item ?? tapped,
    off,
    instead: off ? null : (again?.instead ?? null),
    words,
    offers: about.offers.filter((offer) => !words.includes(offer)),
    fields,
    notes: [...(reading ? [reading] : []), ...cautions(asked, now, shown)],
  };
}

/** The message as Preview shows it. */
export const messageFor = ({ about, asked, words, fields }: Form, who: { name: string; reply: string }) => message(about, { question: words, ...fields, ...(asked.kind === "size" && { size: "" }), ...who });

/** Their text without the questions of ours that they added at the end. */
function withoutOurs(words: string, added: string[]): string {
  const ours = added.find((one) => words === one || words.endsWith(`\n${one}`));
  return ours ? withoutOurs(words.slice(0, -ours.length).trimEnd(), added) : words;
}

/** One of our questions, added under what's in the box. */
export function addOffer(asking: Asking, draft: Draft, { words }: Form, offer: string, now: OrderClock): Draft {
  const opening = draft.words === undefined && !startsWithTheirs(asking) ? [words] : [];
  return { ...draft, words: [words.trimEnd(), offer].filter(Boolean).join("\n"), since: now, added: [...(draft.added ?? []), ...opening, offer] };
}

/** Our own questions say "this", so they leave with the item, and come back with it if nothing changed. Their words never leave, even when they're the same. */
export function takeOff(draft: Draft, { words }: Form): Draft {
  if (draft.words === undefined) return { ...draft, off: true };
  const left = withoutOurs(words, draft.added ?? []);
  return { ...draft, off: true, words: left, cut: { before: words, after: left } };
}
export function bringBack(draft: Draft, { words }: Form): Draft {
  const { cut, ...rest } = draft;
  return { ...rest, off: false, ...(cut?.after === words && { words: cut.before }) };
}
