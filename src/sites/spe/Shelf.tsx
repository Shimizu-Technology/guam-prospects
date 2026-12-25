import type { ReactNode } from "react";
import { range as copy } from "./copy";
import type { Found } from "./find";
import { useSite } from "./lang";
import { Goods } from "./art/Goods";

/** Product lines standing on the horizon. Each one opens a question about itself. */
export function Shelf({ found, extra }: { found: Found[]; extra?: ReactNode }) {
  const { t, lang, ask } = useSite();
  const other = lang === "en" ? "ja" : "en";
  return (
    <ul className="spe-shelf">
      {found.map(({ line, word }) => (
        <li key={line.id}>
          <button type="button" onClick={() => ask({ line: line.id, word })}>
            <span className="spe-shelf-art">
              <Goods id={line.id} />
            </span>
            <span className="spe-shelf-text">
              <strong>{t(line.name)}</strong>
              <span className="spe-shelf-other" lang={other}>
                {line.name[other]}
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
export function OtherAsk({ title, label, strip, onClick }: { title: string; label: string; strip?: boolean; onClick: () => void }) {
  return (
    <button type="button" className={strip ? "spe-other-strip" : "spe-shelf-other-ask"} onClick={onClick}>
      <span>{title}</span>
      <span className="spe-shelf-ask">{label}</span>
    </button>
  );
}
