import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import { EMERGENCY, FIRST_AID, LABEL_ROUTES } from "../data";
import type { AskAbout } from "../questions";
import { danger, type Route } from "../safety";

/** Somebody is hurt, or they want the emergency number: how to help, by how it reached them. Never in the way if reading it fails. */
function hurtIn(text: string): Route[] | null {
  try {
    const found = danger(text);
    return found?.need === "hurt" ? (found.routes.length > 0 ? found.routes : [...LABEL_ROUTES, "breathed"]) : found?.need === "emergency" ? [] : null;
  } catch {
    return null;
  }
}

/**
 * They tapped one item and then wrote about another. The message would still name the first, so Preview
 * asks which they meant. When their words say somebody is hurt, first aid and who to call come before that.
 * Nothing else about the form changes, and it only asks once for the same words.
 */
export function Sure({ ask, children }: { ask: AskAbout; children: ReactNode }) {
  const [at, setAt] = useState<{ form: HTMLFormElement; actions: Element; name: string; aid?: Route[] } | null>(null);
  const reads = useRef<((item: string, text: string, name: string, pack?: string) => boolean) | null>(null);
  const kept = useRef<string | null>(null);
  const told = useRef<string | null>(null);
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
    const aid = actions && text !== told.current ? hurtIn(theirs) : null;
    if (actions && aid) {
      e.preventDefault();
      e.stopPropagation();
      setAt({ form, actions, name: "", aid });
      return;
    }
    if (!ask.item || !actions || !form.querySelector(".kit-remove") || text === kept.current || !reads.current?.(ask.item, theirs, ask.about[0]![1], ask.about.find(([label]) => label === "Pack")?.[1])) return;
    e.preventDefault();
    e.stopPropagation();
    setAt({ form, actions, name: ask.about[0]![1] });
  }
  function choose(keep: boolean) {
    if (!at) return;
    if (at.aid) told.current = boxOf(at.form);
    else kept.current = boxOf(at.form);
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
              {at.aid ? "Get help first." : `Still asking about ${at.name}?`}
            </p>
            {at.aid ? (
              <>
                {at.aid.map((route) => (
                  <p key={route} data-says="">
                    <b>{FIRST_AID[route].from}:</b> {FIRST_AID[route].first}
                  </p>
                ))}
                <a className="kit-button" href="tel:911">
                  Call 911
                </a>
                <a className="kit-button" data-quiet="" href={EMERGENCY.href}>
                  Call {EMERGENCY.line}
                </a>
                <button type="button" className="eg-link" onClick={() => choose(true)}>
                  Go on to my message
                </button>
              </>
            ) : (
              <>
                <button type="button" className="kit-button" data-quiet="" onClick={() => choose(true)}>
                  Keep it
                </button>
                <button type="button" className="kit-button" data-quiet="" onClick={() => choose(false)}>
                  Remove it
                </button>
              </>
            )}
          </div>,
          at.actions
        )}
    </div>
  );
}
