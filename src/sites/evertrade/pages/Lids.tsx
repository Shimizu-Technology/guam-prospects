import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router";
import { CupFamily, LidTop } from "../Caliper";
import { ASK_WHICH, BY_NAME, fitNote, LID_NOTE, NO_LID, RIMS, thing } from "../fit";
import { BASE, codeOf, CONTACT, item, packOf, SOURCE, subjectOf, useAsk, type Subject } from "../lib";
import { Tight } from "../parts";
import { GENERIC, pairSubject, versionOf } from "../pairs";
import { useHere } from "../useHere";

/** The case pack, short enough for a column on the wall print: "1,000/cs". The sleeve count stays on the page. */
const shortPack = (id: number) => (packOf(item(id)) || "Ask").replace(/ per case$/, "/cs").replace(/ \(.*\)$/, "").replace(/ packs of /, " × ");

function Entry({ id, size, name, codes, note, subject }: { id: number; size?: string; name: string; codes: [code: string, version?: string][]; note?: ReactNode; subject: Subject }) {
  const ask = useAsk();
  return (
    <li>
      <button type="button" className="entry" onClick={() => ask(subject)}>
        <span className="entry-name">
          {size && <b className="keep">{size}</b>} <span>{name}</span>
        </span>
        <span className="entry-code">
          {codes.map(([code, version]) => (
            <span key={code}>
              {code}
              {version && <small> {version}</small>}
            </span>
          ))}
        </span>
        {note && <span className="entry-note">{note}</span>}
        <span className="entry-count" aria-hidden="true">
          {shortPack(id)}
        </span>
        <span className="entry-ask">Ask</span>
      </button>
    </li>
  );
}

const pack = (id: number) => <span className="pack">{packOf(item(id)) || "Ask about the case pack"}</span>;

/** How many it comes by, then what the list says about its fit. The wall print keeps only the fit. */
const lidNote = (id: number, fit?: string) => (
  <>
    {pack(id)}
    {fit && (
      <>
        <span className="pack"> · </span>
        <span className="fit">
          <Tight>{fit}</Tight>
        </span>
      </>
    )}
  </>
);
const cupEntry = (id: number, question?: string) => {
  const it = item(id);
  return <Entry key={id} id={id} size={it.size} name={it.title} codes={[[codeOf(id)]]} note={lidNote(id, LID_NOTE[id])} subject={{ ...subjectOf(it), ...(question && { question }) }} />;
};
const lidEntry = (id: number, note?: string) => {
  const it = item(id);
  return <Entry key={id} id={id} name={it.title} codes={[[codeOf(id)]]} note={lidNote(id, note)} subject={subjectOf(it)} />;
};

/** The parts of the chart that aren't sorted by rim. */
const MORE: [id: string, name: string][] = [...BY_NAME.map((set) => [set.id, set.short] as [string, string]), ["ask", "Ask which lid"], ["none", "No lid listed"]];

const PARTS = [...RIMS.map((rim) => `set-${rim.mm}`), ...MORE.map(([id]) => `set-${id}`)];
const show = (id: string) => document.getElementById(id === "all" ? PARTS[0]! : `set-${id}`)?.scrollIntoView();
/** On a phone the part picked takes the place of the last one, so the page moves only when its first lines would be out of sight. */
function bring(id: string) {
  const bar = document.querySelector(".chart-pick");
  const part = document.getElementById(id === "all" ? PARTS[0]! : `set-${id}`);
  if (!part || !bar?.getClientRects().length) return show(id);
  const top = part.getBoundingClientRect().top;
  const under = bar.getBoundingClientRect().bottom;
  if (top < under - 1 || top > window.innerHeight * 0.6) window.scrollBy({ top: top - under - 12, behavior: "instant" });
}

/** How long the row of lids stays put after a tap, so a second tap finds its lid where it was. The same time as in `oneTap`. */
const SETTLE = 600;

export function Lids() {
  const [params, setParams] = useSearchParams();
  const wanted = params.get("set") ?? "";
  const set = wanted === "all" || MORE.some(([id]) => id === wanted) || RIMS.some((r) => String(r.mm) === wanted) ? wanted : "98";

  // A link to one part goes to it. Back is already where the page was left.
  const { key } = useLocation();
  const cameBack = useNavigationType() === "POP" && key !== "default";
  useEffect(() => {
    if (wanted && !cameBack) bring(wanted);
    // Only on arrival: picking a part here scrolls by itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Goes to the part picked. A phone shows only that part. Each one is a step Back can return from. */
  function pick(id: string, wait = false) {
    setOthers(false);
    window.clearTimeout(settling.current);
    const again = id === set;
    if (wait) settling.current = window.setTimeout(bring, SETTLE, id);
    else if (again) bring(id);
    else goTo.current = id;
    if (!again) setParams({ set: id }, { preventScrollReset: true });
  }
  // A phone keeps the parts with no rim size behind one button beside the rims.
  const [others, setOthers] = useState(false);
  const other = set === "all" ? "Whole chart" : MORE.find(([id]) => id === set)?.[1];
  const goTo = useRef("");
  const settling = useRef(0);
  useEffect(() => () => window.clearTimeout(settling.current), []);
  // Scrolls once the picked part is on the page.
  useLayoutEffect(() => {
    if (goTo.current) bring(goTo.current);
    goTo.current = "";
  }, [set]);
  const away = (...ids: string[]) => (set === "all" || ids.includes(set) ? undefined : "");

  const here = useHere(PARTS, `set-${set}`);
  // The bar takes on the rim sizes once the row of lids has scrolled away.
  const rims = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setPast(!entry!.isIntersecting && entry!.boundingClientRect.top < 0));
    watch.observe(rims.current!);
    return () => watch.disconnect();
  }, []);
  const print = (
    <button type="button" className="button" onClick={() => window.print()}>
      Print it for the wall
    </button>
  );

  return (
    <div className="chart" data-all={set === "all" ? "" : undefined}>
      <div className="wide chart-head">
        <h1>Cup and lid chart</h1>
        <div>
          <p className="chart-from">From {SOURCE}</p>
          <p className="chart-how">Every pair here is one that list gives. Where it isn't clear, the chart says to ask.</p>
          {print}
        </div>
      </div>

      {/* On a phone the sizes stay at the top while the codes under them change. */}
      <nav className="chart-pick" aria-label="Rim size, mm">
        <div className="chart-pick-row">
          {RIMS.map((r) => (
            <button key={r.mm} type="button" aria-pressed={set === String(r.mm)} aria-label={`${r.mm} millimeter rim`} onClick={() => pick(String(r.mm))}>
              {r.mm}
            </button>
          ))}
          <button type="button" className="chart-pick-other" aria-pressed={other !== undefined} aria-expanded={others} aria-controls="other-cups" onClick={() => setOthers(!others)}>
            Other
          </button>
        </div>
        <div id="other-cups" className="chart-pick-more" hidden={!others}>
          {MORE.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={set === id} onClick={() => pick(id)}>
              {name}
            </button>
          ))}
          <button type="button" aria-pressed={set === "all"} onClick={() => pick("all")}>
            Whole chart
          </button>
        </div>
      </nav>
      <nav className="lineup" aria-label="Cups by rim size">
        <div className="wide lineup-rims" ref={rims}>
          {RIMS.map((r) => (
            <button key={r.mm} type="button" aria-pressed={set === String(r.mm)} onClick={(e) => pick(String(r.mm), e.detail > 0)} style={{ flexGrow: r.mm, ["--rim" as string]: r.mm }} aria-label={r.lids[0]!.noRim ? `Rim not listed ${r.mm} millimeter cup` : `${r.mm} millimeter rim`}>
              <svg viewBox={`0 0 ${r.mm} ${r.mm}`} aria-hidden="true" data-unsure={r.lids[0]!.noRim ? "" : undefined}>
                <g transform={`translate(${r.mm / 2} ${r.mm / 2}) scale(${r.mm / 100})`}>
                  <LidTop kind={r.lids[0]!.kind} />
                </g>
              </svg>
              {r.lids[0]!.noRim && <small>Rim not listed </small>}
              <span>{r.mm}</span>
            </button>
          ))}
        </div>
      </nav>
      <nav className="jump chart-bar" aria-label="Parts of this chart" data-past={past ? "" : undefined}>
        <div className="wide">
          <span className="chart-bar-rims">
            {RIMS.map((r) => (
              <button key={r.mm} type="button" aria-label={`${r.mm} millimeter rim`} aria-current={here === `set-${r.mm}` ? "true" : undefined} onClick={() => pick(String(r.mm))}>
                {r.mm}
              </button>
            ))}
            <span>mm</span>
          </span>
          {MORE.map(([id, name]) => (
            <button key={id} type="button" aria-current={past && here === `set-${id}` ? "true" : undefined} onClick={(e) => pick(id, !past && e.detail > 0)}>
              {name.split(/ (?=cups|listed)/)[0]}
              {/ (?:cups|listed)$/.test(name) && <span className={id === "none" ? "none" : undefined}>&nbsp;{/\w+$/.exec(name)![0]}</span>}
            </button>
          ))}
        </div>
      </nav>

      <div className="wide chart-rims">
        {RIMS.map((r) => (
          <section key={r.mm} className="chart-rim" id={`set-${r.mm}`} data-away={away(String(r.mm))} aria-labelledby={`rim-${r.mm}`}>
            <div className="chart-dial">
              <CupFamily rim={r} />
              <h2 id={`rim-${r.mm}`}>
                {r.mm} <small>mm</small>
              </h2>
              <p>
                {r.what}
                {r.kind === "paper" && <small>{GENERIC}</small>}
              </p>
            </div>
            <div>
              <h3>{thing(r) === "cup" ? (r.cups.length > 1 ? "Cups" : "Cup") : "Containers"}</h3>
              <ul className="entries-rim">
                {r.cups.map((c) => (
                  <Entry key={c.size} id={c.id} size={c.size} name={c.name} codes={c.ids.map((id) => [codeOf(id), c.ids.length > 1 ? versionOf(id) : undefined])} note={pack(c.id)} subject={pairSubject(c.ids, `${r.mm} mm`)} />
                ))}
              </ul>
            </div>
            <div>
              <h3>{r.lids.length > 1 ? "Lids" : r.lids[0]!.noRim ? "Lid to ask about" : "Lid"}</h3>
              <ul>
                {r.lids.map((l) => (
                  <Entry key={l.name} id={l.id} name={l.name} codes={[[codeOf(l.id)]]} note={lidNote(l.id, fitNote(l, r))} subject={pairSubject(l.ids, l.noRim ? undefined : `${r.mm} mm`)} />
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
            <b>90 mm</b> is the paper cup, 12 to 24 oz. <b>92 mm</b> is the clear plastic cup, 9 and 12 oz. Two millimeters is hard to see in a stack, so go by the code.
          </p>
        </div>
      </section>

      <div className="wide chart-named">
        <div className="chart-named-head" data-away={away(...BY_NAME.map((group) => group.id))}>
          <h2>Sold by name, not by rim</h2>
          <p>No rim size is published for these. The lid is listed for the cup by name.</p>
        </div>
        {BY_NAME.map((group) => (
          <section key={group.id} className="chart-set" id={`set-${group.id}`} data-away={away(group.id)}>
            <h3>{group.title}</h3>
            <div>
              {group.pairs.map((p) => (
                <div key={p.cups.join()} className="chart-pair">
                  <ul>{p.cups.map((id) => cupEntry(id))}</ul>
                  <ul>{p.lids.map((id) => lidEntry(id, p.note))}</ul>
                </div>
              ))}
            </div>
          </section>
        ))}
        <div className="chart-named-head" data-away={away("ask", "none")}>
          <h2>Ask before you order</h2>
          <p>For these the list isn't clear, or gives no lid.</p>
        </div>
        <section className="chart-set" id="set-ask" data-away={away("ask")}>
          <h3>Size matches, code doesn't</h3>
          <div>
            {ASK_WHICH.map((p) => (
              <div key={p.cups.join()} className="chart-pair" data-ask="">
                <p>Ask which lid.</p>
                <ul>{p.cups.map((id) => cupEntry(id, `Which lid fits ${codeOf(id)}? What does each cost?`))}</ul>
                <ul>{p.lids.map((id) => lidEntry(id, LID_NOTE[id]))}</ul>
              </div>
            ))}
          </div>
        </section>
        <section className="chart-set" id="set-none" data-away={away("none")}>
          <h3>No lid listed</h3>
          <ul className="chart-none">{NO_LID.map((id) => cupEntry(id, "Is there a lid for this?"))}</ul>
        </section>
        <div className="chart-print">{print}</div>
        <p className="chart-end">
          Not here? <Link to={`${BASE}/items`}>Search all the items</Link> or call <a href={CONTACT.tel}>{CONTACT.phone}</a>.
        </p>
      </div>
    </div>
  );
}
