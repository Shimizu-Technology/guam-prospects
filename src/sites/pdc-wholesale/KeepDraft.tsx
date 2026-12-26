import { useLayoutEffect, useRef } from "react";
import type { Ask } from "./hooks";

const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;

/**
 * The shared sheet keeps an edited question by what it's about, so a change on the cutting form would open it blank.
 * This gives the form the question back as the sheet closes, and puts it in the box when the form opens the sheet again.
 * It goes in as an edit, so the sheet still knows which sentence is ours and Remove takes out only that.
 */
export function KeepDraft({ ask }: { ask: Ask }) {
  const here = useRef<HTMLSpanElement>(null);
  const opened = useRef(ask);
  useLayoutEffect(() => {
    const { question = "", suggest, keep } = opened.current;
    const body = here.current?.previousElementSibling?.querySelector(".kit-panel-body");
    let box = body?.querySelector("textarea");
    if (!body || !box || !keep) return;
    // They emptied it for this same cut and closed the sheet: it's still empty.
    const emptied = box.value === "" && question === suggest;
    if (box.value !== question && !emptied) {
      setValue?.call(box, question);
      box.dispatchEvent(new Event("input", { bubbles: true }));
    }
    let done = false;
    const onClick = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("button")?.textContent === "Done") done = true;
    };
    const find = () => (box = body.querySelector("textarea") ?? box);
    // The preview takes the box away, and Edit brings a new one.
    const watch = new MutationObserver(find);
    watch.observe(body, { childList: true });
    body.addEventListener("click", onClick, true);
    return () => {
      watch.disconnect();
      body.removeEventListener("click", onClick, true);
      find();
      keep(done ? undefined : box?.value);
    };
  }, []);
  return <span ref={here} hidden />;
}
