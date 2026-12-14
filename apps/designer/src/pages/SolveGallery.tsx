import { useState } from "react";

type SolveVisual =
  | { kind: "menu"; rows: readonly string[]; marked: readonly number[] }
  | { kind: "page"; before: string; highlight: string; after: string }
  | { kind: "still"; src: string; kicker: string; caption: string }
  | { kind: "brief"; source: string; overview: string; insights: readonly string[] };

type SolveCard = {
  title: string;
  body: string;
  visual: SolveVisual;
};

type SolveTab = {
  id: string;
  label: string;
  cards: readonly SolveCard[];
};

const SOLVE_TABS: readonly SolveTab[] = [
  {
    id: "changes",
    label: "Changes",
    cards: [
      {
        title: "Change cost by lab size",
        body: "A small lab, a medium lab, and a major lab with several sites each have a range for the change.",
        visual: {
          kind: "menu",
          rows: ["Small lab change", "Medium lab change", "Major lab, several sites", "Instrument interface"],
          marked: [0, 2],
        },
      },
      {
        title: "A change without a new project",
        body: "The laboratory builds the change in Sequence, so the work can land in weeks.",
        visual: {
          kind: "page",
          before: "Traditional LIMS changes turn into large, time consuming projects with multiple teams and a high cost. ",
          highlight: "Sequence lets a laboratory build a meaningful change at a lower cost",
          after: ", because the change does not start as a new integration program.",
        },
      },
      {
        title: "See the change in the queue",
        body: "The accession the team already opens is the place the updated workflow appears.",
        visual: {
          kind: "still",
          src: "/hero-software-queue.png",
          kicker: "Sequence",
          caption: "Change in weeks",
        },
      },
      {
        title: "Cost stays with the change",
        body: "The estimate follows the size of the laboratory and the size of the change.",
        visual: {
          kind: "brief",
          source: "Sequence",
          overview: "A laboratory change is a configuration of the workflow the team already runs.",
          insights: ["Small labs stay in a lower range.", "A major lab with several sites still avoids a full system replacement."],
        },
      },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    cards: [
      {
        title: "One path for the sample",
        body: "Receipt, testing, review, and release stay on the same record.",
        visual: { kind: "menu", rows: ["Received", "Testing", "Review", "Released"], marked: [0, 2] },
      },
      {
        title: "The bench and the record agree",
        body: "Priority, holds, and location are visible with the sample.",
        visual: {
          kind: "page",
          before: "Sample status often lives in spreadsheets, inboxes, and at the bench. In Sequence, ",
          highlight: "samples move through one workflow",
          after: ", so the queue is the work.",
        },
      },
      {
        title: "The accession is the screen",
        body: "The team opens the sample instead of assembling status from several places.",
        visual: { kind: "still", src: "/hero-software-record.png", kicker: "Accession", caption: "SCP-20491" },
      },
      {
        title: "Review from the workflow",
        body: "Release evidence is on the sample when the result is ready.",
        visual: {
          kind: "brief",
          source: "Sequence Operations",
          overview: "Runs, instruments, steps, and the sample stay together through release.",
          insights: ["Holds and priority sit on the accession.", "Review happens in the workflow."],
        },
      },
    ],
  },
  {
    id: "quality",
    label: "Quality",
    cards: [
      {
        title: "Records beside the work",
        body: "Deviations, CAPA, documents, and the audit history live with the laboratory record.",
        visual: { kind: "menu", rows: ["Deviation", "CAPA", "Controlled document", "Audit history"], marked: [0, 3] },
      },
      {
        title: "Written as the work happens",
        body: "The inspection package is the history the laboratory already kept.",
        visual: {
          kind: "page",
          before: "Quality records are easy to lose when they are rebuilt later. Sequence ",
          highlight: "keeps the record and the audit history together",
          after: " with the accession they describe.",
        },
      },
      {
        title: "Release with the evidence",
        body: "Authorization stays on the same sample the reviewer opened.",
        visual: { kind: "still", src: "/hero-software-record.png", kicker: "Review", caption: "Ready to release" },
      },
      {
        title: "A history you can open",
        body: "Who changed the record is on that record.",
        visual: {
          kind: "brief",
          source: "Sequence Compliance",
          overview: "Quality work is recorded as the laboratory does it.",
          insights: ["Deviations stay with the sample.", "The audit history is part of the record."],
        },
      },
    ],
  },
  {
    id: "instruments",
    label: "Instruments",
    cards: [
      {
        title: "The instrument in one place",
        body: "Identity, interface, place, and whether a sequence is running are on the instrument.",
        visual: { kind: "menu", rows: ["Identity", "Interface", "Place in the lab", "Sequence running"], marked: [1, 3] },
      },
      {
        title: "Connect the bench you have",
        body: "A new instrument is a connection in Sequence, ready for the next sequence.",
        visual: {
          kind: "page",
          before: "Bringing an analyzer online used to wait on a separate interface project. Sequence shows ",
          highlight: "the instrument, its interface, and the sequence it is running",
          after: ".",
        },
      },
      {
        title: "The run is visible",
        body: "The queue shows which instrument is working the sample.",
        visual: { kind: "still", src: "/hero-software-queue.png", kicker: "Instrument", caption: "Agilent 1260 HPLC" },
      },
      {
        title: "Fewer links to repair",
        body: "IT spends less time chasing a broken connection between systems.",
        visual: {
          kind: "brief",
          source: "Sequence Instruments",
          overview: "The analyzer stays attached to the laboratory record it produces.",
          insights: ["The interface is part of the instrument record.", "A failed link is visible where the sample is."],
        },
      },
    ],
  },
  {
    id: "clients",
    label: "Clients",
    cards: [
      {
        title: "The account holds the work",
        body: "Contacts, agreements, accessions, and access sit on one account.",
        visual: { kind: "menu", rows: ["Contacts", "Agreements", "Accessions", "Access"], marked: [0, 2] },
      },
      {
        title: "The client and the sample together",
        body: "The laboratory work and the account that ordered it are the same system.",
        visual: {
          kind: "page",
          before: "Client relationships often live apart from the bench. Sequence ",
          highlight: "keeps contacts, agreements, and accessions on one account",
          after: ".",
        },
      },
      {
        title: "Open the account from the work",
        body: "The accession names the client, and the account lists the accessions.",
        visual: { kind: "still", src: "/hero-software-record.png", kicker: "Account", caption: "Aether Pharma" },
      },
      {
        title: "One place to answer the client",
        body: "Agreements and open samples are on the account the team already uses.",
        visual: {
          kind: "brief",
          source: "Sequence CRM",
          overview: "The account is the client, the agreement, and the laboratory work.",
          insights: ["Contacts stay with the account.", "Accessions are listed where the relationship is managed."],
        },
      },
    ],
  },
  {
    id: "revenue",
    label: "Revenue",
    cards: [
      {
        title: "The accession can be billed",
        body: "Charge, claim, denial, and cash follow the same sample.",
        visual: { kind: "menu", rows: ["Charge", "Claim", "Denial", "Cash"], marked: [0, 3] },
      },
      {
        title: "Billing starts from the result",
        body: "The charge uses the account and the work that produced the result.",
        visual: {
          kind: "page",
          before: "Charges often begin after the result has already left the laboratory. Sequence ",
          highlight: "bills the accession from the same account and work",
          after: ".",
        },
      },
      {
        title: "Revenue beside the laboratory",
        body: "Questions about what was billed can start from the accession.",
        visual: { kind: "still", src: "/hero-software-queue.png", kicker: "Revenue", caption: "Same accession" },
      },
      {
        title: "The money has a record",
        body: "Denials and cash sit with the claim that came from the sample.",
        visual: {
          kind: "brief",
          source: "Sequence Revenue",
          overview: "The laboratory result and the charge share an accession.",
          insights: ["The claim names the sample.", "Cash and denials stay on that claim."],
        },
      },
    ],
  },
];

export function SolveGallery() {
  const [tabId, setTabId] = useState(SOLVE_TABS[0].id);
  const tab = SOLVE_TABS.find((item) => item.id === tabId) ?? SOLVE_TABS[0];

  return (
    <section id="less-friction" className="lp-solve-gallery" aria-labelledby="what-we-solve-heading">
      <div className="lp-section-head">
        <h2 id="what-we-solve-heading" className="lp-display-head lp-module-lead">
          Sequence is the laboratory
          <br />
          platform for the work you run
        </h2>
      </div>
      <div className="lp-solve-pills" role="tablist" aria-label="What we solve">
        {SOLVE_TABS.map((item) => {
          const on = item.id === tab.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`solve-tab-${item.id}`}
              aria-selected={on}
              aria-controls={`solve-panel-${item.id}`}
              className={on ? "is-on" : undefined}
              onClick={() => setTabId(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div className="lp-solve-gallery-grid" role="tabpanel" id={`solve-panel-${tab.id}`} aria-labelledby={`solve-tab-${tab.id}`}>
        {tab.cards.map((card) => (
          <article key={card.title}>
            <SolveVisualView visual={card.visual} />
            <h3>{card.title}</h3>
            <p>{card.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function SolveVisualView({ visual }: { visual: SolveVisual }) {
  if (visual.kind === "menu") {
    return (
      <div className="lp-solve-visual">
        <ul className="lp-solve-menu">
          {visual.rows.map((row, index) => (
            <li key={row} className={visual.marked.includes(index) ? "is-marked" : undefined}>
              <span>{row}</span>
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M4.2 2.4 7.8 6 4.2 9.6" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
              </svg>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (visual.kind === "page") {
    return (
      <div className="lp-solve-visual">
        <div className="lp-solve-page">
          <p>
            {visual.before}
            <mark>{visual.highlight}</mark>
            {visual.after}
          </p>
        </div>
      </div>
    );
  }
  if (visual.kind === "still") {
    return (
      <div className="lp-solve-visual is-still">
        <img src={visual.src} alt="" />
        <span className="lp-solve-kicker">{visual.kicker}</span>
        <span className="lp-solve-caption">{visual.caption}</span>
      </div>
    );
  }
  return (
    <div className="lp-solve-visual is-brief">
      <div className="lp-solve-brief-back" aria-hidden="true" />
      <div className="lp-solve-brief">
        <header>
          <strong>{visual.source}</strong>
          <span>Summary</span>
        </header>
        <h4>Overview</h4>
        <p>{visual.overview}</p>
        <h4>Key points</h4>
        <ul>
          {visual.insights.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
