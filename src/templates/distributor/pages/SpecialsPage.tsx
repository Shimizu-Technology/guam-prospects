import { ArrowRight, Plus } from "lucide-react";
import { Link } from "react-router";
import { LabelRow } from "../components/CaseLabel";
import { useDistributor } from "../context";
import type { CatalogItem, MonthlySpecialItem } from "../types";
import { formatDisplayDate, pluralize } from "../utils";

function toCatalogItem(item: MonthlySpecialItem): CatalogItem {
  return {
    id: item.id,
    itemNumber: item.itemNumber,
    description: item.description,
    brand: item.brand,
    packSize: item.packSize,
    uom: item.uom,
    category: item.category,
    subcategory: "",
  };
}

export function SpecialsPage() {
  const { site, basePath, specials, openPriceRequest, addToQuote } = useDistributor();

  return (
    <div className="pb-[var(--space)]">
      <header className="border-b-[1.5px] border-ink">
        <div className="wrap pb-8 pt-10 mid:pt-14">
          <p className="eyebrow text-accent-ink">Monthly specials</p>
          <h1 className="display display-xl mt-4 max-w-[6.62em] text-ink">This month&rsquo;s specials</h1>
          <p className="lede mt-5 max-w-2xl text-ink-2">
            Deals the {site.shortName} sales team posts, as catalog lines you can quote straight from this page. No PDF
            to download.
          </p>
        </div>
      </header>

      <div className="wrap">
        {specials.length === 0 ? (
          <section className="grid grid-cols-1 gap-10 py-14 wide:grid-cols-12">
            <div className="wide:col-span-7">
              <p className="stencil text-[4.5rem] leading-none text-ink/15 sm:text-[6rem]" aria-hidden="true">
                Nothing posted
              </p>
              <h2 className="display display-md mt-4 text-ink">No specials are posted right now.</h2>
              <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-ink-2">
                When the sales team posts this month&rsquo;s deals, each item shows here with its pack size and a
                valid-until date. Until then, the full catalog and the sales desk have current case pricing.
              </p>
            </div>
            <div className="flex flex-col gap-2 wide:col-span-5 wide:justify-end">
              <Link to={`${basePath}/catalog`} className="btn btn-accent">
                Browse the catalog <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to={`${basePath}/contact`} className="btn btn-outline">
                Ask the sales desk
              </Link>
            </div>
          </section>
        ) : (
          specials.map((special) => (
            <section key={special.id} className="border-b border-line py-10" aria-labelledby={`special-${special.id}`}>
              <div className="flex flex-col justify-between gap-4 mid:flex-row mid:items-end">
                <div className="min-w-0">
                  <h2 id={`special-${special.id}`} className="display display-md text-ink [overflow-wrap:anywhere]">
                    {special.title}
                  </h2>
                  {special.summary.trim() ? (
                    <p className="mt-3 max-w-2xl text-[15.5px] text-ink-2 [overflow-wrap:anywhere]">{special.summary}</p>
                  ) : null}
                </div>
                {special.validUntil ? (
                  <p className="stencil shrink-0 -rotate-2 self-start rounded-[3px] border-2 border-accent-ink px-3 py-1.5 text-[1.3rem] text-accent-ink mid:self-end">
                    Valid until {formatDisplayDate(special.validUntil)}
                  </p>
                ) : null}
              </div>

              {special.items.length > 0 ? (
                <>
                  <p className="eyebrow mt-8 text-ink-2">{pluralize(special.items.length, "featured line")}</p>
                  <ul className="mt-3 divide-y divide-line border-y-[1.5px] border-ink">
                    {special.items.map((item) => {
                      const catalogItem = toCatalogItem(item);
                      return (
                        <li key={item.id}>
                          <LabelRow
                            item={catalogItem}
                            action={
                              <div className="flex gap-2">
                                <button type="button" onClick={() => openPriceRequest(catalogItem)} className="btn btn-sm btn-accent">
                                  <span className="hidden sm:inline">Ask for a price</span>
                                  <span className="sm:hidden">Price</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => addToQuote(catalogItem, 1)}
                                  aria-label={`Add ${item.description} to quote list`}
                                  className="btn btn-sm btn-outline w-11 min-w-11 px-0"
                                >
                                  <Plus className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                            }
                          />
                        </li>
                      );
                    })}
                  </ul>
                </>
              ) : (
                <p className="mt-6 text-[15.5px] text-ink-2">
                  Ask the sales desk which items qualify.{" "}
                  <Link to={`${basePath}/contact`} className="link-arrow text-brand">
                    Contact sales <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </p>
              )}
            </section>
          ))
        )}
      </div>
    </div>
  );
}
