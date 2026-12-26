import { useRef } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { islandFor } from "./places";
import { sheetFor, whole } from "./sheet";

export function AskHost() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const closing = useRef(false);
  const what = params.get("ask");
  const sheet = what ? sheetFor(what, islandFor(params.get("place")), params.get("q")?.trim()) : null;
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
      contact={{ ...sheet.contact, label: whole(sheet.contact.label), phone: sheet.contact.phone && whole(sheet.contact.phone) }}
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
