import type { ReactNode } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { Coke, CowArt, Cutout, HideEdge, Spot, SpotCrop } from "../art/art";
import { COKE_LINES, SLUG } from "../data";
import { useAsk } from "../useAsk";
import { HideMap } from "./HideMap";

/** The names buyers ask for first. The rest are one tap away. */
const TOP = ["Coca-Cola Classic", "Diet Coke", "Coke Zero Sugar", "Sprite", "Fanta Orange", "Barq’s Root Beer", "Powerade Mountain Blast", "Dasani"];
const FORMS: Record<string, string> = { Cans: "cans", Bottles: "bottles" };
const formsOf = (name: string) => {
  const forms = [...new Set(COKE_LINES.filter((p) => p.name === name).map((p) => FORMS[p.kind ?? ""] ?? "fountain"))].join(", ");
  return forms.charAt(0).toUpperCase() + forms.slice(1);
};

function OwnLine({ className, to, title, text, link, children }: { className: string; to: string; title: string; text: ReactNode; link: string; children: ReactNode }) {
  return (
    <article className={`own ${className}`}>
      <div className="own-art">{children}</div>
      <div className="own-text">
        <h3>{title}</h3>
        <p>{text}</p>
        <Link className="more" to={`/${SLUG}/products?show=${to}`}>
          {link}
        </Link>
      </div>
    </article>
  );
}

export function HomePage() {
  const ask = useAsk();
  return (
    <>
      <HideMap />

      <section className="line">
        <h2 className="line-title">The Foremost half</h2>
        <OwnLine className="own-milk" to="milk" title="Milk" text="Whole and 1% low-fat, ultra-pasteurized. Quarts, four-quart packs and 250&nbsp;mL cartons." link="See milk">
          <Spot shape="shoulder" />
          <Cutout name="milk-whole-gallon" tint="#1f3f9d" alt="Pack of four Foremost whole milk quarts" />
          <Cutout name="milk-lowfat-quart" tint="#45bfbb" alt="Foremost 1% low-fat milk quart" />
        </OwnLine>
        <OwnLine className="own-ice" to="ice-cream" title="Ice cream" text="Indulgence, in seven flavors. Banana Susana is banana ice cream with swirls of premium chocolate." link="See all seven">
          <Spot shape="shoulder" turn={180} />
          <Cutout name="tub-banana" tint="#e81820" alt="Tub and scoop of Indulgence Banana Susana ice cream" />
        </OwnLine>
        <OwnLine className="own-water" to="water" title="Water" text="Quench purified water, from a 350&nbsp;mL bottle to a 6&nbsp;L jug." link="See water">
          <Spot shape="cheek" />
          <Cutout name="quench-6l" tint="#a9d0ec" alt="Quench 6 liter jug" />
          <Cutout name="quench-15l" tint="#a9d0ec" alt="Quench 1.5 liter bottle" />
          <Cutout name="quench-350" tint="#a9d0ec" alt="Quench 350 milliliter bottle" />
        </OwnLine>
        <OwnLine className="own-coffee" to="coffee" title="Iced coffee" text="Foremost Blend in 240&nbsp;mL cans: Classic, Cappuccino, Mocha and Espresso. Super Coffee too." link="See coffee">
          <SpotCrop shape="cheek" flip className="own-photo">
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
          </SpotCrop>
        </OwnLine>
        <p className="line-also">
          We also carry <Link to={`/${SLUG}/products?show=dairy`}>Crystal Creamery, McColl’s and f’real shakes</Link>.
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
              <SitePhoto slug={SLUG} name="trucks" alt="Red Coca-Cola trucks parked outside a white warehouse, with palms and a hill behind" sizes="(max-width: 899px) 765px, 1080px" fallback={<span className="crop-blank" />} />
            </SpotCrop>
            <figcaption>Our Coca-Cola trucks</figcaption>
          </figure>
          <ul className="names">
            {TOP.map((name) => (
              <li key={name}>
                <Link to={`/${SLUG}/products?q=${encodeURIComponent(name.replace("’", ""))}`}>
                  <strong>{name}</strong> <span>{formsOf(name)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="coke-more">
            <p>
              <Link className="btn-white" to={`/${SLUG}/products#coca-cola`}>
                <span>
                  See all {COKE_LINES.length} <Coke /> lines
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
          <SitePhoto slug={SLUG} name="warehouse" alt="Our Barrigada Heights warehouse from the air, with solar panels on the roof and red Foremost trucks in the yard" sizes="(max-width: 699px) 510px, 860px" fallback={<span className="crop-blank"><CowArt /></span>} />
        </SpotCrop>
        <div className="house-text">
          <h2>Both halves share one warehouse.</h2>
          <p>Barrigada Heights has a large ambient warehouse, temperature-controlled cold storage and 15 trucks. Solar panels went on the roof in 2023.</p>
          <p>We supply restaurants, stores, the U.S. military and Government of Guam agencies.</p>
          <p className="btns">
            <Link className="btn-black" to={`/${SLUG}/contact`}>
              Contact us
            </Link>
          </p>
        </div>
      </section>
    </>
  );
}
