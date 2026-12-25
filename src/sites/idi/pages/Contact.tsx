import { Desks, Holidays } from "../Hours";
import { ACCOUNTING, ADDRESS, INFO_EMAIL, SALES, sheetById, type Sheet } from "../data";
import { Page, Strip } from "../parts";

const cover = sheetById("air") as Sheet;
const MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("International Distributors, 151 Boman Street, Barrigada, Guam 96913")}`;

export default function ContactPage() {
  return (
    <Page title="Hours and contact" sheet={cover}>
      <Strip sheet={cover} title="Hours and contact">
        <p>
          <a href={MAP} target="_blank" rel="noopener noreferrer">
            {ADDRESS[0]}
            <br />
            {ADDRESS[1]}
          </a>
        </p>
      </Strip>
      <div className="id-wrap reach">
        {[SALES, ACCOUNTING].map((c) => (
          <section key={c.label}>
            <h2>{c.label}</h2>
            <a className="reach-phone" href={c.tel}>
              {c.phone}
            </a>
            <a href={`mailto:${c.email}`}>{c.email}</a>
            <p>Fax {c.fax}</p>
          </section>
        ))}
        <section>
          <h2>Anything else</h2>
          <a href={`mailto:${INFO_EMAIL}`}>{INFO_EMAIL}</a>
        </section>
      </div>
      <div className="id-wrap visit visit-page">
        <div>
          <h2>Office and pick-up hours</h2>
          <Holidays />
        </div>
        <Desks />
      </div>
    </Page>
  );
}
