import { createContext, useContext } from "react";
import type { AskAbout } from "./questions";

/** Opens the question sheet. The kit's sheet handles the phone's Back button itself. */
export const AskContext = createContext<(next: AskAbout) => void>(() => {});
export const useAsk = () => useContext(AskContext);
