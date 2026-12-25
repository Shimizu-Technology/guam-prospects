import { useEffect, useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { GROUPS, GUAM, GUAM_COKE, isCoke, ISLANDS, PRODUCTS, SAIPAN, type Product } from "./data";

type Sheet = Omit<Parameters<typeof AskSheet>[0], "onClose">;

/** Keeps Coca-Cola, low-fat and phone numbers whole at the end of a line. */
const whole = (text: string) => text.replace(/-/g, "-\u2060").replace(/\) /g, ")\u00a0");

/** Asks for what the page doesn't already say. */
function questionFor(p: Product): string {
  if (p.group === "fountain") return "We’d like this for our fountain. How do we order it, and what does it cost?";
  if (p.group === "dairy") return "Which items do you bring in, and in what sizes?";
  if (p.unsized) return "What sizes can we get, and what do they cost?";
  if (/24 to a box|two 12-packs/.test(p.pack)) return "What does a box cost, and when can you deliver?";
  return "What does a case cost, and how many come in it?";
}

function sheetFor(what: string): Sheet | null {
  if (what === "general") return { title: "Ask Foremost", about: [["About", "A general question"]], contact: GUAM };
  if (what === "dispensers") {
    return { title: "Dispensers and displays", about: [["About", "Dispensers and display materials"]], contact: GUAM_COKE, question: "", questionLabel: "What do you have in mind?" };
  }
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
    contact: isCoke(product) ? GUAM_COKE : GUAM,
    question: questionFor(product),
  };
}

export function AskHost() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const closing = useRef(false);
  // A reload with the sheet open keeps the kit's own history entry, and the sheet would then never
  // close. Clear its mark, and count the entry so closing steps back over it too.
  useEffect(() => {
    const kept = window.history.state as { kitSheet?: string; extra?: number } | null;
    if (kept?.kitSheet) window.history.replaceState({ ...kept, kitSheet: undefined, extra: (kept.extra ?? 0) + 1 }, "");
  }, []);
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
      title={whole(sheet.title)}
      about={sheet.about.map(([label, value]) => [label, whole(value ?? "")])}
      contact={{ ...sheet.contact, label: whole(sheet.contact.label), phone: whole(sheet.contact.phone ?? "") }}
      onClose={() => {
        if (closing.current) return;
        closing.current = true;
        if ((state as { asked?: boolean } | null)?.asked) navigate(-1 - ((window.history.state as { extra?: number } | null)?.extra ?? 0));
        else {
          const next = new URLSearchParams(params);
          next.delete("ask");
          setParams(next, { replace: true });
        }
      }}
    />
  );
}
