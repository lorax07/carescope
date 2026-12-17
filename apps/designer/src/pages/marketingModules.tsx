import type { ReactNode } from "react";
import { ModuleGlyph } from "../sequenceModules";

export type MarketingModule = {
  slug: string;
  title: string;
  detail: string;
  tone: string;
  icon: ReactNode;
  headline: string;
  lede: string;
  photo: string;
  problemTitle: string;
  problem: string;
  solutionTitle: string;
  solution: string;
  points: string[];
  appPath: string;
};

export const MARKETING_MODULES: MarketingModule[] = [
  {
    slug: "operations",
    title: "Sequence Operations",
    detail: "The core LIMS for the laboratory queue",
    tone: "blue",
    appPath: "/app",
    headline: "The laboratory queue from receive to release",
    lede: "A sample is received, tested, reviewed, and released as one record. Open work, holds, and review stay visible for the shift.",
    photo: "/modules/operations.png",
    problemTitle: "The queue lives in too many places",
    problem:
      "A sample’s status is a spreadsheet row, an inbox, and a conversation at the bench. STAT and routine work look alike until someone notices. Turnaround is counted after the shift, when the work has already stalled.",
    solutionTitle: "One operations queue, from receive to release",
    solution:
      "Sequence Operations is the laboratory queue. A sample is received, tested, reviewed, and released as one record. The overview shows what is open, what is on hold, and what is waiting on review, by site.",
    points: [
      "Home, Testing, Review, and Release are stages of the same accession",
      "Priority, site, and hold stay on the work",
      "The shift view shows open work and what is stuck",
    ],
    icon: <ModuleGlyph slug="operations" />,
  },
  {
    slug: "instruments",
    title: "Sequence Instruments",
    detail: "Instrument connectivity, with status and the live sequence",
    tone: "green",
    appPath: "/app/instruments",
    headline: "Every instrument, its sequence, and its place",
    lede: "Add an instrument by name, model, interface, and place. The list shows a running sequence or an idle instrument.",
    photo: "/modules/instruments.png",
    problemTitle: "A new instrument waits on someone else",
    problem:
      "Connecting an instrument usually means waiting on a vendor interface and a programmer. Until that lands, status stays on the bench. Nobody can see whether a sequence is running without walking over.",
    solutionTitle: "The connection, the status, and the sequence in one list",
    solution:
      "Sequence Instruments keeps each instrument’s identity, interface, and place together. The list shows whether a sequence is running or the instrument is idle. Open the record beside the list and return to the bench when you want.",
    points: [
      "Add an instrument by name, model, interface, and place",
      "The list shows a running sequence or an idle instrument",
      "The instrument record can sit beside the list",
    ],
    icon: <ModuleGlyph slug="instruments" />,
  },
  {
    slug: "compliance",
    title: "Sequence Compliance",
    detail: "Quality and compliance for regulated laboratories",
    tone: "blue",
    appPath: "/app/quality",
    headline: "Quality recorded as the laboratory does the work",
    lede: "Deviations, CAPA, change control, and controlled documents stay with the audit trail. A signature is bound to the section it approves.",
    photo: "/modules/compliance.png",
    problemTitle: "The inspection file is rebuilt at the end",
    problem:
      "Deviations, signatures, and the audit trail are assembled when an inspection is already on the calendar. CAPA, change control, and controlled documents sit in separate binders, and a signature is a scan of a page.",
    solutionTitle: "Quality work recorded as it happens",
    solution:
      "Sequence Compliance keeps deviations, CAPA, change control, controlled documents, and the audit trail in one module. A signature is bound to the section it approves, so the file is the work itself.",
    points: [
      "Deviations move through report, containment, investigation, and disposition",
      "CAPA and change control keep their stages next to the documents they affect",
      "The audit trail is the record of those actions",
    ],
    icon: <ModuleGlyph slug="compliance" />,
  },
  {
    slug: "client",
    title: "Sequence CRM",
    detail: "A state-of-the-art CRM, tailor-made for the healthcare industry",
    tone: "violet",
    appPath: "/app/connectivity",
    headline: "The account and the laboratory work on one record",
    lede: "Contacts, agreements, pipeline, and issues sit with the accessions under that name. It is the same account Sequence Revenue uses.",
    photo: "/modules/client.png",
    problemTitle: "The account and the lab work are different systems",
    problem:
      "The account, the agreement, and the laboratory work live apart. A client call starts with three searches, and the person on the phone cannot see the accessions already in the lab.",
    solutionTitle: "One client record for the account and the work",
    solution:
      "Sequence CRM holds contacts, agreements, pipeline, issues, and the laboratory work under that name. It is the same account table Sequence Revenue and the sample pages use.",
    points: [
      "Work queues show which clients need a person today",
      "Health is explained from holds, denials, issues, and overdue tasks",
      "Accessions and claims stay on their own records",
    ],
    icon: <ModuleGlyph slug="client" />,
  },
  {
    slug: "revenue",
    title: "Sequence Revenue",
    detail: "Laboratory RCM, from charge capture through payment",
    tone: "amber",
    appPath: "/app/billing",
    headline: "Revenue that starts with the accession, not after it",
    lede: "Charge capture, claims, payments, denials, and accounts receivable stay on the account and the laboratory work.",
    photo: "/modules/revenue.png",
    problemTitle: "Billing starts after the science is finished",
    problem:
      "Charges are late, incomplete, or held for a code the bench cannot see. A denial shows up in a system the laboratory does not open, long after the result was released.",
    solutionTitle: "Revenue follows the account and the accession",
    solution:
      "Sequence Revenue uses the same account and the work already in the laboratory. Charge capture, claims, work queues, payments, denials, and A/R sit on the accession.",
    points: [
      "Work queues show what needs a person, not a dump of the ledger",
      "Claims keep workflow, financial status, and record status separate",
      "Denials, aging A/R, and payments drill into the same charge",
    ],
    icon: <ModuleGlyph slug="revenue" />,
  },
  {
    slug: "insights",
    title: "Sequence Insights",
    detail: "Operational intelligence, answered from your own laboratory text",
    tone: "cyan",
    appPath: "/app/insights",
    headline: "The operating picture, answered from your own text",
    lede: "Accounts, open work, revenue, and pipeline sit on one page. The chat answers from that briefing and does not invent a figure.",
    photo: "/modules/insights.png",
    problemTitle: "The number waits on the person who knows where it lives",
    problem:
      "A question about revenue, open work, or an account becomes a report request. Leaders wait on someone who knows which system holds the figure.",
    solutionTitle: "The operating picture, and a chat that stays inside it",
    solution:
      "Sequence Insights puts accounts, laboratory work, revenue, and pipeline on one page. The chat answers from that briefing. It does not invent a figure that is not in the text.",
    points: [
      "Accounts, open work, revenue, and pipeline are on one page",
      "The briefing is text the laboratory can read and replace",
      "The chat answers only from that text",
    ],
    icon: <ModuleGlyph slug="insights" />,
  },
];

export type AppModuleCard = {
  slug: string;
  title: string;
  detail: string;
  tone: string;
  href: string;
  icon: ReactNode;
};

export const EXTRA_APP_MODULES: AppModuleCard[] = [
  {
    slug: "reports",
    title: "Report Studio",
    detail: "Design a report, send it, and keep what went out.",
    tone: "reports",
    href: "/app/reports",
    icon: <ModuleGlyph slug="reports" />,
  },
  {
    slug: "connect",
    title: "Sequence Connect",
    detail: "What happened to every message, and what still needs a person.",
    tone: "connect",
    href: "/app/connect",
    icon: (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M8 11h6M18 21h6M14 11l4 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="8" cy="11" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="14" cy="11" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="18" cy="21" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="24" cy="21" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    slug: "murmur",
    title: "Murmur",
    detail: "Move a laboratory database onto Sequence, one table at a time.",
    tone: "murmur",
    href: "/app/migration",
    icon: (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <ellipse cx="11" cy="10" rx="5" ry="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M6 10v5c0 1.2 2.2 2.2 5 2.2s5-1 5-2.2v-5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M6 15v4.5c0 1.2 2.2 2.2 5 2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M18 17h8M22 13l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    slug: "design",
    title: "Workflow Designer",
    detail: "No-code workflows for receive, testing, review, and release.",
    tone: "design",
    href: "/app/design",
    icon: (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect x="5" y="7" width="8" height="6" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <rect x="19" y="7" width="8" height="6" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <rect x="12" y="19" width="8" height="6" rx="1.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M13 10h6M16 13v6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    slug: "resources",
    title: "Lab Resources",
    detail: "Sites, storage, lots, and the references a laboratory uses.",
    tone: "resources",
    href: "/app/resources",
    icon: (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M7 12.5h18M7 19.5h18M7 8h18v16H7V8Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export function allModuleCards(): AppModuleCard[] {
  return [
    ...MARKETING_MODULES.map((module) => ({
      slug: module.slug,
      title: module.title,
      detail: module.detail,
      tone: module.tone,
      href: `/modules/${module.slug}`,
      icon: module.icon,
    })),
    ...EXTRA_APP_MODULES,
  ];
}

export function moduleBySlug(slug: string | undefined): MarketingModule | undefined {
  return MARKETING_MODULES.find((item) => item.slug === slug);
}

export type ModuleStory = {
  covers: string[];
  driveLead: string;
  driveAccent: string;
  benefits: { title: string; body: string }[];
  resultsLead: string;
  resultsAccent: string;
  resultsKicker: string;
  resultsHeading: string;
  results: string[];
  pathRoot: string;
  pathSteps: string[];
  seeTitle: string;
  see: { title: string; body: string }[];
};

export const MODULE_STORIES: Record<string, ModuleStory> = {
  operations: {
    covers: ["Receive", "Testing", "Review", "Release", "Holds", "Sites"],
    driveLead: "Operations that",
    driveAccent: "keeps the shift moving",
    benefits: [
      {
        title: "One accession",
        body: "Home, Testing, Review, and Release are stages of the same record.",
      },
      {
        title: "Priority stays on the work",
        body: "STAT, site, and a hold travel with the sample, not in a side note.",
      },
      {
        title: "The shift can see what is stuck",
        body: "Open work and holds are visible by site before the day ends.",
      },
    ],
    resultsLead: "How the bench runs",
    resultsAccent: "with Operations",
    resultsKicker: "The queue",
    resultsHeading: "Status is the accession, not a side system",
    results: [
      "A spreadsheet row, an inbox, and a bench conversation become one record",
      "STAT and routine work are distinct while the sample is still open",
      "Turnaround is visible during the shift, not after it",
    ],
    pathRoot: "Accession",
    pathSteps: ["Received", "In testing", "In review", "Released"],
    seeTitle: "See the shift, the holds, and the site",
    see: [
      { title: "Open work", body: "What is still moving, by site." },
      { title: "Holds", body: "What is stopped, and why it is on the record." },
      { title: "Waiting on review", body: "What has left the bench and has not been released." },
    ],
  },
  instruments: {
    covers: ["Name", "Model", "Interface", "Place", "Sequence", "Status"],
    driveLead: "Instruments that",
    driveAccent: "show their own sequence",
    benefits: [
      {
        title: "Add it from the bench",
        body: "Name, model, interface, and place are enough to open the record.",
      },
      {
        title: "Running or idle",
        body: "The list shows a live sequence or an instrument that is waiting.",
      },
      {
        title: "The record sits beside the list",
        body: "Open it, then return to the bench when you want.",
      },
    ],
    resultsLead: "How the lab sees",
    resultsAccent: "its instruments",
    resultsKicker: "Status",
    resultsHeading: "Nobody walks over to see if a sequence is running",
    results: [
      "Identity, interface, and place stay on one record",
      "A running sequence and an idle instrument read differently in the list",
      "The record can sit beside the list",
    ],
    pathRoot: "Instrument",
    pathSteps: ["Identity", "Interface", "Place", "Sequence"],
    seeTitle: "See the sequence, the place, and the interface",
    see: [
      { title: "Running sequence", body: "Which instrument is in a sequence right now." },
      { title: "Idle", body: "Which instruments are free." },
      { title: "Place", body: "Where the instrument sits in the laboratory." },
    ],
  },
  compliance: {
    covers: ["Deviations", "CAPA", "Change control", "Documents", "Signatures", "Audit trail"],
    driveLead: "Compliance that",
    driveAccent: "is recorded as the work",
    benefits: [
      {
        title: "Deviations keep their stages",
        body: "Report, containment, investigation, and disposition stay on the event.",
      },
      {
        title: "CAPA sits next to the document",
        body: "Change control and CAPA stay with the documents they affect.",
      },
      {
        title: "The signature is bound",
        body: "It belongs to the section it approves, not a scanned page.",
      },
    ],
    resultsLead: "How quality runs",
    resultsAccent: "with Compliance",
    resultsKicker: "The file",
    resultsHeading: "The inspection file is the work itself",
    results: [
      "Deviations, CAPA, change control, and controlled documents live in one module",
      "A signature is bound to the section it approves",
      "The audit trail is the record of those actions",
    ],
    pathRoot: "Deviation",
    pathSteps: ["Report", "Containment", "Investigation", "Disposition"],
    seeTitle: "See the event, the document, and the signature",
    see: [
      { title: "Open events", body: "What is still in investigation or disposition." },
      { title: "Controlled documents", body: "Which version is effective." },
      { title: "Bound signatures", body: "Who approved which section." },
    ],
  },
  client: {
    covers: ["Accounts", "Contacts", "Agreements", "Pipeline", "Issues", "Accessions"],
    driveLead: "CRM that",
    driveAccent: "knows the laboratory work",
    benefits: [
      {
        title: "Who needs a person today",
        body: "Work queues are the accounts that need someone, not a directory.",
      },
      {
        title: "Health has a reason",
        body: "Holds, denials, issues, and overdue tasks explain it.",
      },
      {
        title: "The science stays put",
        body: "Accessions and claims remain on their own records.",
      },
    ],
    resultsLead: "How the account team runs",
    resultsAccent: "with CRM",
    resultsKicker: "The account",
    resultsHeading: "The call starts on one record",
    results: [
      "Contacts, agreements, pipeline, and issues sit with the laboratory work",
      "It is the same account Sequence Revenue uses",
      "A client call does not start with three searches",
    ],
    pathRoot: "Account",
    pathSteps: ["Contacts", "Agreements", "Pipeline", "Laboratory work"],
    seeTitle: "See who needs a person, and the work under that name",
    see: [
      { title: "Work queues", body: "Which accounts need someone today." },
      { title: "Account health", body: "Holds, denials, issues, and overdue tasks." },
      { title: "Accessions", body: "The laboratory work already under that name." },
    ],
  },
  revenue: {
    covers: ["Charges", "Claims", "Denials", "Payments", "Accounts receivable", "Accounts"],
    driveLead: "Revenue that",
    driveAccent: "starts with the accession",
    benefits: [
      {
        title: "A queue, not a ledger dump",
        body: "Work queues show what needs a person.",
      },
      {
        title: "Status stays separate",
        body: "Workflow, financial status, and record status are not the same field.",
      },
      {
        title: "One charge",
        body: "Denials, aging, and payments drill into the same charge.",
      },
    ],
    resultsLead: "How finance runs",
    resultsAccent: "with Revenue",
    resultsKicker: "The charge",
    resultsHeading: "Billing does not wait until the science is finished",
    results: [
      "Charge capture, claims, payments, denials, and accounts receivable sit on the accession",
      "The account is the same one Sequence CRM uses",
      "A denial is visible where the laboratory work lives",
    ],
    pathRoot: "Accession",
    pathSteps: ["Charge", "Claim", "Payment", "Accounts receivable"],
    seeTitle: "See the denial, the aging, and the payment",
    see: [
      { title: "Needs a person", body: "Claims and charges waiting on someone." },
      { title: "Denials", body: "What came back, on the same charge." },
      { title: "Aging", body: "Accounts receivable that has not been paid." },
    ],
  },
  insights: {
    covers: ["Accounts", "Open work", "Revenue", "Pipeline", "Briefing", "Chat"],
    driveLead: "Insights that",
    driveAccent: "answer from your own text",
    benefits: [
      {
        title: "One operating picture",
        body: "Accounts, open work, revenue, and pipeline sit on one page.",
      },
      {
        title: "A briefing you can read",
        body: "The text is the laboratory’s, and it can be replaced.",
      },
      {
        title: "No invented figure",
        body: "The chat answers only from that briefing.",
      },
    ],
    resultsLead: "How leadership runs",
    resultsAccent: "with Insights",
    resultsKicker: "The briefing",
    resultsHeading: "The number does not wait on the person who knows the system",
    results: [
      "Accounts, laboratory work, revenue, and pipeline are on one page",
      "The briefing is text the laboratory can read",
      "The chat does not add a figure that is not in that text",
    ],
    pathRoot: "Briefing",
    pathSteps: ["Accounts", "Open work", "Revenue", "Pipeline"],
    seeTitle: "See the picture the chat is allowed to use",
    see: [
      { title: "Open work", body: "What is still in the laboratory." },
      { title: "Revenue", body: "What the briefing says about money." },
      { title: "Pipeline", body: "What is in front of the laboratory." },
    ],
  },
};

export function moduleStory(slug: string): ModuleStory {
  return MODULE_STORIES[slug] ?? MODULE_STORIES.operations;
}
