import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Open modal panels, oldest first. Only the last one handles Tab and Escape. */
const stack: HTMLElement[] = [];

/**
 * The control last clicked or tapped. Safari doesn't focus a button when it's clicked (focus goes to the page's
 * main area instead), so when a panel opens, document.activeElement isn't what opened it there.
 */
let pressed: { control: HTMLElement; at: number } | null = null;
if (typeof document !== "undefined") {
  document.addEventListener(
    "click",
    (e) => {
      // A keyboard click has no detail, and focus is already right for it.
      const control = e.detail > 0 && e.target instanceof Element ? e.target.closest<HTMLElement>(FOCUSABLE) : null;
      pressed = control && { control, at: performance.now() };
    },
    true,
  );
}

/** What to hand focus back to: the control just clicked, or else whatever has focus. */
function openerNow(): HTMLElement | null {
  if (pressed && pressed.control.isConnected && performance.now() - pressed.at < 1000) return pressed.control;
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

/**
 * Focus handling for the template's modal sheets: move focus into the panel when it opens, keep Tab inside it,
 * close it on Escape, and hand focus back to whatever opened it when it closes. Sheets can stack (the dock's
 * search opens a price request on top of itself), so only the topmost open panel owns Tab and Escape.
 */
export function useModalFocus(open: boolean, panelRef: RefObject<HTMLElement | null>, onEscape?: () => void) {
  const escapeRef = useRef(onEscape);
  useEffect(() => {
    escapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const opener = openerNow();
    stack.push(panel);

    const focusables = () => Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
    (focusables()[0] ?? panel).focus();

    function onKeyDown(e: KeyboardEvent) {
      if (!panel || stack[stack.length - 1] !== panel) return;
      if (e.key === "Escape") {
        if (!escapeRef.current) return;
        e.preventDefault();
        escapeRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const active = document.activeElement;
      const beforeFirst = active !== null && active !== first && !!(active.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (e.shiftKey && (active === first || beforeFirst || !panel.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panel.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      const at = stack.lastIndexOf(panel);
      if (at !== -1) stack.splice(at, 1);
      // The page itself (main) takes focus without moving; a control may scroll itself back into view.
      if (opener?.isConnected) opener.focus({ preventScroll: !opener.matches(FOCUSABLE) });
    };
  }, [open, panelRef]);
}
