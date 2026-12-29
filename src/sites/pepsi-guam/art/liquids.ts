import type { Liquid } from "./Glass";

export const LIQUIDS = {
  cola: { deep: "#1c0a05", glow: "#8a3a12", top: "#4a2110", foam: "#ecd2b0", foamShade: "#b98b5c", head: 26, body: 0.97, fizz: 90 },
  dietCola: { deep: "#1a0c08", glow: "#7a3818", top: "#46241a", foam: "#efdcc4", foamShade: "#bd9871", head: 34, body: 0.96, fizz: 110 },
  // A cola, a little redder than Pepsi. Never crimson.
  drPepper: { deep: "#210a06", glow: "#8c3319", top: "#4d1e11", foam: "#e9c8a8", foamShade: "#b07c58", head: 26, body: 0.97, fizz: 90 },
  rootBeer: { deep: "#1d0d05", glow: "#7d4715", top: "#5a3414", foam: "#f5e6cb", foamShade: "#cba674", head: 58, body: 0.97, fizz: 60 },
  dew: { deep: "#a9c416", glow: "#e6f35a", top: "#d3e53c", foam: "#fbffe2", foamShade: "#c9d96a", head: 14, body: 0.86, fizz: 130 },
  lemonLime: { deep: "#a3bfc2", glow: "#f6fffb", top: "#dcebe8", foam: "#ffffff", foamShade: "#8fa9ba", head: 10, body: 0.46, fizz: 210 },
  lemonade: { deep: "#efd65a", glow: "#fff3a0", top: "#f8e784", foam: "#fffbe0", foamShade: "#e3cf74", head: 0, body: 0.86, fizz: 0 },
  punch: { deep: "#a30a14", glow: "#f2402f", top: "#d0202a", foam: "#ffd0c8", foamShade: "#e06a62", head: 0, body: 0.92, fizz: 0 },
  /** Lighter and pinker than the other punch, so the two are told apart. */
  fruitPunch: { deep: "#d42a4e", glow: "#ff9480", top: "#ea5468", foam: "#ffdcd6", foamShade: "#ee8f8c", head: 0, body: 0.86, fizz: 0 },
  orange: { deep: "#e0660a", glow: "#ffb04a", top: "#f28a24", foam: "#ffe6c8", foamShade: "#e6a566", head: 12, body: 0.88, fizz: 110 },
  tea: { deep: "#8a3a08", glow: "#f0982c", top: "#c56a16", foam: "#ffe7bd", foamShade: "#d79a48", head: 0, body: 0.9, fizz: 0 },
  water: { deep: "#a9c8e8", glow: "#ffffff", top: "#e3f1ff", foam: "#ffffff", foamShade: "#bcd6f0", head: 0, body: 0.26, fizz: 0 },
  raspberryTea: { deep: "#6e1a1c", glow: "#d2573a", top: "#93302a", foam: "#ffd9cc", foamShade: "#cf7a66", head: 0, body: 0.9, fizz: 0 },
  coolBlue: { deep: "#0a58b8", glow: "#4db4f5", top: "#2a86dc", foam: "#dff1ff", foamShade: "#8cc4ee", head: 0, body: 0.88, fizz: 0 },
  baja: { deep: "#0f9a94", glow: "#7be8d2", top: "#3cc2b6", foam: "#e6fff9", foamShade: "#8fd9cc", head: 12, body: 0.86, fizz: 110 },
} satisfies Record<string, Liquid>;

export type LiquidName = keyof typeof LIQUIDS;
