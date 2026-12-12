import { useEffect, useId, useState, type FormEvent } from "react";
import { CheckCircle2, Mail, Minus, Plus, Trash2, X } from "lucide-react";
import { useDistributor } from "../context";
import { formatPackSummary, pluralize, toMailtoHref } from "../utils";
import { LabelRow } from "./CaseLabel";

export function QuoteListSheet() {
  const {
    quoteItems,
    quoteSheetOpen,
    setQuoteSheetOpen,
    updateQuoteItem,
    removeFromQuote,
    clearQuote,
    desks,
    site,
  } = useDistributor();

  const headingId = useId();
  const [businessName, setBusinessName] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactReply, setContactReply] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [submittedSnapshot, setSubmittedSnapshot] = useState<{
    count: number;
    deskEmail: string;
    deskName: string;
    body: string;
  } | null>(null);

  useEffect(() => {
    if (!quoteSheetOpen) return;
    setSubmittedSnapshot(null);
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setQuoteSheetOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quoteSheetOpen, setQuoteSheetOpen]);

  if (!quoteSheetOpen) return null;

  const primaryDesk =
    desks.find((d) => d.id === quoteItems[0]?.deskId) ?? desks[0];

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const lines = quoteItems.map(
      (q) =>
        `- #${q.item.itemNumber} | ${q.item.description}${q.item.brand ? ` (${q.item.brand})` : ""} | ${formatPackSummary(q.item.packSize, q.item.uom)} | Qty: ${q.quantity}${q.note ? ` | Note: ${q.note}` : ""}`,
    );
    const body = [
      `Business: ${businessName}`,
      contactName ? `Contact: ${contactName}` : null,
      `Reply via: ${contactReply}`,
      deliveryNotes ? `Notes: ${deliveryNotes}` : null,
      "",
      "Requested items:",
      ...lines,
    ]
      .filter((v): v is string => v !== null)
      .join("\n");

    setSubmittedSnapshot({
      count: quoteItems.length,
      deskEmail: primaryDesk?.email ?? site.primaryEmail,
      deskName: primaryDesk?.name ?? site.businessName,
      body,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sheet-backdrop bg-[rgba(12,10,32,0.55)] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={(e) => {
        if (e.target === e.currentTarget) setQuoteSheetOpen(false);
      }}
    >
      <div
        className="sheet-panel grain flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[10px] bg-paper shadow-2xl sm:max-w-xl sm:rounded-[4px]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <p className="eyebrow text-accent-ink">Send as one request</p>
            <h2 id={headingId} className="display mt-1.5 text-[1.9rem] leading-none text-ink">
              Quote list · <span className="mono text-[1.3rem] align-middle">{quoteItems.length}</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setQuoteSheetOpen(false)}
            aria-label="Close quote list"
            className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-paper-2 hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4" style={{ overscrollBehavior: "contain" }}>
          {submittedSnapshot ? (
            <div className="rounded-[3px] border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-emerald-950">
                    Demo quote list ready ({pluralize(submittedSnapshot.count, "item")})
                  </h3>
                  <p className="mt-1 text-xs font-semibold text-emerald-900">
                    Demo only. Nothing is sent.
                  </p>
                  <p className="mt-2 text-sm text-emerald-900/90">
                    Bundled request prepared for <strong>{submittedSnapshot.deskName}</strong> (
                    {submittedSnapshot.deskEmail}).
                  </p>
                </div>
              </div>

              <pre className="mt-3 max-h-44 overflow-auto rounded-[3px] border border-emerald-200 bg-ice p-3 text-xs leading-relaxed text-slate-700 whitespace-pre-wrap break-words">
                {submittedSnapshot.body}
              </pre>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <a
                  href={toMailtoHref(
                    submittedSnapshot.deskEmail,
                    `Wholesale Quote List (${pluralize(submittedSnapshot.count, "item")}) — ${businessName}`,
                    submittedSnapshot.body,
                  )}
                  className="pressable inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[3px] bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Open in email app</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    clearQuote();
                    setSubmittedSnapshot(null);
                    setQuoteSheetOpen(false);
                  }}
                  className="pressable inline-flex min-h-[44px] items-center justify-center rounded-[3px] border border-line bg-ice px-4 py-2.5 text-sm font-semibold text-ink"
                >
                  Clear list &amp; close
                </button>
              </div>
            </div>
          ) : quoteItems.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-ink">Your quote list is empty.</p>
              <p className="mt-1 text-sm text-ink-2">
                Add items from the catalog to ask for case pricing on multiple products at once.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <ul className="divide-y divide-line border-y-[1.5px] border-ink">
                {quoteItems.map((entry) => (
                  <li key={entry.item.id} className="pb-3">
                    <LabelRow item={entry.item} />
                    <div className="flex items-center justify-between gap-2 pl-4">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQuoteItem(entry.item.id, Math.max(1, entry.quantity - 1))}
                          aria-label={`Decrease quantity for ${entry.item.description}`}
                          className="btn btn-sm btn-outline w-11 min-w-11 px-0"
                        >
                          <Minus className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <span className="mono w-12 text-center text-[15px] text-ink" aria-live="polite">
                          {entry.quantity} <span className="text-[11px] text-ink-2">{entry.item.uom.trim() || "CS"}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuoteItem(entry.item.id, entry.quantity + 1)}
                          aria-label={`Increase quantity for ${entry.item.description}`}
                          className="btn btn-sm btn-outline w-11 min-w-11 px-0"
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromQuote(entry.item.id)}
                        aria-label={`Remove ${entry.item.description} from quote list`}
                        className="pressable flex h-11 w-11 items-center justify-center rounded-[3px] text-ink-2 hover:text-accent-ink"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleSubmit} className="space-y-3 border-t border-line pt-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="ql-business" className="field-label">
                      Business / kitchen name
                    </label>
                    <input
                      id="ql-business"
                      type="text"
                      required
                      placeholder="e.g., Tumon Bay Kitchen"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="ql-contact" className="field-label">
                      Your name
                    </label>
                    <input
                      id="ql-contact"
                      type="text"
                      required
                      placeholder="Chef / Buyer name"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="field"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ql-reply" className="field-label">
                    Email or phone for the price reply
                  </label>
                  <input
                    id="ql-reply"
                    type="text"
                    required
                    placeholder="(671) 555-0100 or orders@..."
                    value={contactReply}
                    onChange={(e) => setContactReply(e.target.value)}
                    className="field"
                  />
                </div>

                <div>
                  <label htmlFor="ql-notes" className="field-label">
                    Delivery or timing notes (optional)
                  </label>
                  <input
                    id="ql-notes"
                    type="text"
                    placeholder="Needed for Tuesday delivery / walk-in pickup"
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    className="field"
                  />
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="submit"
                    className="pressable inline-flex min-h-[46px] w-full items-center justify-center rounded-[3px] bg-accent-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-deep"
                  >
                    Send quote request for {pluralize(quoteItems.length, "item")} (Demo)
                  </button>
                  <div className="flex items-center justify-between gap-2 text-xs text-ink-2">
                    <span className="font-medium">Demo only. Nothing is sent.</span>
                    <button
                      type="button"
                      onClick={clearQuote}
                      className="min-h-[36px] px-2 font-medium text-red-700 hover:underline"
                    >
                      Clear list
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
