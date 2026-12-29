import { EMAIL, PHONE, PHONE_HREF, SITE_URL } from "./contact";
import type { Piece } from "./pieces";
import { WaveMark } from "./WaveMark";

const list = new Intl.ListFormat("en-GB");
const named = (pieces: readonly Piece[]) => list.format(pieces.map((p) => p.label).sort((a, b) => a.localeCompare(b)));

/** Who made these, whether they're official, and how to reach a person. */
export function Who({ pieces }: { pieces: readonly Piece[] }) {
  const away = pieces.filter((p) => p.external && !p.mark);
  const family = pieces.filter((p) => p.mark === "Family business");
  const clients = pieces.filter((p) => p.mark === "Client");
  const others = [
    family.length > 0 && `${named(family)} ${family.length > 1 ? "are our family’s businesses" : "is our family’s business"}`,
    clients.length > 0 && `${named(clients)} ${clients.length > 1 ? "are clients" : "is a client"}`,
  ].filter(Boolean);
  return (
    <section className="cs-who" id="who" aria-labelledby="cs-who-title">
      <svg className="cs-shore" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="cs-shore-water" d="M0 26C120 2 240 2 360 26s240 24 360 0 240-24 360 0 240 24 360 0V60H0Z" />
        <path className="cs-shore-foam" d="M0 26C120 2 240 2 360 26s240 24 360 0 240-24 360 0 240 24 360 0" />
      </svg>
      <div className="cs-wrap cs-who-grid">
        <div className="cs-who-us">
          <h2 id="cs-who-title">
            Modern software. <em>Local hands.</em>
          </h2>
          <p>
            We’re Shimizu Technology, a software studio in Guam. We build websites, custom apps and automation for Guam
            businesses, and we support them here.
          </p>
          <ul className="cs-reach">
            <li>
              <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            </li>
            <li>
              <a href={PHONE_HREF}>{PHONE}</a>
            </li>
            <li>
              <a href={SITE_URL} target="_blank" rel="noopener">
                shimizu-technology.com<span className="cs-sr"> (opens in a new tab)</span>
              </a>
            </li>
          </ul>
        </div>
        <div className="cs-who-facts">
          <h3>Is one of these yours?</h3>
          <p>
            Every site at poc.shimizu-technology.com is a concept we made on our own, as an example of our work.{" "}
            {away.length > 0 && `So ${away.length > 1 ? "are" : "is"} ${named(away)}, which ${away.length > 1 ? "have their own addresses" : "has its own address"}. `}
            A concept isn’t your official site, you didn’t commission it, and you don’t owe us anything. If you’d like
            something changed, or you’d rather it wasn’t here, email us and we’ll change it or take it down.
          </p>
          {others.length > 0 && <p>The labeled ones aren’t concepts: {others.join(", and ")}.</p>}
          <h3>What’s in them?</h3>
          <p>
            The concepts are made from public information: what each business shows, and public records. Their forms are
            demos that send nothing. Search engines are asked not to list any of the sites on this page.
          </p>
          <h3>Is yours not here?</h3>
          <p>Email or call. Tell us what you sell and how people order it, and we’ll start from there.</p>
        </div>
      </div>
      <footer className="cs-wrap cs-foot">
        <WaveMark />
        <span>© {new Date().getFullYear()} Shimizu Technology, Guam</span>
      </footer>
    </section>
  );
}
