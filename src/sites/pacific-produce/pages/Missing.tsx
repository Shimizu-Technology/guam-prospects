import { Link } from "react-router";
import { Steel } from "../art";
import { SLUG } from "../data";
import { place } from "../layout";
import { Page } from "../parts";

export default function Missing() {
  return (
    <Page name="missing" title="Page not found">
      <div className="counter">
        <div className="service"><Steel phone="phone" desktop="desktop" className="tray" sizes="100vw" priority turns="early">
          <div className="tray-text on-steel" style={place(["phone", "text"], ["desktop", "text"])}>
            <h1>Nothing on this tray.</h1>
            <p>That page doesn’t exist.</p>
            <Link to={`/${SLUG}/list`} className="text-link">
              Open the food list
            </Link>
          </div>
        </Steel></div>
      </div>
    </Page>
  );
}
