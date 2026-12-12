import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useSearchParams } from "react-router";
import { showcase } from "virtual:showcase";
import { BREAK_UI_MODES, showcaseFixture, type BreakUiMode, type ShowcaseEntry } from "./showcaseFixtures";
import "./landing.css";

/**
 * Shimizu Technology's concept studio front page at `/`.
 * Shows the concepts we've built as examples of the work. The gallery comes from
 * git-ignored studio data at build time (`virtual:showcase`); without it the page
 * simply has no gallery section.
 */

const SITE_URL = "https://shimizu-technology.com/?utm_source=poc-root&utm_medium=referral&utm_campaign=concept-studio";
const EMAIL = "hello@shimizu-technology.com";

/** One slip of a business's public content, and where it lands on the phone (% of the screen). */
interface Piece {
  kind: string;
  label: string;
  box: [top: number, left: number, width: number, height: number];
  /** Scattered offset from its place, in % of the stage width, and a tilt. */
  from: [x: number, y: number, deg: number];
}

const PIECES: Piece[] = [
  { kind: "photos", label: "Photos", box: [9, 6, 88, 27], from: [-22, -6, -9] },
  { kind: "name", label: "Name", box: [38.5, 6, 64, 8], from: [30, -10, 8] },
  { kind: "story", label: "Story", box: [49, 6, 88, 10], from: [-27, 10, 7] },
  { kind: "products", label: "Products", box: [61.5, 6, 88, 18], from: [27, 2, -8] },
  { kind: "hours", label: "Hours", box: [82.5, 6, 42, 8.5], from: [-26, -6, -12] },
  { kind: "map", label: "Map", box: [82.5, 52, 42, 8.5], from: [27, -16, 11] },
  { kind: "call", label: "Call", box: [93.5, 6, 88, 4.5], from: [14, -8, -5] },
];

function WaveMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 20" fill="none" aria-hidden="true">
      <path
        d="M2 7c4-6 10-6 14 0s10 6 14 0M2 14c4-6 10-6 14 0s10 6 14 0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Arrow() {
  return (
    <svg className="cs-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M5 11 11 5M6 5h5v5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The signature: slips of a business's own public content file into a phone and
 * become a concept. Built once when it scrolls into view; "Build it again" replays.
 * With reduced motion the phone is simply built.
 */
function Assembly() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [built, setBuilt] = useState(prefersReducedMotion);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || built) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          // Let the scattered state paint once so the slips visibly travel.
          timer.current = window.setTimeout(() => setBuilt(true), 350);
          io.disconnect();
        }
      },
      { threshold: 0.45 },
    );
    io.observe(stage);
    return () => io.disconnect();
    // Only observe on first mount; replays go through rebuild().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function rebuild() {
    if (prefersReducedMotion()) return;
    window.clearTimeout(timer.current);
    setBuilt(false);
    timer.current = window.setTimeout(() => setBuilt(true), 650);
  }

  return (
    <figure className="cs-figure">
      <div ref={stageRef} className="cs-stage" data-built={built}>
        <div className="cs-phone">
          <div className="cs-screen">
            <div className="cs-chrome" aria-hidden="true">
              <i />
              <b />
            </div>
            {PIECES.map((p, i) => (
              <div
                key={p.kind}
                className="cs-piece"
                style={
                  {
                    top: `${p.box[0]}%`,
                    left: `${p.box[1]}%`,
                    width: `${p.box[2]}%`,
                    height: `${p.box[3]}%`,
                    "--x": p.from[0],
                    "--y": p.from[1],
                    "--r": `${p.from[2]}deg`,
                    "--i": i,
                  } as CSSProperties
                }
                aria-hidden="true"
              >
                <div className={`cs-face cs-${p.kind}`}>
                  <span className="cs-tag">{p.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <figcaption className="cs-caption">
        <span>A concept, put together from what a business already shows the public.</span>
        <button type="button" className="cs-replay" onClick={rebuild}>
          Build it again
        </button>
      </figcaption>
    </figure>
  );
}

const STEPS = [
  {
    title: "We start with what’s already public",
    body: "The business’s own website, pages, photos and product lists. Nothing invented, nothing borrowed from anyone else.",
  },
  {
    title: "We build the working thing",
    body: "Real pages you can tap through, designed for a phone first, in the business’s own look and words.",
  },
  {
    title: "We share it with the business",
    body: "The business gets a direct link. We also show the concept as an example of our work, and search engines are asked not to index it.",
  },
];

/** Thumbnail widths written by `npm run studio` (SHOWCASE_WIDTHS in scripts/showcase.ts). */
const SHOT_WIDTHS = { phone: [240, 400], desktop: [480, 800, 1280] };
/** Rendered widths: 33% and 80% of a rail slide (min(80vw, 340px)), or of the 7fr column on wide screens. */
const SHOT_SIZES = {
  phone: "(min-width: 1240px) 212px, (min-width: 900px) 16vw, min(27vw, 112px)",
  desktop: "(min-width: 1240px) 512px, (min-width: 900px) 40vw, min(64vw, 272px)",
};

function Shot({ entry, kind }: { entry: ShowcaseEntry; kind: "phone" | "desktop" }) {
  const widths = SHOT_WIDTHS[kind];
  return (
    <img
      src={`/showcase/${entry.id}-${kind}-${widths[0]}.webp`}
      srcSet={widths.map((w) => `/showcase/${entry.id}-${kind}-${w}.webp ${w}w`).join(", ")}
      sizes={SHOT_SIZES[kind]}
      width={kind === "phone" ? 390 : 1280}
      height={kind === "phone" ? 844 : 800}
      alt={`${entry.name} concept, home page on a ${kind === "phone" ? "phone" : "computer"}`}
      loading="lazy"
      decoding="async"
    />
  );
}

/** One concept: its desktop and phone home screens, paired, then the name and the way in. */
function Entry({ entry, index }: { entry: ShowcaseEntry; index: number }) {
  const n = String(index + 1).padStart(2, "0");
  const layout = entry.desktop ? (entry.phone ? "pair" : "desk") : entry.phone ? "phone" : "none";
  return (
    <li className="cs-entry" data-layout={layout}>
      <div className="cs-shots">
        {entry.desktop ? (
          <div className="cs-desk">
            <Shot entry={entry} kind="desktop" />
          </div>
        ) : (
          <div className="cs-desk cs-placard" aria-hidden="true">
            <span>{entry.name}</span>
          </div>
        )}
        {entry.phone && (
          <div className="cs-mobile">
            <Shot entry={entry} kind="phone" />
          </div>
        )}
      </div>
      <div className="cs-entry-text">
        <span className="cs-entry-n" aria-hidden="true">
          {n}
        </span>
        <h3>{entry.name}</h3>
        <p className="cs-label cs-entry-kind">{entry.kind}</p>
        <a
          className="cs-open"
          href={entry.href}
          {...(entry.external ? { target: "_blank", rel: "noopener" } : {})}
        >
          Open the concept
          <span className="cs-sr">: {entry.name}{entry.external ? " (opens in a new tab)" : ""}</span>
          {entry.external ? <Arrow /> : <span aria-hidden="true">→</span>}
        </a>
      </div>
    </li>
  );
}

function Gallery({ entries }: { entries: ShowcaseEntry[] }) {
  const count = `${String(entries.length).padStart(2, "0")} ${entries.length === 1 ? "concept" : "concepts"}`;
  return (
    <section id="work" className="cs-work on-dark" aria-labelledby="cs-work-title">
      <div className="cs-wrap cs-work-head">
        <p className="cs-label cs-kicker">The work so far</p>
        <h2 id="cs-work-title">Concepts we’ve built</h2>
        <p className="cs-work-note">
          Each one is a concept, not the business’s official site. It’s shared with the business it’s for and shown here
          as an example of our work.
        </p>
        <p className="cs-label cs-work-count">
          {count}
          {entries.length > 1 && <span className="cs-swipe"> · swipe</span>}
        </p>
      </div>
      <ol className="cs-reel" aria-label="Concepts">
        {entries.map((entry, i) => (
          <Entry key={entry.id + i} entry={entry} index={i} />
        ))}
      </ol>
    </section>
  );
}

/** Live data, or in dev a `?data=` break-ui fixture (`worst`, `ten`, `missing`, `one`, `empty`). */
function useShowcase(): { entries: ShowcaseEntry[]; mode: BreakUiMode | null } {
  const [params] = useSearchParams();
  if (!import.meta.env.DEV) return { entries: showcase, mode: null };
  const mode = (BREAK_UI_MODES as readonly string[]).includes(params.get("data") ?? "")
    ? (params.get("data") as BreakUiMode)
    : null;
  return { entries: mode ? showcaseFixture(mode, showcase) : showcase, mode };
}

function BreakUiSwitch({ mode }: { mode: BreakUiMode | null }) {
  const [, setParams] = useSearchParams();
  if (!import.meta.env.DEV || mode === null) return null;
  return (
    <div className="cs-breakui" role="region" aria-label="Development stress-test data switcher">
      {BREAK_UI_MODES.map((m) => (
        <button key={m} type="button" aria-pressed={m === mode} onClick={() => setParams({ data: m })}>
          {m}
        </button>
      ))}
    </div>
  );
}

export function ShimizuLanding() {
  const { entries, mode } = useShowcase();
  useEffect(() => {
    document.title = "Concept studio · Shimizu Technology";
  }, []);

  return (
    <div className="cs">
      <header className="cs-bar">
        <div className="cs-wrap cs-bar-in">
          <p className="cs-wordmark">
            <WaveMark className="cs-wave" />
            <span>Shimizu Technology</span>
          </p>
          <span className="cs-label">
            Concept studio<span className="cs-wide"> · Guam</span>
          </span>
        </div>
      </header>

      <main>
        <section className="cs-hero" aria-labelledby="cs-title">
          <div className="cs-wrap cs-hero-grid">
            <div className="cs-hero-head">
              <p className="cs-label cs-kicker">Working concepts</p>
              <h1 id="cs-title">
                A working site, built from <em>what you already publish.</em>
              </h1>
            </div>
            <div className="cs-hero-copy">
              <p className="cs-lede">
                Shimizu Technology is a software studio in Guam. At this address we build working concepts of a
                business’s website from its own public content: the photos, products and details it already shares.
              </p>
              <div className="cs-actions">
                {entries.length > 0 && (
                  <a className="cs-btn" href="#work">
                    See the concepts <span aria-hidden="true">↓</span>
                  </a>
                )}
                <a
                  className={entries.length > 0 ? "cs-link" : "cs-btn"}
                  href={SITE_URL}
                  target="_blank"
                  rel="noopener"
                >
                  Visit shimizu-technology.com <Arrow />
                </a>
              </div>
            </div>
          </div>
        </section>

        {entries.length > 0 && <Gallery entries={entries} />}

        <section className="cs-how" aria-labelledby="cs-how-title">
          <div className="cs-wrap cs-how-grid">
            <div>
              <h2 id="cs-how-title" className="cs-label cs-kicker">
                How a concept comes together
              </h2>
              <ol className="cs-steps">
                {STEPS.map((step, i) => (
                  <li key={step.title}>
                    <span className="cs-step-n">0{i + 1}</span>
                    <h3>{step.title}</h3>
                    <p>{step.body}</p>
                  </li>
                ))}
              </ol>
            </div>
            <Assembly />
          </div>
        </section>

        <section className="cs-contact" aria-labelledby="cs-contact-title">
          <svg className="cs-swell" viewBox="0 0 320 200" fill="none" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <path
                key={n}
                d={`M0 ${40 + n * 24}c27-30 53-30 80 0s53 30 80 0 53-30 80 0 53 30 80 0`}
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            ))}
          </svg>
          <div className="cs-wrap">
            <p className="cs-label cs-kicker">Got a link from us?</p>
            <h2 id="cs-contact-title">It opens your concept directly. Questions about it go here:</h2>
            <a className="cs-email" href={`mailto:${EMAIL}`}>
              {EMAIL}
            </a>
            <p className="cs-contact-note">
              Or see what else we build at{" "}
              <a className="cs-link" href={SITE_URL} target="_blank" rel="noopener">
                shimizu-technology.com <Arrow />
              </a>
            </p>
          </div>
        </section>
      </main>

      <footer className="cs-footer on-dark">
        <div className="cs-wrap cs-footer-in">
          <WaveMark className="cs-wave" />
          <p>
            <strong>Shimizu Technology</strong>
            <span>Modern software. Local hands.</span>
          </p>
          <p className="cs-label">© {new Date().getFullYear()} · Guam</p>
        </div>
      </footer>
      <BreakUiSwitch mode={mode} />
    </div>
  );
}
