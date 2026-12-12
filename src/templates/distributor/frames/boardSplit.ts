import { BoardHomePage } from "../pages/BoardHomePage";
import type { FrameDefinition } from ".";
import { BoardFrame } from "./BoardFrame";

/** No top bar: the dated sheet board is the navigation, pinned as the left half on desktop. */
export const boardSplitFrame: FrameDefinition = { structure: "board-split", Layout: BoardFrame, Home: BoardHomePage };
