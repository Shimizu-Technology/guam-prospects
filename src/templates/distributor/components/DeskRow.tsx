import { Mail, MessageCircle, Phone } from "lucide-react";
import { useDistributor } from "../context";
import type { ContactDesk } from "../types";
import { ScrollRow } from "./ScrollRow";
import { toMailtoHref, toTelHref, toWhatsAppHref } from "../utils";
import { zoneStyle } from "../zone";

/**
 * One desk as an editorial row: number, name, what it handles, direct lines. A desk
 * phone that is just the shared main line isn't repeated; pages print that line once.
 */
export function DeskRow({
  desk,
  index,
  compact = false,
  headingLevel = "h3",
}: {
  desk: ContactDesk;
  index: number;
  compact?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const { site, zoneFor } = useDistributor();
  const Heading = headingLevel;
  const mailHref = toMailtoHref(desk.email);
  const deskTel = toTelHref(desk.phone);
  const telHref = deskTel && deskTel !== site.primaryPhoneHref ? deskTel : "";
  const waHref = toWhatsAppHref(desk.whatsapp);

  return (
    <article className="grid grid-cols-1 gap-x-8 gap-y-4 border-b border-line py-6 mid:grid-cols-12 mid:py-8">
      <div className="flex min-w-0 gap-4 mid:col-span-7">
        <span className="mono shrink-0 pt-1 text-[15px] text-accent-ink" aria-hidden="true">
          {String(index + 1).padStart(2, "0")}
        </span>
        <div className="min-w-0">
          <Heading className="display display-sm text-ink [overflow-wrap:anywhere]">{desk.name}</Heading>
          {desk.handles.trim() ? (
            <p className="mt-2 max-w-xl text-[15.5px] leading-relaxed text-ink-2 [overflow-wrap:anywhere]">{desk.handles}</p>
          ) : null}
          {!compact && (desk.categories.length > 0 || desk.location.trim() || desk.hours.trim()) ? (
            <div className="mt-3 flex flex-col gap-2">
              {desk.categories.length > 0 ? (
                <ScrollRow label={`${desk.shortLabel} handles`} className="-mr-[var(--gutter)] mid:mr-0">
                  {desk.categories.map((cat) => {
                    const zone = zoneFor(cat);
                    return (
                      <span
                        key={cat}
                        style={zoneStyle(zone)}
                        className={`whitespace-nowrap rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] ${
                          zone ? "zone-band" : "border border-line-strong text-ink"
                        }`}
                      >
                        {cat}
                      </span>
                    );
                  })}
                </ScrollRow>
              ) : null}
              {desk.location.trim() || desk.hours.trim() ? (
                <p className="font-mono text-[12.5px] font-medium tracking-[0.02em] text-ink-2 [overflow-wrap:anywhere]">
                  {[desk.location.trim(), desk.hours.trim()].filter(Boolean).join(" · ")}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {mailHref || telHref || waHref ? (
        <div className="flex min-w-0 flex-col gap-2 mid:col-span-5 mid:items-stretch mid:pt-1">
          {mailHref ? (
            <a href={mailHref} className="btn btn-outline min-w-0 justify-start whitespace-normal text-left">
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 font-mono text-[14px] font-medium [overflow-wrap:anywhere]">{desk.email}</span>
            </a>
          ) : null}
          {telHref ? (
            <a href={telHref} className="btn btn-outline min-w-0 justify-start whitespace-normal text-left">
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 font-mono text-[14px] font-medium tabular-nums [overflow-wrap:anywhere]">{desk.phone}</span>
            </a>
          ) : null}
          {waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline min-w-0 justify-start whitespace-normal text-left"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 font-mono text-[14px] font-medium tabular-nums [overflow-wrap:anywhere]">
                WhatsApp {desk.whatsapp}
              </span>
            </a>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
