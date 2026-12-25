import { Link } from "react-router";
import { Art } from "../art";
import { useAsk } from "../ask";
import { SLUG } from "../data";
import { Page } from "../parts";

function AskLine({ name }: { name: string }) {
  const ask = useAsk();
  const lower = name.toLowerCase();
  return (
    <button type="button" className="button" onClick={() => ask({ name, question: `What ${lower} can you supply? What case sizes, and what does a case cost?` })}>
      Ask about {lower}
    </button>
  );
}

const HALF = "(min-width: 760px) 46vw, 100vw";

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
            <div className="asks">
              <AskLine name="Seafood" />
            </div>
          </section>
          <section aria-labelledby="from-us">
            <Art desktop="origin-us" sizes={HALF} className="container" alt="Drawing of an open refrigerated container stacked with cartons marked beef, chicken and pork." />
            <h2 id="from-us">The United States</h2>
            <div className="asks">
              <AskLine name="Beef" />
              <AskLine name="Chicken" />
              <AskLine name="Pork" />
            </div>
          </section>
        </div>
      </div>
      <section className="both" aria-labelledby="from-both">
        <div className="both-text">
          <h2 id="from-both">Canned goods from both</h2>
          <AskLine name="Canned goods" />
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
