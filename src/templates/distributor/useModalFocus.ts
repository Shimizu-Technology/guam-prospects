import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Open modal panels, oldest first. Only the last one handles Tab and Escape. */
const stack: HTMLElement[] = [];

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
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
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
      if (opener?.isConnected) opener.focus();
    };
  }, [open, panelRef]);
}
