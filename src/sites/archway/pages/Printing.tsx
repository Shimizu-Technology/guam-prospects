import { useState } from "react";
import { askPrint, PRINTABLE } from "../print";
import { useAsk } from "../ask";
import { PrintedOne } from "../art/Printed";

const LIMIT = 28;

export function PrintingPage() {
  const ask = useAsk();
  const [name, setName] = useState("");
  const shown = name.trim() || "Your café";
  const left = LIMIT - name.length;
  return (
    <section className="tbs-try">
      <div className="tbs-wrap">
        <div className="tbs-try-copy">
          <h1>Put your name on it.</h1>
          <div>
            <label htmlFor="tbs-name">
              Type your café’s name <span id="tbs-name-limit">{name ? `${left} ${left === 1 ? "character" : "characters"} left` : `Up to ${LIMIT} characters`}</span>
            </label>
            <input
              id="tbs-name"
              type="text"
              maxLength={LIMIT}
              autoComplete="organization"
              aria-describedby="tbs-name-limit"
              value={name}
              placeholder="Your café"
              onChange={(e) => setName(e.target.value)}
            />
            <p>A sketch, not a proof. Your real logo goes on the real one.</p>
          </div>
        </div>
        <h2>Pick one and ask about sizes, minimums and timing.</h2>
        <ul className="tbs-printable">
          {PRINTABLE.map(({ item, label }) => (
            <li key={item}>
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
