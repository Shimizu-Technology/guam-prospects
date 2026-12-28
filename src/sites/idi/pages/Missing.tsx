import { Link } from "react-router";
import { HOME, sheetById, type Sheet } from "../data";
import { Page, Strip } from "../parts";

const orange = sheetById("produce") as Sheet;

export function MissingPage() {
  return (
    <Page title="Page not found" sheet={orange}>
      <Strip sheet={orange} title="There’s no page here">
        <ul className="strip-links">
          <li>
            <Link to={`${HOME}/sheets`}>Price sheets</Link>
          </li>
          <li>
            <Link to={`${HOME}/breads`}>Breads and pastries</Link>
          </li>
          <li>
            <Link to={`${HOME}/contact`}>Hours and contact</Link>
          </li>
        </ul>
      </Strip>
    </Page>
  );
}
