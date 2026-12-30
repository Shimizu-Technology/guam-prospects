import { useEffect, useRef, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import { AskSheet, Sheet } from "../../kit/AskSheet";
import { ConceptShell } from "../../kit/ConceptShell";
import { useOneTap } from "../../kit/oneTap";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { loadFinder, turnsDown } from "./finder";
import { useNeighbors } from "./useNeighbors";
import { AskContext, CONTACT, glue, PLAIN, type Subject } from "./lib";
import { Code, Footer, Header } from "./parts";
import { Contact, NotHere } from "./pages/Contact";
import { Home } from "./pages/Home";
import { Items } from "./pages/Items";
import { Lids } from "./pages/Lids";
import { Sizes } from "./pages/Sizes";
import site from "./site.json";
import "./theme.css";

const TITLES: Record<string, string> = { lids: "Cup and lid chart", sizes: "Sizes", items: "All items", contact: "Contact" };

/** The caliper from the first page, closed on a lid. */
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#A61C00" d="M2 3h28v26h-7V11H9v18H2z"/><circle cx="16" cy="21" r="7" fill="#E69138"/></svg>';

/** One item with many codes: pick one, then ask about it. The question opens over this list, so Back returns to it. */
function PickSheet({ subject, onPick, onClose }: { subject: Subject; onPick: (next: Subject) => void; onClose: () => void }) {
  const { kind, of } = subject.pick!;
  return (
    <Sheet title={glue(`Which ${subject.name}?`)} onClose={onClose}>
      <p className="pick-say">
        {of.length === 2 ? "Two" : of.length} {kind} are listed. Pick the one you need.
      </p>
      <ul className="variants">
        {of.map((one) => (
          <li key={one.label + one.code}>
            <button type="button" onClick={() => onPick(one.subject)}>
              <span>{one.label}</span>
              <b>
                <Code>{one.code}</Code>
              </b>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="pick-any" onClick={() => onPick({ ...subject, pick: undefined })}>
        Not sure yet? Ask about {of.length === 2 ? "both" : `all ${of.length}`} {kind}
      </button>
    </Sheet>
  );
}

/** How a question opens again after its item was taken off: what was in the box, and how many times that has happened. */
interface Again {
  text: string;
  /** The words left are the buyer's own, so our question is only offered. */
  own: boolean;
  times: number;
}
const keyOf = (subject: Subject) => JSON.stringify([subject.title ?? subject.name, subject.rows, subject.question]);

export default function Evertrade() {
  useSiteIcon(ICON);
  useNeighbors();
  useOneTap();
  const [subject, setSubject] = useState<Subject | null>(null);
  /** The one picked from a list of codes, asked about on top of that list. */
  const [picked, setPicked] = useState<Subject | null>(null);
  const [round, setRound] = useState(0);
  const lost = useRef(false);
  const done = useRef(false);
  const asking = subject?.pick ? picked : subject;
  /** Tapping Ask always asks about that item, even when it was taken off the last question. */
  const [again, setAgain] = useState<Record<string, Again>>({});
  const sheet = useRef<HTMLDivElement>(null);
  /** The box and whether the item is off, read before the preview replaces the form. */
  const form = useRef<{ text: string; off: boolean } | null>(null);
  function readForm() {
    const box = sheet.current?.querySelector("textarea");
    if (box) form.current = { text: box.value, off: !sheet.current!.querySelector(".kit-remove") };
  }
  function keep() {
    if (!asking) return;
    readForm();
    const last = form.current;
    form.current = null;
    if (!last?.off || !asking.rows.length) return;
    const text = done.current ? "" : last.text.trim();
    setAgain((all) => ({ ...all, [keyOf(asking)]: { text, own: text !== "", times: (all[keyOf(asking)]?.times ?? 0) + 1 } }));
  }
  const kept = asking ? again[keyOf(asking)] : undefined;
  // The kit remembers a sheet by all it opens with, and keeps a removed item off. A count in the first row opens a new one.
  const to = ["To", site.businessName, ...(kept ? [kept.times] : [])] as unknown as [string, string];
  function pick(next: Subject) {
    // The question gets a history entry of its own above the list's.
    window.history.pushState({ ...window.history.state, kitSheet: `${Date.now()}-picked` }, "");
    done.current = false;
    setPicked(next);
  }
  function closeList() {
    // Going from the message preview back to the question also reads as leaving the list. It isn't.
    if (picked) lost.current = true;
    else setSubject(null);
  }
  function closeAsk() {
    keep();
    if (!subject?.pick) return setSubject(null);
    setPicked(null);
    if (lost.current) setRound((n) => n + 1);
    if (done.current) {
      setSubject(null);
      if (lost.current) window.history.back();
    }
    lost.current = false;
  }
  // The form checks their words against the item, so the search comes down once a question is open.
  useEffect(() => {
    if (asking) loadFinder().catch(() => {});
  }, [asking]);
  const page = useLocation().pathname.split("/")[2] ?? "";
  return (
    <ConceptShell slug="evertrade" businessName={site.shortName} themeColor={site.theme.ink} title={page ? (TITLES[page] ?? "Page not found") : undefined} header={<Header />} footer={<Footer />}>
      <AskContext.Provider value={setSubject}>
        <Routes>
          <Route index element={<Home />} />
          <Route path="lids" element={<Lids />} />
          <Route path="sizes" element={<Sizes />} />
          <Route path="items" element={<Items />} />
          <Route path="contact" element={<Contact />} />
          <Route path="*" element={<NotHere />} />
        </Routes>
      </AskContext.Provider>
      {subject?.pick && (
        <div hidden={picked !== null} inert={picked !== null}>
          <PickSheet key={round} subject={subject} onPick={pick} onClose={closeList} />
        </div>
      )}
      {asking && (
        <div
          ref={sheet}
          onSubmitCapture={readForm}
          onClickCapture={(e) => {
            done.current = (e.target as Element).closest("button")?.textContent === "Done";
          }}
        >
          <AskSheet
            title={asking.title ?? glue(`Ask about ${asking.name}`)}
            // Every message says who it's to. The form has "Goes to" for that, so this row only shows in the message.
            about={[to, ...asking.rows]}
            contact={{ label: "Evertrade", email: CONTACT.email, phone: CONTACT.phone }}
            messageLabel="Question from the website:"
            question={kept?.own ? kept.text : (asking.question ?? PLAIN)}
            // Our own question, whole or offered under theirs. Remove takes it out and Put back returns it. Their search is never ours.
            suggest={asking.suggest ?? asking.question ?? PLAIN}
            typed={kept?.own || asking.typed}
            refused={(text) => turnsDown(text, asking.rows)}
            onClose={closeAsk}
          />
        </div>
      )}
    </ConceptShell>
  );
}
