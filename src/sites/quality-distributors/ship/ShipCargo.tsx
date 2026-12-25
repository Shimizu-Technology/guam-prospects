import {
  BeefSide,
  BulkSack,
  CanTray,
  CheeseWheelStack,
  CrewFigure,
  FlatCartonBundle,
  HoldInteriorFrame,
  INK,
  MasterCarton,
  MilkCrate,
  OverheadCooling,
  PAPER,
  PaperBale,
  PaperRoll,
  ProduceCrate,
  SteelDrum,
  SteelRackShelf,
  TimberPallet,
  WatermelonBin,
  WHITE,
} from "./ShipParts";

interface HoldCargoProps {
  x0: number;
  w: number;
  topY: number;
  botY: number;
  idPrefix: string;
  compact?: boolean;
}

/** Hold 1: Frozen — deep hanging beef rails (front & back shadowed rows), waxed boxed beef, sliced bacon, fish/shrimp/crab cartons, frozen bakery. */
export function FrozenHoldCargo({ x0, w, topY, botY, idPrefix, compact = false }: HoldCargoProps) {
  const railY = topY + 24;
  const floorY = botY - 9;

  if (compact) {
    return (
      <HoldInteriorFrame x={x0} w={w} topY={topY} bottomY={botY} idPrefix={idPrefix} insulated>
        <OverheadCooling x={x0} y={topY + 8} w={w} kind="coils" />
        {/* Overhead steel meat rails (back + front rail) */}
        <line x1={x0 + 12} y1={railY - 3} x2={x0 + 220} y2={railY - 3} stroke={INK} strokeWidth="1.2" strokeOpacity="0.45" />
        <line x1={x0 + 12} y1={railY} x2={x0 + 220} y2={railY} stroke={INK} strokeWidth="2.3" />
        <line x1={x0 + 48} y1={topY + 8} x2={x0 + 48} y2={railY} stroke={INK} strokeWidth="1.3" />
        <line x1={x0 + 148} y1={topY + 8} x2={x0 + 148} y2={railY} stroke={INK} strokeWidth="1.3" />

        {/* Back-row shadowed beef sides for deep cold-locker density */}
        <BeefSide x={x0 + 56} railY={railY - 3} len={96} w={34} tilt={1.5} back idPrefix={idPrefix} />
        <BeefSide x={x0 + 136} railY={railY - 3} len={100} w={35} tilt={-1.5} mirror back idPrefix={idPrefix} />

        {/* 5 large foreground anatomical hanging beef sides */}
        <BeefSide x={x0 + 34} railY={railY} len={108} w={36} tilt={-2} idPrefix={idPrefix} />
        <BeefSide x={x0 + 76} railY={railY} len={118} w={40} tilt={1.6} mirror idPrefix={idPrefix} />
        <BeefSide x={x0 + 118} railY={railY} len={102} w={34} tilt={-1} idPrefix={idPrefix} />
        <BeefSide x={x0 + 158} railY={railY} len={114} w={38} tilt={2} mirror idPrefix={idPrefix} />
        <BeefSide x={x0 + 198} railY={railY} len={98} w={34} tilt={-1.4} idPrefix={idPrefix} />

        {/* Floor pallets */}
        <TimberPallet x={x0 + 14} y={floorY} w={172} />
        <TimberPallet x={x0 + 234} y={floorY} w={154} />

        {/* Left lower tier beneath beef: solidly stacked waxed boxed beef & sliced bacon */}
        <MasterCarton x={x0 + 16} y={floorY - 40} w={76} h={40} idPrefix={idPrefix} emblem="beef" lidStyle="telescoping" />
        <MasterCarton x={x0 + 96} y={floorY - 38} w={70} h={38} idPrefix={idPrefix} straps={2} />
        <MasterCarton x={x0 + 20} y={floorY - 68} w={68} h={28} idPrefix={idPrefix} straps={1} tilt={-0.7} />
        <MasterCarton x={x0 + 92} y={floorY - 66} w={68} h={28} idPrefix={idPrefix} lidStyle="taped" />

        {/* Right full-height stacks packed snug to the cooling coils (zero floating boxes!) */}
        <MasterCarton x={x0 + 236} y={floorY - 44} w={76} h={44} idPrefix={idPrefix} emblem="fish" lidStyle="telescoping" />
        <MasterCarton x={x0 + 316} y={floorY - 46} w={70} h={46} idPrefix={idPrefix} emblem="crab" straps={2} />
        <MasterCarton x={x0 + 238} y={floorY - 84} w={72} h={40} idPrefix={idPrefix} emblem="shrimp" />
        <MasterCarton x={x0 + 314} y={floorY - 88} w={72} h={42} idPrefix={idPrefix} emblem="beef" lidStyle="telescoping" />
        <MasterCarton x={x0 + 236} y={floorY - 126} w={74} h={42} idPrefix={idPrefix} emblem="fish" tilt={0.7} />
        <MasterCarton x={x0 + 314} y={floorY - 130} w={72} h={42} idPrefix={idPrefix} straps={1} />
        <MasterCarton x={x0 + 238} y={floorY - 166} w={72} h={40} idPrefix={idPrefix} lidStyle="taped" />
        <MasterCarton x={x0 + 314} y={floorY - 170} w={72} h={40} idPrefix={idPrefix} emblem="shrimp" />
        <MasterCarton x={x0 + 240} y={floorY - 204} w={68} h={38} idPrefix={idPrefix} lidStyle="open-flap" straps={1} />
        <MasterCarton x={x0 + 316} y={floorY - 208} w={68} h={38} idPrefix={idPrefix} straps={2} />

        {/* Scale crewman pulling hand truck */}
        <CrewFigure x={x0 + 188} footY={botY} pose="handtruck" scale={0.96} />
      </HoldInteriorFrame>
    );
  }

  return (
    <HoldInteriorFrame x={x0} w={w} topY={topY} bottomY={botY} idPrefix={idPrefix} insulated>
      <OverheadCooling x={x0} y={topY + 8} w={w} kind="coils" />
      {/* Dual steel overhead meat rails */}
      <line x1={x0 + 14} y1={railY - 3} x2={x0 + 296} y2={railY - 3} stroke={INK} strokeWidth="1.2" strokeOpacity="0.45" />
      <line x1={x0 + 14} y1={railY} x2={x0 + 296} y2={railY} stroke={INK} strokeWidth="2.4" />
      <line x1={x0 + 54} y1={topY + 8} x2={x0 + 54} y2={railY} stroke={INK} strokeWidth="1.3" />
      <line x1={x0 + 154} y1={topY + 8} x2={x0 + 154} y2={railY} stroke={INK} strokeWidth="1.3" />
      <line x1={x0 + 258} y1={topY + 8} x2={x0 + 258} y2={railY} stroke={INK} strokeWidth="1.3" />

      {/* Back-row shadowed beef sides hanging behind the foreground row */}
      <BeefSide x={x0 + 58} railY={railY - 3} len={102} w={34} tilt={1.8} back idPrefix={idPrefix} />
      <BeefSide x={x0 + 138} railY={railY - 3} len={98} w={35} tilt={-1.5} mirror back idPrefix={idPrefix} />
      <BeefSide x={x0 + 218} railY={railY - 3} len={104} w={34} tilt={1.2} back idPrefix={idPrefix} />

      {/* 7 varied sculptural hanging primal beef sides */}
      <BeefSide x={x0 + 38} railY={railY} len={110} w={36} tilt={-2.2} idPrefix={idPrefix} />
      <BeefSide x={x0 + 78} railY={railY} len={118} w={39} tilt={1.4} mirror idPrefix={idPrefix} />
      <BeefSide x={x0 + 118} railY={railY} len={102} w={34} tilt={-0.8} idPrefix={idPrefix} />
      <BeefSide x={x0 + 158} railY={railY} len={114} w={38} tilt={2.0} mirror idPrefix={idPrefix} />
      <BeefSide x={x0 + 198} railY={railY} len={104} w={35} tilt={-1.6} idPrefix={idPrefix} />
      <BeefSide x={x0 + 236} railY={railY} len={112} w={37} tilt={1.1} mirror idPrefix={idPrefix} />
      <BeefSide x={x0 + 276} railY={railY} len={96} w={32} tilt={-1.8} idPrefix={idPrefix} />

      {/* Floor pallets */}
      <TimberPallet x={x0 + 16} y={floorY} w={224} />
      <TimberPallet x={x0 + 318} y={floorY} w={268} />

      {/* Left lower tier beneath hanging rails: boxed beef & sliced bacon (grounded solidly on pallets) */}
      <MasterCarton x={x0 + 18} y={floorY - 40} w={76} h={40} idPrefix={idPrefix} emblem="beef" lidStyle="telescoping" />
      <MasterCarton x={x0 + 98} y={floorY - 38} w={70} h={38} idPrefix={idPrefix} emblem="beef" />
      <MasterCarton x={x0 + 172} y={floorY - 34} w={64} h={34} idPrefix={idPrefix} straps={2} />
      <MasterCarton x={x0 + 22} y={floorY - 68} w={70} h={28} idPrefix={idPrefix} straps={1} tilt={-0.8} />
      <MasterCarton x={x0 + 96} y={floorY - 66} w={68} h={28} idPrefix={idPrefix} lidStyle="taped" />
      <MasterCarton x={x0 + 168} y={floorY - 62} w={64} h={28} idPrefix={idPrefix} straps={1} tilt={0.9} />

      {/* Right full-height stacks: seafood (fish, shrimp, crab, lobster) & frozen bakery right up to coils */}
      <MasterCarton x={x0 + 320} y={floorY - 44} w={84} h={44} idPrefix={idPrefix} emblem="fish" lidStyle="telescoping" />
      <MasterCarton x={x0 + 322} y={floorY - 84} w={80} h={40} idPrefix={idPrefix} emblem="shrimp" />
      <MasterCarton x={x0 + 320} y={floorY - 126} w={82} h={42} idPrefix={idPrefix} emblem="crab" straps={2} />
      <MasterCarton x={x0 + 322} y={floorY - 166} w={78} h={40} idPrefix={idPrefix} lidStyle="taped" tilt={-0.7} />
      <MasterCarton x={x0 + 324} y={floorY - 202} w={74} h={36} idPrefix={idPrefix} lidStyle="open-flap" straps={1} />

      <MasterCarton x={x0 + 410} y={floorY - 46} w={82} h={46} idPrefix={idPrefix} emblem="beef" lidStyle="telescoping" />
      <MasterCarton x={x0 + 412} y={floorY - 88} w={78} h={42} idPrefix={idPrefix} emblem="fish" />
      <MasterCarton x={x0 + 410} y={floorY - 128} w={80} h={40} idPrefix={idPrefix} straps={2} />
      <MasterCarton x={x0 + 412} y={floorY - 168} w={76} h={40} idPrefix={idPrefix} emblem="shrimp" lidStyle="telescoping" />
      <MasterCarton x={x0 + 412} y={floorY - 206} w={76} h={38} idPrefix={idPrefix} straps={1} tilt={1.0} />

      <MasterCarton x={x0 + 498} y={floorY - 44} w={84} h={44} idPrefix={idPrefix} emblem="crab" />
      <MasterCarton x={x0 + 500} y={floorY - 84} w={80} h={40} idPrefix={idPrefix} lidStyle="telescoping" />
      <MasterCarton x={x0 + 498} y={floorY - 126} w={82} h={42} idPrefix={idPrefix} emblem="beef" />
      <MasterCarton x={x0 + 500} y={floorY - 166} w={80} h={40} idPrefix={idPrefix} emblem="fish" />
      <MasterCarton x={x0 + 502} y={floorY - 204} w={76} h={38} idPrefix={idPrefix} straps={2} />

      {/* Faceless crew figure in cold-store parka with hand truck */}
      <CrewFigure x={x0 + 266} footY={botY} pose="handtruck" />
    </HoldInteriorFrame>
  );
}

/** Hold 2: Chilled — slatted produce crates, striped watermelon bins, dairy milk crates with jugs, butter & cheese wheels/cases. */
export function ChilledHoldCargo({ x0, w, topY, botY, idPrefix, compact = false }: HoldCargoProps) {
  const floorY = botY - 9;

  if (compact) {
    return (
      <HoldInteriorFrame x={x0} w={w} topY={topY} bottomY={botY} idPrefix={idPrefix} insulated>
        <OverheadCooling x={x0} y={topY + 8} w={w} kind="duct" />

        {/* Floor pallets */}
        <TimberPallet x={x0 + 14} y={floorY} w={162} />
        <TimberPallet x={x0 + 216} y={floorY} w={172} />

        {/* Left: slatted watermelon bin + stacked produce crates tightly packed to chiller duct */}
        <WatermelonBin x={x0 + 16} y={floorY - 62} w={98} h={62} idPrefix={idPrefix} />
        <ProduceCrate x={x0 + 116} y={floorY - 42} w={58} h={42} idPrefix={idPrefix} produce="cabbage" />
        <ProduceCrate x={x0 + 18} y={floorY - 104} w={86} h={42} idPrefix={idPrefix} produce="greens" />
        <ProduceCrate x={x0 + 106} y={floorY - 96} w={68} h={54} idPrefix={idPrefix} produce="cabbage" />
        <ProduceCrate x={x0 + 20} y={floorY - 148} w={82} h={44} idPrefix={idPrefix} produce="cabbage" />
        <ProduceCrate x={x0 + 106} y={floorY - 142} w={66} h={46} idPrefix={idPrefix} produce="greens" />
        <ProduceCrate x={x0 + 22} y={floorY - 190} w={80} h={42} idPrefix={idPrefix} produce="greens" />
        <ProduceCrate x={x0 + 106} y={floorY - 186} w={64} h={44} idPrefix={idPrefix} produce="cabbage" />

        {/* Right: dairy milk crates, butter cases, racked cheese wheels & cold beverage trays */}
        <MilkCrate x={x0 + 218} y={floorY - 42} w={80} h={42} jugs={4} idPrefix={idPrefix} />
        <MilkCrate x={x0 + 218} y={floorY - 84} w={80} h={42} jugs={4} idPrefix={idPrefix} />
        <MilkCrate x={x0 + 220} y={floorY - 126} w={76} h={42} jugs={4} idPrefix={idPrefix} />
        <MasterCarton x={x0 + 218} y={floorY - 168} w={78} h={42} idPrefix={idPrefix} emblem="butter" />
        <MasterCarton x={x0 + 222} y={floorY - 208} w={74} h={40} idPrefix={idPrefix} emblem="butter" lidStyle="telescoping" />

        <MasterCarton x={x0 + 306} y={floorY - 44} w={78} h={44} idPrefix={idPrefix} emblem="butter" />
        <MasterCarton x={x0 + 308} y={floorY - 86} w={76} h={42} idPrefix={idPrefix} straps={2} />
        {/* Steel tween-deck rack holding cheese wheels & beverage flats solidly */}
        <SteelRackShelf x={x0 + 304} y={floorY - 94} w={84} legBottomY={floorY} idPrefix={idPrefix} />
        <CheeseWheelStack x={x0 + 326} y={floorY - 106} r={17} count={3} idPrefix={idPrefix} />
        <CheeseWheelStack x={x0 + 364} y={floorY - 106} r={16} count={3} idPrefix={idPrefix} />
        <SteelRackShelf x={x0 + 304} y={floorY - 150} w={84} legBottomY={floorY - 94} idPrefix={idPrefix} />
        <CanTray x={x0 + 308} y={floorY - 178} w={76} h={28} cans={5} idPrefix={idPrefix} />
        <CanTray x={x0 + 310} y={floorY - 206} w={72} h={28} cans={5} idPrefix={idPrefix} />

        {/* Scale crewman with clipboard */}
        <CrewFigure x={x0 + 190} footY={botY} pose="tally" scale={0.96} />
      </HoldInteriorFrame>
    );
  }

  return (
    <HoldInteriorFrame x={x0} w={w} topY={topY} bottomY={botY} idPrefix={idPrefix} insulated>
      <OverheadCooling x={x0} y={topY + 8} w={w} kind="duct" />

      {/* Vertical bulkhead inspection ladder at aft right edge */}
      <g stroke={INK} strokeWidth="1.2">
        <line x1={x0 + w - 22} y1={topY + 20} x2={x0 + w - 22} y2={botY - 6} />
        <line x1={x0 + w - 12} y1={topY + 20} x2={x0 + w - 12} y2={botY - 6} />
        {Array.from({ length: 13 }, (_, i) => (
          <line key={i} x1={x0 + w - 22} y1={topY + 32 + i * 16} x2={x0 + w - 12} y2={topY + 32 + i * 16} />
        ))}
      </g>

      {/* Floor pallets */}
      <TimberPallet x={x0 + 16} y={floorY} w={196} />
      <TimberPallet x={x0 + 260} y={floorY} w={184} />
      <TimberPallet x={x0 + 450} y={floorY} w={122} />

      {/* Left produce zone: 2 striped watermelon bins + 7 slatted produce crates packed to chiller duct */}
      <WatermelonBin x={x0 + 18} y={floorY - 64} w={106} h={64} idPrefix={idPrefix} />
      <WatermelonBin x={x0 + 18} y={floorY - 128} w={102} h={64} idPrefix={idPrefix} />
      <ProduceCrate x={x0 + 128} y={floorY - 42} w={82} h={42} idPrefix={idPrefix} produce="cabbage" />
      <ProduceCrate x={x0 + 128} y={floorY - 84} w={80} h={42} idPrefix={idPrefix} produce="greens" />
      <ProduceCrate x={x0 + 126} y={floorY - 128} w={80} h={44} idPrefix={idPrefix} produce="cabbage" />
      <ProduceCrate x={x0 + 20} y={floorY - 170} w={94} h={42} idPrefix={idPrefix} produce="greens" />
      <ProduceCrate x={x0 + 122} y={floorY - 170} w={82} h={42} idPrefix={idPrefix} produce="cabbage" />
      <ProduceCrate x={x0 + 24} y={floorY - 208} w={88} h={38} idPrefix={idPrefix} produce="cabbage" />
      <ProduceCrate x={x0 + 124} y={floorY - 208} w={76} h={38} idPrefix={idPrefix} produce="greens" />

      {/* Center dairy zone: 5 milk crates with gallon jugs, butter cases & racked waxed cheese wheels */}
      <MilkCrate x={x0 + 262} y={floorY - 42} w={84} h={42} jugs={4} idPrefix={idPrefix} />
      <MilkCrate x={x0 + 262} y={floorY - 84} w={84} h={42} jugs={4} idPrefix={idPrefix} />
      <MilkCrate x={x0 + 264} y={floorY - 126} w={80} h={42} jugs={4} idPrefix={idPrefix} />
      <MasterCarton x={x0 + 264} y={floorY - 168} w={80} h={42} idPrefix={idPrefix} emblem="butter" />
      <MasterCarton x={x0 + 266} y={floorY - 206} w={76} h={38} idPrefix={idPrefix} emblem="butter" lidStyle="telescoping" />

      <MilkCrate x={x0 + 354} y={floorY - 42} w={86} h={42} jugs={4} idPrefix={idPrefix} />
      <MilkCrate x={x0 + 356} y={floorY - 84} w={82} h={42} jugs={4} idPrefix={idPrefix} />

      {/* Real steel rack shelf supporting cheese wheels & upper butter carton */}
      <SteelRackShelf x={x0 + 352} y={floorY - 94} w={92} legBottomY={floorY} idPrefix={idPrefix} />
      <CheeseWheelStack x={x0 + 376} y={floorY - 106} r={18} count={3} idPrefix={idPrefix} />
      <CheeseWheelStack x={x0 + 418} y={floorY - 106} r={17} count={3} idPrefix={idPrefix} />
      <SteelRackShelf x={x0 + 352} y={floorY - 152} w={92} legBottomY={floorY - 94} idPrefix={idPrefix} />
      <MasterCarton x={x0 + 356} y={floorY - 194} w={82} h={42} idPrefix={idPrefix} emblem="butter" />

      {/* Right chilled beverage & refrigerated freight stack */}
      <MasterCarton x={x0 + 452} y={floorY - 44} w={114} h={44} idPrefix={idPrefix} straps={2} lidStyle="telescoping" />
      <MasterCarton x={x0 + 454} y={floorY - 86} w={110} h={42} idPrefix={idPrefix} straps={2} />
      <CanTray x={x0 + 454} y={floorY - 114} w={108} h={28} cans={7} idPrefix={idPrefix} />
      <CanTray x={x0 + 456} y={floorY - 142} w={104} h={28} cans={7} idPrefix={idPrefix} />
      <MasterCarton x={x0 + 456} y={floorY - 180} w={102} h={38} idPrefix={idPrefix} lidStyle="taped" />
      <MasterCarton x={x0 + 462} y={floorY - 210} w={92} h={30} idPrefix={idPrefix} straps={1} tilt={0.8} />

      {/* Scale crewman inspecting chilled crates */}
      <CrewFigure x={x0 + 232} footY={botY} pose="tally" />
    </HoldInteriorFrame>
  );
}

/** Hold 3: Dry — cross-stacked woven dry-bulk sacks, steel drums on tween-deck dunnage, open ribbed tin-can trays, dry pantry & beverage cartons. */
export function DryHoldCargo({ x0, w, topY, botY, idPrefix, compact = false }: HoldCargoProps) {
  const floorY = botY - 9;

  if (compact) {
    return (
      <HoldInteriorFrame x={x0} w={w} topY={topY} bottomY={botY} idPrefix={idPrefix}>
        {/* Floor pallets */}
        <TimberPallet x={x0 + 14} y={floorY} w={156} />
        <TimberPallet x={x0 + 216} y={floorY} w={172} />

        {/* Left towering pyramid of 12 solidly stacked woven bulk sacks (every sack physically supported!) */}
        <BulkSack x={x0 + 16} y={floorY - 26} w={76} h={26} idPrefix={idPrefix} />
        <BulkSack x={x0 + 92} y={floorY - 26} w={76} h={26} tilt={-0.9} idPrefix={idPrefix} />
        <BulkSack x={x0 + 20} y={floorY - 51} w={74} h={26} tilt={1.0} idPrefix={idPrefix} />
        <BulkSack x={x0 + 94} y={floorY - 52} w={72} h={26} idPrefix={idPrefix} />
        <BulkSack x={x0 + 16} y={floorY - 77} w={76} h={26} tilt={-0.8} idPrefix={idPrefix} />
        <BulkSack x={x0 + 92} y={floorY - 78} w={74} h={26} tilt={1.1} idPrefix={idPrefix} />
        <BulkSack x={x0 + 22} y={floorY - 103} w={74} h={26} idPrefix={idPrefix} />
        <BulkSack x={x0 + 94} y={floorY - 104} w={70} h={26} tilt={-1.0} idPrefix={idPrefix} />
        <BulkSack x={x0 + 18} y={floorY - 129} w={76} h={26} tilt={0.8} idPrefix={idPrefix} />
        <BulkSack x={x0 + 92} y={floorY - 130} w={72} h={26} idPrefix={idPrefix} />
        <BulkSack x={x0 + 30} y={floorY - 155} w={76} h={26} tilt={-0.9} idPrefix={idPrefix} />
        <BulkSack x={x0 + 92} y={floorY - 156} w={68} h={26} tilt={0.8} idPrefix={idPrefix} />
        <BulkSack x={x0 + 52} y={floorY - 181} w={80} h={26} tilt={-0.6} idPrefix={idPrefix} />
        <BulkSack x={x0 + 58} y={floorY - 205} w={70} h={24} tilt={0.7} idPrefix={idPrefix} />

        {/* Center steel drums + tween-deck shelf for upper pantry cartons */}
        <SteelDrum x={x0 + 216} y={floorY - 68} w={42} h={68} tilt={-12} idPrefix={idPrefix} bandAccent />
        <SteelDrum x={x0 + 262} y={floorY - 70} w={44} h={70} idPrefix={idPrefix} />
        <SteelRackShelf x={x0 + 252} y={floorY - 79} w={60} legBottomY={floorY} idPrefix={idPrefix} />
        <SteelDrum x={x0 + 262} y={floorY - 144} w={42} h={65} idPrefix={idPrefix} bandAccent />
        <SteelRackShelf x={x0 + 252} y={floorY - 153} w={60} legBottomY={floorY - 79} idPrefix={idPrefix} />
        <MasterCarton x={x0 + 254} y={floorY - 195} w={56} h={42} idPrefix={idPrefix} straps={1} />

        {/* Right: open tin-can trays & dry pasta/cereal/candy cartons right to deckhead */}
        <MasterCarton x={x0 + 314} y={floorY - 44} w={74} h={44} idPrefix={idPrefix} straps={2} />
        <CanTray x={x0 + 314} y={floorY - 72} w={74} h={28} cans={5} idPrefix={idPrefix} />
        <CanTray x={x0 + 316} y={floorY - 100} w={70} h={28} cans={5} idPrefix={idPrefix} />
        <CanTray x={x0 + 314} y={floorY - 128} w={72} h={28} cans={5} idPrefix={idPrefix} />
        <MasterCarton x={x0 + 316} y={floorY - 168} w={70} h={40} idPrefix={idPrefix} lidStyle="telescoping" />
        <MasterCarton x={x0 + 318} y={floorY - 208} w={66} h={40} idPrefix={idPrefix} lidStyle="open-flap" straps={1} />

        {/* Scale crewman rolling the tilted drum */}
        <CrewFigure x={x0 + 196} footY={botY} pose="drum" scale={0.96} />
      </HoldInteriorFrame>
    );
  }

  return (
    <HoldInteriorFrame x={x0} w={w} topY={topY} bottomY={botY} idPrefix={idPrefix}>
      {/* Floor pallets */}
      <TimberPallet x={x0 + 16} y={floorY} w={226} />
      <TimberPallet x={x0 + 282} y={floorY} w={140} />
      <TimberPallet x={x0 + 430} y={floorY} w={156} />

      {/* Left bay: 18 plump cross-stacked woven dry-bulk sacks piled solidly brick-fashion to deckhead */}
      <BulkSack x={x0 + 18} y={floorY - 26} w={74} h={26} idPrefix={idPrefix} />
      <BulkSack x={x0 + 92} y={floorY - 26} w={76} h={26} tilt={-0.8} idPrefix={idPrefix} />
      <BulkSack x={x0 + 168} y={floorY - 26} w={72} h={26} tilt={0.8} idPrefix={idPrefix} />

      <BulkSack x={x0 + 24} y={floorY - 52} w={76} h={26} tilt={1.0} idPrefix={idPrefix} />
      <BulkSack x={x0 + 100} y={floorY - 52} w={74} h={26} idPrefix={idPrefix} />
      <BulkSack x={x0 + 172} y={floorY - 52} w={66} h={26} tilt={-1.0} idPrefix={idPrefix} />

      <BulkSack x={x0 + 18} y={floorY - 78} w={76} h={26} tilt={-0.7} idPrefix={idPrefix} />
      <BulkSack x={x0 + 94} y={floorY - 78} w={76} h={26} tilt={1.0} idPrefix={idPrefix} />
      <BulkSack x={x0 + 168} y={floorY - 78} w={70} h={26} idPrefix={idPrefix} />

      <BulkSack x={x0 + 26} y={floorY - 104} w={76} h={26} idPrefix={idPrefix} />
      <BulkSack x={x0 + 102} y={floorY - 104} w={74} h={26} tilt={-0.9} idPrefix={idPrefix} />
      <BulkSack x={x0 + 172} y={floorY - 104} w={62} h={26} tilt={1.1} idPrefix={idPrefix} />

      <BulkSack x={x0 + 22} y={floorY - 130} w={78} h={26} tilt={0.8} idPrefix={idPrefix} />
      <BulkSack x={x0 + 100} y={floorY - 130} w={76} h={26} idPrefix={idPrefix} />
      <BulkSack x={x0 + 172} y={floorY - 130} w={58} h={26} tilt={-0.8} idPrefix={idPrefix} />

      <BulkSack x={x0 + 36} y={floorY - 156} w={78} h={26} tilt={-0.9} idPrefix={idPrefix} />
      <BulkSack x={x0 + 114} y={floorY - 156} w={76} h={26} tilt={0.8} idPrefix={idPrefix} />
      <BulkSack x={x0 + 58} y={floorY - 182} w={80} h={26} tilt={-0.6} idPrefix={idPrefix} />
      <BulkSack x={x0 + 136} y={floorY - 182} w={54} h={25} tilt={0.9} idPrefix={idPrefix} shaded />
      <BulkSack x={x0 + 72} y={floorY - 207} w={78} h={25} tilt={0.7} idPrefix={idPrefix} />

      {/* Center bay: 5 ribbed steel drums on real steel tween-deck racking + dry cartons resting squarely on top */}
      <SteelDrum x={x0 + 284} y={floorY - 68} w={42} h={68} tilt={-13} idPrefix={idPrefix} bandAccent />
      <SteelDrum x={x0 + 332} y={floorY - 70} w={42} h={70} idPrefix={idPrefix} />
      <SteelDrum x={x0 + 378} y={floorY - 70} w={42} h={70} idPrefix={idPrefix} bandAccent />
      <SteelRackShelf x={x0 + 314} y={floorY - 79} w={110} legBottomY={floorY} idPrefix={idPrefix} />
      <SteelDrum x={x0 + 322} y={floorY - 144} w={42} h={65} idPrefix={idPrefix} bandAccent />
      <SteelDrum x={x0 + 372} y={floorY - 144} w={42} h={65} idPrefix={idPrefix} />
      <SteelRackShelf x={x0 + 314} y={floorY - 152} w={110} legBottomY={floorY - 79} idPrefix={idPrefix} />
      <MasterCarton x={x0 + 318} y={floorY - 190} w={50} h={38} idPrefix={idPrefix} straps={1} />
      <MasterCarton x={x0 + 372} y={floorY - 194} w={48} h={42} idPrefix={idPrefix} lidStyle="telescoping" />
      <MasterCarton x={x0 + 330} y={floorY - 220} w={76} h={28} idPrefix={idPrefix} straps={1} tilt={0.8} />

      {/* Right bay: open trays of ribbed tin cans + dry pasta, cereal, candy & beverage cartons */}
      <MasterCarton x={x0 + 432} y={floorY - 46} w={74} h={46} idPrefix={idPrefix} lidStyle="telescoping" />
      <MasterCarton x={x0 + 510} y={floorY - 44} w={74} h={44} idPrefix={idPrefix} straps={2} />

      <CanTray x={x0 + 432} y={floorY - 74} w={74} h={28} cans={5} idPrefix={idPrefix} />
      <CanTray x={x0 + 432} y={floorY - 102} w={74} h={28} cans={5} idPrefix={idPrefix} />
      <CanTray x={x0 + 434} y={floorY - 130} w={70} h={28} cans={5} idPrefix={idPrefix} />

      <CanTray x={x0 + 510} y={floorY - 72} w={74} h={28} cans={5} idPrefix={idPrefix} />
      <CanTray x={x0 + 510} y={floorY - 100} w={74} h={28} cans={5} idPrefix={idPrefix} />
      <MasterCarton x={x0 + 512} y={floorY - 140} w={72} h={40} idPrefix={idPrefix} straps={1} />

      <MasterCarton x={x0 + 434} y={floorY - 170} w={72} h={40} idPrefix={idPrefix} lidStyle="taped" />
      <MasterCarton x={x0 + 510} y={floorY - 180} w={74} h={40} idPrefix={idPrefix} lidStyle="open-flap" straps={2} />
      <MasterCarton x={x0 + 438} y={floorY - 208} w={68} h={38} idPrefix={idPrefix} straps={1} tilt={-0.7} />
      <MasterCarton x={x0 + 514} y={floorY - 214} w={68} h={34} idPrefix={idPrefix} straps={2} />

      {/* Scale crewman steadying/rolling steel drum */}
      <CrewFigure x={x0 + 264} footY={botY} pose="drum" />
    </HoldInteriorFrame>
  );
}

/** Hold 4: Paper & supplies — wire-strapped compressed paper bales, jumbo paper rolls, flat carton bundles on steel racking, master paper cases. */
export function PaperHoldCargo({ x0, w, topY, botY, idPrefix, compact = false }: HoldCargoProps) {
  const floorY = botY - 9;

  if (compact) {
    return (
      <HoldInteriorFrame x={x0} w={w} topY={topY} bottomY={botY} idPrefix={idPrefix}>
        {/* Floor pallets */}
        <TimberPallet x={x0 + 14} y={floorY} w={156} />
        <TimberPallet x={x0 + 220} y={floorY} w={168} />

        {/* Left: 3 monumental wire-strapped compressed paper bales + tied flat carton bundles resting directly on top */}
        <PaperBale x={x0 + 16} y={floorY - 56} w={94} h={56} straps={3} idPrefix={idPrefix} />
        <PaperBale x={x0 + 18} y={floorY - 108} w={90} h={52} straps={3} idPrefix={idPrefix} tilt={0.7} />
        <PaperBale x={x0 + 16} y={floorY - 156} w={88} h={48} straps={2} idPrefix={idPrefix} tilt={-0.6} />
        <FlatCartonBundle x={x0 + 20} y={floorY - 190} w={82} h={34} idPrefix={idPrefix} />
        <FlatCartonBundle x={x0 + 24} y={floorY - 216} w={74} h={26} idPrefix={idPrefix} />

        {/* Upright roll + steel shelf over roll holding spiral roll & flat bundle (ZERO floating!) */}
        <PaperRoll x={x0 + 138} y={floorY - 78} r={22} h={78} orientation="upright" idPrefix={idPrefix} />
        <SteelRackShelf x={x0 + 114} y={floorY - 86} w={54} legBottomY={floorY} idPrefix={idPrefix} />
        <polygon points={`${x0 + 116},${floorY - 86} ${x0 + 128},${floorY - 86} ${x0 + 126},${floorY - 93}`} fill={INK} />
        <polygon points={`${x0 + 164},${floorY - 86} ${x0 + 152},${floorY - 86} ${x0 + 154},${floorY - 93}`} fill={INK} />
        <PaperRoll x={x0 + 140} y={floorY - 108} r={21} orientation="end" idPrefix={idPrefix} />
        <SteelRackShelf x={x0 + 114} y={floorY - 136} w={54} legBottomY={floorY - 86} idPrefix={idPrefix} />
        <FlatCartonBundle x={x0 + 116} y={floorY - 172} w={50} h={36} idPrefix={idPrefix} />
        <MasterCarton x={x0 + 118} y={floorY - 208} w={48} h={36} idPrefix={idPrefix} straps={1} handHold={false} />

        {/* Right: upright & spiral jumbo rolls on rack + master paper-supply cartons to deckhead */}
        <PaperRoll x={x0 + 248} y={floorY - 82} r={22} h={82} orientation="upright" idPrefix={idPrefix} />
        <SteelRackShelf x={x0 + 220} y={floorY - 90} w={60} legBottomY={floorY} idPrefix={idPrefix} />
        <polygon points={`${x0 + 224},${floorY - 90} ${x0 + 236},${floorY - 90} ${x0 + 234},${floorY - 97}`} fill={INK} />
        <polygon points={`${x0 + 276},${floorY - 90} ${x0 + 264},${floorY - 90} ${x0 + 266},${floorY - 97}`} fill={INK} />
        <PaperRoll x={x0 + 250} y={floorY - 112} r={21} orientation="end" idPrefix={idPrefix} />
        <SteelRackShelf x={x0 + 220} y={floorY - 140} w={60} legBottomY={floorY - 90} idPrefix={idPrefix} />
        <FlatCartonBundle x={x0 + 222} y={floorY - 174} w={56} h={34} idPrefix={idPrefix} />
        <MasterCarton x={x0 + 224} y={floorY - 210} w={54} h={36} idPrefix={idPrefix} emblem="paper" straps={1} />

        <MasterCarton x={x0 + 286} y={floorY - 48} w={98} h={48} idPrefix={idPrefix} emblem="paper" straps={2} />
        <MasterCarton x={x0 + 288} y={floorY - 94} w={94} h={46} idPrefix={idPrefix} lidStyle="telescoping" />
        <MasterCarton x={x0 + 286} y={floorY - 138} w={96} h={44} idPrefix={idPrefix} emblem="paper" />
        <MasterCarton x={x0 + 290} y={floorY - 178} w={90} h={40} idPrefix={idPrefix} straps={2} />
        <MasterCarton x={x0 + 294} y={floorY - 214} w={84} h={36} idPrefix={idPrefix} lidStyle="open-flap" straps={1} />

        {/* Scale crewman operating pallet jack */}
        <CrewFigure x={x0 + 204} footY={botY} pose="palletjack" scale={0.96} />
      </HoldInteriorFrame>
    );
  }

  return (
    <HoldInteriorFrame x={x0} w={w} topY={topY} bottomY={botY} idPrefix={idPrefix}>
      {/* Floor pallets */}
      <TimberPallet x={x0 + 16} y={floorY} w={196} />
      <TimberPallet x={x0 + 264} y={floorY} w={156} />
      <TimberPallet x={x0 + 428} y={floorY} w={158} />

      {/* Left bay: 6 monumental wire-strapped compressed paper bales + tied flat carton bundles resting directly on top */}
      <PaperBale x={x0 + 18} y={floorY - 56} w={96} h={56} straps={3} idPrefix={idPrefix} />
      <PaperBale x={x0 + 118} y={floorY - 52} w={92} h={52} straps={3} idPrefix={idPrefix} />
      <PaperBale x={x0 + 20} y={floorY - 108} w={94} h={52} straps={3} idPrefix={idPrefix} tilt={0.7} />
      <PaperBale x={x0 + 118} y={floorY - 102} w={90} h={50} straps={2} idPrefix={idPrefix} tilt={-0.7} />
      <PaperBale x={x0 + 24} y={floorY - 156} w={90} h={48} straps={3} idPrefix={idPrefix} />
      <PaperBale x={x0 + 118} y={floorY - 150} w={86} h={48} straps={2} idPrefix={idPrefix} tilt={0.8} />
      <FlatCartonBundle x={x0 + 26} y={floorY - 190} w={86} h={34} idPrefix={idPrefix} />
      <FlatCartonBundle x={x0 + 120} y={floorY - 184} w={82} h={34} idPrefix={idPrefix} />
      <FlatCartonBundle x={x0 + 30} y={floorY - 216} w={78} h={26} idPrefix={idPrefix} />
      <MasterCarton x={x0 + 124} y={floorY - 216} w={76} h={32} idPrefix={idPrefix} straps={1} />

      {/* Center bay: 3 upright jumbo rolls + steel rack holding 3 pyramid spiral paper rolls + upper steel rack holding flat carton bundles (ZERO floating!) */}
      <PaperRoll x={x0 + 290} y={floorY - 82} r={22} h={82} orientation="upright" idPrefix={idPrefix} />
      <PaperRoll x={x0 + 340} y={floorY - 82} r={24} h={82} orientation="upright" idPrefix={idPrefix} />
      <PaperRoll x={x0 + 392} y={floorY - 82} r={21} h={82} orientation="upright" idPrefix={idPrefix} />

      <SteelRackShelf x={x0 + 266} y={floorY - 88} w={154} legBottomY={floorY} idPrefix={idPrefix} />
      {/* Timber wheel chocks keeping horizontal paper rolls wedged tight on the steel shelf */}
      <polygon points={`${x0 + 282},${floorY - 88} ${x0 + 298},${floorY - 88} ${x0 + 296},${floorY - 96}`} fill={INK} />
      <polygon points={`${x0 + 396},${floorY - 88} ${x0 + 380},${floorY - 88} ${x0 + 382},${floorY - 96}`} fill={INK} />
      <PaperRoll x={x0 + 314} y={floorY - 112} r={23} orientation="end" idPrefix={idPrefix} />
      <PaperRoll x={x0 + 364} y={floorY - 112} r={23} orientation="end" idPrefix={idPrefix} />
      <PaperRoll x={x0 + 339} y={floorY - 151} r={22} orientation="end" idPrefix={idPrefix} />

      {/* Overhead steel tween-deck shelf physically supporting top flat bundles right beneath the deckhead */}
      <SteelRackShelf x={x0 + 266} y={floorY - 178} w={154} legBottomY={floorY - 88} idPrefix={idPrefix} />
      <FlatCartonBundle x={x0 + 272} y={floorY - 212} w={70} h={34} idPrefix={idPrefix} />
      <FlatCartonBundle x={x0 + 348} y={floorY - 214} w={68} h={36} idPrefix={idPrefix} />

      {/* Overhead cargo hoist block tucked neatly in the aisle above the crewman */}
      <g stroke={INK} strokeWidth="1.2" fill={PAPER}>
        <line x1={x0 + 240} y1={topY} x2={x0 + 240} y2={topY + 26} />
        <rect x={x0 + 233} y={topY + 26} width={14} height={15} rx={3} />
        <circle cx={x0 + 240} cy={topY + 33.5} r={3.4} fill={WHITE} />
        <path d={`M${x0 + 240},${topY + 41} C${x0 + 240},${topY + 49} ${x0 + 247},${topY + 49} ${x0 + 247},${topY + 44}`} fill="none" strokeWidth="1.5" />
      </g>

      {/* Right bay: 10 varied master paper-product & general freight cartons packed snug to aft bulkhead */}
      <MasterCarton x={x0 + 430} y={floorY - 48} w={76} h={48} idPrefix={idPrefix} emblem="paper" straps={2} />
      <MasterCarton x={x0 + 510} y={floorY - 46} w={74} h={46} idPrefix={idPrefix} lidStyle="telescoping" />
      <MasterCarton x={x0 + 432} y={floorY - 92} w={74} h={44} idPrefix={idPrefix} straps={2} />
      <MasterCarton x={x0 + 510} y={floorY - 92} w={74} h={46} idPrefix={idPrefix} emblem="paper" />
      <MasterCarton x={x0 + 430} y={floorY - 134} w={76} h={42} idPrefix={idPrefix} lidStyle="telescoping" />
      <MasterCarton x={x0 + 512} y={floorY - 132} w={72} h={40} idPrefix={idPrefix} straps={1} tilt={-0.7} />
      <MasterCarton x={x0 + 434} y={floorY - 174} w={72} h={40} idPrefix={idPrefix} emblem="paper" />
      <MasterCarton x={x0 + 510} y={floorY - 172} w={72} h={40} idPrefix={idPrefix} lidStyle="taped" />
      <MasterCarton x={x0 + 436} y={floorY - 210} w={68} h={36} idPrefix={idPrefix} lidStyle="open-flap" straps={1} />
      <MasterCarton x={x0 + 512} y={floorY - 208} w={70} h={36} idPrefix={idPrefix} straps={2} />

      {/* Scale crewman operating low-profile pallet jack */}
      <CrewFigure x={x0 + 252} footY={botY} pose="palletjack" />
    </HoldInteriorFrame>
  );
}
