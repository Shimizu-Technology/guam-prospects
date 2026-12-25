import { useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell } from "../../kit/ConceptShell";
import { AskContext, CONTACT, glue, type Subject } from "./lib";
import { Footer, Header } from "./parts";
import { Contact, NotHere } from "./pages/Contact";
import { Home } from "./pages/Home";
import { Items } from "./pages/Items";
import { Lids } from "./pages/Lids";
import { Sizes } from "./pages/Sizes";
import site from "./site.json";
import "./theme.css";

const TITLES: Record<string, string> = { lids: "Cup and lid chart", sizes: "Sizes", items: "All items", contact: "Contact" };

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
      {subject && (
        <AskSheet
          title={glue(`Ask about ${subject.name}`)}
          about={subject.rows}
          contact={{ label: "Evertrade", email: CONTACT.email, phone: CONTACT.phone }}
          question={subject.question ?? "What does this cost, and do you have it now?"}
          onClose={() => setSubject(null)}
        />
      )}
    </ConceptShell>
  );
}
