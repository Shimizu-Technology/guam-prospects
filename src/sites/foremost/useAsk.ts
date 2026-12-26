import { useCallback } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { islandFor } from "./places";

/**
 * The open inquiry lives in the address (?ask=...), so the phone's Back button closes it.
 * Values: a product id, "island:<id>", "find:<what they typed>" or "general".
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

/** Once a buyer has picked a place (?place=...), links to the other pages carry it, so their question can say it. */
export function useKeep() {
  const [params] = useSearchParams();
  const place = islandFor(params.get("place"));
  return useCallback(
    (to: string) => {
      if (!place) return to;
      const [path = "", hash] = to.split("#");
      return `${path}${path.includes("?") ? "&" : "?"}place=${place.id}${hash ? `#${hash}` : ""}`;
    },
    [place],
  );
}
