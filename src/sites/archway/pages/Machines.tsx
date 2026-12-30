import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { MachineDrawing } from "../art/Machine";
import { ANOTHER, askMaker, makerId, NEEDS, useAsk, type Need } from "../ask";
import { BUSINESS, MACHINE_BRANDS } from "../data";
import { MakerLogo } from "../pics";

/** The six makers, and a way to ask about anything else. */
const ROWS = [...MACHINE_BRANDS.map((m) => ({ id: makerId(m), name: m, maker: m })), { id: "another", name: "Something else", maker: ANOTHER }];

const READY: Record<Need, string[]> = {
  Quote: ["The model, if you know it", "How many you need", "The day you need it by"],
  Service: ["The model", "A photo of the machine", "What it’s doing"],
  Parts: ["The model", "A photo of the machine", "Which part you need"],
};
/** Before they've said, only what helps with any of the three. */
const ANY = ["The model, if you know it", "A photo, if you have the machine", "What you need"];

export function MachinesPage() {
  const ask = useAsk();
  const { hash } = useLocation();
  // A search arrives with the maker and the words they typed.
  const [params] = useSearchParams();
  const found = ROWS.find((r) => `#${r.id}` === hash)?.id;
  const typed = params.get("for") ?? "";
  // The makers their search said no to.
  const refused = params.get("not")?.split(" ") ?? [];
  // Nothing is chosen for them, and a second tap takes it back.
  const [label, setLabel] = useState<Need>();
  const need = NEEDS.find((n) => n.label === label);

  // Coming from a search for one maker: bring that row into view after the page has settled at the top.
  useEffect(() => {
    if (!found) return;
    const frame = requestAnimationFrame(() => document.getElementById(found)?.scrollIntoView({ block: "center", behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [found]);

  return (
    <>
      <section className="tbs-works">
        <div className="tbs-wrap tbs-works-grid">
          <div>
            <h1>Machines, sold and serviced.</h1>
            <p>
              Professional coffee machines, blenders, rapid ovens and more. We sell and install them, and factory-trained technicians service them.
            </p>
            <a className="tbs-button" data-tone="gold" href={BUSINESS.tel}>
              Call {BUSINESS.phone}
            </a>
          </div>
          <MachineDrawing className="tbs-works-art" />
        </div>
      </section>
      <section className="tbs-makers" aria-labelledby="makers-title">
        <div className="tbs-wrap tbs-makers-grid">
          <div className="tbs-need">
            <h2 id="makers-title">What do you need?</h2>
            <div role="group" aria-labelledby="makers-title">
              {NEEDS.map((n) => (
                <button key={n.label} type="button" aria-pressed={n === need} onClick={() => setLabel(n === need ? undefined : n.label)}>
                  {n.label}
                </button>
              ))}
            </div>
            <p>Then pick the maker. It helps to have ready:</p>
            <ul>
              {(label ? READY[label] : ANY).map((thing) => (
                <li key={thing}>{thing}</li>
              ))}
            </ul>
          </div>
          <ul>
            {ROWS.filter((r) => !refused.includes(r.id)).map((r) => (
              <li key={r.id} id={r.id} data-found={r.id === found || undefined}>
                <button type="button" onClick={() => ask(askMaker(r.maker, label, typed))}>
                  {r.maker === ANOTHER ? <strong>{r.name}</strong> : <MakerLogo name={r.name} />}
                  <em>{need?.row ?? "Ask"}</em>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
