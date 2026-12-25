import { createContext, useContext } from "react";
import type { Ask } from "./message";

export const AskContext = createContext<(ask: Ask) => void>(() => undefined);
export const useAsk = () => useContext(AskContext);
