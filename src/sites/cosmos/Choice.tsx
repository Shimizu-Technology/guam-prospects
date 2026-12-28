import type { Found } from "./found";

/** What follows a "no" and a comma could be wanted or not, so the page asks once. */
export function Choice({ choice, onPick }: { choice: NonNullable<Found["choice"]>; onPick: (order: string) => void }) {
  return (
    <>
      <button type="button" className="cz-aside" onClick={() => onPick(choice.yes)}>
        Yes, {choice.want}
      </button>
      <button type="button" className="cz-aside" onClick={() => onPick(choice.no)}>
        No {choice.not}
      </button>
    </>
  );
}
