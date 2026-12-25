import { AskSheet } from "../../kit/AskSheet";
import { CUTOFF, longDate, type OrderClock } from "./order-clock";
import site from "./site.json";
import type { Asking } from "./state";

const PHONE = "(671) 734-4826";
const shop = { label: "Crown Bakery", email: site.contact.email, phone: PHONE };
const cakes = { label: "Cake orders", email: site.contact.cakeEmail, phone: PHONE };

/** One question about one thing. The kit's sheet shows a preview; nothing is sent. */
export function Ask({ about, now, onClose }: { about: Asking; now: OrderClock; onClose: () => void }) {
  if (about.kind === "supply") {
    return (
      <AskSheet
        title="Ask about regular orders"
        about={[["About", "Bread for a restaurant, hotel or store"]]}
        contact={shop}
        question="We’d like to order bread regularly. Can you tell me how your buns and rolls are packed, and what a regular order would cost?"
        onClose={onClose}
      />
    );
  }
  if (about.kind === "search") {
    return (
      <AskSheet title={`Ask about “${about.words}”`} about={[["Looking for", about.words]]} contact={shop} question={`Do you make ${about.words}, and how far ahead should I order?`} onClose={onClose} />
    );
  }
  if (about.kind === "size") {
    return (
      <AskSheet
        title={`Ask about a ${about.size} cake`}
        about={[
          ["Cake size", about.size],
          ["Serves", about.servings],
          ["Deposit", "50% when you order"],
        ]}
        contact={cakes}
        question={`I need a ${about.size} cake for (date). Which flavors can you do, and what would it cost?`}
        onClose={onClose}
      />
    );
  }

  const { item } = about;
  if (item.page === "cakes") {
    const isCake = item.group.toLowerCase().includes("cakes");
    return (
      <AskSheet
        title={`Ask about ${item.name}`}
        about={isCake ? [["Cake", item.name], ["Deposit", "50% when you order"]] : [[item.group, item.name]]}
        contact={isCake ? cakes : shop}
        question={isCake ? "I need this cake for (date). Which sizes can you do, and what would it cost?" : "I need these for (date). How far ahead should I order, and what would they cost?"}
        onClose={onClose}
      />
    );
  }
  if (item.page === "donuts") {
    return (
      <AskSheet
        title={`Ask about ${item.name}`}
        about={[["Donut", item.name], ...(item.days ? ([["Made on", item.days[0] === 0 ? "Sunday and Wednesday" : "Tuesday and Thursday"]] as [string, string][]) : [])]}
        contact={shop}
        question="I’d like a box of these for (date). How far ahead should I order?"
        onClose={onClose}
      />
    );
  }
  if (!item.lead) {
    return <AskSheet title={`Ask about ${item.name}`} about={[["Bread", item.name]]} contact={shop} question="I’d like these for (date). How far ahead should I order?" onClose={onClose} />;
  }
  const pickup = longDate(item.lead === "artisan" ? now.artisanDay : now.breadDay);
  const by = now.minutes < CUTOFF ? "2 pm today" : "2 pm tomorrow";
  return (
    <AskSheet
      title={`Ask about ${item.name}`}
      about={[
        ["Bread", item.name],
        ["Earliest pickup", pickup],
        ["Order by", `${by}, with a deposit`],
        ["Confirmed by", "The bakery"],
      ]}
      contact={shop}
      question={`Can I pick this up on ${pickup}? How much is the deposit?`}
      onClose={onClose}
    />
  );
}
