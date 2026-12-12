import type { ComponentType, ReactNode } from "react";
import { HomePage } from "../pages/HomePage";
import type { SiteStructure } from "../types";
import { DockFrame } from "./DockFrame";
import { TopBarFrame } from "./TopBarFrame";

export interface FrameProps {
  children: ReactNode;
  isAdminRoute?: boolean;
}

/**
 * A frame owns the navigation and how pages sit inside it; `Home` is the home page it
 * renders. Pages, data and theme stay shared. Home composes from `site.homeSections`
 * where a site lists them, so a new frame can reuse sections or bring its own.
 */
export interface FrameDefinition {
  Layout: ComponentType<FrameProps>;
  Home: ComponentType;
}

const FRAMES: Record<SiteStructure, FrameDefinition> = {
  "top-bar-stack": { Layout: TopBarFrame, Home: HomePage },
  "search-dock": { Layout: DockFrame, Home: HomePage },
};

export function frameFor(structure: SiteStructure): FrameDefinition {
  return FRAMES[structure] ?? FRAMES["top-bar-stack"];
}
