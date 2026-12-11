import { useState, type FormEvent } from "react";
import { Check, CheckCircle2, Info, Mail } from "lucide-react";
import { useDistributor } from "../context";
import { toMailtoHref } from "../utils";

const BUSINESS_TYPES = [
  "Restaurant / Cafe",
  "Hotel / Resort",
  "Supermarket / Retail",
  "Catering / Institution",
  "Other Foodservice",
];

export function AccountPage() {
  const { site, desks } = useDistributor();

  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0] ?? "Restaurant / Cafe");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const generalDesk = desks.find((d) => d.id === "general") ?? desks[0];

  function toggleCategory(category: string) {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category],
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const nextErrors: string[] = [];
    if (!businessName.trim()) nextErrors.push("Enter your business name.");
    if (!contactName.trim()) nextErrors.push("Enter a contact person.");
    if (!phone.trim() && !email.trim()) nextErrors.push("Provide at least a phone number or email.");
    if (!deliveryAddress.trim()) nextErrors.push("Enter your delivery location or village.");
    if (selectedCategories.length === 0) {
      nextErrors.push("Choose at least one product category you expect to order.");
    }

    if (nextErrors.length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors([]);
    setSubmitted(true);
  }

  const mailDraftHref = toMailtoHref(
    generalDesk?.email ?? site.primaryEmail,
    `New Wholesale Account Application — ${businessName}`,
    [
      `Business Name: ${businessName}`,
      `Business Type: ${businessType}`,
      `Contact Person: ${contactName}`,
      phone ? `Phone: ${phone}` : null,
      email ? `Email: ${email}` : null,
      `Delivery Address: ${deliveryAddress}`,
      `Categories Needed: ${selectedCategories.join(", ")}`,
      notes ? `Notes: ${notes}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <p className="text-xs font-bold uppercase tracking-wider text-[var(--dist-primary)]">
        Wholesale Accounts
      </p>
      <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--dist-navy)] sm:text-3xl">
        Open a {site.shortName} account
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-[var(--dist-muted)] sm:text-base">
        For restaurants, hotels, supermarkets, and kitchens across {site.regionServed}. Tell us what
        you order so the right department sets up your delivery schedule.
      </p>

      {/* Demo-only notice */}
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-tint)]/70 px-3.5 py-2.5 text-xs font-medium text-[var(--dist-navy)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--dist-primary)]" aria-hidden="true" />
        <p>Demo only. Nothing is sent. No application data leaves this browser.</p>
      </div>

      {submitted ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-[var(--dist-navy)]">
                Demo account application ready
              </h2>
              <p className="mt-1 text-xs font-semibold text-emerald-800">
                Demo only. Nothing is sent.
              </p>
              <p className="mt-2 text-sm text-[var(--dist-muted)]">
                In production, this application routes directly to{" "}
                <strong className="text-[var(--dist-ink)]">
                  {generalDesk?.name ?? site.businessName}
                </strong>{" "}
                ({generalDesk?.email ?? site.primaryEmail}) with your categories pre-tagged.
              </p>
            </div>
          </div>

          <dl className="mt-5 divide-y divide-[var(--dist-border)] rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-4 text-sm">
            <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:justify-between">
              <dt className="text-[var(--dist-muted)]">Business</dt>
              <dd className="font-semibold text-[var(--dist-ink)]">
                {businessName} ({businessType})
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:justify-between">
              <dt className="text-[var(--dist-muted)]">Contact</dt>
              <dd className="font-semibold text-[var(--dist-ink)]">
                {[contactName, phone, email].filter(Boolean).join(" · ")}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:justify-between">
              <dt className="text-[var(--dist-muted)]">Delivery address</dt>
              <dd className="font-semibold text-[var(--dist-ink)]">{deliveryAddress}</dd>
            </div>
            <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:justify-between">
              <dt className="text-[var(--dist-muted)]">Categories</dt>
              <dd className="font-semibold text-[var(--dist-ink)]">
                {selectedCategories.join(", ")}
              </dd>
            </div>
          </dl>

          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <a
              href={mailDraftHref}
              className="pressable inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--dist-navy)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--dist-primary)]"
            >
              <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Open email draft</span>
            </a>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="pressable inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-4 py-2.5 text-sm font-semibold text-[var(--dist-navy)]"
            >
              Edit details
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-6 space-y-5 rounded-2xl border border-[var(--dist-border)] bg-white p-5 shadow-xs sm:p-6"
        >
          {errors.length > 0 && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <p className="font-bold">Please fix the following before continuing:</p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-5">
                {errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="acct-business" className="block text-sm font-semibold text-[var(--dist-ink)]">
                Business name <span className="text-[var(--dist-accent)]">*</span>
              </label>
              <input
                id="acct-business"
                type="text"
                required
                placeholder="e.g., Pacific Breeze Kitchen"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 text-base focus:border-[var(--dist-primary)] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="acct-type" className="block text-sm font-semibold text-[var(--dist-ink)]">
                Business type <span className="text-[var(--dist-accent)]">*</span>
              </label>
              <select
                id="acct-type"
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 text-base focus:border-[var(--dist-primary)] focus:bg-white"
              >
                {BUSINESS_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="acct-contact" className="block text-sm font-semibold text-[var(--dist-ink)]">
                Contact person <span className="text-[var(--dist-accent)]">*</span>
              </label>
              <input
                id="acct-contact"
                type="text"
                required
                placeholder="Buyer or Chef name"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 text-base focus:border-[var(--dist-primary)] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="acct-phone" className="block text-sm font-semibold text-[var(--dist-ink)]">
                Phone
              </label>
              <input
                id="acct-phone"
                type="tel"
                inputMode="tel"
                placeholder="(671) 555-0100"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 text-base focus:border-[var(--dist-primary)] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="acct-email" className="block text-sm font-semibold text-[var(--dist-ink)]">
                Email
              </label>
              <input
                id="acct-email"
                type="email"
                inputMode="email"
                placeholder="purchasing@business.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 text-base focus:border-[var(--dist-primary)] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="acct-address" className="block text-sm font-semibold text-[var(--dist-ink)]">
              Delivery address / village <span className="text-[var(--dist-accent)]">*</span>
            </label>
            <input
              id="acct-address"
              type="text"
              required
              placeholder="Street address, village (Guam or Saipan)"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 text-sm focus:border-[var(--dist-primary)] focus:bg-white"
            />
          </div>

          <fieldset>
            <legend className="text-sm font-semibold text-[var(--dist-ink)]">
              Product categories needed <span className="text-[var(--dist-accent)]">*</span>
            </legend>
            <p className="mt-0.5 text-xs text-[var(--dist-muted)]">
              Select all lines your kitchen or store plans to order.
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {site.accountCategories.map((category) => {
                const selected = selectedCategories.includes(category);
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleCategory(category)}
                    className={`pressable flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3.5 py-2 text-left text-sm font-medium ${
                      selected
                        ? "border-[var(--dist-primary)] bg-[var(--dist-tint)] text-[var(--dist-navy)]"
                        : "border-[var(--dist-border)] bg-[var(--dist-page)] text-[var(--dist-ink)] hover:bg-white"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        selected
                          ? "border-[var(--dist-primary)] bg-[var(--dist-primary)] text-white"
                          : "border-slate-300 bg-white"
                      }`}
                      aria-hidden="true"
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <span className="min-w-0 leading-snug">{category}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div>
            <label htmlFor="acct-notes" className="block text-sm font-semibold text-[var(--dist-ink)]">
              Delivery window or special notes (optional)
            </label>
            <textarea
              id="acct-notes"
              rows={3}
              placeholder="Receiving hours, dock instructions, or key items you need quoted first"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 py-2.5 text-base focus:border-[var(--dist-primary)] focus:bg-white"
            />
          </div>

          <div className="flex flex-col gap-2 border-t border-[var(--dist-border)] pt-4">
            <button
              type="submit"
              className="pressable inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[var(--dist-primary)] px-5 py-3 text-sm font-bold text-white hover:bg-[var(--dist-primary-hover)]"
            >
              Submit account request (Demo)
            </button>
            <p className="text-center text-xs font-medium text-[var(--dist-muted)]">
              Demo only. Nothing is sent.
            </p>
          </div>
        </form>
      )}
    </div>
  );
}
