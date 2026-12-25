import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowRight, ArrowUpRight, Copy, Phone } from "lucide-react";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import site from "./site.json";
import street from "./street.svg";
import loads from "./loads.svg";
import "./theme.css";

const phone = "(671) 646-0881";
const tel = "tel:+16716460881";
const stops = [
  { number: "100", label: "Cargo", path: "/carson-guam/" },
  { number: "102", label: "Ask Carson", path: "/carson-guam/ask" },
  { number: "104", label: "Address", path: "/carson-guam/address" },
];
const cargo = ["Fresh produce", "Refrigerated food", "Beverages", "Paper products"];

function Street({ index }: { index: number }) {
  const navigate = useNavigate();
  const start = useRef<number | null>(null);
  const wheel = useRef(0);
  const [drag, setDrag] = useState(0);
  // Pull back for the whole street at 100, then approach the other walls.
  const zoom = index <= 0 ? 1 + Math.min(0.1, Math.max(0, -drag / 900)) : index === 1 ? 1.1 : 1.37;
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
    <nav aria-label="Guerrero Street">
      <div className="cg-scene">
        <div
          className="cg-street"
          aria-hidden="true"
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
              const hit = Math.floor((3 * (e.clientX - rect.left)) / rect.width);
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
            style={{ "--stop": Math.max(index, 0), "--zoom": zoom, "--drag": drag + "px" } as CSSProperties}
          >
            <SitePhoto
              slug={site.slug}
              name="street"
              alt=""
              priority
              sizes={site.imagery.hero.sizes}
              fallback={<img width={1440} height={480} src={street} alt="" fetchPriority="high" />}
            />
          </div>
        </div>
        <Link
          to="/carson-guam/address"
          aria-label="Guerrero St address"
          className="cg-sign"
          data-view={index}
        >
          Guerrero St <ArrowRight size={19} aria-hidden="true" />
        </Link>
      </div>
      <div className="cg-index">
        {stops.map(({ path, number, label }, i) => (
          <Link key={path} to={index === i ? "#cg-stop" : path} aria-current={index === i ? "page" : undefined}>
            <span>{number}</span>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

function Cargo({ ask }: { ask: (item: string) => void }) {
  return (
    <>
      <div className="cg-intro">
        <h1>What our trucks haul</h1>
        <p>There’s no product list online yet. Pick a pallet to ask what’s available.</p>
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

function Inquiry({ ask }: { ask: (item: string) => void }) {
  const [item, setItem] = useState("");
  return (
    <div className="cg-intro">
      <div>
        <h1>What do you need?</h1>
        <p>Call to check availability, or enter an item to start your question.</p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(item.trim());
        }}
      >
        <label htmlFor="cg-item">Item or brand</label>
        <div className="cg-field">
          <input
            id="cg-item"
            maxLength={100}
            required
            pattern=".*\S.*"
            value={item}
            onChange={(e) => setItem(e.target.value)}
          />
          <button className="cg-action">
            Ask Carson <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <p className="kit-demo">Demo only. Nothing is sent.</p>
      </form>
    </div>
  );
}

function Address() {
  const [message, setMessage] = useState("Copy address");
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        "Carson Guam Corporation, Buildings 100, 102 and 104, Guerrero Street, Harmon, Guam",
      );
      setMessage("Address copied");
    } catch {
      setMessage("Select the address to copy it");
    }
  }
  return (
    <div className="cg-intro">
      <div>
        <h1>Guerrero Street</h1>
        <p>
          Buildings 100, 102 and 104
          <br />
          Harmon, Guam
        </p>
      </div>
      <div>
        <p>Call before you go to check which building to visit.</p>
        <button className="cg-action" onClick={copy} aria-live="polite">
          {message}
          <Copy size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default function Carson() {
  const { pathname } = useLocation();
  const index = stops.findIndex((stop) => stop.path.replace(/\/$/, "") === pathname.replace(/\/$/, ""));
  const [ask, setAsk] = useState("");
  useEffect(() => setAsk(""), [pathname]);
  const next = stops[index + 1];
  return (
    <ConceptShell
      slug={site.slug}
      businessName={site.businessName}
      themeColor={site.theme.cement}
      title={stops[index]?.label ?? "Page not found"}
      header={
        <header>
          <Link className="cg-name" to="/carson-guam/">
            Carson Guam
          </Link>
          <p>Food wholesaler in Harmon, Guam</p>
          <a className="cg-call" href={tel}>
            <Phone size={20} fill="currentColor" aria-hidden="true" />
            {phone}
          </a>
        </header>
      }
      footer={
        <footer>
          <p>The street and cargo are illustrations.</p>
          <ShimizuCredit slug={site.slug} />
        </footer>
      }
    >
      <Street index={index} />
      <section id="cg-stop" key={index}>
        {index === 0 ? (
          <Cargo ask={setAsk} />
        ) : index === 1 ? (
          <Inquiry ask={setAsk} />
        ) : index === 2 ? (
          <Address />
        ) : (
          <h1>Page not found</h1>
        )}
        {next && (
          <Link className="cg-next" to={next.path}>
            {next.number} / {next.label} <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </section>
      {ask && (
        <AskSheet
          title="Ask Carson"
          about={[[index === 0 ? "Cargo" : "Item", ask]]}
          question={
            index === 0
              ? "What " + ask.toLowerCase() + " do you have in today?"
              : "Do you have " + ask + " available?"
          }
          contact={{ label: site.shortName, phone }}
          onClose={() => setAsk("")}
        />
      )}
    </ConceptShell>
  );
}
