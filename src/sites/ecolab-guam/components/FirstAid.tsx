import { EMERGENCY, FIRST_AID, LABEL_ROUTES } from "../data";

const SWALLOWED = "Swallowed (Ultra San™, Oasis™ 146)";
/** The same lines, for the pages that need to say them aloud. */
export const FIRST_AID_LINES = Object.entries(FIRST_AID).map(([route, { from, short }]) => ({ from: route === "swallowed" ? SWALLOWED : from, says: short }));

/**
 * The first aid printed on the sanitizers' own labels, a line for each way a chemical can reach someone, the
 * same on every page and on the wall. Fresh air isn't on those labels, so the CDC's line stands apart.
 */
export const FirstAid = ({ from, all }: { from: string; /** Sink & Surface is in it too, and its label has no line for swallowing. */ all?: boolean }) => (
  <div className="eg-first-aid">
    <div>
      <p>From the {from} labels:</p>
      <dl>
        {LABEL_ROUTES.map((r) => (
          <div key={r}>
            <dt>
              {FIRST_AID[r].from}
              {all && r === "swallowed" && <span> (Ultra San™, Oasis™ 146)</span>}
            </dt>{" "}
            <dd>{FIRST_AID[r].short}</dd>
          </div>
        ))}
      </dl>
      <p>
        Then call a poison control center or doctor for treatment advice. <a href={EMERGENCY.href}>{EMERGENCY.line}</a> is the
        labels’ emergency medical information line. In an emergency, call <a href="tel:911">911</a>.
      </p>
    </div>
    <p className="eg-cdc">
      <b>{FIRST_AID.breathed.from}</b> {FIRST_AID.breathed.short} That’s the CDC’s advice for chlorine gas, not from these
      labels.
    </p>
  </div>
);
