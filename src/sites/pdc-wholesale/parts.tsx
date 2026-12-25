import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";
import { useModalFocus } from "../../templates/distributor/useModalFocus";
import { BASE, countShelf, NAME, OFFICE, ROOMS, SLUG, type Room } from "./data";

/* ---- Header: a door that's been rolled up. The menu is the same door coming down. ---- */

const PAGES = [
  { to: `${BASE}/items`, label: "Find an item" },
  { to: `${BASE}/cut`, label: "Cut to order" },
  { to: `${BASE}/contact`, label: "Contact" },
];

function Logo() {
  const hasLogo = Boolean(getPrivateImage(SLUG, "logo"));
  return (
    <Link to={BASE} className="logo" aria-label={`${NAME}, start of the walk`}>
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
  useModalFocus(true, panel, onClose);
  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);
  return (
    <div className="menu-back" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} className="menu ribs" role="dialog" aria-modal="true" aria-label="Menu" tabIndex={-1}>
        <button type="button" className="menu-close" onClick={onClose}>
          Close
        </button>
        <nav aria-label="Rooms">
          <ul className="menu-rooms">
            {[...ROOMS.slice(0, 3), { id: "veg", name: "Vegetable line" }, ...ROOMS.slice(3), { id: "docks", name: "Docks" }].map((room) => (
              <li key={room.id}>
                <Link to={`${BASE}#${room.id}`} onClick={onClose}>
                  {room.name}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="menu-pages">
            {PAGES.map((page) => (
              <li key={page.to}>
                <Link to={page.to} onClick={onClose}>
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
function SlimBar({ onMenu }: { onMenu: () => void }) {
  const { pathname } = useLocation();
  const [past, setPast] = useState(false);
  useEffect(() => {
    const opening = document.querySelector("[data-site='pdc-wholesale'] .hero") ?? document.querySelector("[data-site='pdc-wholesale'] .hd");
    if (!opening) return;
    const watch = new IntersectionObserver(([entry]) => setPast(entry ? !entry.isIntersecting && entry.boundingClientRect.top < 0 : false));
    watch.observe(opening);
    return () => watch.disconnect();
  }, [pathname]);
  return (
    <div className="slim ribs" data-on={past || undefined} inert={!past}>
      <Link to={`${BASE}/items`}>Find an item</Link>
      <button type="button" aria-haspopup="dialog" onClick={onMenu}>
        Menu
      </button>
    </div>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  // The search box stays at the top of its own page, so it doesn't need the bar.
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
      <button type="button" className="hd-menu" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        Menu
      </button>
      {!searching && <SlimBar onMenu={() => setOpen(true)} />}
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
          <Link to={BASE}>Walk the building</Link>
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

/* ---- What's kept in a room ---- */

export function ShelfList({ room, only }: { room: Room; only?: string[] }) {
  const shelves = only ? room.shelves.filter((shelf) => only.includes(shelf.id)) : room.shelves;
  return (
    <ul className="shelves">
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

/** A road arrow and the name of the next room, painted on the floor. */
export function NextRoom({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a className="next" href={`#${to}`}>
      <svg viewBox="0 0 60 90" aria-hidden="true">
        <path d="M20 0h20v52h20L30 90 0 52h20z" />
      </svg>
      <span>{children}</span>
    </a>
  );
}

/* ---- The moment: a ripening-room door you pull up ---- */

const RESTING = 0.36;
/** As far as it goes. The bottom 110px stay in view, so the handle is always in reach. */
const OPEN = 0.9;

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
      <div className="roll-door" style={{ transform: `translateY(max(${-lift * 100}%, 110px - 100%))` }}>
        <span className="roll-mark" aria-hidden="true">
          {mark}
        </span>
        <span className="roll-window" aria-hidden="true" />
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
            {isOpen ? "Pull it down" : "Pull it up"}
            <span className="sr">: {label}</span>
          </span>
        </button>
      </div>
      <span className="roll-head" aria-hidden="true" />
    </div>
  );
}
