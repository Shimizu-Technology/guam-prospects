import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import { useAsk } from "../ask";
import { BASE, PADS, type Pad } from "../data";
import { askAboutPad } from "../questions";
import { PadArt } from "./PadArt";

/** One long strip of paper with a pad for each part of the property. */
export function LongStrip({ children, tabs }: { children: (pad: Pad) => ReactNode; tabs?: string }) {
  return (
    <ul className="eg-long" role={tabs && "tablist"} aria-label={tabs}>
      {PADS.map((pad) => (
        <li key={pad.id} role={tabs && "presentation"} style={{ "--pad": pad.color } as CSSProperties}>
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

  function onKeyDown(e: KeyboardEvent) {
    const at = PADS.indexOf(open);
    const to: Record<string, number> = {
      ArrowRight: at + 1,
      ArrowDown: at + 1,
      ArrowLeft: at - 1,
      ArrowUp: at - 1,
      Home: 0,
      End: PADS.length - 1,
    };
    const next = to[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const pad = PADS[(next + PADS.length) % PADS.length]!;
    show(pad);
    document.getElementById(`tab-${pad.id}`)?.focus();
  }

  return (
    <div className="eg-stops">
      <LongStrip tabs="Where you need help">
        {(pad) => (
          <button
            type="button"
            role="tab"
            id={`tab-${pad.id}`}
            aria-selected={pad === open}
            aria-controls="pad-text"
            tabIndex={pad === open ? 0 : -1}
            onClick={() => show(pad)}
            onKeyDown={onKeyDown}
          >
            <PadFace pad={pad} />
          </button>
        )}
      </LongStrip>
      <div id="pad-text" className="eg-stop-text" role="tabpanel" aria-labelledby={`tab-${open.id}`} style={{ "--at": PADS.indexOf(open), "--pad": open.color } as CSSProperties}>
        <div>
          <h3>{open.name}</h3>
          <p className="eg-stop-sentence">{open.sentence}</p>
        </div>
        <div className="eg-stop-side">
          <ul>
            {open.names.map(([name, row]) => (
              <li key={name}>
                <Link to={`${BASE}/products#${row}`}>{name}</Link>
              </li>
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
    </div>
  );
}
