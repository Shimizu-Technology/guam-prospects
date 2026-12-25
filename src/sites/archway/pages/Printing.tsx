import { useState } from "react";
import { askPrint, PRINTABLE } from "../print";
import { useAsk } from "../ask";
import { PrintedOne, PrintedSet } from "../art/Printed";

export function PrintingPage() {
  const ask = useAsk();
  const [name, setName] = useState("");
  const shown = name.trim() || "Your café";
  return (
    <>
      <section className="tbs-try">
        <div className="tbs-wrap tbs-try-grid">
          <div className="tbs-try-copy">
            <h1>Put your name on it.</h1>
            <label htmlFor="tbs-name">Type your café’s name</label>
            <input id="tbs-name" type="text" maxLength={28} autoComplete="organization" value={name} placeholder="Your café" onChange={(e) => setName(e.target.value)} />
            <p>A quick sketch to picture it. Your real logo and colors come next.</p>
          </div>
          <PrintedSet name={shown} />
        </div>
      </section>
      <section className="tbs-printable" aria-labelledby="printable-title">
        <div className="tbs-wrap">
          <h2 id="printable-title">What can carry your logo</h2>
          <p>Pick one and ask about sizes, minimums and timing.</p>
          <ul>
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
    </>
  );
}
