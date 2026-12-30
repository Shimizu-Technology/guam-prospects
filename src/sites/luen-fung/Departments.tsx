import { Link } from "react-router";
import { BASE } from "./facts";
import { PLACES, type PlaceId } from "./sort";
import { getReady } from "./useList";
import meta from "./catalog-meta.json";

const early = { onPointerEnter: getReady, onPointerDown: getReady, onFocus: getReady };

/** The words painted on their truck, in the truck's order. */
export function Departments({ current, home = false }: { current?: PlaceId | "all" | ""; home?: boolean }) {
  const whole = (
    <li className="lf-dept-all">
      <Link to={`${BASE}/list`} draggable={false} aria-current={current === "all" ? "true" : undefined} {...early}>
        {home ? `See all ${meta.total.toLocaleString("en-US")} items` : "The whole list"}
      </Link>
    </li>
  );
  return (
    <ul className="lf-depts" role="list">
      {!home && whole}
      {PLACES.filter((p) => !home || p.id !== "rest").map((p) => (
        <li key={p.id}>
          <Link to={`${BASE}/list?under=${p.id}`} draggable={false} aria-current={p.id === current ? "true" : undefined} {...early}>
            {p.name}
          </Link>
        </li>
      ))}
      {home && whole}
    </ul>
  );
}
