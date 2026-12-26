import { FirstAid } from "../components/FirstAid";
import { TapedSheet, TileWall } from "../components/WallSheet";
import { BRANCH, EMERGENCY, FIRST, FRESH, HARDNESS, LOG_IT, OTHER_PRODUCT, RANGE_USED, TESTS, WET } from "../data";

const HALVES = [
  ["Mon", "Tue", "Wed", "Thu"],
  ["Fri", "Sat", "Sun"],
];
const TESTS_A_DAY = [0, 1, 2];

function Log({ days }: { days: string[] }) {
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">Day</th>
          <th scope="col">Time</th>
          <th scope="col">Machine</th>
          <th scope="col">Sink</th>
          <th scope="col">Initials</th>
        </tr>
      </thead>
      {days.map((day) => (
        <tbody key={day}>
          {TESTS_A_DAY.map((n) => (
            <tr key={n}>
              {n === 0 && (
                <th scope="rowgroup" rowSpan={TESTS_A_DAY.length}>
                  {day}
                </th>
              )}
              <td />
              <td />
              <td />
              <td />
            </tr>
          ))}
        </tbody>
      ))}
      {days.length < 4 && (
        <tbody>
          <tr className="eg-log-notes">
            <td colSpan={5}>Notes</td>
          </tr>
        </tbody>
      )}
    </table>
  );
}

export function RangesPage() {
  const { chlorine, quat } = TESTS;
  return (
    <TileWall className="eg-ranges">
      <TapedSheet className="eg-sheet-full">
        <h1>Sanitizer ranges</h1>

        <div className="eg-fields">
          <section className="eg-field" data-test="chlorine">
            <h2>
              Low-temp dish machine, <br />
              chlorine strip
            </h2>
            <p>
              {chlorine.product}, <span className="eg-reg">EPA {chlorine.reg}</span>
            </p>
            <p className="eg-field-number">
              100 <span>ppm</span> <small>Target</small>
            </p>
            <div className="eg-field-stop">
              <p>Stop if it reads under 50 or over 200.</p>
              <p>Adjust the dispenser. Test again.</p>
            </div>
            <div>
              <p>
                Test the final rinse periodically. At 50 to 99, or 101 to 200? Adjust the dispenser toward 100. Then
                test again.
              </p>
              <p>Let dishes air dry, or rinse them with drinking water. Don’t use it on silver or silver plate.</p>
              <p>
                For automatic dispensing systems. High-temp machines sanitize with heat, so this range isn’t for them.
              </p>
            </div>
          </section>

          <section className="eg-field" data-test="quat">
            <h2>
              Third sink, <br />
              quat strip
            </h2>
            <p>
              {quat.product}, <span className="eg-reg">EPA {quat.reg}</span>
            </p>
            <p className="eg-field-number">
              200–400 <span>ppm</span> <small>{HARDNESS.replace(/\.$/, "")}</small>
            </p>
            <div className="eg-field-stop">
              <p>Stop if it reads under 200 or over 400.</p>
              <p>
                Prepare fresh sanitizer at <span className="eg-reg">200 ppm</span>. Test again.
              </p>
            </div>
            <div>
              <p>{FIRST.join(" ")} Hard, nonporous items only.</p>
              <p className="eg-field-limit">{WET} Drain thoroughly and air dry. No rinse.</p>
              <p>{FRESH}</p>
              <p>{RANGE_USED.replace("We use", "This sheet uses")}</p>
            </div>
          </section>

          <section className="eg-warn">
            <p>
              <b>Never mix chemicals. Use water only.</b>
            </p>
            <FirstAid />
            <p>
              Then call the label’s emergency line, <a href={EMERGENCY.href}>{EMERGENCY.line}</a>, or <a href="tel:911">911</a>.
            </p>
          </section>

          <section className="eg-steps">
            <h2>Out of range?</h2>
            <ol>
              <li>Stop.</li>
              <li>
                Dish machine: adjust the sanitizer dispenser. Third sink: prepare fresh sanitizer at{" "}
                <span className="eg-reg">200 ppm</span>.
              </li>
              <li>Test again. {LOG_IT}</li>
              <li>Ask your manager or call before using those dishes.</li>
            </ol>
            <p>
              Need help? Call Ecolab Guam:{" "}
              <a href={BRANCH.phoneHref} className="eg-reg">
                {BRANCH.phone}
              </a>
            </p>
          </section>
        </div>

        <div className="eg-print-bar">
          <p>One letter-size page, with a week’s log. It prints in black to save ink.</p>
          <button type="button" className="eg-button" onClick={() => window.print()}>
            Print the sheet
          </button>
        </div>

        <section className="eg-log">
          <h2>
            <span>Test log, ppm</span> <span>Week of</span>
          </h2>
          <div className="eg-log-halves">
            {HALVES.map((days) => (
              <Log key={days[0]} days={days} />
            ))}
          </div>
          <p className="eg-log-more">That’s Monday. The printed sheet has the whole week.</p>
        </section>

        <p className="eg-sheet-foot">
          Read the strip against the chart that came with your test kit. {OTHER_PRODUCT} The product label and your
          health inspector decide.
        </p>
      </TapedSheet>
    </TileWall>
  );
}
