import { useCallback, useState, useEffect } from "react";
import { bunScene, type BunSpot } from "./art/bunScene";
import type { Camera } from "./art/renderer";
import { Still } from "./art/Still";
import { askAbout, useAsk } from "./ask";
import { bread } from "./data";

const KINDS = ["plain", "seeded", "king", "hotdog"] as const;
const BUNS = [bread("Hamburger Buns"), bread("Hamburger Buns with Seeds"), bread("King Hamburger Buns"), bread("Hot Dog Buns")];

const FOV = 0.3;
const lens = (distance: number, pitch: number, y: number) => (): Camera => ({ target: [0, y, 0], yaw: 0, pitch, distance, fov: FOV, shift: [0, 0] });
const WIDE_CAMERA = lens(8.4, 0.46, -0.12);
const TALL_CAMERA = lens(9.6, 0.62, -0.1);

/** Width of the board that fits across the picture, in loaf units. */
const span = (distance: number, aspect: number) => 2 * distance * Math.tan(FOV / 2) * aspect;

function spots(wide: boolean, aspect: number): BunSpot[] {
  if (!wide) {
    const w = span(9.6, aspect);
    const fit = Math.min(1, aspect / 0.95);
    return [
      { kind: "plain", x: -w * 0.25, z: -0.66, size: 0.94 * fit },
      { kind: "seeded", x: w * 0.2, z: -0.7, size: 0.94 * fit },
      { kind: "king", x: -w * 0.24, z: 0.62, size: 1.18 * fit },
      { kind: "hotdog", x: w * 0.205, z: 0.62, size: 0.4 * fit },
    ];
  }
  const w = span(8.4, aspect);
  return KINDS.map((kind, i) => ({ kind, x: ((i + 0.5) / 4 - 0.5) * w - (kind === "hotdog" ? 0.18 : 0), z: 0, size: kind === "king" ? 1.28 : kind === "hotdog" ? 0.52 * Math.min(1, aspect / 3.3) : 1 }));
}

/** Matches the picture heights in theme.css. */
const boardAspect = () => Math.max(300, window.innerWidth) / (window.innerWidth >= 900 ? 430 : 400);

/** The four buns on the same board, each named under where it sits. */
export function BunBoard() {
  const ask = useAsk();
  const [aspect, setAspect] = useState(boardAspect);
  const wide = aspect > 1.6;
  useEffect(() => {
    const fit = () => setAspect(boardAspect());
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const rounded = Math.round(aspect * 20) / 20;
  const make = useCallback(() => ({ scene: bunScene(spots(wide, rounded)), camera: wide ? WIDE_CAMERA : TALL_CAMERA }), [wide, rounded]);

  return (
    <>
      <Still
        className="ab-buns-art"
        make={make}
        label="Drawing of four buns on a wooden board: a plain hamburger bun, a seeded hamburger bun, a larger King bun and hot dog buns."
      />
      <ul className="ab-buns">
        {BUNS.map((b) => (
          <li key={b.name}>
            <h3>{b.name}</h3>
            <p>{b.pack}</p>
            <button type="button" className="ab-ask" onClick={() => ask(askAbout(b))}>
              Ask<span className="ab-hidden"> about {b.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
