import { Link } from "react-router";

const BASE = "/pacific-grocers";

export function NotFoundPage() {
  return (
    <section className="pg-section-paper" aria-labelledby="pg-404-title">
      <div className="pg-wrap">
        <h1 id="pg-404-title" className="pg-display pg-h1">
          That shelf isn’t here.
        </h1>
        <p className="pg-prose">
          The page you asked for isn’t part of this Pacific Grocers concept. Start from the home shelf or browse the
          items we’ve featured.
        </p>
        <div className="pg-empty-actions" style={{ marginTop: 28 }}>
          <Link to={BASE} className="pg-btn">
            Back to home shelf
          </Link>
          <Link to={`${BASE}/lines`} className="pg-text-link">
            Featured items →
          </Link>
        </div>
      </div>
    </section>
  );
}
