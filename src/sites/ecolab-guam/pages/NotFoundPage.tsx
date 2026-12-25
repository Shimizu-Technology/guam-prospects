import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <section style={{ paddingBlock: "clamp(48px, 8vw, 96px)" }}>
      <div className="eg-wrap" style={{ maxWidth: "680px" }}>
        <p className="eg-mono" style={{ margin: 0, fontSize: "0.85rem", color: "var(--eg-blue-dark)" }}>
          404 · PAGE NOT FOUND
        </p>
        <h1 className="eg-h1" style={{ marginTop: "10px" }}>
          That page is not in this Ecolab Guam preview.
        </h1>
        <p style={{ margin: "14px 0 0", color: "var(--eg-muted)" }}>
          Use the sanitizer strip reader, search the 17 documented Ecolab U.S. lines, view the EPA label ranges, or
          check the Harmon branch contact page.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "24px" }}>
          <Link to="/ecolab-guam" className="eg-btn eg-btn-primary">
            Go to strip check
          </Link>
          <Link to="/ecolab-guam/programs" className="eg-btn eg-btn-outline">
            Programs &amp; codes
          </Link>
          <Link to="/ecolab-guam/ranges" className="eg-btn eg-btn-outline">
            Label ranges
          </Link>
          <Link to="/ecolab-guam/branch" className="eg-btn eg-btn-outline">
            Harmon branch
          </Link>
        </div>
      </div>
    </section>
  );
}
