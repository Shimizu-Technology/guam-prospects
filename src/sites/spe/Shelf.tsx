import type { ReactNode } from "react";
import { noFillets } from "./finder";
import type { Line } from "./goods";
import { useSite, type Subject } from "./lang";
import { Crate, Goods } from "./art/Goods";
import { words } from "./Words";

/** The mark that says it opens something goes straight after the name, on the same line as its last word. */
function Name({ text, ja }: { text: string; ja: boolean }) {
  const cut = text.lastIndexOf(ja ? "|" : " ") + 1;
  return (
    <>
      {words(text.slice(0, cut), ja)}
      <span className="spe-nowrap">
        {text.slice(cut)}
        <svg viewBox="0 0 10 16" aria-hidden="true">
          <path d="m1.5 1.5 6.5 6.5-6.5 6.5" />
        </svg>
      </span>
    </>
  );
}

/** Product lines standing on the horizon. Each one opens a question about itself; the mark beside its name says so. */
export function Shelf({ found, extra }: { found: { line: Line; subject: Subject }[]; extra?: ReactNode }) {
  const { t, lang, ask } = useSite();
  const other = lang === "en" ? "ja" : "en";
  return (
    <ul className="spe-shelf">
      {found.map(({ line, subject }) => {
        /** What they asked for, on a card that also covers something they turned down. */
        const own = "line" in subject ? subject : undefined;
        return (
        <li key={line.id}>
          <button type="button" onClick={() => ask(subject)}>
            <span className="spe-shelf-art">
              {"line" in subject && subject.crate ? <Crate /> : <Goods id={line.id} />}
            </span>
            <span className="spe-shelf-text">
              <strong className="spe-shelf-name">
                <Name text={own?.as ?? line.name[lang]} ja={lang === "ja"} />
              </strong>
              {own?.as && !own.bare && <span className="spe-shelf-other">{t(line.name)}</span>}
              {!own?.bare && (
                <span className="spe-shelf-other" lang={other}>
                  {words(line.name[other], other === "ja")}
                </span>
              )}
              {line.detail && !own?.brief && !(line.id === "frozen-fish" && "text" in subject && noFillets(subject.text)) && <span className="spe-shelf-detail">{t(line.detail)}</span>}
            </span>
          </button>
        </li>
        );
      })}
      {extra && <li>{extra}</li>}
    </ul>
  );
}

/** Anything the list doesn't name. The last place on a shelf with room for it, or a strip under a full one. */
export function OtherAsk({ title, label, strip, onClick }: { title: ReactNode; label: ReactNode; strip?: boolean; onClick: () => void }) {
  return (
    <button type="button" className={strip ? "spe-other-strip" : undefined} onClick={onClick}>
      <span className="spe-shelf-art">
        <Crate />
      </span>
      <span className="spe-shelf-text">
        <strong>{title}</strong>
        <span className="spe-shelf-ask">{label}</span>
      </span>
    </button>
  );
}
