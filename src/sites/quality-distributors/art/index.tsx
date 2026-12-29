import type { ComponentType } from "react";
import type { Good } from "../data";
import { Butter, Cheese, Eggs, Milk, Produce } from "./Chilled";
import { Candy, CannedGoods, Cereal, EnergyDrinks, Pasta } from "./Dry";
import { Bacon, BeefLoin, BeefRib, BeefRibeye, BeefTopRound, Chicken, Cod, CrabLegs, LobsterTails, Pastries, Shrimp, Waffles } from "./Frozen";
import { PaperGoods } from "./Paper";

const ART: Record<string, ComponentType> = {
  "beef-rib": BeefRib,
  "beef-loin": BeefLoin,
  "beef-ribeye": BeefRibeye,
  "beef-top-round": BeefTopRound,
  bacon: Bacon,
  chicken: Chicken,
  shrimp: Shrimp,
  pastries: Pastries,
  waffles: Waffles,
  lobster: LobsterTails,
  "crab-legs": CrabLegs,
  cod: Cod,
  milk: Milk,
  butter: Butter,
  cheese: Cheese,
  produce: Produce,
  eggs: Eggs,
  pasta: Pasta,
  cereal: Cereal,
  canned: CannedGoods,
  "energy-drinks": EnergyDrinks,
  candy: Candy,
  "paper-products": PaperGoods,
};

export function GoodShapes({ good }: { good: Good }) {
  const Art = ART[good.id];
  return Art ? <Art /> : null;
}

/** On the ship a crab leg hangs over the edge of its shelf. `inside` keeps it above the name. */
export function GoodArt({ good, inside }: { good: Good; inside?: boolean }) {
  return (
    <svg className="qd-art" viewBox={`0 0 ${good.w} ${inside && good.id === "crab-legs" ? good.h + 20 : good.h}`} aria-hidden="true" focusable="false">
      <GoodShapes good={good} />
    </svg>
  );
}
