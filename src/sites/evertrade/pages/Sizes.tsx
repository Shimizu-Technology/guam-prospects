import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { bagGap, codeOf, item, ITEMS, packOf, subjectOf, useAsk, variantOf, type Item } from "../lib";
import { BagNest, BoardNest, BoxNest } from "../Nest";
import { Code, ItemRow, Row, Stops, Tap } from "../parts";
import { useAddress } from "../useAddress";
import { useHere } from "../useHere";

/* ---------- Trash bags ---------- */

const GALLONS = ["4–5 gal", "7–10 gal", "12–16 gal", "33 gal", "45 gal", "55 gal"];

/** A link can open a section at one size: ?gal=55#bags. */
const asked = (options: string[], start: string | null) => options.find((o) => start && o.startsWith(start) && !/\d/.test(o.charAt(start.length)));

/** A choice that stays in the address, so Back brings it back. */
function useKept(name: string, options: string[], first: string): [string, (next: string) => void] {
  const [params] = useSearchParams();
  const write = useAddress();
  const [value, setValue] = useState(() => asked(options, params.get(name)) ?? first);
  return [
    value,
    (next) => {
      setValue(next);
      write({ [name]: /^\d+/.exec(next)?.[0] ?? next });
    },
  ];
}

function Bags() {
  const [gal, setGal] = useKept("gal", GALLONS, "33 gal");
  const bags = ITEMS.filter((i) => i.group === "bags" && i.size === gal);
  return (
    <section id="bags" className="measure narrow" data-ground="white">
      <div className="wide measure-grid">
        <div className="measure-say">
          <h2>Trash bags</h2>
          <Stops label="Gallons" className="thirds" name="gal" options={GALLONS.map((g) => ({ value: g, text: g.replace(" gal", "") }))} value={gal} onChange={setGal} />
        </div>
        <figure className="nest-fig">
          {gal === "4–5 gal" && <p className="nest-say">The list gives no measurements for 4–5 gal bags, so none of these is filled in.</p>}
          <BagNest value={gal} onChange={setGal} />
          <figcaption className="fine">Bags are drawn lying flat. The list gives their sizes with no unit, so they're drawn as inches.</figcaption>
        </figure>
        <div className="measure-list">
          <h3>{gal}</h3>
          <ul className="rows">
            {bags.map((b) => {
              const film = /[\d.]+ mi[cl]$/.exec(b.title)?.[0];
              const kind = b.title.replace("Trash bag, ", "").replace(`, ${film}`, "");
              return (
                <Row
                  key={b.id}
                  size={b.detail ?? "–"}
                  name={`${kind.charAt(0).toUpperCase() + kind.slice(1)}${film ? `, ${film}` : ""}`}
                  detail={b.detail ? undefined : { text: bagGap(b), always: true }}
                  code={<Code>{codeOf(b.id)}</Code>}
                  pack={packOf(b)}
                  subject={subjectOf(b)}
                />
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------- Hinged boxes ---------- */

const INCHES = ["5″", "6″", "7″", "8″", "9″"];
const MATERIALS: [string, RegExp][] = [
  ["Compostable bagasse", /bagasse/],
  ["Plastic", /plastic/],
  ["Styrofoam", /styrofoam/],
];

function Boxes() {
  const [inch, setInch] = useKept("box", INCHES, "9″");
  const hinged = ITEMS.filter((i) => i.title.startsWith("Hinged container") && i.size?.startsWith(inch));
  return (
    <section id="boxes" className="measure" data-ground="slate" data-flip="">
      <div className="wide measure-grid">
        <div className="measure-say">
          <h2>Hinged takeout boxes</h2>
          <Stops label="Inches" name="inch" options={INCHES.map((g) => ({ value: g, text: g }))} value={inch} onChange={setInch} />
        </div>
        <figure className="nest-fig">
          <BoxNest value={inch} onChange={setInch} parts={hinged.some((h) => /3 compartments/.test(h.title)) ? 3 : 1} />
          <figcaption className="fine">{inch === "9″" && "The 9 × 6″ box isn't square, so it isn't drawn. "}Boxes listed with one number are drawn square.</figcaption>
        </figure>
        <div className="measure-list">
          {MATERIALS.map(([name, test]) => {
            const found = hinged.filter((h) => test.test(h.title));
            return (
              <div key={name} className="material">
                <h3>{name}</h3>
                {found.length ? (
                  <ul className="rows">
                    {found.map((h) => (
                      <Row key={h.id} size={h.size} name={`${/(\d compartments?)/.exec(h.title)![1]}${h.title.includes("clear") ? ", clear" : ""}`} code={<Code>{codeOf(h.id)}</Code>} pack={packOf(h)} subject={subjectOf(h)} />
                    ))}
                  </ul>
                ) : (
                  <p className="material-none">None listed at {inch}</p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- Pans ---------- */

const FRACTIONS = [
  { key: "Full", cols: 1, rows: 1 },
  { key: "½", cols: 2, rows: 1 },
  { key: "⅓", cols: 3, rows: 1 },
  { key: "¼", cols: 2, rows: 2 },
  { key: "⅙", cols: 3, rows: 2 },
  { key: "⅑", cols: 3, rows: 3 },
];
const DEPTHS = [
  { text: "2½″", inches: 2.5 },
  { text: "4″", inches: 4 },
  { text: "6″", inches: 6 },
];

/** Aluminum pans by size, shallow to deep. */
const FOIL: [id: string, name: string, items: number[]][] = [
  ["full", "Full size", [235, 89, 91, 95]],
  ["half", "Half size", [86, 87, 90, 92]],
  ["other", "Other sizes", [94, 85, 88]],
];

function Pans() {
  const ask = useAsk();
  const steam = item(406);
  const code = (label: string) => steam.codes!.find(([l]) => l === label)?.[1];
  const about = (label: string, found: string) => ask(variantOf(steam, label, found));
  // A phone opens one size at a time. A wide screen has room for all of them.
  const [foil, setFoil] = useState<string | null>(null);
  const share = (f: (typeof FRACTIONS)[number]) => (
    <>
      <svg viewBox="-1 -1 106 66" aria-hidden="true">
        <rect className="pan-full" width="104" height="64" rx="5" />
        <path className="pan-cut" d={`${Array.from({ length: f.cols - 1 }, (_, i) => `M${(104 / f.cols) * (i + 1)} 0V64`).join("")}${Array.from({ length: f.rows - 1 }, (_, i) => `M0 ${(64 / f.rows) * (i + 1)}H104`).join("")}`} />
        <rect className="pan-part" x="4" y={64 - 64 / f.rows + 4} width={104 / f.cols - 8} height={64 / f.rows - 8} rx="3.5" />
      </svg>
      <span className="pan-share">{f.cols === 1 ? f.key : `1/${f.cols * f.rows}`}</span>
    </>
  );
  function cell(f: (typeof FRACTIONS)[number], d: (typeof DEPTHS)[number]) {
    const label = `${f.key}, ${d.text} deep`;
    const found = code(label);
    if (!found)
      return (
        <span className="pan-none" role="img" aria-label="Not listed">
          –
        </span>
      );
    const holes = code(`${label}, perforated`);
    const w = 104 / f.cols;
    const h = d.inches * 8;
    return (
      <>
        <button type="button" onClick={() => about(label, found)} aria-label={`Ask about ${found}, ${label}`}>
          <svg viewBox={`-1 -1 106 ${h + 3}`} aria-hidden="true">
            <path className="pan-side" d={`M0 1.5H${w}M2.5 1.5L5 ${h - 3}Q5.4 ${h} 8.4 ${h}H${w - 8.4}Q${w - 5.4} ${h} ${w - 5} ${h - 3}L${w - 2.5} 1.5`} />
          </svg>
          {found}
        </button>
        {holes && (
          <button type="button" className="pan-holes" onClick={() => about(`${label}, perforated`, holes)}>
            {holes} <small>perforated</small>
          </button>
        )}
      </>
    );
  }
  return (
    <section id="pans" className="measure pans" data-ground="brick">
      <div className="wide">
        <div className="pans-head">
          <h2>Steam table pans</h2>
          <p>How much of a full pan each one takes, and how deep it sits. <Tap up /> a code to ask.</p>
        </div>
        {/* Wide: sizes across, depths down. */}
        <table className="pan-table">
          <thead>
            <tr>
              <td />
              {FRACTIONS.map((f) => (
                <th key={f.key} scope="col">
                  {share(f)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DEPTHS.map((d) => (
              <tr key={d.text}>
                <th scope="row">
                  {d.text} <span>deep</span>
                </th>
                {FRACTIONS.map((f) => (
                  <td key={f.key}>{cell(f, d)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {/* A phone turns it, so every code has room for a thumb. */}
        <table className="pan-table" data-turned="">
          <thead>
            <tr>
              <td />
              {DEPTHS.map((d) => (
                <th key={d.text} scope="col">
                  {d.text} <span>deep</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {FRACTIONS.map((f) => (
              <tr key={f.key}>
                <th scope="row">{share(f)}</th>
                {DEPTHS.map((d) => (
                  <td key={d.text}>{cell(f, d)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="fine">
          A dash means that size isn't on Evertrade's list.
        </p>
        <h3 className="foil-head" id="foil">Aluminum pans</h3>
        <div className="foil">
          {FOIL.map(([id, name, ids]) => (
            <div key={id} className="foil-kind" data-open={foil === id ? "" : undefined}>
              <h4>
                <button type="button" aria-expanded={foil === id} aria-controls={`foil-${id}`} onClick={() => setFoil(foil === id ? null : id)}>
                  {name} <span>{ids.length} codes</span>
                </button>
                <span>{name}</span>
              </h4>
              <ul className="rows" id={`foil-${id}`}>
                {ids.map(item).map((p) => (
                  <ItemRow key={p.id} one={p} size={p.size ?? "Oval"} name={p.size ? p.title.replace(/^Aluminum (pan, (full|half), |pan |rectangle )/, "").replace(", full", "").replace(/^./, (c) => c.toUpperCase()) : "Pan"} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Dishers ---------- */

const DISHERS: { id: number; no: number; ounces: number; color: string }[] = [
  { id: 273, no: 30, ounces: 1.25, color: "#1d1d1f" },
  { id: 277, no: 24, ounces: 1.75, color: "#c3271b" },
  { id: 276, no: 12, ounces: 3.25, color: "#2f7d4b" },
  { id: 274, no: 10, ounces: 3.75, color: "#f3e7c6" },
  { id: 278, no: 8, ounces: 4, color: "#8d949b" },
  { id: 275, no: 6, ounces: 4.667, color: "#ffffff" },
];

function Dishers() {
  const ask = useAsk();
  return (
    <section id="dishers" className="dishers">
      <div className="wide dishers-head">
        <h2>Dishers go by number</h2>
        <p>The smaller the number, the bigger the scoop. The handle color tells you which is which. <Tap up /> one to ask.</p>
      </div>
      <div className="dishers-row wide">
        {DISHERS.map((d) => {
          const r = 21 * Math.cbrt(d.ounces / 4.667) * 1.25;
          const one = item(d.id);
          return (
            <button key={d.id} type="button" onClick={() => ask(subjectOf(one))}>
              <svg viewBox="-30 -130 60 131" aria-hidden="true">
                <path className="disher-steel" d={`M-2.4 ${-r - 30}H2.4V${-r}H-2.4Z`} />
                <path className="disher-steel" d={`M2.4 ${-r - 26}H8.4V${-r - 7}Q8.4 ${-r - 2} ${r * 0.5} ${-r - 2}`} fill="none" />
                <rect x="-6.5" y={-r - 82} width="13" height="54" rx="5" style={{ fill: d.color }} className="disher-grip" />
                <path className="disher-lever" d={`M6.5 ${-r - 68}Q14 ${-r - 62} 11 ${-r - 44}L7 ${-r - 32}`} />
                <path className="disher-bowl" d={`M${-r} ${-r}A${r} ${r} 0 0 0 ${r} ${-r}Z`} />
                <path className="disher-lip" d={`M${-r - 1.5} ${-r}H${r + 1.5}`} />
                <path className="disher-shine" d={`M${-r * 0.7} ${-r * 0.86}A${r * 0.74} ${r * 0.74} 0 0 0 ${-r * 0.2} ${-r * 0.3}`} />
              </svg>
              <span className="disher-tag">
                <b>#{d.no}</b> <span>{one.size}</span> <span>{one.title.split(", ")[1]!.replace(/^./, (c) => c.toUpperCase())}</span> <strong>{codeOf(d.id)}</strong> <i>Ask</i>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

/* ---------- Cutting boards ---------- */

const COLORS: Record<string, string> = { White: "#ffffff", Red: "#c3271b", Yellow: "#f0c22f", Green: "#2f7d4b", Blue: "#2c62a8", Tan: "#c9a77c" };

function Boards() {
  const [color, setColor] = useKept("board", Object.keys(COLORS), "Green");
  const boards = [43, 46, 47, 48, 49].map(item);
  const code = (b: Item) => b.codes!.find(([label]) => label === color)?.[1];
  return (
    <section id="boards" className="measure narrow" data-ground="white">
      <div className="wide measure-grid">
        <div className="measure-say">
          <h2>Cutting boards</h2>
          <fieldset className="stops swatches">
            <legend>Color</legend>
            <div className="stops-row">
              {Object.entries(COLORS).map(([name, hex]) => (
                <label key={name}>
                  <input type="radio" name="board" checked={color === name} onChange={() => setColor(name)} />
                  <span>
                    <i style={{ background: hex }} />
                    {name}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <BoardNest fill={COLORS[color] ?? "#fff"} light={["Red", "Green", "Blue"].includes(color)} />
        <div className="measure-list">
          <h3>{color}</h3>
          <ul className="rows">
            {boards
              .filter(code)
              .map((b) => {
                const found = code(b)!;
                return (
                  <Row
                    key={b.id}
                    size={b.size!.replace(/ × [½¾]″/, "″")}
                    name={`${/[½¾]/.exec(b.size!)![0]}″ thick`}
                    code={<Code>{found}</Code>}
                    subject={{
                      name: `${color.toLowerCase()} cutting board, ${b.size}`,
                      rows: [
                        ["Item", b.title],
                        ["Size", b.size!],
                        ["Color", color],
                        ["Code", found],
                      ],
                    }}
                  />
                );
              })}
          </ul>
        </div>
      </div>
    </section>
  );
}

const SECTIONS = [
  ["bags", "Bags"],
  ["boxes", "Boxes"],
  ["pans", "Pans"],
  ["dishers", "Dishers"],
  ["boards", "Boards"],
] as const;
const SECTION_IDS = SECTIONS.map(([id]) => id);

/** One line of links that stays at the top of a long page and marks the section in view. */
function Jump() {
  const here = useHere(SECTION_IDS);
  const { search, key } = useLocation();
  // Safari can scroll to a section before the page starts to note where each step was left. This has it noted, so Back returns there.
  useEffect(() => {
    const timer = window.setTimeout(() => window.dispatchEvent(new Event("scroll")), 150);
    return () => window.clearTimeout(timer);
  }, [key]);
  return (
    <nav className="jump" aria-label="On this page">
      <div className="wide">
        {SECTIONS.map(([id, name]) => (
          <Link key={id} to={{ search, hash: `#${id}` }} aria-current={here === id ? "true" : undefined}>
            {name}
          </Link>
        ))}
      </div>
    </nav>
  );
}

export function Sizes() {
  return (
    <>
      <div className="sizes-head">
        <div className="wide">
          <h1>Sizes, measured</h1>
        </div>
      </div>
      <Jump />
      <Bags />
      <Boxes />
      <Pans />
      <Dishers />
      <Boards />
    </>
  );
}
