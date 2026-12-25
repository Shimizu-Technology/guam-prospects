import { Link } from "react-router";
import { Art } from "./Art";

const BASE = "/pacific-grocers";

export function NotFoundPage() {
  return (
    <section className="pg-missing" aria-labelledby="pg-404-title">
      <div className="pg-missing-picture">
        <Art name="shelf-wide" mobileName="shelf-phone" priority />
      </div>
      <div className="pg-missing-tag">
        <h1 id="pg-404-title">Nothing on this shelf.</h1>
        <p>That page isn’t here. Start from the front, or look at what we’ve featured.</p>
        <div className="pg-tag-do">
          <Link to={BASE} className="pg-btn">
            Go to the front
          </Link>
          <Link to={`${BASE}/lines`} className="pg-quiet">
            Featured items
          </Link>
        </div>
      </div>
    </section>
  );
}
