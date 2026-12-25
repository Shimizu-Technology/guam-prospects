import { twoStores } from "../art/groupScenes";
import { Still } from "../art/Still";
import { BUSINESS, STORES } from "../data";

export function StoresPage() {
  return (
    <section className="ab-stores">
      <div className="ab-wrap">
        <h1>
          Two stores, <span>open every day</span>
        </h1>
      </div>
      <Still className="ab-stores-art" make={twoStores} label="Drawing of two Pullman loaves on one board, the first whole and the second sliced." />
      <div className="ab-wrap">
        <ul>
          {STORES.map((s) => (
            <li key={s.name}>
              <h2>{s.name}</h2>
              <p>{s.what}</p>
              <p className="ab-hours">{s.hours}</p>
              <address>
                {s.address[0]}
                <br />
                {s.address[1]}
              </address>
              <a href={s.map} target="_blank" rel="noopener noreferrer">
                Get directions<span className="ab-hidden"> to the {s.name} store</span>
              </a>
            </li>
          ))}
        </ul>
        <div className="ab-office">
          <h2>Office</h2>
          <address>
            {BUSINESS.office[0]}
            <br />
            {BUSINESS.office[1]}
          </address>
          <a className="ab-phone" href={BUSINESS.tel}>
            {BUSINESS.phone}
          </a>
        </div>
      </div>
    </section>
  );
}
