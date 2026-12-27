import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { withDraft, withoutItem } from "./cutting";
import { leftFor, sheetStep, type Ask } from "./hooks";
import { draftNow, theirsIn } from "./ourWords";

/**
 * "Need it cut? Cut to order", as one more row in the question sheet. The shared sheet has no place for a link,
 * so this adds the row to its list, and again each time the buyer comes back from the preview.
 * What's in the question box goes along as it stands now, not as it was in the search.
 */
export function SheetCut({ ask, to }: { ask: Ask; to: string }) {
  const navigate = useNavigate();
  const here = useRef<HTMLSpanElement>(null);
  const [rows, setRows] = useState<Element | null>(null);
  useLayoutEffect(() => {
    const body = here.current?.parentElement?.querySelector(".kit-panel-body");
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
                  const step = sheetStep();
                  if (step) leftFor.set(step, ask);
                  // Our own plain question is about the item as it comes, so it stays behind. Their words never do, even when they're the same.
                  const { text, at, off } = draftNow() ?? { text: ask.question ?? "", at: -1, off: false };
                  const theirs = theirsIn(text, at, ask.suggest?.length ?? 0);
                  navigate(withDraft(off ? withoutItem(to) : to, theirs === "" && (at >= 0 || off) ? undefined : theirs));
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
