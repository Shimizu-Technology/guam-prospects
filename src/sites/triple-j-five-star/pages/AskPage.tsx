import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Frame, type StillName } from "../Art";
import { askAbout, askSearch, Drafts, HELP, SIZES, type Ask, type Draft } from "../ask";
import { Preview, QuestionForm, type Landing } from "../AskSales";
import { BASE, cutById, HEAD_OFFICE } from "../data";

/** The four on the home page. */
const QUICK = ["tenderloin", "brisket", "tomahawk", "strip"].map((id) => ({ cut: cutById(id), ask: askAbout(cutById(id)) }));

const drafts = new Drafts();
const BLANK: Ask = { title: "", about: null, text: "" };
/** Leaving the page to look something up keeps the question that was open, unless they come back with a new search. */
let last: { search: string; draft: Draft } | undefined;
function begin(): Draft {
  const search = askSearch();
  if (last && (last.search === search.text || !search.text)) return last.draft;
  return drafts.open(search);
}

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
  const [draft, setDraft] = useState(begin);
  useEffect(() => {
    last = { search: askSearch().text, draft };
  }, [draft]);
  const change = (next: Draft) => {
    setDraft(next);
    drafts.save(next);
  };
  const others = drafts.others(draft);
  const theirs = draft.text.trim() !== "" && (draft.about === null || draft.text !== draft.start);
  /** Each cut has a question of its own. One written before any cut was picked goes with the first one they pick. */
  function pick(ask: Ask) {
    if (draft.about === ask.about) return;
    if (draft.about !== null || !theirs || draft.was) return setDraft(others.find((d) => d.about === ask.about) ?? drafts.open(ask));
    drafts.drop(draft);
    change({ ...draft, about: ask.about, start: "", suggest: SIZES });
  }
  /** Taking the cut off keeps what they wrote. */
  function remove() {
    if (!theirs) return setDraft(drafts.open(BLANK));
    drafts.drop(draft);
    change({ ...draft, about: null, start: "", suggest: HELP, was: draft.about ?? undefined });
  }
  /** Where the keyboard goes when the form comes back. Nowhere, if they pressed something else to get here. */
  const next = useRef<Landing>("preview");
  const [landing, setLanding] = useState<Landing>();
  const preview = usePreview(() => {
    setLanding(next.current);
    next.current = "preview";
  });
  const sheet = useRef<HTMLDivElement>(null);
  const picked = QUICK.find((q) => q.ask.about === draft.about) ?? QUICK[2];
  /** Something outside the form was pressed, so the form comes back if the message was showing. */
  const leavePreview = () => {
    if (!preview.on) return;
    next.current = undefined;
    preview.back();
  };

  return (
    <section className="fs-askpage">
      <div className="fs-wrap">
        <div className="fs-askpage-main">
          <h1>Ask sales</h1>
          <p className="fs-lead">Ask about price, pack size and availability on Guam or Saipan.</p>
          <div className="fs-quick">
            <p id="quick">Pick a cut</p>
            <ul aria-labelledby="quick">
              {QUICK.map(({ cut, ask }) => (
                <li key={cut.id}>
                  <button
                    type="button"
                    aria-pressed={draft.about === ask.about}
                    onClick={() => {
                      leavePreview();
                      pick(ask);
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
          {others.length > 0 && (
            <div className="fs-others">
              <p id="others">Your other questions</p>
              <ul aria-labelledby="others">
                {others.map((d) => (
                  <li key={`${d.about} ${d.start}`}>
                    <button
                      type="button"
                      onClick={() => {
                        leavePreview();
                        setDraft(d);
                      }}
                    >
                      {d.about ? `${d.about.split(",")[0]}: ` : ""}
                      {d.text}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {preview.on ? (
            <Preview
              draft={draft}
              onDraft={change}
              done="Ask another"
              onEdit={preview.back}
              onDone={() => {
                drafts.drop(draft);
                setDraft(drafts.open(BLANK));
                next.current = "question";
                preview.back();
              }}
            />
          ) : (
            <QuestionForm
              draft={draft}
              onDraft={change}
              onClear={() => {
                remove();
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
        <Frame key={picked?.cut.id} name={`row-${picked?.cut.id}` as StillName} className="fs-askpage-art" />
        <p className="fs-askpage-note">
          <a href={HEAD_OFFICE} target="_blank" rel="noopener noreferrer">
            Head office contact page
          </a>
        </p>
      </div>
    </section>
  );
}
