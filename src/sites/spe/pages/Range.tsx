import { useSearchParams } from "react-router";
import { fill, range as copy } from "../copy";
import { find } from "../find";
import type { Line } from "../goods";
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
  const everywhere = find(query);
  // A search looks past the filter rather than say a line isn't there when it is.
  const inGroup = everywhere.filter(({ line }) => group === "all" || line.group === group);
  const found = inGroup.length > 0 ? inGroup : everywhere;
  const word = found.find((entry) => entry.word)?.word;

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

  // Seventeen lines, or the five supplies, leave one place free at two, three and six across.
  const roomForOne = (found.length + 1) % 6 === 0;
  const other = (strip: boolean) => (
    <OtherAsk strip={strip} title={t(copy.elseTitle)} label={t(copy.elseAsk)} onClick={() => ask({ product: "" })} />
  );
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
          <p className="spe-count" role="status">
            {typed && found.length > 0
              ? fill(t(word ? (found.length === 1 ? copy.foundWord : copy.foundWords) : found.length === 1 ? copy.foundOne : copy.found), { n: String(found.length), q: word ?? typed })
              : ""}
          </p>
        </div>
        {found.length > 0 ? (
          <>
            <Shelf found={found} extra={roomForOne ? other(false) : undefined} />
            {!roomForOne && other(true)}
          </>
        ) : (
          <div className="spe-empty">
            <h2>{fill(t(copy.emptyTitle), { q: typed })}</h2>
            <p>{t(copy.emptyBody)}</p>
            <div className="spe-actions">
              <button type="button" className="spe-button" onClick={() => ask({ product: typed })}>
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
