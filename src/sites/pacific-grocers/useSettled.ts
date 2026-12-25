import { useEffect, useState } from "react";

/** Settles a value, so a screen reader hears the answer once the typing stops. */
export function useSettled<T>(value: T, ms = 700): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return settled;
}

const HEARD_MS = 320;

/**
 * What the shelf answers to. It waits for a short pause, longer while there are only one or two
 * letters, so "rice" is never answered at "r". Clearing the line is heard at once.
 */
export function useHeard(typed: string): string {
  const [heard, setHeard] = useState(typed);
  if (!typed && heard) setHeard("");
  useEffect(() => {
    if (!typed) return;
    const id = window.setTimeout(() => setHeard(typed), typed.length < 3 ? 900 : HEARD_MS);
    return () => window.clearTimeout(id);
  }, [typed]);
  return typed ? heard : "";
}
