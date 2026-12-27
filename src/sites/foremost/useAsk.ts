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

/** The address follows the search box once typing stops. Safari refuses more than 100 changes in ten seconds, and then letters go missing. */
let waiting: { timer: number; send: () => void } | null = null;
export function sendNow() {
  if (!waiting) return;
  const { timer, send } = waiting;
  window.clearTimeout(timer);
  waiting = null;
  send();
}
export function sendSoon(send: () => void) {
  dropWaiting();
  waiting = { timer: window.setTimeout(sendNow, 250), send };
}
export function dropWaiting() {
  if (waiting) window.clearTimeout(waiting.timer);
  waiting = null;
}

/** Where the buyer is: what they picked on an inquiry, or the spot they opened on Home (?place=...). */
export function usePlace() {
  const [params] = useSearchParams();
  const chosen = useSyncExternalStore(listen, () => picked);
  return islandFor(chosen ?? params.get("place"));
}

/** Where the browser keeps the question they were last writing. See ask.tsx. */
export const KEPT = "foremost-question";
/** Where they took the tapped item off a question. It stays off through Back, Forward and a reload, until they put it back. */
export const takenOff = new Set<string>();
/** How many times they've started over on a question, because they'd taken its item off and then tapped Ask on that item again. */
const turns = new Map<string, number>();
export const requestOf = (what: string, typed: string, turn = 0) => `${what}|${typed}|${turn}`;
try {
  const kept = JSON.parse(sessionStorage.getItem(KEPT) ?? "null") as { request?: unknown; off?: unknown } | null;
  if (typeof kept?.request === "string") {
    const at = kept.request.lastIndexOf("|");
    turns.set(kept.request.slice(0, at), Number(kept.request.slice(at + 1)) || 0);
    if (kept.off === true) takenOff.add(kept.request);
  }
} catch {
  // Nothing kept, or not allowed to look.
}
/** A new tap on an item always asks about that item. If they took it off last time, that question stays as it was and this is a new one. */
function turnOf(what: string, typed: string): number {
  const base = `${what}|${typed}`;
  const turn = (turns.get(base) ?? 0) + Number(takenOff.has(requestOf(what, typed, turns.get(base))));
  turns.set(base, turn);
  return turn;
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
      navigate(`${pathname}?${next}`, { state: { asked: true, turn: turnOf(what, next.get("q")?.trim() ?? "") }, preventScrollReset: true });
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
