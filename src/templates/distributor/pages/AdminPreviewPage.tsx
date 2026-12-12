import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { ArrowRight, Check, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { Link } from "react-router";
import { LabelRow } from "../components/CaseLabel";
import { ScrollRow } from "../components/ScrollRow";
import { useDistributor } from "../context";
import type { CatalogItem, ContactDesk, HoursRow, MonthlySpecial, MonthlySpecialItem, SiteUpdate } from "../types";
import { formatDisplayDate, matchesCatalogQuery, pluralize } from "../utils";

type AdminTab = "specials" | "updates" | "desks" | "hours";

const UPDATE_KINDS: { id: SiteUpdate["status"]; label: string }[] = [
  { id: "closed", label: "Closed" },
  { id: "half", label: "Half day" },
  { id: "open", label: "Open" },
  { id: "preorder", label: "Pre-order" },
  { id: "notice", label: "Notice" },
];

const PICKER_LIMIT = 12;

/** A ruled kraft panel: the admin's one surface, so it reads like the rest of the site. */
function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`grain border-t-[1.5px] border-ink bg-paper-2 px-4 py-6 sm:px-6 sm:py-7 ${className}`}>{children}</section>;
}

export function AdminPreviewPage() {
  const {
    site,
    basePath,
    catalogItems,
    catalogStatus,
    requestCatalog,
    desks,
    hours,
    announcement,
    specials,
    overrides,
    hasAdminOverrides,
    updateOverrides,
    resetOverrides,
    showToast,
  } = useDistributor();

  const updatesPage = site.updatesPage;
  const [tab, setTab] = useState<AdminTab>(updatesPage ? "updates" : "specials");

  useEffect(() => {
    if (!site.updatesPage) requestCatalog();
  }, [requestCatalog, site.updatesPage]);

  // --- Specials composer ---
  const [specialTitle, setSpecialTitle] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [specialSummary, setSpecialSummary] = useState("");
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickedItems, setPickedItems] = useState<MonthlySpecialItem[]>([]);

  const pickerResults = useMemo(() => {
    const q = pickerQuery.trim();
    const list: CatalogItem[] = [];
    for (const item of catalogItems) {
      if (q && !matchesCatalogQuery(item, q)) continue;
      list.push(item);
      if (list.length >= PICKER_LIMIT) break;
    }
    return list;
  }, [catalogItems, pickerQuery]);

  function togglePickedItem(item: CatalogItem) {
    setPickedItems((prev) => {
      if (prev.some((p) => p.id === item.id)) return prev.filter((p) => p.id !== item.id);
      const { id, itemNumber, description, brand, packSize, uom, category } = item;
      return [...prev, { id, itemNumber, description, brand, packSize, uom, category }];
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
    const ok = updateOverrides((prev) => ({ ...prev, specials: [newSpecial, ...prev.specials] }));
    setSpecialTitle("");
    setValidUntil("");
    setSpecialSummary("");
    setPickedItems([]);
    setPickerQuery("");
    showToast(ok ? "Special posted in this browser" : "Posted until you close this tab (browser storage is off)");
  }

  function handleDeleteSpecial(id: string) {
    updateOverrides((prev) => ({ ...prev, specials: prev.specials.filter((s) => s.id !== id) }));
    showToast("Special removed");
  }

  // --- Updates composer (sites with an updates page) ---
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateDate, setUpdateDate] = useState("");
  const [updateStatus, setUpdateStatus] = useState<SiteUpdate["status"]>("closed");
  const [updateNote, setUpdateNote] = useState("");

  function handlePostUpdate(e: FormEvent) {
    e.preventDefault();
    if (!updateTitle.trim()) return;
    const next: SiteUpdate = {
      id: `up-${Date.now()}`,
      date: updateDate.trim(),
      title: updateTitle.trim(),
      status: updateStatus,
      note: updateNote.trim() || undefined,
    };
    const ok = updateOverrides((prev) => ({ ...prev, updates: [next, ...prev.updates] }));
    setUpdateTitle("");
    setUpdateDate("");
    setUpdateNote("");
    showToast(ok ? "Update posted in this browser" : "Posted until you close this tab (browser storage is off)");
  }

  function handleDeleteUpdate(id: string) {
    const ok = updateOverrides((prev) => ({ ...prev, updates: prev.updates.filter((u) => u.id !== id) }));
    showToast(ok ? "Update removed" : "Removed until you close this tab (browser storage is off)");
  }

  // --- Desks editor ---
  const [draftDesks, setDraftDesks] = useState<ContactDesk[]>(() => desks);
  // Desks edit the second line the business publishes: fax, or WhatsApp by default.
  const faxDesks = site.deskChannel === "fax";
  // Only the first hour set is editable here; the rest are named so staff know which this is.
  const [editableHoursGroup, ...otherHoursGroups] = site.hoursGroups ?? [];

  function handleDeskField(id: string, field: keyof ContactDesk, value: string) {
    setDraftDesks((prev) => prev.map((d) => (d.id === id ? { ...d, [field]: value } : d)));
  }

  function handleAddDesk() {
    const newDesk: ContactDesk = {
      id: `desk-${Date.now()}`,
      name: "New desk",
      shortLabel: "New desk",
      handles: "",
      categories: [],
      email: "",
      phone: site.primaryPhone,
      whatsapp: "",
      location: site.locations[0]?.name ?? "",
      hours: site.hours[0] ? `${site.hours[0].days} ${site.hours[0].hours}` : "",
    };
    setDraftDesks((prev) => [...prev, newDesk]);
  }

  function handleRemoveDesk(id: string) {
    setDraftDesks((prev) => prev.filter((d) => d.id !== id));
  }

  function handleSaveDesks(e: FormEvent) {
    e.preventDefault();
    const cleaned = draftDesks.filter((d) => d.name.trim());
    const ok = updateOverrides((prev) => ({ ...prev, desks: cleaned }));
    showToast(ok ? "Desks saved in this browser" : "Saved until you close this tab (browser storage is off)");
  }

  // --- Hours and notice editor ---
  const [draftAnnouncement, setDraftAnnouncement] = useState(() => announcement);
  const [draftHours, setDraftHours] = useState<HoursRow[]>(() => hours);

  function handleHourChange(index: number, field: keyof HoursRow, value: string) {
    setDraftHours((prev) => prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)));
  }

  function handleSaveHoursAndBanner(e: FormEvent) {
    e.preventDefault();
    const ok = updateOverrides((prev) => ({
      ...prev,
      announcement: draftAnnouncement.trim(),
      hours: draftHours.filter((h) => h.days.trim() || h.hours.trim()),
    }));
    showToast(ok ? "Hours and notice saved in this browser" : "Saved until you close this tab (browser storage is off)");
  }

  function handleResetAll() {
    resetOverrides();
    setDraftDesks(site.desks);
    setDraftHours(site.hours);
    setDraftAnnouncement("");
    showToast("Back to the published site");
  }

  const tabs: { id: AdminTab; label: string; count?: number }[] = [
    updatesPage
      ? { id: "updates", label: updatesPage.navLabel, count: overrides.updates.length }
      : { id: "specials", label: "Specials", count: specials.length },
    { id: "desks", label: "Desks" },
    { id: "hours", label: "Hours" },
  ];

  const viewLinks = [
    { to: basePath, label: "Home" },
    updatesPage
      ? { to: `${basePath}/${updatesPage.path}`, label: `${updatesPage.navLabel} page` }
      : { to: `${basePath}/specials`, label: `Specials page (${specials.length})` },
    { to: `${basePath}/contact`, label: "Who to contact" },
  ];

  return (
    <div className="pb-[var(--space)]">
      <header className="border-b-[1.5px] border-ink">
        <div className="wrap grid grid-cols-1 gap-8 pb-8 pt-10 mid:pt-14 wide:grid-cols-12 wide:gap-14">
          <div className="wide:col-span-8">
            <p className="eyebrow text-accent-ink">Staff preview</p>
            {updatesPage ? (
              <>
                <h1 className="display display-xl mt-4 max-w-[9em] text-ink">Updates, desks and hours.</h1>
                <p className="lede mt-5 max-w-2xl text-ink-2">
                  Post a holiday closure or a pre-order notice from your phone, fix a desk&rsquo;s email, or put up a notice
                  across the top of the site. The public pages change right away, on this device only.
                </p>
              </>
            ) : (
              <>
                <h1 className="display display-xl mt-4 max-w-[7em] text-ink">Specials, desks and hours.</h1>
                <p className="lede mt-5 max-w-2xl text-ink-2">
                  Post this month&rsquo;s specials straight from the catalog, add a WhatsApp number to a desk, or put up a
                  notice. The public pages change right away, on this device only.
                </p>
              </>
            )}
          </div>
          <aside className="wide:col-span-4 wide:pt-10">
            <p className="stencil rounded-[3px] border-2 border-accent-ink px-3 py-2 text-center text-[1.15rem] text-accent-ink">
              Preview. Saves only in this browser.
            </p>
            <h2 className="eyebrow mt-6 text-ink-2">See your changes</h2>
            <ul className="mt-2 border-t border-line-strong">
              {viewLinks.map((link) => (
                <li key={link.to} className="border-b border-line">
                  <Link to={link.to} className="flex min-h-[48px] items-center justify-between gap-3 text-[15px] font-semibold text-ink hover:text-brand">
                    {link.label}
                    <ArrowRight className="h-4 w-4 text-ink-2" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            {hasAdminOverrides ? (
              <button type="button" onClick={handleResetAll} className="btn btn-outline btn-sm mt-4 w-full">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Undo every change
              </button>
            ) : null}
          </aside>
        </div>
      </header>

      <div className="wrap">
        <div className="mt-6 border-b border-line">
          <ScrollRow label="Admin sections" activeKey={tab} className="-mr-[var(--gutter)] mid:mr-0">
            {tabs.map((t, idx) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTab(t.id)}
                  className={`relative mr-5 inline-flex min-h-[52px] items-baseline gap-2 whitespace-nowrap text-[15.5px] font-semibold after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:transition-transform after:duration-200 ${
                    active ? "text-ink after:scale-x-100 after:bg-accent" : "text-ink-2 after:scale-x-0 after:bg-accent hover:text-ink"
                  }`}
                >
                  <span className="mono text-[12px] text-accent-ink">{String(idx + 1).padStart(2, "0")}</span>
                  {t.label}
                  {t.count !== undefined ? <span className="mono text-[12.5px] text-ink-2">{t.count}</span> : null}
                </button>
              );
            })}
          </ScrollRow>
        </div>

        {tab === "specials" ? (
          <div className="mt-8 grid grid-cols-1 gap-10 wide:grid-cols-12">
            <form onSubmit={handlePublishSpecial} className="wide:col-span-7">
              <Panel>
                <h2 className="display display-md text-ink">Post a special</h2>
                <p className="mt-2 max-w-lg text-[15px] text-ink-2">
                  Pick lines from the catalog instead of making a PDF flyer. Each one shows with its pack size and an
                  Ask-price button.
                </p>

                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sp-title" className="field-label">
                      Title <span className="text-accent-ink">*</span>
                    </label>
                    <input
                      id="sp-title"
                      type="text"
                      required
                      placeholder={site.copy.placeholders.specialTitle}
                      value={specialTitle}
                      onChange={(e) => setSpecialTitle(e.target.value)}
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="sp-valid" className="field-label">
                      Good through
                    </label>
                    <input id="sp-valid" type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="field" />
                  </div>
                </div>
                <div className="mt-5">
                  <label htmlFor="sp-summary" className="field-label">
                    Short note
                  </label>
                  <input
                    id="sp-summary"
                    type="text"
                    placeholder="While supplies last"
                    value={specialSummary}
                    onChange={(e) => setSpecialSummary(e.target.value)}
                    className="field"
                  />
                </div>

                <div className="mt-7 border-t border-line-strong pt-5">
                  <div className="flex min-h-[44px] items-center justify-between gap-3">
                    <h3 className="field-label mb-0">Lines in this special · {pickedItems.length}</h3>
                    {pickedItems.length > 0 ? (
                      <button type="button" onClick={() => setPickedItems([])} className="min-h-[44px] px-1 text-[14px] font-semibold text-accent-ink hover:underline">
                        Clear
                      </button>
                    ) : null}
                  </div>
                  {pickedItems.length > 0 ? (
                    <ul className="divide-y divide-line border-y-[1.5px] border-ink bg-ice">
                      {pickedItems.map((item) => (
                        <li key={item.id}>
                          <LabelRow
                            item={item}
                            action={
                              <button
                                type="button"
                                onClick={() => setPickedItems((prev) => prev.filter((p) => p.id !== item.id))}
                                className="btn btn-sm btn-outline mr-2"
                                aria-label={`Remove ${item.description}`}
                              >
                                Remove
                              </button>
                            }
                          />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[14.5px] text-ink-2">None yet. Search below and add lines.</p>
                  )}
                </div>

                <div className="mt-6">
                  <label htmlFor="sp-picker" className="field-label">
                    Find catalog lines
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-2" aria-hidden="true" />
                    <input
                      id="sp-picker"
                      type="search"
                      enterKeyHint="search"
                      autoComplete="off"
                      placeholder={site.copy.placeholders.adminPicker}
                      value={pickerQuery}
                      onChange={(e) => setPickerQuery(e.target.value)}
                      className="field pl-11"
                    />
                  </div>
                  <ul className="mt-3 max-h-[26rem] divide-y divide-line overflow-y-auto border-y-[1.5px] border-ink bg-ice" aria-label="Catalog lines">
                    {catalogStatus !== "ready" ? (
                      <li className="px-4 py-5 text-[14.5px] text-ink-2">Loading the catalog…</li>
                    ) : pickerResults.length === 0 ? (
                      <li className="px-4 py-5 text-[14.5px] text-ink-2">Nothing matches &ldquo;{pickerQuery.trim()}&rdquo;.</li>
                    ) : (
                      pickerResults.map((item) => {
                        const selected = pickedItems.some((p) => p.id === item.id);
                        return (
                          <li key={item.id}>
                            <LabelRow
                              item={item}
                              action={
                                <button
                                  type="button"
                                  onClick={() => togglePickedItem(item)}
                                  aria-pressed={selected}
                                  aria-label={`${selected ? "Remove" : "Add"} ${item.description}`}
                                  className={`btn btn-sm mr-2 min-w-[5.5rem] ${selected ? "btn-ink" : "btn-outline"}`}
                                >
                                  {selected ? <Check className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                                  {selected ? "Added" : "Add"}
                                </button>
                              }
                            />
                          </li>
                        );
                      })
                    )}
                  </ul>
                </div>

                <button type="submit" className="btn btn-accent mt-7 w-full">
                  Post special to the preview
                </button>
              </Panel>
            </form>

            <section className="wide:col-span-5" aria-labelledby="posted-heading">
              <h2 id="posted-heading" className="eyebrow text-accent-ink">
                Posted specials · {specials.length}
              </h2>
              {specials.length === 0 ? (
                <div className="mt-3 border-t-[1.5px] border-ink pt-4">
                  <p className="display display-sm text-ink">Nothing posted yet.</p>
                  <p className="mt-2 max-w-sm text-[15px] text-ink-2">
                    Until you post one, the Specials page says no specials are posted and points buyers to the catalog.
                  </p>
                </div>
              ) : (
                <ul className="mt-3 border-t-[1.5px] border-ink">
                  {specials.map((sp) => (
                    <li key={sp.id} className="flex items-start justify-between gap-3 border-b border-line py-4">
                      <div className="min-w-0">
                        <p className="display text-[1.45rem] text-ink [overflow-wrap:anywhere]">{sp.title}</p>
                        <p className="mono mt-1 text-[12.5px] text-ink-2">
                          {pluralize(sp.items.length, "line")}
                          {sp.validUntil ? ` · good through ${formatDisplayDate(sp.validUntil)}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSpecial(sp.id)}
                        aria-label={`Delete ${sp.title}`}
                        className="btn btn-sm btn-outline h-11 w-11 min-w-11 shrink-0 px-0"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : null}

        {tab === "updates" && updatesPage ? (
          <div className="mt-8 grid grid-cols-1 gap-10 wide:grid-cols-12">
            <form onSubmit={handlePostUpdate} className="min-w-0 wide:col-span-7">
              <Panel>
                <h2 className="display display-md text-ink">Post an update</h2>
                <p className="mt-2 max-w-lg text-[15px] text-ink-2">
                  A dated closure or half day, or a pre-order notice. It shows on the {updatesPage.navLabel} page and, when
                  it&rsquo;s coming up, on the home page.
                </p>
                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="up-title" className="field-label">
                      Title <span className="text-accent-ink">*</span>
                    </label>
                    <input
                      id="up-title"
                      type="text"
                      required
                      placeholder={updatesPage.placeholder}
                      value={updateTitle}
                      onChange={(e) => setUpdateTitle(e.target.value)}
                      className="field"
                    />
                  </div>
                  <div>
                    <label htmlFor="up-date" className="field-label">
                      Date (blank for an undated notice)
                    </label>
                    <input id="up-date" type="date" value={updateDate} onChange={(e) => setUpdateDate(e.target.value)} className="field" />
                  </div>
                </div>
                <fieldset className="mt-5 min-w-0 max-w-full">
                  <legend className="field-label">Kind</legend>
                  <ScrollRow label="Kind of update" activeKey={updateStatus} fadeBg="var(--d-paper-2)">
                    {UPDATE_KINDS.map((k) => (
                      <button
                        key={k.id}
                        type="button"
                        aria-pressed={updateStatus === k.id}
                        onClick={() => setUpdateStatus(k.id)}
                        className={`pressable min-h-[48px] shrink-0 whitespace-nowrap rounded-[2px] border-[1.5px] px-4 text-[15px] ${
                          updateStatus === k.id ? "border-ink bg-ink text-white" : "border-line bg-ice text-ink hover:border-ink"
                        }`}
                      >
                        {k.label}
                      </button>
                    ))}
                  </ScrollRow>
                </fieldset>
                <div className="mt-5">
                  <label htmlFor="up-note" className="field-label">
                    Short note
                  </label>
                  <input
                    id="up-note"
                    type="text"
                    placeholder={site.copy.placeholders.updateNote ?? "Back to regular hours Monday"}
                    value={updateNote}
                    onChange={(e) => setUpdateNote(e.target.value)}
                    className="field"
                  />
                </div>
                <button type="submit" className="btn btn-accent mt-7 w-full">
                  Post update to the preview
                </button>
              </Panel>
            </form>

            <section className="wide:col-span-5" aria-labelledby="posted-updates">
              <h2 id="posted-updates" className="eyebrow text-accent-ink">
                Posted here · {overrides.updates.length}
              </h2>
              {overrides.updates.length === 0 ? (
                <div className="mt-3 border-t-[1.5px] border-ink pt-4">
                  <p className="display display-sm text-ink">Nothing posted yet.</p>
                  <p className="mt-2 max-w-sm text-[15px] text-ink-2">
                    The {updatesPage.navLabel} page shows the dates already on the site until you add one.
                  </p>
                </div>
              ) : (
                <ul className="mt-3 border-t-[1.5px] border-ink">
                  {overrides.updates.map((u) => (
                    <li key={u.id} className="flex items-start justify-between gap-3 border-b border-line py-4">
                      <div className="min-w-0">
                        <p className="display text-[1.35rem] text-ink [overflow-wrap:anywhere]">{u.title}</p>
                        <p className="mono mt-1 text-[12.5px] text-ink-2">
                          {UPDATE_KINDS.find((k) => k.id === u.status)?.label}
                          {u.date ? ` · ${formatDisplayDate(u.date)}` : ""}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteUpdate(u.id)}
                        aria-label={`Delete ${u.title}`}
                        className="btn btn-sm btn-outline h-11 w-11 min-w-11 shrink-0 px-0"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : null}

        {tab === "desks" ? (
          <form onSubmit={handleSaveDesks} className="mt-8">
            <p className="max-w-2xl text-[15.5px] text-ink-2">
              {faxDesks
                ? "Each desk shows the phone, fax and email entered here. Leave a line blank and that desk leaves it out on the Who to contact page."
                : "Leave WhatsApp blank and a desk shows only its email. Add a number and a WhatsApp button appears on that desk on the Who to contact page."}
            </p>

            <div className="mt-6 space-y-6">
              {draftDesks.map((desk, idx) => (
                <Panel key={desk.id}>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="flex min-w-0 items-baseline gap-3">
                      <span className="mono shrink-0 text-[14px] text-accent-ink">{String(idx + 1).padStart(2, "0")}</span>
                      <span className="display display-sm text-ink [overflow-wrap:anywhere]">{desk.name || "Untitled desk"}</span>
                    </h2>
                    {draftDesks.length > 1 ? (
                      <button type="button" onClick={() => handleRemoveDesk(desk.id)} className="btn btn-sm btn-outline shrink-0">
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Remove
                      </button>
                    ) : null}
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`desk-name-${desk.id}`} className="field-label">
                        Desk name
                      </label>
                      <input
                        id={`desk-name-${desk.id}`}
                        type="text"
                        value={desk.name}
                        onChange={(e) => handleDeskField(desk.id, "name", e.target.value)}
                        className="field"
                      />
                    </div>
                    <div>
                      <label htmlFor={`desk-email-${desk.id}`} className="field-label">
                        Email
                      </label>
                      <input
                        id={`desk-email-${desk.id}`}
                        type="email"
                        value={desk.email}
                        onChange={(e) => handleDeskField(desk.id, "email", e.target.value)}
                        className="field"
                      />
                    </div>
                  </div>
                  <div className="mt-5">
                    <label htmlFor={`desk-handles-${desk.id}`} className="field-label">
                      What this desk handles
                    </label>
                    <input
                      id={`desk-handles-${desk.id}`}
                      type="text"
                      value={desk.handles}
                      onChange={(e) => handleDeskField(desk.id, "handles", e.target.value)}
                      className="field"
                    />
                  </div>
                  <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
                    <div>
                      <label htmlFor={`desk-phone-${desk.id}`} className="field-label">
                        Phone
                      </label>
                      <input
                        id={`desk-phone-${desk.id}`}
                        type="tel"
                        value={desk.phone}
                        onChange={(e) => handleDeskField(desk.id, "phone", e.target.value)}
                        className="field"
                      />
                    </div>
                    {faxDesks ? (
                      <div>
                        <label htmlFor={`desk-fax-${desk.id}`} className="field-label">
                          Fax
                        </label>
                        <input
                          id={`desk-fax-${desk.id}`}
                          type="tel"
                          value={desk.fax ?? ""}
                          onChange={(e) => handleDeskField(desk.id, "fax", e.target.value)}
                          className="field"
                        />
                      </div>
                    ) : (
                      <div>
                        <label htmlFor={`desk-wa-${desk.id}`} className="field-label">
                          WhatsApp
                        </label>
                        <input
                          id={`desk-wa-${desk.id}`}
                          type="tel"
                          placeholder={site.copy.placeholders.whatsapp}
                          value={desk.whatsapp}
                          onChange={(e) => handleDeskField(desk.id, "whatsapp", e.target.value)}
                          className="field"
                        />
                      </div>
                    )}
                    <div>
                      <label htmlFor={`desk-hours-${desk.id}`} className="field-label">
                        Hours
                      </label>
                      <input
                        id={`desk-hours-${desk.id}`}
                        type="text"
                        value={desk.hours}
                        onChange={(e) => handleDeskField(desk.id, "hours", e.target.value)}
                        className="field"
                      />
                    </div>
                  </div>
                </Panel>
              ))}
            </div>

            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={handleAddDesk} className="btn btn-outline">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add a desk
              </button>
              <button type="submit" className="btn btn-accent flex-1">
                Save desks to the preview
              </button>
            </div>
          </form>
        ) : null}

        {tab === "hours" ? (
          <form onSubmit={handleSaveHoursAndBanner} className="mt-8 max-w-3xl">
            <Panel>
              <label htmlFor="admin-banner" className="field-label">
                Notice across the top of every page
              </label>
              <input
                id="admin-banner"
                type="text"
                placeholder="Holiday orders: call by Friday 2 PM for Saturday delivery"
                value={draftAnnouncement}
                onChange={(e) => setDraftAnnouncement(e.target.value)}
                className="field"
              />
              <p className="mt-2 text-[14px] text-ink-2">For delivery cutoffs or storm closures. Leave it blank to hide it.</p>

              <div className="mt-7 border-t border-line-strong pt-5">
                <h2 className="field-label">
                  {editableHoursGroup ? `${editableHoursGroup.label} hours` : "Hours"} · {site.timezoneLabel}
                </h2>
                {otherHoursGroups.length > 0 ? (
                  <p className="mt-1 text-[14px] text-ink-2">
                    {otherHoursGroups.map((g) => g.label).join(" and ")} hours stay as listed on the site.
                  </p>
                ) : null}
                <div className="mt-1 space-y-3">
                  {draftHours.map((row, idx) => (
                    <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        aria-label={`Days, row ${idx + 1}`}
                        value={row.days}
                        onChange={(e) => handleHourChange(idx, "days", e.target.value)}
                        className="field"
                      />
                      <input
                        type="text"
                        aria-label={`Hours, row ${idx + 1}`}
                        value={row.hours}
                        onChange={(e) => handleHourChange(idx, "hours", e.target.value)}
                        className="field font-mono"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button type="submit" className="btn btn-accent mt-7 w-full">
                Save hours and notice to the preview
              </button>
            </Panel>
          </form>
        ) : null}
      </div>
    </div>
  );
}
