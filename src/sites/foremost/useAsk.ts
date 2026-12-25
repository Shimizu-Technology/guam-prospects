import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";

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
