import { useCallback, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { useAsk } from "../ask";
import { askIsland } from "../asks";
import { FindBox } from "../FindBox";
import { Holidays, PickupLead, RightNow } from "../Hours";
import { BREADS, COMPANY, HOME, ISLANDS, SALES, SHEETS, sheetById, SLUG, type Sheet } from "../data";
import { Page, Surface } from "../parts";
import { Sticker } from "../peel/Sticker";
import { loadSearch, noPicture, turnsDown } from "../search";
import { Stage } from "../Stage";

const croissant = sheetById("lechef") as Sheet;

export function HomePage() {
  const ask = useAsk();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [sheet, setSheet] = useState<Sheet>(() => sheetById(params.get("sheet")) ?? (SHEETS[0] as Sheet));
  const [word, setWord] = useState<string>(() => (window.history.state as { find?: string } | null)?.find ?? "");

  const choose = useCallback((next: Sheet) => {
    setSheet(next);
    // Keeps the sheet in the address for Back and for sharing, without adding steps to Back.
    window.history.replaceState(window.history.state, "", `${HOME}?sheet=${next.id}`);
  }, []);

  return (
    <Page sheet={sheet}>
      <Stage sheet={sheet} onSheet={choose} />

      <section className="trucks">
        <SitePhoto
          slug={SLUG}
          name="trucks"
          mobileName="truck-phone"
          alt="IDI’s white delivery trucks outside the blue and white warehouse marked 151. The side of the front truck shows fruit and vegetables, the IDI logo and phone number, and a Guam flag over the words Locally Owned."
          className="trucks-photo"
        />
        <div className="id-wrap trucks-words">
          <h2>&ldquo;Locally Owned.&rdquo; It&rsquo;s on our trucks.</h2>
          <p>
            {COMPANY} has been serving Guam and Micronesia since 1980.
          </p>
        </div>
      </section>

      <section className="islands">
        <div className="id-wrap">
          <h2>Where our customers are.</h2>
          <p>Pick yours to ask Sales about ordering.</p>
        </div>
        <ul className="liner">
          {ISLANDS.map((name) => (
            <li key={name} data-island={name}>
              <button type="button" onClick={() => ask(askIsland(name))} aria-label={`Ask about buying from ${name}`}>
                <Sticker id={name} lazy />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="bake" style={{ background: croissant.ground, color: croissant.ink }}>
        <Surface sheet={croissant} wideOnly away={noPicture(word, "lechef")} />
        <div className="id-wrap bake-words">
          <h2>{BREADS.length} breads and pastries, by brand and pack.</h2>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              // Kept with this step of the visit, so Back brings the words back too.
              window.history.replaceState({ ...window.history.state, find: word }, "");
              navigate(`${HOME}/breads${word.trim() ? `?q=${encodeURIComponent(word.trim())}` : ""}`);
            }}
          >
            <label htmlFor="bake-find">Find an item</label>
            <div>
              <FindBox onFocus={() => void loadSearch()} id="bake-find" value={word} onText={setWord} onBlur={() => window.history.replaceState({ ...window.history.state, find: word }, "")} onEnter={(box) => box.form?.requestSubmit()} />
              <button type="submit" className="press">
                Find it
              </button>
            </div>
          </form>
          {/* What they turned down stays off the list too */}
          <Link to={`${HOME}/breads${turnsDown(word) ? `?q=${encodeURIComponent(word.trim())}` : ""}`} className="go">
            See the whole list
          </Link>
        </div>
      </section>

      <section className="pickup">
        <div className="id-wrap">
          <div className="slip">
            <div>
              <PickupLead />
            </div>
            <div>
              <RightNow />
              <Holidays />
              <div className="slip-ways">
                <a href={SALES.tel} className="press">
                  Call Sales, {SALES.phone}
                </a>
                <Link to={`${HOME}/contact`} className="go">
                  All hours
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Page>
  );
}
