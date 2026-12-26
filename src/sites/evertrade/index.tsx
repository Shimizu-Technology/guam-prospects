import { useRef, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import { AskSheet, Sheet } from "../../kit/AskSheet";
import { ConceptShell } from "../../kit/ConceptShell";
import { AskContext, CONTACT, glue, type Subject } from "./lib";
import { Code, Footer, Header } from "./parts";
import { Contact, NotHere } from "./pages/Contact";
import { Home } from "./pages/Home";
import { Items } from "./pages/Items";
import { Lids } from "./pages/Lids";
import { Sizes } from "./pages/Sizes";
import site from "./site.json";
import "./theme.css";

const TITLES: Record<string, string> = { lids: "Cup and lid chart", sizes: "Sizes", items: "All items", contact: "Contact" };

/** One item with many codes: pick one, then ask about it. Back leaves this sheet, and that opens the question. */
function PickSheet({ subject, onDone }: { subject: Subject; onDone: (next: Subject | null) => void }) {
  const next = useRef<Subject | null>(null);
  const { kind, of } = subject.pick!;
  function pick(to: Subject) {
    next.current = to;
    window.history.back();
  }
  return (
    <Sheet title={glue(`Which ${subject.name}?`)} onClose={() => onDone(next.current)}>
      <p className="pick-say">
        {of.length === 2 ? "Two" : of.length} {kind} are listed. Pick the one you need.
      </p>
      <ul className="variants">
        {of.map((one) => (
          <li key={one.label + one.code}>
            <button type="button" onClick={() => pick(one.subject)}>
              <span>{one.label}</span>
              <b>
                <Code>{one.code}</Code>
              </b>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="pick-any" onClick={() => pick({ ...subject, pick: undefined })}>
        Not sure yet? Ask about {of.length === 2 ? "both" : `all ${of.length}`} {kind}
      </button>
    </Sheet>
  );
}

export default function Evertrade() {
  const [subject, setSubject] = useState<Subject | null>(null);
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
      {subject?.pick && <PickSheet subject={subject} onDone={setSubject} />}
      {subject && !subject.pick && (
        <AskSheet
          title={subject.title ?? glue(`Ask about ${subject.name}`)}
          about={subject.rows}
          contact={{ label: "Evertrade", email: CONTACT.email, phone: CONTACT.phone }}
          question={subject.question ?? "What does this cost, and do you have it now?"}
          onClose={() => setSubject(null)}
        />
      )}
    </ConceptShell>
  );
}
