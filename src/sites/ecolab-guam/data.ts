export type PadId = "dish-machine" | "sinks-surfaces" | "bar" | "laundry" | "hands" | "pests";

export type SanitizerMode = "chlorine" | "quat";

export interface StripReading {
  id: string;
  ppmLabel: string;
  shortLabel: string;
  swatchHex: string;
  padHex: string;
  padTextDark: boolean;
  status: "out-low" | "in-range" | "target" | "out-high" | "in-narrow";
  statusHeading: string;
  labelVerdict: string;
  actionLine: string;
}

export interface SanitizerSpec {
  id: SanitizerMode;
  stationLabel: string;
  chemistryLabel: string;
  productName: string;
  epaRegNo: string;
  activeIngredientOrType: string;
  packCode: string;
  targetSummary: string;
  rangeSummary: string;
  contactOrDispensing: string;
  cautionNote: string;
  defaultReadingIndex: number;
  readings: StripReading[];
}

export interface PadStation {
  id: PadId;
  code: string;
  label: string;
  shortLabel: string;
  color: string;
  tint: string;
  summary: string;
  localStatus: string;
  featuredPrograms: string[];
  factIds: string[];
}

export interface ProgramItem {
  id: string;
  pad: PadId;
  name: string;
  category: string;
  packOrScope: string;
  epaRegNo?: string;
  labelNote?: string;
  availabilityNote: string;
  factRef: string;
}

export const BRANCH = {
  legalName: "Ecolab (Guam) LLC", // f1
  tradeName: "Ecolab Guam", // f2
  parentNote:
    "Wholly owned subsidiary of Ecolab Inc., incorporated in Guam and listed in Ecolab Inc.'s SEC Form 10-K filings from at least 2009 through FY2025 (filed February 23, 2026).", // f1
  streetAddress: "193 Rojas Street, Harmon Industrial Park", // f2
  mailingAddress: "P.O. Box 9183, Tamuning, Guam 96931", // f2
  phoneDisplay: "(671) 648-5221", // f3
  phoneIntl: "+1 671-648-5221", // f3
  phoneHref: "tel:+16716485221", // f3
  faxDisplay: "(671) 648-5220", // f3
  hotlineDisplay: "1-800-352-5326", // f3
  hotlineIntl: "+1-800-352-5326", // f3
  hotlineHref: "tel:+18003525326", // f3
  hotlineLabel: "24/7/365 U.S. customer service", // f3
  askContact: {
    label: "Ecolab Guam (Harmon branch)",
    phone: "(671) 648-5221",
  },
} as const;

export const LABEL_AUTHORITY_LINE =
  "Screen colors vary. The color chart on your test kit, the product label, and your health inspector's rules decide.";

export const SANITIZER_SPECS: Record<SanitizerMode, SanitizerSpec> = {
  chlorine: {
    id: "chlorine",
    stationLabel: "Dish machine",
    chemistryLabel: "Chlorine (low-temp)",
    productName: "Low Temp Dishmachine Sanitizer", // f10
    epaRegNo: "EPA Reg. No. 1677-52-541", // f10
    activeIngredientOrType: "8.4% sodium hypochlorite", // f10
    packCode: "Product No. 8000016 · 5 US gal (18.9 L)", // products[1], f10
    targetSummary: "100 ppm available chlorine", // f10
    rangeSummary: "50–200 ppm available chlorine", // f10
    contactOrDispensing:
      "Injected into low-temperature warewashing final rinse water. Formulated for use with automatic dispensing systems.", // f10
    cautionNote: "Do not exceed 200 ppm. Do not use on silver or silverplate.", // f10
    defaultReadingIndex: 3, // 100 ppm target
    readings: [
      {
        id: "cl-0",
        ppmLabel: "0 ppm",
        shortLabel: "0",
        swatchHex: "#F5F3EA",
        padHex: "#F5F3EA",
        padTextDark: true,
        status: "out-low",
        statusHeading: "Out of range — below 50 ppm",
        labelVerdict:
          "Below the 50 ppm available chlorine minimum on the Low Temp Dishmachine Sanitizer label (EPA Reg. No. 1677-52-541). The label states to test the rinse solution periodically so available chlorine does not fall below 50 ppm.",
        actionLine:
          "Check the product label and contact Ecolab Guam at (671) 648-5221 for service or dispensing support.",
      },
      {
        id: "cl-25",
        ppmLabel: "25 ppm",
        shortLabel: "25",
        swatchHex: "#DCE2EC",
        padHex: "#DCE2EC",
        padTextDark: true,
        status: "out-low",
        statusHeading: "Out of range — below 50 ppm",
        labelVerdict:
          "Below the 50 ppm available chlorine minimum on the Low Temp Dishmachine Sanitizer label (EPA Reg. No. 1677-52-541). Final rinse target on the label is 100 ppm available chlorine.",
        actionLine:
          "Follow the product label and call Ecolab Guam at (671) 648-5221 if the dispenser needs service.",
      },
      {
        id: "cl-50",
        ppmLabel: "50 ppm",
        shortLabel: "50",
        swatchHex: "#A8B8DC",
        padHex: "#A8B8DC",
        padTextDark: true,
        status: "in-range",
        statusHeading: "At the 50 ppm label minimum",
        labelVerdict:
          "At the 50 ppm available chlorine floor on the Low Temp Dishmachine Sanitizer label (EPA Reg. No. 1677-52-541). The label sets 100 ppm available chlorine as the injection concentration and instructs that it must not fall below 50 ppm or exceed 200 ppm.",
        actionLine:
          "Formulated for automatic dispensing systems. Do not use on silver or silverplate.",
      },
      {
        id: "cl-100",
        ppmLabel: "100 ppm",
        shortLabel: "100",
        swatchHex: "#5B74B8",
        padHex: "#5B74B8",
        padTextDark: false,
        status: "target",
        statusHeading: "At the 100 ppm label target",
        labelVerdict:
          "Matches the 100 ppm available chlorine injection concentration on the Low Temp Dishmachine Sanitizer label (EPA Reg. No. 1677-52-541). Labeled range: do not fall below 50 ppm; do not exceed 200 ppm.",
        actionLine:
          "Formulated for automatic dispensing systems. Do not use on silver or silverplate.",
      },
      {
        id: "cl-200",
        ppmLabel: "200 ppm",
        shortLabel: "200",
        swatchHex: "#2F4582",
        padHex: "#2F4582",
        padTextDark: false,
        status: "in-range",
        statusHeading: "At the 200 ppm label maximum",
        labelVerdict:
          "At the 200 ppm upper limit on the Low Temp Dishmachine Sanitizer label (EPA Reg. No. 1677-52-541). The label states: do not exceed 200 ppm. Target concentration is 100 ppm available chlorine.",
        actionLine:
          "Formulated for automatic dispensing systems. Do not use on silver or silverplate.",
      },
      {
        id: "cl-over",
        ppmLabel: "Above 200 ppm",
        shortLabel: ">200",
        swatchHex: "#1C274C",
        padHex: "#1C274C",
        padTextDark: false,
        status: "out-high",
        statusHeading: "Out of range — above 200 ppm",
        labelVerdict:
          "Exceeds the 200 ppm maximum on the Low Temp Dishmachine Sanitizer label (EPA Reg. No. 1677-52-541). The label states: do not exceed 200 ppm.",
        actionLine:
          "Follow the product label and contact Ecolab Guam at (671) 648-5221 for dispensing service.",
      },
    ],
  },
  quat: {
    id: "quat",
    stationLabel: "Third sink",
    chemistryLabel: "Quat (no-rinse)",
    productName: "Oasis™ 146 Multi-Quat Sanitizer", // f11
    epaRegNo: "EPA Reg. No. 1677-198", // f11
    activeIngredientOrType: "Concentrated no-rinse quaternary ammonium sanitizer", // f11
    packCode: "Pick 6117781 (4×1 gal) · 6100536 (1×2.5 gal) · 6117718 (15 gal) · 6102194 (6×64 oz)", // products[0]
    targetSummary: "200–400 ppm (broad spectrum) · 150–400 ppm (E. coli / S. aureus)", // f11
    rangeSummary: "150–400 ppm active quat (min. 1-minute contact)", // f11
    contactOrDispensing:
      "For 3rd-sink warewashing, spray-and-wipe, and mop buckets. At least a 1-minute contact time.", // f11
    cautionNote:
      "0.26–0.68 oz/gal in 400 ppm hard water (150–400 ppm) or 0.35–0.68 oz/gal in 500 ppm hard water (200–400 ppm).", // f11
    defaultReadingIndex: 3, // 200 ppm
    readings: [
      {
        id: "q-0",
        ppmLabel: "0 ppm",
        shortLabel: "0",
        swatchHex: "#D4A037",
        padHex: "#D4A037",
        padTextDark: true,
        status: "out-low",
        statusHeading: "Out of range — below 150 ppm",
        labelVerdict:
          "Below the 150–400 ppm active quat label range for Oasis™ 146 Multi-Quat Sanitizer (EPA Reg. No. 1677-198).",
        actionLine:
          "Follow the product label and call Ecolab Guam at (671) 648-5221 if you need product or dispenser support.",
      },
      {
        id: "q-100",
        ppmLabel: "100 ppm",
        shortLabel: "100",
        swatchHex: "#B59C34",
        padHex: "#B59C34",
        padTextDark: true,
        status: "out-low",
        statusHeading: "Out of range — below 150 ppm",
        labelVerdict:
          "Below the 150–400 ppm active quat label range for Oasis™ 146 Multi-Quat Sanitizer (EPA Reg. No. 1677-198).",
        actionLine:
          "Follow the product label and call Ecolab Guam at (671) 648-5221 for proportioner or product support.",
      },
      {
        id: "q-150",
        ppmLabel: "150 ppm",
        shortLabel: "150",
        swatchHex: "#879B46",
        padHex: "#879B46",
        padTextDark: true,
        status: "in-narrow",
        statusHeading: "In 150–400 ppm range (E. coli & S. aureus)",
        labelVerdict:
          "Within the 150–400 ppm active quat label range (0.26–0.68 oz/gal in 400 ppm hard water) for E. coli and S. aureus on food-contact surfaces, and below the 200–400 ppm range for broader foodborne pathogens. Minimum 1-minute contact time. EPA Reg. No. 1677-198.",
        actionLine:
          "Check the product label and your health inspector's rules for your required concentration.",
      },
      {
        id: "q-200",
        ppmLabel: "200 ppm",
        shortLabel: "200",
        swatchHex: "#4E8E5A",
        padHex: "#4E8E5A",
        padTextDark: false,
        status: "target",
        statusHeading: "In 200–400 ppm label range",
        labelVerdict:
          "Within the 200–400 ppm active quat label range (0.35–0.68 oz/gal in 500 ppm hard water) for broader foodborne pathogens, and within 150–400 ppm for E. coli and S. aureus. Minimum 1-minute contact time. EPA Reg. No. 1677-198.",
        actionLine:
          "Concentrated no-rinse quaternary ammonium sanitizer for 3rd-sink warewashing, spray-and-wipe, and mop buckets.",
      },
      {
        id: "q-300",
        ppmLabel: "300 ppm",
        shortLabel: "300",
        swatchHex: "#247664",
        padHex: "#247664",
        padTextDark: false,
        status: "target",
        statusHeading: "In 200–400 ppm label range",
        labelVerdict:
          "Within the 200–400 ppm active quat label range (0.35–0.68 oz/gal in 500 ppm hard water) for broader foodborne pathogens, and within 150–400 ppm for E. coli and S. aureus. Minimum 1-minute contact time. EPA Reg. No. 1677-198.",
        actionLine:
          "Concentrated no-rinse quaternary ammonium sanitizer for 3rd-sink warewashing, spray-and-wipe, and mop buckets.",
      },
      {
        id: "q-400",
        ppmLabel: "400 ppm",
        shortLabel: "400",
        swatchHex: "#155A57",
        padHex: "#155A57",
        padTextDark: false,
        status: "in-range",
        statusHeading: "At the 400 ppm label upper limit",
        labelVerdict:
          "At the 400 ppm active quat upper limit on the Oasis™ 146 Multi-Quat Sanitizer label (EPA Reg. No. 1677-198). Minimum 1-minute contact time.",
        actionLine:
          "Do not exceed the 400 ppm upper limit on the label. Check the product label and your health inspector's rules.",
      },
      {
        id: "q-over",
        ppmLabel: "Above 400 ppm",
        shortLabel: ">400",
        swatchHex: "#0D3B46",
        padHex: "#0D3B46",
        padTextDark: false,
        status: "out-high",
        statusHeading: "Out of range — above 400 ppm",
        labelVerdict:
          "Above the 400 ppm active quat upper limit on the Oasis™ 146 Multi-Quat Sanitizer label (EPA Reg. No. 1677-198).",
        actionLine:
          "Follow the product label and contact Ecolab Guam at (671) 648-5221 for proportioner service.",
      },
    ],
  },
};

export const PADS: PadStation[] = [
  {
    id: "dish-machine",
    code: "01",
    label: "Dish machine",
    shortLabel: "Dish",
    color: "#006BD3",
    tint: "#EAF3FC",
    summary:
      "Ecolab's Machine Warewashing and Dishmachine Leasing programs cover SMARTPOWER™ solid and liquid chemistry, low-temp chlorine sanitizers, on-site staff training, and commercial single-rack, double-rack, conveyor, and undercounter machines.",
    localStatus: "Ecolab U.S. program — confirm Guam stock, leasing, and technician coverage with Harmon.",
    featuredPrograms: [
      "Low Temp Dishmachine Sanitizer (EPA Reg. No. 1677-52-541)",
      "Ultra San™ Low-Temp Liquid Sanitizer & Destainer (Code 6113961)",
      "SMARTPOWER™ solid & liquid platform",
      "Single-rack, double-rack, conveyor & undercounter dishmachines",
    ],
    factIds: ["f8", "f9", "f10"],
  },
  {
    id: "sinks-surfaces",
    code: "02",
    label: "Sinks & surfaces",
    shortLabel: "Sinks",
    color: "#C81E2B",
    tint: "#FDEEEF",
    summary:
      "Manual warewashing, 3rd-sink quat sanitizing, 2-in-1 surface cleaners and sanitizers, degreasers, stainless polish, delimers, and dry or wet wipe systems for prep counters and kitchen stations.",
    localStatus: "Ecolab U.S. program — confirm local Harmon inventory and pack sizes.",
    featuredPrograms: [
      "Oasis™ 146 Multi-Quat Sanitizer (EPA Reg. No. 1677-198)",
      "Sink & Surface Cleaner Sanitizer (EPA Reg. No. 1677-260)",
      "Pantastic, Lime-A-Way, Dip-It XP, Solid Silver Power, Scout",
      "Orange Force (Oasis™ 137) & Stainless Steel Cleaner and Polish",
    ],
    factIds: ["f8", "f11", "f14"],
  },
  {
    id: "bar",
    code: "03",
    label: "Bar",
    shortLabel: "Bar",
    color: "#1B7A72",
    tint: "#E8F6F4",
    summary:
      "Ecolab's Manual Bar program covers bar glass detergents, water filtration, multi-surface cleaners, Sink & Surface Cleaner Sanitizer (EPA Reg. No. 1677-260), and interlocking bar mats.",
    localStatus: "Ecolab U.S. program — confirm pick codes and Guam delivery with Harmon.",
    featuredPrograms: [
      "Liquid Bar Glass Detergent (Pick 6102322)",
      "Interlocking Bar Mat & Bar Mat Strips (Pick 92972082 / 92972074)",
      "Sink & Surface Cleaner Sanitizer (EPA Reg. No. 1677-260)",
      "Water Quality Management / Filtration",
    ],
    factIds: ["f8", "f14"],
  },
  {
    id: "laundry",
    code: "04",
    label: "Laundry",
    shortLabel: "Laundry",
    color: "#3A4F7A",
    tint: "#EDF1F8",
    summary:
      "Ecolab's On-Premise Laundry (OPL) program pairs commercial detergents and dispensing equipment to help hotels and healthcare properties manage water, energy, and total laundry cost.",
    localStatus: "Ecolab U.S. program — confirm Guam stocking and dispensing equipment with Harmon.",
    featuredPrograms: [
      "Aquanomic™ 2.0 Low-Temp Laundry (solid & liquid)",
      "Aquanomic™ BioCare Solid Laundry",
      "StainBlaster™ Stain Management (incl. sunscreen stain remover)",
    ],
    factIds: ["f12"],
  },
  {
    id: "hands",
    code: "05",
    label: "Hands",
    shortLabel: "Hands",
    color: "#3F704D",
    tint: "#ECF4EE",
    summary:
      "Hand Hygiene is part of Ecolab's U.S. Foodservice Program; Government of Guam records (March 2020) also document Guam Police Department purchase order P206A03001 for Ecolab Gentle Hand Sanitizer and Touch-Free hand sanitizer dispensers.",
    localStatus: "Ask Harmon for current Guam hand-hygiene stock and dispenser options.",
    featuredPrograms: [
      "Ecolab Gentle Hand Sanitizer",
      "Touch-Free Hand Sanitizer Dispensers",
      "Foodservice Hand Hygiene program",
    ],
    factIds: ["f6", "f8"],
  },
  {
    id: "pests",
    code: "06",
    label: "Pests",
    shortLabel: "Pests",
    color: "#B57A1A",
    tint: "#FBF4E6",
    summary:
      "Parent Ecolab documents commercial Pest Elimination programs (FoodProtect, HotelProtect, Ecolab Pest Intelligence) for cockroaches, rodents, large and small flies, bed bugs, ants, and termites, backed by Service Specialists and 140+ pest-technology patents.",
    localStatus:
      "Not confirmed as locally staffed on Guam — ask Harmon (671) 648-5221 whether Pest Elimination operates locally.",
    featuredPrograms: [
      "FoodProtect & HotelProtect commercial programs",
      "Ecolab Pest Intelligence",
      "Staff training on pest detection and prevention",
    ],
    factIds: ["f8", "f13"],
  },
];

export const PROGRAMS: ProgramItem[] = [
  {
    id: "low-temp-dishmachine-sanitizer",
    pad: "dish-machine",
    name: "Low Temp Dishmachine Sanitizer",
    category: "Machine Warewashing Sanitizer (Chlorine, 50–200 ppm, target 100 ppm)",
    packOrScope: "Product No. 8000016 · 5 US gal (18.9 L)",
    epaRegNo: "EPA Reg. No. 1677-52-541",
    labelNote:
      "8.4% sodium hypochlorite. Inject into final rinse at 100 ppm available chlorine; do not fall below 50 ppm or exceed 200 ppm. Automatic dispensing systems only. Do not use on silver or silverplate.",
    availabilityNote: "Ask Harmon to confirm Guam stock",
    factRef: "f10 / products[1]",
  },
  {
    id: "ultra-san",
    pad: "dish-machine",
    name: "Ultra San™ Low-Temp Liquid Sanitizer & Destainer",
    category: "Machine Warewashing Sanitizer (Low-Temp)",
    packOrScope: "Code 6113961 · 5 gal",
    availabilityNote: "Ask Harmon to confirm Guam stock",
    factRef: "products[2]",
  },
  {
    id: "smartpower-warewashing",
    pad: "dish-machine",
    name: "SMARTPOWER™ Machine Warewashing Program",
    category: "Machine Warewashing Program",
    packOrScope: "Solid & liquid chemistry · Detergents, presoaks, rinse additives, solid sanitizers",
    labelNote: "Paired with on-site staff training and materials in Ecolab's Machine Warewashing program.",
    availabilityNote: "Ecolab U.S. program — confirm Guam coverage with Harmon",
    factRef: "f9 / products[10]",
  },
  {
    id: "solid-power-xl",
    pad: "dish-machine",
    name: "Solid Power™ XL & Solid Brilliance Machine Warewashing Chemistry",
    category: "Solid Dishmachine Products",
    packOrScope: "Solid detergent & rinse additive program",
    availabilityNote: "Ecolab U.S. program — confirm Guam stock with Harmon",
    factRef: "products[11]",
  },
  {
    id: "commercial-dishmachines",
    pad: "dish-machine",
    name: "Commercial Single-Rack, Double-Rack, Conveyor & Undercounter Dishmachines",
    category: "Dishmachine Leasing & Equipment",
    packOrScope: "Low-temp and high-temp models: ELT, EHT, ES-2000/HT, ES-4000, SMARTPOWER TSC, Omega 5, U-HT/U-LT, EC-LW",
    labelNote: "Parent Ecolab U.S. Dishmachine Leasing program is backed by 24/7/365 service (1-800-352-5326).",
    availabilityNote: "Confirm Guam leasing models and local service with Harmon",
    factRef: "f8, f9 / products[12]",
  },
  {
    id: "oasis-146",
    pad: "sinks-surfaces",
    name: "Oasis™ 146 Multi-Quat Sanitizer",
    category: "Food-Contact & 3rd-Sink Sanitizer (Quat, 150–400 ppm)",
    packOrScope: "Pick 6117781: 4×1 gal (or 1 gal) · 6100536: 1×2.5 gal · 6117718: 15 gal · 6102194: 6×64 oz / 2×64 oz",
    epaRegNo: "EPA Reg. No. 1677-198",
    labelNote:
      "Concentrated no-rinse quat for 3rd-sink warewashing, spray-and-wipe, and mop buckets. 150–400 ppm (0.26–0.68 oz/gal in 400 ppm hard water) for E. coli & S. aureus; 200–400 ppm (0.35–0.68 oz/gal in 500 ppm hard water) for broader foodborne pathogens. Minimum 1-minute contact time.",
    availabilityNote: "Ask Harmon to confirm Guam stock",
    factRef: "f11 / products[0]",
  },
  {
    id: "sink-surface-cleaner-sanitizer",
    pad: "sinks-surfaces",
    name: "Sink & Surface Cleaner Sanitizer",
    category: "2-in-1 Food-Contact Surface Cleaner & Sanitizer",
    packOrScope: "Pick 6102048: 2×2 L · Pick 6102047: 4×1 gal · Pick 6102046: 1×2.5 gal",
    epaRegNo: "EPA Reg. No. 1677-260",
    labelNote: "Documented across Ecolab's Manual Warewashing and Manual Bar programs.",
    availabilityNote: "Ask Harmon to confirm Guam stock",
    factRef: "f14 / products[3]",
  },
  {
    id: "manual-warewashing-chemistry",
    pad: "sinks-surfaces",
    name: "Manual Warewashing Chemistry (Pantastic, Lime-A-Way / Solid Lime-A-Way, Dip-It XP, Solid Silver Power, Scout)",
    category: "Manual Warewashing",
    packOrScope: "Detergents, presoaks, delimers",
    availabilityNote: "Ecolab U.S. program — confirm Guam stock with Harmon",
    factRef: "f14 / products[13]",
  },
  {
    id: "orange-force",
    pad: "sinks-surfaces",
    name: "Orange Force (Oasis™ 137) Multi-Surface Degreaser",
    category: "Multi-Surface Cleaning",
    packOrScope: "Pick 6100463: 6×32 oz · Pick 6114559: 1×2.5 gal",
    availabilityNote: "Ask Harmon to confirm Guam stock",
    factRef: "products[5]",
  },
  {
    id: "stainless-steel-cleaner",
    pad: "sinks-surfaces",
    name: "Stainless Steel Cleaner and Polish",
    category: "Multi-Surface Cleaning",
    packOrScope: "Pick 6100467: 12×17 oz",
    availabilityNote: "Ask Harmon to confirm Guam stock",
    factRef: "products[6]",
  },
  {
    id: "disposable-dry-wipe",
    pad: "sinks-surfaces",
    name: "Disposable Dry Wipe Cleaning System",
    category: "Sanitizing Wipes & Towels",
    packOrScope: "Pick 6102274: 12 rolls of 56 ct wipes · Pick 6102047: 6 empty canisters",
    availabilityNote: "Ask Harmon to confirm Guam stock",
    factRef: "products[7]",
  },
  {
    id: "wet-wipe-blue-towel",
    pad: "sinks-surfaces",
    name: "Wet Wipe Blue Towel",
    category: "Sanitizing Wipes & Towels",
    packOrScope: "Pick 6111-01-00: 150 per pack",
    availabilityNote: "Ask Harmon to confirm Guam stock",
    factRef: "products[8]",
  },
  {
    id: "liquid-bar-glass-detergent",
    pad: "bar",
    name: "Liquid Bar Glass Detergent",
    category: "Manual Bar Warewashing",
    packOrScope: "Pick 6102322: 2×64 oz",
    availabilityNote: "Ask Harmon to confirm Guam stock",
    factRef: "f14 / products[4]",
  },
  {
    id: "interlocking-bar-mat",
    pad: "bar",
    name: "Interlocking Bar Mat & Bar Mat Strips",
    category: "Bar & Dishroom Tools",
    packOrScope: "Pick 92972082: 12\" × 12\" mat · Pick 92972074: 3.5\" × 12\" strip",
    availabilityNote: "Ask Harmon to confirm Guam stock",
    factRef: "products[9]",
  },
  {
    id: "aquanomic-opl",
    pad: "laundry",
    name: "Aquanomic™ 2.0 Low-Temp Laundry & Aquanomic™ BioCare Solid Laundry Programs (plus StainBlaster™ Stain Management)",
    category: "On-Premise Laundry (OPL)",
    packOrScope: "Solid & liquid detergents, breaks, sours, softeners, sanitizers, stain reclaim (incl. sunscreen stain remover)",
    labelNote: "Pairs commercial laundry detergents and dispensing equipment to help manage water, energy, and total laundry cost.",
    availabilityNote: "Ecolab U.S. program — confirm Guam stocking with Harmon",
    factRef: "f12 / products[14]",
  },
  {
    id: "gentle-hand-sanitizer",
    pad: "hands",
    name: "Ecolab Gentle Hand Sanitizer & Touch-Free Hand Sanitizer Dispensers",
    category: "Hand Hygiene",
    packOrScope: "Documented on GovGuam PO P206A03001 (Guam Police Department, March 20, 2020)",
    availabilityNote: "Ask Harmon for current Guam availability",
    factRef: "f6 / products[16]",
  },
  {
    id: "pest-elimination",
    pad: "pests",
    name: "Ecolab Pest Elimination Commercial Programs (FoodProtect, HotelProtect, Ecolab Pest Intelligence)",
    category: "Pest Elimination",
    packOrScope: "Cockroaches, rodents, large & small flies, bed bugs, ants, termites, exclusion",
    labelNote: "Parent Ecolab U.S. program backed by Service Specialists, staff training, and 140+ pest-technology patents.",
    availabilityNote: "Local Guam Pest Elimination crew is NOT confirmed online — ask Harmon (671) 648-5221",
    factRef: "f13 / products[15]",
  },
];

export const FOODSERVICE_SCOPE = [
  "Warewashing",
  "Dishmachine Leasing (24/7/365 U.S. service)",
  "Hand Hygiene",
  "Water Quality Management / Filtration",
  "Kitchen Hygiene",
  "Front of the House",
  "Floor Care",
  "Restroom",
  "EcoSure training",
  "Equipment Care",
  "Pest Elimination",
]; // f8

export const OASIS_146_BROAD_PATHOGENS = [
  "Escherichia coli",
  "Staphylococcus aureus",
  "Campylobacter jejuni",
  "Escherichia coli O157:H7",
  "Klebsiella pneumoniae",
  "Listeria monocytogenes",
  "Salmonella choleraesuis",
  "Shigella sonnei",
  "Yersinia enterocolitica",
  "Enterobacter sakazakii",
]; // f11

export const PUBLIC_GUAM_RECORDS = [
  {
    label: "Corporate filing",
    detail:
      "Ecolab (Guam) LLC is a wholly owned subsidiary of Ecolab Inc., incorporated in Guam and listed in Ecolab Inc.'s SEC Form 10-K filings from at least 2009 through FY2025 (filed February 23, 2026).",
    factId: "f1",
  },
  {
    label: "Guam branch address",
    detail:
      "Published on Ecolab's Guam location page as 193 Rojas Street, Harmon Industrial Park, with mailing address P.O. Box 9183, Tamuning, Guam 96931.",
    factId: "f2",
  },
  {
    label: "Hospitality trade listing",
    detail:
      "Listed under Janitorial in the Guam Hotel & Restaurant Association (GHRA) Buyers Guide with P.O. Box 9183, Tamuning, Tel 671-648-5221, and Fax 671-648-5220.",
    factId: "f4",
  },
  {
    label: "Government of Guam supply",
    detail:
      "Government of Guam emergency procurement records (2020 BBMR report) document Guam Police Department purchase order P206A03001 (March 20, 2020) for Ecolab Gentle Hand Sanitizer and Touch-Free hand sanitizer dispensers.",
    factId: "f6",
  },
] as const;

export const CONFIRM_WITH_HARMON = [
  "Which chemicals, pick codes, and dishmachine models are stocked at 193 Rojas Street versus ordered from off-island.",
  "Current Harmon branch office hours and warehouse will-call rules (not published on ecolab.com).",
  "Local Guam technician dispatch hours compared with Ecolab's 24/7/365 U.S. line (1-800-352-5326).",
  "Whether Ecolab Pest Elimination operates a locally licensed Guam crew.",
] as const;
