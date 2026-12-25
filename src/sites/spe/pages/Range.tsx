import { useSearchParams } from "react-router";
import { fill, range as copy } from "../copy";
import { search, type Line } from "../goods";
import { useSite } from "../lang";
import { Masthead } from "../parts";
import { OtherAsk, Shelf } from "../Shelf";
import { Goods } from "../art/Goods";

type Group = "all" | Line["group"];
const GROUPS: [Group, "everything" | "food" | "goods"][] = [
  ["all", "everything"],
  ["food", "food"],
  ["goods", "goods"],
];

export function Range() {
  const { t, plain, ask } = useSite();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const show = params.get("show");
  const group: Group = show === "food" || show === "goods" ? show : "all";
  const typed = query.trim();
  const found = search(query).filter((entry) => group === "all" || entry.group === group);

  function set(key: "q" | "show", value: string) {
    setParams(
      (now) => {
        if (value) now.set(key, value);
        else now.delete(key);
        return now;
      },
      { replace: true },
    );
  }

  const whole = !typed && group !== "food";
  return (
    <>
      <Masthead
        title={t(copy.title)}
        lead={t(copy.lead)}
        art={
          <div className="spe-row">
            <Goods id="produce" />
            <Goods id="soy" />
            <Goods id="noodles" />
          </div>
        }
      />
      <section className="spe-range" data-place="range">
        <div className="spe-tools">
          <label className="spe-search">
            <span>{t(copy.search)}</span>
            <input
              type="search"
              value={query}
              placeholder={plain(copy.placeholder)}
              onChange={(e) => set("q", e.target.value)}
              enterKeyHint="search"
              autoComplete="off"
            />
          </label>
          <div className="spe-groups" role="group" aria-label={plain(copy.show)}>
            {GROUPS.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={group === value} onClick={() => set("show", value === "all" ? "" : value)}>
                {t(copy[label])}
              </button>
            ))}
          </div>
          <p className={found.length ? "spe-count" : "spe-visually-hidden"} role="status">
            {typed ? (found.length === 1 ? t(copy.foundOne) : fill(t(copy.found), { n: String(found.length) })) : ""}
          </p>
        </div>
        {found.length > 0 ? (
          <Shelf
            lines={found}
            extra={
              whole ? (
                <OtherAsk title={t(copy.elseTitle)} label={t(copy.elseAsk)} onClick={() => ask({ topic: "general" })} />
              ) : undefined
            }
          />
        ) : (
          <div className="spe-empty">
            <h2>{fill(t(copy.emptyTitle), { q: typed })}</h2>
            <p>{t(copy.emptyBody)}</p>
            <div className="spe-actions">
              <button type="button" className="spe-button" onClick={() => ask({ typed })}>
                {fill(t(copy.emptyAsk), { q: typed })}
              </button>
              <button
                type="button"
                className="spe-link"
                onClick={() =>
                  setParams(
                    (now) => {
                      now.delete("q");
                      now.delete("show");
                      return now;
                    },
                    { replace: true },
                  )
                }
              >
                {t(copy.emptyBack)}
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
