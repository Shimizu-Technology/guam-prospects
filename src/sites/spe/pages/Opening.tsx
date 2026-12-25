import { opening as copy } from "../copy";
import { line } from "../goods";
import { useSite } from "../lang";
import { Masthead, Prose } from "../parts";
import { OtherAsk, Shelf } from "../Shelf";
import { SiteLink } from "../SiteLink";
import { Restaurant } from "../art/Places";

export function Opening() {
  const { t, ask } = useSite();
  return (
    <>
      <Masthead
        wide
        title={t(copy.title)}
        lead={t(copy.lead)}
        action={
          <button type="button" className="spe-button" onClick={() => ask({ topic: "opening" })}>
            {t(copy.ask)}
          </button>
        }
        art={<Restaurant />}
      />
      <section className="spe-equip" data-place="equip">
        <Prose title={t(copy.equipTitle)}>
          <p>{t(copy.equipBody)}</p>
        </Prose>
        <Shelf
          found={[{ line: line("kitchen") }, { line: line("foodpack") }, { line: line("daily") }]}
          extra={<OtherAsk title={t(copy.elseTitle)} label={t(copy.elseAsk)} onClick={() => ask({ product: "" })} />}
        />
      </section>
      <section className="spe-tell" data-place="tell">
        <h2>{t(copy.tellTitle)}</h2>
        <ul>
          {copy.tell.map((entry) => (
            <li key={entry.en}>{t(entry)}</li>
          ))}
        </ul>
        <div className="spe-tell-more">
          <p>{t(copy.saipan)}</p>
          <SiteLink to="range" className="spe-link">
            {t(copy.stock)}
          </SiteLink>
        </div>
      </section>
    </>
  );
}
