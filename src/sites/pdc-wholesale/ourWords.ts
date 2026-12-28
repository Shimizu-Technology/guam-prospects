import { flushSync } from "react-dom";
import type { Ask } from "./hooks";

/**
 * Which words in the question box are the site's own. The box opens with our plain question, or gets it from the Add button,
 * and only that copy is ours. It's followed by place through every edit and never looked for by its wording, so the same
 * sentence typed by a buyer is theirs, on the way to the cutting form and back. The shared sheet does the same for Remove.
 */
export interface Draft {
  text: string;
  /** Where our question starts in it, or -1 when it isn't in there. */
  at: number;
  /** They took the item off the message. */
  off: boolean;
  /** What Remove took out of the box with it, so Put back can restore it when nothing has changed since. */
  gone?: { before: string; after: string; at: number };
}

/** Where a sentence that started at `at` is after an edit, or -1 when the edit touched it. */
export function follow(before: string, after: string, at: number, length: number): number {
  if (at < 0) return -1;
  let same = 0;
  while (same < before.length && same < after.length && before[same] === after[same]) same += 1;
  if (same >= at + length) return at;
  let tail = 0;
  while (tail < before.length && tail < after.length && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail += 1;
  return before.length - tail <= at ? at + after.length - before.length : -1;
}
/** Their words without ours, joined as the shared sheet joins them on Remove. */
export function theirsIn(text: string, at: number, length: number): string {
  if (at < 0) return text;
  const [head, tail] = [text.slice(0, at), text.slice(at + length)];
  const gap = head.trim() && tail.trim() ? (/\n\s*$/.test(head) || /^\s*\n/.test(tail) ? "\n" : " ") : "";
  return head.trimEnd() + gap + tail.trimStart();
}

/** On the cutting form the sheet always opens with our question, and the form's own copy of the box is put back over it. */
export const opensWith = ({ question = "", suggest = "", keep }: Ask) => (keep ? suggest : question);
/** What the shared sheet is told, so its Remove never takes out a sentence that's theirs. */
export const isTyped = ({ typed, draft }: Ask) => (draft ? draft.at < 0 && draft.text !== "" && draft.gone?.after !== draft.text : Boolean(typed));

const keyOf = (ask: Ask) => JSON.stringify([ask.title, ask.about, opensWith(ask), isTyped(ask)]);
/** By sheet, as long as the shared one keeps its drafts. */
const drafts = new Map<string, Draft>();
let open: { ask: Ask; pending?: "add" | "remove" | "back"; body: Element } | undefined;

const box = (body: Element) => body.querySelector("textarea");
const draftOf = (ask: Ask): Draft => {
  const text = opensWith(ask);
  return drafts.get(keyOf(ask)) ?? { text, at: ask.suggest && text === ask.suggest && !isTyped(ask) ? 0 : -1, off: false };
};

/** The question box as it stands now. */
export function draftNow(): Draft | undefined {
  if (!open) return undefined;
  const { ask, pending, body } = open;
  const was = draftOf(ask);
  const text = box(body)?.value ?? was.text;
  const ours = ask.suggest ?? "";
  open.pending = undefined;
  const now: Draft =
    pending === "add" ? { ...was, text, at: text.length - ours.length }
    : pending === "remove" ? { text, at: -1, off: true, gone: was.at >= 0 ? { before: was.text, after: text, at: was.at } : undefined }
    : pending === "back" ? { text, at: was.gone?.after === was.text ? was.gone.at : was.at, off: false }
    : text === was.text ? was
    : { ...was, text, at: moved(was, text, ours) };
  drafts.set(keyOf(ask), now);
  return now;
}
/** A paste or autocorrect can change both sides at once. When ours was the only copy and it's still there whole, it's still ours. */
function moved({ text: before, at }: Draft, after: string, ours: string): number {
  const next = follow(before, after, at, ours.length);
  return next < 0 && at >= 0 && before.indexOf(ours) === before.lastIndexOf(ours) ? after.indexOf(ours) : next;
}

/** Follows the open sheet from its first moment to its last. */
export function watchDraft(ask: Ask, body: Element): () => void {
  open = { ask, body };
  drafts.set(keyOf(ask), draftOf(ask));
  const onClick = (e: Event) => {
    const button = e.target instanceof Element ? e.target.closest("button") : null;
    if (!button || !open) return;
    draftNow();
    const said = button.textContent ?? "";
    open.pending = button.matches(".kit-remove") ? "remove" : button.matches(".kit-suggest") ? (said.startsWith("Put back") ? "back" : "add") : undefined;
    if (said === "Done") drafts.delete(keyOf(ask));
    // The sheet has redrawn by then.
    else if (open.pending) window.setTimeout(() => open?.pending && draftNow());
  };
  const onInput = () => void draftNow();
  body.addEventListener("click", onClick, true);
  body.addEventListener("input", onInput, true);
  return () => {
    body.removeEventListener("click", onClick, true);
    body.removeEventListener("input", onInput, true);
    open = undefined;
  };
}

const setValue = typeof window === "undefined" ? undefined : Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
/**
 * Puts the box back as they left it, whatever has changed on the cutting form since, with our question where it was and the
 * item still off if they took it off. Every step is one the buyer could take, so the sheet's own Remove and Put back stay right.
 */
export function restoreDraft(ask: Ask, body: Element) {
  const { draft: want, suggest: ours = "" } = ask;
  if (!want) return;
  const button = (name: string) => [...body.querySelectorAll<HTMLButtonElement>(".kit-remove, .kit-suggest")].find((one) => (one.textContent ?? "").startsWith(name));
  const click = (name: string) => {
    flushSync(() => button(name)?.click());
    draftNow();
  };
  const write = (text: string) => {
    const field = box(body);
    if (!field || field.value === text) return;
    flushSync(() => {
      setValue?.call(field, text);
      field.dispatchEvent(new Event("input", { bubbles: true }));
    });
  };
  const now = draftNow();
  const isOff = button("Put back") !== undefined;
  if (now?.text === want.text && now.at === want.at && isOff === want.off) return;
  // They emptied it for this same cut and closed the sheet: it's still empty.
  if (now?.text === "" && !isOff && !want.off && want.text === ours) return;
  if (isOff) click("Put back");
  const { text, at } = want.off && want.gone?.after === want.text ? { text: want.gone.before, at: want.gone.at } : want;
  if (at < 0) write(text);
  else {
    if (draftNow()?.at !== 0 || box(body)?.value !== ours) {
      write("");
      click("Add");
    }
    write(text.slice(0, at) + ours);
    write(text);
  }
  if (want.off) click("Remove");
  // Remove and Add put the cursor in the box, and a phone would open its keyboard.
  body.parentElement?.querySelector<HTMLElement>("h2")?.focus();
}
