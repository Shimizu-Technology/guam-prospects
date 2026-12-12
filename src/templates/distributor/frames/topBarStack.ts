import { HomePage } from "../pages/HomePage";
import type { FrameDefinition } from ".";
import { TopBarFrame } from "./TopBarFrame";

/** Sticky top bar, hero, stacked sections: the legacy house skeleton. */
export const topBarStackFrame: FrameDefinition = { structure: "top-bar-stack", Layout: TopBarFrame, Home: HomePage };
