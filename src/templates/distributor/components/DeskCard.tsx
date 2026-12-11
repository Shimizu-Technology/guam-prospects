import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { ContactDesk } from "../types";
import { toMailtoHref, toTelHref, toWhatsAppHref } from "../utils";

export function DeskCard({
  desk,
  compact = false,
}: {
  desk: ContactDesk;
  compact?: boolean;
}) {
  const mailHref = toMailtoHref(desk.email);
  const telHref = toTelHref(desk.phone);
  const waHref = toWhatsAppHref(desk.whatsapp);

  return (
    <article className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--dist-border)] bg-[var(--dist-card)] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="min-w-0 break-words text-base font-bold leading-snug text-[var(--dist-navy)] sm:text-lg">
            {desk.name}
          </h3>
          {desk.categories.length > 0 && !compact && (
            <div className="flex flex-wrap gap-1.5">
              {desk.categories.map((cat) => (
                <span
                  key={cat}
                  className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-[var(--dist-tint)] px-2.5 py-0.5 text-xs font-medium text-[var(--dist-navy)]"
                >
                  {cat}
                </span>
              ))}
            </div>
          )}
        </div>

        {desk.handles.trim() ? (
          <p className="mt-2 break-words text-sm leading-relaxed text-[var(--dist-muted)]">
            {desk.handles}
          </p>
        ) : null}

        {(desk.location.trim() || desk.hours.trim()) && (
          <div className="mt-3 flex flex-col gap-1.5 text-xs text-[var(--dist-muted)]">
            {desk.location.trim() ? (
              <span className="inline-flex min-w-0 items-start gap-1.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
                <span className="min-w-0 break-words">{desk.location}</span>
              </span>
            ) : null}
            {desk.hours.trim() ? (
              <span className="inline-flex min-w-0 items-start gap-1.5">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
                <span className="min-w-0 break-words">{desk.hours}</span>
              </span>
            ) : null}
          </div>
        )}
      </div>

      {(mailHref || telHref || waHref) && (
        <div className="mt-4 flex flex-col gap-2 border-t border-[var(--dist-border)] pt-4">
          {mailHref && (
            <a
              href={mailHref}
              className="pressable flex min-h-[44px] w-full min-w-0 items-center gap-2.5 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 py-2.5 text-sm font-medium text-[var(--dist-ink)] hover:border-[var(--dist-primary)] hover:bg-[var(--dist-tint)]"
            >
              <Mail className="h-4 w-4 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere] leading-snug">{desk.email}</span>
            </a>
          )}

          {telHref && (
            <a
              href={telHref}
              className="pressable flex min-h-[44px] w-full min-w-0 items-center gap-2.5 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 py-2.5 text-sm font-medium text-[var(--dist-ink)] hover:border-[var(--dist-primary)] hover:bg-[var(--dist-tint)]"
            >
              <Phone className="h-4 w-4 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
              <span className="min-w-0 flex-1 tabular-nums [overflow-wrap:anywhere] leading-snug">
                {desk.phone}
              </span>
            </a>
          )}

          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="pressable flex min-h-[44px] w-full min-w-0 items-center gap-2.5 rounded-xl border border-emerald-700/25 bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <MessageCircle className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <span className="min-w-0 flex-1 tabular-nums [overflow-wrap:anywhere] leading-snug">
                WhatsApp · {desk.whatsapp}
              </span>
            </a>
          )}
        </div>
      )}
    </article>
  );
}
