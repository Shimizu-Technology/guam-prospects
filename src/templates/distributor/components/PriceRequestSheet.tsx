import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import { CheckCircle2, Mail, Minus, Phone, Plus, ShoppingBag, X } from "lucide-react";
import { useDistributor } from "../context";
import { formatPackSummary, resolveDeskForItem, toMailtoHref, toTelHref } from "../utils";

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

  if (!activePriceItem) return null;

  const selectedDesk = desks.find((d) => d.id === deskId) ?? defaultDesk ?? desks[0];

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
        `Case Price Request: #${activePriceItem.itemNumber} ${activePriceItem.description}`,
        [
          `Item: #${activePriceItem.itemNumber} — ${activePriceItem.description}`,
          activePriceItem.brand ? `Brand: ${activePriceItem.brand}` : null,
          `Pack: ${formatPackSummary(activePriceItem.packSize, activePriceItem.uom)}`,
          `Quantity: ${quantity} ${activePriceItem.uom || "CS"}`,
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={(e) => {
        if (e.target === e.currentTarget) closePriceRequest();
      }}
    >
      <div
        className="sheet-panel flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-lg sm:rounded-2xl"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--dist-border)] px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--dist-primary)]">
              Ask for a price
            </p>
            <h2
              id={headingId}
              className="mt-0.5 break-words text-base font-bold leading-snug text-[var(--dist-navy)] sm:text-lg"
            >
              {activePriceItem.description}
            </h2>
          </div>
          <button
            type="button"
            onClick={closePriceRequest}
            aria-label="Close price request sheet"
            className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--dist-muted)] hover:bg-[var(--dist-tint)] hover:text-[var(--dist-navy)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4" style={{ overscrollBehavior: "contain" }}>
          {/* Prefilled item summary */}
          <div className="rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] p-3.5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono-tabular rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-[var(--dist-navy)] ring-1 ring-[var(--dist-border)]">
                #{activePriceItem.itemNumber}
              </span>
              <span className="rounded-md bg-[var(--dist-tint)] px-2 py-0.5 text-xs font-medium text-[var(--dist-navy)]">
                {activePriceItem.category}
              </span>
              {activePriceItem.brand ? (
                <span className="break-words text-xs font-semibold text-[var(--dist-muted)]">
                  {activePriceItem.brand}
                </span>
              ) : null}
            </div>
            <p className="mt-2 font-mono-tabular text-xs text-[var(--dist-muted)]">
              Pack size: <strong className="font-semibold text-[var(--dist-ink)]">{formatPackSummary(activePriceItem.packSize, activePriceItem.uom)}</strong>
            </p>
          </div>

          {submitted ? (
            <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-emerald-950">Demo request recorded</h3>
                  <p className="mt-1 text-xs font-semibold text-emerald-900">
                    Demo only. Nothing is sent.
                  </p>
                  <p className="mt-2 text-sm text-emerald-900/90">
                    In production, this sends{" "}
                    <span className="tabular-nums font-semibold">
                      {quantity} {activePriceItem.uom || "CS"}
                    </span>{" "}
                    of #{activePriceItem.itemNumber} straight to{" "}
                    <strong>{selectedDesk?.name ?? site.businessName}</strong>
                    {selectedDesk?.email ? ` (${selectedDesk.email})` : ""}.
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                {mailDraftHref && (
                  <a
                    href={mailDraftHref}
                    className="pressable inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--dist-navy)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--dist-primary)]"
                  >
                    <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Open email draft</span>
                  </a>
                )}
                {selectedDesk?.phone && (
                  <a
                    href={toTelHref(selectedDesk.phone)}
                    className="pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--dist-border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--dist-navy)]"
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
                  className="pressable min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold text-[var(--dist-primary)] hover:bg-white"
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
                    className="block text-xs font-semibold uppercase tracking-wide text-[var(--dist-muted)]"
                  >
                    Quantity ({activePriceItem.uom || "CS"})
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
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
                      className="h-11 w-full min-w-0 rounded-xl border border-[var(--dist-border)] bg-white px-3 text-center font-semibold tabular-nums text-[var(--dist-ink)]"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(9999, q + 1))}
                      aria-label="Increase quantity"
                      className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="price-desk"
                    className="block text-xs font-semibold uppercase tracking-wide text-[var(--dist-muted)]"
                  >
                    Routed desk
                  </label>
                  <select
                    id="price-desk"
                    value={selectedDesk?.id ?? ""}
                    onChange={(e) => setDeskId(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-white px-3 text-base font-medium text-[var(--dist-ink)]"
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
                <p className="rounded-lg bg-[var(--dist-tint)] px-3 py-2 text-xs text-[var(--dist-navy)] [overflow-wrap:anywhere]">
                  Routes to <strong>{selectedDesk.name}</strong>
                  {selectedDesk.email ? ` · ${selectedDesk.email}` : ""}
                </p>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="price-business" className="block text-xs font-semibold text-[var(--dist-ink)]">
                    Restaurant or business
                  </label>
                  <input
                    id="price-business"
                    type="text"
                    required
                    placeholder="e.g., Harbor Grill Tamuning"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-white px-3 text-base text-[var(--dist-ink)] placeholder:text-slate-400"
                  />
                </div>
                <div>
                  <label htmlFor="price-contact" className="block text-xs font-semibold text-[var(--dist-ink)]">
                    Phone or email for reply
                  </label>
                  <input
                    id="price-contact"
                    type="text"
                    required
                    placeholder="(671) 555-0100 or chef@..."
                    value={contactInfo}
                    onChange={(e) => setContactInfo(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-white px-3 text-base text-[var(--dist-ink)] placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="price-notes" className="block text-xs font-semibold text-[var(--dist-ink)]">
                  Notes (optional)
                </label>
                <input
                  id="price-notes"
                  type="text"
                  placeholder="Delivery day, walk-in pickup, or substitute options"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-white px-3 text-base text-[var(--dist-ink)] placeholder:text-slate-400"
                />
              </div>

              {/* Action buttons */}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  className="pressable inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[var(--dist-primary)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--dist-primary-hover)]"
                >
                  Request case price (Demo)
                </button>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleAddToQuoteList}
                    className="pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-4 py-2 text-sm font-semibold text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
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
                    className="pressable inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--dist-border)] bg-white px-4 py-2 text-sm font-medium text-[var(--dist-muted)] hover:bg-[var(--dist-page)] hover:text-[var(--dist-navy)]"
                  >
                    Add &amp; open list
                  </button>
                </div>
                <p className="text-center text-xs font-medium text-[var(--dist-muted)]">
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
