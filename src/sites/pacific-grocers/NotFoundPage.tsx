import { Link } from "react-router";
import { Shelf } from "./Shelf";

const BASE = "/pacific-grocers";

export function NotFoundPage() {
  return (
    <section className="pg-missing" aria-labelledby="pg-404-title">
      <Shelf full />
      <div className="pg-missing-tag">
        <h1 id="pg-404-title">That page isn’t here.</h1>
        <p>Start from the front, or look at what we’ve featured.</p>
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
