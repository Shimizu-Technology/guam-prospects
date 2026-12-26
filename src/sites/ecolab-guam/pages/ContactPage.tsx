import { useAsk } from "../ask";
import { PhoneLines } from "../components/Branch";
import { GuamArt } from "../components/PadArt";
import { LongStrip, PadFace } from "../components/PadStrip";
import { BRANCH } from "../data";
import { askAboutPad } from "../questions";

export function ContactPage() {
  const ask = useAsk();
  return (
    <div className="eg-contact">
      <section className="eg-office">
        <h1>
          {BRANCH.street},
          <br />
          {BRANCH.area}
        </h1>
        <p className="eg-mail">Mail: {BRANCH.mail}</p>
        <div className="eg-office-strip">
          <span className="eg-stop-pad">
            <GuamArt />
          </span>
          <PhoneLines />
        </div>
      </section>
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
