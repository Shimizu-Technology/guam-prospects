/** Offices and places. Kept apart from the product list, so the opening loads without it. */
export const SLUG = "foremost";
export const GUAM = {
  label: "Foremost Foods, Guam",
  phone: "(671) 649-2653",
  fax: "(671) 649-9746",
  address: ["161 U.S. Army Juan C. Fejeran St.", "Barrigada Heights, Guam 96913"],
};
/** Foremost and Coca-Cola Guam answer the same number. */
export const GUAM_COKE = { ...GUAM, label: "Foremost Foods and Coca-Cola Guam" };
export const SAIPAN = {
  label: "Foremost Foods, Saipan",
  phone: "(670) 235-2653",
  fax: "(670) 235-2646",
  address: ["Lot 1774-1 Chalan Pale Arnold Rd.", "Chalan Laulau, Saipan, MP\u00a096950"],
};
/** The same desk, with the country code a buyer in Pohnpei or Majuro dials. */
export const GUAM_FAR = { ...GUAM_COKE, phone: `+1 ${GUAM.phone}` };
/** Nothing published says which office serves Tinian and Rota, so both numbers show. */
export const EITHER = { label: `Foremost Foods, Guam ${GUAM.phone} or Saipan ${SAIPAN.phone}` };
const NEAR_BOTH = ["tinian", "rota"];
export const officesFor = (id: string) => (id === "saipan" ? [SAIPAN] : NEAR_BOTH.includes(id) ? [GUAM, SAIPAN] : [id === "guam" ? GUAM_COKE : GUAM_FAR]);
/** Who a question goes to, from where the buyer is and whether it's about a Coca-Cola line. */
export function contactFor(place?: Island, coke = false) {
  if (!place) return coke ? GUAM_COKE : GUAM;
  const [first, ...rest] = officesFor(place.id);
  if (rest.length > 0 || (coke && first === SAIPAN)) return EITHER;
  return place.id === "guam" && !coke ? GUAM : (first ?? GUAM);
}
export const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "").slice(-10)}`;
export const mapUrl = (address: string[]) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.join(", "))}`;

export interface Island {
  id: string;
  name: string;
  /** A sentence for Guam and Saipan, the wider place for the rest. */
  area: string;
}
export const HOME_ISLAND: Island = {
  id: "guam",
  name: "Guam",
  area: "Our warehouse and offices are here, in Barrigada Heights.",
};
export const ISLANDS: Island[] = [
  HOME_ISLAND,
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
export const islandFor = (id: string | null) => ISLANDS.find((i) => i.id === id);
