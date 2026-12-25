import { CupFamily, LidTop } from "../Caliper";
import { BY_NAME, listedFor, NO_LID, RIMS } from "../fit";
import { BASE, codeOf, codeText, CONTACT, item, subjectOf, useAsk, type Subject } from "../lib";
import { pairSubject } from "../pairs";
import { Keep } from "../parts";
import type { ReactNode } from "react";
import { Link } from "react-router";

function Entry({ size, name, code, pack, note, subject }: { size?: string; name: string; code: string; pack?: string; note?: ReactNode; subject: Subject }) {
  const ask = useAsk();
  return (
    <li>
      <button type="button" className="entry" onClick={() => ask(subject)}>
        <span className="entry-name">
          {size && <b>{size}</b>} {name}
        </span>
        <span className="entry-code">
          <Keep>{code}</Keep>
        </span>
        <span className="entry-pack">
          <span className="pack">{pack}</span>
          {note && <em>{note}</em>}
        </span>
        <span className="entry-ask">Ask</span>
      </button>
    </li>
  );
}
const one = (id: number, note?: string) => {
  const it = item(id);
  return <Entry key={id} size={it.group === "lids" ? undefined : it.size} name={it.title} code={codeText(it.codes)} pack={it.pack ?? "Ask about the case pack"} note={note} subject={subjectOf(it)} />;
};

export function Lids() {
  return (
    <div className="chart">
      <div className="wide chart-head">
        <h1>Cup and lid chart</h1>
        <div>
          <p>Every match here is one Evertrade's own item list gives: the same rim on the cup and the lid, or a lid sold by the cup's name.</p>
          <button type="button" className="button" onClick={() => window.print()}>
            Print it for the wall
          </button>
        </div>
      </div>

      <nav className="lineup" aria-label="Rim sizes on this chart">
        <div className="wide">
          {RIMS.map((r) => (
            <a key={r.mm} href={`#rim-${r.mm}`} style={{ flexGrow: r.mm }}>
              <svg viewBox={`0 0 ${r.mm} ${r.mm}`} aria-hidden="true">
                <g transform={`translate(${r.mm / 2} ${r.mm / 2}) scale(${r.mm / 100})`}>
                  <LidTop kind={r.lids[0]!.kind} />
                </g>
              </svg>
              <span>{r.mm}</span>
            </a>
          ))}
        </div>
      </nav>

      <div className="wide chart-rims">
        {RIMS.map((r) => (
          <section key={r.mm} className="chart-rim" aria-labelledby={`rim-${r.mm}`}>
            <div className="chart-dial">
              <CupFamily rim={r} />
              <h2 id={`rim-${r.mm}`}>
                {r.mm} <small>mm</small>
              </h2>
              <p>{r.what}</p>
            </div>
            <div>
              <h3>Cups</h3>
              <ul>
                {r.cups.map((c) => (
                  <Entry key={c.size} size={c.size} name={c.name} code={c.ids.map((id) => codeOf(id)).join(", ")} pack={item(c.id).pack} subject={pairSubject(c.ids, `${r.mm} mm`)} />
                ))}
              </ul>
            </div>
            <div>
              <h3>{r.lids.length === 1 ? "Lid" : "Lids"}</h3>
              <ul>
                {r.lids.map((l) => (
                  <Entry key={l.name} name={l.name} code={codeOf(l.id)} pack={item(l.id).pack} note={l.note ?? <span className="keep">For {listedFor(l)}</span>} subject={pairSubject(l.ids, `${r.mm} mm`)} />
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>

      <section className="chart-close">
        <div className="wide">
          <h2>90 and 92 are not the same lid</h2>
          <svg className="near" viewBox="0 0 118 58" role="img" aria-label="A 90 millimeter lid laid over a 92 millimeter lid. Two millimeters show at the edge.">
            <clipPath id="near-cut">
              <rect width="118" height="50" />
            </clipPath>
            <g clipPath="url(#near-cut)">
              <circle cx="46.5" cy="50" r="46" className="near-b" />
              <circle cx="45.5" cy="50" r="45" className="near-a" />
              <circle cx="45.5" cy="50" r="40" className="near-line" />
            </g>
            <text x="45.5" y="39" textAnchor="middle" className="near-big">
              90
            </text>
            <path className="near-dim" d="M90.5 51V56.5M92.5 51V56.5M84.5 54.6H90.5M92.5 54.6H98.5M88.9 28L98 24" />
            <text x="99" y="25">
              92
            </text>
            <text x="99.8" y="56.2">
              2 mm
            </text>
          </svg>
          <p>
            <b>90 mm</b> is the paper hot cup, 12 to 24 oz. <b>92 mm</b> is the clear cold cup, 9 and 12 oz. Two millimeters is hard to see in a stack, so go by the code.
          </p>
        </div>
      </section>

      <div className="wide chart-named">
        <div className="chart-named-head">
          <h2>Sold by name, not by rim</h2>
          <p>No rim size is published for these. The lid is listed for the cup by name.</p>
        </div>
        {BY_NAME.map((set) => (
          <section key={set.title} className="chart-set">
            <h3>{set.title}</h3>
            <div>
              {set.pairs.map((p) => (
                <div key={p.cups.join() + p.lids.join()} className="chart-pair">
                  <ul>{p.cups.map((id) => one(id))}</ul>
                  <ul>{p.lids.map((id, i) => one(id, i === 0 ? p.note : undefined))}</ul>
                </div>
              ))}
            </div>
          </section>
        ))}
        <section className="chart-set">
          <h3>No lid listed</h3>
          <div>
            <ul className="chart-none">{NO_LID.map((id) => one(id))}</ul>
          </div>
        </section>
        <p className="chart-end">
          Not here? <Link to={`${BASE}/items`}>Search all the items</Link> or call <a href={CONTACT.tel}>{CONTACT.phone}</a>.
        </p>
      </div>
    </div>
  );
}
