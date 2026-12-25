import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { MachineDrawing } from "../art/Machine";
import { useAsk } from "../ask";
import { BUSINESS, MACHINE_BRANDS } from "../data";
import { makerId } from "../find";

/** The three request types on the business's own machines form. */
const NEEDS: { label: string; row: string; title: (maker: string) => string; question: string }[] = [
  { label: "Quote", row: "Ask for a quote", title: (m) => `Ask for a quote on ${m}`, question: "Which models can you get, and what do they cost?" },
  { label: "Service", row: "Ask for service", title: (m) => `Ask about ${m} service`, question: "I can send a photo of the machine. The model is … and here’s what it’s doing: " },
  { label: "Parts", row: "Ask for parts", title: (m) => `Ask about ${m} parts`, question: "I can send a photo of the machine. The model is … and the part I need is … " },
];

/** The six makers, and a way to ask about anything else. */
const ROWS = [
  ...MACHINE_BRANDS.map((m) => ({ id: makerId(m), name: m, asked: m, about: m })),
  { id: "another", name: "Something else", asked: "another machine", about: "Not one of the six listed" },
];

export function MachinesPage() {
  const ask = useAsk();
  const { hash } = useLocation();
  const found = ROWS.find((r) => `#${r.id}` === hash)?.id;
  const [label, setLabel] = useState("Quote");
  const need = NEEDS.find((n) => n.label === label) ?? NEEDS[0]!;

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
                <button key={n.label} type="button" aria-pressed={n === need} onClick={() => setLabel(n.label)}>
                  {n.label}
                </button>
              ))}
            </div>
            <p>Then pick the maker. For service or parts, have the model and a photo of the machine ready.</p>
          </div>
          <ul>
            {ROWS.map((r) => (
              <li key={r.id} id={r.id} data-found={r.id === found || undefined}>
                <button type="button" onClick={() => ask({ title: need.title(r.asked), about: [["Maker", r.about], ["Need", need.label]], question: need.question })}>
                  <strong>{r.name}</strong>
                  <em>{need.row}</em>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
