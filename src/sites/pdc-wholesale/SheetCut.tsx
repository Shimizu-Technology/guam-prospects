import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router";
import { withDraft } from "./cutting";
import { leftFor, sheetStep, without, type Ask } from "./hooks";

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
                  const draft = rows.closest("form")?.querySelector("textarea")?.value;
                  const step = sheetStep();
                  if (step) leftFor.set(step, ask);
                  // Our own plain question is about the item as it comes, so it stays behind. Their words never do.
                  const ours = ask.typed && ask.question?.includes(ask.suggest ?? "") ? "" : (ask.suggest ?? "");
                  const theirs = without(draft ?? "", ours);
                  navigate(withDraft(to, theirs === "" && draft !== "" ? undefined : theirs));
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
