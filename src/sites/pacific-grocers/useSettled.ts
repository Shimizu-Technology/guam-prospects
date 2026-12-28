import { useEffect, useState } from "react";
import { reading } from "./reading";

/** Settles a value, so a screen reader hears the answer once the typing stops. */
export function useSettled<T>(value: T, ms = 700): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return settled;
}

/**
 * What the shelf answers to: the words, once there's a pause in the typing. Clearing the line is heard at once,
 * and so are words that weren't typed at all but came with the page's address (`given`).
 */
export function useHeard(typed: string, given = ""): string {
  const [heard, setHeard] = useState(typed);
  if (heard !== typed && (!typed || typed === given)) setHeard(typed);
  useEffect(() => {
    if (!typed) return;
    const id = window.setTimeout(() => setHeard(typed), reading().pauseFor(typed));
    return () => window.clearTimeout(id);
  }, [typed]);
  return typed ? heard : "";
}
