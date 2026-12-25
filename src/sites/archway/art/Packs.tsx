import type { LayerId } from "../data";
import { CREAM, ESPRESSO } from "../data";

/** Plain packs, one per layer, in the same flat tones as the drink. */
function BeanBag() {
  return (
    <>
      <path d="M34 40L42 18H158L166 40L172 252Q172 262 160 262H40Q28 262 28 252Z" fill="#B4853A" />
      <path d="M42 18H158L161 30H39Z" fill="#DDB15F" />
      <path d="M34 40H166L167 54H33Z" fill="#2A150B" opacity={0.22} />
      <path d="M34 54L28 252Q28 262 40 262H58L52 54Z" fill="#fff" opacity={0.25} />
      <path d="M150 54L156 262H160Q172 262 172 252L166 54Z" fill="#2A150B" opacity={0.18} />
      <path d="M56 96H144V214H56Z" fill={CREAM} />
      <g transform="translate(100 154) rotate(-28)">
        <ellipse rx={34} ry={23} fill="#6B3A1E" />
        <path d="M-34 0A34 23 0 0 1 20 -18C6 -24 -26 -14 -34 0Z" fill="#A06B44" />
        <path d="M-33 4C-14 -10 10 14 33 -3" fill="none" stroke="#2A150B" strokeWidth={5} strokeLinecap="round" />
      </g>
      <circle cx={100} cy={72} r={6} fill="#2A150B" opacity={0.5} />
    </>
  );
}

function TeaBox() {
  return (
    <>
      <path d="M22 96L60 66H186L160 96Z" fill="#7C9450" />
      <path d="M160 96L186 66V232L160 262Z" fill="#2F4320" />
      <path d="M22 96H160V262H22Z" fill="#4C6632" />
      <path d="M22 96H36V262H22Z" fill="#fff" opacity={0.2} />
      <path d="M44 126H138V226H44Z" fill={CREAM} />
      <path d="M91 206C62 196 62 162 91 144C120 162 120 196 91 206Z" fill="#7C8F3A" />
      <path d="M91 206C62 196 62 162 91 144Z" fill="#A7B35A" />
      <path d="M91 214V158M91 186L78 176M91 178L103 168" stroke="#4C5A1D" strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M118 84C118 48 150 52 148 26" fill="none" stroke={ESPRESSO} strokeWidth={2.5} />
      <path d="M134 6H164V34H134Z" fill="#A3173A" />
    </>
  );
}

function PowderBag() {
  return (
    <>
      <path d="M30 34H170V248Q170 262 156 262H44Q30 262 30 248Z" fill="#F7F2E2" />
      <path d="M26 16H174V38H26Z" fill="#2A150B" />
      <path d="M26 24H174" stroke="#fff" strokeWidth={2} strokeDasharray="5 4" opacity={0.6} />
      <path d="M30 38H48V262H44Q30 262 30 248Z" fill="#fff" opacity={0.7} />
      <path d="M152 38H170V248Q170 262 156 262H152Z" fill={ESPRESSO} opacity={0.14} />
      <path d="M58 82H142V214H58Z" fill="#7C8A35" />
      <path d="M74 142H126L120 198Q119 204 113 204H87Q81 204 80 198Z" fill="#CFD78F" />
      <path d="M70 142C70 124 84 124 87 112C96 100 112 104 113 116C124 118 130 128 130 142Z" fill="#8E9B44" />
      <path d="M86 122C92 114 100 112 106 114" stroke="#E6EAB4" strokeWidth={4} fill="none" strokeLinecap="round" />
      <path d="M106 108L114 84" stroke="#A3173A" strokeWidth={6} strokeLinecap="round" />
    </>
  );
}

function Carton() {
  return (
    <>
      <path d="M62 58C62 78 40 82 40 108V250Q40 262 52 262H148Q160 262 160 250V108C160 82 138 78 138 58V44H62Z" fill="#CF3F55" />
      <path d="M68 14Q68 10 72 10H128Q132 10 132 14V46H68Z" fill="#2A150B" />
      <path d="M68 14Q68 10 72 10H84V46H68Z" fill="#fff" opacity={0.25} />
      <path d="M54 110V246" stroke="#fff" strokeWidth={9} opacity={0.6} strokeLinecap="round" />
      <path d="M140 92C156 98 160 102 160 110V250Q160 262 148 262H140Z" fill={ESPRESSO} opacity={0.14} />
      <path d="M40 132H160V226H40Z" fill={CREAM} />
      <path d="M76 184C72 158 102 146 122 156C138 166 132 200 108 206C90 210 78 200 76 184Z" fill="#EB8424" />
      <path d="M76 184C72 158 102 146 122 156C104 160 88 172 84 200C80 196 77 190 76 184Z" fill="#F6BC45" />
      <path d="M118 154C122 142 134 138 144 142C142 152 130 158 118 154Z" fill="#7C8F3A" />
    </>
  );
}

function SyrupPack() {
  return (
    <>
      <path d="M80 74C80 98 46 102 46 134V250Q46 262 58 262H142Q154 262 154 250V134C154 102 120 98 120 74V40H80Z" fill="#D88A2A" />
      <path d="M84 6Q84 2 88 2H112Q116 2 116 6V18H84Z" fill={ESPRESSO} />
      <path d="M78 18H122V68H78Z" fill={ESPRESSO} />
      <path d="M78 18H88V68H78Z" fill="#fff" opacity={0.22} />
      <path d="M58 138V248" stroke="#fff" strokeWidth={8} opacity={0.45} strokeLinecap="round" />
      <path d="M136 110C150 118 154 124 154 134V250Q154 262 142 262H136Z" fill={ESPRESSO} opacity={0.2} />
      <path d="M46 156H154V232H46Z" fill={CREAM} />
      <path d="M100 164C112 184 118 192 118 204A18 18 0 0 1 82 204C82 192 88 184 100 164Z" fill="#A3173A" />
      <path d="M90 204A10 10 0 0 0 98 214" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.8} />
    </>
  );
}

const PACKS: Record<LayerId, () => React.ReactNode> = {
  coffee: BeanBag,
  tea: TeaBox,
  frappe: PowderBag,
  smoothie: Carton,
  syrup: SyrupPack,
};

export function Pack({ id, className }: { id: LayerId; className?: string }) {
  const Art = PACKS[id];
  return (
    <svg viewBox="16 0 176 264" aria-hidden="true" focusable="false" className={className}>
      <Art />
    </svg>
  );
}
