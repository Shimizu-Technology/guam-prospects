import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./landing.css";

/**
 * Shimizu Technology's concept studio front page at `/`.
 * Intentionally names no business and links to no concept; concept links are
 * shared privately with each organization.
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
    title: "We share it privately",
    body: "The business gets a direct link. Concepts aren’t listed on this page and search engines are asked not to index them.",
  },
];

export function ShimizuLanding() {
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
            <div className="cs-hero-copy">
              <p className="cs-label cs-kicker">Working concepts</p>
              <h1 id="cs-title">
                A working site, built from <em>what you already publish.</em>
              </h1>
              <p className="cs-lede">
                Shimizu Technology is a software studio in Guam. At this address we build working concepts of a
                business’s website from its own public content: the photos, products and details it already shares.
              </p>
              <p className="cs-private">
                Each concept is private and shared directly with the business it’s for. This page doesn’t list them.
              </p>
              <div className="cs-actions">
                <a className="cs-btn" href={SITE_URL} target="_blank" rel="noopener">
                  Visit shimizu-technology.com <Arrow />
                </a>
                <a className="cs-link" href={`mailto:${EMAIL}`}>
                  {EMAIL}
                </a>
              </div>
            </div>
            <Assembly />
          </div>
        </section>

        <section className="cs-how on-dark" aria-labelledby="cs-how-title">
          <div className="cs-wrap">
            <h2 id="cs-how-title" className="cs-label">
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
    </div>
  );
}
