import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * What the label says about the item, right under it in the question sheet. It's there for as long as the item
 * is, and it's never part of the message.
 */
export function Limit({ note, children }: { note?: string; children: ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const root = sheet.current!;
    const own = document.createElement("div");
    const look = () => {
      const rows = root.querySelector(".kit-rows:has([data-remove])");
      if (rows && rows.nextSibling !== own) rows.after(own);
      if (!rows) own.remove();
      setPlace(rows ? own : null);
    };
    look();
    const watch = new MutationObserver(look);
    watch.observe(root, { childList: true, subtree: true });
    return () => {
      watch.disconnect();
      own.remove();
    };
  }, []);
  return (
    <div ref={sheet}>
      {children}
      {note && place && createPortal(<p className="eg-limit">{note}</p>, place)}
    </div>
  );
}
