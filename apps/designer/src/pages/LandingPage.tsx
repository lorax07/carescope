import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BuildPlanDialog } from "./BuildPlanDialog";
import { MARKETING_MODULES } from "./marketingModules";
import { SiteHeader } from "./SiteHeader";
import { SolveGallery } from "./SolveGallery";
import "./landing.css";

export function LandingPage() {
  const [planOpen, setPlanOpen] = useState(false);
  const openPlanRef = useRef<HTMLButtonElement>(null);
  const closePlan = useCallback(() => {
    setPlanOpen(false);
    requestAnimationFrame(() => openPlanRef.current?.focus());
  }, []);

  useEffect(() => {
    if (window.location.hash !== "#less-friction") return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById("less-friction")?.scrollIntoView({ block: "start" });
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
      <FounderQuote />
      <SolveGallery />
      <PlatformBand />
      <ComplianceSection />
      <ItFriendly />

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

function prefersStackedSolve() {
  return window.matchMedia("(max-width: 900px), (prefers-reduced-motion: reduce)").matches;
}


const HERO_STAGES = ["Received", "Testing", "Review", "Released"] as const;

function CoreHero() {
  return (
    <section className="lp-core-hero" aria-labelledby="core-hero-caption">
      <div className="lp-core-stage">
        <div className="lp-core-product">
        <div className="lp-core-glow" aria-hidden="true" />
        <div className="lp-core-rig" aria-hidden="true">
          <div className="lp-core-shadow" />
          <article className="lp-core-window">
            <header className="lp-core-chrome">
              <img src="/sequence-logo.png" alt="" />
              <span>Core</span>
            </header>
            <div className="lp-core-body">
              <p className="lp-core-kicker">Accession</p>
              <h2>SCP-20491</h2>
              <p className="lp-core-meta">
                HPLC Assay · USP
                <span>Aether Pharma</span>
              </p>
              <ol className="lp-core-stages">
                {HERO_STAGES.map((stage) => (
                  <li key={stage}>{stage}</li>
                ))}
              </ol>
              <div className="lp-core-track">
                <span className="lp-core-track-fill" />
                <span className="lp-core-orb" />
              </div>
              <svg className="lp-core-trace" viewBox="0 0 640 80">
                <path d="M4 58C28 58 48 54 70 46S110 22 140 40 180 66 220 48 270 12 320 30 370 62 420 40 470 18 520 34 570 52 636 28" />
              </svg>
            </div>
            <div className="lp-core-sheen" />
          </article>
          <p className="lp-core-float is-instrument">
            <span>Instrument</span>
            <strong>Agilent 1260 HPLC</strong>
          </p>
          <p className="lp-core-float is-release">
            <span>Same record</span>
            <strong>Ready to release</strong>
          </p>
        </div>
        </div>
        <div className="lp-core-software" aria-hidden="true">
          <div className="lp-core-screen">
            <img className="is-queue" src="/hero-software-queue.png" alt="" />
            <img className="is-record" src="/hero-software-record.png" alt="" />
            <span className="lp-core-click" />
            <svg className="lp-core-cursor" viewBox="0 0 18 18">
              <path d="M1 1v14.2l3.7-3.6 2.7 5.4 2.2-1.1-2.7-5.3 4.6-.2L1 1z" />
            </svg>
          </div>
        </div>
      </div>
      <p className="lp-core-caption" id="core-hero-caption">
        One record, from receipt to release.
      </p>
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

function SequenceWord({ tight = false }: { tight?: boolean }) {
  return <img className={`lp-founder-logo${tight ? " is-tight" : ""}`} src="/sequence-logo.png" alt="Sequence" />;
}

const FOUNDER_LINES = [
  <>Many laboratory systems are too complex, forcing labs to rely on expensive consultants and disconnected tools.</>,
  <><SequenceWord /> was built as a result of that frustration.</>,
  <>With <SequenceWord tight />, your scientists, IT teams and operation leaders can simplify workflows, reduce integration complexity, and make changes faster.</>,
];

function FounderQuote() {
  const sectionRef = useRef<HTMLElement>(null);
  const [staged, setStaged] = useState(() => (typeof window === "undefined" ? false : !prefersStackedSolve()));
  const [reveal, setReveal] = useState(0);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const update = () => {
      if (prefersStackedSolve()) {
        setStaged(false);
        setReveal(FOUNDER_LINES.length - 1);
        return;
      }
      const scrollable = section.offsetHeight - window.innerHeight;
      const progress = scrollable <= 0 ? 0 : Math.min(1, Math.max(0, -section.getBoundingClientRect().top / scrollable));
      const step = Math.min(FOUNDER_LINES.length - 1, Math.floor(Math.min(FOUNDER_LINES.length - 1e-4, progress * FOUNDER_LINES.length)));
      setStaged(true);
      setReveal((prev) => (prev === step ? prev : step));
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <section
      className={`lp-founder${staged ? " is-staged" : ""}`}
      ref={sectionRef}
      aria-labelledby="founder-quote-heading"
    >
      <div className="lp-founder-stage">
        <div className="lp-founder-panel">
          <p className="lp-founder-by">
            <span className="lp-founder-thumb" aria-hidden="true">LA</span>
            <span>Loris Azo, CEO, Carescope</span>
          </p>
          <blockquote className={reveal >= FOUNDER_LINES.length - 1 ? "is-closed" : undefined}>
            <h2 id="founder-quote-heading" className="lp-sr">From the founder</h2>
            {FOUNDER_LINES.map((line, index) => (
              <p key={index} className={`lp-founder-line${reveal >= index ? " is-on" : ""}`} aria-hidden={staged && reveal < index}>
                {line}
              </p>
            ))}
          </blockquote>
        </div>
      </div>
    </section>
  );
}

const MODULES_BOUNCING_UP = new Set(["operations", "compliance", "revenue"]);

function PlatformBand() {
  return (
    <section className="lp-section lp-platform" id="modules" aria-labelledby="platform-heading">
      <div className="lp-section-inner">
        <div className="lp-section-head">
          <h2 id="platform-heading" className="lp-display-head lp-module-lead">
            No makeshift integrations,
            <br />
            just genuine tools
            <br />
            tailored for laboratory operation
          </h2>
        </div>
        <ul className="lp-module-row">
          {MARKETING_MODULES.map((pillar) => (
            <li key={pillar.slug} className={MODULES_BOUNCING_UP.has(pillar.slug) ? "is-up" : "is-down"}>
              <Link to={`/modules/${pillar.slug}`} className={`lp-module-card is-${pillar.slug}`}>
                <span className={`lp-platform-icon ${pillar.tone}`} aria-hidden="true">
                  {pillar.icon}
                </span>
                <strong>{pillar.title}</strong>
                <span>{pillar.detail}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}


const IT_BADGES = ["Directory", "Storage", "Instruments", "Network"] as const;

const IT_OWNERSHIP = [
  {
    title: "Grant access once",
    detail: "People in the laboratory get access in Sequence, instead of a separate account in every connected tool.",
  },
  {
    title: "Review the record itself",
    detail: "Who opened or changed an accession is on that accession, so a security review does not start in a second system.",
  },
  {
    title: "Keep ownership in one place",
    detail: "Retention, export, and who can see the data are decisions IT makes in the system the laboratory runs.",
  },
] as const;

function ItFriendly() {
  return (
    <section className="lp-section lp-it" id="it-friendly" aria-labelledby="it-friendly-heading">
      <div className="lp-it-band">
        <p className="lp-it-kicker">IT</p>
        <div className="lp-it-top">
          <h2 id="it-friendly-heading">
            <span>IT friendly by design.</span>
            <span className="lp-it-quiet">Carescope Sequence is designed to</span>
          </h2>
          <ul className="lp-it-badges" aria-label="Systems Sequence connects">
            {IT_BADGES.map((label) => (
              <li key={label}>
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  <circle cx="60" cy="60" r="46" />
                  <circle cx="60" cy="60" r="38" />
                  <text x="60" y="64">{label}</text>
                </svg>
              </li>
            ))}
          </ul>
        </div>
        <p className="lp-it-problem">Many laboratory systems add unnecessary complexity to traditional IT infrastructure.</p>
        <Link to="/app" className="lp-it-cta">Try free for 30 days</Link>
        <ol className="lp-it-parts">
          <li>integrate seamlessly with existing systems</li>
          <li>simplify maintenance</li>
          <li>and give IT teams greater flexibility and control</li>
        </ol>
        <div className="lp-it-own">
          <h3>Security and data ownership are easier to manage.</h3>
          <p>
            Splitting laboratory data across a LIMS, a file share, and a vendor portal makes security and ownership harder to manage. Sequence keeps that data in one system the laboratory controls.
          </p>
          <ul>
            {IT_OWNERSHIP.map((item) => (
              <li key={item.title}>
                <strong>{item.title}</strong>
                {item.detail}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

const REGULATIONS = [
  { code: "21 CFR 11", name: "Electronic records and signatures", image: "/regulations/reg-cfr-11.jpg", meets: "Sequence binds each signature to the section it approves and keeps the audit trail on that same electronic record." },
  { code: "21 CFR 58", name: "Good Laboratory Practice", image: "/regulations/reg-cfr-58.jpg", meets: "Sequence Operations keeps the study sample, the instrument that tested it, and the people who handled it on one record." },
  { code: "21 CFR 210", name: "Drug manufacturing practice", image: "/regulations/reg-cfr-210.jpg", meets: "Sequence holds the batch steps, the holds, and the laboratory controls on the accession the laboratory is already running." },
  { code: "21 CFR 211", name: "Finished pharmaceuticals", image: "/regulations/reg-cfr-211.jpg", meets: "Sequence records laboratory control, review, and release on the finished-product accession instead of a separate batch file." },
  { code: "21 CFR 820", name: "Quality system regulation", image: "/regulations/reg-cfr-820.jpg", meets: "Sequence Compliance keeps the device change, the deviation, and the controlled document together, with the approval on the section it covers." },
  { code: "ISO 17025", name: "Testing laboratory competence", image: "/regulations/reg-iso-17025.jpg", meets: "Sequence keeps the method, the instrument, and the result on the testing record, and the audit trail shows who changed each one." },
  { code: "ISO 15189", name: "Medical laboratories", image: "/regulations/reg-iso-15189.jpg", meets: "Sequence Operations carries a clinical sample from receipt through review, with the site and any hold visible on that accession." },
  { code: "CLIA", name: "Clinical laboratory quality", image: "/regulations/reg-clia.jpg", meets: "Sequence keeps the patient test, its review, and the released result on one accession." },
  { code: "CAP", name: "Laboratory accreditation", image: "/regulations/reg-cap.jpg", meets: "Sequence Compliance keeps deviations, CAPA, and the audit trail in the same module the laboratory uses for the work." },
  { code: "EU Annex 11", name: "Computerized systems", image: "/regulations/reg-annex-11.jpg", meets: "Sequence records who changed a workflow and keeps the audit trail on that change in the designer." },
  { code: "ICH Q7", name: "API good manufacturing", image: "/regulations/reg-ich-q7.jpg", meets: "Sequence keeps the ingredient batch, its tests, and the release decision on one record, and Sequence Compliance records a deviation beside that batch." },
  { code: "HIPAA", name: "Protected health information", image: "/regulations/reg-hipaa.jpg", meets: "Sequence CRM keeps the account and its accessions together, so the laboratory work stays on that account rather than a separate list." },
] as const;

function ComplianceSection() {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const visible = normalized
    ? REGULATIONS.filter((item) =>
        `${item.code} ${item.name} ${item.meets}`.toLowerCase().includes(normalized),
      )
    : REGULATIONS;

  return (
    <section className="lp-rigor" id="compliance" aria-labelledby="rigor-heading">
      <div className="lp-rigor-copy">
        <p className="lp-rigor-kicker">Regulatory</p>
        <h2 id="rigor-heading" className="lp-rigor-heading">
          <span>Build with regulatory rigor in mind.</span>
          <span className="lp-rigor-quiet">Sequence helps quality leadership feel at ease.</span>
        </h2>
        <p className="lp-rigor-lede">
          The Core product and all modules continuously meet regulatory scrutiny across multiple industries.
        </p>
        <label className="lp-reg-search">
          <span className="lp-sr">Find your regulatory framework</span>
          <input
            type="search"
            value={query}
            placeholder="Find your regulatory framework"
            onChange={(event) => setQuery(event.target.value)}
            aria-controls="regulation-row"
          />
        </label>
      </div>
      {visible.length === 0 ? (
        <p className="lp-reg-empty" role="status">No framework matches that search.</p>
      ) : (
        <div className="lp-reg-scroll" id="regulation-row" tabIndex={0} aria-label="Regulatory frameworks">
          {visible.map((item) => (
            <article className="lp-reg-card" key={item.code}>
              <img src={item.image} alt="" />
              <div className="lp-reg-caption">
                <b>{item.code}</b>
                <small>{item.name}</small>
                <p>{item.meets}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
