import { useCallback, useEffect, useRef } from "react";
import { useNavigate } from "react-router";

type Changes = Record<string, string | null>;

/** Marks an address this page wrote itself, from a box that already says it. */
export const OWN = { own: true };

/**
 * Keeps a choice in the address, so it's still there after Back. It's written a moment after the last change,
 * or at the next click, so a question or a link that follows right away doesn't lose it.
 */
export function useAddress(): (changes: Changes, step?: boolean) => void {
  const navigate = useNavigate();
  const waiting = useRef<Changes | null>(null);
  const timer = useRef(0);
  const step = useRef(false);
  const settle = useRef(() => {});
  useEffect(() => {
    settle.current = () => {
      window.clearTimeout(timer.current);
      const changes = waiting.current;
      waiting.current = null;
      const pushed = step.current;
      step.current = false;
      if (!changes) return;
      const params = new URLSearchParams(window.location.search);
      for (const [name, value] of Object.entries(changes)) if (value) params.set(name, value); else params.delete(name);
      const search = params.size ? `?${params}` : "";
      // Without a #section: with one, the page would jump to its top on each choice, and Back would lose the place.
      if (search !== window.location.search) navigate({ search }, { replace: !pushed, preventScrollReset: true, state: OWN });
    };
  });
  useEffect(() => {
    const now = () => settle.current();
    document.addEventListener("click", now, true);
    return () => {
      document.removeEventListener("click", now, true);
      window.clearTimeout(timer.current);
    };
  }, []);
  return useCallback((changes: Changes, asStep = false) => {
    waiting.current = { ...waiting.current, ...changes };
    step.current ||= asStep;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => settle.current(), 250);
  }, []);
}
