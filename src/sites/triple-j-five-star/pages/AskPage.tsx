import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Art, type ArtName } from "../Art";
import { ASK_ANYTHING, ASK_PAGE, askAbout, draftOf, remember, type Draft } from "../ask";
import { Preview, QuestionForm, type Landing } from "../AskSales";
import { BASE, cutById, HEAD_OFFICE } from "../data";

const DRAWN: [id: string, art: ArtName][] = [["tenderloin", "tenderloin"], ["brisket", "brisket"], ["tomahawk", "tomahawk-raw"], ["patties", "patties"]];
const QUICK = DRAWN.map(([id, art]) => ({ cut: cutById(id), ask: askAbout(cutById(id)), art }));

/** The preview gets a history entry of its own, so the phone's Back button returns to the form. */
const STEP = "fsPreview";
function usePreview(onBack: () => void) {
  const [on, set] = useState(false);
  const open = useRef(false);
  const back = useRef(onBack);
  useEffect(() => {
    const pop = () => {
      if (!open.current) return;
      open.current = false;
      back.current();
      set(false);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  return {
    on,
    open: () => {
      if (!window.history.state?.[STEP]) window.history.pushState({ ...window.history.state, [STEP]: true }, "");
      open.current = true;
      set(true);
    },
    back: () => window.history.back(),
  };
}

export function AskPage() {
  const [draft, setDraft] = useState(() => draftOf(ASK_ANYTHING, ASK_PAGE));
  const change = (next: Draft) => {
    setDraft(next);
    remember(next, ASK_PAGE);
  };
  /** A question they've written stays theirs. One of ours goes with the cut it was about. */
  const about = (next: string | null, start: string) => change({ ...draft, about: next, start, text: draft.text === draft.start ? start : draft.text });
  /** Where the keyboard goes when the form comes back. Nowhere, if they pressed something else to get here. */
  const next = useRef<Landing>("preview");
  const [landing, setLanding] = useState<Landing>();
  const preview = usePreview(() => {
    setLanding(next.current);
    next.current = "preview";
  });
  const sheet = useRef<HTMLDivElement>(null);
  const picked = QUICK.find((q) => q.ask.about === draft.about);

  return (
    <section className="fs-askpage">
      <div className="fs-wrap">
        <div className="fs-askpage-main">
          <h1>Ask sales</h1>
          <p className="fs-lead">Ask about price, pack size and availability on Guam or Saipan.</p>
          <div className="fs-quick">
            <p id="quick">Fill in a cut</p>
            <ul aria-labelledby="quick">
              {QUICK.map(({ cut, ask }) => (
                <li key={cut.id}>
                  <button
                    type="button"
                    aria-pressed={draft.about === ask.about}
                    onClick={() => {
                      if (preview.on) {
                        next.current = undefined;
                        preview.back();
                      }
                      about(ask.about, ask.text);
                    }}
                  >
                    {cut.name}
                  </button>
                </li>
              ))}
            </ul>
            <Link className="fs-link" to={`${BASE}/cuts`}>
              All cuts and brands
            </Link>
          </div>
        </div>
        <div ref={sheet} className="fs-askpage-form">
          {preview.on ? (
            <Preview
              draft={draft}
              done="Ask another"
              onEdit={preview.back}
              onDone={() => {
                change({ ...draft, about: null, start: "", text: "" });
                next.current = "question";
                preview.back();
              }}
            />
          ) : (
            <QuestionForm
              draft={draft}
              onDraft={change}
              onClear={() => {
                about(null, "");
                sheet.current?.querySelector("textarea")?.focus();
              }}
              landing={landing}
              onPreview={() => {
                preview.open();
                requestAnimationFrame(() => sheet.current?.scrollIntoView({ block: "nearest" }));
              }}
            />
          )}
        </div>
        <Art key={picked?.art} name={picked?.art ?? "tenderloin"} className="fs-askpage-art" />
        <p className="fs-askpage-note">
          <a href={HEAD_OFFICE} target="_blank" rel="noopener noreferrer">
            Head office contact page
          </a>
        </p>
      </div>
    </section>
  );
}
