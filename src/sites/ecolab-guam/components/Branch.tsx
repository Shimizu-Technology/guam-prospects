import { Link } from "react-router";
import { BASE, BRANCH } from "../data";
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

/** At the foot of the home page: where they are, the number, and the way to the rest. */
export const FindUs = () => (
  <section className="eg-find-us">
    <h2>
      {BRANCH.street}, <span>{BRANCH.area}</span>
    </h2>
    <a className="eg-find-us-phone" href={BRANCH.phoneHref}>
      {BRANCH.phone}
    </a>
    <Link className="eg-link" to={`${BASE}/contact`}>
      Contact and mailing address
    </Link>
  </section>
);

/** The address, and the two lines printed on a strip. */
export function Branch() {
  return (
    <section className="eg-office">
      <h1>
        {BRANCH.street},
        <br />
        {BRANCH.area}
      </h1>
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
