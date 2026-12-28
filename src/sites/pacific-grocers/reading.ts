import { useEffect, useSyncExternalStore } from "react";
import { type Answer } from "./answer.ts";

/**
 * Reading a sentence takes long lists of words, so it's fetched apart from the page: soon after the page is up, or the
 * moment the line is touched. Until then the line takes their words as always, and every way to ask sends them along.
 */
type Reading = Omit<typeof import("./answer.ts"), "requestIn">;

const waiting: Answer = { kind: "writing", likely: [] };
const missed: Answer = { kind: "question", said: { lead: "Search didn’t load.", more: "Ask us instead." }, aside: false };
/** What the page does without it: nothing is claimed, matched or thrown away. */
const without = (answer: Answer): Reading => ({
  answerTo: () => answer,
  opened: (given) => given,
  stillTrue: () => null,
  sameAnswer: (a, b) => a === b,
  isAside: () => false,
  isQuestion: () => false,
  // The words stay when a brand is tapped, as they do when there's a "no" in them.
  rulesOut: (typed) => typed.trim() !== "",
  movedOn: () => false,
  refuses: () => false,
  gapTo: () => ({ near: false, size: "" }),
  pictureFor: () => null,
  pauseFor: () => 250,
  askLabel: () => "Ask us",
  alsoSaid: () => "",
  wordsFor: (given) => (given.kind === "question" ? { before: "", lead: given.said.lead, more: given.said.more } : { before: "", lead: "", more: "" }),
  sentence: ({ before, lead, more }) => `${before} ${lead} ${more}`.trim(),
  spokenFor: (given) => (given.kind === "question" ? `${given.said.lead} ${given.said.more}` : ""),
});
export const UNREAD = without(waiting);

/** For a line that stops the search: nothing is shown for it, their words stay, and they can still ask. */
const STOPPED: Reading = { ...without({ kind: "question", said: { lead: "We couldn’t search for that.", more: "Ask us as written." }, aside: true }), askLabel: () => "Ask my question", movedOn: () => true, refuses: () => false };
/** No search may take the page down, whatever it trips on. Each part answers for itself when it can't. */
export function guarded(read: Reading): Reading {
  const safe = <A extends unknown[], R>(does: (...given: A) => R, instead: (...given: A) => R) => (...given: A): R => {
    try {
      return does(...given);
    } catch {
      return instead(...given);
    }
  };
  return Object.fromEntries(Object.entries(STOPPED).map(([name, instead]) => [name, safe(read[name as keyof Reading] as (...given: unknown[]) => unknown, instead as (...given: unknown[]) => unknown)])) as unknown as Reading;
}

let current: Reading = UNREAD;
let coming: Promise<void> | undefined;
const waitingFor = new Set<() => void>();
function become(next: Reading) {
  current = next;
  for (const tell of waitingFor) tell();
}

/** Fetches it once. After a dropped connection the next touch tries again. */
export function loadReading(): Promise<void> {
  coming ??= import("./answer.ts").then((read) => become(guarded(read)), () => {
    coming = undefined;
    become(without(missed));
  });
  return coming;
}
/** As things stand: the real one, or the stand-in. */
export const reading = () => current;

/** The page draws again when it arrives. `now` is for words already on the line. */
export function useReading(now: boolean): Reading {
  useEffect(() => {
    if (now) {
      void loadReading();
      return;
    }
    let timer = 0;
    const soon = () => {
      timer = window.setTimeout(() => void loadReading(), 1200);
    };
    if (document.readyState === "complete") soon();
    else window.addEventListener("load", soon, { once: true });
    return () => {
      window.removeEventListener("load", soon);
      window.clearTimeout(timer);
    };
  }, [now]);
  return useSyncExternalStore(
    (tell) => {
      waitingFor.add(tell);
      return () => waitingFor.delete(tell);
    },
    reading,
    () => UNREAD,
  );
}
