import { useState } from "react";
import { useSearchParams } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import bases from "./bases.json";
import { SLUG } from "./data";
import { DrawnCrate, DrawnSaw } from "./Drawn";
import { useAsk } from "./hooks";

/** Only the services PDC publishes. bases.json lists each cut or vegetable once; the catalog build checks every one is in the catalog. */
const KINDS = {
  meat: {
    label: "Meat",
    shelves: [
      { label: "Beef", names: bases.beef },
      { label: "Pork", names: bases.pork },
      { label: "Poultry and lamb", names: bases.poultry },
    ],
    work: ["portioned", "in a specialty cut", "repacked", "prepared for private label"],
    prompt: "Good to include: size, thickness or weight per piece, fat, pack size, how much a week.",
  },
  vegetables: {
    label: "Vegetables",
    shelves: [{ label: "Vegetables", names: bases.vegetables }],
    work: ["trimmed", "prepped", "with a custom label"],
    prompt: "Good to include: chop size, bag size, how much a week.",
  },
} as const;
type Kind = keyof typeof KINDS;

/** "Beef: Chuck roll" has to say beef. "Party wings" and "Ground pork" already say enough. */
const inFull = (shelf: string, name: string) => (/^(Beef|Pork)$/.test(shelf) && !name.toLowerCase().includes(shelf.toLowerCase()) ? `${shelf} ${name.replace(/^[A-Z](?!t\.)/, (c) => c.toLowerCase())}` : name);

export function CutPage() {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const kind: Kind = params.get("kind") === "vegetables" ? "vegetables" : "meat";
  const { shelves, work, prompt } = KINDS[kind];
  const [picked, setPicked] = useState<Record<Kind, string>>({ meat: "", vegetables: "" });
  const [how, setHow] = useState<Record<Kind, string>>({ meat: KINDS.meat.work[0], vegetables: KINDS.vegetables.work[0] });
  const item = picked[kind];

  return (
    <>
      <section className="cut-top">
        <div className="cut-kinds" role="group" aria-label="What to prepare" data-kind={kind}>
          {(Object.keys(KINDS) as Kind[]).map((id) => (
            <button key={id} type="button" aria-pressed={id === kind} onClick={() => setParams(id === "meat" ? {} : { kind: id }, { replace: true, preventScrollReset: true })}>
              <SitePhoto slug={SLUG} name={id === "meat" ? "meat" : "lettuce"} alt="" sizes="(max-width: 899px) 130vw, 90vw" priority fallback={id === "meat" ? <DrawnSaw /> : <DrawnCrate />} />
              <span>{KINDS[id].label}</span>
            </button>
          ))}
        </div>
        <div className="cut-card">
          <h1>Tell us how you want it cut</h1>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask({
                title: `${item || KINDS[kind].label}, ${how[kind]}`,
                about: [
                  ["Start with", item || `Not sure yet (${KINDS[kind].label.toLowerCase()})`],
                  ["We want it", how[kind]],
                ],
                question: "",
              });
            }}
          >
            <label>
              <span>Start with</span>
              <select value={item} onChange={(e) => setPicked((now) => ({ ...now, [kind]: e.target.value }))}>
                <option value="">I’m not sure yet</option>
                {shelves.map((shelf) => (
                  <optgroup key={shelf.label} label={shelf.label}>
                    {shelf.names.map((name) => (
                      <option key={name} value={inFull(shelf.label, name)}>
                        {inFull(shelf.label, name)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label>
              <span>We want it</span>
              <select value={how[kind]} onChange={(e) => setHow((now) => ({ ...now, [kind]: e.target.value }))}>
                {work.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn" data-dark="">
              Write the details
            </button>
          </form>
          <p>{prompt}</p>
        </div>
      </section>

      <section className="floor quotes">
        <div className="wrap">
          <blockquote>
            <p>“PDC gave us the ability to experiment different types of beef blends in order for us to come up with a product that we were happy with.”</p>
            <footer>Stax</footer>
          </blockquote>
          <blockquote>
            <p>“…the produce is clean, and with our products being pre-cut it makes things much easier.”</p>
            <footer>Infusion Coffee &amp; Tea</footer>
          </blockquote>
        </div>
      </section>

      <section className="cream">
        <div className="wrap plant">
          <h2>Who does the cutting</h2>
          <dl>
            <div>
              <dt>Meat plant</dt>
              <dd>USDA-certified, at 370 Mendioka St. in Dededo. More than 50,000&nbsp;lb a month. USDA establishment M6202+P6202, for meat and poultry processing.</dd>
            </div>
            <div>
              <dt>Vegetable line</dt>
              <dd>Trimming, prep and custom labels, in the same building as the cold rooms.</dd>
            </div>
          </dl>
        </div>
      </section>
    </>
  );
}
