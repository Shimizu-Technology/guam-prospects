import type { ComponentType, ReactNode } from "react";
import type { SiteStructure } from "../types";

export interface FrameProps {
  children: ReactNode;
  isAdminRoute?: boolean;
}

/**
 * A frame owns the navigation and how pages sit inside it; `Home` is the home page it
 * renders. Pages, data and theme stay shared. Each site's entry imports its own frame
 * (`frames/topBarStack`, `frames/searchDock`, `frames/boardSplit`), so a site's bundle carries only the frame and
 * home sections it uses.
 */
export interface FrameDefinition {
  structure: SiteStructure;
  Layout: ComponentType<FrameProps>;
  Home: ComponentType;
}
