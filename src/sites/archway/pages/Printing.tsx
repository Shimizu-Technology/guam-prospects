import { useState } from "react";
import { useSearchParams } from "react-router";
import { askPrint, letters, PRINTABLE } from "../print";
import { useAsk } from "../ask";
import { PrintedOne } from "../art/Printed";

/** What the picture has room for. The message always carries the whole name. */
const LIMIT = 36;

export function PrintingPage() {
  const ask = useAsk();
  const [params] = useSearchParams();
  const [name, setName] = useState("");
  // Counted in whole characters, so a long name never ends in half an emoji.
  const all = letters(name.trim());
  const cut = all.length > LIMIT;
  const shown = (cut ? `${all.slice(0, LIMIT - 1).join("").replace(/(\S)\s+\S*$/, "$1")}…` : name.trim()) || "Your café";
  const left = LIMIT - all.length;

  // The one they came for goes first. What their search said no to isn't here.
  const picked = PRINTABLE.find(({ item }) => item === params.get("item"))?.item;
  const refused = params.get("not")?.split(" ") ?? [];
  const items = PRINTABLE.filter(({ item }) => !refused.includes(item)).sort((a, b) => Number(b.item === picked) - Number(a.item === picked));

  let count = `${LIMIT} characters fit the picture`;
  if (cut) count = "Shortened in the picture only";
  else if (name) count = `${left} ${left === 1 ? "character" : "characters"} left`;

  return (
    <section className="tbs-try">
      <div className="tbs-wrap">
        <div className="tbs-try-copy">
          <h1>Put your name on it.</h1>
          <div>
            <label htmlFor="tbs-name">
              Type your café’s name{" "}
              <span id="tbs-name-limit" data-cut={cut || undefined}>
                {count}
              </span>
            </label>
            <input
              id="tbs-name"
              type="text"
              autoComplete="organization"
              aria-describedby="tbs-name-limit"
              value={name}
              placeholder="Your café"
              onChange={(e) => setName(e.target.value)}
            />
            <p>A sketch, not a proof. Your real logo goes on the real one.</p>
            <p className="sr-only" role="status">
              {cut ? "Shortened in the picture only. Your message keeps the whole name." : ""}
            </p>
          </div>
        </div>
        <h2>Pick one and ask about sizes, minimums and timing.</h2>
        <ul className="tbs-printable">
          {items.map(({ item, label }) => (
            <li key={item} data-picked={item === picked || undefined}>
              <button type="button" onClick={() => ask(askPrint(label, name.trim(), params.get("for") ?? ""))}>
                <PrintedOne item={item} name={shown} />
                <span>{label}</span>
                <em>Ask</em>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
