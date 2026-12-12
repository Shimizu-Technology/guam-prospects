/// <reference types="vite/client" />

declare module "virtual:private-assets" {
  export const privateAssets: Record<string, string[]>;
  export const privateImages: Record<string, Record<string, import("./lib/privateAssets").PrivateImageRecord>>;
}
