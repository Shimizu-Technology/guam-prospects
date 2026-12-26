import { Link } from "react-router";
import { Art, Steel } from "../art";
import { useAsk } from "../ask";
import { ITEMS, SLUG } from "../data";
import { place, type TrayName } from "../layout";
import { Page } from "../parts";

const HALF = "(min-width: 760px) 46vw, 100vw";

/** Opens the question about a whole line of food. */
function useAskLine() {
  const ask = useAsk();
  return (name: string) => ask({ about: name, question: `What ${name.toLowerCase()} do you have now? What are the case sizes and prices?` });
}

/** One tray under each container. Every compartment does the same thing: it opens the question about that line. */
function Lines({ tray, lines }: { tray: TrayName; lines: [id: string, name: string][] }) {
  const ask = useAskLine();
  return (
    <Steel phone={tray} desktop={tray} className={`lines has-${lines.length}`} sizes={lines.length === 1 ? "(min-width: 760px) 17vw, 37vw" : HALF}>
      {lines.map(([id, name]) => (
        <button key={id} type="button" className="pick" style={place([tray, id], [tray, id])} onClick={() => ask(name)}>
          <span>
            {name} <span className="pick-ask">Ask</span>
          </span>
        </button>
      ))}
    </Steel>
  );
}

/** Two containers with their doors open, Asia on the left and the United States on the right, the way they sit either side of Guam. */
export default function Origins() {
  const askLine = useAskLine();
  return (
    <Page name="origins" title="Where it comes from">
      <div className="counter origins-top">
        <h1>Where it comes from</h1>
        <p>Pacific Produce’s main lines: beef, chicken and pork from the United States. Seafood from Asia. Canned goods from both.</p>
        <div className="sides">
          <section aria-labelledby="from-asia">
            <Art desktop="origin-asia" sizes={HALF} priority className="container" alt="Drawing of an open refrigerated container stacked with cartons marked seafood." />
            <h2 id="from-asia">Asia</h2>
            <Lines tray="fromAsia" lines={[["seafood", "Seafood"]]} />
          </section>
          <section aria-labelledby="from-us">
            <Art desktop="origin-us" sizes={HALF} className="container" alt="Drawing of an open refrigerated container stacked with cartons marked beef, chicken and pork." />
            <h2 id="from-us">The United States</h2>
            <Lines
              tray="fromUs"
              lines={[
                ["beef", "Beef"],
                ["chicken", "Chicken"],
                ["pork", "Pork"],
              ]}
            />
          </section>
        </div>
        <p className="drawn">Drawings, not photos of their containers.</p>
      </div>
      <section className="both" aria-labelledby="from-both">
        <div className="both-text">
          <h2 id="from-both">Canned goods from both</h2>
          <div>
            <Link to={`/${SLUG}/list?group=canned`} className="text-link">
              See {ITEMS.filter((it) => it.group === "canned").length} canned goods from public supply records
            </Link>
            <button type="button" className="button" onClick={() => askLine("Canned goods")}>
              Ask about canned goods
            </button>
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
