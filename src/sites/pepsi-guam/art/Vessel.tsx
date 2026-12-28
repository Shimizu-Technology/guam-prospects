import { Glass, type GlassShape, type Liquid } from "./Glass";

export type VesselShape = GlassShape;

/** Tea, punch and water each stand in the kind of glass you'd serve them in. None of them is a real pack. */
export function Vessel(props: { shape?: VesselShape; liquid: Liquid; seed?: number; from?: number; lite?: boolean; dark?: boolean }) {
  return <Glass {...props} />;
}
