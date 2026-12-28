import { Fragment, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Beam, CupStack, LidInJaws, LidTop } from "../Caliper";
import { covers, fitNote, listedFor, reach, RIMS, rimOf, tally, thing, type Lid, type Rim } from "../fit";
import { GlassBench } from "../GlassBench";
import { BASE, codeOf, CONTACT, GROUPS, item, ITEMS, packOf, useAsk } from "../lib";
import { BagNest } from "../Nest";
import { FindBox, HoursScale, Row, Stops, Tap, Tight } from "../parts";
import { useAddress } from "../useAddress";
import { cupNamed, fitQuestion, GENERIC, pairSubject, versionOf } from "../pairs";

/** The first lid listed for a cup, or the first at its rim. */
const firstLid = (rim: Rim, cup: number) => Math.max(0, rim.lids.findIndex((one) => covers(one, rim.cups[cup]!)));

function Bench() {
  const [params] = useSearchParams();
  const write = useAddress();
  const ask = useAsk();
  const [mm, setMm] = useState(() => Number(params.get("rim")));
  const rim = rimOf(mm);
  const [cupAt, setCupAt] = useState<number | null>(() => {
    const at = rim.cups.findIndex((one) => codeOf(one.id) === params.get("cup"));
    return at < 0 || rim.cups.length < 2 ? null : at;
  });
  const [lidAt, setLidAt] = useState(() => {
    const at = rim.lids.findIndex((one) => codeOf(one.id) === params.get("lid"));
    return at >= 0 ? at : cupAt === null ? 0 : firstLid(rim, cupAt);
  });
  const [live, setLive] = useState<number | null>(null);
  const cup = cupAt === null ? null : (rim.cups[cupAt] ?? null);
  const many = rim.cups.length > 1;
  const lid = (rim.lids[lidAt] ?? rim.lids[0])!;
  /** Only what the list says itself: the lid gives this rim, and its ounces cover the cup that's picked. */
  const sure = (one: Lid) => !one.noRim && (cup === null || covers(one, cup));

  function pick(next: number) {
    if (next === rim.mm) return;
    setMm(next);
    setCupAt(null);
    setLidAt(0);
    write({ rim: String(next), cup: null, lid: null });
  }
  function pickCup(index: number) {
    const next = cupAt === index ? null : index;
    setCupAt(next);
    // The drawing follows to a lid that's listed for this cup, if there is one.
    const at = next !== null && !covers(lid, rim.cups[next]!) ? firstLid(rim, next) : lidAt;
    setLidAt(at);
    write({ rim: String(rim.mm), cup: next === null ? null : codeOf(rim.cups[next]!.id), lid: codeOf(rim.lids[at]!.id) });
  }
  function pickLid(at: number) {
    setLidAt(at);
    write({ rim: String(rim.mm), lid: codeOf(rim.lids[at]!.id) });
  }
  /** What was picked when the slide was taken hold of. */
  const before = useRef({ mm: rim.mm, cupAt, lidAt });
  function slide(to: number) {
    if (live === null) before.current = { mm: rim.mm, cupAt, lidAt };
    const at = Math.min(109, Math.max(77, to));
    setLive(at);
    pick(RIMS.reduce((a, b) => (Math.abs(b.mm - at) < Math.abs(a.mm - at) ? b : a)).mm);
  }

  /** The browser took the touch over, so nothing was chosen. */
  function putBack() {
    const { mm: rimWas, cupAt: cupWas, lidAt: lidWas } = before.current;
    const was = rimOf(rimWas);
    setLive(null);
    setMm(rimWas);
    setCupAt(cupWas);
    setLidAt(lidWas);
    write({ rim: String(rimWas), cup: cupWas === null ? null : codeOf(was.cups[cupWas]!.id), lid: codeOf(was.lids[lidWas]!.id) });
  }

  /** The cup no lid at this rim is listed for. */
  const past = rim.cups.find((one) => !rim.lids.some((each) => covers(each, one)));
  const yes = rim.lids.filter(sure);
  const open = rim.lids.filter((one) => !sure(one));
  const lidRow = (l: Lid) => (
    <Row
      key={l.name}
      name={l.name}
      art={
        <svg className="row-lid" viewBox="-52 -52 104 104" aria-hidden="true">
          <LidTop kind={l.kind} />
        </svg>
      }
      code={codeOf(l.id)}
      note={<Tight>{`${packOf(item(l.id))} · ${cup && !l.note && !l.noRim ? `For ${listedFor(l)}` : fitNote(l, rim)}`}</Tight>}
      open={!sure(l)}
      subject={pairSubject(l.ids, l.noRim ? undefined : `${rim.mm} mm`, cup ? fitQuestion(l.id, cupNamed(cup.ids, `${rim.kind === "paper" ? "paper" : "clear"} ${thing(rim)}`), sure(l)) : undefined)}
      chosen={lid === l}
      onChoose={() => pickLid(rim.lids.indexOf(l))}
    />
  );

  return (
    <section className="bench" data-sliding={live === null ? undefined : ""}>
      <div className="wide bench-top">
        <div className="bench-say">
          <h1>
            Does the <span>lid fit?</span>
          </h1>
          <p>
            Evertrade supplies Guam's restaurants and hotels. Drag the striped jaw or <Tap /> a size.
          </p>
          <Stops label="Rim size, mm" className="rims" name="rim" options={RIMS.map((r) => ({ value: r.mm, text: String(r.mm) }))} value={rim.mm} onChange={pick} />
        </div>
        <LidInJaws rim={rim} kind={lid.kind} code={codeOf(lid.id)} stamp={!lid.noRim} unsure={!sure(lid)} live={live} onMove={slide} onDrop={() => setLive(null)} onCancel={putBack} />
      </div>
      <div className="beam">
        <div className="wide">
          <Beam mm={rim.mm} live={live} onMove={slide} onDrop={() => setLive(null)} onCancel={putBack} />
        </div>
      </div>
      <div className="answer">
        <div className="wide answer-grid" style={{ ["--rim" as string]: rim.mm }}>
          <CupStack rim={rim} chosen={cupAt} onChoose={(i) => many && pickCup(i)} />
          <div className="answer-lists">
            <div className="answer-head">
              <h2 aria-live="polite">
                <span>{rim.mm} mm:</span> <span>{tally(rim).split(", ")[0]},</span> <span>{tally(rim).split(", ")[1]}</span>
              </h2>
              {reach(rim) && (
                <p className="how-far">
                  {reach(rim)!
                    .split(/(?<=\.) /)
                    .map((said, i) => (
                      <Fragment key={said}>
                        {i > 0 && " "}
                        {said.startsWith("Ask about") && past ? (
                          <button type="button" className="how-ask" onClick={() => ask(pairSubject(lid.ids, `${rim.mm} mm`, fitQuestion(lid.id, cupNamed(past.ids, `${rim.kind === "paper" ? "paper" : "clear"} ${thing(rim)}`), false)))}>
                            <Tight>{said.replace(/\.$/, "")}</Tight>
                          </button>
                        ) : (
                          <span>
                            <Tight>{said}</Tight>
                          </span>
                        )}
                      </Fragment>
                    ))}
                </p>
              )}
            </div>
            <div className="answer-cols">
              <div className="answer-cups">
                <h3>{rim.what}</h3>
                {(many || rim.kind === "paper") && (
                  <p className="cue">
                    {many && <><Tap up /> one to check lids. </>}
                    {rim.kind === "paper" && GENERIC}
                  </p>
                )}
                <ul className="rows">
                  {rim.cups.map((c, i) => (
                    <Row
                      key={c.size}
                      size={c.size}
                      code={c.ids.map((id) => (
                        <span key={id}>
                          <span className="keep">{codeOf(id)}</span>
                          {c.ids.length > 1 && <small> {versionOf(id)}</small>}
                        </span>
                      ))}
                      pack={packOf(item(c.id))}
                      note={cup === null && !lid.noRim && !covers(lid, c) ? "Ask about fit" : undefined}
                      subject={pairSubject(c.ids, `${rim.mm} mm`)}
                      chosen={cupAt === i}
                      onChoose={many ? () => pickCup(i) : undefined}
                    />
                  ))}
                </ul>
              </div>
              <div className="answer-lids">
                {yes.length > 0 && (
                  <>
                    <h3>{cup ? <Tight>{`Listed for the ${cup.size}`}</Tight> : yes.length === 1 ? "The lid" : "Lids"}</h3>
                    <ul className="rows">{yes.map(lidRow)}</ul>
                  </>
                )}
                {open.length > 0 && (
                  <>
                    <h3>{cup && !yes.length ? <Tight>{`No lid listed for ${cup.size}`}</Tight> : cup ? <Tight>{`Not listed for the ${cup.size}`}</Tight> : "Lid to ask about"}</h3>
                    {cup && <p className="cue">{`Same ${rim.mm} mm rim. Ask to be sure.`}</p>}
                    <ul className="rows">{open.map(lidRow)}</ul>
                  </>
                )}
              </div>
            </div>
            <p className="answer-foot">
              <Link to={`${BASE}/lids?set=${rim.mm}`}>See every cup and lid on one chart</Link>
              <small>Rims are drawn to scale. Cup heights are worked out from the ounces.</small>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Finder() {
  const go = useNavigate();
  const [text, setText] = useState("");
  // The whole hint has to fit beside the button on the smallest phones.
  const [small] = useState(() => window.matchMedia("(max-width: 374px)").matches);
  const look = () => void go(`${BASE}/items${text.trim() ? `?q=${encodeURIComponent(text.trim())}` : ""}`);
  function submit(e: FormEvent) {
    e.preventDefault();
    look();
  }
  return (
    <section className="finder">
      <div className="wide finder-grid">
        <div>
          <h2>{ITEMS.length} items, by size, name or code</h2>
          <form onSubmit={submit} role="search" className="find">
            <FindBox id="home-find" label="What do you need?" value={text} onChange={setText} onEnter={look} placeholder={small ? "9x9 box, 5112" : "9x9 bagasse, 5112, tongs"}>
              <button type="submit">Find it</button>
            </FindBox>
          </form>
          <h3 className="finder-by">Or by brand</h3>
          <ul className="finder-names">
            {["Libbey", "Cambro", "Karat", "3M", "Dart", "Prestige", "El Dorado", "Spring Grove", "Wetnap"].map((b) => (
              <li key={b}>
                <Link to={`${BASE}/items?q=${encodeURIComponent(b)}`}>{b}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <ul className="finder-groups">
            {GROUPS.map((g) => (
              <li key={g.id}>
                <Link to={`${BASE}/items?in=${g.id}`}>
                  {g.name}
                  <span>{g.count}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link className="finder-all" to={`${BASE}/items`}>
            See all {GROUPS.length} kinds
          </Link>
        </div>
      </div>
    </section>
  );
}

export function Home() {
  return (
    <>
      <Bench />
      <section className="noon">
        <div className="wide">
          <div className="noon-say">
            <h2>Order before noon, get it the same day</h2>
            <p>Orders after 12 PM are delivered the next day. After noon on Saturday, ask which day.</p>
            <a className="button" href={CONTACT.tel}>
              Call {CONTACT.phone}
            </a>
          </div>
          <HoursScale />
        </div>
      </section>
      <GlassBench />
      <section className="corner">
        <div className="wide corner-grid">
          <div className="corner-say">
            <h2>Bags, boxes and pans, measured the same way</h2>
            <p>Everything starts from the same corner, so you can see what's bigger and by how much.</p>
            <ul className="corner-links">
              {[
                ["bags", "Trash bags", "4 to 55 gallons"],
                ["boxes", "Hinged takeout boxes", "5″ to 9″"],
                ["pans", "Steam table and foil pans", "Full down to 1/9"],
                ["dishers", "Dishers", "#6 to #30"],
                ["boards", "Cutting boards", "12\u00a0×\u00a018″ to 18\u00a0×\u00a024″"],
              ].map(([to, name, span]) => (
                <li key={to}>
                  <Link to={`${BASE}/sizes#${to}`}>
                    <b>{name}</b>
                    <span>{span}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <figure className="nest-fig">
            <BagNest value="33 gal" to={(key) => `${BASE}/sizes?gal=${/\d+/.exec(key)![0]}#bags`} />
            <figcaption className="fine">Trash bags, lying flat. The list gives no unit, so they're drawn as inches. <Tap up /> one for its codes.</figcaption>
          </figure>
        </div>
      </section>
      <Finder />
    </>
  );
}
