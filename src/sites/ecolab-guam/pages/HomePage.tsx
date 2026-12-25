import { Link, useSearchParams } from "react-router";
import { Branch } from "../components/Branch";
import { PadStrip } from "../components/PadStrip";
import { StripChart, TestSwitch } from "../components/StripChart";
import { Vial } from "../components/Vial";
import { TapedSheet, TileWall } from "../components/WallSheet";
import { AVAILABILITY, BASE, COLORS_NOTE, TESTS, type TestId } from "../data";

export function HomePage() {
  const [params, setParams] = useSearchParams();
  const id: TestId = params.get("test") === "quat" ? "quat" : "chlorine";
  const test = TESTS[id];

  return (
    <>
      <section className="eg-hero">
        <div className="eg-hero-head">
          <div>
            <h1>What did your strip read?</h1>
            <p>Slide the strip to your color, or tap the color.</p>
          </div>
          <TestSwitch value={id} onChange={(next) => setParams(next === "quat" ? { test: "quat" } : {}, { replace: true })} />
        </div>
        <StripChart test={test} />
        <p className="eg-note">
          {COLORS_NOTE} {test.source}
        </p>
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
          <p className="eg-sheet-place">Dish machine</p>
          <p className="eg-sheet-number">
            100 <span>ppm</span>
          </p>
          <p className="eg-sheet-place">Third sink</p>
          <p className="eg-sheet-number">
            200–400 <span>ppm</span>
          </p>
        </TapedSheet>
        <div className="eg-tape-text">
          <h2>Tape the ranges up where people test.</h2>
          <p>One page with both ranges, and a week of blanks to write in what the strip read.</p>
          <Link className="eg-button" to={`${BASE}/ranges`}>
            Open the wall sheet
          </Link>
        </div>
        <Vial />
      </TileWall>

      <Branch />
    </>
  );
}
