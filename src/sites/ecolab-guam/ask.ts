import { createContext, useContext } from "react";
import type { Pad } from "./data";

export interface AskAbout {
  title: string;
  about: [label: string, value: string][];
  question: string;
  /** When there is more than one, the sheet asks which. */
  packs?: string[];
  /** The one already chosen, when the search was its order code. */
  pack?: string;
}

/** Opens the question sheet. The kit's sheet handles the phone's Back button itself. */
export const AskContext = createContext<(next: AskAbout) => void>(() => {});
export const useAsk = () => useContext(AskContext);

export const askAboutPad = (pad: Pad): AskAbout => ({
  title: `Ask about ${pad.inAsk}`,
  about: [pad.program ? ["Program", pad.program] : ["About", pad.name]],
  question: `What do you have on Guam for ${pad.inAsk}?`,
});
