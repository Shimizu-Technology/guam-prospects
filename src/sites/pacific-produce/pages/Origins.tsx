import { Link } from "react-router";
import { Art, Steel } from "../art";
import { useAsk } from "../ask";
import { SLUG } from "../data";
import { place, type TrayName } from "../layout";
import { Page } from "../parts";

const HALF = "(min-width: 760px) 46vw, 100vw";

function AskLine({ about }: { about: string }) {
  const ask = useAsk();
  return (
    <button
      type="button"
      className="button"
      onClick={() => ask({ name: about.charAt(0).toUpperCase() + about.slice(1), question: `What ${about} can you supply? What case sizes, and what does a case cost?` })}
    >
      Ask about {about}
    </button>
  );
}

/** One tray under each container. A compartment opens that part of the food list. */
function Lines({ tray, lines }: { tray: TrayName; lines: { id: string; name: string; find: string }[] }) {
  return (
    <Steel phone={tray} desktop={tray} className="lines" sizes={HALF}>
      {lines.map((l) => (
        <Link key={l.id} to={`/${SLUG}/list?${l.find}`} className="pick" style={place([tray, l.id], [tray, l.id])}>
          <span>
            {l.name}
            <span className="sr-only"> on the food list</span>
          </span>
        </Link>
      ))}
    </Steel>
  );
}

/** Two containers with their doors open, Asia on the left and the United States on the right, the way they sit either side of Guam. */
export default function Origins() {
  return (
    <Page name="origins" title="Where it comes from">
      <div className="counter origins-top">
        <h1>Where it comes from</h1>
        <p>Pacific Produce’s main lines: beef, chicken and pork from the United States. Seafood from Asia. Canned goods from both.</p>
        <div className="sides">
          <section aria-labelledby="from-asia">
            <Art desktop="origin-asia" sizes={HALF} priority className="container" alt="Drawing of an open refrigerated container stacked with cartons marked seafood." />
            <h2 id="from-asia">Asia</h2>
            <Lines tray="fromAsia" lines={[{ id: "seafood", name: "Seafood", find: "q=seafood" }]} />
            <AskLine about="seafood" />
          </section>
          <section aria-labelledby="from-us">
            <Art desktop="origin-us" sizes={HALF} className="container" alt="Drawing of an open refrigerated container stacked with cartons marked beef, chicken and pork." />
            <h2 id="from-us">The United States</h2>
            <Lines
              tray="fromUs"
              lines={[
                { id: "beef", name: "Beef", find: "group=protein&q=beef" },
                { id: "chicken", name: "Chicken", find: "group=protein&q=chicken" },
                { id: "pork", name: "Pork", find: "group=protein&q=pork" },
              ]}
            />
            <AskLine about="beef, chicken and pork" />
          </section>
        </div>
      </div>
      <section className="both" aria-labelledby="from-both">
        <div className="both-text">
          <h2 id="from-both">Canned goods from both</h2>
          <div>
            <Link to={`/${SLUG}/list?group=canned`} className="text-link">
              See them on the list
            </Link>
            <AskLine about="canned goods" />
          </div>
        </div>
        <Art phone="origin-cans-phone" desktop="origin-cans" sizes="100vw" className="can-row" />
      </section>
      <section className="cold" aria-labelledby="harmon">
        <div className="cold-text">
          <h2 id="harmon">It all meets in Harmon.</h2>
          <div>
            <p>Containers arrive regularly from around the world. Pacific Produce has a large cold storage facility in Harmon Industrial Park.</p>
            <Link to={`/${SLUG}/list`} className="text-link">
              Open the food list
            </Link>
          </div>
        </div>
      </section>
    </Page>
  );
}
