import { TapedSheet, TileWall } from "../components/WallSheet";
import { BRANCH } from "../data";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function RangesPage() {
  return (
    <TileWall className="eg-ranges">
      <div className="eg-print-bar">
        <p>One letter-size page. It prints in black to save ink.</p>
        <button type="button" className="eg-button" onClick={() => window.print()}>
          Print the sheet
        </button>
      </div>

      <TapedSheet className="eg-sheet-full">
        <h1>Sanitizer ranges</h1>

        <section className="eg-field" data-test="chlorine">
          <h2>Dish machine, chlorine strip</h2>
          <p className="eg-field-number">
            100 <span>ppm</span>
          </p>
          <p className="eg-field-limit">Never below 50. Never above 200.</p>
          <p>
            Low Temp Dishmachine Sanitizer, EPA Reg. No. 1677-52-541. For automatic dispensing systems. Don’t use it on
            silver or silverplate.
          </p>
        </section>

        <section className="eg-field" data-test="quat">
          <h2>Third sink, quat strip</h2>
          <p className="eg-field-number">
            200–400 <span>ppm</span>
          </p>
          <p className="eg-field-limit">Allow at least 1 minute of contact.</p>
          <p>
            Oasis™ 146 Multi-Quat Sanitizer, EPA Reg. No. 1677-198. From 150 ppm it covers E.&nbsp;coli and S.&nbsp;aureus, but not
            the full list, which includes Listeria and Salmonella.
          </p>
        </section>

        <section className="eg-log">
          <h2>What the strip read this week</h2>
          <table>
            <thead>
              <tr>
                <td />
                {DAYS.map((d) => (
                  <th key={d} scope="col">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {["Dish machine", "Third sink"].map((row) => (
                <tr key={row}>
                  <th scope="row">{row}</th>
                  {DAYS.map((d) => (
                    <td key={d} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <div className="eg-sheet-foot">
          <p>
            Out of range? Call Ecolab Guam, <a href={BRANCH.phoneHref}>{BRANCH.phone}</a>.
          </p>
          <p>Match your strip to the chart on your own test kit. The product label and your health inspector decide.</p>
        </div>
      </TapedSheet>
    </TileWall>
  );
}
