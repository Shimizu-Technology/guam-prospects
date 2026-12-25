import { Link } from "react-router";
import { HOME, sheetById, type Sheet } from "../data";
import { Page, Strip } from "../parts";

const orange = sheetById("produce") as Sheet;

export default function MissingPage() {
  return (
    <Page title="Page not found" sheet={orange}>
      <Strip sheet={orange} title="There’s no page here">
        <p>
          Try the <Link to={`${HOME}/sheets`}>price sheets</Link>, the <Link to={`${HOME}/breads`}>breads and pastries</Link> or <Link to={`${HOME}/contact`}>hours and contact</Link>.
        </p>
      </Strip>
    </Page>
  );
}
