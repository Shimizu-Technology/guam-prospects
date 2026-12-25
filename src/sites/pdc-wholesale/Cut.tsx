import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { fullName, loadItems, shelfOf, SLUG, type Item } from "./data";
import { DrawnPanel } from "./Drawn";
import { useAsk } from "./hooks";

/** Only the services PDC publishes. */
const KINDS = {
  meat: {
    label: "Meat",
    shelves: ["beef", "pork", "poultry"],
    work: ["portioned", "in a specialty cut", "repacked", "prepared for private label"],
    prompt: "Size, thickness or weight per piece, fat, pack size, how much a week",
  },
  vegetables: {
    label: "Vegetables",
    shelves: ["vegetables"],
    work: ["trimmed", "prepped", "with a custom label"],
    prompt: "Chop size, bag size, how much a week",
  },
} as const;
type Kind = keyof typeof KINDS;

export function CutPage() {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const kind: Kind = params.get("kind") === "vegetables" ? "vegetables" : "meat";
  const { shelves, work, prompt } = KINDS[kind];
  const [items, setItems] = useState<Item[]>([]);
  const [picked, setPicked] = useState<Record<Kind, string>>({ meat: "", vegetables: "" });
  const [how, setHow] = useState<Record<Kind, string>>({ meat: KINDS.meat.work[0], vegetables: KINDS.vegetables.work[0] });

  useEffect(() => {
    let live = true;
    loadItems().then(
      (list) => live && setItems(list),
      () => {},
    );
    return () => {
      live = false;
    };
  }, []);

  const groups = useMemo(() => shelves.map((id) => ({ id, label: shelfOf(id)?.label ?? id, items: items.filter((item) => item.category === id) })), [items, shelves]);
  const item = items.find((entry) => String(entry.id) === picked[kind]);

  return (
    <>
      <section className="cut-top">
        <div className="cut-photo">
          <SitePhoto
            slug={SLUG}
            name={kind === "meat" ? "meat" : "lettuce"}
            alt={kind === "meat" ? "Gloved hands guiding a frozen bone-in cut through a bandsaw" : "Bags of chopped lettuce printed with the PDC Wholesale logo in a blue crate"}
            sizes="(max-width: 899px) 190vw, 100vw"
            priority
            fallback={<DrawnPanel tone={kind === "meat" ? "steel" : "crate"} label={kind === "meat" ? "Stainless wall of the meat plant" : "A blue produce crate"} />}
          />
        </div>
        <div className="cut-card ribs soft">
          <h1>Tell us how you want it cut</h1>
          <div className="cut-kinds" role="group" aria-label="What to prepare">
            {(Object.keys(KINDS) as Kind[]).map((id) => (
              <button key={id} type="button" aria-pressed={id === kind} onClick={() => setParams(id === "meat" ? {} : { kind: id }, { replace: true, preventScrollReset: true })}>
                {KINDS[id].label}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask({
                title: item ? `${fullName(item)}, ${how[kind]}` : `${KINDS[kind].label}, ${how[kind]}`,
                about: [
                  ["Start with", item ? fullName(item) : `Not sure yet (${KINDS[kind].label.toLowerCase()})`],
                  ["We want it", how[kind]],
                ],
                question: "",
              });
            }}
          >
            <label>
              <span>Start with</span>
              <select value={picked[kind]} onChange={(e) => setPicked((now) => ({ ...now, [kind]: e.target.value }))}>
                <option value="">I’m not sure yet</option>
                {groups.map((group) => (
                  <optgroup key={group.id} label={group.label}>
                    {group.items.map((entry) => (
                      <option key={entry.id} value={entry.id}>
                        {fullName(entry)}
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
          <p>Good to include: {prompt.charAt(0).toLowerCase() + prompt.slice(1)}.</p>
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
              <dd>USDA-certified, at 370 Mendioka St. in Dededo. More than 50,000 lb a month. USDA establishment M6202+P6202, for meat and poultry processing.</dd>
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
