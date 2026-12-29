import { useEffect, useRef, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { useOneTap } from "../../kit/oneTap";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { FountainPage } from "./FountainPage";
import { HarmonPage } from "./HarmonPage";
import { HomePage } from "./HomePage";
import { SiteFrame } from "./Layout";
import { RangePage } from "./RangePage";
import { missing } from "./missing";
import { ASK_CONTACT, product, type Product } from "./data";
import { inTheirWords, requestFor } from "./ask";
import { useNoBrokenSigns } from "./standing";
import { leaves, load, refuses } from "./useSearch";
import "./theme.css";

export interface AskRequest {
  /** The drink it is about, when it is about one. */
  id?: string;
  title: string;
  about: [label: string, value: string][];
  question: string;
  /** Our own question, offered under the box when the box holds what they typed. */
  suggest?: string;
  /** The box holds what they typed. Our question, when it opens with that, is ours to take off again. */
  typed?: boolean;
  /** How many times the item was taken off before they asked about it again. */
  again?: number;
  /** The box holds what they left there the last time. */
  left?: boolean;
}

/** The glass from the counter, for the browser's tab. */
const ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#12307c"/><path d="M7 4H25L22.5 28.5H9.5Z" fill="#eaf3fc"/><path d="M8.6 9.5H23.4L21.6 26.5H10.4Z" fill="#4a1d0c"/><path d="M8.3 7H23.7L23.2 12H8.8Z" fill="#f0d3a0"/><path d="M11 14.5L12 24" stroke="#fff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/></svg>';

const TITLES: Record<string, string | undefined> = {
  "/pepsi-guam": undefined,
  "/pepsi-guam/fountain": "Fountain",
  "/pepsi-guam/range": "Drinks",
  "/pepsi-guam/harmon": "Contact",
};

function NotFound() {
  return (
    <section className="pg-lost">
      <div className="pg-wrap">
        <h1 className="pg-title">Nothing on this shelf.</h1>
        <p>That page isn&rsquo;t here. The drinks are.</p>
        <p>
          <Link className="pg-btn" to="/pepsi-guam/range">
            Find a drink
          </Link>
        </p>
      </div>
    </section>
  );
}

export default function PepsiGuamSite() {
  useSiteIcon(ICON);
  useOneTap();
  useNoBrokenSigns();
  const path = useLocation().pathname.replace(/\/+$/, "");
  const [ask, setAsk] = useState<AskRequest | null>(null);
  // The sheet's step in the history is made with the tap, so Back closes the sheet even while it is still opening.
  // AskSheet takes over an entry marked this way instead of adding its own.
  const sheet = useRef<HTMLDivElement>(null);
  const opened = useRef<{ key: string; again: number } | null>(null);
  const seen = useRef({ text: "", off: false });
  // An item they took off comes back when they tap its Ask again. What they wrote stays as they left it, and if they
  // wrote nothing our question comes back too.
  const takenOff = useRef(new Map<string, { again: number; text?: string }>());
  const look = () => {
    const box = sheet.current?.querySelector<HTMLTextAreaElement>('textarea[name="question"]');
    if (box) seen.current = { text: box.value, off: [...sheet.current!.querySelectorAll(".kit-suggest")].some((b) => b.textContent?.startsWith("Put back")) };
  };
  const shut = () => {
    look();
    if (opened.current && seen.current.off) takenOff.current.set(opened.current.key, { again: opened.current.again + 1, text: seen.current.text.trim() ? seen.current.text : undefined });
    opened.current = null;
    setAsk(null);
  };
  /** Their words in the box turn down the drink on the sheet. Our own question names it too, so that isn't read. */
  const turnsDown = ({ id, suggest, typed, question }: AskRequest, text: string, by = refuses) => id !== undefined && by(text.replace(suggest ?? (typed ? "" : question), ""), product(id));
  const open = (about: AskRequest) => {
    void load().catch(() => undefined);
    const asked = about.typed && turnsDown(about, about.question) ? inTheirWords(about.question, "Do you have something that fits, and what would it cost us?") : about;
    const key = JSON.stringify(asked);
    const left = takenOff.current.get(key);
    const request = left?.text === undefined ? { ...asked, again: left?.again } : { ...asked, question: left.text, suggest: asked.typed ? asked.suggest : asked.question, typed: true, again: left.again, left: true };
    opened.current = { key, again: left?.again ?? 0 };
    seen.current = { text: request.question, off: false };
    if (!window.history.state?.kitSheet) window.history.pushState({ ...window.history.state, kitSheet: `ask-${Date.now()}` }, "");
    setAsk(request);
  };
  // Words left from the last time are read again before Preview. The sheet leaves alone the ones it opened with, so once
  // it's open they stop being those.
  useEffect(() => {
    if (ask?.left) setAsk({ ...ask, question: "", left: false });
  }, [ask]);
  useEffect(() => {
    const onPop = () => {
      if (!window.history.state?.kitSheet) shut();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  });
  const onAsk = (p: Product) => open(requestFor(p));

  return (
    <SiteFrame title={path in TITLES ? TITLES[path] : "Page not found"}>
      <Routes>
        <Route index element={<HomePage onAsk={onAsk} />} />
        <Route path="fountain" element={<FountainPage onAsk={onAsk} onAskAbout={open} />} />
        <Route path="range" element={<RangePage onAskAbout={open} />} />
        <Route path="harmon" element={<HarmonPage onAskAbout={open} />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {ask && (
        <div
          ref={sheet}
          style={{ display: "contents" }}
          onSubmitCapture={look}
          {...missing}
          onClickCapture={(e) => {
            // "No Pepsi" written under Pepsi: the sheet asks if they still mean it, and this is their no.
            if ((e.target as Element).closest("button")?.textContent === "Remove it") seen.current.off = true;
            // Done ends this question, so the next one starts clean.
            if (opened.current && (e.target as Element).closest("button")?.textContent === "Done") {
              // The sheet remembers the first title too, so once a second one has been used the next is a new one again.
              if (opened.current.again > 0) takenOff.current.set(opened.current.key, { again: opened.current.again + 1 });
              opened.current = null;
            }
          }}
        >
          {/* The sheet keeps a removed item off for the same title. A space after it is a new one, and nobody sees it. */}
          <AskSheet title={ask.title + " ".repeat(ask.again ?? 0)} about={ask.about} contact={ASK_CONTACT} question={ask.question} suggest={ask.typed ? ask.suggest : ask.question} typed={ask.typed} messageLabel="Question from the website:" refused={(text) => turnsDown(ask, text, leaves)} onClose={shut} />
        </div>
      )}
    </SiteFrame>
  );
}
