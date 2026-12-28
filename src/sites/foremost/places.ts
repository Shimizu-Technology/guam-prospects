/** Offices and places. Kept apart from the product list, so the opening loads without it. */
export const SLUG = "foremost";

/** "Saipan and Guam" */
export const listed = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? ""));

/** Whose lines a question is about. */
export type Side = "foremost" | "coke" | "both";
export const WHO: Record<Side, string> = { foremost: "Foremost Foods", coke: "Coca-Cola", both: "Foremost Foods and Coca-Cola" };

export interface Office {
  town: "Guam" | "Saipan";
  phone: string;
  /** Coca-Cola prints the same number this way. */
  letters: string;
  fax: string;
  address: [string, string];
}
export const GUAM: Office = {
  town: "Guam",
  phone: "(671) 649-2653",
  letters: "649-COKE",
  fax: "(671) 649-9746",
  address: ["161 U.S. Army Juan C. Fejeran St.", "Barrigada Heights, Guam 96913"],
};
export const SAIPAN: Office = {
  town: "Saipan",
  phone: "(670) 235-2653",
  letters: "235-COKE",
  fax: "(670) 235-2646",
  address: ["Lot 1774-1 Chalan Pale Arnold Rd.", "Chalan Laulau, Saipan, MP\u00a096950"],
};

export interface Island {
  id: string;
  name: string;
  /** A sentence for Guam and Saipan, the wider place for the rest. */
  area: string;
}
export const ISLANDS: Island[] = [
  { id: "guam", name: "Guam", area: "Our warehouse and offices are here, in Barrigada Heights." },
  { id: "saipan", name: "Saipan", area: "We have a branch here, in Chalan Laulau." },
  { id: "tinian", name: "Tinian", area: "the Northern Mariana Islands" },
  { id: "rota", name: "Rota", area: "the Northern Mariana Islands" },
  { id: "palau", name: "Palau", area: "" },
  { id: "yap", name: "Yap", area: "the Federated States of Micronesia" },
  { id: "chuuk", name: "Chuuk", area: "the Federated States of Micronesia" },
  { id: "pohnpei", name: "Pohnpei", area: "the Federated States of Micronesia" },
  { id: "kosrae", name: "Kosrae", area: "the Federated States of Micronesia" },
  { id: "majuro", name: "Majuro", area: "the Marshall Islands" },
];
export const islandFor = (id: string | null | undefined) => ISLANDS.find((i) => i.id === id);
export const aboutPlace = ({ id, area }: Island) => (id === "guam" || id === "saipan" ? area : `One of the ten places we supply${area ? `, in ${area}` : ""}.`);

export interface Contact {
  /** "Coca-Cola, Saipan" */
  label: string;
  /** "Saipan", or "Guam office" for a place that has none of its own. */
  office: string;
  phone: string;
  letters?: string;
}
/**
 * The office to suggest once the place is known, and none before. Both companies have one on Guam and
 * one on Saipan. Nothing published says which serves the other islands, so Tinian and Rota show both,
 * and the rest start with Guam, with the country code a buyer in Pohnpei or Majuro dials. A request
 * that names Guam and Saipan shows both.
 */
export function contactsFor(place: Island | Island[] | undefined, side: Side): Contact[] {
  const ids = [place ?? []].flat().map((p) => p.id);
  const near = ids.some((id) => id === "tinian" || id === "rota");
  const saipan = near || ids.includes("saipan");
  const guam = near || ids.some((id) => id !== "saipan");
  const offices = [...(guam ? [GUAM] : []), ...(saipan ? [SAIPAN] : [])];
  const far = ids.length > 0 && !ids.some((id) => ["guam", "saipan", "tinian", "rota"].includes(id));
  return offices.map(({ town, phone, letters }) => ({
    label: `${WHO[side]}, ${town}${far ? " office" : ""}`,
    office: far ? `${town} office` : town,
    phone: far ? `+1 ${phone}` : phone,
    letters: side === "foremost" ? undefined : letters,
  }));
}
export const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "").slice(-10)}`;
export const mapUrl = (address: string[]) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.join(", ").replace(/\u00a0/g, " "))}`;
/** Keeps Coca-Cola, low-fat and phone numbers whole at the end of a line. */
export const whole = (text: string) => text.replace(/-/g, "-\u2060").replace(/\) /g, ")\u00a0").replace(/\+1 /g, "+1\u00a0");
