import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { loadItems } from "./data";
import type { Ask } from "./hooks";
import { draftNow, theirsIn } from "./ourWords";

let reads: { asksForAnother: typeof import("./picked").asksForAnother; items: Awaited<ReturnType<typeof loadItems>> } | undefined;

/**
 * When their question asks for something other than the item they picked, the sheet asks before the message is made. The item is
 * never on it unless they say so, and their own words stay as they typed them.
 */
export function PickCheck({ ask }: { ask: Ask }) {
  const here = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState<Element | null>(null);
  const kept = useRef<string | undefined>(undefined);
  const first = useRef<HTMLButtonElement>(null);
  const { picked } = ask;
  // The pack too: it may be the only thing they changed.
  const name = ask.about.filter(([label]) => /item|pack|cut to order/i.test(label)).map(([, value]) => value).join(", ");
  const ours = ask.suggest?.length ?? 0;
  useLayoutEffect(() => {
    if (!picked) return;
    void Promise.all([import("./picked"), loadItems()]).then(([{ asksForAnother }, items]) => (reads = { asksForAnother, items }));
    const body = here.current?.parentElement?.querySelector(".kit-panel-body");
    if (!body) return;
    const onSubmit = (e: Event) => {
      const now = draftNow();
      const text = now ? theirsIn(now.text, now.at, ours) : "";
      if (!now || now.off || kept.current === text || !reads?.asksForAnother(reads.items, picked, text)) return;
      e.preventDefault();
      e.stopPropagation();
      setPlace(body.querySelector(".kit-actions"));
    };
    // What they write next is a new question.
    const onInput = () => setPlace(null);
    // Put back is a Keep, for the question as it stands.
    const onClick = (e: Event) => {
      const said = e.target instanceof Element ? e.target.closest(".kit-suggest")?.textContent : undefined;
      const now = said?.startsWith("Put back") ? draftNow() : undefined;
      if (now) kept.current = theirsIn(now.text, now.at, ours);
    };
    body.addEventListener("click", onClick);
    body.addEventListener("submit", onSubmit, true);
    body.addEventListener("input", onInput);
    return () => {
      body.removeEventListener("click", onClick);
      body.removeEventListener("submit", onSubmit, true);
      body.removeEventListener("input", onInput);
    };
  }, [picked, ours]);
  useEffect(() => first.current?.focus(), [place]);
  /** Then on to the message, which is what they tapped for. */
  const choose = (keep: boolean) => {
    const form = place?.closest("form");
    const now = draftNow();
    if (keep && now) kept.current = theirsIn(now.text, now.at, ours);
    flushSync(() => {
      setPlace(null);
      if (!keep) form?.querySelector<HTMLButtonElement>(".kit-remove")?.click();
    });
    form?.requestSubmit();
  };
  return (
    <>
      <span ref={here} hidden />
      {place &&
        createPortal(
          <div className="pick-check" role="group" aria-labelledby="pick-check">
            <p id="pick-check">
              You picked {name}, and your question asks for something else. Keep it on the message?
            </p>
            <button ref={first} type="button" className="kit-button" data-quiet="" onClick={() => choose(true)}>
              Keep
            </button>
            <button type="button" className="kit-button" data-quiet="" onClick={() => choose(false)}>
              Remove
            </button>
          </div>,
          place,
        )}
    </>
  );
}
