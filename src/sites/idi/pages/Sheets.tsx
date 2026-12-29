import { useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { getPrivateImage } from "../../../lib/privateAssets";
import { useAsk } from "../ask";
import { askSheet } from "../asks";
import { AS_OF, HOME, SHEETS, SLUG } from "../data";
import { Page, SheetDate, Surface } from "../parts";
import { lightFor } from "../peel/light";
import { Sticker } from "../peel/Sticker";

export function SheetsPage() {
  const ask = useAsk();
  // The other pictures and stickers wait until the first picture is on screen, so it isn't sharing a phone's connection with six others.
  const [first, setFirst] = useState(() => !getPrivateImage(SLUG, `${SHEETS[0]?.art}-wide`));
  const painted = () => requestAnimationFrame(() => setTimeout(() => setFirst(true)));
  return (
    <Page title="Price sheets">
      <div className="id-wrap lead">
        <h1>Seven price sheets</h1>
        <p>Pick one and ask Sales for the current copy. Each date is the one printed on the sheet. Dates checked {AS_OF}.</p>
      </div>
      <ul className="bands">
        {SHEETS.map((s, i) => (
          <li key={s.id} style={{ "--on": s.ink, "--ground": s.ground, background: s.ground } as CSSProperties} data-sheet={s.id}>
            {(i === 0 || first) && <Surface sheet={s} wideOnly priority={i === 0} onDone={i === 0 ? painted : undefined} />}
            {(i === 0 || first) && <Sticker id={s.id} light={lightFor(s.art)} lazy />}
            {/* The button's own hit area covers the sticker too (see .band .press::after) */}
            <div className="id-wrap band">
              <h2>{s.name}</h2>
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
