import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Art, type ArtName } from "../Art";
import { ASK_ANYTHING, askAbout, draftOf } from "../ask";
import { Preview, QuestionForm, type Landing } from "../AskSales";
import { BASE, cutById, HEAD_OFFICE } from "../data";

const DRAWN: [id: string, art: ArtName][] = [["tenderloin", "tenderloin"], ["brisket", "brisket"], ["tomahawk", "tomahawk-raw"], ["patties", "patties"]];
const QUICK = DRAWN.map(([id, art]) => ({ cut: cutById(id), item: askAbout(cutById(id)).item ?? "", art }));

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
  const [draft, setDraft] = useState(() => draftOf(ASK_ANYTHING));
  /** Where the keyboard goes when the form comes back. Nowhere, if they pressed something else to get here. */
  const next = useRef<Landing>("preview");
  const [landing, setLanding] = useState<Landing>();
  const preview = usePreview(() => {
    setLanding(next.current);
    next.current = "preview";
  });
  const sheet = useRef<HTMLDivElement>(null);
  const picked = QUICK.find((q) => q.item === draft.item);

  return (
    <section className="fs-askpage">
      <div className="fs-wrap">
        <div className="fs-askpage-main">
          <h1>Ask sales</h1>
          <p className="fs-lead">Ask about price, pack size and availability on Guam or Saipan.</p>
          <div className="fs-quick">
            <p id="quick">Fill in a cut</p>
            <ul aria-labelledby="quick">
              {QUICK.map(({ cut, item }) => (
                <li key={cut.id}>
                  <button
                    type="button"
                    aria-pressed={draft.item === item}
                    onClick={() => {
                      if (preview.on) {
                        next.current = undefined;
                        preview.back();
                      }
                      // A question they've already written stays theirs.
                      setDraft({ ...draft, item, text: draft.text || null });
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
                setDraft({ ...draft, item: "", text: null });
                next.current = "item";
                preview.back();
              }}
            />
          ) : (
            <QuestionForm
              draft={draft}
              onDraft={setDraft}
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
