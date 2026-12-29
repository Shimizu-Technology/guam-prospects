import { NearImage } from "./NearImage";
import type { Piece } from "./pieces";

/** Three of them, and how each one follows from the business. The phones stand in the water of the next section. */
export function Ideas({ pieces }: { pieces: readonly Piece[] }) {
  const shown = pieces.filter((p) => p.idea).slice(0, 3);
  if (shown.length === 0) return null;
  return (
    <section className="cs-ideas" aria-labelledby="cs-ideas-title">
      <div className="cs-wrap">
        <h2 id="cs-ideas-title">Each one works the way its business does.</h2>
        <ul>
          {shown.map((p) => (
            <li key={p.key}>
              <div>
                <h3>{p.label}</h3>
                <p>{p.idea}</p>
                <a className="cs-link" href={p.href} target="_blank" rel="noopener" data-open={`idea-${p.id}`}>
                  Open {p.label} and {p.hint}
                </a>
              </div>
              {p.shot ? (
                <a className="cs-phone" href={p.href} target="_blank" rel="noopener" data-open={`idea-${p.id}`} tabIndex={-1} aria-hidden="true">
                  <NearImage
                    src={`/showcase/${p.id}-phone-400.webp`}
                    srcSet={`/showcase/${p.id}-phone-240.webp 240w, /showcase/${p.id}-phone-400.webp 400w`}
                    sizes="(min-width: 37.5em) 330px, 108px"
                    width={390}
                    height={844}
                  />
                </a>
              ) : (
                <span className="cs-idea-art" style={{ background: p.sky }}>
                  <NearImage src={p.art} width={300} height={Math.round(300 / p.ratio)} />
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
