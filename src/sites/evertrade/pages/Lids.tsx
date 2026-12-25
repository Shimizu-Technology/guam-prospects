import { LidTop } from "../Caliper";
import { BY_NAME, listedFor, NO_LID, RIMS } from "../fit";
import { BASE, codeOf, codeText, CONTACT, item, subjectOf, useAsk, type Subject } from "../lib";
import { pairSubject } from "../pairs";
import { Link } from "react-router";

function Entry({ size, name, code, pack, note, subject }: { size?: string; name: string; code: string; pack?: string; note?: string; subject: Subject }) {
  const ask = useAsk();
  return (
    <li>
      <button type="button" className="entry" onClick={() => ask(subject)}>
        <span className="entry-name">
          {size && <b>{size}</b>} {name}
        </span>
        <span className="entry-code">{code}</span>
        <span className="entry-pack">
          {pack}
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

      <div className="wide chart-rims">
        {RIMS.map((r) => (
          <section key={r.mm} className="chart-rim" aria-labelledby={`rim-${r.mm}`}>
            <div className="chart-dial">
              <svg viewBox={`-2 -2 ${r.mm + 4} ${r.mm + 4}`} style={{ width: `calc(var(--dial) * ${(r.mm + 4) / 111})` }} aria-hidden="true">
                <g transform={`translate(${r.mm / 2} ${r.mm / 2}) scale(${r.mm / 100})`}>
                  <LidTop kind={r.lids[0]!.kind} />
                </g>
              </svg>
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
                  <Entry key={l.name} name={l.name} code={codeOf(l.id)} pack={item(l.id).pack} note={l.note ?? `For ${listedFor(l)}`} subject={pairSubject(l.ids, `${r.mm} mm`)} />
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>

      <section className="chart-close">
        <div className="wide">
          <h2>90 and 92 are not the same lid</h2>
          <svg className="near" viewBox="-4 -4 122 58" role="img" aria-label="A 90 millimeter rim and a 92 millimeter rim drawn from the same corner, two millimeters apart">
            <clipPath id="near-cut">
              <rect x="-4" y="-4" width="122" height="52" />
            </clipPath>
            <g clipPath="url(#near-cut)">
              <circle cx="46" cy="46" r="46" className="near-b" />
              <circle cx="45" cy="47" r="45" className="near-a" />
            </g>
            <path className="near-dim" d="M90 20V52M92 20V52M80 52H90M92 52H102" />
            <text x="104" y="53.4">
              2 mm
            </text>
          </svg>
          <p>
            <b>90 mm</b> is the paper hot cup, 12 to 24 oz. <b>92 mm</b> is the clear cold cup, 9 and 12 oz. In a stack they look alike, so read the code on the sleeve.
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
