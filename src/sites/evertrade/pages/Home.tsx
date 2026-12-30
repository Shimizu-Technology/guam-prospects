import { Fragment, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { Beam, CupStack, LidInJaws, LidTop } from "../Caliper";
import { count, covers, fitNote, listedFor, reach, RIMS, rimOf, tally, thing, type Lid, type Rim } from "../fit";
import { GlassBench } from "../GlassBench";
import { BASE, codeOf, CONTACT, GROUPS, item, ITEMS, packOf, useAsk } from "../lib";
import { FindBox, Row, Stops, Tap, Tight } from "../parts";
import { useAddress } from "../useAddress";
import { useCaliper } from "../useCaliper";
import { usePhone } from "../usePhone";
import { cupNamed, fitQuestion, GENERIC, pairSubject, versionOf } from "../pairs";

/** The first lid listed for a cup, or the first at its rim. */
const firstLid = (rim: Rim, cup: number) => Math.max(0, rim.lids.findIndex((one) => covers(one, rim.cups[cup]!)));

const matched = (rim: Rim) => (
  <>
    <span>{rim.mm} mm:</span> <span>{count(rim)}</span>
  </>
);
const lidLines = (lid: Lid, rim: Rim) => (
  <>
    <span>{lid.name}</span> <b>{codeOf(lid.id)}</b> <small>{lid.noRim ? "Rim not listed, so ask" : <Tight>{fitNote(lid, rim)}</Tight>}</small>
  </>
);
/** The answer keeps the room of the longest one, so the page under it holds still from size to size. */
const EVERY_LID = RIMS.flatMap((rim) => rim.lids.map((lid) => [lid, rim] as const));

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
  const phone = usePhone();
  /** On a phone the cups and lids wait behind a button. A link to one of them opens it. */
  const [open, setOpen] = useState(() => ["fits", "cup", "lid"].some((name) => params.has(name)));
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
  const before = useRef<{ mm: number; cupAt: number | null; lidAt: number } | null>(null);
  const { parts, hold, back } = useCaliper({
    rim: rim.mm,
    arrive: !params.has("rim"),
    onRim: (next) => {
      const was = (before.current ??= { mm: rim.mm, cupAt, lidAt });
      // Back at the size it started from, the cup and lid picked there are picked again.
      const home = next === was.mm;
      setMm(next);
      setCupAt(home ? was.cupAt : null);
      setLidAt(home ? was.lidAt : 0);
    },
    // The address waits until the slide is let go.
    onDrop: (at) => {
      if (before.current && before.current.mm !== at) write({ rim: String(at), cup: null, lid: null });
      before.current = null;
    },
    // The browser took the touch over, so nothing was chosen.
    onCancel: () => {
      const was = before.current ?? { mm: rim.mm, cupAt, lidAt };
      before.current = null;
      setMm(was.mm);
      setCupAt(was.cupAt);
      setLidAt(was.lidAt);
      back(was.mm);
    },
  });
  function toggle() {
    setOpen(!open);
    write({ fits: open ? null : "1" });
  }

  /** The cup no lid at this rim is listed for. */
  const past = rim.cups.find((one) => !rim.lids.some((each) => covers(each, one)));
  const yes = rim.lids.filter(sure);
  const maybe = rim.lids.filter((one) => !sure(one));
  const about = (l: Lid) => pairSubject(l.ids, l.noRim ? undefined : `${rim.mm} mm`, cup ? fitQuestion(l.id, cupNamed(cup.ids, `${rim.kind === "paper" ? "paper" : "clear"} ${thing(rim)}`), sure(l)) : undefined);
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
      subject={about(l)}
      chosen={lid === l}
      onChoose={() => pickLid(rim.lids.indexOf(l))}
    />
  );

  const stops = <Stops label="Rim size, mm" className={phone ? "rims on-brick" : "rims"} name="rim" options={RIMS.map((r) => ({ value: r.mm, text: String(r.mm) }))} value={rim.mm} onChange={pick} />;

  return (
    <section className="bench">
      <div className="wide bench-top">
        <div className="bench-say">
          <h1>
            Does the <span>lid fit?</span>
          </h1>
          <p className="bench-who">Evertrade supplies Guam's restaurants and hotels.</p>
          <p>
            Drag the striped jaw or <Tap /> a size.
          </p>
          {!phone && stops}
        </div>
        <LidInJaws rim={rim} kind={lid.kind} unsure={!sure(lid)} parts={parts} hold={hold} />
      </div>
      <div className="beam">
        <div className="wide">
          <Beam parts={parts} hold={hold} />
        </div>
      </div>
      <div className="answer">
        {phone && (
          <div className="wide match">
            {stops}
            <div className="match-hold match-title">
              <h2 aria-live="polite">{matched(rim)}</h2>
              <div aria-hidden="true">
                {RIMS.map((one) => (
                  <p key={one.mm}>{matched(one)}</p>
                ))}
              </div>
            </div>
            <div className="match-lid">
              <div className="match-hold">
                <p>{lidLines(lid, rim)}</p>
                <div aria-hidden="true">{EVERY_LID.map(([one, at]) => <p key={at.mm + one.name}>{lidLines(one, at)}</p>)}</div>
              </div>
              <button type="button" className="row-ask" onClick={() => ask(about(lid))} aria-label={`Ask about ${lid.name}, ${codeOf(lid.id)}`}>
                Ask
              </button>
            </div>
            <button type="button" className="match-more" aria-expanded={open} aria-controls="fits" onClick={toggle}>
              {open ? "Hide" : "Show"} {rim.lids.every((one) => one.noRim) ? "the cup and the lid" : `compatible ${rim.kind === "tub" ? "containers" : "cups"} and lids`}
            </button>
          </div>
        )}
        <div className="wide answer-grid" id="fits" hidden={phone && !open} style={{ ["--rim" as string]: rim.mm }}>
          <CupStack rim={rim} chosen={cupAt} onChoose={(i) => many && pickCup(i)} />
          <div className="answer-lists">
            <div className="answer-head">
              {!phone && (
                <h2 aria-live="polite">
                  <span>{rim.mm} mm:</span> <span>{tally(rim).split(", ")[0]},</span> <span>{tally(rim).split(", ")[1]}</span>
                </h2>
              )}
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
                {maybe.length > 0 && (
                  <>
                    <h3>{cup && !yes.length ? <Tight>{`No lid listed for ${cup.size}`}</Tight> : cup ? <Tight>{`Not listed for the ${cup.size}`}</Tight> : "Lid to ask about"}</h3>
                    {cup && <p className="cue">{`Same ${rim.mm} mm rim. Ask to be sure.`}</p>}
                    <ul className="rows">{maybe.map(lidRow)}</ul>
                  </>
                )}
              </div>
            </div>
            <p className="answer-foot">
              <Link to={`${BASE}/lids?set=${rim.mm}`}>See {rim.mm} mm on the cup and lid chart</Link>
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
      <Finder />
      <section className="noon noon-short">
        <div className="wide">
          <h2>Order before noon, get it the same day</h2>
          <div>
            <p>Orders after 12 PM are delivered the next day. After noon on Saturday, ask which day.</p>
            <p className="noon-links">
              <a className="button" href={CONTACT.tel}>
                Call {CONTACT.phone}
              </a>
              <Link to={`${BASE}/contact#hours`}>See the hours</Link>
            </p>
          </div>
        </div>
      </section>
      <GlassBench />
      <section className="corner">
        <div className="wide corner-grid">
          <h2>Bags, boxes and pans, measured the same way</h2>
          <ul className="corner-links">
            {[
              ["bags", "Trash bags", "4 to 55 gallons"],
              ["boxes", "Takeout boxes", "5″ to 9″"],
              ["dishers", "Dishers", "#6 to #30"],
              ["boards", "Cutting boards", "12\u00a0×\u00a018″ to 18\u00a0×\u00a024″"],
              ["pans", "Steam table and foil pans", "Full down to 1/9"],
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
      </section>
    </>
  );
}
