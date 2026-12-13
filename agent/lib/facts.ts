// Company facts for the (fictional) seller. Single source of truth for what
// drafts may claim. A draft that states a capability, certificate, capacity
// or lead time not in here is blocked by the groundedness guard.

export const SELLER = {
  name: "Kathiawar Precision Castings Pvt. Ltd.",
  short: "KPC",
  city: "Rajkot",
  address: "Plot 41, GIDC Metoda, Rajkot 360021, Gujarat",
  website: "kpcastings.example",
  salesHead: "Neha Bansal",
  team: ["Neha Bansal", "Anil Patel", "Deepak Iyer", "Ravi Solanki"],
  certifications: ["ISO 9001:2015 (quality management)"],
  // Not certified: do not claim IATF 16949, AS9100, PED, ISO 14001.
  capacity: {
    investmentCastingTonnesPerMonth: 60,
    cncMachiningCentres: 14,
    maxCastingWeightKg: 45,
    minCastingWeightKg: 0.05,
  },
  processes: ["lost-wax investment casting", "CNC turning", "VMC/HMC machining", "heat treatment (outsourced, certified)", "dynamic balancing of impellers"],
  materials: {
    stainless: ["SS304 / CF8", "SS316 / CF8M", "SS410 / CA15", "duplex 2205 / CD4MCu"],
    carbonAlloy: ["WCB", "LCC", "EN8", "EN19", "EN24", "20MnCr5"],
    euEquivalents: { "CF8M": "EN 1.4408 (GX5CrNiMo19-11-2)", "CF8": "EN 1.4308", "WCB": "EN 1.0619 (GP240GH)", "EN8": "C40 / 1.0511" },
  },
  products: [
    { key: "impeller", label: "closed/semi-open pump impellers", process: "investment casting + machining + balancing", priceInrPerKg: [380, 650], typicalKg: [0.4, 6] },
    { key: "pump_casing", label: "pump casings and diffusers", process: "investment casting + machining", priceInrPerKg: [320, 550], typicalKg: [1, 20] },
    { key: "valve_body", label: "valve bodies, discs and bonnets", process: "investment casting + machining", priceInrPerKg: [300, 520], typicalKg: [0.5, 30] },
    { key: "shaft", label: "precision machined shafts", process: "CNC turning + grinding from bar", priceInrPerPiece: [450, 2500] },
    { key: "flange", label: "flanges and couplings", process: "machining", priceInrPerPiece: [150, 1800] },
    { key: "tractor_part", label: "agricultural / tractor castings (linkage, PTO, hydraulic lift parts)", process: "investment casting + machining", priceInrPerKg: [220, 380], typicalKg: [0.3, 8] },
    { key: "auto_part", label: "automotive brackets and levers", process: "investment casting", priceInrPerKg: [240, 420], typicalKg: [0.1, 3] },
  ],
  leadTimes: { sampleDays: [15, 25], productionWeeks: [4, 6] },
  exportExperience: "Shipments to UAE and Kenya; EU export documentation (EUR.1 not applicable, CoO, mill TCs EN 10204 3.1) supported",
  incoterms: ["EXW Rajkot", "FOB Mundra/Pipavav", "CIF EU port on request"],
  plantVisit: "Plant visits welcome Mon–Sat; nearest airport Rajkot (HSR) / Ahmedabad",
} as const;

export const CAPABILITY_KEYWORDS: Record<string, string[]> = {
  impeller: ["impeller", "impellor", "vane", "pump wheel"],
  pump_casing: ["casing", "volute", "diffuser", "pump body"],
  valve_body: ["valve", "bonnet", "disc", "ball valve", "gate valve"],
  shaft: ["shaft", "spindle", "axle", "pin"],
  flange: ["flange", "coupling", "hub"],
  tractor_part: ["tractor", "agri", "linkage", "pto", "hydraulic lift", "implement"],
  auto_part: ["bracket", "lever", "auto", "automotive"],
};

export const NOT_OUR_CAPABILITY = ["forging", "sheet metal", "die casting", "aluminium die", "plastic", "rubber", "pcb", "electronics", "sand casting > 50 kg", "fabrication"];
