import { useRef, useState } from "react";
import { Link } from "react-router";
import { Art, type ArtName } from "../Art";
import { ASK_ANYTHING, askAbout, draftOf } from "../ask";
import { Preview, QuestionForm } from "../AskSales";
import { BASE, cutById, HEAD_OFFICE } from "../data";

const DRAWN: [id: string, art: ArtName][] = [["tenderloin", "tenderloin"], ["brisket", "brisket"], ["tomahawk", "tomahawk-raw"], ["patties", "patties"]];
const QUICK = DRAWN.map(([id, art]) => ({ cut: cutById(id), ask: askAbout(cutById(id)), art }));
const USUAL = QUICK[0]?.ask.question ?? "";

export function AskPage() {
  const [draft, setDraft] = useState(() => draftOf(ASK_ANYTHING));
  const [preview, setPreview] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const picked = QUICK.find((q) => q.ask.item === draft.item);
  const toTop = () => sheet.current?.scrollIntoView({ block: "nearest" });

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
                    aria-pressed={draft.item === ask.item}
                    onClick={() => {
                      setPreview(false);
                      // A question they've already written stays theirs.
                      setDraft({ ...draft, item: ask.item ?? "", text: draft.text || USUAL });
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
          {preview ? (
            <Preview
              draft={draft}
              done="Ask another"
              onEdit={() => setPreview(false)}
              onDone={() => {
                setDraft({ ...draft, item: "", text: "" });
                setPreview(false);
              }}
            />
          ) : (
            <QuestionForm
              draft={draft}
              onDraft={setDraft}
              onPreview={() => {
                setPreview(true);
                toTop();
              }}
            />
          )}
        </div>
        <Art name={picked?.art ?? "tenderloin"} className="fs-askpage-art" />
        <p className="fs-askpage-note">
          <a href={HEAD_OFFICE} target="_blank" rel="noopener noreferrer">
            Call Triple J’s head office
          </a>
        </p>
      </div>
    </section>
  );
}
