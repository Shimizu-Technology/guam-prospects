import type { Drink } from "./data";

/** A drink's name as it stands on its nozzle and its box. */
export function Plate({ drink }: { drink: Drink }) {
  return (
    <span className="pg-name" data-lines={drink.plate.length} data-long={drink.plate.length === 1 && drink.plate[0]!.length > 9 ? "" : undefined}>
      {drink.plate.map((line, i) => (
        <span key={line}>
          {i > 0 && " "}
          {line}
        </span>
      ))}
    </span>
  );
}
