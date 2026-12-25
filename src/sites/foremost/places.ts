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
/** Nothing published says which office serves Tinian and Rota, so both numbers show. */
export const EITHER = { label: `Foremost Foods, Guam ${GUAM.phone} or Saipan ${SAIPAN.phone}` };
export const officesFor = (id: string) => (id === "saipan" ? [SAIPAN] : id === "tinian" || id === "rota" ? [GUAM, SAIPAN] : [GUAM]);
export const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;
export const mapUrl = (address: string[]) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.join(", "))}`;

export interface Island {
  id: string;
  name: string;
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
  { id: "tinian", name: "Tinian", area: "Northern Mariana Islands" },
  { id: "rota", name: "Rota", area: "Northern Mariana Islands" },
  { id: "palau", name: "Palau", area: "" },
  { id: "yap", name: "Yap", area: "Federated States of Micronesia" },
  { id: "chuuk", name: "Chuuk", area: "Federated States of Micronesia" },
  { id: "pohnpei", name: "Pohnpei", area: "Federated States of Micronesia" },
  { id: "kosrae", name: "Kosrae", area: "Federated States of Micronesia" },
  { id: "majuro", name: "Majuro", area: "Marshall Islands" },
];
