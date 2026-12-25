import { BRANCH } from "../data";

/** The address and the two phone lines, told apart. */
export function Branch({ as: Heading = "h2" }: { as?: "h1" | "h2" }) {
  return (
    <section className="eg-branch" aria-labelledby="branch">
      <div>
        <Heading id="branch">
          {BRANCH.street},
          <br />
          {BRANCH.area}
        </Heading>
        <p className="eg-mail">Mail: {BRANCH.mail}</p>
      </div>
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
    </section>
  );
}
