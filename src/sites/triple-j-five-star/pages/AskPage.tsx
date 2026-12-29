import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useLocation } from "react-router";
import { Frame, type StillName } from "../Art";
import { askAbout, askSearch, carry, Drafts, itemLine, pageNow, putBack, SIZES, suits, unwanted, type Ask, type Draft } from "../ask";
import { Preview, QuestionForm, type Landing } from "../AskSales";
import { anotherDish, BASE, cutById, HEAD_OFFICE, type Cut } from "../data";
import { loadSearch, readKept, ready } from "../search";

/** The four on the home page. */
const QUICK = ["tenderloin", "brisket", "tomahawk", "strip"].map((id) => ({ cut: cutById(id), ask: askAbout(cutById(id)) }));

const drafts = new Drafts();
const BLANK: Ask = { title: "", about: null, text: "" };
/** Leaving the page to look something up keeps the question that was open, unless they searched again or cleared the search. */
let last: { search: string; page: number; draft: Draft } | undefined;
function begin(onCuts: boolean): Draft {
  const search = askSearch(onCuts);
  return last?.search === search.text && last.page === pageNow() ? last.draft : drafts.open(search);
}

/** The picture stands beside the form, and only a wide screen has room for it. Narrower ones never load it. */
const WIDE = "(min-width: 1000px)";
const useWide = () =>
  useSyncExternalStore(
    (tell) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener("change", tell);
      return () => query.removeEventListener("change", tell);
    },
    () => window.matchMedia(WIDE).matches,
    () => false,
  );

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
  const onCuts = (useLocation().state as { onCuts?: boolean } | null)?.onCuts === true;
  const [draft, setDraft] = useState(() => begin(onCuts));
  useEffect(() => {
    last = { search: askSearch(onCuts).text, page: pageNow(), draft };
  }, [draft, onCuts]);
  // Opened again with a search in the box, the page may be here before the search is. It never changes what they've picked or written.
  const [, here] = useState(ready() !== null);
  useEffect(
    () =>
      readKept(() => {
        here(true);
        setDraft((d) => (d.about === null && !d.island && d.text === d.start ? { ...d, island: askSearch(onCuts).island ?? null } : d));
      }),
    [onCuts],
  );
  const change = (next: Draft) => {
    // Read before they pick a cut, so we know whether what they wrote is about that cut.
    if (next.about === null && next.text.trim()) loadSearch().then(() => here(true), () => {});
    setDraft(next);
    drafts.save(next);
  };
  const wide = useWide();
  const others = drafts.others(draft);
  const theirs = draft.text.trim() !== "" && (draft.about === null || draft.text !== draft.start);
  /** Each cut has a question of its own. One written before any cut was picked goes with the first one they pick, unless it names something else. */
  function pick(cut: Cut, ask: Ask) {
    if (draft.about === ask.about) return (draft.off || unwanted(draft)) && change(draft.off ? putBack(draft) : { ...draft, keep: true });
    // A wrong tap put right: their words follow to the new cut, unless that one has a question of its own.
    const carried = others.some((d) => d.about === ask.about) ? null : carry(draft, cut, SIZES);
    if (carried) {
      drafts.drop(draft);
      return change(carried);
    }
    const apart = theirs && draft.about === null && !suits(draft.text, cut);
    if (apart) drafts.save(draft);
    if (draft.about !== null || !theirs || apart) return setDraft(others.find((d) => d.about === ask.about) ?? drafts.open(ask));
    drafts.drop(draft);
    change({ ...draft, about: ask.about, start: "", suggest: SIZES, ours: undefined });
  }
  /** Where the keyboard goes when the form comes back. Nowhere, if they pressed something else to get here. */
  const next = useRef<Landing>("preview");
  const [landing, setLanding] = useState<Landing>();
  const preview = usePreview(() => {
    setLanding(next.current);
    next.current = "preview";
  });
  const sheet = useRef<HTMLDivElement>(null);
  const said = ready()?.read(draft.text);
  // What the search they came with turned down isn't offered again. The one they've picked stays, and nothing moves while they type.
  const told = ready()?.read(askSearch(onCuts).text);
  const offered = QUICK.filter(({ cut, ask }) => draft.about === ask.about || (!told?.out.has(cut.id) && !told?.doubt.has(cut.id)));
  /** With no cut picked, a picture of the one they named, or of any they haven't ruled out if they named none. None when they named something else, or we can't read it yet. */
  const asking = unwanted(draft);
  const picked = (asking ? undefined : QUICK.find((q) => q.ask.about === draft.about)?.cut) ?? (said === null || (!said && askSearch(onCuts).text) ? [] : ["tomahawk", "tenderloin", "strip", "brisket"]).map(cutById).find((cut) => !said?.out.has(cut.id) && !said?.doubt.has(cut.id) && suits(draft.text, cut));
  /** "Brisket, not smoked", "brisket, no bacon" and "muffuletta" get the raw one. */
  const picture = picked && ((said?.uncooked || said?.cooking || picked.dishes.some((d) => said?.undish.has(d.name)) || anotherDish(picked, said?.pieces) ? `${picked.id}-raw` : `row-${picked.id}`) as StillName);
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
            {offered.length > 0 && (
              <>
                <p id="quick">Pick a cut</p>
                <ul aria-labelledby="quick">
                  {offered.map(({ cut, ask }) => (
                    <li key={cut.id}>
                      <button
                        type="button"
                        aria-pressed={draft.about === ask.about && !draft.off}
                        onClick={() => {
                          leavePreview();
                          pick(cut, ask);
                        }}
                      >
                        {cut.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <Link className="fs-link" to={`${BASE}/cuts`}>
              All cuts & brands
            </Link>
          </div>
        </div>
        <div ref={sheet} className="fs-askpage-form">
          {others.length > 0 && (
            <div className="fs-others">
              <p id="others">Your other questions</p>
              <ul aria-labelledby="others">
                {others.map((d) => (
                  <li key={`${d.about} ${d.start} ${d.page}`}>
                    <button
                      type="button"
                      onClick={() => {
                        leavePreview();
                        setDraft(d);
                      }}
                    >
                      {itemLine(d) ? `${d.about}: ` : ""}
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
              landing={landing}
              onPreview={() => {
                preview.open();
                requestAnimationFrame(() => sheet.current?.scrollIntoView({ block: "nearest" }));
              }}
            />
          )}
        </div>
        {wide && picture && <Frame key={picture} name={picture} className="fs-askpage-art" />}
        <p className="fs-askpage-note">
          <a href={HEAD_OFFICE} target="_blank" rel="noopener noreferrer">
            Head office contact page
          </a>
        </p>
      </div>
    </section>
  );
}
