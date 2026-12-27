import { useRef, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import { AskSheet, Sheet } from "../../kit/AskSheet";
import { ConceptShell } from "../../kit/ConceptShell";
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

export default function Evertrade() {
  const [subject, setSubject] = useState<Subject | null>(null);
  /** The one picked from a list of codes, asked about on top of that list. */
  const [picked, setPicked] = useState<Subject | null>(null);
  const [round, setRound] = useState(0);
  const lost = useRef(false);
  const done = useRef(false);
  const asking = subject?.pick ? picked : subject;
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
    if (!subject?.pick) return setSubject(null);
    setPicked(null);
    if (lost.current) setRound((n) => n + 1);
    if (done.current) {
      setSubject(null);
      if (lost.current) window.history.back();
    }
    lost.current = false;
  }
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
        <div hidden={picked !== null}>
          <PickSheet key={round} subject={subject} onPick={pick} onClose={closeList} />
        </div>
      )}
      {asking && (
        <div
          onClickCapture={(e) => {
            done.current = (e.target as Element).closest("button")?.textContent === "Done";
          }}
        >
          <AskSheet
            title={asking.title ?? glue(`Ask about ${asking.name}`)}
            // Every message says who it's to. The form has "Goes to" for that, so this row only shows in the message.
            about={[["To", site.businessName], ...asking.rows]}
            contact={{ label: "Evertrade", email: CONTACT.email, phone: CONTACT.phone }}
            messageLabel="Question from the website:"
            question={asking.question ?? PLAIN}
            // Our own question, whole or offered under theirs. Remove takes it out and Put back returns it. Their search is never ours.
            suggest={asking.suggest ?? asking.question ?? PLAIN}
            typed={asking.typed}
            onClose={closeAsk}
          />
        </div>
      )}
    </ConceptShell>
  );
}
