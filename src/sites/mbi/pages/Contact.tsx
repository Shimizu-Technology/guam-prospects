import { useAsk } from "../ask";
import { ADDRESS, CNMI, CNMI_MAIL, GUAM } from "../hours";
import { Painting } from "../Painting";

const PLACES = [
  { ...GUAM, name: "Guam", island: "guam", kind: "Address", lines: [ADDRESS.street, ADDRESS.town] },
  { ...CNMI, name: "Saipan and the Northern Marianas", island: "cnmi", kind: "Mail", lines: [CNMI_MAIL.box, CNMI_MAIL.town] },
] as const;

export function ContactPage() {
  const ask = useAsk();
  return (
    <>
      <div className="mbi-band" data-shows="contact">
        <Painting name="contact" width={1600} height={267} priority="high" />
      </div>
      <h1 className="mbi-title">
        <span className="mbi-wrap">Call the island you’re on</span>
      </h1>
      <div className="mbi-contact mbi-wrap">
        {PLACES.map((place) => (
          <section key={place.island}>
            <h2>{place.name}</h2>
            <a className="mbi-number" href={place.tel}>
              {place.phone}
            </a>
            <dl>
              <div>
                <dt>Fax</dt>
                <dd>{place.fax}</dd>
              </div>
              <div>
                <dt>{place.kind}</dt>
                <dd>
                  {place.lines[0]}
                  <br />
                  {place.lines[1]}
                  {place.island === "guam" && (
                    <>
                      <br />
                      <a className="mbi-textlink" href="https://www.google.com/maps/search/?api=1&query=545+Chalan+Machaute+Street+Maite+Guam+96910" target="_blank" rel="noopener noreferrer">
                        Open in Maps
                      </a>
                    </>
                  )}
                </dd>
              </div>
            </dl>
            <button type="button" className="mbi-button" onClick={() => ask({ title: "Ask a question", about: [], question: "", island: place.island })}>
              Write to {place.island === "guam" ? "Guam" : "Saipan"}
            </button>
          </section>
        ))}
        <p className="mbi-contact-note">
          Email for both offices:{" "}
          <a className="mbi-textlink" href="mailto:info@servingtheislands.com">
            info@servingtheislands.com
          </a>
        </p>
        <p className="mbi-contact-note">Asking about a product? Have its name and the size you use ready. For opening hours, call.</p>
      </div>
    </>
  );
}
