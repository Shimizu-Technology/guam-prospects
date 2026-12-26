import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";
import { useModalFocus } from "../../templates/distributor/useModalFocus";
import { BASE, countShelf, NAME, OFFICE, SLUG, type Room } from "./data";
import { openMenu, useMenu, useMenuStep, useScrolledPast } from "./hooks";

/* ---- Header: a door that's been rolled up. The menu is the same door coming down. ---- */

/** The rooms down the front page. */
const WALK = [
  ["ripening", "Ripening rooms"],
  ["cold", "Cold storage"],
  ["meat", "Meat plant"],
  ["fish", "Philippine seafood"],
  ["veg", "Vegetable line"],
  ["dry", "Dry goods"],
  ["fleet", "Fleet"],
] as const;

const PAGES = [
  { to: `${BASE}/items`, label: "Find an item" },
  { to: `${BASE}/cut`, label: "Cut to order" },
  { to: `${BASE}/contact`, label: "Contact" },
];

function Logo() {
  const hasLogo = Boolean(getPrivateImage(SLUG, "logo"));
  return (
    <Link to={BASE} className="logo" aria-label={`${NAME}, front page`}>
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
  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);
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
  const { setOpen } = useMenu();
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
      <button type="button" aria-haspopup="dialog" onClick={(e) => openMenu(e, setOpen)}>
        Menu
      </button>
    </div>
  );
}

export function Header() {
  const { open, setOpen } = useMenu();
  const { pathname } = useLocation();
  // The search page keeps these links in its own sticky bar, beside the search box.
  const searching = pathname.replace(/\/$/, "") === `${BASE}/items`;
  return (
    <header className="hd ribs">
      <Logo />
      <nav className="hd-links" aria-label="Main">
        {PAGES.map((page) => (
          <NavLink key={page.to} to={page.to}>
            {page.label}
          </NavLink>
        ))}
      </nav>
      <button type="button" className="hd-menu" aria-haspopup="dialog" aria-expanded={open} onClick={(e) => openMenu(e, setOpen)}>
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
      </div>
    </footer>
  );
}

/* ---- What's in a room ---- */

export function ShelfList({ room, only, pairs }: { room: Room; only?: string[]; pairs?: boolean }) {
  const shelves = only ? room.shelves.filter((shelf) => only.includes(shelf.id)) : room.shelves;
  return (
    <ul className="shelves" data-pairs={pairs || undefined}>
      {shelves.map((shelf) => (
        <li key={shelf.id}>
          <Link to={`${BASE}/items?shelf=${shelf.id}`}>
            <span>{shelf.label}</span>
            <span className="num">
              {countShelf(shelf.id)}
              <span className="sr"> items</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The room's name, hung over its photo. The other rooms have theirs painted on the floor. */
export function RoomSign({ children }: { children: ReactNode }) {
  return <p className="sign">{children}</p>;
}

/* ---- The moment: a ripening-room door you pull up ---- */

const RESTING = 0.44;
/** As far as it goes. Only the handle stays in view. */
const OPEN = 0.86;

export function RollDoor({ mark, children, label }: { mark: string; children: ReactNode; label: string }) {
  const [lift, setLift] = useState(RESTING);
  const [dragging, setDragging] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; lift: number; moved: boolean } | null>(null);
  const isOpen = lift > 0.62;

  function start(e: ReactPointerEvent<HTMLButtonElement>) {
    drag.current = { y: e.clientY, lift, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: ReactPointerEvent<HTMLButtonElement>) {
    const from = drag.current;
    if (!from || !frame.current) return;
    const by = from.y - e.clientY;
    if (Math.abs(by) > 5) {
      from.moved = true;
      setDragging(true);
    }
    if (from.moved) setLift(Math.min(OPEN, Math.max(0, from.lift + by / frame.current.clientHeight)));
  }
  function end() {
    if (drag.current?.moved) {
      // Let go past halfway and it runs the rest of the way, like the real thing.
      setLift((now) => (now > 0.55 ? OPEN : now < 0.2 ? 0 : now));
      // The click that follows a drag isn't a tap.
      setTimeout(() => (drag.current = null), 0);
    } else {
      drag.current = null;
    }
    setDragging(false);
  }

  return (
    <div className="roll" ref={frame} data-dragging={dragging || undefined}>
      <div className="roll-room">{children}</div>
      <div className="roll-door" style={{ transform: `translateY(max(${-lift * 100}%, 54px - 100%))` }}>
        <SitePhoto
          slug={SLUG}
          name="door"
          alt=""
          sizes="(max-width: 899px) 100vw, 50vw"
          className="roll-photo"
          fallback={
            <span className="roll-drawn" aria-hidden="true">
              <span className="roll-mark">{mark}</span>
              <span className="roll-window" />
            </span>
          }
        />
        <button
          type="button"
          className="roll-pull"
          aria-expanded={isOpen}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={end}
          onClick={() => {
            if (!drag.current?.moved) setLift(isOpen ? RESTING : OPEN);
          }}
        >
          <span>
            {isOpen ? "Pull it down" : `Pull up ${mark}`}
            <span className="sr">: {label}</span>
          </span>
        </button>
      </div>
      <span className="roll-head" aria-hidden="true" />
    </div>
  );
}
