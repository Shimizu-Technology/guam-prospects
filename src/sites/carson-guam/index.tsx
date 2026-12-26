import { useLayoutEffect, useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowRight, ArrowUpRight, Copy, Phone } from "lucide-react";
import { CallSheet, Counter, phone, tel, type Request } from "./CallSheet";
import { delivery, limit, problem } from "./question";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { getPrivateImage } from "../../lib/privateAssets";
import { SitePhoto } from "../../kit/SitePhoto";
import site from "./site.json";
import street from "./street.svg";
import loads from "./loads.svg";
import "./theme.css";

const stops = [
  { label: "What we haul", path: "/carson-guam/" },
  { label: "Ask", path: "/carson-guam/ask" },
  { label: "Address", path: "/carson-guam/address" },
] as const;
const cargo = ["Fresh produce", "Refrigerated food", "Beverages", "Paper products"];

const painting = getPrivateImage(site.slug, "street");
const avif = painting?.srcSets.find((source) => source.type === "image/avif");
// Set srcset once, after sizes, so the home preload is reused on no-store previews.
function Mural({ inner }: { inner: boolean }) {
  const ref = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const img = ref.current;
    if (!img || img.srcset || img.src) return;
    if (avif) img.srcset = avif.srcSet;
    else img.src = street;
  }, []);
  return (
    <img
      ref={ref}
      alt={site.imagery.hero.alt}
      width={2172}
      height={724}
      fetchPriority="high"
      sizes={inner ? "clamp(min(250vw, 1100px), 135.75vw, 2172px)" : site.imagery.hero.sizes}
      onError={(e) => {
        if (e.currentTarget.srcset) {
          e.currentTarget.removeAttribute("srcset");
          e.currentTarget.src = painting?.src ?? street;
        }
      }}
    />
  );
}

function Street({ index }: { index: number }) {
  const navigate = useNavigate();
  const start = useRef<number | null>(null);
  const wheel = useRef(0);
  const [drag, setDrag] = useState(0);
  function move(direction: number) {
    const next = stops[index + direction];
    if (next) navigate(next.path);
  }
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.repeat ||
        document.querySelector('[role="dialog"]') ||
        (e.target instanceof HTMLElement && e.target.closest("input,textarea"))
      )
        return;
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const next = stops[index + (e.key === "ArrowRight" ? 1 : -1)];
      if (next) {
        e.preventDefault();
        navigate(next.path);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, navigate]);

  return (
    <nav aria-label="Guerrero Street" data-view={index}>
      <div className="cg-scene">
        <div
          className="cg-street"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            start.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (start.current !== null && e.isPrimary) setDrag(e.clientX - start.current);
          }}
          onLostPointerCapture={() => {
            start.current = null;
            setDrag(0);
          }}
          onPointerUp={(e) => {
            if (start.current === null || !e.isPrimary) return;
            const dx = e.clientX - start.current;
            if (Math.abs(dx) > 32) move(-Math.sign(dx));
            else if (Math.abs(dx) < 6) {
              const rect = e.currentTarget.firstElementChild!.getBoundingClientRect();
              // The two breaks in the painted facades are at x=576 and x=1160.
              const x = ((e.clientX - rect.left) / rect.width) * 2172;
              const hit = x < 576 ? 0 : x < 1160 ? 1 : 2;
              if (hit === index) document.getElementById("cg-stop")?.scrollIntoView();
              else move(hit - index);
            }
          }}
          onWheel={(e) => {
            const scroll = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
            if (!scroll || (!e.shiftKey && Math.abs(scroll) <= Math.abs(e.deltaY))) return;
            if (Math.abs(scroll) > 5 && Date.now() - wheel.current > 250) move(Math.sign(scroll));
            wheel.current = Date.now();
          }}
        >
          <div
            className="cg-mural"
            data-view={index}
            data-drag={!!drag}
            style={{ "--drag": drag + "px" } as CSSProperties}
          >
            <Mural inner={index > 0} />
          </div>
        </div>
        <Link to="/carson-guam/address" aria-label="Guerrero St address" className="cg-sign" data-view={index}>
          Guerrero St <ArrowRight size={19} aria-hidden="true" />
        </Link>
      </div>
      <div className="cg-index">
        {stops.map(({ path, label }, i) => (
          <Link key={path} to={index === i ? "#cg-stop" : path} aria-current={index === i ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </div>
      <p className="cg-caption">
        Drawn from imagination. The numbers are our street address, not what's in each building.
      </p>
    </nav>
  );
}

function Cargo({ ask }: { ask: (item: string) => void }) {
  return (
    <>
      <div className="cg-intro">
        <h1>Freight we reported</h1>
        <p>11 trucks on Guam, reported to the US DOT in February 2026. Call to check what's for sale today.</p>
      </div>
      <div className="cg-loads">
        {cargo.map((item, i) => (
          <button key={item} onClick={() => ask(item)} aria-label={"Ask about " + item.toLowerCase()}>
            <span className="cg-case">
              <SitePhoto
                slug={site.slug}
                name="loads"
                alt=""
                sizes="(max-width: 700px) 82vw, 40vw"
                style={{ left: i % 2 ? "-100%" : 0, top: i > 1 ? "-100%" : 0 }}
                fallback={
                  <img
                    width={880}
                    height={880}
                    src={loads}
                    alt=""
                    style={{ left: i % 2 ? "-100%" : 0, top: i > 1 ? "-100%" : 0 }}
                  />
                }
              />
            </span>
            <span>
              {item} <ArrowUpRight aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

function Inquiry({
  item,
  change,
  ask,
}: {
  item: string;
  change: (item: string) => void;
  ask: (request: Request) => void;
}) {
  const [checked, setChecked] = useState(false);
  const error = problem(item);
  return (
    <div className="cg-intro">
      <div>
        <h1>What do you need?</h1>
        <p>Prepare a question before you call.</p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setChecked(true);
          if (error) e.currentTarget.querySelector("input")?.focus();
          else ask({ words: item.trim() });
        }}
        noValidate
      >
        <label htmlFor="cg-item">
          Item, brand or question <Counter value={item} />
        </label>
        <div className="cg-field">
          <input
            id="cg-item"
            required
            value={item}
            onChange={(e) => change(e.target.value)}
            aria-invalid={checked && !!error}
            aria-describedby="cg-error"
          />
          <button className="cg-action">
            Ask Carson <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <small className="cg-error" id="cg-error" role="alert">
          {(checked || item.trim().length > limit) && error}
        </small>
        <button type="button" className="cg-delivery" onClick={() => ask({ words: delivery })}>
          {delivery} <ArrowUpRight size={18} aria-hidden="true" />
        </button>
        <p className="kit-demo">Demo only. Nothing is sent.</p>
      </form>
    </div>
  );
}

const address = "Carson Guam Corporation, Buildings 100, 102 and 104, Guerrero Street, Harmon, Guam";
function Address() {
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const field = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<number>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (status === "manual") {
      field.current?.focus();
      field.current?.select();
    }
  }, [status]);
  async function copy() {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(address);
      setStatus("copied");
      timer.current = window.setTimeout(() => setStatus("idle"), 3000);
    } catch {
      setStatus("manual");
      field.current?.focus();
      field.current?.select();
    }
  }
  return (
    <div className="cg-intro">
      <div>
        <p className="cg-company">{site.businessName}</p>
        <h1>100 · 102 · 104</h1>
        <p>Guerrero Street, Harmon, Guam</p>
      </div>
      <div>
        <p>Call first to ask if you can visit, and which building.</p>
        <a
          className="cg-map"
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open in Maps <ArrowUpRight size={18} aria-hidden="true" />
        </a>
        <div className="cg-options">
          <a className="cg-action" href={tel} aria-label={`Call ${phone}`}>
            <Phone size={18} aria-hidden="true" /> Call
          </a>
          <button className="cg-action" onClick={copy} aria-live="polite">
            {status === "copied" ? "Address copied" : "Copy address"}
            <Copy size={18} aria-hidden="true" />
          </button>
        </div>
        {status === "manual" && (
          <label className="kit-field cg-manual">
            <span>Use Copy on the selected address.</span>
            <textarea ref={field} readOnly rows={3} value={address} onFocus={(e) => e.target.select()} />
          </label>
        )}
      </div>
    </div>
  );
}

export default function Carson() {
  const { pathname } = useLocation();
  const index = stops.findIndex((stop) => stop.path.replace(/\/$/, "") === pathname.replace(/\/$/, ""));
  const [ask, setAsk] = useState<Request | null>(null);
  const [item, setItem] = useState("");
  const [contact, remember] = useState({ business: "", reply: "" });
  useEffect(() => setAsk(null), [pathname]);
  const next = stops[index + 1] ?? stops[0];
  return (
    <ConceptShell
      slug={site.slug}
      businessName={site.businessName}
      themeColor={site.theme.cement}
      title={stops[index]?.label ?? "Page not found"}
      header={
        <>
          <div className="cg-mast">
            <header>
              <Link className="cg-name" to="/carson-guam/">
                Carson Guam
              </Link>
              <a className="cg-call" href={tel}>
                <Phone size={20} fill="currentColor" aria-hidden="true" />
                {phone}
              </a>
            </header>
            <p>Food wholesaler in Harmon, Guam</p>
          </div>
          <Street index={index} />
        </>
      }
      footer={
        <footer>
          <span>Carson Guam Corporation</span>
          <ShimizuCredit slug={site.slug} />
        </footer>
      }
    >
      <section id="cg-stop" key={index}>
        {index === 0 ? (
          <Cargo ask={(category) => setAsk({ category })} />
        ) : index === 1 ? (
          <Inquiry item={item} change={setItem} ask={setAsk} />
        ) : index === 2 ? (
          <Address />
        ) : (
          <h1>Page not found</h1>
        )}
        <Link className="cg-next" to={next.path}>
          {next.label} <ArrowRight aria-hidden="true" />
        </Link>
      </section>
      {ask && <CallSheet request={ask} close={() => setAsk(null)} contact={contact} remember={remember} />}
    </ConceptShell>
  );
}
