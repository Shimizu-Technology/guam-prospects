import { Link } from "react-router";
import { Drawing } from "../art/Drawing";
import { paintCrumbs } from "../art/scenes";
import { useBreadAt } from "../useBreadAt";

export function MissingPage() {
  const breadAt = useBreadAt();
  return (
    <section className="ab-missing">
      <div className="ab-wrap">
        <h1>This page isn’t here</h1>
        <p>The bread is, though.</p>
        <p className="ab-missing-ways">
          <Link to={breadAt()}>See the full list</Link> <Link to="/american-bakery">Go back to the start</Link>
        </p>
      </div>
      <Drawing className="ab-missing-art" paint={paintCrumbs} label="A drawing of a few bread crumbs, all that’s left." />
    </section>
  );
}
