import type { CSSProperties } from "react";
import { Link } from "react-router";
import { useAsk } from "../ask";
import { askSheet } from "../asks";
import { AS_OF, HOME, onIt, SHEETS } from "../data";
import { Page, SheetDate, Surface } from "../parts";
import { lightFor } from "../peel/light";
import { Sticker } from "../peel/Sticker";

export function SheetsPage() {
  const ask = useAsk();
  return (
    <Page title="Price sheets">
      <div className="id-wrap lead">
        <h1>Seven price sheets</h1>
        <p>Ask Sales for the one you need. These are the dates printed on them, checked {AS_OF}.</p>
      </div>
      <ul className="bands">
        {SHEETS.map((s, i) => (
          <li key={s.id} style={{ "--on": s.ink, "--ground": s.ground, background: s.ground } as CSSProperties} data-sheet={s.id}>
            <Surface sheet={s} wideOnly priority={i === 0} />
            <Sticker id={s.id} light={lightFor(s.art)} lazy={i > 1} />
            {/* The button's own hit area covers the sticker too (see .band .press::after) */}
            <div className="id-wrap band">
              <h2>{s.name}</h2>
              <p className="band-on">{onIt(s)}</p>
              <p>
                <SheetDate sheet={s} />
              </p>
              <button type="button" className="press" onClick={() => ask(askSheet(s))} aria-label={`Ask for the current ${s.inline} sheet`}>
                Ask for this sheet
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="id-wrap after-bands">
        Breads and pastries are listed one by one, with brand and pack.{" "}
        <Link to={`${HOME}/breads`} className="go">
          See the list
        </Link>
      </p>
    </Page>
  );
}
