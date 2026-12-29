import { Link } from "react-router";
import { asking } from "./asks";
import { ABOUT_TOTAL, BASE, countRoom, countShelf, OFFICE, ROOMS, SLUG, type Room } from "./data";
import { CutWord, type CutName } from "./Cuts";
import { Doors } from "./Doors";
import { DrawnCrate, DrawnRack, DrawnSaw, DrawnTrucks } from "./Drawn";
import { useAsk } from "./hooks";
import { Later } from "./Later";
import { AllCell, Count, RoomSign, ShelfList } from "./parts";
import { Scene } from "./Scene";

const room = (id: string) => ROOMS.find((r) => r.id === id) as Room;

const PORK_CUTS: CutName[] = ["Menudo", "Pancit", "Steak", "Bulgogi"];
/** A few names from each dry shelf, all in the published catalog. */
const DRY_SHELVES: Record<string, string> = {
  rice: "Diamond G Calrose, 5 to 50 lb bags",
  sauces: "Denanche’ hot sauce, Mars Masterfoods dressings and single-serve portions, Nutella",
  bread: "Franz loaves and bagels, King’s Hawaiian rolls",
  cookies: "Arnott’s Tim Tam, Farmbake, Monte, Lemon Crisp",
  chips: "Orion Turtle Chips, Heartland, Juantonio tortilla chips",
  chocolate: "Snickers, M&M’s, Twix, Violet Crumble",
  candy: "Skittles, Sour Patch, Nerds, Mike & Ike",
  gum: "Extra, Eclipse, Wrigley, Mentos",
  drinks: "OKF, C2O coconut water, PRIME Hydration",
};
export function HomePage() {
  const ask = useAsk();

  return (
    <>
      <section className="hero">
        <div className="front">
          <Doors />
          <p className="front-note">PDC uses all three rooms to ripen bananas. Here the doors open sections of the list.</p>
        </div>
        <div className="hero-strip">
          <h1>Wholesale food for Guam’s hotels, restaurants and stores</h1>
          <p>Open a door to browse by section, or search {ABOUT_TOTAL} items. Call or email to order.</p>
          <div className="hero-go">
            <Link className="btn" to={`${BASE}/items`}>
              Find an item
            </Link>
            <Link className="btn" data-line="" to={`${BASE}/cut`}>
              Cut to order
            </Link>
          </div>
        </div>
      </section>

      <section className="ripening" id="ripening" aria-labelledby="ripening-title">
        <div className="wrap ripening-in">
          <h2 id="ripening-title">Three rooms just for ripening bananas</h2>
          <div>
            <p>They’re B1 to B3, behind the yellow doors. Dole Premium bananas come in 40&nbsp;lb cases. They’re not in the printed catalog, so ask what’s in.</p>
            <button
              type="button"
              className="btn"
              data-dark=""
              onClick={() =>
                ask({
                  title: "Ask about bananas",
                  about: [
                    ["Item", "Dole Premium Bananas"],
                    ["Case", "40 lb"],
                  ],
                  ...asking("", "How ripe are they when they go out, and what’s the case price?"),
                })
              }
            >
              Ask about bananas
            </button>
          </div>
        </div>
      </section>

      <section id="cold" className="cream" aria-labelledby="cold-title">
        <div className="wrap stock">
          <div className="stock-text">
            <h2 id="cold-title">19,000 square feet of cold storage</h2>
            <p>This is where the eggs, juice, potatoes and onions sit. We also carry frozen, from corn on the cob to ice cream by the gallon.</p>
            <ShelfList room={room("cold")} pairs />
            <Link className="text-link all-link" data-solo="" to={`${BASE}/items?room=cold`}>
              See all {countRoom(room("cold"))} chilled and frozen items
            </Link>
          </div>
          <div className="stock-photo">
            <Later
              slug={SLUG}
              name="potatoes"
              mobileName="onions"
              alt="Cold-room racks holding cases of Golden Russet potatoes beside pallets of onions in red mesh sacks"
              sizes="(max-width: 899px) 100vw, 42vw"
              fallback={<DrawnRack label="Cold-room racks with cases above and sacks of onions below" />}
            />
          </div>
        </div>
      </section>

      <section id="dry" className="cream" aria-labelledby="dry-title">
        <div className="wrap dry">
          <h2 id="dry-title">{countRoom(room("dry"))} dry goods, snacks and drinks</h2>
          <ul className="aisles">
            {room("dry").shelves.map((shelf) => (
              <li key={shelf.id}>
                <Link to={`${BASE}/items?shelf=${shelf.id}`}>
                  <b>{shelf.label}</b>
                  <span>{DRY_SHELVES[shelf.id]}</span>
                  <span className="num">
                    <Count of={countShelf(shelf.id)} />
                  </span>
                </Link>
              </li>
            ))}
            <AllCell room={room("dry")} />
          </ul>
          <Link className="text-link all-link" data-solo="" to={`${BASE}/items?room=dry`}>
            See all {countRoom(room("dry"))} dry goods, snacks and drinks
          </Link>
          <div className="aside">
            <p>We also list Milk-Bone, Meow Mix and Suntory BOSS Coffee among our key brands.</p>
            <button
              type="button"
              className="text-link"
              data-solo=""
              onClick={() =>
                ask({
                  title: "Ask about a brand",
                  about: [["Brands", "Milk-Bone, Meow Mix, Suntory BOSS Coffee"]],
                  ...asking("", "Which of their items can I get, and in what case sizes?"),
                })
              }
            >
              Ask what’s available
            </button>
          </div>
        </div>
      </section>

      <section id="meat" className="meat" aria-labelledby="meat-title">
        <div className="meat-top">
          <div className="meat-photo">
            <RoomSign>Meat plant</RoomSign>
            <Later
              slug={SLUG}
              name="meat"
              alt="Gloved hands guiding a frozen bone-in cut through a bandsaw"
              sizes="(max-width: 899px) 190vw, 100vw"
              fallback={<DrawnSaw />}
            />
          </div>
          <div className="meat-text">
            <h2 id="meat-title">The saw is in the building</h2>
            <p>Our USDA-certified meat plant runs more than 50,000&nbsp;lb a month. It portions, makes specialty cuts, repacks, and prepares private label to your spec.</p>
            <ShelfList room={room("meat")} only={["beef", "pork", "poultry", "seafood"]} pairs />
            <Link className="btn" data-dark="" to={`${BASE}/cut`}>
              Ask for a cut
            </Link>
          </div>
        </div>
        <div className="wrap four">
          <h3>Boneless pork butt already comes four ways. Pick one to ask.</h3>
          <ul>
            {PORK_CUTS.map((cut) => (
              <li key={cut}>
                <button
                  type="button"
                  onClick={() =>
                    ask({
                      title: `Ask about ${cut.toLowerCase()} cut`,
                      about: [["Item", `Pork Butt Boneless (${cut} Cut)`]],
                      ...asking("", "Is this available, how is it packed, and what’s the price?"),
                    })
                  }
                >
                  <CutWord cut={cut} />
                  <span className="sr">{cut} cut</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="fish" className="fish" aria-labelledby="fish-title">
        <div className="wrap">
          <h2 id="fish-title">Fresh Philippine seafood, ordered a week ahead</h2>
          <div>
            <p className="fish-names">Hasa Hasa, brown and red Lapu Lapu, Salay Ginto, Salay Batang, Galunggong, Tanigue, Talakitok, Rabbit Fish and prawns.</p>
            <p>The order has to come to 25&nbsp;lb or more, and you can mix items to get there. It all depends on what’s available.</p>
            <Link className="btn" to={`${BASE}/items?shelf=philippine`}>
              Pick a fish to ask
            </Link>
          </div>
        </div>
      </section>

      <section id="veg" className="veg" aria-labelledby="veg-title">
        <div className="veg-text">
          <h2 id="veg-title">Let us do the chopping</h2>
          <p>The vegetable line trims, preps and custom-labels. These bags are chopped lettuce, packed under our own name.</p>
          <Link className="btn" to={`${BASE}/cut?kind=vegetables`}>
            Ask for prepped vegetables
          </Link>
        </div>
        <div className="veg-photo">
          <RoomSign>Vegetable line</RoomSign>
          <Later
            slug={SLUG}
            name="lettuce"
            alt="Chopped lettuce sealed in clear bags printed with the PDC Wholesale logo, packed in a blue crate"
            sizes="(max-width: 899px) 100vw, 50vw"
            fallback={<DrawnCrate />}
          />
        </div>
      </section>

      <section id="fleet" aria-labelledby="fleet-title">
        <Scene
          image="fleet"
          width={1356}
          height={1356}
          focus={[0.5, 0.92]}
          marks="fleet"
          pale
          sizes="100vw"
          later
          alt="PDC Wholesale refrigerated trucks lined up in the yard below a limestone cliff"
          drawn={<DrawnTrucks />}
        />
        <div className="sage">
          <div className="wrap fleet-in">
            <h2 id="fleet-title">17 delivery vehicles and six docks</h2>
            <div>
              <p>Eleven are refrigerated trucks. The fleet has GPS tracking and temperature monitoring. We also ship to the CNMI, the FSM and the Marshall Islands.</p>
              <p className="big-links">
                <a href={OFFICE.tel}>{OFFICE.phone}</a>
                <a href={`mailto:${OFFICE.email}`}>{OFFICE.email}</a>
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
