import type { OrderClock } from "./order-clock";
import { belongsTo, cautions, dayRead, message, picked, putBack, question, SHOP_EMAIL, withoutItem, type Answers, type Question } from "./question";
import { saidNoTo, saidNoToSize } from "./search";
import type { Asking } from "./state";

interface Ours {
  text: string;
  at: number;
  /** It went in with a line break of its own in front of it. */
  broke?: boolean;
  /** They tapped Add, so it stays whatever else they type. */
  added?: boolean;
}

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
  /** Taken off at Preview, because their words say no to it. */
  refused?: boolean;
  /** Their words when they put it back. It stays on until those change. */
  kept?: string;
  /** Put back after they typed a flavor of their own, which stands in for the item. */
  own?: boolean;
  /** The other address, once they've tapped it. */
  to?: string;
  /** Our own questions in the box and where each one starts. They're followed by place, because a buyer can type the same words. */
  ours?: Ours[];
  /** What Remove took out of the box with the item, and what it left. */
  cut?: { before: string; after: string; ours: Ours[] };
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
  /** The item they tapped first, when their own flavor stands in for it. */
  first: string | null;
  /** The other address, when their words belong there. */
  elsewhere: string | null;
  words: string;
  offers: string[];
  /** The fields on the form with what's in them. A field that isn't there has no entry. */
  fields: { day?: string; size?: string; flavor?: string; wording?: string; photo?: boolean };
  /** The bakery's rules for their day, and how we read the day they wrote. */
  notes: string[];
}

const startsWithTheirs = (asking: Asking) => asking.kind === "search" || !!asking.typed?.trim();

export function formFor(asking: Asking, draft: Draft, now: OrderClock, tried?: OrderClock): Form {
  try {
    return readForm(asking, draft, now, tried);
  } catch {
    // If their words can't be read, the form still opens with every one of them, and says nothing about them.
    const plain: Asking = asking.kind === "search" ? { ...asking, words: "" } : { ...asking, typed: "" };
    const words = draft.words ?? (asking.kind === "search" ? asking.words : (asking.typed ?? ""));
    const form = readForm(plain, { off: draft.off, to: draft.to, words: "" }, now, tried);
    const { day, size, flavor, wording, photo } = { ...draft };
    const kept = Object.fromEntries(Object.entries({ day, size, flavor, wording, photo }).filter(([, value]) => value !== undefined));
    return { ...form, words, offers: words ? [] : form.offers, fields: { ...form.fields, ...kept } };
  }
}
function readForm(asking: Asking, draft: Draft, now: OrderClock, tried?: OrderClock): Form {
  const tapped = picked(asking);
  const off = tapped !== null && !!draft.off;
  const whole = question(asking, now, tried, draft.words);
  // Until they change it, the plain question follows the clock. It's about the item, so it leaves with it. Anything they typed stays.
  const words = draft.words ?? (off && !startsWithTheirs(asking) ? "" : whole.text);
  const { day = "", dayAt = now, size = "", flavor = "", wording = "", photo = false } = draft;
  const filled: Answers = { question: words, day, dayAt, size, flavor, wording, photo };
  // What they chose after taking the item off stays chosen when it comes back.
  const again = tapped === null ? null : putBack(asking, now, filled, !!draft.own && !off);
  const { asking: asked, about: plain } = off ? withoutItem(asking, now, filled) : (again ?? { asking, about: whole });
  // Typing never moves the message to the other address. It's offered, and a tap does it.
  const used = [draft.size, draft.flavor, draft.wording, draft.photo].some((field) => field !== undefined);
  // Sent to the shop's own address, it isn't a cake order. Only what they've already filled in for one stays.
  const shop = off && draft.to === SHOP_EMAIL;
  const about = off && draft.to ? { ...plain, to: draft.to, ...(shop && !used && { cake: undefined }) } : plain;
  const other = off ? belongsTo(asking, now, filled) : about.to;
  const { when, cake } = about;
  const fields: Form["fields"] = {
    ...(when && { day }),
    // A field they've used stays in sight. A size that was tapped is the item itself, so the field only changes it.
    ...(cake && (shop ? draft.size !== undefined : cake.size || size) && { size: asked.kind === "size" ? asked.size : size }),
    ...(cake && ((cake.flavor && !shop) || draft.flavor !== undefined) && { flavor }),
    ...(cake && (!shop || draft.wording !== undefined) && { wording }),
    ...(cake && (!shop || draft.photo !== undefined) && { photo }),
  };
  const shown: Answers = { question: words, dayAt, ...fields };
  const reading = fields.day ? dayRead(fields.day, dayAt) : null;
  return {
    about,
    asked,
    item: again?.item ?? tapped,
    off,
    instead: off ? null : (again?.instead ?? null),
    first: !off && draft.own && again ? tapped : null,
    elsewhere: other === about.to ? null : other,
    words,
    // The plain question the sheet opened with is offered again once it's out of the box.
    offers: [...(off || startsWithTheirs(asking) ? [] : [about.text]), ...about.offers].filter((offer) => !words.includes(offer)),
    fields,
    notes: [...(reading ? [reading] : []), ...cautions(asked, now, shown)],
  };
}

/** The message as Preview shows it. */
export const messageFor = ({ about, asked, words, fields }: Form, who: { name: string; reply: string }) => message(about, { question: words, ...fields, ...(asked.kind === "size" && { size: "" }), ...who });

/** Where our questions are now. A sheet opens with one when they typed nothing first. */
const oursIn = (asking: Asking, draft: Draft, { words }: Form): Ours[] => draft.ours ?? (draft.words === undefined && !startsWithTheirs(asking) && words ? [{ text: words, at: 0 }] : []);

/** Where a question of ours is after they edit the box. Once they change its own words it's theirs. */
function follow(before: string, after: string, one: Ours): Ours[] {
  const { text, at } = one;
  let same = 0;
  while (same < before.length && same < after.length && before[same] === after[same]) same++;
  if (same >= at + text.length) return [one];
  let tail = 0;
  while (tail < before.length && tail < after.length && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
  const moved = at + after.length - before.length;
  if (before.length - tail <= at && after.startsWith(text, moved)) return [{ ...one, at: moved }];
  // Pasted over with more on both sides: it's still ours when it's there once.
  const only = after.indexOf(text);
  return only >= 0 && only === after.lastIndexOf(text) ? [{ ...one, at: only }] : [];
}

/** The box without some of our questions, and with every word of theirs. */
const without = (words: string, ours: Ours[]): string =>
  [...ours].sort((a, b) => b.at - a.at).reduce((text, one) => {
    const [head, tail] = [text.slice(0, one.at), text.slice(one.at + one.text.length)];
    const theirs = one.broke && head.endsWith("\n") ? head.slice(0, -1) : head;
    if (!theirs.trim()) return tail.trimStart();
    if (!tail.trim()) return theirs.replace(/[ \t]+$/, "");
    // Between two of their own lines, the wider of the two spaces stays, so a blank line they left is still there.
    const [end, start] = [/\s*$/.exec(theirs)![0], /^\s*/.exec(tail)![0]];
    const lines = (space: string) => space.split("\n").length;
    return theirs.trimEnd() + ((lines(start) > lines(end) ? start : end) || start || " ") + tail.trimStart();
  }, words);

/**
 * What they typed in the box. The question the sheet opened with is there for someone who has none of their own, so it steps out
 * as they start one, and it's offered under the box instead. One they added with a tap, or changed, stays.
 * `mid` is while a phone keyboard is still putting a word together, when the box can't be touched.
 */
export function typeWords(asking: Asking, draft: Draft, form: Form, words: string, now: OrderClock, mid = false): Draft {
  const ours = oursIn(asking, draft, form).flatMap((one) => follow(form.words, words, one));
  const opened = ours.filter(({ added }) => !added);
  const alone = mid || opened.length === 0 ? words : without(words, opened);
  if (alone === words || !without(words, ours).trim()) return { ...draft, words, since: now, ours };
  const [first] = opened;
  // One they added stays where it was, less what left in front of it.
  return { ...draft, words: alone, since: now, ours: ours.filter(({ added }) => added).map((one) => ({ ...one, at: one.at > first!.at ? alone.indexOf(one.text, Math.max(0, one.at - (words.length - alone.length))) : one.at })) };
}

/** One of our questions, added under what's in the box. */
export function addOffer(asking: Asking, draft: Draft, form: Form, offer: string, now: OrderClock): Draft {
  const broke = /\S[^\n]*$/.test(form.words);
  const words = `${form.words.trim() ? form.words : ""}${broke ? "\n" : ""}${offer}`;
  return { ...draft, words, since: now, ours: [...oursIn(asking, draft, form), { text: offer, at: words.length - offer.length, broke, added: true }] };
}

/** Our own questions say "this", so they leave with the item wherever they are, and come back with it if nothing changed. Their words never leave, even when they're the same. */
export function takeOff(asking: Asking, draft: Draft, form: Form): Draft {
  if (draft.words === undefined) return { ...draft, off: true, own: false };
  const ours = oursIn(asking, draft, form);
  const after = without(form.words, ours);
  return { ...draft, off: true, own: false, words: after, ours: [], cut: { before: form.words, after, ours } };
}
/** Their words with everything else they wrote on the form. */
const allTyped = ({ words, fields: { flavor = "", wording = "" } }: Form) => [words, flavor, wording].filter((one) => one.trim()).join(". ");
/** Before Preview: the item leaves when what they've typed since says no to it. Null when it may stay. */
export function refusedSince(asking: Asking, draft: Draft, form: Form): Draft | null {
  const typed = allTyped(form);
  if (form.off || form.item === null || draft.kept === typed) return null;
  const { asked } = form;
  const no = asked.kind === "item" ? saidNoTo(typed, asked.item) : asked.kind === "size" && saidNoToSize(typed, asked.size);
  return no ? { ...takeOff(asking, draft, form), refused: true } : null;
}
/** The other address, with a tap. A field they left empty isn't one they've filled in. */
export const sendTo = (draft: Draft, to: string): Draft => ({ ...draft, to, size: draft.size || undefined, flavor: draft.flavor?.trim() ? draft.flavor : undefined, wording: draft.wording?.trim() ? draft.wording : undefined, photo: draft.photo || undefined });
export function bringBack(draft: Draft, { words }: Form): Draft {
  const { cut, flavor } = draft;
  const own = !!flavor?.trim();
  const back = { ...draft, off: false, own, refused: false, to: undefined, cut: undefined, flavor: own ? flavor : undefined, ...(cut?.after === words && { words: cut.before, ours: cut.ours }) };
  return { ...back, kept: draft.refused ? [back.words ?? words, back.flavor ?? "", back.wording ?? ""].filter((one) => one.trim()).join(". ") : undefined };
}
/**
 * The row tapped again after Remove: the item is back on the message, with their words as they left them. Our own question isn't put
 * back in the box. It's offered under it.
 */
export function tapAgain(asking: Asking, draft: Draft): Draft {
  if (!draft.off) return draft;
  return { ...draft, off: false, own: false, to: undefined, cut: undefined, flavor: undefined, words: draft.words ?? (startsWithTheirs(asking) ? undefined : ""), ours: [] };
}
/** Their own flavor out, and the item they tapped first in its place. */
export function backToFirst(draft: Draft): Draft {
  return { ...draft, flavor: undefined, own: false };
}
