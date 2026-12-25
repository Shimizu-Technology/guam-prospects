import { SitePhoto } from "../../../kit/SitePhoto";
import { MachineDrawing } from "../art/Machine";
import { useAsk } from "../ask";
import { BUSINESS, MACHINE_BRANDS } from "../data";
import site from "../site.json";

const NEEDS: { label: string; row: string; title: (b: string) => string; question: string }[] = [
  { label: "Buy", row: "Buying a machine", title: (b) => `Ask about buying ${b}`, question: "Which models can you get, and what do they cost?" },
  { label: "Install", row: "Installation", title: (b) => `Ask about installing ${b}`, question: "What do we need ready before you install it?" },
  { label: "Service", row: "Service", title: (b) => `Ask about ${b} service`, question: "The model is … and here’s what it’s doing: " },
];

export function MachinesPage() {
  const ask = useAsk();
  return (
    <>
      <section className="tbs-works">
        <div className="tbs-wrap tbs-works-grid">
          <div>
            <h1>Machines, and the people who service them.</h1>
            <p>
              Professional coffee machines, blenders, rapid ovens and more. We sell them, install them and service them, with factory-trained technicians.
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
          <ul>
            {MACHINE_BRANDS.map((b) => (
              <li key={b}>
                <h3>{b}</h3>
                <div>
                  {NEEDS.map((n) => (
                    <button
                      key={n.label}
                      type="button"
                      aria-label={n.title(b)}
                      onClick={() => ask({ title: n.title(b), about: [["Maker", b], ["Need", n.row]], question: n.question })}
                    >
                      {n.label}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <SitePhoto
        slug={site.slug}
        name={site.imagery.machine.image}
        mobileName={site.imagery.machine.mobileImage}
        alt={site.imagery.machine.alt}
        className="tbs-works-photo"
      />
    </>
  );
}
