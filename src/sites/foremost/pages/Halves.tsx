import type { ReactNode } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { Coke, CowArt, HideEdge, Spot, SpotCrop } from "../art/art";
import { Drink, Drinks } from "../art/Drinks";
import { Cutout } from "../art/LazyCutout";
import { hasPack } from "../art/packs";
import { COKE_LINES } from "../data";
import { SLUG } from "../places";
import { useAsk, useKeep } from "../useAsk";

/** Turned so its widest part is low, behind the smallest bottle. */
const UNDER_WATER = [-0.9165, 0.5989, -0.4767, -0.9345, 120.0388, 71.8411];

/** The names buyers ask for first. The rest are one tap away. */
const TOP = ["coke-cans", "diet-coke-cans", "sprite-cans", "barqs-cans", "fanta-orange-cans", "fanta-strawberry-cans", "powerade-punch-bottles"].flatMap((id) => COKE_LINES.filter((p) => p.id === id));
const shown = TOP.every((p) => hasPack(p.id));
/** What the search lists for that name, with the very pack they tapped at the top. */
const findIt = (name: string, id?: string) => `/${SLUG}/products?q=${encodeURIComponent(name.replace("’", ""))}${id ? `&first=${id}` : ""}`;
const FORMS: Record<string, string> = { Cans: "cans", Bottles: "bottles", packaged: "packaged" };
const formsOf = (name: string) => {
  const forms = [...new Set(COKE_LINES.filter((p) => p.name === name).map((p) => FORMS[p.kind ?? ""] ?? FORMS[p.group] ?? p.group))].join(", ");
  return forms.charAt(0).toUpperCase() + forms.slice(1);
};

function OwnLine({ className, to, title, text, link, children }: { className: string; to: string; title: string; text: ReactNode; link: string; children: ReactNode }) {
  const keep = useKeep();
  return (
    <article className={`own ${className}`}>
      <div className="own-art">{children}</div>
      <div className="own-text">
        <h3>{title}</h3>
        <p>{text}</p>
        <Link className="more" to={keep(`/${SLUG}/products?show=${to}`)}>
          {link}
        </Link>
      </div>
    </article>
  );
}

/** Home, under the opening. */
export function Halves({ pictures }: { pictures: boolean }) {
  const ask = useAsk();
  const keep = useKeep();
  return (
    <>
      <section className="line">
        <h2 className="line-title">The Foremost half</h2>
        <OwnLine className="own-milk" to="milk" title="Milk" text={<>Whole and <span className="nowrap">1% low-fat</span>, ultra-pasteurized. Both come in quarts and four-quart packs, and 1% in 250&nbsp;mL cartons too.</>} link="See milk">
          <Spot shape="cheek" flip />
          {pictures && (
            <>
              <Cutout now name="milk-whole-gallon" tint="#1f3f9d" alt="Pack of four Foremost whole milk quarts" />
              <Cutout now name="milk-lowfat-quart" tint="#45bfbb" alt="Foremost 1% low-fat milk quart" />
              <Cutout name="milk-lowfat-250" tint="#45bfbb" alt="" className="own-more" />
            </>
          )}
        </OwnLine>
        <OwnLine className="own-ice" to="ice-cream" title="Ice cream" text="Indulgence, in seven flavors. Banana Susana is banana ice cream with swirls of premium chocolate." link="See all seven">
          <Spot shape="shoulder" turn={180} />
          {pictures && (
            <>
              <Cutout name="tub-banana" tint="#e81820" alt="Tub and scoop of Indulgence Banana Susana ice cream" />
              <Cutout name="tub-mint" tint="#e81820" alt="" className="own-more" />
            </>
          )}
        </OwnLine>
        <OwnLine className="own-water" to="water" title="Water" text="Quench purified water, from a 350&nbsp;mL bottle to a 6&nbsp;L jug." link="See water">
          <Spot shape="cheek" m={UNDER_WATER} />
          {pictures && (
            <>
              <Cutout name="quench-6l" tint="#a9d0ec" alt="Quench 6 liter jug" />
              <Cutout name="quench-15l" tint="#a9d0ec" alt="Quench 1.5 liter bottle" />
              <Cutout name="quench-350" tint="#a9d0ec" alt="Quench 350 milliliter bottle" />
            </>
          )}
        </OwnLine>
        <OwnLine className="own-coffee" to="coffee" title="Iced coffee" text="Foremost Blend in 240&nbsp;mL cans: Classic, Cappuccino, Mocha and Espresso. Super Coffee too." link="See coffee">
          <SpotCrop shape="cheek" flip className="own-photo">
            {pictures && (
              <SitePhoto
                slug={SLUG}
                name="blend"
                alt="A hand holding a can of Foremost Blend Classic iced coffee"
                sizes="(max-width: 699px) 400px, 640px"
                fallback={
                  <span className="own-cans">
                    <Cutout name="blend-classic" tint="#c4691d" alt="Blend Classic can" />
                    <Cutout name="blend-cappuccino" tint="#e8d3a0" alt="Blend Cappuccino can" />
                    <Cutout name="blend-mocha" tint="#74391a" alt="Blend Mocha can" />
                  </span>
                }
              />
            )}
          </SpotCrop>
        </OwnLine>
        <p className="line-also">
          We also carry <Link to={keep(`/${SLUG}/products?show=dairy`)}>f’real shakes, Crystal Creamery and McColl’s</Link>.
        </p>
      </section>

      <section className="coke on-dark">
        <HideEdge />
        <div className="coke-in">
          <div className="coke-head">
            <h2>
              The <Coke /> half
            </h2>
            <p>
              <Coke /> Beverage Co. (Guam) and <Coke /> Beverage Co. (Micronesia) hold the exclusive distribution rights for <Coke /> products in Guam, the CNMI, Palau, the FSM and the Marshall Islands.
            </p>
          </div>
          <figure className="coke-photo">
            <SpotCrop shape="shoulder" turn={180}>
              {pictures && (
                <SitePhoto slug={SLUG} name="trucks" alt="Two red Coca-Cola trucks parked under a large Enjoy Coca-Cola sign on a pale warehouse wall" sizes="(max-width: 640px) 108vw, 700px" fallback={<span className="crop-blank" />} />
              )}
            </SpotCrop>
            <figcaption>Coca-Cola trucks in an earlier photo</figcaption>
          </figure>
          {shown ? (
            <Drinks className="drinks-home">
              {TOP.map((p) => (
                <li key={p.id}>
                  <Link to={keep(findIt(p.name, p.id))}>
                    {pictures ? <Drink id={p.id} /> : <span className="drink-art" />}
                    <strong>{p.name}</strong>
                  </Link>
                </li>
              ))}
            </Drinks>
          ) : (
            <ul className="names">
              {TOP.map(({ name }) => (
                <li key={name}>
                  <Link to={keep(findIt(name))}>
                    <strong>{name}</strong> <span>{formsOf(name)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="coke-more">
            <p>
              <Link className="btn-white" to={keep(`/${SLUG}/products#coca-cola`)}>
                <span>
                  See the <Coke /> list
                </span>
              </Link>
            </p>
            <p>We also offer dispensers and display materials.</p>
            <button type="button" className="more" onClick={() => ask("dispensers")}>
              Ask about dispensers
            </button>
          </div>
        </div>
      </section>

      <section className="house">
        <SpotCrop shape="cheek" className="house-photo">
          {pictures && (
            <SitePhoto slug={SLUG} name="warehouse" alt="Our Barrigada Heights warehouse from the air, with solar panels on the roof and red Foremost trucks in the yard" sizes="(max-width: 699px) 510px, 860px" fallback={<span className="crop-blank"><CowArt /></span>} />
          )}
        </SpotCrop>
        <div className="house-text">
          <h2>Both halves share one warehouse.</h2>
          <p>Our Barrigada Heights building has a large ambient warehouse and temperature-controlled cold storage. Solar panels went on the roof in 2023. We also have a branch in Saipan.</p>
          <p>We supply restaurants, stores and the U.S. military, and we’ve supplied Government of Guam agencies.</p>
          <p className="btns">
            <Link className="btn-black" to={keep(`/${SLUG}/contact`)}>
              Contact us
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
