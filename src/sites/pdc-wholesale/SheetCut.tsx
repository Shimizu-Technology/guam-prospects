import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";

/**
 * "Need it cut? Cut to order", as one more row in the question sheet. The shared sheet has no place for a link,
 * so this adds the row to its list, and again each time the buyer comes back from the preview.
 */
export function SheetCut({ to }: { to: string }) {
  const navigate = useNavigate();
  const here = useRef<HTMLSpanElement>(null);
  const [rows, setRows] = useState<Element | null>(null);
  useLayoutEffect(() => {
    const body = here.current?.previousElementSibling?.querySelector(".kit-panel-body");
    if (!body) return;
    const find = () => setRows(body.querySelector(".kit-rows"));
    find();
    const watch = new MutationObserver(find);
    watch.observe(body, { childList: true });
    return () => watch.disconnect();
  }, []);
  return (
    <>
      <span ref={here} hidden />
      {rows &&
        createPortal(
          <div className="sheet-cut">
            <dt>Need it cut?</dt>
            <dd>
              <a
                href={to}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  // Takes the sheet's own step in the history, so Back from the form lands on the list.
                  navigate(to, { replace: true });
                }}
              >
                Cut to order
              </a>
            </dd>
          </div>,
          rows,
        )}
    </>
  );
}
