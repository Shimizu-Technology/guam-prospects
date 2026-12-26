import { Link } from "react-router";
import { Drawing } from "../art/Drawing";
import { paintCrumbs } from "../art/scenes";

export function MissingPage() {
  return (
    <section className="ab-missing">
      <div className="ab-wrap">
        <h1>This page isn’t here</h1>
        <p>
          The bread is, though. <Link to="/american-bakery/bread">See the full list</Link> or <Link to="/american-bakery">go back to the start</Link>.
        </p>
      </div>
      <Drawing className="ab-missing-art" paint={paintCrumbs} label="A drawing of a bag of bread crumbs, with some spilled beside it." />
    </section>
  );
}
