import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { Link, useLocation } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { BASE, countRoom, ROOMS, SLUG } from "./data";
import { startsMoving } from "./meant";
import { DOORS, FRONT, POSTS, TABS, type DoorId } from "./bays";
import { DrawnDoor, DrawnDoors, DrawnRoom } from "./Drawn";

const count = (id: string) => countRoom(ROOMS.find((room) => room.id === id) ?? { id, name: "", shelves: [] });

/** The room, not the door: only the first of these is what the real door opens on, and the others say so. */
const ELSEWHERE = "Elsewhere in our building";
const INSIDE: Record<DoorId, { name: string; lead?: string; more?: string; to: string; go: string; goes: string }> = {
  bananas: { name: "Ripening rooms", more: "Dole Premium bananas", to: "/items?shelf=bananas", go: "See bananas", goes: "" },
  cold: { name: "Cold storage", lead: ELSEWHERE, to: "/items?room=cold", go: `See ${count("cold")} items`, goes: ", chilled and frozen" },
  dry: { name: "Dry goods", lead: ELSEWHERE, to: "/items?room=dry", go: `See ${count("dry")} items`, goes: ": dry goods, snacks and drinks" },
};

const place = ([x, y, width, height]: readonly number[] = []): CSSProperties => ({
  left: `${((x ?? 0) / FRONT.width) * 100}%`,
  top: `${((y ?? 0) / FRONT.height) * 100}%`,
  width: `${((width ?? 0) / FRONT.width) * 100}%`,
  height: `${((height ?? 0) / FRONT.height) * 100}%`,
});

/** An open door is a step of its own in the history, as the menu is: Back shuts it, and Back from the list finds it open. */
const doorStep = () => (window.history.state as { pdcDoor?: DoorId } | null)?.pdcDoor ?? null;
/** These do their own job when they're tapped, whether a door is open or not. */
const DOES_ITS_OWN = "a, button, input, select, textarea, label, summary, dialog, [role=dialog], .menu, .menu-back, .kit-backdrop";
/** The first door lifts a little by itself, once. */
let shown = false;
/** The slowest second tap of a double tap, which is one tap. */
const AGAIN = 600;

/**
 * The opening: PDC's own photo with its three yellow doors down. Tap one and it goes up in its tracks while the view
 * moves in; tap again, or anywhere else, and it comes down. The still page is one photo. Nothing moves until that door's room is here.
 */
export function Doors() {
  const { key } = useLocation();
  /** The door they tapped, which may still be waiting for its room. */
  const [asked, setAsked] = useState<DoorId | null>(doorStep);
  /** Back from the list, the room is open as they left it, and doesn't open again. */
  const [still, setStill] = useState(asked !== null);
  const [ready, setReady] = useState<Partial<Record<DoorId, boolean>>>({});
  /** Its picture won't come. The door stays shut, and the way to its part of the list still works. */
  const [lost, setLost] = useState<Partial<Record<DoorId, boolean>>>({});
  const [peek, setPeek] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const tapped = useRef(-AGAIN);
  /** The step back that shuts a door takes a moment. A door tapped meanwhile gets its own step after it. */
  const leaving = useRef<{ next: DoorId | null } | null>(null);
  const open = asked && ready[asked] ? asked : null;
  const told = open ?? (asked && lost[asked] ? asked : null);
  const at = DOORS.find(({ id }) => id === open);

  const show = useCallback((id: DoorId | null) => {
    shown = true;
    setPeek(false);
    setStill(false);
    setAsked(id);
  }, []);
  const look = useCallback((id: DoorId | null) => {
    show(id);
    if (leaving.current) leaving.current.next = id;
    else if (id) window.history[doorStep() ? "replaceState" : "pushState"]({ ...window.history.state, pdcDoor: id }, "");
    else if (doorStep()) {
      leaving.current = { next: null };
      window.history.back();
    }
  }, [show]);
  // The logo's link comes to this same page as a new step, with the doors shut.
  const [at0, setAt0] = useState(key);
  if (at0 !== key) {
    setAt0(key);
    setAsked(doorStep());
  }
  const tap = (id: DoorId, e: MouseEvent) => {
    tapped.current = e.timeStamp;
    look(told === id ? null : id);
  };

  useEffect(() => {
    const onPop = () => {
      const next = leaving.current?.next;
      const ours = leaving.current !== null;
      leaving.current = null;
      if (!ours) show(doorStep());
      else if (next && !doorStep()) window.history.pushState({ ...window.history.state, pdcDoor: next }, "");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [show]);

  useEffect(() => {
    if (open) startsMoving();
  }, [open]);

  // A door's own picture and its room's both have to be here, and decoded, before it can move.
  useEffect(() => {
    const root = scene.current;
    if (!root) return;
    let gone = false;
    const check = () =>
      DOORS.forEach(({ id }) => {
        const pictures = [...root.querySelectorAll<HTMLImageElement>(`[data-bay="${id}"] img`)];
        if (pictures.some((img) => !img.complete || !img.naturalWidth)) return;
        Promise.all(pictures.map((img) => img.decode())).then(
          () => !gone && setReady((now) => (now[id] ? now : { ...now, [id]: true })),
          () => {},
        );
      });
    const missed = (e: Event) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>("[data-bay]")?.dataset.bay as DoorId | undefined;
      if (id) setLost((now) => ({ ...now, [id]: true }));
    };
    check();
    root.addEventListener("load", check, true);
    root.addEventListener("error", missed, true);
    return () => {
      gone = true;
      root.removeEventListener("load", check, true);
      root.removeEventListener("error", missed, true);
    };
  }, []);

  const canShow = !!ready.bananas;
  useEffect(() => {
    if (!canShow || shown || window.scrollY > 80 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let down = 0;
    const up = window.setTimeout(() => {
      if (shown || document.hidden || window.scrollY > 80) return;
      shown = true;
      setPeek(true);
      down = window.setTimeout(() => setPeek(false), 1500);
    }, 900);
    return () => {
      window.clearTimeout(up);
      window.clearTimeout(down);
    };
  }, [canShow]);

  // Escape shuts it from anywhere: Safari doesn't move the focus to a button that's clicked. So does a tap outside the picture.
  useEffect(() => {
    if (!asked) return;
    const shut = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector('dialog[open], [role="dialog"]')) return;
      if (scene.current?.contains(document.activeElement)) {
        scene.current.querySelector<HTMLElement>(`button[data-door="${asked}"]`)?.focus({ preventScroll: true });
      }
      look(null);
    };
    const outside = (e: globalThis.MouseEvent) => {
      const on = e.target as Element;
      if (scene.current?.contains(on) || on.closest(DOES_ITS_OWN) || document.querySelector('.menu, dialog[open], [role="dialog"]')) return;
      if (e.timeStamp - tapped.current > AGAIN) look(null);
    };
    document.addEventListener("keydown", shut);
    document.addEventListener("click", outside, true);
    return () => {
      document.removeEventListener("keydown", shut);
      document.removeEventListener("click", outside, true);
    };
  }, [asked, look]);

  return (
    <div
      ref={scene}
      className="scene doors"
      data-open={open ?? undefined}
      data-told={told ?? undefined}
      data-still={still || undefined}
      style={{ "--ar": FRONT.width / FRONT.height, ...(at && { "--cx": (at.box[0] + at.box[2] / 2) / FRONT.width, "--cy": (at.box[1] + at.box[3]) / FRONT.height }) } as CSSProperties}
      // Anywhere in the picture shuts the open door. The second tap of a double tap isn't one.
      onClick={(e) => told && e.timeStamp - tapped.current > AGAIN && !(e.target as HTMLElement).closest("a, button") && look(null)}
    >
      <div className="scene-in">
        <SitePhoto
          slug={SLUG}
          name="doors-shut"
          alt="Three yellow roll-up doors in PDC Wholesale's Dededo warehouse, numbered B1, B2 and B3."
          sizes="(max-width: 699px) 122vw, (orientation: portrait) 122vw, 66vw"
          priority
          className="scene-img"
          fallback={<DrawnDoors />}
        />
        {DOORS.map(({ id, box }, i) => (
          <div key={id} className="bay" data-bay={id} data-ready={ready[id]} data-up={open === id || undefined} data-peek={(peek && i === 0) || undefined} style={place(box)}>
            <div className="bay-room">
              <SitePhoto slug={SLUG} name={`room-${i + 1}`} alt="" sizes="(max-width: 699px) 78vw, 480px" className="bay-art" fallback={<DrawnRoom id={id} />} />
            </div>
            <div className="bay-door">
              <SitePhoto slug={SLUG} name={`door-${i + 1}`} alt="" className="bay-art" fallback={<DrawnDoor id={id} />} />
            </div>
          </div>
        ))}
        <div className="posts" style={place(POSTS)}>
          <SitePhoto slug={SLUG} name="doors-front" alt="" className="bay-art" />
        </div>
        {DOORS.map(({ id, box }) => (
          <button
            key={id}
            type="button"
            className="bay-tap"
            data-door={id}
            style={place(box)}
            aria-label={`${TABS[id]}: ${INSIDE[id].name.toLowerCase()}`}
            aria-busy={(asked === id && told !== id) || undefined}
            // With one open, Tab goes on to its room's link. The others are out of view.
            tabIndex={open && open !== id ? -1 : undefined}
            aria-expanded={told === id}
            aria-controls={`inside-${id}`}
            onClick={(e) => tap(id, e)}
          >
            <span className="bay-tab">{TABS[id]}</span>
          </button>
        ))}
      </div>
      {DOORS.map(({ id }) => {
        const { name, lead, more, to, go, goes } = INSIDE[id];
        return (
          <div key={id} id={`inside-${id}`} className="inside" data-on={told === id || undefined} inert={told !== id}>
            <p>
              {lead && <span>{lead}</span>}
              <b>{name}</b>
              {more && <span className="inside-more">{more}</span>}
            </p>
            <Link className="btn" to={`${BASE}${to}`}>
              {go}
              {goes && <span className="sr">{goes}</span>}
            </Link>
          </div>
        );
      })}
    </div>
  );
}
