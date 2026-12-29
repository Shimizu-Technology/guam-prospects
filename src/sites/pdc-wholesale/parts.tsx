import { useRef, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { useScrollLock } from "../../kit/scrollLock";
import { getPrivateImage } from "../../lib/privateAssets";
import { useModalFocus } from "../../templates/distributor/useModalFocus";
import { BASE, countRoom, countShelf, NAME, OFFICE, SLUG, type Room } from "./data";
import { useMenu, useMenuStep, useScrolledPast } from "./hooks";

/* ---- Header: a door that's been rolled up. The menu is the same door coming down. ---- */

/** The rooms down the front page. */
const WALK = [
  ["ripening", "Ripening rooms"],
  ["cold", "Cold storage"],
  ["dry", "Dry goods"],
  ["meat", "Meat plant"],
  ["fish", "Philippine seafood"],
  ["veg", "Vegetable line"],
  ["fleet", "Fleet"],
] as const;

const PAGES = [
  { to: `${BASE}/items`, label: "Find an item" },
  { to: `${BASE}/cut`, label: "Cut to order" },
  { to: `${BASE}/contact`, label: "Contact" },
];

function Logo({ inert }: { inert?: boolean }) {
  const hasLogo = Boolean(getPrivateImage(SLUG, "logo"));
  return (
    <Link to={BASE} inert={inert} className="logo" aria-label={`${NAME}, front page`}>
      {hasLogo ? (
        <SitePhoto slug={SLUG} name="logo" alt="" sizes="88px" priority />
      ) : (
        <span aria-hidden="true">
          PDC<small>Wholesale</small>
        </span>
      )}
    </Link>
  );
}

function DoorMenu({ onClose }: { onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const leave = useMenuStep(onClose);
  useModalFocus(true, panel, leave);
  useScrollLock();
  return (
    <div className="menu-back" onClick={(e) => e.target === e.currentTarget && leave()}>
      <div ref={panel} className="menu ribs" role="dialog" aria-modal="true" aria-label="Menu" tabIndex={-1}>
        <button type="button" className="menu-close" onClick={leave}>
          Close
        </button>
        <nav aria-label="Rooms">
          <ul className="menu-rooms">
            {WALK.map(([id, name]) => (
              <li key={id}>
                <Link to={`${BASE}#${id}`} replace onClick={onClose}>
                  {name}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="menu-pages">
            {PAGES.map((page) => (
              <li key={page.to}>
                <Link to={page.to} replace onClick={onClose}>
                  {page.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}

/** On a long page the header is soon far behind. This is its bottom slat, once the opening has scrolled away. */
function SlimBar() {
  const past = useScrolledPast();
  const { open, setOpen } = useMenu();
  return (
    <div className="slim ribs" data-on={past || undefined} inert={!past}>
      <nav aria-label="Main, while scrolling">
        <Link className="slim-home" to={BASE} aria-label={`${NAME}, front page`}>
          PDC
        </Link>
        {PAGES.map((page) => (
          <NavLink key={page.to} to={page.to}>
            {page.label}
          </NavLink>
        ))}
      </nav>
      <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        Menu
      </button>
    </div>
  );
}

export function Header() {
  const { open, setOpen } = useMenu();
  const { pathname } = useLocation();
  // Out of sight up the page, with the sticky bar in its place: nothing here should take focus.
  const past = useScrolledPast();
  // The search page keeps these links in its own sticky bar, beside the search box.
  const searching = pathname.replace(/\/$/, "") === `${BASE}/items`;
  return (
    <header className="hd ribs">
      <Logo inert={past} />
      <nav className="hd-links" aria-label="Main" inert={past}>
        {PAGES.map((page) => (
          <NavLink key={page.to} to={page.to}>
            {page.label}
          </NavLink>
        ))}
      </nav>
      <button type="button" className="hd-menu" inert={past} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        Menu
      </button>
      {!searching && <SlimBar />}
      {open && <DoorMenu onClose={() => setOpen(false)} />}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="ft">
      <div className="wrap ft-in">
        <p className="ft-name">
          {NAME}
          <span>Payless Distribution Center, the wholesale division of Pay-Less Markets, Inc.</span>
        </p>
        <address>
          <a href={OFFICE.tel}>{OFFICE.phone}</a>
          <a href={`mailto:${OFFICE.email}`}>{OFFICE.email}</a>
          <span>
            {OFFICE.street}, {OFFICE.town}
          </span>
          <span>Monday to Friday, 8:00&nbsp;am to 5:00&nbsp;pm</span>
        </address>
        <nav aria-label="Footer">
          <Link to={BASE}>Look around</Link>
          {PAGES.map((page) => (
            <Link key={page.to} to={page.to}>
              {page.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="wrap ft-end">
        <ShimizuCredit slug={SLUG} />
        <span>Not the official {NAME} site.</span>
        <span className="ft-brands">Brand names, logos and packages belong to their owners.</span>
      </div>
    </footer>
  );
}

/* ---- What's in a room ---- */

/** A number by a name. The word is only heard. */
export function Count({ of }: { of: number }) {
  return (
    <>
      {of}
      <span className="sr"> {of === 1 ? "item" : "items"}</span>
    </>
  );
}

export function ShelfList({ room, only, pairs }: { room: Room; only?: string[]; pairs?: boolean }) {
  const shelves = only ? room.shelves.filter((shelf) => only.includes(shelf.id)) : room.shelves;
  return (
    <ul className="shelves" data-pairs={pairs || undefined}>
      {shelves.map((shelf) => (
        <li key={shelf.id}>
          <Link to={`${BASE}/items?shelf=${shelf.id}`}>
            <span>{shelf.label}</span>
            <span className="num">
              <Count of={countShelf(shelf.id)} />
            </span>
          </Link>
        </li>
      ))}
      {pairs && !only && <AllCell room={room} />}
    </ul>
  );
}

/** Nine shelves, two across on a phone: the link to all of them takes the tenth place. Wider screens have it below. */
export function AllCell({ room }: { room: Room }) {
  return (
    <li className="all-cell">
      <Link to={`${BASE}/items?room=${room.id}`}>
        <b>See all</b>
        <span className="num">
          <Count of={countRoom(room)} />
        </span>
      </Link>
    </li>
  );
}

/** The room's name, hung over its photo. The other rooms have theirs painted on the floor. */
export function RoomSign({ children }: { children: ReactNode }) {
  return <p className="sign">{children}</p>;
}
