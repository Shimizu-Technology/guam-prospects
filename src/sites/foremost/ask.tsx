import { useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { GROUPS, GUAM, ISLANDS, PRODUCTS, SAIPAN } from "./data";

type Sheet = Omit<Parameters<typeof AskSheet>[0], "onClose">;

function sheetFor(what: string): Sheet | null {
  if (what === "general") return { title: "Ask Foremost", about: [["About", "A general question"]], contact: GUAM };
  if (what.startsWith("find:")) {
    const name = what.slice(5).slice(0, 80);
    return { title: `Ask about “${name}”`, about: [["Looking for", name]], contact: GUAM, question: "Do you carry this?" };
  }
  if (what.startsWith("island:")) {
    const island = ISLANDS.find((i) => i.id === what.slice(7));
    if (!island) return null;
    return {
      title: `Ordering in ${island.name}`,
      about: [["Island", island.name]],
      contact: island.id === "saipan" ? SAIPAN : GUAM,
      question: "",
      questionLabel: "What do you need there?",
    };
  }
  const product = PRODUCTS.find((p) => p.id === what);
  if (!product) return null;
  const group = GROUPS.find((g) => g.id === product.group);
  const name = product.full ?? product.name;
  return {
    title: `Ask about ${name}`,
    about: [
      ["Product", name],
      ["Line", product.kind || group?.title || ""],
      ["Size", product.unsized ? "Not sure yet" : product.pack],
    ],
    contact: GUAM,
    question: product.unsized ? "What sizes can we get, and how do we order?" : "Can we get this, and how many come in a case?",
  };
}

export function AskHost() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const closing = useRef(false);
  const what = params.get("ask");
  const sheet = what ? sheetFor(what) : null;
  if (!sheet) {
    closing.current = false;
    return null;
  }
  return (
    <AskSheet
      key={what}
      {...sheet}
      onClose={() => {
        if (closing.current) return;
        closing.current = true;
        if ((state as { asked?: boolean } | null)?.asked) navigate(-1);
        else {
          const next = new URLSearchParams(params);
          next.delete("ask");
          setParams(next, { replace: true });
        }
      }}
    />
  );
}
