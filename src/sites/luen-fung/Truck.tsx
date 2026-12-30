import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { screenHeight } from "../../screenHeight";
import { Cargo, type View } from "./Cargo";
import { Departments } from "./Departments";
import { Door } from "./Door";
import { BASE, COMPANY } from "./facts";
import { getReady } from "./useList";

/** The name, from their own artwork. Without the file it's set in type in the same blue. */
export function Wordmark({ sizes }: { sizes: string }) {
  return <SitePhoto slug="luen-fung" name="wordmark" alt="" sizes={sizes} priority className="lf-wordmark" fallback={<span className="lf-wordmark-type">{COMPANY}</span>} />;
}

/** Which visit each address in the browser's history belongs to. Typing rewrites the address and Ask comes back to it, and both are still the same visit. */
const visitOf = new Map<string, string>();

/** How long the search takes to slide up to the top when the list opens under it. */
const RISE = 340;

/**
 * The door and the search on the home page, the search and the rows on the list. It's one component on both,
 * so the box someone is typing in is the same box when the rows come up under it.
 */
export function Truck({ home, children }: { home: boolean; children: ReactNode }) {
  const [params] = useSearchParams();
  const { pathname, key, state } = useLocation();
  const navigate = useNavigate();
  /** The search was cleared, and the browser is on its way back to the home page it was started from. */
  const [leaving, setLeaving] = useState(false);
  const open = !home || (params.has("q") && !leaving);
  const input = useRef<HTMLTextAreaElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  /** Where the bar sits when it isn't stuck to the top. */
  const seat = useRef<HTMLDivElement>(null);
  const yard = useRef<HTMLDivElement>(null);

  // What's typed shows at once; the address follows it.
  const inAddress = params.get("q") ?? "";
  const [typed, setTyped] = useState(inAddress);
  /** What was in the box when they last stopped, for 800 ms or with Enter. */
  const [stopped, setStopped] = useState(inAddress);
  const pause = useRef(0);
  useEffect(() => () => window.clearTimeout(pause.current), []);
  const sent = useRef(inAddress);
  /** The last address this box wrote. When the page catches up to it, there may be more in the box by then. */
  const wrote = useRef<string | null>(null);
  const later = useRef(0);
  useEffect(() => {
    // Typing runs ahead of the page. Only the newest address counts.
    if (inAddress === sent.current || inAddress !== (new URLSearchParams(window.location.search).get("q") ?? ""))
      return;
    if (later.current || inAddress === wrote.current) return;
    wrote.current = null;
    sent.current = inAddress;
    setTyped(inAddress);
    setStopped(inAddress);
  }, [inAddress]);

  // One line tall until there's more in it, so a pasted order can be read. It scrolls past six lines.
  useLayoutEffect(() => {
    const box = input.current;
    if (!box) return;
    box.style.height = "";
    if (typed && box.scrollHeight > box.clientHeight + 4) box.style.height = `${box.scrollHeight}px`;
  }, [typed]);

  // The box as it is this instant, for a message written before the page catches up.
  const now = useRef(typed);
  useEffect(() => void (now.current = typed), [typed]);

  /** This address was opened by typing on the home page, so the home page is one step back. */
  const fromHome = useRef(false);
  useLayoutEffect(() => void (fromHome.current = (state as { fromHome?: true } | null)?.fromHome === true), [state]);
  const write = (value: string) => {
    window.clearTimeout(later.current);
    later.current = 0;
    wrote.current = value;
    const replace = new URLSearchParams(window.location.search).has("q");
    // Cleared on the home page, the door is back. It goes back to the home page it was typed on, so that's in the history once.
    if (!value && home && replace && fromHome.current) {
      setLeaving(true);
      void navigate(-1);
      return;
    }
    if (home && !replace) fromHome.current = true;
    void navigate(value ? `${pathname}?q=${encodeURIComponent(value)}` : pathname, {
      replace,
      state: home && value && fromHome.current ? { fromHome: true } : null,
      preventScrollReset: true,
    });
  };
  useLayoutEffect(() => {
    if (!leaving || params.has("q")) return;
    setLeaving(false);
    // It's the door they get, not the place they'd left. The page is put back there now and once more on the
    // next frame, so this comes right after it both times, before anything is drawn.
    const top = () => window.scrollTo({ top: 0, behavior: "instant" });
    queueMicrotask(() => {
      top();
      requestAnimationFrame(top);
    });
    // They were typing again before it got there.
    if (now.current) write(now.current);
    // Only when it arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving, params]);
  /** Puts the address right straight away, before anything leaves this page. */
  const catchUp = () => {
    if (later.current) write(now.current);
  };
  useEffect(() => {
    const press = () => {
      barWas.current = bar.current?.getBoundingClientRect().top ?? 0;
      catchUp();
    };
    const drop = () => {
      window.clearTimeout(later.current);
      later.current = 0;
    };
    window.addEventListener("click", press, true);
    window.addEventListener("popstate", drop);
    return () => {
      window.removeEventListener("click", press, true);
      window.removeEventListener("popstate", drop);
    };
  });
  /** Where the search was on the screen when they last pressed or typed something. */
  const barWas = useRef(0);
  /** They typed it, whatever brought them to this page. */
  const byHand = useRef(false);
  function type(value: string) {
    byHand.current = true;
    barWas.current = bar.current?.getBoundingClientRect().top ?? 0;
    setTyped(value);
    now.current = value;
    sent.current = value;
    window.clearTimeout(pause.current);
    if (value.trim()) pause.current = window.setTimeout(setStopped, 800, value);
    else setStopped(value);
    window.clearTimeout(later.current);
    // The first letter opens the door and is a step Back can undo. The rest rewrite it once the typing pauses.
    if (!value || !new URLSearchParams(window.location.search).has("q")) write(value);
    else later.current = window.setTimeout(write, 250, value);
  }

  // Rewriting the address is the same visit, so the rows on the screen stay put under a finger.
  const rewritten = useNavigationType() === "REPLACE";
  const [visit, setVisit] = useState(visitOf.get(key) ?? key);
  const here = rewritten ? visit : (visitOf.get(key) ?? key);
  if (visit !== here) setVisit(here);
  useEffect(() => void visitOf.set(key, here), [key, here]);
  const view: View = { typed, under: params.get("under"), kind: params.get("kind"), visit };
  /** Puts the search at the top of the screen, with the count and the first row right under it. */
  const toResults = (always = false) => {
    const box = seat.current;
    if (!box) return;
    const top = box.getBoundingClientRect().top + window.scrollY;
    if (always || window.scrollY > top) window.scrollTo({ top, behavior: "instant" });
  };
  // A new search or another word starts at its first row, however far down the last one was. Back returns to where it was left.
  const cameBack = useNavigationType() === "POP";
  const asked = `${typed.trim()}|${view.under ?? ""}|${view.kind ?? ""}`;
  const last = useRef({ asked, open });
  useLayoutEffect(() => {
    const before = last.current;
    last.current = { asked, open };
    if (before.asked === asked) return;
    const mine = byHand.current || !cameBack;
    byHand.current = false;
    if (open && before.open && mine) toResults();
    // Only when what's asked for changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked, open]);

  // The list opens under the search, which slides up from wherever it was on the home page.
  const was = useRef(open);
  useLayoutEffect(() => {
    if (was.current === open) return;
    was.current = open;
    if (!open && home && !cameBack) window.scrollTo({ top: 0, behavior: "instant" });
    if (!open || cameBack) return;
    const from = barWas.current;
    // With a phone's keyboard up, the results go to the top of what's left of the screen.
    if (home && (matchMedia("(pointer: coarse)").matches || screenHeight() < 620)) toResults(true);
    else if (home) toResults();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Once the page has settled where it's going to be, and before anything is drawn.
    queueMicrotask(() => {
      const el = bar.current;
      const rows = yard.current?.querySelector<HTMLElement>(".lf-cargo");
      if (!el || !rows) return;
      const down = Math.min(screenHeight(), from) - el.getBoundingClientRect().top;
      const timing: KeyframeAnimationOptions = { duration: RISE, easing: "cubic-bezier(0.22, 0.8, 0.24, 1)" };
      if (Math.abs(down) > 4) el.animate([{ transform: `translateY(${down}px)` }, { transform: "none" }], timing);
      rows.animate([{ opacity: 0, transform: `translateY(${Math.min(60, Math.max(0, down))}px)` }, { opacity: 1, transform: "none" }], timing);
    });
    // Only when it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Back from a department puts the keyboard on it again.
  const opened = useRef<string | null>(null);
  useEffect(() => {
    if (open) opened.current = view.under;
  }, [open, view.under]);
  // The page keeps whatever the keyboard lands on clear of the stuck search bar, however tall it has grown.
  // The departments beside the rows stay under it too.
  useEffect(() => {
    const el = bar.current;
    if (!open || !el) return;
    const page = document.documentElement;
    const size = new ResizeObserver(() => {
      const tall = Math.ceil(el.offsetHeight);
      page.style.scrollPaddingTop = `${tall + 12}px`;
      yard.current?.style.setProperty("--bar", `${tall}px`);
    });
    size.observe(el);
    return () => {
      size.disconnect();
      page.style.scrollPaddingTop = "";
    };
  }, [open]);

  useEffect(() => {
    const at = document.activeElement;
    if (open || !cameBack || !opened.current || (at && at !== document.body && at.id !== "content")) return;
    yard.current?.querySelector<HTMLElement>(`a[href$="under=${opened.current}"]`)?.focus({ preventScroll: true });
    // Only when the list has just been left.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!open) void navigate(`${BASE}/list`);
    else {
      catchUp();
      window.clearTimeout(pause.current);
      setStopped(now.current);
      // On to what it found, so the first Tab from here is the first thing under it. It puts a phone's keyboard away too.
      const result = document.querySelector<HTMLElement>(".lf-cargo-note");
      if (result) result.focus({ preventScroll: true });
      else input.current?.blur();
      // The first row may be below what's left of the screen.
      const row = document.querySelector(".lf-cargo .lf-line");
      if (row && row.getBoundingClientRect().bottom > (window.visualViewport?.height ?? window.innerHeight)) toResults(true);
    }
  }

  return (
    <>
      {!open && <h1 className="lf-sr">{COMPANY}, wholesaler and distributor on Guam</h1>}
      <div className="lf-yard" data-listing={open} ref={yard}>
        {!open && (
          <div className="lf-wall">
            <Door
              sign={
                <>
                  <Wordmark sizes="(min-width: 760px) 460px, 326px" />
                  <p>Food wholesaler for Guam’s restaurants and stores</p>
                </>
              }
            >
              <nav aria-label="Departments">
                <Departments home />
              </nav>
            </Door>
          </div>
        )}
        <div ref={seat} />
        <div className="lf-bar" ref={bar}>
          <form role="search" onSubmit={submit}>
            <label htmlFor="lf-find">Type an item</label>
            <span className="lf-box">
              <svg className="lf-glass" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="8.5" cy="8.5" r="5.5" />
                <path d="m12.8 12.8 4.7 4.7" />
              </svg>
              <textarea
                id="lf-find"
                ref={input}
                rows={1}
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder={open ? "Type an item or number" : "Shrimp or 961620"}
                value={typed}
                onFocus={getReady}
                onChange={(e) => type(e.target.value)}
                onKeyDown={(e) => {
                  // Enter searches. Shift and Enter adds a line.
                  if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }}
              />
              {typed && (
                <button
                  type="button"
                  className="lf-clear"
                  aria-label="Clear the search"
                  onClick={() => {
                    type("");
                    // On a phone the keyboard would cover the door that's just come back.
                    if (home && matchMedia("(pointer: coarse)").matches) input.current?.blur();
                    else input.current?.focus({ preventScroll: true });
                  }}
                >
                  <svg viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M5 5 15 15M15 5 5 15" />
                  </svg>
                </button>
              )}
            </span>
          </form>
        </div>
        {open && <Cargo view={view} now={() => now.current.trim()} typing={typed.trim() !== stopped.trim()} />}
      </div>
      {!open && children}
    </>
  );
}
