import { useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { useAsk } from "../ask";
import { BASE, PADS, type PadId } from "../data";

/** One long strip with a pad for each part of the property. The open pad's text sits under it. */
export function PadStrip() {
  const [open, setOpen] = useState<PadId>("dish-machine");
  const { ask } = useAsk();

  return (
    <div className="eg-long">
      <div className="eg-long-paper" aria-hidden="true" />
      {PADS.map((pad, i) => {
        const isOpen = pad.id === open;
        const name = pad.inAsk;
        return (
          <div
            key={pad.id}
            className="eg-stop"
            data-open={isOpen ? "" : undefined}
            style={{ "--n": i + 1, "--pad": pad.color } as CSSProperties}
          >
            <h3>
              <button type="button" aria-expanded={isOpen} aria-controls={`pad-${pad.id}`} onClick={() => setOpen(pad.id)}>
                <span className="eg-stop-pad" />
                <span className="eg-stop-name">{pad.name}</span>
              </button>
            </h3>
            <div id={`pad-${pad.id}`} className="eg-stop-text" hidden={!isOpen}>
              <p className="eg-stop-sentence">{pad.sentence}</p>
              <div className="eg-stop-side">
                <ul>
                  {pad.names.map((product) => (
                    <li key={product}>{product}</li>
                  ))}
                </ul>
                <div className="eg-actions">
                  <button
                    type="button"
                    className="eg-button"
                    onClick={() =>
                      ask({
                        title: `Ask about ${name}`,
                        about: [["About", pad.name]],
                        question: `What do you have on Guam for ${name}?`,
                      })
                    }
                  >
                    Ask about {name}
                  </button>
                  <Link className="eg-link" to={`${BASE}/products#${pad.id}`}>
                    Pack sizes and order codes
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
