import { useEffect, useRef, useId, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Mail, Minus, Phone, Plus, ShoppingBag, X } from "lucide-react";
import { useDistributor } from "../context";
import { useModalFocus } from "../useModalFocus";
import { formatPackSummary, itemRef, resolveDeskForItem, toMailtoHref, toTelHref } from "../utils";
import { LabelRow } from "./CaseLabel";

export function PriceRequestSheet() {
  const {
    activePriceItem,
    closePriceRequest,
    desks,
    addToQuote,
    setQuoteSheetOpen,
    site,
  } = useDistributor();

  const headingId = useId();
  const [quantity, setQuantity] = useState(1);
  const [deskId, setDeskId] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [contactInfo, setContactInfo] = useState("");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const defaultDesk = useMemo(
    () => (activePriceItem ? resolveDeskForItem(activePriceItem, desks) : undefined),
    [activePriceItem, desks],
  );

  useEffect(() => {
    if (!activePriceItem) return;
    setQuantity(1);
    setDeskId(defaultDesk?.id ?? desks[0]?.id ?? "");
    setNotes("");
    setSubmitted(false);
  }, [activePriceItem, defaultDesk?.id, desks]);

  useEffect(() => {
    if (!activePriceItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closePriceRequest();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePriceItem, closePriceRequest]);

  const panelRef = useRef<HTMLDivElement>(null);
  useModalFocus(Boolean(activePriceItem), panelRef);

  if (!activePriceItem) return null;

  const selectedDesk = desks.find((d) => d.id === deskId) ?? defaultDesk ?? desks[0];
  const unit = activePriceItem.uom || site.catalogCopy?.unit || "CS";
  const numbered = Boolean(activePriceItem.itemNumber.trim());

  function handleAddToQuoteList() {
    if (!activePriceItem) return;
    addToQuote(activePriceItem, quantity, selectedDesk?.id, notes);
    closePriceRequest();
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
  }

  const mailDraftHref = selectedDesk?.email
    ? toMailtoHref(
        selectedDesk.email,
        numbered
          ? `Case Price Request: #${activePriceItem.itemNumber} ${activePriceItem.description}`
          : `Price Request: ${itemRef(activePriceItem)}`,
        [
          numbered ? `Item: #${activePriceItem.itemNumber} — ${activePriceItem.description}` : `Item: ${activePriceItem.description}`,
          activePriceItem.brand ? `Brand: ${activePriceItem.brand}` : null,
          `Pack: ${formatPackSummary(activePriceItem.packSize, activePriceItem.uom)}`,
          `Quantity: ${quantity} ${unit}`,
          businessName ? `Business: ${businessName}` : null,
          contactInfo ? `Contact: ${contactInfo}` : null,
          notes ? `Notes: ${notes}` : null,
        ]
          .filter(Boolean)
          .join("\n"),
      )
    : "";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sheet-backdrop bg-[rgba(12,10,32,0.55)] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={(e) => {
        if (e.target === e.currentTarget) closePriceRequest();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="sheet-panel grain flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[10px] bg-paper shadow-2xl sm:max-w-lg sm:rounded-[4px]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <p className="eyebrow text-accent-ink">Ask for a price</p>
            <h2 id={headingId} className="display mt-1.5 text-[1.65rem] leading-[0.95] text-ink [overflow-wrap:anywhere]">
              {numbered ? activePriceItem.description : itemRef(activePriceItem)}
            </h2>
          </div>
          <button
            type="button"
            onClick={closePriceRequest}
            aria-label="Close price request sheet"
            className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] text-ink-2 hover:bg-paper-2 hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4" style={{ overscrollBehavior: "contain" }}>
          {/* The line being quoted, as its case label */}
          <div className="border-y-[1.5px] border-ink">
            <LabelRow item={activePriceItem} />
          </div>

          {submitted ? (
            <div className="case-label mt-4 p-4">
              <p className="eyebrow flex items-center gap-2 text-accent-ink">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Demo only. Nothing is sent.
              </p>
              <h3 className="display display-sm mt-2 text-ink">Request recorded</h3>
              <p className="mt-2 text-[14.5px] text-ink-2">
                In production, this sends{" "}
                <span className="tabular-nums font-semibold text-ink">
                  {quantity} {unit}
                </span>{" "}
                of {itemRef(activePriceItem)} straight to{" "}
                <strong className="text-ink">{selectedDesk?.name ?? site.businessName}</strong>
                {selectedDesk?.email ? ` (${selectedDesk.email})` : ""}.
              </p>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                {mailDraftHref && (
                  <a
                    href={mailDraftHref}
                    className="btn btn-ink flex-1"
                  >
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Open email draft</span>
                  </a>
                )}
                {selectedDesk?.phone && (
                  <a
                    href={toTelHref(selectedDesk.phone)}
                    className="btn btn-outline"
                  >
                    <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="tabular-nums">Call office</span>
                  </a>
                )}
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={closePriceRequest}
                  className="pressable min-h-[44px] rounded-[3px] px-4 py-2 text-sm font-semibold text-brand hover:bg-white"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Quantity + Routed Desk */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="price-qty"
                    className="field-label"
                  >
                    Quantity ({unit})
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-line bg-paper text-ink hover:bg-paper-2"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <input
                      id="price-qty"
                      type="number"
                      min={1}
                      max={9999}
                      inputMode="numeric"
                      value={quantity}
                      onChange={(e) => {
                        const val = Number.parseInt(e.target.value, 10);
                        setQuantity(Number.isNaN(val) ? 1 : Math.max(1, Math.min(9999, val)));
                      }}
                      className="h-11 w-full min-w-0 rounded-[3px] border border-line bg-ice px-3 text-center font-semibold tabular-nums text-ink"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(9999, q + 1))}
                      aria-label="Increase quantity"
                      className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-[3px] border border-line bg-paper text-ink hover:bg-paper-2"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="price-desk"
                    className="field-label"
                  >
                    Routed desk
                  </label>
                  <select
                    id="price-desk"
                    value={selectedDesk?.id ?? ""}
                    onChange={(e) => setDeskId(e.target.value)}
                    className="field"
                  >
                    {desks.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedDesk && (
                <p className="rounded-[3px] bg-paper-2 px-3 py-2 text-xs text-ink [overflow-wrap:anywhere]">
                  Routes to <strong>{selectedDesk.name}</strong>
                  {selectedDesk.email ? ` · ${selectedDesk.email}` : ""}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="price-business" className="field-label">
                    Restaurant or business
                  </label>
                  <input
                    id="price-business"
                    type="text"
                    required
                    placeholder={site.copy.placeholders.businessName}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="field"
                  />
                </div>
                <div>
                  <label htmlFor="price-contact" className="field-label">
                    Phone or email for reply
                  </label>
                  <input
                    id="price-contact"
                    type="text"
                    required
                    placeholder={site.copy.placeholders.contact}
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    className="field"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="price-notes" className="field-label">
                  Notes (optional)
                </label>
                <input
                  id="price-notes"
                  type="text"
                  placeholder="Delivery day or walk-in pickup"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="field"
                />
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  className="btn btn-accent w-full"
                >
                  {numbered ? "Request case price (Demo)" : "Request a price (demo)"}
                </button>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleAddToQuoteList}
                    className="pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[3px] border border-line bg-paper px-4 py-2 text-sm font-semibold text-ink hover:bg-paper-2"
                  >
                    <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Add to quote list</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      addToQuote(activePriceItem, quantity, selectedDesk?.id, notes);
                      closePriceRequest();
                      setQuoteSheetOpen(true);
                    }}
                    className="pressable inline-flex min-h-[44px] items-center justify-center rounded-[3px] border border-line bg-ice px-4 py-2 text-sm font-medium text-ink-2 hover:bg-paper hover:text-ink"
                  >
                    Add &amp; open list
                  </button>
                </div>
                <p className="text-center text-xs font-medium text-ink-2">
                  Demo only. Nothing is sent.
                </p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
