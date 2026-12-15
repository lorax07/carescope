export const REGIONS = [
  { id: "eu", label: "EU" },
  { id: "us", label: "The US" },
  { id: "au", label: "Australia" },
  { id: "br", label: "Brazil" },
  { id: "uk", label: "The UK" },
  { id: "ch", label: "Switzerland" },
] as const;

export type RegionId = (typeof REGIONS)[number]["id"];

export type RegulationModule = {
  title: string;
  href: string;
  how: string;
};

export type Regulation = {
  slug: string;
  code: string;
  name: string;
  regions: readonly RegionId[];
  summary: string;
  about: string;
  meets: string;
  modules: readonly RegulationModule[];
};

export const REGULATIONS: readonly Regulation[] = [
  {
    slug: "annex-11",
    code: "EU Annex 11",
    name: "Computerized systems",
    regions: ["eu", "uk", "ch", "au"],
    summary: "Sequence records who changed a workflow and keeps the audit trail on that change in the designer.",
    about: "Annex 11 is the EU GMP expectation for computerized systems. PIC/S regions, including the UK, Switzerland, and Australia, use the same expectation: a change to the system keeps the person who made it and a trail that cannot be quietly rewritten.",
    meets: "Sequence records who changed a workflow and keeps the audit trail on that change in the designer.",
    modules: [
      { title: "Workflow Designer", href: "/app/design", how: "A workflow change keeps the person who made it and the trail on that change." },
    ],
  },
  {
    slug: "iso-17025",
    code: "ISO 17025",
    name: "Testing laboratory competence",
    regions: ["eu", "us", "au", "br", "uk", "ch"],
    summary: "Sequence keeps the method, the instrument, and the result on the testing record, and the audit trail shows who changed each one.",
    about: "ISO/IEC 17025 is the competence standard for testing and calibration laboratories. The method, the instrument, and the result have to stay on the testing record, and the laboratory has to be able to show who changed each one.",
    meets: "Sequence keeps the method, the instrument, and the result on the testing record, and the audit trail shows who changed each one.",
    modules: [
      { title: "Sequence Operations", href: "/modules/operations", how: "The method and the result stay on the testing record." },
      { title: "Sequence Instruments", href: "/modules/instruments", how: "The instrument that produced the result stays on that same record." },
    ],
  },
  {
    slug: "iso-15189",
    code: "ISO 15189",
    name: "Medical laboratories",
    regions: ["eu", "us", "au", "br", "uk", "ch"],
    summary: "Sequence Operations carries a clinical sample from receipt through review, with the site and any hold visible on that accession.",
    about: "ISO 15189 is the quality and competence standard for medical laboratories. A clinical sample is followed from receipt through review, and the site and any hold stay visible on that sample.",
    meets: "Sequence Operations carries a clinical sample from receipt through review, with the site and any hold visible on that accession.",
    modules: [
      { title: "Sequence Operations", href: "/modules/operations", how: "Receipt, testing, review, the site, and any hold stay on one accession." },
    ],
  },
  {
    slug: "ich-q7",
    code: "ICH Q7",
    name: "API good manufacturing",
    regions: ["eu", "us", "uk", "ch", "au"],
    summary: "Sequence keeps the ingredient batch, its tests, and the release decision on one record, and Sequence Compliance records a deviation beside that batch.",
    about: "ICH Q7 is the good manufacturing practice guide for active pharmaceutical ingredients. The ingredient batch, its tests, and the release decision stay together, and a deviation is recorded beside that batch.",
    meets: "Sequence keeps the ingredient batch, its tests, and the release decision on one record, and Sequence Compliance records a deviation beside that batch.",
    modules: [
      { title: "Sequence Operations", href: "/modules/operations", how: "The batch, its tests, and the release decision stay on one record." },
      { title: "Sequence Compliance", href: "/modules/compliance", how: "A deviation is recorded beside that batch." },
    ],
  },
  {
    slug: "cfr-11",
    code: "21 CFR 11",
    name: "Electronic records and signatures",
    regions: ["us"],
    summary: "Sequence binds each signature to the section it approves and keeps the audit trail on that same electronic record.",
    about: "21 CFR Part 11 is the FDA rule for electronic records and electronic signatures. A signature has to belong to the record it approves, and the audit trail has to stay on that same record.",
    meets: "Sequence binds each signature to the section it approves and keeps the audit trail on that same electronic record.",
    modules: [
      { title: "Sequence Compliance", href: "/modules/compliance", how: "The signature is bound to the section it approves." },
      { title: "Sequence Operations", href: "/modules/operations", how: "The electronic record is the accession that signature sits on." },
    ],
  },
  {
    slug: "cfr-58",
    code: "21 CFR 58",
    name: "Good Laboratory Practice",
    regions: ["us"],
    summary: "Sequence Operations keeps the study sample, the instrument that tested it, and the people who handled it on one record.",
    about: "21 CFR Part 58 is Good Laboratory Practice for nonclinical laboratory studies. The study sample, the instrument that tested it, and the people who handled it have to stay reconstructable.",
    meets: "Sequence Operations keeps the study sample, the instrument that tested it, and the people who handled it on one record.",
    modules: [
      { title: "Sequence Operations", href: "/modules/operations", how: "The study sample and the people who handled it stay on one record." },
      { title: "Sequence Instruments", href: "/modules/instruments", how: "The instrument that tested the sample stays with that record." },
    ],
  },
  {
    slug: "cfr-210",
    code: "21 CFR 210",
    name: "Drug manufacturing practice",
    regions: ["us"],
    summary: "Sequence holds the batch steps, the holds, and the laboratory controls on the accession the laboratory is already running.",
    about: "21 CFR Part 210 is current good manufacturing practice for manufacturing, processing, packing, and holding drugs. Batch steps, holds, and laboratory controls stay with the batch.",
    meets: "Sequence holds the batch steps, the holds, and the laboratory controls on the accession the laboratory is already running.",
    modules: [
      { title: "Sequence Operations", href: "/modules/operations", how: "Batch steps, holds, and laboratory controls stay on the accession." },
    ],
  },
  {
    slug: "cfr-211",
    code: "21 CFR 211",
    name: "Finished pharmaceuticals",
    regions: ["us"],
    summary: "Sequence records laboratory control, review, and release on the finished-product accession instead of a separate batch file.",
    about: "21 CFR Part 211 is current good manufacturing practice for finished pharmaceuticals. Laboratory control, review, and release are part of the batch record, not a file kept somewhere else.",
    meets: "Sequence records laboratory control, review, and release on the finished-product accession instead of a separate batch file.",
    modules: [
      { title: "Sequence Operations", href: "/modules/operations", how: "Laboratory control, review, and release stay on the finished-product accession." },
    ],
  },
  {
    slug: "cfr-820",
    code: "21 CFR 820",
    name: "Quality system regulation",
    regions: ["us"],
    summary: "Sequence Compliance keeps the device change, the deviation, and the controlled document together, with the approval on the section it covers.",
    about: "21 CFR Part 820 is the quality system regulation for medical devices. A device change, a deviation, and the controlled document stay together, and the approval covers the section it signs.",
    meets: "Sequence Compliance keeps the device change, the deviation, and the controlled document together, with the approval on the section it covers.",
    modules: [
      { title: "Sequence Compliance", href: "/modules/compliance", how: "The change, the deviation, and the controlled document stay together, with the approval on the section it covers." },
    ],
  },
  {
    slug: "clia",
    code: "CLIA",
    name: "Clinical laboratory quality",
    regions: ["us"],
    summary: "Sequence keeps the patient test, its review, and the released result on one accession.",
    about: "CLIA is the US requirement for the quality of laboratory testing on human specimens. The patient test, its review, and the released result stay together.",
    meets: "Sequence keeps the patient test, its review, and the released result on one accession.",
    modules: [
      { title: "Sequence Operations", href: "/modules/operations", how: "The patient test, its review, and the released result stay on one accession." },
    ],
  },
  {
    slug: "cap",
    code: "CAP",
    name: "Laboratory accreditation",
    regions: ["us"],
    summary: "Sequence Compliance keeps deviations, CAPA, and the audit trail in the same module the laboratory uses for the work.",
    about: "CAP accreditation is the laboratory accreditation program used by many US clinical laboratories. Deviations, CAPA, and the audit trail are part of that review.",
    meets: "Sequence Compliance keeps deviations, CAPA, and the audit trail in the same module the laboratory uses for the work.",
    modules: [
      { title: "Sequence Compliance", href: "/modules/compliance", how: "Deviations, CAPA, and the audit trail stay in the module the laboratory uses for the work." },
    ],
  },
  {
    slug: "hipaa",
    code: "HIPAA",
    name: "Protected health information",
    regions: ["us"],
    summary: "Sequence CRM keeps the account and its accessions together, so the laboratory work stays on that account rather than a separate list.",
    about: "HIPAA covers protected health information in the US. The account and the laboratory work under that name stay together, so the work is not copied into a second list.",
    meets: "Sequence CRM keeps the account and its accessions together, so the laboratory work stays on that account rather than a separate list.",
    modules: [
      { title: "Sequence CRM", href: "/modules/client", how: "The account and its accessions stay on one record." },
    ],
  },
];

export function regionById(id: string | null | undefined) {
  return REGIONS.find((region) => region.id === id);
}

export function regulationBySlug(slug: string | undefined) {
  return REGULATIONS.find((item) => item.slug === slug);
}

export function regulationsFor(region: RegionId) {
  const local = (item: Regulation) => item.regions.length === 1 && item.regions[0] === region;
  return REGULATIONS.filter((item) => item.regions.includes(region))
    .slice()
    .sort((a, b) => Number(local(b)) - Number(local(a)));
}

export function regulationHref(slug: string, region: RegionId) {
  return `/regulatory/${slug}?region=${region}`;
}
