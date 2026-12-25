import { askAboutPad, useAsk } from "../ask";
import { Branch } from "../components/Branch";
import { LongStrip, PadFace } from "../components/PadStrip";

export function ContactPage() {
  const ask = useAsk();
  return (
    <div className="eg-contact">
      <Branch as="h1" />
      <section className="eg-write">
        <div className="eg-places-head">
          <h2>Rather write it down?</h2>
          <p>Pick what it’s about, then say which product or machine and how to reach you.</p>
        </div>
        <LongStrip>
          {(pad) => (
            <button type="button" aria-label={`Ask about ${pad.inAsk}`} onClick={() => ask(askAboutPad(pad))}>
              <PadFace pad={pad} />
            </button>
          )}
        </LongStrip>
        <button
          type="button"
          className="eg-link"
          onClick={() => ask({ title: "Ask Ecolab Guam", about: [["Office", "Harmon"]], question: "" })}
        >
          Ask about something else
        </button>
      </section>
    </div>
  );
}
