import { useEffect, useRef, useId, useState, type FormEvent } from "react";
import { CheckCircle2, Mail, Phone, X } from "lucide-react";
import { useDistributor } from "../context";
import { useModalFocus } from "../useModalFocus";
import { dateParts, toMailtoHref, toTelHref } from "../utils";
import { SheetTag } from "./SheetTag";

const CHANNELS = ["Email", "Fax", "Pick up a printed copy"] as const;

/** Ask the sales desk for the current copy of a published sheet. Demo only. */
export function SheetRequestSheet() {
  const { activeSheet, closeSheetRequest, desks, site } = useDistributor();
  const headingId = useId();
  const [businessName, setBusinessName] = useState("");
  const [contact, setContact] = useState("");
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>("Email");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!activeSheet) return;
    setSubmitted(false);
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeSheetRequest();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSheet, closeSheetRequest]);

  const panelRef = useRef<HTMLDivElement>(null);
  useModalFocus(Boolean(activeSheet), panelRef);

  if (!activeSheet) return null;

  const desk = desks.find((d) => d.id === site.system?.sheetDeskId) ?? desks[0];
  const date = dateParts(activeSheet.updated);
  const subject = `This week's ${activeSheet.name} sheet (${activeSheet.code})`;
  const mailHref = desk?.email
    ? toMailtoHref(
        desk.email,
        subject,
        [`Please send this week's ${activeSheet.name} sheet.`, businessName ? `Business: ${businessName}` : null, contact ? `Reply to: ${contact}` : null, `Send by: ${channel}`]
          .filter(Boolean)
          .join("\n"),
      )
    : "";

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
  }

  return (
    <div
      className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-[color-mix(in_srgb,var(--d-brand-night)_60%,transparent)] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={headingId}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeSheetRequest();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="sheet-panel flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[10px] bg-paper shadow-2xl sm:max-w-lg sm:rounded-[3px]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <p className="eyebrow text-accent-ink">Request a sheet</p>
            <h2 id={headingId} className="display mt-2 text-[1.6rem] text-ink [overflow-wrap:anywhere]">
              This week&rsquo;s {activeSheet.name} sheet
            </h2>
          </div>
          <button
            type="button"
            onClick={closeSheetRequest}
            aria-label="Close sheet request"
            className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-[2px] text-ink-2 hover:bg-paper-2 hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4" style={{ overscrollBehavior: "contain" }}>
          <div className="flex items-center justify-between gap-3 border-y-[1.5px] border-ink py-3">
            <SheetTag sheet={activeSheet} />
            <p className="font-mono text-[13px] text-ink-2">Last updated {date?.short ?? activeSheet.updated}</p>
          </div>

          {submitted ? (
            <div className="mt-4 border-l-4 border-accent-ink bg-ice p-4">
              <p className="eyebrow flex items-center gap-2 text-accent-ink">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Demo only. Nothing is sent.
              </p>
              <p className="mt-2 text-[15.5px] text-ink">
                In production this goes to <strong>{desk?.name ?? site.businessName}</strong>
                {desk?.email ? ` (${desk.email})` : ""}, asking for the {activeSheet.name} sheet by {channel.toLowerCase()}.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                {mailHref ? (
                  <a href={mailHref} className="btn btn-ink flex-1">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    Open email draft
                  </a>
                ) : null}
                {desk?.phone ? (
                  <a href={toTelHref(desk.phone)} className="btn btn-outline">
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span className="font-mono not-italic">{desk.phone}</span>
                  </a>
                ) : null}
              </div>
              <button type="button" onClick={closeSheetRequest} className="link-arrow mt-2 text-[15px] text-brand">
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="sheet-business" className="field-label">
                    Business
                  </label>
                  <input
                    id="sheet-business"
                    type="text"
                    required
                    autoComplete="organization"
                    placeholder={site.copy.placeholders.businessName}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="field"
                  />
                </div>
                <div>
                  <label htmlFor="sheet-contact" className="field-label">
                    Email or fax for the sheet
                  </label>
                  <input
                    id="sheet-contact"
                    type="text"
                    required
                    placeholder={site.copy.placeholders.contact}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    className="field"
                  />
                </div>
              </div>
              <fieldset>
                <legend className="field-label">Send it by</legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {CHANNELS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={channel === c}
                      onClick={() => setChannel(c)}
                      className={`pressable min-h-[48px] rounded-[2px] border-[1.5px] px-3 text-left text-[15px] leading-tight ${
                        channel === c ? "border-ink bg-ink text-white" : "border-line bg-ice text-ink hover:border-ink"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </fieldset>
              <p className="text-[14.5px] text-ink-2">
                Routes to {desk?.name ?? "the sales desk"}
                {desk?.email ? <span className="font-mono text-[13px]"> · {desk.email}</span> : null}
                {desk?.phone ? <span className="font-mono text-[13px]"> · {desk.phone}</span> : null}
              </p>
              <button type="submit" className="btn btn-accent w-full">
                Request the {activeSheet.code} sheet (demo)
              </button>
              <p className="text-center font-mono text-[12.5px] text-ink-2">Demo only. Nothing is sent.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
