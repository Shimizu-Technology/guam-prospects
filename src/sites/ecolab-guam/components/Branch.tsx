import { BRANCH } from "../data";

/** The two phone lines, told apart. */
export function PhoneLines() {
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

/** The address, and the lines beside it. */
export function Branch() {
  return (
    <section className="eg-branch" aria-labelledby="branch">
      <div>
        <h2 id="branch">
          {BRANCH.street},
          <br />
          {BRANCH.area}
        </h2>
        <p className="eg-mail">Mail: {BRANCH.mail}</p>
      </div>
      <PhoneLines />
    </section>
  );
}
