import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";
import { useModalFocus } from "../../templates/distributor/useModalFocus";
import { DrawnDoor } from "./Drawn";
import { BASE, countRoom, countShelf, NAME, OFFICE, SLUG, type Room } from "./data";
import { useMenu, useMenuStep, useScrolledPast } from "./hooks";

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
      {pairs && <AllCell room={room} />}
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
          {countRoom(room)}
          <span className="sr"> items</span>
        </span>
      </Link>
    </li>
  );
}

/** The room's name, hung over its photo. The other rooms have theirs painted on the floor. */
export function RoomSign({ children }: { children: ReactNode }) {
  return <p className="sign">{children}</p>;
}

/* ---- The moment: a ripening-room door you pull up ---- */

/** Far enough down to read the number and the sign, far enough up to see what's inside. */
const RESTING = 0.36;
/** As far as it goes. Only the handle stays in view, whole, below the rail: 48px of button, 6px of door edge, and 14px clear. */
const OPEN = 0.86;

export function RollDoor({ mark, children }: { mark: string; children: ReactNode }) {
  const [lift, setLift] = useState(RESTING);
  const [dragging, setDragging] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; lift: number; moved: boolean; last: { y: number; at: number }; speed: number } | null>(null);
  const isOpen = lift > 0.62;

  /** A mouse can take the door anywhere. A finger only taps it, so a swipe that starts on it, or on its handle, scrolls the page. */
  function start(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || e.pointerType !== "mouse") return;
    drag.current = { y: e.clientY, lift, moved: false, last: { y: e.clientY, at: e.timeStamp }, speed: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e: ReactPointerEvent<HTMLDivElement>) {
    const from = drag.current;
    if (!from || !frame.current) return;
    const by = from.y - e.clientY;
    if (Math.abs(by) > 5) {
      from.moved = true;
      setDragging(true);
    }
    from.speed = (from.last.y - e.clientY) / Math.max(1, e.timeStamp - from.last.at);
    from.last = { y: e.clientY, at: e.timeStamp };
    if (from.moved) setLift(Math.min(OPEN, Math.max(0, from.lift + by / frame.current.clientHeight)));
  }
  function end(e: ReactPointerEvent<HTMLDivElement>) {
    const from = drag.current;
    if (from?.moved) {
      const flick = e.timeStamp - from.last.at < 90 && Math.abs(from.speed) > 0.5 ? Math.sign(from.speed) : 0;
      const wasOpen = from.lift > 0.62;
      // Past a third of the way, or on a flick, it runs the rest, like the real thing.
      setLift((now) => {
        const third = Math.abs(now - from.lift) > (OPEN - RESTING) / 3;
        if (wasOpen) return flick < 0 || (third && flick === 0) ? (now < 0.2 ? 0 : Math.min(now, RESTING)) : OPEN;
        return flick > 0 || (now > from.lift && third && flick === 0) ? OPEN : flick < 0 || now < 0.2 ? 0 : Math.min(now, RESTING);
      });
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
      {/* The whole door answers a tap. The button is the way in for a keyboard, and says what a tap does. */}
      <div
        className="roll-door"
        style={{ transform: `translateY(max(${-lift * 100}%, 68px - 100%))` }}
        onClick={() => {
          if (!drag.current?.moved) setLift(isOpen ? RESTING : OPEN);
        }}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <DrawnDoor mark={mark} />
        <button
          type="button"
          className="roll-pull"
          aria-expanded={isOpen}
        >
          <span>
            {isOpen ? "Lower" : "Lift"} door {mark}
          </span>
        </button>
      </div>
      <span className="roll-head" aria-hidden="true" />
    </div>
  );
}
