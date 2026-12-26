import { useCallback, useSyncExternalStore } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { islandFor } from "./places";

/** The place picked on an inquiry, kept for the visit. It wins over the one in the address. An empty one means they cleared it. */
let picked: string | null = null;
const listening = new Set<() => void>();
export function pickPlace(id: string | null) {
  picked = id;
  listening.forEach((tell) => tell());
}
const listen = (tell: () => void) => {
  listening.add(tell);
  return () => void listening.delete(tell);
};

/** Where the buyer is: what they picked on an inquiry, or the spot they opened on Home (?place=...). */
export function usePlace() {
  const [params] = useSearchParams();
  const chosen = useSyncExternalStore(listen, () => picked);
  return islandFor(chosen ?? params.get("place"));
}

/**
 * The open inquiry lives in the address (?ask=...), so the phone's Back button closes it.
 * Values: a product id, "island:<id>", "find:<what they typed>", "dispensers" or "general".
 */
export function useAsk() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback(
    (what: string) => {
      const next = new URLSearchParams(window.location.search);
      next.set("ask", what);
      navigate(`${pathname}?${next}`, { state: { asked: true }, preventScrollReset: true });
    },
    [navigate, pathname],
  );
}

/** Once a buyer has picked a place, links to the other pages carry it, so their question can say it. */
export function useKeep() {
  const place = usePlace();
  return useCallback(
    (to: string) => {
      if (!place) return to;
      const [path = "", hash] = to.split("#");
      return `${path}${path.includes("?") ? "&" : "?"}place=${place.id}${hash ? `#${hash}` : ""}`;
    },
    [place],
  );
}
