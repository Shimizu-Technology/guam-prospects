import { useAsk } from "../ask";
import { ADDRESS, CNMI, GUAM } from "../hours";
import { Painting } from "../Painting";

export function ContactPage() {
  const ask = useAsk();
  const write = (island: "guam" | "cnmi") => ask({ title: "Write to MBI", about: [["About", "A general question"]], question: "", island });
  return (
    <>
      <div className="mbi-band" data-shows="contact">
        <Painting name="contact" width={1600} height={267} priority="high" />
      </div>
      <h1 className="mbi-title">
        <span className="mbi-wrap">Call the island you’re on</span>
      </h1>
      <div className="mbi-contact mbi-wrap">
        {[
          { ...GUAM, name: "Guam", island: "guam" as const },
          { ...CNMI, name: "Northern Marianas", island: "cnmi" as const },
        ].map((place) => (
          <section key={place.name}>
            <h2>{place.name}</h2>
            <a className="mbi-number" href={place.tel}>
              {place.phone}
            </a>
            <p>Fax {place.fax}</p>
            {place.island === "guam" && (
              <p>
                {ADDRESS.street}
                <br />
                {ADDRESS.town}
              </p>
            )}
            {place.island === "guam" && (
                <a className="mbi-textlink" href="https://www.google.com/maps/search/?api=1&query=545+Chalan+Machaute+Street+Maite+Guam+96910" target="_blank" rel="noopener noreferrer">
                  Open in Maps
                </a>
            )}
            <button type="button" className="mbi-textlink" onClick={() => write(place.island)}>
              Write a question to {place.island === "guam" ? "Guam" : "the Northern Marianas"}
            </button>
          </section>
        ))}
        <p className="mbi-contact-note">Asking about a product? Have its name and the size you use ready. For opening hours, call.</p>
      </div>
    </>
  );
}
