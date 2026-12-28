import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import type { AskAbout } from "../questions";

/**
 * They tapped one item and then wrote about another. The message would still name the first, so Preview
 * asks which they meant. Nothing else about the form changes, and it only asks once for the same words.
 */
export function Sure({ ask, children }: { ask: AskAbout; children: ReactNode }) {
  const [at, setAt] = useState<{ form: HTMLFormElement; actions: Element; name: string } | null>(null);
  const reads = useRef<((item: string, text: string, name: string) => boolean) | null>(null);
  const kept = useRef<string | null>(null);
  const words = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (ask.item) void import("../search").then((m) => (reads.current = m.movedOn), () => {});
  }, [ask.item]);
  useEffect(() => {
    words.current?.focus({ preventScroll: true });
    words.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }, [at]);

  const boxOf = (form: HTMLFormElement) => (form.elements.namedItem("question") as HTMLTextAreaElement | null)?.value ?? "";
  function check(e: FormEvent) {
    const form = e.target as HTMLFormElement;
    const actions = form.querySelector(".kit-actions");
    const text = boxOf(form);
    const theirs = ask.suggest ? text.replace(ask.suggest, " ") : text;
    if (!ask.item || !actions || !form.querySelector(".kit-remove") || text === kept.current || !reads.current?.(ask.item, theirs, ask.about[0]![1])) return;
    e.preventDefault();
    e.stopPropagation();
    setAt({ form, actions, name: ask.about[0]![1] });
  }
  function choose(keep: boolean) {
    if (!at) return;
    kept.current = boxOf(at.form);
    flushSync(() => {
      if (!keep) at.form.querySelector<HTMLButtonElement>(".kit-remove")?.click();
      setAt(null);
    });
    at.form.requestSubmit();
  }

  return (
    <div onSubmitCapture={check} onInputCapture={() => at && setAt(null)}>
      {children}
      {at &&
        createPortal(
          <div className="eg-sure" role="group" aria-labelledby="eg-sure">
            <p id="eg-sure" ref={words} tabIndex={-1}>
              Still asking about {at.name}?
            </p>
            <button type="button" className="kit-button" data-quiet="" onClick={() => choose(true)}>
              Keep it
            </button>
            <button type="button" className="kit-button" data-quiet="" onClick={() => choose(false)}>
              Remove it
            </button>
          </div>,
          at.actions
        )}
    </div>
  );
}
