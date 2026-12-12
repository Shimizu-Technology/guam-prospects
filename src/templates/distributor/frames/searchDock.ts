import { DockHomePage } from "../pages/DockHomePage";
import type { FrameDefinition } from ".";
import { DockFrame } from "./DockFrame";

/** No top bar at any width: a dock with search, the desks and the quote list. */
export const searchDockFrame: FrameDefinition = { structure: "search-dock", Layout: DockFrame, Home: DockHomePage };
