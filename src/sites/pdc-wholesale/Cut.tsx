import { useState } from "react";
import { useSearchParams } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { KINDS, kindOf, type Kind } from "./cutting";
import { SLUG } from "./data";
import { DrawnCrate, DrawnFloor, DrawnSaw } from "./Drawn";
import { useAsk } from "./hooks";
import { Scene } from "./Scene";

interface Order {
  item: string;
  way: string;
  size: string;
  keep: string;
  week: string;
}
const blank = (kind: Kind): Order => ({ item: "", way: KINDS[kind].ways[0]?.id ?? "", size: "", keep: "", week: "" });
const KEEP = ["Chilled", "Frozen", "Either"];

export function CutPage() {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const kind: Kind = params.get("kind") === "vegetables" ? "vegetables" : "meat";
  const { groups, ways } = KINDS[kind];
  const [orders, setOrders] = useState<Record<Kind, Order>>(() => {
    const start = { meat: blank("meat"), vegetables: blank("vegetables") };
    // A link from the list says what to start with, and sometimes how.
    const [item, how] = [params.get("item") ?? "", params.get("how")];
    if (kindOf(item) === kind) start[kind].item = item;
    if (KINDS[kind].ways.some(({ id }) => id === how)) start[kind].way = how ?? "";
    return start;
  });
  const order = orders[kind];
  const set = (change: Partial<Order>) => setOrders((now) => ({ ...now, [kind]: { ...now[kind], ...change } }));
  const way = ways.find(({ id }) => id === order.way) ?? ways[0];
  const example = way?.size ?? "";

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
            key={kind}
            onSubmit={(e) => {
              e.preventDefault();
              const rows: [string, string][] = [
                ["Start with", order.item || `Not sure yet (${KINDS[kind].label.toLowerCase()})`],
                ["We want it", way?.label ?? ""],
                [order.way === "grind" ? "Blend" : kind === "meat" ? "Size or weight" : "Size", order.size.trim()],
                ["Keep it", order.keep],
                ["A week", order.week.trim()],
              ];
              ask({
                title: order.item || `${KINDS[kind].label}, cut to order`,
                about: rows.filter(([, value]) => value),
                question: order.item ? "Can you do this, and what’s the price per pound?" : "What would you suggest for this, and what’s the price per pound?",
              });
            }}
          >
            <label className="cut-field">
              <span>Start with</span>
              <select value={order.item} onChange={(e) => set({ item: e.target.value })}>
                <option value="">I’m not sure yet</option>
                {groups.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.names.map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <fieldset className="cut-ways">
              <legend>We want it</legend>
              {ways.map(({ id, label }) => (
                <label key={id}>
                  <input type="radio" name="way" checked={id === order.way} onChange={() => set({ way: id })} />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
            <label className="cut-field">
              <span>
                {order.way === "grind" ? "What’s in the blend" : kind === "meat" ? "Size, or weight per piece" : "Size of the cut"} <small>if you know</small>
              </span>
              <input type="text" autoComplete="off" placeholder={example && `Like ${example}`} value={order.size} onChange={(e) => set({ size: e.target.value })} />
            </label>
            <div className="cut-pair">
              {kind === "meat" && (
                <fieldset className="cut-ways" data-three="">
                  <legend>
                    Chilled or frozen <small>if it matters</small>
                  </legend>
                  {KEEP.map((keep) => (
                    <label key={keep}>
                      <input type="radio" name="keep" checked={keep === order.keep} onChange={() => set({ keep })} />
                      <span>{keep}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              <label className="cut-field">
                <span>
                  How much a week <small>a guess is fine</small>
                </span>
                <input type="text" autoComplete="off" placeholder="Like 40 lb" value={order.week} onChange={(e) => set({ week: e.target.value })} />
              </label>
            </div>
            <button type="submit" className="btn">
              Ask for this cut
            </button>
          </form>
        </div>
      </section>

      <section className="floor who" aria-labelledby="who-title">
        <Scene image="floor" width={1365} height={718} focus={[0.5, 0.62]} phoneFocus={[0.5, 0.62]} marks="cut" sizes="(max-width: 699px) 130vw, 100vw" className="scene-cut" alt="" drawn={<DrawnFloor />} />
        <div className="wrap">
          <h2 id="who-title">Who does the cutting</h2>
          <div className="who-two">
            <div>
              <h3>The meat plant</h3>
              <p>USDA-certified, at 370 Mendioka St. in Dededo. More than 50,000&nbsp;lb a month. USDA establishment M6202+P6202, for meat and poultry processing.</p>
              <blockquote>
                <p>“PDC gave us the ability to experiment different types of beef blends in order for us to come up with a product that we were happy with.”</p>
                <footer>Stax</footer>
              </blockquote>
            </div>
            <div>
              <h3>The vegetable line</h3>
              <p>Trimming, prep and custom labels, in the same building as the cold rooms.</p>
              <blockquote>
                <p>“…the produce is clean, and with our products being pre-cut it makes things much easier.”</p>
                <footer>Infusion Coffee &amp; Tea</footer>
              </blockquote>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
