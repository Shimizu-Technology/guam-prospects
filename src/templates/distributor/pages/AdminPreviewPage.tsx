import { useMemo, useState, type FormEvent } from "react";
import {
  Check,
  Clock,
  ExternalLink,
  MessageCircle,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router";
import { ScrollRow } from "../components/ScrollRow";
import { useDistributor } from "../context";
import type { ContactDesk, HoursRow, MonthlySpecial, MonthlySpecialItem } from "../types";
import { formatDisplayDate, formatPackSummary, matchesCatalogQuery, pluralize } from "../utils";

type AdminTab = "specials" | "desks" | "hours";

export function AdminPreviewPage() {
  const {
    site,
    basePath,
    catalogItems,
    desks,
    hours,
    announcement,
    specials,
    hasAdminOverrides,
    updateOverrides,
    resetOverrides,
    showToast,
  } = useDistributor();

  const [tab, setTab] = useState<AdminTab>("specials");

  // --- Monthly Specials composer state ---
  const [specialTitle, setSpecialTitle] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [specialSummary, setSpecialSummary] = useState("");
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickedItems, setPickedItems] = useState<MonthlySpecialItem[]>([]);

  const pickerResults = useMemo(() => {
    const q = pickerQuery.trim();
    const list = [];
    for (const item of catalogItems) {
      if (q && !matchesCatalogQuery(item, q)) continue;
      list.push(item);
      if (list.length >= 12) break;
    }
    return list;
  }, [catalogItems, pickerQuery]);

  function togglePickedItem(item: (typeof catalogItems)[number]) {
    setPickedItems((prev) => {
      const exists = prev.some((p) => p.id === item.id);
      if (exists) return prev.filter((p) => p.id !== item.id);
      return [
        ...prev,
        {
          id: item.id,
          itemNumber: item.itemNumber,
          description: item.description,
          brand: item.brand,
          packSize: item.packSize,
          uom: item.uom,
          category: item.category,
        },
      ];
    });
  }

  function handlePublishSpecial(e: FormEvent) {
    e.preventDefault();
    if (!specialTitle.trim()) return;
    const newSpecial: MonthlySpecial = {
      id: `sp-${Date.now()}`,
      title: specialTitle.trim(),
      validUntil: validUntil.trim(),
      summary: specialSummary.trim(),
      items: pickedItems,
      createdAt: new Date().toISOString(),
    };
    const ok = updateOverrides((prev) => ({
      ...prev,
      specials: [newSpecial, ...prev.specials],
    }));
    setSpecialTitle("");
    setValidUntil("");
    setSpecialSummary("");
    setPickedItems([]);
    setPickerQuery("");
    showToast(ok ? "Monthly special published to this browser" : "Saved in memory (storage unavailable)");
  }

  function handleDeleteSpecial(id: string) {
    updateOverrides((prev) => ({
      ...prev,
      specials: prev.specials.filter((s) => s.id !== id),
    }));
    showToast("Special removed");
  }

  // --- Desks editor state ---
  const [draftDesks, setDraftDesks] = useState<ContactDesk[]>(() => desks);

  function handleDeskField(id: string, field: keyof ContactDesk, value: string) {
    setDraftDesks((prev) =>
      prev.map((d) => (d.id === id ? { ...d, [field]: value } : d)),
    );
  }

  function handleAddDesk() {
    const newDesk: ContactDesk = {
      id: `desk-${Date.now()}`,
      name: "New Department Desk",
      shortLabel: "New Desk",
      handles: "",
      categories: [],
      email: "",
      phone: site.primaryPhone,
      whatsapp: "",
      location: site.locations[0]?.name ?? "",
      hours: "Mon–Fri 8:00 AM – 5:00 PM",
    };
    setDraftDesks((prev) => [...prev, newDesk]);
  }

  function handleRemoveDesk(id: string) {
    setDraftDesks((prev) => prev.filter((d) => d.id !== id));
  }

  function handleSaveDesks(e: FormEvent) {
    e.preventDefault();
    const cleaned = draftDesks.filter((d) => d.name.trim());
    const ok = updateOverrides((prev) => ({
      ...prev,
      desks: cleaned,
    }));
    showToast(ok ? "Contact desks updated on public site" : "Saved in memory (storage unavailable)");
  }

  // --- Hours & Announcement editor state ---
  const [draftAnnouncement, setDraftAnnouncement] = useState(() => announcement);
  const [draftHours, setDraftHours] = useState<HoursRow[]>(() => hours);

  function handleHourChange(index: number, field: keyof HoursRow, value: string) {
    setDraftHours((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    );
  }

  function handleSaveHoursAndBanner(e: FormEvent) {
    e.preventDefault();
    const ok = updateOverrides((prev) => ({
      ...prev,
      announcement: draftAnnouncement.trim(),
      hours: draftHours.filter((h) => h.days.trim() || h.hours.trim()),
    }));
    showToast(ok ? "Hours & announcement updated" : "Saved in memory (storage unavailable)");
  }

  function handleResetAll() {
    resetOverrides();
    setDraftDesks(site.desks);
    setDraftHours(site.hours);
    setDraftAnnouncement("");
    showToast("Reset to default published data");
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Preview warning header */}
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-900">
              Staff Admin Preview
            </p>
            <h1 className="mt-0.5 text-xl font-extrabold text-amber-950 sm:text-2xl">
              Preview, saves only in this browser
            </h1>
            <p className="mt-1 text-sm text-amber-900/90">
              Post monthly specials from the real catalog, add a WhatsApp line to a desk, or post an
              announcement. Changes update the public pages immediately on this device.
            </p>
          </div>
          {hasAdminOverrides && (
            <button
              type="button"
              onClick={handleResetAll}
              className="pressable inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-white px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-100"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset preview</span>
            </button>
          )}
        </div>

        {/* Quick links to see live changes on public pages */}
        <div className="mt-4">
          <ScrollRow label="Public preview links" fadeBg="#fffbeb">
            <Link
              to={basePath}
              className="pressable inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--dist-navy)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--dist-primary)]"
            >
              <span>View Home</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to={`${basePath}/specials`}
              className="pressable inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100"
            >
              <span>View Specials ({specials.length})</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
            <Link
              to={`${basePath}/contact`}
              className="pressable inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100"
            >
              <span>View Contacts</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </ScrollRow>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6">
        <ScrollRow label="Admin sections" activeKey={tab}>
          <button
            type="button"
            aria-pressed={tab === "specials"}
            onClick={() => setTab("specials")}
            className={`pressable inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === "specials"
                ? "bg-[var(--dist-navy)] text-white"
                : "border border-[var(--dist-border)] bg-white text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Monthly Specials ({specials.length})</span>
          </button>

          <button
            type="button"
            aria-pressed={tab === "desks"}
            onClick={() => setTab("desks")}
            className={`pressable inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === "desks"
                ? "bg-[var(--dist-navy)] text-white"
                : "border border-[var(--dist-border)] bg-white text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
            }`}
          >
            <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Contact Desks &amp; WhatsApp</span>
          </button>

          <button
            type="button"
            aria-pressed={tab === "hours"}
            onClick={() => setTab("hours")}
            className={`pressable inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === "hours"
                ? "bg-[var(--dist-navy)] text-white"
                : "border border-[var(--dist-border)] bg-white text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
            }`}
          >
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Hours &amp; Announcement</span>
          </button>
        </ScrollRow>
      </div>

      {/* TAB 1: Monthly Specials */}
      {tab === "specials" && (
        <div className="mt-5 space-y-6">
          <form
            onSubmit={handlePublishSpecial}
            className="space-y-4 rounded-2xl border border-[var(--dist-border)] bg-white p-5 shadow-xs"
          >
            <div>
              <h2 className="text-base font-bold text-[var(--dist-navy)]">
                Post a monthly special
              </h2>
              <p className="mt-0.5 text-xs text-[var(--dist-muted)]">
                Replaces uploading a PDF flyer. Pick items straight from the catalog and publish from
                your phone.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="sp-title" className="block text-xs font-semibold text-[var(--dist-ink)]">
                  Special title <span className="text-[var(--dist-accent)]">*</span>
                </label>
                <input
                  id="sp-title"
                  type="text"
                  required
                  placeholder="e.g., December Seafood & Pantry Specials"
                  value={specialTitle}
                  onChange={(e) => setSpecialTitle(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 text-base focus:border-[var(--dist-primary)] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="sp-valid" className="block text-xs font-semibold text-[var(--dist-ink)]">
                  Valid until
                </label>
                <input
                  id="sp-valid"
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 text-base focus:border-[var(--dist-primary)] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sp-summary" className="block text-xs font-semibold text-[var(--dist-ink)]">
                Short note (optional)
              </label>
              <input
                id="sp-summary"
                type="text"
                placeholder="e.g., While supplies last. Call Sales for multi-case pricing."
                value={specialSummary}
                onChange={(e) => setSpecialSummary(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 text-base focus:border-[var(--dist-primary)] focus:bg-white"
              />
            </div>

            {/* Catalog Item Picker */}
            <div className="rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="sp-picker" className="text-xs font-bold uppercase tracking-wider text-[var(--dist-navy)]">
                  Attach catalog items ({pickedItems.length} selected)
                </label>
                {pickedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPickedItems([])}
                    className="text-xs font-semibold text-red-700 hover:underline"
                  >
                    Clear selected
                  </button>
                )}
              </div>

              {pickedItems.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {pickedItems.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[var(--dist-navy)] px-2.5 py-1 text-xs font-medium text-white"
                    >
                      <span className="font-mono-tabular shrink-0">#{item.itemNumber}</span>
                      <span className="truncate">{item.description}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setPickedItems((prev) => prev.filter((p) => p.id !== item.id))
                        }
                        aria-label={`Remove ${item.description}`}
                        className="ml-0.5 rounded-full p-0.5 hover:bg-white/20"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="relative mt-2.5">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="sp-picker"
                  type="search"
                  placeholder="Search catalog to attach items (e.g., shrimp, kikkoman, rice)..."
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[var(--dist-border)] bg-white pl-9 pr-3 text-base"
                />
              </div>

              <ul className="mt-2.5 max-h-56 divide-y divide-[var(--dist-border)] overflow-y-auto rounded-xl border border-[var(--dist-border)] bg-white">
                {pickerResults.map((item) => {
                  const selected = pickedItems.some((p) => p.id === item.id);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => togglePickedItem(item)}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${
                          selected ? "bg-[var(--dist-tint)]" : "hover:bg-[var(--dist-page)]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-mono-tabular font-semibold text-[var(--dist-primary)]">
                            #{item.itemNumber}
                          </span>{" "}
                          <span className="font-semibold text-[var(--dist-ink)]">
                            {item.description}
                          </span>
                          <p className="mt-0.5 font-mono-tabular text-[11px] text-[var(--dist-muted)]">
                            {item.brand ? `${item.brand} · ` : ""}
                            {formatPackSummary(item.packSize, item.uom)}
                          </p>
                        </div>
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                            selected
                              ? "border-[var(--dist-primary)] bg-[var(--dist-primary)] text-white"
                              : "border-[var(--dist-border)] bg-[var(--dist-page)] text-[var(--dist-navy)]"
                          }`}
                          aria-hidden="true"
                        >
                          {selected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <button
              type="submit"
              className="pressable inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--dist-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--dist-primary-hover)]"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Publish special to preview</span>
            </button>
          </form>

          {/* Posted specials list */}
          <div className="rounded-2xl border border-[var(--dist-border)] bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-[var(--dist-navy)]">
              Published specials ({specials.length})
            </h2>
            {specials.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--dist-muted)]">
                None posted yet. The public Specials page currently displays its clean empty state.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[var(--dist-border)]">
                {specials.map((sp) => (
                  <li key={sp.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-bold text-[var(--dist-ink)]">{sp.title}</p>
                      <p className="mt-0.5 text-xs text-[var(--dist-muted)]">
                        {pluralize(sp.items.length, "item")}
                        {sp.validUntil ? ` · Valid until ${formatDisplayDate(sp.validUntil)}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSpecial(sp.id)}
                      aria-label={`Delete ${sp.title}`}
                      className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Contact Desks */}
      {tab === "desks" && (
        <form onSubmit={handleSaveDesks} className="mt-5 space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-950">
            <div className="flex items-start gap-2.5">
              <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              <p>
                <strong>WhatsApp channel preview:</strong> Leave WhatsApp blank to show only
                published email/phone channels, or enter a number below (e.g.{" "}
                <span className="font-mono-tabular">+1 671-555-0199</span>) to immediately enable a
                tap-to-WhatsApp button on the public Contacts page.
              </p>
            </div>
          </div>

          {draftDesks.map((desk, idx) => (
            <div
              key={desk.id}
              className="space-y-3 rounded-2xl border border-[var(--dist-border)] bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--dist-navy)]">
                  Desk #{idx + 1}
                </h2>
                {draftDesks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveDesk(desk.id)}
                    className="pressable inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={`desk-name-${desk.id}`} className="block text-xs font-semibold text-[var(--dist-ink)]">
                    Desk name
                  </label>
                  <input
                    id={`desk-name-${desk.id}`}
                    type="text"
                    value={desk.name}
                    onChange={(e) => handleDeskField(desk.id, "name", e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 text-base"
                  />
                </div>
                <div>
                  <label htmlFor={`desk-email-${desk.id}`} className="block text-xs font-semibold text-[var(--dist-ink)]">
                    Email
                  </label>
                  <input
                    id={`desk-email-${desk.id}`}
                    type="email"
                    value={desk.email}
                    onChange={(e) => handleDeskField(desk.id, "email", e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 text-base"
                  />
                </div>
              </div>

              <div>
                <label htmlFor={`desk-handles-${desk.id}`} className="block text-xs font-semibold text-[var(--dist-ink)]">
                  What this desk handles
                </label>
                <input
                  id={`desk-handles-${desk.id}`}
                  type="text"
                  value={desk.handles}
                  onChange={(e) => handleDeskField(desk.id, "handles", e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 text-base"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor={`desk-phone-${desk.id}`} className="block text-xs font-semibold text-[var(--dist-ink)]">
                    Phone
                  </label>
                  <input
                    id={`desk-phone-${desk.id}`}
                    type="tel"
                    value={desk.phone}
                    onChange={(e) => handleDeskField(desk.id, "phone", e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 text-base"
                  />
                </div>
                <div>
                  <label htmlFor={`desk-wa-${desk.id}`} className="block text-xs font-semibold text-emerald-900">
                    WhatsApp number (optional)
                  </label>
                  <input
                    id={`desk-wa-${desk.id}`}
                    type="tel"
                    placeholder="+1 671-..."
                    value={desk.whatsapp}
                    onChange={(e) => handleDeskField(desk.id, "whatsapp", e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-emerald-300 bg-emerald-50/40 px-3 text-base focus:bg-white"
                  />
                </div>
                <div>
                  <label htmlFor={`desk-hours-${desk.id}`} className="block text-xs font-semibold text-[var(--dist-ink)]">
                    Hours
                  </label>
                  <input
                    id={`desk-hours-${desk.id}`}
                    type="text"
                    value={desk.hours}
                    onChange={(e) => handleDeskField(desk.id, "hours", e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 text-base"
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={handleAddDesk}
              className="pressable inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[var(--dist-border)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--dist-navy)] hover:bg-[var(--dist-tint)]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add desk</span>
            </button>
            <button
              type="submit"
              className="pressable inline-flex min-h-[46px] flex-1 items-center justify-center rounded-xl bg-[var(--dist-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--dist-primary-hover)]"
            >
              Save contact desks to preview
            </button>
          </div>
        </form>
      )}

      {/* TAB 3: Hours & Announcement */}
      {tab === "hours" && (
        <form
          onSubmit={handleSaveHoursAndBanner}
          className="mt-5 space-y-5 rounded-2xl border border-[var(--dist-border)] bg-white p-5 shadow-xs"
        >
          <div>
            <label htmlFor="admin-banner" className="block text-sm font-bold text-[var(--dist-navy)]">
              Site-wide announcement banner (optional)
            </label>
            <p className="mt-0.5 text-xs text-[var(--dist-muted)]">
              Appears cleanly under the concept ribbon on every public page (e.g., holiday delivery
              cutoffs or storm closures). Leave blank to hide.
            </p>
            <input
              id="admin-banner"
              type="text"
              placeholder="e.g., Holiday delivery cutoff: Order by Friday 2:00 PM for Saturday routes."
              value={draftAnnouncement}
              onChange={(e) => setDraftAnnouncement(e.target.value)}
              className="mt-2 h-11 w-full rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3.5 text-base focus:border-[var(--dist-primary)] focus:bg-white"
            />
          </div>

          <div className="border-t border-[var(--dist-border)] pt-4">
            <h2 className="text-sm font-bold text-[var(--dist-navy)]">
              Operating hours ({site.timezoneLabel})
            </h2>
            <div className="mt-3 space-y-2.5">
              {draftHours.map((row, idx) => (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    aria-label={`Days row ${idx + 1}`}
                    value={row.days}
                    onChange={(e) => handleHourChange(idx, "days", e.target.value)}
                    className="h-11 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 text-base"
                  />
                  <input
                    type="text"
                    aria-label={`Hours row ${idx + 1}`}
                    value={row.hours}
                    onChange={(e) => handleHourChange(idx, "hours", e.target.value)}
                    className="h-11 rounded-xl border border-[var(--dist-border)] bg-[var(--dist-page)] px-3 text-base"
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="pressable inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[var(--dist-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--dist-primary-hover)]"
          >
            Save hours &amp; announcement to preview
          </button>
        </form>
      )}
    </div>
  );
}
