const WAVE = "C 240 -6 480 -6 720 14 S 1200 34 1440 14";

/** The two stripes, red over blue, that run around their crouton and bread crumb bags. */
export function Stripes() {
  return (
    <svg className="ab-stripes" viewBox="0 0 1440 48" preserveAspectRatio="none" aria-hidden="true">
      <path d={`M0 14 ${WAVE}`} />
      <path d={`M0 14 ${WAVE}`} transform="translate(0 19)" />
    </svg>
  );
}

/** The waving edge of the red band on their Pullman bag. The blue follows below it. */
export function Flag({ edge }: { edge: "top" | "bottom" }) {
  return (
    <svg className="ab-flag" data-edge={edge} viewBox={edge === "top" ? "0 -2 1440 50" : "0 0 1440 76"} preserveAspectRatio="none" aria-hidden="true">
      {edge === "top" ? (
        <path d={`M0 14 ${WAVE} V 48 H 0 Z`} />
      ) : (
        <>
          <path d="M0 0 H 1440 V 22 C 1200 42 960 42 720 22 S 240 2 0 22 Z" />
          <path d="M0 46 C 240 26 480 26 720 46 S 1200 66 1440 46" />
        </>
      )}
    </svg>
  );
}
