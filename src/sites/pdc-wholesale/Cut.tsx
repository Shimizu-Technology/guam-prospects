import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { askCut, BLANK } from "./asks";
import { KINDS, startCut, type Kind, type Order } from "./cutting";
import { SLUG } from "./data";
import { DrawnCrate, DrawnFloor, DrawnSaw } from "./Drawn";
import { useAsk } from "./hooks";
import { follow } from "./ourWords";
import { Scene } from "./Scene";

const KEEP = ["Chilled", "Frozen", "Either"];

/** What was on the form, by its place in the history, so leaving and coming back doesn't empty it. */
const kept = new Map<string, Record<Kind, Order>>();
let last: Record<Kind, Order> | undefined;
let lastKind: Kind = "meat";

export function CutPage() {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const [startKind] = useState(lastKind);
  const said = params.get("kind") ?? (params.size === 0 ? startKind : "meat");
  const kind: Kind = said === "vegetables" ? "vegetables" : "meat";
  const { groups, ways } = KINDS[kind];
  const { key } = useLocation();
  const [orders, setOrders] = useState<Record<Kind, Order>>(() => {
    const before = kept.get(key);
    if (before) return before;
    if (!params.get("item") && !params.get("for") && last) return last;
    // A link from the list brings the item they tapped and what they typed. The other side of the form stays.
    const start = { meat: BLANK, vegetables: BLANK, ...last };
    start[kind] = startCut(params, BLANK).order;
    return start;
  });
  useEffect(() => {
    kept.set(key, orders);
    last = orders;
    lastKind = kind;
  }, [key, orders, kind]);
  const order = orders[kind];
  const set = (next: Partial<Order>) => setOrders((now) => ({ ...now, [kind]: { ...now[kind], ...next } }));
  /** The sheet, with a way to hand the box back when it closes, so no change on the form can lose a word. */
  const open = () => {
    const next = askCut(kind, order);
    const { suggest = "" } = next;
    ask({
      ...next,
      keep: (draft) => {
        const { item, listed } = order.off ?? order;
        // Done with it, so the next one starts from what they typed on the list.
        const { text, at, off, gone } = draft ?? { text: params.get("for") ?? "", at: -1, off: Boolean(order.off), gone: undefined };
        const plain = text.trim() === "" || (at === 0 && text === suggest);
        const left: Partial<Order> = {
          typed: plain ? "" : text,
          ours: (!plain && at >= 0) || gone ? suggest : "",
          at: plain ? -1 : at,
          // What the form starts from is what the message says.
          item: off ? "" : item,
          listed,
          off: off && draft ? { item, listed, gone } : undefined,
        };
        set(left);
        // The page may be going too, when they step back past it.
        const now = last ?? orders;
        last = { ...now, [kind]: { ...now[kind], ...left } };
        kept.set(key, last);
      },
    });
  };
  // Once their search is on the form its box stays, even while it's empty.
  const [carried, setCarried] = useState(params.has("for"));
  if (order.typed && !carried) setCarried(true);
  const picked = ways.filter(({ id }) => order.ways.includes(id));
  const example = (picked[0] ?? ways[0])?.size ?? "";

  return (
    <>
      <section className="cut-top">
        <div className="cut-kinds" role="group" aria-label="What to prepare" data-kind={kind}>
          {(Object.keys(KINDS) as Kind[]).map((id) => (
            <button key={id} type="button" aria-pressed={id === kind} onClick={() => setParams({ kind: id }, { replace: true, preventScrollReset: true })}>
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
              open();
            }}
          >
            <label className="cut-field">
              <span>Start with</span>
              <select value={order.item} onChange={(e) => set({ item: e.target.value, off: undefined })}>
                <option value="">I’m not sure yet</option>
                {order.listed && (
                  <option value={order.listed.name}>{[order.listed.name, order.listed.pack].filter(Boolean).join(", ")}</option>
                )}
                {groups.map((group) => (
                  <optgroup key={group.label} label={group.label}>
                    {group.names.filter((name) => name !== order.listed?.name).map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <fieldset className="cut-ways">
              <legend>
                How you want it <small>pick any that fit</small>
              </legend>
              {ways.map(({ id, label }) => (
                <label key={id}>
                  <input type="checkbox" checked={order.ways.includes(id)} onChange={(e) => set({ ways: e.target.checked ? [...order.ways, id] : order.ways.filter((one) => one !== id) })} />
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
            {picked.map(
              ({ id, tell }) =>
                tell && (
                  <label key={id} className="cut-field">
                    <span>
                      {tell.label} <small>in your own words</small>
                    </span>
                    <input
                      type="text"
                      autoComplete="off"
                      required={tell.must}
                      placeholder={`Like ${tell.like}`}
                      value={order.tells[id] ?? ""}
                      onChange={(e) => set({ tells: { ...order.tells, [id]: e.target.value } })}
                    />
                  </label>
                ),
            )}
            <label className="cut-field">
              <span>
                {kind === "meat" ? "Size, or weight per piece" : "Size of the cut"} <small>if you know</small>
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
                      <input type="radio" name="keep" checked={keep === order.keep} onChange={() => set({ keep })} onClick={() => keep === order.keep && set({ keep: "" })} />
                      <span>{keep}</span>
                    </label>
                  ))}
                </fieldset>
              )}
              <label className="cut-field">
                <span>
                  How much, and when <small>roughly</small>
                </span>
                <input type="text" autoComplete="off" placeholder={kind === "meat" ? "Like 40 lb a week" : "Like 16 bags a week"} value={order.much} onChange={(e) => set({ much: e.target.value })} />
              </label>
            </div>
            {(order.typed || carried) && (
              <label className="cut-field">
                <span>
                  Your question <small>word for word in the message</small>
                </span>
                <textarea rows={2} autoComplete="off" value={order.typed} onChange={(e) => {
                    // Emptied here, it starts over.
                    if (e.target.value.trim() === "") return set({ typed: e.target.value, at: -1, ours: "", off: undefined });
                    const at = follow(order.typed, e.target.value, order.at, order.ours.length);
                    set({ typed: e.target.value, at, ours: at >= 0 || order.off?.gone ? order.ours : "" });
                  }} />
              </label>
            )}
            <button type="submit" className="btn">
              Ask for this cut
            </button>
          </form>
        </div>
      </section>

      <section className="floor who" aria-labelledby="who-title">
        <Scene image="floor" width={1365} height={718} focus={[0.5, 0.76]} phoneFocus={[0.5, 0.62]} marks="cut" sizes="(max-width: 699px) 130vw, 100vw" className="scene-cut" alt="" drawn={<DrawnFloor />} />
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
