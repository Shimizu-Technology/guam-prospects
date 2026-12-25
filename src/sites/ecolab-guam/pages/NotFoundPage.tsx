import { Link } from "react-router";
import { BASE } from "../data";

export function NotFoundPage() {
  return (
    <section className="eg-missing">
      <div className="eg-missing-strip" aria-hidden="true">
        <span className="eg-stop-pad" />
      </div>
      <h1>No reading here.</h1>
      <p>There’s no page at this address.</p>
      <div className="eg-actions">
        <Link className="eg-button" to={BASE}>
          Check a strip
        </Link>
        <Link className="eg-link" to={`${BASE}/products`}>
          See the products
        </Link>
      </div>
    </section>
  );
}
