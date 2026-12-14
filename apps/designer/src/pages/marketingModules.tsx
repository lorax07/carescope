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

export function moduleBySlug(slug: string | undefined): MarketingModule | undefined {
  return MARKETING_MODULES.find((item) => item.slug === slug);
}
