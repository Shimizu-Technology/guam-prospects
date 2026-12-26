import { Link } from "react-router";
import { Still } from "../Art";
import { BASE } from "../data";

export function MissingPage() {
  return (
    <section className="fs-missing">
      <div className="fs-wrap">
        <h1>That page isn’t here.</h1>
        <Link className="fs-btn" to={`${BASE}/cuts`}>
          Find a cut or brand
        </Link>
      </div>
      <Still name="tomahawk-raw" className="fs-missing-art" drawn="fs-missing-art" lazy={false} />
    </section>
  );
}
