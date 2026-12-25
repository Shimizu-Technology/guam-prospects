import { useState } from "react";

export interface AskPayload {
  title: string;
  about: [string, string][];
  question: string;
}

export function useAskState() {
  const [ask, setAsk] = useState<AskPayload | null>(null);
  return {
    ask,
    openAsk: (payload: AskPayload) => setAsk(payload),
    closeAsk: () => setAsk(null),
  };
}
