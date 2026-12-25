import { C } from "./colors";

/** A second pass of ink: fine slanted lines for the side turned from the light, as on a printed crate label. */
export function Hatch({ id }: { id: string }) {
  return (
    <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
      <path d="M0 0v6" stroke={C.ink} strokeWidth="3.2" strokeOpacity=".2" />
    </pattern>
  );
}
