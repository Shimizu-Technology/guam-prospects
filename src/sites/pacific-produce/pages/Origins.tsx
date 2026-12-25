import { Link } from "react-router";
import { Art } from "../art";
import { useAsk } from "../ask";
import { item, SLUG } from "../data";
import { Page } from "../parts";

function Dish({ art, id, label, sizes }: { art: string; id: string; label: string; sizes: string }) {
  const ask = useAsk();
  return (
    <button type="button" className={art.startsWith("can-") ? "dish round" : "dish"} onClick={() => ask(item(id))}>
      <Art desktop={art} sizes={sizes} />
      <span>
        <span className="sr-only">Ask about </span>
        {label}
      </span>
    </button>
  );
}

const BIG = "(min-width: 1000px) 34vw, 92vw";
const SMALL = "(min-width: 1000px) 17vw, 46vw";
const CAN = "(min-width: 1000px) 17vw, 34vw";

/** Asia on the left, the United States on the right, the way they sit either side of Guam. */
export default function Origins() {
  return (
    <Page name="origins" title="Where it comes from">
      <div className="counter origins-top">
        <h1>Where it comes from</h1>
        <p>Seafood from one side of the Pacific. Beef, chicken and pork from the other. Canned goods from both.</p>
      </div>
      <div className="sides">
        <section className="side is-asia" aria-labelledby="from-asia">
          <h2 id="from-asia">Asia</h2>
          <p>Seafood. Ask for yours by name.</p>
          <div className="dishes">
            <Dish art="desktop-fish" id="fish-sticks" label="Fish sticks" sizes={BIG} />
          </div>
        </section>
        <section className="side" aria-labelledby="from-us">
          <h2 id="from-us">The United States</h2>
          <p>Beef, chicken and pork.</p>
          <div className="dishes">
            <Dish art="desktop-patties" id="beef-patties" label="Beef patties" sizes={BIG} />
            <Dish art="desktop-wings" id="chicken-wings-frozen" label="Chicken wings" sizes={SMALL} />
            <Dish art="desktop-ham" id="pullman-ham-cooked" label="Pullman ham" sizes={SMALL} />
          </div>
        </section>
      </div>
      <section className="both" aria-labelledby="from-both">
        <h2 id="from-both">Canned goods, both</h2>
        <div className="both-cans">
          <Dish art="can-pineapple-can" id="sliced-pineapple" label="Sliced pineapple" sizes={CAN} />
          <Dish art="can-tomato" id="tomato-sauce" label="Tomato sauce" sizes={CAN} />
          <Dish art="can-olives" id="olives-pitted" label="Pitted olives" sizes={CAN} />
        </div>
        <p>Need to know which side a can, a fruit or a vegetable came from? Ask when you call.</p>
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
