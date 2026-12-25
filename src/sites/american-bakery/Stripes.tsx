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
    <svg className="ab-flag" data-edge={edge} viewBox="0 0 1440 48" preserveAspectRatio="none" aria-hidden="true">
      {edge === "top" ? (
        <path d={`M0 14 ${WAVE} V 48 H 0 Z`} />
      ) : (
        <>
          <path d="M0 0 H 1440 V 6 C 1200 26 960 26 720 6 S 240 -14 0 6 Z" />
          <path d="M0 29 C 240 9 480 9 720 29 S 1200 49 1440 29" />
        </>
      )}
    </svg>
  );
}
