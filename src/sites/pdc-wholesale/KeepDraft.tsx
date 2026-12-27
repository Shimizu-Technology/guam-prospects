import { useLayoutEffect, useRef } from "react";
import { draftNow, restoreDraft, watchDraft } from "./ourWords";
import type { Ask } from "./hooks";

/**
 * Follows the shared sheet's question box, so the site always knows which sentence in it is its own. On the cutting form it also
 * puts the box back as they left it, and hands it to the form as the sheet closes, so no change there can lose a word.
 */
export function KeepDraft({ ask }: { ask: Ask }) {
  const here = useRef<HTMLSpanElement>(null);
  const opened = useRef(ask);
  useLayoutEffect(() => {
    const { keep } = opened.current;
    const body = here.current?.previousElementSibling?.querySelector(".kit-panel-body");
    if (!body) return;
    let [done, closed] = [false, false];
    const stop = watchDraft(opened.current, body);
    const onClick = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("button")?.textContent === "Done") done = true;
    };
    body.addEventListener("click", onClick, true);
    // Before the first paint, and after the sheet has finished opening.
    if (keep) queueMicrotask(() => !closed && restoreDraft(opened.current, body));
    return () => {
      closed = true;
      body.removeEventListener("click", onClick, true);
      const last = done ? undefined : draftNow();
      stop();
      keep?.(last);
    };
  }, []);
  return <span ref={here} hidden />;
}
