import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import type { Ask } from "./ask";
import { loadSearch, movedOn, ready, refuses } from "./find";

/** How long Preview waits for the search on a slow line before it goes on without it. */
const WAIT = 3000;

/**
 * They tapped Pullman, then wrote "make that 2 cases of focaccia only". Before the message is shown, the sheet asks whether
 * the Pullman still belongs. Their words stay as they are either way, and Remove is the sheet's own.
 */
export function StillAsking({ ask, onPreview, children }: { ask: Ask; onPreview: (e: FormEvent<HTMLElement>) => void; children: ReactNode }) {
  const [at, setAt] = useState<{ form: HTMLFormElement; actions: Element } | null>(null);
  /** The words this was settled for. Changing them can raise it again. */
  const settled = useRef<string | null>(null);
  const waited = useRef(false);
  const question = useRef<HTMLParagraphElement>(null);
  const { bread } = ask;
  useEffect(() => {
    if (bread) loadSearch().catch(() => undefined);
  }, [bread]);
  useEffect(() => {
    question.current?.focus({ preventScroll: true });
    question.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }, [at]);

  const words = (form: HTMLFormElement) => (form.elements.namedItem("question") as HTMLTextAreaElement | null)?.value ?? "";

  function check(e: FormEvent<HTMLElement>) {
    const form = e.target as HTMLFormElement, text = words(form), actions = form.querySelector(".kit-actions");
    // Untouched, it's our own question, or the search that listed this bread. That one is checked again for what it turns down.
    if (!bread || !actions || !form.querySelector(".kit-remove") || (text === ask.question && !(ask.typed && refuses(text, bread))) || text === settled.current) return onPreview(e);
    const hold = () => {
      e.preventDefault();
      e.stopPropagation();
    };
    if (!ready() && !waited.current) {
      hold();
      waited.current = true;
      const slow = new Promise((done) => window.setTimeout(done, WAIT));
      void Promise.race([loadSearch().catch(() => undefined), slow]).then(() => form.isConnected && form.requestSubmit());
      return;
    }
    if (!movedOn(ask.suggest ? text.replace(ask.suggest, " ") : text, bread)) return onPreview(e);
    hold();
    setAt({ form, actions });
  }

  function choose(keep: boolean) {
    if (!at) return;
    settled.current = words(at.form);
    flushSync(() => {
      if (!keep) at.form.querySelector<HTMLButtonElement>(".kit-remove")?.click();
      setAt(null);
    });
    at.form.requestSubmit();
  }

  return (
    // Remove at the top answers the question too, so the question goes and Preview is back.
    <div onSubmitCapture={check} onInputCapture={() => at && setAt(null)} onClickCapture={(e) => at && e.target instanceof Element && e.target.closest(".kit-remove, .kit-suggest") && setAt(null)}>
      {children}
      {at &&
        bread &&
        createPortal(
          <div className="ab-still" role="group" aria-labelledby="ab-still">
            <p id="ab-still" ref={question} tabIndex={-1}>
              Still asking about {bread.name}?
            </p>
            <button type="button" className="kit-button" data-quiet="" onClick={() => choose(true)}>
              Keep it
            </button>
            <button type="button" className="kit-button" data-quiet="" onClick={() => choose(false)}>
              Remove it
            </button>
          </div>,
          at.actions,
        )}
    </div>
  );
}
