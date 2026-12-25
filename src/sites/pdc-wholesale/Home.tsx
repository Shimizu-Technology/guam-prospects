import { Link } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { BASE, countRoom, countShelf, OFFICE, ROOMS, SLUG, TOTAL, type Room } from "./data";
import { CutDrawing, type CutName } from "./Cuts";
import { DrawnAisle, DrawnDoors, DrawnPanel, DrawnTrucks } from "./Drawn";
import { useAsk, useRoomLinks } from "./hooks";
import { NextRoom, RollDoor, ShelfList } from "./parts";
import { Scene } from "./Scene";

const room = (id: string) => ROOMS.find((r) => r.id === id) as Room;

const PORK_CUTS: CutName[] = ["Menudo", "Pancit", "Steak", "Bulgogi"];
/** A few names from each dry shelf, all in the published catalog. */
const DRY_SHELVES: Record<string, string> = {
  rice: "Diamond G Calrose, 5 to 50 lb bags",
  sauces: "Denanche’ hot sauce, Mars Masterfoods dressings and portion cups, Nutella",
  bread: "Franz loaves and bagels, King’s Hawaiian rolls",
  cookies: "Arnott’s Tim Tam, Farmbake, Monte, Lemon Crisp",
  chips: "Orion Turtle Chips, Heartland, Juantonio tortilla chips",
  chocolate: "Snickers, M&M’s, Twix, Violet Crumble",
  candy: "Skittles, Sour Patch, Nerds, Mike & Ike",
  gum: "Extra, Eclipse, Wrigley, Mentos",
  drinks: "OKF, C2O coconut water, PRIME Hydration",
};
const FISH = [
  "Hasa Hasa",
  "Lapu Lapu, Brown",
  "Lapu Lapu, Red Seniorita",
  "Salay Ginto Mackerel",
  "Salay Batang Mackerel",
  "Galunggong",
  "Tanigue (Wahoo)",
  "Talakitok (Trevally)",
  "Rabbit Fish",
  "Prawns",
];
const FISH_SHORT: Record<string, string> = {
  "Lapu Lapu, Brown": "Brown Lapu Lapu",
  "Lapu Lapu, Red Seniorita": "Red Lapu Lapu",
  "Salay Ginto Mackerel": "Salay Ginto",
  "Salay Batang Mackerel": "Salay Batang",
  "Tanigue (Wahoo)": "Tanigue",
  "Talakitok (Trevally)": "Talakitok",
};

export function HomePage() {
  useRoomLinks();
  const ask = useAsk();

  return (
    <>
      <section className="hero">
        <Scene
          image="doors"
          width={1365}
          height={2048}
          focus={[0.5, 0.6]}
          phoneFocus={[0.5, 0.9]}
          marks="doorsWide"
          phoneMarks="doorsPhone"
          priority
          sizes="(max-width: 699px) 112vw, 100vw"
          alt="PDC Wholesale's three banana ripening rooms in Dededo, behind yellow roll-up doors marked B1, B2 and B3. B1 is raised, with banana cases stacked inside."
          drawn={<DrawnDoors />}
        />
        <div className="hero-strip">
          <h1>
            <span className="sr">Walk in. </span>
            Wholesale food for Guam’s hotels, restaurants and stores. Walk the building, or look up any of {TOTAL} items.
          </h1>
          <div className="hero-go">
            <Link className="btn" to={`${BASE}/items`}>
              Find an item
            </Link>
            <a className="btn" data-line="" href="#ripening">
              Start walking
            </a>
          </div>
        </div>
      </section>

      <section className="floor ripening" id="ripening">
        <div className="wrap ripening-in">
          <RollDoor mark="B2" label="Ripening room door B2">
            <SitePhoto
              slug={SLUG}
              name="bananas"
              alt="A forklift carrying a pallet of Dole Premium Bananas through the warehouse"
              sizes="(max-width: 899px) 180vw, 60vw"
              fallback={<DrawnPanel tone="door" label="A stack of banana cases" />}
            />
          </RollDoor>
          <div className="ripening-text">
            <h2>Three rooms just for ripening bananas</h2>
            <p>They’re the yellow doors, B1 to B3. The cases on the forklift are Dole Premium Bananas, 40&nbsp;lb each. Tell us how many cases you go through and how ripe you like them.</p>
            <button
              type="button"
              className="btn"
              onClick={() =>
                ask({
                  title: "Ask about bananas",
                  about: [
                    ["Item", "Dole Premium Bananas"],
                    ["Case", "40 lb"],
                  ],
                  question: "How ripe can you send them, and what’s the case price?",
                })
              }
            >
              Ask about bananas
            </button>
          </div>
        </div>
        <NextRoom to="cold">Cold storage</NextRoom>
      </section>

      <section id="cold" aria-labelledby="cold-title">
        <Scene
          image="cold"
          width={2048}
          height={1365}
          focus={[0.5, 0.92]}
          phoneFocus={[0.37, 1]}
          marks="cold"
          sizes="(max-width: 699px) 220vw, 100vw"
          alt="A cold-storage aisle with egg cases stacked three racks high and cartons of juice on the right"
          drawn={
            <DrawnAisle
              width={2048}
              height={1365}
              vanish={[860, 760]}
              sides={["left", "right"]}
              floor="#5b5d58"
              wall="#b9ae98"
              upright="#d8cfbd"
              label="A cold-storage aisle with cases stacked three racks high"
            />
          }
        />
        <div className="cream">
          <div className="wrap split">
            <div className="split-text">
              <h2 id="cold-title">19,000 square feet of cold storage</h2>
              <p>Potatoes, onions, eggs, juice, and the berries that come in by air. The freezer lines are here too, from corn on the cob to ice cream by the gallon.</p>
              <SitePhoto
                slug={SLUG}
                name="potatoes"
                alt="Cold-room racks holding cases of Golden Russet potatoes above pallets of onions in red mesh sacks"
                sizes="(max-width: 899px) 100vw, 40vw"
                className="tall"
                fallback={<DrawnPanel tone="wall" label="Cold-room wall" />}
              />
            </div>
            <ShelfList room={room("cold")} />
          </div>
          <NextRoom to="meat">Meat plant</NextRoom>
        </div>
      </section>

      <section id="meat" className="meat" aria-labelledby="meat-title">
        <div className="meat-photo">
          <SitePhoto
            slug={SLUG}
            name="meat"
            alt="Gloved hands guiding a frozen bone-in cut through a bandsaw"
            sizes="(max-width: 699px) 190vw, 100vw"
            fallback={<DrawnPanel tone="steel" label="Stainless wall of the meat plant" />}
          />
        </div>
        <div className="wrap split">
          <div className="split-text">
            <h2 id="meat-title">The saw is in the building</h2>
            <p>Our USDA-certified meat plant runs more than 50,000&nbsp;lb a month. It portions, makes specialty cuts, repacks, and prepares private label to your spec.</p>
            <Link className="btn" to={`${BASE}/cut`}>
              Ask for a cut
            </Link>
          </div>
          <div>
            <h3>Boneless pork butt already comes four ways</h3>
            <ul className="cuts">
              {PORK_CUTS.map((cut) => (
                <li key={cut}>
                  <button
                    type="button"
                    onClick={() =>
                      ask({
                        title: `Ask about ${cut.toLowerCase()} cut`,
                        about: [["Item", `Pork Butt Boneless (${cut} Cut)`]],
                        question: "Is this available, and what’s the case price?",
                      })
                    }
                  >
                    <CutDrawing cut={cut} />
                    {cut}
                  </button>
                </li>
              ))}
            </ul>
            <ShelfList room={room("meat")} only={["beef", "pork", "poultry", "seafood"]} />
          </div>
        </div>
      </section>

      <section className="fish" aria-labelledby="fish-title">
        <div className="wrap">
          <h2 id="fish-title">Fresh Philippine fish, ordered a week ahead</h2>
          <ul>
            {FISH.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() =>
                    ask({
                      title: `Ask about ${FISH_SHORT[name] ?? name}`,
                      about: [
                        ["Item", `${name}, fresh Philippine`],
                        ["Order rule", "1 week ahead, 25 lb or more, can be mixed"],
                      ],
                      question: "Can you get this for next week, and what’s the price per pound?",
                    })
                  }
                >
                  {FISH_SHORT[name] ?? name}
                </button>
              </li>
            ))}
          </ul>
          <p>The order has to come to 25&nbsp;lb or more, and you can mix the fish to get there. It all depends on what’s available. Touch one to ask.</p>
        </div>
      </section>

      <section id="veg" className="veg" aria-labelledby="veg-title">
        <div className="veg-photo">
          <SitePhoto
            slug={SLUG}
            name="lettuce"
            alt="Chopped lettuce sealed in clear bags printed with the PDC Wholesale logo, packed in a blue crate"
            sizes="(max-width: 899px) 100vw, 50vw"
            fallback={<DrawnPanel tone="crate" label="A blue produce crate" />}
          />
        </div>
        <div className="veg-text">
          <h2 id="veg-title">Let us do the chopping</h2>
          <p>The vegetable line trims, preps and custom-labels. These bags are chopped lettuce, packed under our own name.</p>
          <blockquote>
            <p>“…with our products being <span className="nowrap">pre-cut</span> it makes things much easier.”</p>
            <footer>Infusion Coffee &amp; Tea</footer>
          </blockquote>
          <Link className="btn" to={`${BASE}/cut?kind=vegetables`}>
            Ask for prepped vegetables
          </Link>
          <Link className="text-link" to={`${BASE}/items?shelf=vegetables`}>
            See all {countShelf("vegetables")} vegetables
          </Link>
          <NextRoom to="dry">Dry aisles</NextRoom>
        </div>
      </section>

      <section id="dry" aria-labelledby="dry-title">
        <Scene
          image="dry"
          width={1365}
          height={2048}
          focus={[0.5, 0.97]}
          phoneFocus={[0, 1]}
          marks="dry"
          sizes="100vw"
          className="scene-dry"
          alt="A dry-goods aisle: red and green racks four pallets high under orange roof trusses, with polished concrete alongside"
          drawn={
            <DrawnAisle
              width={1365}
              height={2048}
              vanish={[230, 1340]}
              sides={["right"]}
              floor="#56544c"
              wall="#2c3a36"
              upright="#9b2f2b"
              label="A dry-goods aisle with pallet racks on the right"
            />
          }
        />
        <div className="cream">
          <div className="wrap dry">
            <h2 id="dry-title">{countRoom(room("dry"))} items down the dry aisles</h2>
            <ul className="aisles">
              {room("dry").shelves.map((shelf) => (
                <li key={shelf.id}>
                  <Link to={`${BASE}/items?shelf=${shelf.id}`}>
                    <b>{shelf.label}</b>
                    <span>{DRY_SHELVES[shelf.id]}</span>
                    <span className="num">
                      {countShelf(shelf.id)}
                      <span className="sr"> items</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="aside">
              Milk-Bone, Meow Mix and Suntory BOSS Coffee are key brands here too. Their items aren’t in the printed catalog, so{" "}
              <button
                type="button"
                className="text-link"
                onClick={() =>
                  ask({
                    title: "Ask about a brand",
                    about: [["Brands", "Milk-Bone, Meow Mix, Suntory BOSS Coffee"]],
                    question: "Which items do you carry from ",
                  })
                }
              >
                ask what’s available
              </button>
              .
            </p>
          </div>
          <NextRoom to="docks">Docks</NextRoom>
        </div>
      </section>

      <section id="docks" aria-labelledby="docks-title">
        <Scene
          image="fleet"
          width={1356}
          height={1356}
          focus={[0.5, 0.98]}
          phoneFocus={[0.45, 1]}
          marks="docks"
          pale
          sizes="(max-width: 699px) 120vw, 100vw"
          alt="PDC Wholesale refrigerated trucks lined up in the yard below a limestone cliff"
          drawn={<DrawnTrucks />}
        />
        <div className="yellow">
          <div className="wrap docks-in">
            <h2 id="docks-title">Six docks and 17 delivery vehicles</h2>
            <div>
              <p>Eleven are refrigerated trucks. The fleet has GPS tracking and temperature monitoring. We also ship to the CNMI, the FSM and the Marshall Islands.</p>
              <p className="big-links">
                <a href={OFFICE.tel}>{OFFICE.phone}</a>
                <a href={`mailto:${OFFICE.email}`}>{OFFICE.email}</a>
              </p>
              <Link className="text-link" to={`${BASE}/contact`}>
                Hours, address and export
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
