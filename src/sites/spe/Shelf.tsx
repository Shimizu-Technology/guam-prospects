import type { ReactNode } from "react";
import { range as copy } from "./copy";
import type { Line } from "./goods";
import { useSite } from "./lang";
import { Goods } from "./art/Goods";

/** Product lines standing on the horizon. Each one opens a question about itself. */
export function Shelf({ lines, extra }: { lines: Line[]; extra?: ReactNode }) {
  const { t, lang, ask } = useSite();
  const other = lang === "en" ? "ja" : "en";
  return (
    <ul className="spe-shelf">
      {lines.map((entry) => (
        <li key={entry.id}>
          <button type="button" onClick={() => ask({ line: entry.id })}>
            <span className="spe-shelf-art">
              <Goods id={entry.id} />
            </span>
            <span className="spe-shelf-text">
              <strong>{t(entry.name)}</strong>
              <span className="spe-shelf-other" lang={other}>
                {entry.name[other]}
              </span>
              {entry.detail && <span className="spe-shelf-detail">{t(entry.detail)}</span>}
              <span className="spe-shelf-ask">{t(copy.ask)}</span>
            </span>
          </button>
        </li>
      ))}
      {extra && <li>{extra}</li>}
    </ul>
  );
}

/** The last place on a full shelf: anything the list doesn't name. */
export function OtherAsk({ title, label, onClick }: { title: string; label: string; onClick: () => void }) {
  return (
    <button type="button" className="spe-shelf-other-ask" onClick={onClick}>
      <span>{title}</span>
      <span className="spe-shelf-ask">{label}</span>
    </button>
  );
}
