import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigationType } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { BASE, countRoom, ROOMS, SLUG } from "./data";
import { DOORS, FRONT, POSTS, type DoorId } from "./bays";
import { DrawnDoor, DrawnDoors, DrawnRoom } from "./Drawn";

const count = (id: string) => countRoom(ROOMS.find((room) => room.id === id) ?? { id, name: "", shelves: [] });

/** The room, not the door: only the first of these is what the real door opens on. */
const INSIDE: Record<DoorId, { name: string; more: string; to: string; go: string; goes: string }> = {
  bananas: { name: "Ripening rooms", more: "Dole Premium bananas", to: "/items?shelf=bananas", go: "See bananas", goes: "" },
  cold: { name: "Cold storage", more: "19,000 square feet", to: "/items?room=cold", go: `See ${count("cold")} items`, goes: ", chilled and frozen" },
  dry: { name: "Dry goods", more: "Snacks and drinks too", to: "/items?room=dry", go: `See ${count("dry")} items`, goes: ": dry goods, snacks and drinks" },
};

const place = ([x, y, width, height]: readonly number[] = []): CSSProperties => ({
  left: `${((x ?? 0) / FRONT.width) * 100}%`,
  top: `${((y ?? 0) / FRONT.height) * 100}%`,
  width: `${((width ?? 0) / FRONT.width) * 100}%`,
  height: `${((height ?? 0) / FRONT.height) * 100}%`,
});

/** Which room they were looking into, for the way Back from the list. */
let left: DoorId | null = null;
/** The first door lifts a little by itself, once. */
let shown = false;

/**
 * The opening: PDC's own photo with its three yellow doors down. Tap one and it goes up in its tracks while the view
 * moves in; tap again and it comes down. The still page is one photo. Each door moves only once its room is here.
 */
export function Doors() {
  const back = useNavigationType() === "POP";
  const [open, setOpen] = useState<DoorId | null>(() => (back ? left : null));
  const [ready, setReady] = useState<Partial<Record<DoorId, boolean>>>({});
  const [peek, setPeek] = useState(false);
  const scene = useRef<HTMLDivElement>(null);
  const at = DOORS.find(({ id }) => id === open);

  const look = (id: DoorId | null) => {
    shown = true;
    setPeek(false);
    left = id;
    setOpen(id);
  };

  useEffect(() => {
    if (!back) left = null;
  }, [back]);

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
    check();
    root.addEventListener("load", check, true);
    return () => {
      gone = true;
      root.removeEventListener("load", check, true);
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

  // Escape shuts it from anywhere: Safari doesn't move the focus to a button that's clicked.
  useEffect(() => {
    if (!open) return;
    const shut = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector('dialog[open], [role="dialog"]')) return;
      if (scene.current?.contains(document.activeElement)) {
        scene.current.querySelector<HTMLElement>(`button[data-door="${open}"]`)?.focus({ preventScroll: true });
      }
      look(null);
    };
    document.addEventListener("keydown", shut);
    return () => document.removeEventListener("keydown", shut);
  }, [open]);

  return (
    <div
      ref={scene}
      className="scene doors"
      data-open={open ?? undefined}
      style={{ "--ar": FRONT.width / FRONT.height, ...(at && { "--cx": (at.box[0] + at.box[2] / 2) / FRONT.width, "--cy": (at.box[1] + at.box[3]) / FRONT.height }) } as CSSProperties}
      // Anywhere in the picture shuts the open door, so a second tap on the same spot always does.
      onClick={(e) => open && !(e.target as HTMLElement).closest("a, button") && look(null)}
    >
      <div className="scene-in">
        <SitePhoto
          slug={SLUG}
          name="doors-shut"
          alt="Three yellow roll-up doors in PDC Wholesale's Dededo warehouse. Room names are painted on them for this site: bananas, cold and dry."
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
            aria-label={`Look inside: ${INSIDE[id].name}`}
            // With one open, Tab goes on to its room's link. The others are out of view.
            tabIndex={open && open !== id ? -1 : undefined}
            aria-expanded={open === id}
            aria-controls={`inside-${id}`}
            onClick={() => look(open === id ? null : id)}
          />
        ))}
      </div>
      {DOORS.map(({ id }) => {
        const { name, more, to, go, goes } = INSIDE[id];
        return (
          <div key={id} id={`inside-${id}`} className="inside" data-on={open === id || undefined} inert={open !== id}>
            <p>
              <b>{name}</b>
              <span>{more}</span>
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
