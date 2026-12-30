import type { ReactNode } from "react";
import { getPrivateImage } from "../../lib/privateAssets";
import type { StillName } from "./Art";
import { CAB, cutById, SLUG } from "./data";

const Watch = ({ id, dish, children }: { id: string; dish: string; children: ReactNode }) => (
  <a href={cutById(id).dishes.find((d) => d.name === dish)?.watch} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

export interface Shown {
  id: "tenderloin" | "tomahawk" | "brisket" | "strip";
  /** The words for each picture. */
  dish: StillName | "tenderloin";
  raw: StillName;
  label: string;
  says: [cooked: string, raw: string];
  /** The way back from the raw cut. */
  back: string;
  title?: string;
  text?: ReactNode;
  /** The videos named beside the raw cut. */
  watch: string[];
}

const ALL: Shown[] = [
  {
    id: "tenderloin",
    dish: "tenderloin",
    raw: "tenderloin-raw",
    label: "Tenderloin, from the dish to the raw cut",
    says: ["Cooked, the carved dish", "Raw, the whole tenderloin"],
    back: "See the chefs",
    watch: ["Holiday tenderloin", "Beef Wellington"],
  },
  {
    id: "tomahawk",
    dish: "tomahawk-grilled",
    raw: "tomahawk-raw",
    label: "Tomahawk, from grilled to raw",
    says: ["Cooked, on the grill", "Raw"],
    back: "See it grilled",
    title: "Grilled tomahawk",
    text: (
      <>
        {CAB}, over an open flame.{" "}
        <Watch id="tomahawk" dish="Grilled tomahawk">
          Watch the grilled tomahawk
        </Watch>
      </>
    ),
    watch: ["Grilled tomahawk", "Two-bone tomahawk"],
  },
  {
    id: "brisket",
    dish: "brisket-smoked",
    raw: "brisket-raw",
    label: "Brisket, from smoked to raw",
    says: ["Cooked, smoked", "Raw"],
    back: "See it smoked",
    title: "Smoked brisket",
    text: (
      <>
        {CAB}, seasoned and slow-smoked.{" "}
        <Watch id="brisket" dish="Smoked brisket">
          Watch the smoked brisket
        </Watch>
      </>
    ),
    watch: ["Smoked brisket", "Tinala’ katne"],
  },
  {
    id: "strip",
    dish: "strip-grilled",
    raw: "strip-raw",
    label: "Strip loin, from the grill to the raw cut",
    says: ["Cooked, on the grill", "Raw"],
    back: "See it grilled",
    title: "Grilled strip loin",
    text: (
      <>
        {CAB}, kalbi style.{" "}
        <Watch id="strip" dish="Strip loin, kalbi style">
          Watch the grilled strip loin
        </Watch>
      </>
    ),
    watch: ["Strip loin, kalbi style"],
  },
];

export const FILMED = getPrivateImage(SLUG, "tenderloin") !== null;
/** The grilled strip loin has no drawing, so a build without the photos goes without that one. */
export const SHOWN = ALL.filter((c) => FILMED || c.id !== "strip");
