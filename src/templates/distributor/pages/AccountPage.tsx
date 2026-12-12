import { useState, type FormEvent } from "react";
import { Check, Mail } from "lucide-react";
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
  const form = site.account;
  const businessTypes = form ? form.businessTypes : BUSINESS_TYPES;
  const askAddress = form ? form.askAddress : true;

  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState(() => (site.account ? site.account.businessTypes?.[0] ?? "" : BUSINESS_TYPES[0] ?? "Restaurant / Cafe"));
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  const generalDesk = desks.find((d) => d.id === (form?.deskId ?? "general")) ?? desks[0];

  function toggleCategory(category: string) {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category],
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const nextErrors: string[] = [];
    if (!businessName.trim()) nextErrors.push(`Enter your ${(form?.businessLabel ?? "business name").toLowerCase()}.`);
    if (!contactName.trim()) nextErrors.push("Enter a contact person.");
    if (!phone.trim() && !email.trim()) nextErrors.push("Provide at least a phone number or email.");
    if (askAddress && !deliveryAddress.trim()) nextErrors.push("Enter your delivery location or village.");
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
      businessType ? `Business Type: ${businessType}` : null,
      `Contact Person: ${contactName}`,
      phone ? `Phone: ${phone}` : null,
      email ? `Email: ${email}` : null,
      deliveryAddress ? `Delivery Address: ${deliveryAddress}` : null,
      `${form?.categoriesLabel ?? "Categories Needed"}: ${selectedCategories.join(", ")}`,
      notes ? `Notes: ${notes}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
  );

  const inputClass = "field";

  return (
    <div className="pb-[var(--space)]">
      <header className="border-b-[1.5px] border-ink">
        <div className="wrap pb-8 pt-10 mid:pt-14">
          <p className="eyebrow text-accent-ink">Wholesale accounts</p>
          {form ? (
            <>
              <h1 className="display display-xl mt-4 max-w-[10em] text-ink">{form.heading}</h1>
              <p className="lede mt-5 max-w-2xl text-ink-2">{form.lede}</p>
            </>
          ) : (
            <>
              <h1 className="display display-xl mt-4 max-w-[6.62em] text-ink">Open a {site.shortName} account</h1>
              <p className="lede mt-5 max-w-2xl text-ink-2">
                For restaurants, hotels, supermarkets and kitchens across {site.regionServed}. Tell us what you order and the
                main office sets up your account and delivery.
              </p>
            </>
          )}
        </div>
      </header>

      <div className="wrap grid grid-cols-1 gap-12 pt-10 wide:grid-cols-12">
        <aside className="wide:col-span-4">
          <p className="stencil rounded-[3px] border-2 border-accent-ink px-3 py-2 text-center text-[1.15rem] text-accent-ink">
            Demo only. Nothing is sent.
          </p>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-2">No application data leaves this browser.</p>

          <h2 className="eyebrow mt-10 text-ink-2">What happens next</h2>
          <ol className="mt-3 border-t border-line-strong">
            {(
              form?.nextSteps ?? [
                `Your application goes to ${generalDesk?.name ?? site.businessName}${generalDesk?.email ? ` (${generalDesk.email})` : ""}.`,
                "The product lines you tick arrive tagged on the application.",
                `${site.facts.deliveryNote}.`,
              ]
            ).map((step, idx) => (
              <li key={step} className="grid grid-cols-[2rem_1fr] gap-2 border-b border-line py-3 text-[15px] leading-relaxed text-ink [overflow-wrap:anywhere]">
                <span className="mono text-accent-ink">{String(idx + 1).padStart(2, "0")}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </aside>

        <div className="wide:col-span-8">
          {submitted ? (
            <section className="case-label p-5 sm:p-7" aria-labelledby="acct-done">
              <p className="eyebrow text-accent-ink">Demo only. Nothing is sent.</p>
              <h2 id="acct-done" className="display display-md mt-3 text-ink">
                Application ready
              </h2>
              <p className="mt-3 text-[15.5px] text-ink-2">
                In production this goes straight to <strong className="text-ink">{generalDesk?.name ?? site.businessName}</strong> (
                {generalDesk?.email ?? site.primaryEmail}) with your categories tagged.
              </p>

              <dl className="mt-6 border-t-[1.5px] border-ink">
                {[
                  ["Business", businessType ? `${businessName} (${businessType})` : businessName],
                  ["Contact", [contactName, phone, email].filter(Boolean).join(" · ")],
                  ...(askAddress ? [["Delivery address", deliveryAddress]] : []),
                  [form?.categoriesLabel ?? "Categories", selectedCategories.join(", ")],
                ].map(([k, v]) => (
                  <div key={k} className="grid grid-cols-1 gap-0.5 border-b border-line py-3 sm:grid-cols-[10rem_1fr] sm:gap-4">
                    <dt className="case-cell-caption pt-0.5">{k}</dt>
                    <dd className="font-medium text-ink [overflow-wrap:anywhere]">{v}</dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <a href={mailDraftHref} className="btn btn-brand flex-1">
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  Open email draft
                </a>
                <button type="button" onClick={() => setSubmitted(false)} className="btn btn-outline">
                  Edit details
                </button>
              </div>
            </section>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {errors.length > 0 ? (
                <div role="alert" className="border-l-4 border-accent-ink bg-ice px-4 py-3 text-[15px] text-ink">
                  <p className="font-semibold">Fix these before continuing:</p>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-ink-2">
                    {errors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className={`grid grid-cols-1 gap-5 ${businessTypes ? "sm:grid-cols-2" : ""}`}>
                <div>
                  <label htmlFor="acct-business" className="field-label">
                    {form?.businessLabel ?? "Business name"} <span className="text-accent-ink">*</span>
                  </label>
                  <input
                    id="acct-business"
                    type="text"
                    required
                    autoComplete="organization"
                    placeholder={site.copy.placeholders.businessName}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className={inputClass}
                  />
                </div>
                {businessTypes ? (
                <div>
                  <label htmlFor="acct-type" className="field-label">
                    Business type <span className="text-accent-ink">*</span>
                  </label>
                  <select id="acct-type" value={businessType} onChange={(e) => setBusinessType(e.target.value)} className={inputClass}>
                    {businessTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div>
                  <label htmlFor="acct-contact" className="field-label">
                    Contact person <span className="text-accent-ink">*</span>
                  </label>
                  <input
                    id="acct-contact"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="Buyer or chef"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="acct-phone" className="field-label">
                    Phone
                  </label>
                  <input
                    id="acct-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder={site.copy.placeholders.phone}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="acct-email" className="field-label">
                    Email
                  </label>
                  <input
                    id="acct-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="purchasing@business.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              {askAddress ? (
              <div>
                <label htmlFor="acct-address" className="field-label">
                  Delivery address or village <span className="text-accent-ink">*</span>
                </label>
                <input
                  id="acct-address"
                  type="text"
                  required
                  autoComplete="street-address"
                  placeholder={site.copy.placeholders.address}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className={inputClass}
                />
              </div>
              ) : null}

              <fieldset>
                <legend className="field-label">
                  {form?.categoriesLabel ?? <>What you&rsquo;ll order</>} <span className="text-accent-ink">*</span>
                </legend>
                <p className="-mt-1 text-[14px] text-ink-2">Tick every line your kitchen or store plans to order.</p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {site.accountCategories.map((category) => {
                    const selected = selectedCategories.includes(category);
                    return (
                      <button
                        key={category}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleCategory(category)}
                        className={`pressable flex min-h-[52px] items-center gap-3 rounded-[3px] border-[1.5px] px-3.5 py-2 text-left text-[15px] font-medium ${
                          selected ? "border-ink bg-ink text-white" : "border-line bg-ice text-ink hover:border-ink"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[2px] border-[1.5px] ${
                            selected ? "border-white bg-white text-ink" : "border-ink-2 bg-transparent"
                          }`}
                          aria-hidden="true"
                        >
                          {selected ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                        </span>
                        <span className="min-w-0 leading-snug">{category}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label htmlFor="acct-notes" className="field-label">
                  Delivery window or notes (optional)
                </label>
                <textarea
                  id="acct-notes"
                  rows={3}
                  placeholder="Receiving hours, dock instructions, or the items you want quoted first"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={`${inputClass} min-h-[96px]`}
                />
              </div>

              <div className="border-t-[1.5px] border-ink pt-5">
                <button type="submit" className="btn btn-accent w-full sm:w-auto sm:px-8">
                  Send application (demo)
                </button>
                <p className="mono mt-3 text-[12.5px] text-ink-2">Demo only. Nothing is sent.</p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
