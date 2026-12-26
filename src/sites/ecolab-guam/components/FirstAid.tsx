import { FIRST_AID, ROUTES } from "../data";

/** One short line for each way a chemical can reach someone, the same on every page and on the wall. */
export const FirstAid = () => (
  <dl className="eg-first-aid">
    {ROUTES.map((r) => (
      <div key={r}>
        <dt>{FIRST_AID[r].from}</dt> <dd>{FIRST_AID[r].short}</dd>
      </div>
    ))}
  </dl>
);
