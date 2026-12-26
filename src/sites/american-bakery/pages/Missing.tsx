import { Link } from "react-router";
import { Still } from "../art/Still";

export function MissingPage() {
  return (
    <section className="ab-missing">
      <div className="ab-wrap">
        <h1>This page isn’t here</h1>
        <p>
          The bread is, though. <Link to="/american-bakery/bread">See the full list</Link> or <Link to="/american-bakery">go back to the start</Link>.
        </p>
      </div>
      <Still className="ab-missing-art" image="crumbs" flat="crumbs" label="A bag of croutons and a bag of bread crumbs on a wooden board." sizes="(max-width: 899px) 100vw, 640px" />
    </section>
  );
}
