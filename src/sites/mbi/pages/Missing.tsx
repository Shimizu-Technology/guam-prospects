import { Link } from "react-router";

export function MissingPage() {
  return (
    <div className="mbi-missing mbi-wrap">
      <h1>Nothing on this table.</h1>
      <p>The page you’re after isn’t here.</p>
      <p>
        <Link to="/mbi/range">See what we carry</Link> or <Link to="/mbi">go back to the start</Link>.
      </p>
    </div>
  );
}
