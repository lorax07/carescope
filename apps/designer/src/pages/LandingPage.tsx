import { useCallback, useEffect, useRef, useState, type AnimationEvent as ReactAnimationEvent, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ModuleGlyph, type ModuleSlug } from "../sequenceModules";
import { AppMark } from "./connect/AppMark";
import { BuildPlanDialog } from "./BuildPlanDialog";
import { MARKETING_MODULES } from "./marketingModules";
import { REGIONS, regulationHref, regulationsFor, type RegionId } from "./regulations";
import { SiteHeader } from "./SiteHeader";
import "./landing.css";

export function LandingPage() {
  const [planOpen, setPlanOpen] = useState(false);
  const openPlanRef = useRef<HTMLButtonElement>(null);
  const closePlan = useCallback(() => {
    setPlanOpen(false);
    requestAnimationFrame(() => openPlanRef.current?.focus());
  }, []);

  useEffect(() => {
    if (window.location.hash !== "#modules" && window.location.hash !== "#less-friction") return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("modules")?.scrollIntoView({ block: "start" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function onPlan(event: Event) {
      event.preventDefault();
      setPlanOpen(true);
    }
    window.addEventListener("carescope-build-plan", onPlan);
    return () => window.removeEventListener("carescope-build-plan", onPlan);
  }, []);

  return (
    <div className="lp-page lp-home">
        <SiteHeader />
        <section className="lp-showcase" aria-labelledby="showcase-heading">
          <h1 id="showcase-heading">
            Sequence is the easiest laboratory platform to implement, integrate, configure, and maintain
          </h1>
          <div className="lp-showcase-actions">
            <Link to="/app" className="lp-pill lp-pill-dark">
              Try free for 30 days
            </Link>
            <button type="button" className="lp-pill lp-pill-light" ref={openPlanRef} onClick={() => setPlanOpen(true)}>
              Build your plan
            </button>
          </div>
        </section>

        <div className="lp">
      <CoreHero />
      <WhyChoose />
      <PlatformBand />
      <ComplianceSection />
      <ItFriendly />
      <MetricsSection />
      <ConnectSection />

      <p className="lp-brand-lockup">
        <img className="lp-footer-mark" src="/carescope-mark.png" alt="" />
        <span className="lp-logo-rule" aria-hidden="true" />
        <img className="lp-footer-sequence" src="/sequence-logo.png" alt="Sequence" />
      </p>

      <footer className="lp-footer">
        <div className="lp-footer-inner lp-section-wide">
          <p className="lp-copyright">© 2026 Carescope, All Rights Reserved</p>
          <nav>
            <a href="/intrasite" className="lp-footer-intrasite">
              Sequence Intrasite Access
            </a>
          </nav>
        </div>
      </footer>
        </div>
      {planOpen ? <BuildPlanDialog onClose={closePlan} /> : null}
    </div>
  );
}

const TOUR: { slug: ModuleSlug; title: string; detail: string; photo: string; url: string }[] = [
  {
    slug: "operations",
    title: "Operations",
    detail: "One record from receipt through testing, review, and release, so the queue is the accession.",
    photo: "/modules/operations.png",
    url: "sequence.app/operations",
  },
  {
    slug: "instruments",
    title: "Instruments",
    detail: "Each instrument keeps its identity, interface, and place, and the list shows a running sequence or an idle bench.",
    photo: "/modules/instruments.png",
    url: "sequence.app/instruments",
  },
  {
    slug: "compliance",
    title: "Compliance",
    detail: "Deviations, CAPA, change control, and the audit trail stay with the work, and a signature is bound to the section it approves.",
    photo: "/modules/compliance.png",
    url: "sequence.app/compliance",
  },
  {
    slug: "client",
    title: "CRM",
    detail: "Contacts, agreements, and issues sit with the accessions under that name.",
    photo: "/modules/client.png",
    url: "sequence.app/crm",
  },
  {
    slug: "revenue",
    title: "Revenue",
    detail: "Charge capture, claims, payments, and denials stay on the account and the accession.",
    photo: "/modules/revenue.png",
    url: "sequence.app/revenue",
  },
  {
    slug: "insights",
    title: "Insights",
    detail: "Accounts, open work, and revenue sit on one page. The chat answers from that briefing.",
    photo: "/modules/insights.png",
    url: "sequence.app/insights",
  },
];

function CoreHero() {
  const [index, setIndex] = useState(0);
  const active = TOUR[index];

  function advance(event: ReactAnimationEvent<HTMLSpanElement>) {
    if (event.animationName !== "lp-tour-progress") return;
    const from = index;
    setIndex((current) => (current === from ? (current + 1) % TOUR.length : current));
  }

  return (
    <section className="lp-tour" aria-label="Sequence modules">
      <div className="lp-tour-menu" role="tablist" aria-label="Modules">
        {TOUR.map((item, itemIndex) => {
          const on = itemIndex === index;
          return (
            <button
              key={item.slug}
              type="button"
              role="tab"
              id={`tour-tab-${item.slug}`}
              aria-selected={on}
              aria-controls="tour-panel"
              className={on ? "is-on" : undefined}
              onClick={() => setIndex(itemIndex)}
            >
              <ModuleGlyph slug={item.slug} size={18} />
              <span>
                <strong>{item.title}</strong>
                {on ? <small>{item.detail}</small> : null}
                <span className="lp-tour-bar" aria-hidden="true">
                  <span key={on ? index : "idle"} className={on ? "is-run" : undefined} onAnimationEnd={on ? advance : undefined} />
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="lp-tour-stage" role="tabpanel" id="tour-panel" aria-labelledby={`tour-tab-${active.slug}`}>
        <div className="lp-tour-window">
          <header>
            <span className="lp-tour-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="lp-tour-url">{active.url}</span>
          </header>
          <img key={active.slug} src={active.photo} alt="" />
        </div>
      </div>
    </section>
  );
}

const WHY_CHOOSE = [
  {
    n: "01",
    title: ["Fewer integrations.", "Less complexity."],
    body: "Reduce the number of systems you need to manage so your team can focus on what matters most.",
    icon: (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="3" />
        <circle cx="7" cy="8.5" r="2.5" />
        <circle cx="25" cy="8.5" r="2.5" />
        <circle cx="16" cy="25" r="2.5" />
        <path d="M9.2 10 13.4 14M22.8 10 18.6 14M16 19v3.4" />
      </svg>
    ),
  },
  {
    n: "02",
    title: ["Make changes faster.", "Stay agile."],
    body: "Simpler workflows and a modular design give you the flexibility to adapt and grow without the delays.",
    icon: (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="19" cy="16" r="7" />
        <path d="M19 12.2V16l2.6 1.7M7 11.5h4.2M5 16h5.2M7 20.5h4.2" />
      </svg>
    ),
  },
  {
    n: "03",
    title: ["Built for growth.", "Long-term value."],
    body: "Scale your laboratory operations with a platform that grows with you — today and tomorrow.",
    icon: (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M6 25V15M13 25V11M20 25V16M27 25V7" />
      </svg>
    ),
  },
] as const;

function WhyChoose() {
  return (
    <section className="lp-why" aria-labelledby="why-sequence-heading">
      <h2 id="why-sequence-heading">
        Why choose <img className="lp-why-logo" src="/sequence-logo-light.png" alt="Sequence" />
      </h2>
      <div className="lp-why-stats">
        {WHY_CHOOSE.map((item) => (
          <article key={item.n}>
            <div className="lp-why-mark">
              <span className="lp-why-num">{item.n}</span>
              <span className="lp-why-icon">{item.icon}</span>
            </div>
            <h3>
              {item.title[0]}
              <br />
              {item.title[1]}
            </h3>
            <p>{item.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

const MODULES_BOUNCING_UP = new Set(["operations", "compliance", "revenue", "reports", "murmur", "resources"]);

const BUILT_APP_MODULES: { slug: string; title: string; detail: string; tone: string; href: string; icon: ReactNode }[] = [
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

const MODULE_CARDS = [
  ...MARKETING_MODULES.map((pillar) => ({
    slug: pillar.slug,
    title: pillar.title,
    detail: pillar.detail,
    tone: pillar.tone,
    href: `/modules/${pillar.slug}`,
    icon: pillar.icon,
  })),
  ...BUILT_APP_MODULES,
];

function ModuleCardList({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul className="lp-module-row" aria-hidden={hidden || undefined}>
      {MODULE_CARDS.map((pillar) => (
        <li key={pillar.slug} className={MODULES_BOUNCING_UP.has(pillar.slug) ? "is-up" : "is-down"}>
          <Link to={pillar.href} tabIndex={hidden ? -1 : undefined} className={`lp-module-card is-${pillar.slug}`}>
            <span className={`lp-platform-icon ${pillar.tone}`} aria-hidden="true">
              {pillar.icon}
            </span>
            <strong>{pillar.title}</strong>
            <span>{pillar.detail}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function PlatformBand() {
  return (
    <section className="lp-section lp-platform" id="modules" aria-labelledby="platform-heading">
      <div className="lp-section-inner">
        <div className="lp-section-head">
          <p className="lp-rigor-kicker">1. Modules</p>
          <h2 id="platform-heading" className="lp-display-head lp-module-lead">
            No makeshift integrations,
            <br />
            just genuine tools
            <br />
            tailored for laboratory operation
          </h2>
        </div>
      </div>
      <div className="lp-module-marquee">
        <div className="lp-module-track">
          <ModuleCardList />
          <ModuleCardList hidden />
        </div>
      </div>
    </section>
  );
}


const IT_CARDS = [
  {
    title: "Existing systems",
    body: "Connect to the directory, storage, and instruments already in place.",
    points: ["Directory", "Storage", "Instruments"],
    art: <ItArtSystems />,
  },
  {
    title: "Simpler maintenance",
    body: "One system to install, update, and support.",
    points: ["One install", "One update", "One place to support"],
    art: <ItArtMaintain />,
  },
  {
    title: "Access and ownership",
    body: "Who can see the data, and who changed a record, stays in Sequence.",
    points: ["Grant access once", "Review the record", "Keep the data"],
    art: <ItArtOwnership />,
  },
] as const;

function ItCheck() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.2 8.3 6.3 11.3 12.8 4.7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ItArtSystems() {
  return (
    <svg className="lp-it-art" viewBox="0 0 280 148" aria-hidden="true">
      <rect x="16" y="50" width="78" height="48" rx="12" />
      <text x="55" y="78">Directory</text>
      <path d="M94 74h22" />
      <rect x="116" y="46" width="56" height="56" rx="14" className="is-ink" />
      <text x="144" y="78" className="is-on-ink">Lab</text>
      <path d="M172 62h14l10-22h8M172 86h14l10 22h8" />
      <rect x="204" y="18" width="70" height="36" rx="10" />
      <text x="239" y="40">Storage</text>
      <rect x="196" y="96" width="76" height="36" rx="10" />
      <text x="234" y="118">Instruments</text>
    </svg>
  );
}

function ItArtMaintain() {
  return (
    <svg className="lp-it-art" viewBox="0 0 280 148" aria-hidden="true">
      <rect x="78" y="24" width="124" height="100" rx="16" />
      <path d="M96 48h52M96 66h72M96 84h40" />
      <circle cx="176" cy="100" r="16" className="is-fill" />
      <path d="M168 100.5 173.2 106 184.5 94" className="is-check" />
    </svg>
  );
}

function ItArtOwnership() {
  return (
    <svg className="lp-it-art" viewBox="0 0 280 148" aria-hidden="true">
      <rect x="78" y="18" width="86" height="112" rx="12" />
      <path d="M94 46h28M130 46h18M94 68h28M130 68h18M94 90h28M130 90h12" />
      <path d="M168 74h22" />
      <circle cx="214" cy="74" r="22" />
      <path d="M204 74.5 210.5 81.5 225 66" className="is-check" />
    </svg>
  );
}

function ItFriendly() {
  return (
    <section className="lp-section lp-it" id="it-friendly" aria-labelledby="it-friendly-heading">
      <div className="lp-it-inner">
      <p className="lp-it-kicker">3. IT</p>
      <h2 id="it-friendly-heading">IT friendly by design.</h2>
      <ul className="lp-it-cards">
        {IT_CARDS.map((card) => (
          <li key={card.title}>
            {card.art}
            <h3>{card.title}</h3>
            <p>{card.body}</p>
            <ul>
              {card.points.map((point) => (
                <li key={point}><ItCheck />{point}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      </div>
    </section>
  );
}

const METRIC_VIEWS = [
  {
    id: "work",
    label: "Work",
    caption: "Open samples, by the stage they are in",
    summary: "12 open in the lab · 5 awaiting review · 1 on hold",
    bars: [8, 10, 12, 14, 18, 22, 28, 36, 44, 52, 48, 40, 62, 78, 92, 70, 54, 46, 38, 42, 36, 30, 34, 28, 24, 32, 40, 36, 22, 18, 26, 20, 16, 14, 18, 12],
    axis: [
      { name: "Received", value: "3" },
      { name: "Testing", value: "4" },
      { name: "Review", value: "5" },
      { name: "On hold", value: "1" },
      { name: "Released", value: "126" },
    ],
  },
  {
    id: "cash",
    label: "Cash",
    caption: "Money on the accession, from the charge to the payment",
    summary: "$618 collected · $390 still open · 1 denial",
    bars: [12, 14, 16, 18, 22, 20, 24, 30, 28, 34, 40, 36, 48, 56, 44, 38, 32, 42, 50, 46, 34, 28, 36, 30, 22, 26, 18, 16, 20, 14, 12, 16, 10, 8, 12, 10],
    axis: [
      { name: "Charge", value: "$160" },
      { name: "Claim", value: "2" },
      { name: "Collected", value: "$618" },
      { name: "Open", value: "$390" },
      { name: "Denial", value: "1" },
    ],
  },
  {
    id: "accounts",
    label: "Accounts",
    caption: "Account health, from the work and the cash under that name",
    summary: "6 accounts · 3 healthy · 2 at risk",
    bars: [18, 20, 16, 22, 26, 24, 30, 28, 34, 32, 26, 22, 36, 42, 38, 30, 24, 28, 34, 40, 32, 26, 22, 18, 24, 20, 16, 14, 18, 12, 10, 14, 8, 10, 12, 8],
    axis: [
      { name: "Healthy", value: "3" },
      { name: "Watch", value: "1" },
      { name: "At risk", value: "2" },
      { name: "Open work", value: "12" },
      { name: "Collected", value: "$618" },
    ],
  },
] as const;

function MetricBars({ heights }: { heights: readonly number[] }) {
  const width = 640;
  const height = 168;
  const gap = 4;
  const barWidth = (width - gap * (heights.length - 1)) / heights.length;
  return (
    <svg className="lp-metrics-chart" viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      {heights.map((value, index) => {
        const bar = Math.max(3, (value / 100) * (height - 6));
        const tone = index % 3 === 0 ? "#1d4e89" : index % 3 === 1 ? "#5b93d4" : "#b9d2f0";
        return (
          <rect
            key={index}
            x={index * (barWidth + gap)}
            y={height - bar}
            width={barWidth}
            height={bar}
            rx="1.4"
            fill={tone}
          />
        );
      })}
    </svg>
  );
}

function MetricsSection() {
  const [viewId, setViewId] = useState<(typeof METRIC_VIEWS)[number]["id"]>("work");
  const view = METRIC_VIEWS.find((item) => item.id === viewId) ?? METRIC_VIEWS[0];

  return (
    <section className="lp-metrics" aria-labelledby="metrics-heading">
      <div className="lp-metrics-inner">
        <div className="lp-metrics-head">
          <div>
            <p className="lp-metrics-kicker">4. Business metrics</p>
            <h2 id="metrics-heading">See the laboratory in the numbers it already keeps</h2>
            <Link to="/app/insights" className="lp-pill lp-pill-dark">Open Insights</Link>
          </div>
          <p>
            Turnaround, cash, and account health are counted from the accession, the claim, and the account. The operating picture is the work itself.
          </p>
        </div>
        <div className="lp-metrics-board">
          <article className="lp-metrics-card">
            <div className="lp-metrics-tabs" role="tablist" aria-label="Business metrics">
              {METRIC_VIEWS.map((item) => {
                const on = item.id === view.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    className={on ? "is-on" : undefined}
                    onClick={() => setViewId(item.id)}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <p className="lp-metrics-caption">{view.caption}</p>
            <p className="lp-metrics-summary">{view.summary}</p>
            <MetricBars heights={view.bars} />
            <ol className="lp-metrics-axis">
              {view.axis.map((item) => (
                <li key={item.name}>
                  <span>{item.name}</span>
                  <strong>{item.value}</strong>
                </li>
              ))}
            </ol>
          </article>
          <div className="lp-metrics-side">
            <article className="lp-metrics-card">
              <h3>Release pace</h3>
              <p>Samples released this week, counted on the accession.</p>
              <ul className="lp-metrics-stats">
                <li><i className="is-green" />On time<strong>94%</strong></li>
                <li><i className="is-ink" />Released<strong>126</strong></li>
                <li><i className="is-blue" />Turnaround<strong>18.4 h</strong></li>
              </ul>
            </article>
            <article className="lp-metrics-card">
              <h3>What needs a person</h3>
              <p>The next action stays on the record it belongs to.</p>
              <ul className="lp-metrics-list">
                <li><span>STAT still open</span><small>SCP-20491</small></li>
                <li><span>Denial on the claim</span><small>Helix Biologics</small></li>
                <li><span>Account to call</span><small>Northwind Foods</small></li>
              </ul>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

const CONNECT_TOPICS = [
  {
    id: "ehr",
    title: "Electronic health records",
    body: "Epic, Oracle Health, and athenahealth are built in. Patients and orders arrive on the laboratory record.",
  },
  {
    id: "instruments",
    title: "Instruments",
    body: "Chemistry, hematology, microbiology, and chromatography analyzers are in the catalog. Orders go down and results come back.",
  },
  {
    id: "apps",
    title: "Enterprise apps",
    body: "Messaging, CRM, email, storage, and identity apps are already in Connect. Open one and start the API connection.",
  },
] as const;

const CONNECT_NODES: { id: string; group: (typeof CONNECT_TOPICS)[number]["id"]; label: string; mark?: string }[] = [
  { id: "epic", group: "ehr", label: "Epic", mark: "epic" },
  { id: "slack", group: "apps", label: "Slack", mark: "slack" },
  { id: "roche", group: "instruments", label: "Roche" },
  { id: "salesforce", group: "apps", label: "Salesforce", mark: "salesforce" },
  { id: "oracle", group: "ehr", label: "Oracle Health", mark: "oracle-health" },
  { id: "teams", group: "apps", label: "Teams", mark: "teams" },
  { id: "sysmex", group: "instruments", label: "Sysmex" },
  { id: "okta", group: "apps", label: "Okta", mark: "okta" },
  { id: "athena", group: "ehr", label: "athenahealth", mark: "athena" },
  { id: "agilent", group: "instruments", label: "Agilent" },
];

function ConnectSection() {
  const [topicId, setTopicId] = useState<(typeof CONNECT_TOPICS)[number]["id"]>("ehr");
  const topic = CONNECT_TOPICS.find((item) => item.id === topicId) ?? CONNECT_TOPICS[0];
  const advanceTopic = useCallback(() => {
    setTopicId((current) => {
      const index = CONNECT_TOPICS.findIndex((item) => item.id === current);
      return CONNECT_TOPICS[(index + 1) % CONNECT_TOPICS.length].id;
    });
  }, []);

  return (
    <section className="lp-connect" id="connect" aria-labelledby="connect-heading">
      <p className="lp-metrics-kicker">5. Connect</p>
      <div className="lp-connect-layout">
        <div className="lp-connect-stage">
          <div className="lp-connect-orbit">
            <div className="lp-connect-ring" />
            <div className="lp-connect-hub">
              <img src="/carescope-mark.png" alt="" />
            </div>
            {CONNECT_NODES.map((node, index) => (
              <span
                key={node.id}
                className={node.group === topic.id ? "lp-connect-node is-on" : "lp-connect-node"}
                style={{ "--i": index, "--n": CONNECT_NODES.length } as CSSProperties}
                title={node.label}
              >
                {node.mark ? <AppMark id={node.mark} /> : <b>{node.label}</b>}
              </span>
            ))}
          </div>
        </div>
        <div className="lp-connect-copy">
          <h2 id="connect-heading">Connect the laboratory to the systems it already runs</h2>
          <p>Electronic health records, instruments, and the enterprise apps built into Sequence Connect.</p>
          <div className="lp-connect-list">
            {CONNECT_TOPICS.map((item) => {
              const on = item.id === topic.id;
              return (
                <div key={item.id} className={on ? "lp-connect-item is-on" : "lp-connect-item"}>
                  <button type="button" aria-expanded={on} onClick={() => setTopicId(item.id)}>
                    {item.title}
                  </button>
                  {on ? (
                    <>
                      <p>{item.body}</p>
                      <span className="lp-connect-progress">
                        <i onAnimationEnd={advanceTopic} />
                      </span>
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
          <Link to="/app/connect" className="lp-pill lp-pill-dark">Open Connect</Link>
        </div>
      </div>
    </section>
  );
}

function SupportedMark() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#1f8a4c" />
      <path d="M4.5 8.2 6.8 10.5 11.6 5.6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function RegSeal() {
  return (
    <svg className="lp-reg-seal" viewBox="0 0 220 180" aria-hidden="true">
      <path d="M54 28h92c8 0 14 6 14 14v92c0 10-8 16-16 20l-44 16-44-16c-8-4-16-10-16-20V42c0-8 6-14 14-14Z" fill="#e7e4fb" />
      <path d="M78 52h48M78 70h64M78 88h40" fill="none" stroke="#6d63b8" strokeWidth="4" strokeLinecap="round" />
      <circle cx="158" cy="118" r="28" fill="#f0b429" />
      <path d="M146 118.5 154.5 127.5 171 110" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ComplianceSection() {
  const [region, setRegion] = useState<RegionId>("eu");
  const visible = regulationsFor(region);

  return (
    <section className="lp-rigor" id="compliance" aria-labelledby="rigor-heading">
      <div className="lp-rigor-copy">
        <div className="lp-reg-top">
          <div>
            <p className="lp-rigor-kicker">2. Regulatory</p>
            <h2 id="rigor-heading" className="lp-rigor-heading">Build with regulatory rigor in mind.</h2>
            <p className="lp-rigor-lede">Sequence helps quality leadership feel at ease.</p>
          </div>
          <RegSeal />
        </div>
        <p className="lp-reg-choose">Choose a region</p>
        <div className="lp-reg-regions" role="tablist" aria-label="Choose a region">
          {REGIONS.map((item) => {
            const on = item.id === region;
            return (
              <button key={item.id} type="button" role="tab" aria-selected={on} className={on ? "is-on" : undefined} onClick={() => setRegion(item.id)}>
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="lp-reg-grid" role="tabpanel" aria-label={REGIONS.find((item) => item.id === region)?.label}>
          {visible.map((item) => (
            <article key={item.slug}>
              <h3>{item.code}</h3>
              <p className="lp-reg-status"><SupportedMark />Supported</p>
              <p>{item.summary}</p>
              <Link to={regulationHref(item.slug, region)} className="lp-reg-more">Learn more</Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
