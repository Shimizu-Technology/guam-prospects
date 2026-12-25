import { Link } from "react-router";
import { ASK_ANYTHING, askAbout, useAsk } from "../ask";
import { Art } from "../Art";
import { BASE, cutById, HEAD_OFFICE } from "../data";

const QUICK = ["tenderloin", "brisket", "tomahawk", "patties"].map(cutById);

export function AskPage() {
  const ask = useAsk();
  return (
    <section className="fs-askpage">
      <div className="fs-wrap">
        <div className="fs-askpage-main">
          <h1>Ask sales</h1>
          <p className="fs-lead">Name the cut or brand and tell us if you’re on Guam or Saipan. Ask about price, pack size and availability.</p>
          <button type="button" className="fs-btn" onClick={() => ask(ASK_ANYTHING)}>
            Write your question
          </button>
          <ul className="fs-quick" aria-label="Start with a cut">
            {QUICK.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => ask(askAbout(c))}>
                  {c.name}
                </button>
              </li>
            ))}
            <li>
              <Link to={`${BASE}/cuts`}>All cuts and brands</Link>
            </li>
          </ul>
        </div>
        <div className="fs-askpage-note">
          <h2>No phone number here yet</h2>
          <p>There’s no confirmed number or email for Five Star sales, so for now the question form is the only way in.</p>
          <p>
            Need someone today? Try{" "}
            <a href={HEAD_OFFICE} target="_blank" rel="noopener noreferrer">
              Triple J’s head office
            </a>
            .
          </p>
        </div>
      </div>
      <Art name="tenderloin" className="fs-askpage-art" />
    </section>
  );
}
