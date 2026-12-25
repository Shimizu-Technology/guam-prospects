import type { CSSProperties, ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { askAboutPad, useAsk } from "../ask";
import { BASE, PADS, type Pad } from "../data";
import { PadArt } from "./PadArt";

/** One long strip of paper with a pad for each part of the property. */
export function LongStrip({ children }: { children: (pad: Pad) => ReactNode }) {
  return (
    <ul className="eg-long">
      {PADS.map((pad) => (
        <li key={pad.id} style={{ "--pad": pad.color } as CSSProperties}>
          {children(pad)}
        </li>
      ))}
    </ul>
  );
}

export function PadFace({ pad }: { pad: Pad }) {
  return (
    <>
      <span className="eg-stop-pad">
        <PadArt id={pad.id} />
      </span>
      <span className="eg-stop-name">{pad.name}</span>
    </>
  );
}

/** The six pads, with the open one's text under the strip. The address remembers which is open. */
export function PadStrip() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const open = PADS.find((pad) => pad.id === params.get("for")) ?? PADS[0]!;

  function show(pad: Pad) {
    setParams(
      (now) => {
        now.set("for", pad.id);
        return now;
      },
      { replace: true },
    );
    requestAnimationFrame(() => document.getElementById("pad-text")?.scrollIntoView({ block: "nearest" }));
  }

  return (
    <>
      <LongStrip>
        {(pad) => (
          <button type="button" aria-expanded={pad === open} aria-controls="pad-text" onClick={() => show(pad)}>
            <PadFace pad={pad} />
          </button>
        )}
      </LongStrip>
      <div id="pad-text" className="eg-stop-text">
        <div>
          <h3>{open.name}</h3>
          <p className="eg-stop-sentence">{open.sentence}</p>
        </div>
        <div className="eg-stop-side">
          <ul>
            {open.names.map((product) => (
              <li key={product}>{product}</li>
            ))}
          </ul>
          <div className="eg-actions">
            <button type="button" className="eg-button" onClick={() => ask(askAboutPad(open))}>
              Ask about {open.inAsk}
            </button>
            <Link className="eg-link" to={`${BASE}/products#${open.id}`}>
              {open.more}
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
