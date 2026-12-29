/// <reference types="vite/client" />

declare module "virtual:private-assets" {
  export const privateAssets: Record<string, string[]>;
  export const privateImages: Record<string, Record<string, import("./lib/privateAssets").PrivateImageRecord>>;
}

declare module "virtual:showcase" {
  export const showcase: import("./pages/showcaseFixtures").ShowcaseEntry[];
}

declare module "virtual:sites" {
  export const sites: { slug: string; load: () => Promise<{ default: import("react").ComponentType }> }[];
}

declare module "virtual:cards" {
  export const cards: Record<string, import("./pages/landing/pieces").Card>;
}

declare module "virtual:card-words" {
  export const cardWords: Record<string, import("./pages/landing/find").Words>;
}
