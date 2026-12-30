import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { onward, refused } from "./address";
import { useSearch } from "./pages/search";
import { islandFor, type Island, type Side } from "./places";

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

/** Where the browser keeps the question they were last writing. */
const KEPT = "foremost-question";
export const requestOf = (what: string, typed: string) => `${what}|${typed}`;
/** Where they took the tapped item off a question. It stays off through Back, Forward and a reload, until they put it back or tap Ask on it again. */
export const takenOff = new Set<string>();
/** Where their words seemed to leave the item out and they said to keep it, with the words they said it about. A no they write after that is asked again. */
export const keptOn = new Map<string, string>();
/** What they wrote, kept for that item and that search only. A new search starts fresh. */
export const drafts = new Map<string, string>();
/** Where our plain question starts in the box, or -1 once it's gone or edited. They can type the same words, and those stay. */
export const ours = new Map<string, number>();
/** What Remove cut and where it was, and what it left, so Put back restores it exactly if nothing changed in between. */
export const cut = new Map<string, { before: string; after: string; start: number }>();

/** What the place and the company were last set from. Typing never changes them; a tap does. */
export interface Settled {
  /** The place picked here. "" is none. */
  picked: string | null;
  /** The places their words named when they opened it or tapped to use them. */
  heard: Island[];
  /** The words the company was worked out from. */
  read: string;
  /** The company they picked with a tap. It stays, whatever they write after. */
  chosen?: Side;
}
export const decisions = new Map<string, Settled>();

/**
 * The question they were last writing, so a reload in the same tab doesn't lose it. It's kept by the browser until the
 * tab closes. Their business and their reply address never are, and neither is a question with a number or an email in it.
 */
const PERSONAL = /@|\d{3}\W*\d{4}/;
export function keepDraft(request: string) {
  try {
    const text = drafts.get(request) ?? null;
    if (PERSONAL.test(`${request}${text}`)) sessionStorage.removeItem(KEPT);
    else sessionStorage.setItem(KEPT, JSON.stringify({ request, text, ours: ours.get(request) ?? null, off: takenOff.has(request) }));
  } catch {
    // Some private windows allow no storage. The draft still lasts until a reload.
  }
}
try {
  const kept = JSON.parse(sessionStorage.getItem(KEPT) ?? "null") as { request?: unknown; text?: unknown; ours?: unknown; off?: unknown } | null;
  if (typeof kept?.request === "string") {
    if (typeof kept.text === "string") drafts.set(kept.request, kept.text);
    if (typeof kept.ours === "number") ours.set(kept.request, kept.ours);
    if (kept.off === true) takenOff.add(kept.request);
  }
} catch {
  // Nothing kept, or not allowed to look.
}
/** Puts the item back on its question, and our own words with it if nothing changed since they left. What the buyer wrote stays either way. */
export function putBack(request: string) {
  takenOff.delete(request);
  const gone = cut.get(request);
  cut.delete(request);
  if (gone && gone.after === drafts.get(request)) {
    drafts.set(request, gone.before);
    ours.set(request, gone.start);
  } else if (!drafts.get(request)?.trim()) {
    drafts.delete(request);
    ours.delete(request);
  }
  const settled = decisions.get(request);
  const read = drafts.get(request);
  if (settled && read !== undefined) decisions.set(request, { ...settled, read });
  else decisions.delete(request);
  keepDraft(request);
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
      // A tap on an item always asks about that item, also after they took it off.
      const request = requestOf(what, next.get("q")?.trim() ?? "");
      if (takenOff.has(request)) putBack(request);
      navigate(`${pathname}?${next}`, { state: { asked: true }, preventScrollReset: true });
    },
    [navigate, pathname],
  );
}

/** What they've ruled out: what the address already says, and the search they're on. */
function useRefused() {
  const { search: address } = useLocation();
  const typed = new URLSearchParams(address).get("q")?.trim() ?? "";
  const { search } = useSearch(typed !== "");
  return useMemo(() => {
    const no = refused(address);
    return typed && !no.includes(typed) && search && search.refusedIn(typed).size > 0 ? [...no, typed] : no;
  }, [address, typed, search]);
}

/** Every link to one of our pages goes through here. It carries what they've ruled out, and the place they picked, so their question can say it. */
export function useKeep() {
  const place = usePlace();
  const no = useRefused();
  return useCallback((to: string) => onward(to, no, place?.id), [place, no]);
}
/** The same for a link home. There, a place in the address would open that place, so it stays behind. */
export function useKeepHome() {
  const no = useRefused();
  return useCallback((to: string) => onward(to, no), [no]);
}
