import { Link } from "react-router";
import { EmptyCup } from "../art/EmptyCup";

export function MissingPage() {
  return (
    <section className="tbs-missing">
      <div className="tbs-wrap">
        <EmptyCup />
        <div>
          <h1>Nothing in this cup.</h1>
          <p>That page doesn’t exist. The full list does.</p>
          <Link className="tbs-button" data-tone="gold" to="/archway/range">
            See what we carry
          </Link>
          <Link className="tbs-go" to="/archway">
            Back to the start
          </Link>
        </div>
      </div>
    </section>
  );
}
