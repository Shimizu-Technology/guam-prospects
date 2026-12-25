import type { ComponentType } from "react";
import type { Good } from "../data";
import { Butter, Cheese, Milk, Produce, Watermelons } from "./Chilled";
import { Applesauce, Candy, Cereal, EnergyDrinks, Pasta } from "./Dry";
import { Bacon, BeefLoin, BeefRib, BeefRibeye, BeefTopRound, Burritos, Cod, CrabLegs, Lobster, Pastries, Shrimp, Waffles } from "./Frozen";
import { PaperGoods } from "./Paper";

const ART: Record<string, ComponentType> = {
  "beef-rib": BeefRib,
  "beef-loin": BeefLoin,
  "beef-ribeye": BeefRibeye,
  "beef-top-round": BeefTopRound,
  bacon: Bacon,
  shrimp: Shrimp,
  pastries: Pastries,
  waffles: Waffles,
  burritos: Burritos,
  lobster: Lobster,
  "crab-legs": CrabLegs,
  cod: Cod,
  milk: Milk,
  butter: Butter,
  cheese: Cheese,
  produce: Produce,
  watermelons: Watermelons,
  pasta: Pasta,
  cereal: Cereal,
  applesauce: Applesauce,
  "energy-drinks": EnergyDrinks,
  candy: Candy,
  "paper-products": PaperGoods,
};

export function GoodShapes({ good }: { good: Good }) {
  const Art = ART[good.id];
  return Art ? <Art /> : null;
}

export function GoodArt({ good }: { good: Good }) {
  return (
    <svg className="qd-art" viewBox={`0 0 ${good.w} ${good.h}`} aria-hidden="true" focusable="false">
      <GoodShapes good={good} />
    </svg>
  );
}
