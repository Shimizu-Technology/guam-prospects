import { useEffect, useRef } from "react";
import { Link, useLocation, useNavigationType } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { asking, FISH_QUESTION, FISH_RULE } from "./asks";
import { ABOUT_TOTAL, BASE, countRoom, countShelf, OFFICE, ROOMS, SLUG, type Room } from "./data";
import { CutWord, type CutName } from "./Cuts";
import { DrawnAisle, DrawnBananas, DrawnCrate, DrawnDoors, DrawnRack, DrawnSaw, DrawnTrucks } from "./Drawn";
import { useAsk } from "./hooks";
import { AllCell, RollDoor, RoomSign, ShelfList } from "./parts";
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
};

export function HomePage() {
  const ask = useAsk();
  // "Look around" lands on the door, and so does the keyboard. Tab goes on from there, and Back returns to the button.
  const { hash, key } = useLocation();
  const came = useNavigationType() !== "POP";
  const before = useRef(hash);
  const look = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    if (came && hash === "#ripening") document.querySelector<HTMLElement>(".ripening .roll-pull")?.focus({ preventScroll: true });
    if (!came && hash === "" && before.current === "#ripening") look.current?.focus({ preventScroll: true });
    before.current = hash;
  }, [came, hash, key]);

  return (
    <>
      <section className="hero">
        <Scene
          image="doors"
          width={1365}
          height={2048}
          focus={[0.5, 0.74]}
          phoneFocus={[0.5, 0.75]}
          marks="doorsWide"
          phoneMarks="doorsPhone"
          priority
          sizes="(max-width: 699px) 112vw, (orientation: portrait) 100vw, 62vw"
          alt="PDC Wholesale's three banana ripening rooms in Dededo, behind yellow roll-up doors marked B1, B2 and B3. B1 is raised, with banana cases stacked inside."
          drawn={<DrawnDoors />}
        />
        <div className="hero-strip">
          <h1>Wholesale food for Guam’s hotels, restaurants and stores</h1>
          <p>Look around our building online, or search {ABOUT_TOTAL} items. Call or email to order.</p>
          <div className="hero-go">
            <Link className="btn" to={`${BASE}/items`}>
              Find an item
            </Link>
            {/* A step the router knows, so Back returns here. */}
            <Link ref={look} className="btn" data-line="" to={`${BASE}#ripening`}>
              Look around
            </Link>
          </div>
        </div>
      </section>

      <section className="floor ripening" id="ripening">
        <div className="wrap ripening-in">
          <RollDoor mark="B2">
            <SitePhoto
              slug={SLUG}
              name="bananas"
              alt="A forklift carrying a pallet of Dole Premium Bananas through the warehouse"
              sizes="(max-width: 899px) 180vw, 930px"
              fallback={<DrawnBananas />}
            />
          </RollDoor>
          <div className="ripening-text">
            <h2>Three rooms just for ripening bananas</h2>
            <p>They’re the yellow doors, B1 to B3. Dole Premium bananas come in 40&nbsp;lb cases. Not in the printed catalog, so ask what’s in.</p>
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
                  ...asking("", "How ripe are they when they go out, and what’s the case price?"),
                })
              }
            >
              Ask about bananas
            </button>
          </div>
        </div>
      </section>

      <section id="cold" aria-labelledby="cold-title">
        <Scene
          image="cold"
          width={2048}
          height={1365}
          focus={[0.5, 1]}
          phoneFocus={[0.33, 1]}
          marks="cold"
          sizes="(max-width: 699px) 180vw, (max-width: 899px) 130vw, 100vw"
          alt="A cold-storage aisle with egg cases stacked three racks high and cartons of juice on the right"
          drawn={
            <DrawnAisle
              width={2048}
              height={1365}
              vanish={[312, 790]}
              sides={["left", "right"]}
              floor="#5b5d58"
              wall="#b9ae98"
              upright="#d8cfbd"
              label="A cold-storage aisle with cases stacked three racks high"
            />
          }
        />
        <div className="cream">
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
              <SitePhoto
                slug={SLUG}
                name="potatoes"
                alt="Cold-room racks holding cases of Golden Russet potatoes above pallets of onions in red mesh sacks"
                sizes="(max-width: 899px) 100vw, 42vw"
                fallback={<DrawnRack label="Cold-room racks with cases above and sacks of onions below" />}
              />
            </div>
          </div>
        </div>
      </section>

      <section id="meat" className="meat" aria-labelledby="meat-title">
        <div className="meat-top">
          <div className="meat-photo">
            <RoomSign>Meat plant</RoomSign>
            <SitePhoto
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
            <ShelfList room={room("meat")} only={["beef", "pork", "poultry"]} />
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
          <div className="fish-rule">
            <h2 id="fish-title">Fresh Philippine seafood, ordered a week ahead</h2>
            <p>The order has to come to 25&nbsp;lb or more, and you can mix items to get there. It all depends on what’s available.</p>
          </div>
          <ul className="fish-list">
            {FISH.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() =>
                    ask({
                      title: `Ask about ${FISH_SHORT[name] ?? name}`,
                      about: [
                        ["Item", `${name}, fresh Philippine`],
                        ["Order rule", FISH_RULE],
                      ],
                      ...asking("", FISH_QUESTION),
                    })
                  }
                >
                  <span>{FISH_SHORT[name] ?? name}</span>
                  <span className="cue">Ask</span>
                </button>
              </li>
            ))}
          </ul>
          <Link className="text-link" data-solo="" to={`${BASE}/items?shelf=seafood`}>
            See {countShelf("seafood")} more seafood items, from shrimp to lobster tail
          </Link>
        </div>
      </section>

      <section id="veg" className="veg" aria-labelledby="veg-title">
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
          <Link className="text-link" data-solo="" to={`${BASE}/items?shelf=vegetables`}>
            See all {countShelf("vegetables")} vegetables
          </Link>
        </div>
        <div className="veg-photo">
          <RoomSign>Vegetable line</RoomSign>
          <SitePhoto
            slug={SLUG}
            name="lettuce"
            alt="Chopped lettuce sealed in clear bags printed with the PDC Wholesale logo, packed in a blue crate"
            sizes="(max-width: 899px) 100vw, 50vw"
            fallback={<DrawnCrate />}
          />
        </div>
      </section>

      <section id="dry" aria-labelledby="dry-title">
        <Scene
          image="dry"
          width={1365}
          height={2048}
          focus={[0.5, 1]}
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
            <h2 id="dry-title">{countRoom(room("dry"))} dry goods, snacks and drinks</h2>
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
              <AllCell room={room("dry")} />
            </ul>
            <p className="names">Names in here: Arnott’s, Orion, Heartland, Snickers, M&amp;M’s, Skittles, Mentos, Nutella, Denanche’, C2O, PRIME and OKF.</p>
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
              <Link className="text-link" data-solo="" to={`${BASE}/contact`}>
                Hours, address and export
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
