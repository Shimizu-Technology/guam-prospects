import { Link, useSearchParams } from "react-router";
import { Branch } from "../components/Branch";
import { PadStrip } from "../components/PadStrip";
import { StripChart, TestSwitch } from "../components/StripChart";
import { Sinks, TapedSheet, TileWall } from "../components/WallSheet";
import { AVAILABILITY, BASE, COLORS_NOTE, OTHER_PRODUCT, TESTS, WHAT_WE_DO, WHO, type TestId } from "../data";

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const id: TestId = params.get("test") === "quat" ? "quat" : "chlorine";
  const test = TESTS[id];

  function choose(next: TestId) {
    setParams(
      (now) => {
        if (next === "quat") now.set("test", next);
        else now.delete("test");
        return now;
      },
      { replace: true },
    );
  }

  return (
    <>
      <section className="eg-hero">
        <div className="eg-hero-head">
          <div>
            <p className="eg-what">
              <b>{WHO}</b> {WHAT_WE_DO}
            </p>
            <h1>What did your strip read?</h1>
            <div className="eg-hint">
              <p className="eg-how">Match your kit’s chart, then tap the number.</p>
              <p className="eg-colors">{COLORS_NOTE}</p>
            </div>
          </div>
          <TestSwitch value={id} onChange={choose} />
        </div>
        <StripChart test={test} />
        <div className="eg-note">
          <p>
            {test.note && <span className="eg-wide">{test.note} </span>}
            {OTHER_PRODUCT}
          </p>
          <p>
            Numbers from the EPA label for <span className="eg-reg">{test.reg}</span>, which covers {test.short}. The product
            label and your health inspector decide.
          </p>
        </div>
      </section>

      <section className="eg-places">
        <div className="eg-places-head">
          <h2>What do you need help with?</h2>
          <p>{AVAILABILITY}</p>
        </div>
        <PadStrip />
      </section>

      <TileWall className="eg-tape-up">
        <TapedSheet className="eg-sheet-small">
          <p className="eg-sheet-place">Low-temp dish machine</p>
          <p className="eg-sheet-number">
            100 <span>ppm</span>
          </p>
          <p>{TESTS.chlorine.product}</p>
          <p className="eg-sheet-place">Third sink</p>
          <p className="eg-sheet-number">
            200–400 <span>ppm</span>
          </p>
          <p>{TESTS.quat.product}</p>
        </TapedSheet>
        <div className="eg-tape-text">
          <h2>Tape the ranges up where people test.</h2>
          <p>One page with both ranges, and a week’s log with room for the time and initials.</p>
          <Link className="eg-button" to={`${BASE}/ranges`}>
            Open the wall sheet
          </Link>
        </div>
        <Sinks />
      </TileWall>

      <Branch />
    </>
  );
}
