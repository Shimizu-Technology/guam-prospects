import { ArrowRight, CreditCard } from "lucide-react";
import { Link } from "react-router";
import { useDistributor } from "../context";
import type { ContactDesk } from "../types";
import { toMailtoHref, toTelHref, toWhatsAppHref } from "../utils";

function Line({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <p className="flex min-w-0 items-baseline gap-3 wide:block">
      <span className="w-12 shrink-0 font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-ink-2 wide:sr-only">{label}</span>
      <span className="min-w-0">
        {href ? (
          <a
            href={href}
            className="inline-flex min-h-[44px] items-center font-mono text-[14.5px] text-ink underline decoration-line-strong/40 underline-offset-4 [overflow-wrap:anywhere] hover:decoration-ink wide:min-h-0 wide:py-1"
          >
            {value}
          </a>
        ) : (
          <span className="inline-flex min-h-[32px] items-center font-mono text-[14.5px] text-ink [overflow-wrap:anywhere] wide:min-h-0 wide:py-1">{value}</span>
        )}
      </span>
    </p>
  );
}

/**
 * Desks as a ruled table: desk, what it handles, phone, fax, email. Only the lines the
 * business publishes; a desk with a page link (a sign-up form) points there instead.
 */
export function DeskTable({ headingLevel = "h3" }: { headingLevel?: "h2" | "h3" }) {
  const { desks, basePath, showToast } = useDistributor();
  const Heading = headingLevel;

  if (desks.length === 0) {
    return <p className="border-y-[1.5px] border-ink py-8 text-[16px] text-ink-2">No desks are listed right now.</p>;
  }

  const cell = (desk: ContactDesk, kind: "phone" | "fax" | "email") => {
    if (kind === "phone" && desk.phone.trim()) return <Line label="Tel" value={desk.phone} href={toTelHref(desk.phone)} />;
    if (kind === "fax" && desk.fax?.trim()) return <Line label="Fax" value={desk.fax} />;
    if (kind === "email" && desk.email.trim()) return <Line label="Email" value={desk.email} href={toMailtoHref(desk.email)} />;
    return <span aria-hidden="true" className="hidden font-mono text-ink-2/50 wide:inline">—</span>;
  };

  return (
    <div>
      <div
        aria-hidden="true"
        className="hidden grid-cols-[13rem_minmax(0,1fr)_11rem_9.5rem_14rem] gap-x-6 border-b-[1.5px] border-ink pb-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-ink-2 wide:grid"
      >
        <span>Desk</span>
        <span>Handles</span>
        <span>Phone</span>
        <span>Fax</span>
        <span>Email</span>
      </div>
      <ul className="border-t-[1.5px] border-ink wide:border-t-0">
        {desks.map((desk) => (
          <li
            key={desk.id}
            className="grid grid-cols-1 gap-x-6 gap-y-2 border-b border-line py-5 wide:grid-cols-[13rem_minmax(0,1fr)_11rem_9.5rem_14rem] wide:items-start wide:py-4"
          >
            <Heading className="font-display text-[1.4rem] font-extrabold italic leading-tight [font-stretch:112%] text-ink [overflow-wrap:anywhere] wide:text-[1.3rem]">
              {desk.name}
            </Heading>
            <div className="min-w-0">
              {desk.handles.trim() ? <p className="text-[16.5px] leading-snug text-ink [overflow-wrap:anywhere]">{desk.handles}</p> : null}
              {desk.contactNote ? <p className="mt-1 font-mono text-[12.5px] tracking-[0.02em] text-ink-2">{desk.contactNote}</p> : null}
              <div className="mt-1 flex flex-wrap gap-x-5">
                {desk.whatsapp.trim() ? (
                  <a href={toWhatsAppHref(desk.whatsapp)} target="_blank" rel="noopener noreferrer" className="link-arrow text-[15px] text-brand">
                    WhatsApp <span className="font-mono not-italic">{desk.whatsapp}</span>
                  </a>
                ) : null}
                {desk.pageLink ? (
                  <Link to={`${basePath}/${desk.pageLink.path}`} className="link-arrow text-[15px] text-brand">
                    {desk.pageLink.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : null}
                {desk.demoLink ? (
                  <button
                    type="button"
                    onClick={() => showToast(`Demo link. ${desk.demoLink?.note ?? ""}`.trim())}
                    className="link-arrow text-[15px] text-brand"
                  >
                    <CreditCard className="h-4 w-4" aria-hidden="true" />
                    {desk.demoLink.label}
                    <span className="rounded-[2px] border border-line-strong px-1 font-mono text-[10.5px] not-italic uppercase tracking-[0.1em] text-ink-2 no-underline">
                      Demo
                    </span>
                  </button>
                ) : null}
              </div>
            </div>
            <div className="contents">
              <div className="wide:col-start-3 wide:row-start-1">{cell(desk, "phone")}</div>
              <div className="wide:col-start-4 wide:row-start-1">{cell(desk, "fax")}</div>
              <div className="wide:col-start-5 wide:row-start-1">{cell(desk, "email")}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
