import { useCallback } from "react";
import { useLocation, useNavigate } from "react-router";

export interface AskAbout {
  title: string;
  about: [label: string, value: string][];
  question: string;
}

/**
 * The open question lives in the history entry, so the phone's Back button closes the sheet
 * instead of leaving the page.
 */
export function useAsk() {
  const navigate = useNavigate();
  const { pathname, search, hash, state } = useLocation();
  const current = (state as { ask?: AskAbout } | null)?.ask ?? null;

  const ask = useCallback(
    (next: AskAbout) => void navigate({ pathname, search, hash }, { state: { ask: next }, preventScrollReset: true }),
    [navigate, pathname, search, hash],
  );
  const close = useCallback(() => void navigate(-1), [navigate]);

  return { current, ask, close };
}
