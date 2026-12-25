import type { CSSProperties } from "react";
import { Link } from "react-router";
import { useAsk } from "../ask";
import { askSheet } from "../asks";
import { AS_OF, HOME, SHEETS, short } from "../data";
import { Page, Surface } from "../parts";
import { lightFor } from "../peel/light";
import { Sticker } from "../peel/Sticker";

export default function SheetsPage() {
  const ask = useAsk();
  return (
    <Page title="Price sheets">
      <div className="id-wrap lead">
        <h1>Seven price sheets</h1>
        <p>Pick one and ask our sales team for the current copy. The date is when that sheet last changed.</p>
      </div>
      <ul className="bands">
        {SHEETS.map((s) => (
          <li key={s.id} style={{ "--on": s.ink, background: s.ground } as CSSProperties} data-sheet={s.id}>
            <Surface sheet={s} wideOnly priority={s.id === "produce" || s.id === "air"} />
            <div className="id-wrap band">
              <Sticker id={s.id} light={lightFor(s.art)} />
              <div>
                <h2>{s.name}</h2>
                <p>
                  {short(s.changed)}, as of {short(AS_OF)}
                </p>
              </div>
              <button type="button" className="press" onClick={() => ask(askSheet(s))} aria-label={`Ask for today's ${s.inline} sheet`}>
                Ask for today&rsquo;s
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
