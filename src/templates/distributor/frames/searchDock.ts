import { DockHomePage } from "../pages/DockHomePage";
import type { FrameDefinition } from ".";
import { DockFrame } from "./DockFrame";

/** No top bar at any width: a dock with search and the desks. */
export const searchDockFrame: FrameDefinition = { structure: "search-dock", Layout: DockFrame, Home: DockHomePage };
