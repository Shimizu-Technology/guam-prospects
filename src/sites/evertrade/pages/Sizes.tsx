import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { item, ITEMS, subjectOf, useAsk, type Item } from "../lib";
import { BagNest, BoardNest, BoxNest } from "../Nest";
import { ItemRow, Row, Stops } from "../parts";

/* ---------- Trash bags ---------- */

const GALLONS = ["4–5 gal", "7–10 gal", "12–16 gal", "33 gal", "45 gal", "55 gal"];

function Bags() {
  const [gal, setGal] = useState("33 gal");
  const bags = ITEMS.filter((i) => i.group === "bags" && i.size === gal);
  const flat = bags.find((b) => b.detail)?.detail;
  return (
    <section id="bags" className="measure" data-ground="white">
      <div className="wide measure-grid">
        <div className="measure-say">
          <h2>Trash bags</h2>
          <Stops label="Gallons" name="gal" options={GALLONS.map((g) => ({ value: g, text: g.replace(" gal", "") }))} value={gal} onChange={setGal} unit="gal" />
        </div>
        <BagNest value={gal} onChange={setGal} />
        <div className="measure-list">
          <h3>
            {gal}
            <span>{flat ? flat : "No dimensions published. Ask."}</span>
          </h3>
          <ul className="rows">
            {bags.map((b) => {
              const film = /[\d.]+ mi[cl]$/.exec(b.title)?.[0];
              const kind = b.title.replace("Trash bag, ", "").replace(`, ${film}`, "");
              return <ItemRow key={b.id} one={{ ...b, detail: undefined }} size={film ?? "–"} name={kind.charAt(0).toUpperCase() + kind.slice(1)} />;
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
  ["Clear plastic", /plastic/],
  ["Styrofoam", /styrofoam/],
];

function Boxes() {
  const [inch, setInch] = useState("9″");
  const hinged = ITEMS.filter((i) => i.title.startsWith("Hinged container") && i.size?.startsWith(inch));
  return (
    <section id="boxes" className="measure" data-ground="slate" data-flip="">
      <div className="wide measure-grid">
        <div className="measure-say">
          <h2>Hinged takeout boxes</h2>
          <Stops label="Inches" name="inch" options={INCHES.map((g) => ({ value: g, text: g }))} value={inch} onChange={setInch} />
        </div>
        <BoxNest value={inch} onChange={setInch} />
        <div className="measure-list">
          {MATERIALS.map(([name, test]) => {
            const found = hinged.filter((h) => test.test(h.title));
            return (
              <div key={name} className="material">
                <h3>{name}</h3>
                {found.length ? (
                  <ul className="rows">
                    {found.map((h) => (
                      <ItemRow key={h.id} one={{ ...h, detail: undefined }} name={/(\d compartments?)/.exec(h.title)![1]} />
                    ))}
                  </ul>
                ) : (
                  <p className="material-none">None listed at {inch}</p>
                )}
              </div>
            );
          })}
          <p className="fine">Boxes listed with one number are drawn square.</p>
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
];
const DEPTHS = [
  { text: "2½″", inches: 2.5 },
  { text: "4″", inches: 4 },
  { text: "6″", inches: 6 },
];

/** Full, half, then the odd shapes, shallow to deep. */
const FOIL = [235, 89, 91, 95, 86, 87, 90, 92, 94, 85, 88];

function Pans() {
  const ask = useAsk();
  const steam = item(406);
  const code = (size: string, depth: string) => steam.codes!.find(([label]) => label === `${size}, ${depth} deep`)?.[1];
  const foil = FOIL.map(item);
  return (
    <section id="pans" className="measure pans" data-ground="brick">
      <div className="wide">
        <div className="pans-head">
          <h2>Steam table pans</h2>
          <p>How much of a full pan each one takes, and how deep it sits. Tap a code to ask.</p>
        </div>
        <table className="pan-table">
          <thead>
            <tr>
              <td />
              {FRACTIONS.map((f) => (
                <th key={f.key} scope="col">
                  <svg viewBox="-1 -1 106 66" aria-hidden="true">
                    <rect className="pan-full" width="104" height="64" rx="5" />
                    <path className="pan-cut" d={`${Array.from({ length: f.cols - 1 }, (_, i) => `M${(104 / f.cols) * (i + 1)} 0V64`).join("")}${f.rows > 1 ? "M0 32H104" : ""}`} />
                    <rect className="pan-part" x="4" y={64 - 64 / f.rows + 4} width={104 / f.cols - 8} height={64 / f.rows - 8} rx="3.5" />
                  </svg>
                  {f.key}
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
                {FRACTIONS.map((f) => {
                  const found = code(f.key, d.text);
                  const w = 104 / f.cols;
                  const h = d.inches * 8;
                  return (
                    <td key={f.key}>
                      {found ? (
                        <button
                          type="button"
                          onClick={() =>
                            ask({
                              name: `${f.key === "Full" ? "full" : f.key} size steam table pan, ${d.text} deep`,
                              rows: [
                                ["Item", "Steam table pan"],
                                ["Size", `${f.key}, ${d.text} deep`],
                                ["Code", found],
                              ],
                            })
                          }
                        >
                          <svg viewBox={`-1 -1 106 ${h + 3}`} aria-hidden="true">
                            <path className="pan-side" d={`M0 1.5H${w}M2.5 1.5L5 ${h - 3}Q5.4 ${h} 8.4 ${h}H${w - 8.4}Q${w - 5.4} ${h} ${w - 5} ${h - 3}L${w - 2.5} 1.5`} />
                          </svg>
                          {found}
                        </button>
                      ) : (
                        <span role="img" aria-label="Not listed">–</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="fine">
          A perforated full pan, 4″ deep, is code 8004P. Ask about sizes that aren't on the chart.
        </p>
        <h3 className="foil-head">Aluminum pans, by the case</h3>
        <ul className="rows two">
          {foil.map((p) => (
            <ItemRow key={p.id} one={p} size={p.size ?? "Oval"} name={p.size ? p.title.replace(/^Aluminum (pan, (full|half), |pan |rectangle )/, "").replace(", full", "").replace(/^./, (c) => c.toUpperCase()) : "Pan"} />
          ))}
        </ul>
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
        <p>The smaller the number, the bigger the scoop. The handle color tells you which is which.</p>
      </div>
      <div className="dishers-row wide">
        {DISHERS.map((d) => {
          const r = 21 * Math.cbrt(d.ounces / 4.667) * 1.25;
          const one = item(d.id);
          return (
            <button key={d.id} type="button" onClick={() => ask(subjectOf(one))} aria-label={`Ask about disher number ${d.no}, ${one.size}`}>
              <svg viewBox="-30 -130 60 131" aria-hidden="true">
                <path className="disher-steel" d={`M-2.4 ${-r - 30}H2.4V${-r}H-2.4Z`} />
                <path className="disher-steel" d={`M2.4 ${-r - 26}H8.4V${-r - 7}Q8.4 ${-r - 2} ${r * 0.5} ${-r - 2}`} fill="none" />
                <rect x="-6.5" y={-r - 82} width="13" height="54" rx="5" style={{ fill: d.color }} className="disher-grip" />
                <path className="disher-lever" d={`M6.5 ${-r - 68}Q14 ${-r - 62} 11 ${-r - 44}L7 ${-r - 32}`} />
                <path className="disher-bowl" d={`M${-r} ${-r}A${r} ${r} 0 0 0 ${r} ${-r}Z`} />
                <path className="disher-lip" d={`M${-r - 1.5} ${-r}H${r + 1.5}`} />
                <path className="disher-shine" d={`M${-r * 0.7} ${-r * 0.86}A${r * 0.74} ${r * 0.74} 0 0 0 ${-r * 0.2} ${-r * 0.3}`} />
              </svg>
              <b>#{d.no}</b>
              <span>{one.size}</span>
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
  const [color, setColor] = useState("Green");
  const boards = [43, 46, 47, 48, 49].map(item);
  const code = (b: Item) => b.codes!.find(([label]) => label === color)?.[1];
  return (
    <section id="boards" className="measure" data-ground="white">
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
                    lines={<span className="codes"><span>{found}</span></span>}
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

export function Sizes() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);
  return (
    <>
      <div className="sizes-head">
        <div className="wide">
          <h1>Sizes, measured</h1>
          <nav aria-label="On this page">
            <a href="#bags">Trash bags</a>
            <a href="#boxes">Takeout boxes</a>
            <a href="#pans">Pans</a>
            <a href="#dishers">Dishers</a>
            <a href="#boards">Cutting boards</a>
          </nav>
        </div>
      </div>
      <Bags />
      <Boxes />
      <Pans />
      <Dishers />
      <Boards />
    </>
  );
}
