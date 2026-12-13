import site from "./site.json";
import "./theme.css";
import { FoodLines } from "../../templates/food-lines/FoodLines";

export default function FiveStarSite() {
  return <FoodLines site={site} />;
}
