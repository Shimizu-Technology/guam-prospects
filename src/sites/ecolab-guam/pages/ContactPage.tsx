import type { CSSProperties } from "react";
import { useAsk } from "../ask";
import { Branch } from "../components/Branch";
import { START, TESTS } from "../data";

export function ContactPage() {
  const { ask } = useAsk();
  return (
    <div className="eg-contact">
      <Branch as="h1" />
      <div className="eg-contact-bench">
        <div className="eg-contact-ask" style={{ "--pad": TESTS.quat.readings[START]?.color } as CSSProperties}>
          <span className="eg-stop-pad" aria-hidden="true" />
          <div>
            <h2>Rather write it down?</h2>
            <p>Say which product or machine it’s about, and how to reach you.</p>
            <button
              type="button"
              className="eg-button"
              onClick={() => ask({ title: "Ask Ecolab Guam", about: [["Office", "Harmon"]], question: "" })}
            >
              Write a question
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
