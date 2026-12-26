import { BRANCH } from "../data";
import { GuamArt } from "./PadArt";

/** The two phone lines, told apart. */
function PhoneLines() {
  return (
    <div className="eg-lines">
      <div>
        <a href={BRANCH.phoneHref}>{BRANCH.phone}</a>
        <p>Ecolab Guam, in Harmon. Call here first.</p>
      </div>
      <div>
        <a href={BRANCH.usLineHref}>{BRANCH.usLine}</a>
        <p>Ecolab’s U.S. customer service, open 24 hours every day.</p>
      </div>
    </div>
  );
}

/** The address, and the two lines printed on a strip. */
export function Branch({ as: Heading = "h2" }: { as?: "h1" | "h2" }) {
  return (
    <section className="eg-office">
      <Heading>
        {BRANCH.street},
        <br />
        {BRANCH.area}
      </Heading>
      <p className="eg-mail">Mail: {BRANCH.mail}</p>
      <div className="eg-office-strip">
        <span className="eg-stop-pad">
          <GuamArt />
        </span>
        <PhoneLines />
      </div>
    </section>
  );
}
