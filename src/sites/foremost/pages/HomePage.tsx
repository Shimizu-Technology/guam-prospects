import { Link } from "react-router";
import { SitePhoto } from "../../../kit/SitePhoto";
import { Coke, CowArt, Cutout, HideEdge, Spot, SpotCrop } from "../art/art";
import { useAsk } from "../useAsk";
import { PRODUCTS, SLUG, type Product } from "../data";
import { HideMap } from "./HideMap";

const by = (id: string) => PRODUCTS.find((p) => p.id === id) as Product;

function Names({ items }: { items: Product[] }) {
  const ask = useAsk();
  return (
    <ul className="names">
      {items.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => ask(p.id)}>
            <strong>{p.name}</strong>{" "}
            {p.pack && <span>{p.pack.replace(" bag-in-box", "").replace(", 24 to a box", "").replace(", two 12-packs", "")}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}

function OwnLine({ className, to, title, text, link, children }: { className: string; to: string; title: string; text: string; link: string; children: React.ReactNode }) {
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
  const syrups = PRODUCTS.filter((p) => p.kind === "Fountain syrup");
  const teas = PRODUCTS.filter((p) => p.kind === "Tea concentrate");
  const packs = PRODUCTS.filter((p) => p.group === "packaged");
  return (
    <>
      <HideMap />

      <section className="line">
        <h2 className="line-title">The Foremost half</h2>
        <OwnLine className="own-milk" to="milk" title="Milk" text="Whole and 1% low-fat, ultra-pasteurized. Quarts, packs of four quarts, and 250&nbsp;mL cartons." link="See milk">
          <Spot shape="shoulder" />
          <Cutout name="milk-whole-gallon" tint="#1f3f9d" alt="Pack of four Foremost whole milk quarts" />
          <Cutout name="milk-lowfat-quart" tint="#45bfbb" alt="Foremost 1% low-fat milk quart" />
        </OwnLine>
        <OwnLine className="own-ice" to="ice-cream" title="Ice cream" text="Indulgence, in seven flavors. Banana Susana is a Guam favorite." link="See all seven">
          <Spot shape="shoulder" turn={180} />
          <Cutout name="tub-banana" tint="#e81820" alt="Tub and scoop of Indulgence Banana Susana ice cream" />
        </OwnLine>
        <OwnLine className="own-water" to="water" title="Water" text="Quench purified water, from a 350&nbsp;mL bottle to a 6&nbsp;L jug." link="See water">
          <Spot shape="cheek" />
          <Cutout name="quench-6l" tint="#a9d0ec" alt="Quench 6 liter jug" />
          <Cutout name="quench-15l" tint="#a9d0ec" alt="Quench 1.5 liter bottle" />
          <Cutout name="quench-600" tint="#a9d0ec" alt="Quench 600 milliliter bottle" />
        </OwnLine>
        <OwnLine className="own-coffee" to="coffee" title="Iced coffee" text="Foremost Blend in 240&nbsp;mL cans: Classic, Cappuccino, Mocha and Espresso. Super Coffee too." link="See coffee">
          <Spot shape="cheek" flip />
          <Cutout name="blend-classic" tint="#c4691d" alt="Blend Classic can" />
          <Cutout name="blend-cappuccino" tint="#e8d3a0" alt="Blend Cappuccino can" />
          <Cutout name="blend-mocha" tint="#74391a" alt="Blend Mocha can" />
          <Cutout name="blend-espresso" tint="#7b6f2f" alt="Blend Espresso can" />
        </OwnLine>
        <p className="line-also">
          We also carry <Link to={`/${SLUG}/products?show=dairy`}>Crystal Creamery, McColl’s and f’real shakes</Link>.
        </p>
      </section>

      <section className="coke on-dark">
        <HideEdge />
        <div className="coke-in">
          <header>
            <h2>
              The <Coke /> half
            </h2>
            <p>
              We hold the exclusive distribution rights for <Coke /> products in Guam, the CNMI, Palau, the FSM and the Marshall Islands.
            </p>
            <p>These are lines we supply. Tap a name to ask about it.</p>
          </header>
          <figure className="coke-photo">
            <SpotCrop shape="cheek" flip>
              <SitePhoto slug={SLUG} name="team" alt="Three employees in red Foremost and Coca-Cola shirts in front of pallets of Coca-Cola, Fanta and Dasani" sizes="(max-width: 899px) 100vw, 740px" fallback={<span className="crop-blank" />} />
            </SpotCrop>
            <figcaption>Some of our team, February 2022</figcaption>
          </figure>
          <div>
            <h3>For the fountain</h3>
            <Names items={[...syrups, ...teas, by("co2")]} />
          </div>
          <div>
            <h3>Cans and bottles</h3>
            <Names items={packs} />
            <Link className="more" to={`/${SLUG}/products?show=more`}>
              More Coca-Cola brands
            </Link>
          </div>
        </div>
      </section>

      <section className="house">
        <SpotCrop shape="cheek" className="house-photo">
          <SitePhoto slug={SLUG} name="warehouse" mobileName="warehouse-phone" alt="Our Barrigada Heights warehouse from the air, with solar panels on the roof and red Foremost trucks in the yard" sizes="(max-width: 899px) 120vw, 860px" fallback={<span className="crop-blank"><CowArt /></span>} />
        </SpotCrop>
        <div className="house-text">
          <h2>Both halves share one warehouse.</h2>
          <p>Barrigada Heights has a large ambient warehouse and temperature-controlled cold storage. Solar panels went on the roof in 2023.</p>
          <p>
            <strong>15 trucks</strong> are registered here: eight for Foremost, seven for <Coke /> Beverage Co.&nbsp;(Guam).
          </p>
          <p>We supply restaurants and stores around the island, the U.S. military, Guam Memorial Hospital and the Department of Corrections.</p>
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
