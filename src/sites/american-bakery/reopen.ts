import type { SyntheticEvent } from "react";
import type { Ask } from "./ask";

/**
 * Tapping Ask always asks about what was tapped, even when they took it off the message and closed the box before.
 *
 * The kit remembers a bread that was removed, by everything the box opened with. So after that the same bread opens as a
 * new box: the bread is there, their own words are too, and our question is only offered again when they wrote something.
 */
export function reopener() {
  const again = new Map<string, { times: number; words?: string }>();
  let key = "", removed = false, words = "";

  return {
    /** What to open for a tap on Ask. */
    opening(next: Ask): Ask {
      key = JSON.stringify([next.title, next.about, next.question, next.typed]);
      removed = false;
      const before = again.get(key);
      if (!before) return next;
      // Spaces at the end of a heading don't show. They only make it another box to the kit.
      return { ...next, title: next.title + " ".repeat(before.times), ...(before.words ? { question: before.words, typed: true } : {}) };
    },
    /** Remove, Put back and Done, as they're tapped. */
    onTap(e: SyntheticEvent<HTMLElement>) {
      const button = e.target instanceof Element ? e.target.closest("button") : null;
      if (button?.matches(".kit-remove")) removed = true;
      else if (button?.matches(".kit-suggest") && button.textContent?.startsWith("Put back")) removed = false;
      else if (button?.textContent === "Done") {
        // The message is finished, so the next one starts from the beginning.
        const before = again.get(key);
        if (removed || before) again.set(key, { times: (before?.times ?? 0) + 1 });
        removed = false;
      }
    },
    /** The box is replaced by the message, so what's in it is kept from here. */
    onPreview(e: SyntheticEvent<HTMLElement>) {
      words = e.currentTarget.querySelector("textarea")?.value ?? words;
    },
    closing() {
      if (!removed) return;
      removed = false;
      const box = document.querySelector<HTMLTextAreaElement>(".ab-sheet-root textarea");
      again.set(key, { times: (again.get(key)?.times ?? 0) + 1, words: (box?.value ?? words).trim() || undefined });
    },
  };
}
