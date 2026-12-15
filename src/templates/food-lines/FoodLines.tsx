import { startTransition, useOptimistic, useEffect, useRef, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useSearchParams } from "react-router";
import { getPrivateImage } from "../../lib/privateAssets";

type Photo = { image: string; alt: string };
type Line = { name: string; ask: string; items: string[] };
type Site = {
  slug: string;
  theme: { harbor: string; sun: string; paper: string; reef: string };
  shortName: string;
  copy: {
    label: string;
    eyebrow: string;
    headline: string;
    intro: string;
    series: string;
    seriesLink: string;
    about: string;
    source: string;
  };
  businessName: string;
  imagery: { hero: Photo & { sizes: string }; feature: Photo };
  signatureMoment: { heading: string; story: string };
  islands: string[];
  system: Line[];
  source: string;
  series: string;
};
type Buyer = { island: string; select: (island: string) => void };

function PhotoPanel({ site, hero = false }: { site: Site; hero?: boolean }) {
  const info = hero ? site.imagery.hero : site.imagery.feature;
  const photo = getPrivateImage(site.slug, info.image);
  if (!photo)
    return (
      <div className="tide" aria-hidden="true">
        {hero ? "★" : site.copy.series}
      </div>
    );
  const sizes = hero ? site.imagery.hero.sizes : "(max-width:699px) 100vw, 50vw";
  return (
    <picture>
      {photo.srcSets.map(({ type, srcSet }) => (
        <source key={type} type={type} srcSet={srcSet} sizes={sizes} />
      ))}
      <img
        alt={info.alt}
        width={photo.width}
        height={photo.height}
        src={photo.src}
        loading={hero ? "eager" : "lazy"}
        fetchPriority={hero ? "high" : "auto"}
      />
    </picture>
  );
}

function Choices({
  site,
  buyer,
  query = "",
  category = "",
}: {
  site: Site;
  buyer: Buyer;
  query?: string;
  category?: string;
}) {
  const lines = site.system
    .filter((line) => !category || line.name === category)
    .map((line) => ({
      ...line,
      items: line.items.filter((item) => (line.name + " " + item).toLowerCase().includes(query.trim().toLowerCase())),
    }))
    .filter((line) => line.items.length);
  if (!lines.length) return <p role="status">No matching lines. Try a broader search or clear the filters.</p>;
  return (
    <>
      {lines.map((line) => (
        <section className="line" key={line.name}>
          <div>
            <h2>{line.name}</h2>
            <p>{line.ask}</p>
          </div>
          <ul>
            {line.items.map((item) => (
              <li key={item}>
                {item}
                <Link
                  to={`/${site.slug}/contact?${new URLSearchParams({ item, island: buyer.island })}`}
                  aria-label={`Ask sales about ${item}`}
                >
                  Ask sales →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function Destination({ site, buyer }: { site: Site; buyer: Buyer }) {
  return (
    <div className="destination" role="group" aria-label="Delivery island">
      {site.islands.map((island) => (
        <button key={island} aria-pressed={island === buyer.island} onClick={() => buyer.select(island)}>
          {island}
        </button>
      ))}
    </div>
  );
}

function Catalog({ site, buyer }: { site: Site; buyer: Buyer }) {
  const [url, navigate] = useSearchParams();
  // Keep rapid keystrokes responsive while the router commits each URL.
  const [params, showFilters] = useOptimistic(url);
  function set(next: URLSearchParams) {
    startTransition(() => {
      showFilters(next);
      navigate(next, { replace: true });
    });
  }
  const query = params.get("q") || "";
  const category = site.system.find((l) => l.name === params.get("line"))?.name ?? "";
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    set(next);
  }
  return (
    <div className="paper">
      <h1>Food lines</h1>
      <p>Browse the regional range and ask sales what’s available for {buyer.island}.</p>
      <Destination site={site} buyer={buyer} />
      <div className="filters">
        <input
          type="search"
          aria-label="Search food lines"
          placeholder="Search cuts, foods or brands"
          value={query}
          onChange={(e) => change("q", e.target.value)}
        />
        <select aria-label="Food line" value={category} onChange={(e) => change("line", e.target.value)}>
          <option value="">All lines</option>
          {site.system.map((line) => (
            <option key={line.name}>{line.name}</option>
          ))}
        </select>
        <button onClick={() => set(new URLSearchParams())}>Clear filters</button>
      </div>
      <Choices {...{ site, buyer, query, category }} />
    </div>
  );
}

function Inquiry({ site, buyer }: { site: Site; buyer: Buyer }) {
  const [params, setParams] = useSearchParams();
  const item = site.system.flatMap((line) => line.items).find((name) => name === params.get("item"));
  const island = site.islands.find((name) => name === params.get("island")) ?? buyer.island;
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState(false);
  return (
    <div className="paper">
      <h1>Ask sales</h1>
      {item && <h2>{item}</h2>}
      <p>Demo only. Nothing is sent.</p>
      <label>
        Delivery island{" "}
        <select
          value={island}
          onChange={(e) => {
            const next = e.target.value;
            buyer.select(next);
            setParams({ ...(item ? { item } : {}), island: next }, { replace: true });
          }}
        >
          {site.islands.map((island) => (
            <option key={island}>{island}</option>
          ))}
        </select>
      </label>
      <Link className="under" to="../catalog">
        Browse food lines
      </Link>
      <label>
        Questions for sales
        <textarea
          maxLength={600}
          value={note}
          placeholder="Tell us about your kitchen or delivery needs"
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <button className="gold" onClick={() => setPreview(!preview)} aria-expanded={preview}>
        {preview ? "Hide preview" : "Preview request"}
      </button>
      {preview && (
        <section className="draft" role="status">
          <h2>Request preview</h2>
          <p>
            For delivery to {island},{" "}
            {item
              ? "please confirm case price, pack size and availability for " + item + "."
              : "what do I need to open an account?"}{" "}
            When is the next delivery?
          </p>
          <p>{note}</p>
          <strong>Demo only. Nothing is sent.</strong>
        </section>
      )}
    </div>
  );
}

function Home({ site, buyer }: { site: Site; buyer: Buyer }) {
  const [line, setLine] = useState(site.system[0]?.name ?? "");
  return (
    <>
      <section className="passage">
        <PhotoPanel site={site} hero />
        <div>
          <small>{site.copy.eyebrow}</small>
          <h1>
            {site.copy.headline}{" "}
            <span aria-live="polite" key={buyer.island}>
              {buyer.island}.
            </span>
          </h1>
          <Destination site={site} buyer={buyer} />
          <p>{site.copy.intro}</p>
          <Link className="gold" to="catalog">
            Browse food lines →
          </Link>
        </div>
        <svg viewBox="0 0 800 16" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 9 Q180 -5 380 7 T800 5V16H0" fill="#239d99" />
          <path d="M0 13 Q180 0 380 11 T800 9V16H0" fill="#052e42" />
        </svg>
      </section>
      <div className="lanes">
        {site.system.map((l) => (
          <button key={l.name} aria-pressed={line === l.name} onClick={() => setLine(l.name)}>
            {l.name}
          </button>
        ))}
      </div>
      <div className="paper">
        <Choices site={site} buyer={buyer} category={line} />
        <p>Sample range. Ask sales about pricing and availability.</p>
        <Link className="under" to="catalog">
          Search all food lines →
        </Link>
      </div>
      <Story site={site} />
    </>
  );
}

function Story({ site }: { site: Site }) {
  return (
    <section className="cut">
      <PhotoPanel site={site} />
      <div>
        <small>{site.copy.series}</small>
        <h2>{site.signatureMoment.heading}</h2>
        <p>{site.signatureMoment.story}</p>
        <a className="under" target="_blank" rel="noopener noreferrer" href={site.series}>
          {site.copy.seriesLink} ↗
        </a>
      </div>
    </section>
  );
}

export function FoodLines({ site }: { site: Site }) {
  const { pathname, search } = useLocation();
  const [island, select] = useState(() => {
    const requested = new URLSearchParams(search).get("island");
    return site.islands.find((name) => name === requested) ?? site.islands[0] ?? "";
  });
  const content = useRef<HTMLElement>(null);
  const base = "/" + site.slug;
  const buyer = { island, select };
  useEffect(() => {
    const colors = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'), (meta) => ({
      meta,
      previous: meta.content,
    }));
    colors.forEach(({ meta }) => {
      meta.content = site.theme.harbor;
    });
    return () =>
      colors.forEach(({ meta, previous }) => {
        meta.content = previous;
      });
  }, [site.theme.harbor]);
  useEffect(() => {
    const previous = document.title;
    document.title = site.businessName + " · Concept";
    content.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    return () => {
      document.title = previous;
    };
  }, [pathname, site.businessName]);
  return (
    <div
      className="food-lines"
      style={
        {
          "--ink": site.theme.harbor,
          "--sun": site.theme.sun,
          "--paper": site.theme.paper,
          "--reef": site.theme.reef,
        } as React.CSSProperties
      }
    >
      <div className="notice">Concept by Shimizu Technology, not the official {site.shortName} site.</div>
      <header>
        <Link className="wordmark" to={base}>
          <span aria-hidden="true">★</span>
          <div>
            {site.shortName}
            <small>{site.copy.label}</small>
          </div>
        </Link>
        <nav>
          {["catalog", "about", "contact"].map((path, i) => (
            <NavLink key={path} to={base + "/" + path}>
              {["Food lines", "About", "Ask sales"][i]}
            </NavLink>
          ))}
        </nav>
      </header>
      <main ref={content} tabIndex={-1}>
        <Routes>
          <Route index element={<Home {...{ site, buyer }} />} />
          <Route path="catalog" element={<Catalog {...{ site, buyer }} />} />
          <Route path="list" element={<Navigate replace to={base + "/catalog"} />} />
          <Route
            path="contact"
            element={<Inquiry key={new URLSearchParams(search).get("item")} {...{ site, buyer }} />}
          />
          <Route
            path="about"
            element={
              <>
                <div className="paper">
                  <small>{site.copy.label}</small>
                  <h1>{site.shortName}</h1>
                  <p>{site.copy.about}</p>
                  <a className="under" target="_blank" rel="noopener noreferrer" href={site.source}>
                    {site.copy.source} ↗
                  </a>
                  <Link className="gold" to={base + "/contact"}>
                    Ask about an account →
                  </Link>
                </div>
              </>
            }
          />
          <Route
            path="*"
            element={
              <div className="paper">
                <h1>Page not found</h1>
                <Link className="under" to={base}>
                  Go home
                </Link>
              </div>
            }
          />
        </Routes>
      </main>
      <footer>
        <Link to={base}>{site.businessName}</Link>
        <span>
          Concept by{" "}
          <a
            href={
              "https://shimizu-technology.com/?utm_source=poc-" +
              site.slug +
              "&utm_medium=referral&utm_campaign=site-credit"
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            Shimizu Technology
          </a>
        </span>
      </footer>
    </div>
  );
}
