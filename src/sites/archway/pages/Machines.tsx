import { useEffect } from "react";
import { useLocation } from "react-router";
import { MachineDrawing } from "../art/Machine";
import { useAsk } from "../ask";
import { BUSINESS, MACHINE_BRANDS } from "../data";
import { makerId } from "../find";

/** The three request types on the business's own machines form. */
const NEEDS: { label: string; title: (maker: string) => string; question: string }[] = [
  { label: "Quote", title: (m) => `Ask for a quote on ${m}`, question: "Which models can you get, and what do they cost?" },
  { label: "Service", title: (m) => `Ask about ${m} service`, question: "I can send a photo of the machine. The model is … and here’s what it’s doing: " },
  { label: "Parts", title: (m) => `Ask about ${m} parts`, question: "I can send a photo of the machine. The model is … and the part I need is … " },
];

export function MachinesPage() {
  const ask = useAsk();
  const { hash } = useLocation();
  const maker = MACHINE_BRANDS.find((m) => `#${makerId(m)}` === hash);

  // Coming from a search for one maker: bring that row into view after the page has settled at the top.
  useEffect(() => {
    if (!maker) return;
    const frame = requestAnimationFrame(() => document.getElementById(makerId(maker))?.scrollIntoView({ block: "center", behavior: "instant" }));
    return () => cancelAnimationFrame(frame);
  }, [maker]);

  const needs = (name: string, row: string) =>
    NEEDS.map((n) => (
      <button key={n.label} type="button" aria-label={n.title(name)} onClick={() => ask({ title: n.title(name), about: [["Maker", row], ["Need", n.label]], question: n.question })}>
        {n.label}
      </button>
    ));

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
        <div className="tbs-wrap">
          <h2 id="makers-title">Six makers. What do you need?</h2>
          <p>For service or parts, have the model and a photo of the machine ready.</p>
          <ul>
            {MACHINE_BRANDS.map((m) => (
              <li key={m} id={makerId(m)} data-found={m === maker || undefined}>
                <h3>{m}</h3>
                <div>{needs(m, m)}</div>
              </li>
            ))}
            <li>
              <h3>Another maker</h3>
              <div>{needs("another maker", "Not one of the six listed")}</div>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
