import type { ReactNode } from "react";
import { range as copy } from "./copy";
import type { Found } from "./find";
import { useSite } from "./lang";
import { Crate, Goods } from "./art/Goods";
import { words } from "./Words";

/** Product lines standing on the horizon. Each one opens a question about itself. */
export function Shelf({ found, extra }: { found: Found[]; extra?: ReactNode }) {
  const { t, lang, ask } = useSite();
  const other = lang === "en" ? "ja" : "en";
  return (
    <ul className="spe-shelf">
      {found.map(({ line, word, sized, text, brief }) => (
        <li key={line.id}>
          <button type="button" onClick={() => ask({ line: line.id, word, sized, text, brief })}>
            <span className="spe-shelf-art">
              <Goods id={line.id} />
            </span>
            <span className="spe-shelf-text">
              <strong>{t(line.name)}</strong>
              <span className="spe-shelf-other" lang={other}>
                {words(line.name[other], other === "ja")}
              </span>
              {line.detail && <span className="spe-shelf-detail">{t(line.detail)}</span>}
              <span className="spe-shelf-ask">{t(copy.ask)}</span>
            </span>
          </button>
        </li>
      ))}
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
