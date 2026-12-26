import { useState } from "react";
import { useSearchParams } from "react-router";
import { askPrint, letters, PRINTABLE } from "../print";
import { useAsk } from "../ask";
import { PrintedOne } from "../art/Printed";

const LIMIT = 28;

export function PrintingPage() {
  const ask = useAsk();
  const [params] = useSearchParams();
  const [name, setName] = useState("");
  const [cut, setCut] = useState(false);
  const shown = name.trim() || "Your café";
  const left = LIMIT - letters(name).length;

  // The one they came for goes first.
  const picked = PRINTABLE.find(({ item }) => item === params.get("item"))?.item;
  const items = [...PRINTABLE].sort((a, b) => Number(b.item === picked) - Number(a.item === picked));

  /** Counted in whole characters, so a long paste never ends in half an emoji. */
  function keep(text: string) {
    const all = letters(text);
    setCut(all.length > LIMIT);
    setName(all.length > LIMIT ? all.slice(0, LIMIT).join("") : text);
  }

  let count = `Up to ${LIMIT} characters`;
  if (cut) count = `Shortened to ${LIMIT} characters`;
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
              // Japanese and Korean are typed in pieces; wait for the finished character before counting.
              onChange={(e) => ((e.nativeEvent as InputEvent).isComposing ? setName(e.target.value) : keep(e.target.value))}
              onCompositionEnd={(e) => keep(e.currentTarget.value)}
            />
            <p>A sketch, not a proof. Your real logo goes on the real one.</p>
            <p className="sr-only" role="status">
              {cut ? `Shortened to ${LIMIT} characters` : ""}
            </p>
          </div>
        </div>
        <h2>Pick one and ask about sizes, minimums and timing.</h2>
        <ul className="tbs-printable">
          {items.map(({ item, label }) => (
            <li key={item} data-picked={item === picked || undefined}>
              <button type="button" onClick={() => ask(askPrint(label, name.trim()))}>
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
