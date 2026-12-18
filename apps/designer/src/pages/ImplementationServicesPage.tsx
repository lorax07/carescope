import { Link } from "react-router-dom";
import { SiteHeader } from "./SiteHeader";
import { IMPLEMENTATION, SUPPORT } from "./pricingQuote";
import "./landing.css";

type OfferTone = "plain" | "popular" | "quiet";

const IMPLEMENTATION_COPY: Record<string, { tone: OfferTone; note: string; points: string[] }> = {
  database: {
    tone: "plain",
    note: "One time, at the start.",
    points: ["The database you run today", "Moved into Sequence", "Taken on its own"],
  },
  installation: {
    tone: "popular",
    note: "One time, at the start.",
    points: ["Sequence for one laboratory", "Ready to configure", "Taken on its own"],
  },
  validation: {
    tone: "quiet",
    note: "One time, at the start.",
    points: ["Validation deliverables for go-live", "Taken on its own", "Charged once"],
  },
};

const SUPPORT_COPY: Record<string, { tone: OfferTone; note: string; lead?: string; points: string[] }> = {
  "response-72": {
    tone: "plain",
    note: "With every plan.",
    points: ["Monday to Friday", "Business hours, by email", "A reply within 72 hours", "The modules you subscribe to"],
  },
  standard: {
    tone: "popular",
    note: "Of the annual plan. $15K a year on a $100K plan.",
    points: ["Phone and email", "Business hours", "A reply within 24 hours"],
  },
  premium: {
    tone: "quiet",
    note: "Of the annual plan. $22K a year on a $100K plan.",
    lead: "All from Standard, plus",
    points: ["A reply within 4 hours", "A named contact", "A quarterly review"],
  },
};

function Spark() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 1.2 9.1 6.2 14 8 9.1 9.8 8 14.8 6.9 9.8 2 8l4.9-1.8L8 1.2Z" />
    </svg>
  );
}

function Bolt() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M9.2 1.2 3.4 9h4.1L6.6 14.8 12.6 7H8.4l.8-5.8Z" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.2 8.3 6.4 11.4 12.8 4.6" />
    </svg>
  );
}

function OfferCard({
  name,
  price,
  words,
  note,
  lead,
  points,
  tone,
  mark,
}: {
  name: string;
  price: string;
  words?: boolean;
  note: string;
  lead?: string;
  points: string[];
  tone: OfferTone;
  mark: "spark" | "bolt";
}) {
  return (
    <li className={`lp-offer is-${tone}`}>
      <div className="lp-offer-top">
        <p className="lp-offer-name">
          {mark === "spark" ? <Spark /> : <Bolt />}
          {name}
        </p>
        {tone === "popular" ? <p className="lp-offer-badge">Most popular</p> : null}
      </div>
      <p className={`lp-offer-price${words ? " is-words" : ""}`}>{price}</p>
      <p className="lp-offer-note">{note}</p>
      {lead ? <p className="lp-offer-lead">{lead}</p> : null}
      <ul>
        {points.map((point) => (
          <li key={point}>
            <Check />
            <span>{point}</span>
          </li>
        ))}
      </ul>
      <Link className="lp-offer-cta" to="/pricing">
        Get started
      </Link>
    </li>
  );
}

export function ImplementationServicesPage() {
  return (
    <div className="lp-page lp-pricing">
      <SiteHeader />
      <main className="lp-price">
        <header className="lp-price-intro">
          <h1 className="lp-display-head">Services</h1>
          <p>
            First-time implementation is charged once, at the start. Support is priced from the annual plan you choose.
          </p>
        </header>

        <section className="lp-price-block" aria-labelledby="implementation-heading">
          <div className="lp-section-head">
            <h2 id="implementation-heading" className="lp-display-head">First-time implementation</h2>
            <p>Charged once, at the start. Each item can be taken on its own.</p>
          </div>
          <ul className="lp-offer-row">
            {IMPLEMENTATION.map((item) => {
              const copy = IMPLEMENTATION_COPY[item.id];
              return (
                <OfferCard
                  key={item.id}
                  name={item.name}
                  price={item.priceLabel}
                  words
                  note={copy.note}
                  points={copy.points}
                  tone={copy.tone}
                  mark={copy.tone === "plain" ? "spark" : "bolt"}
                />
              );
            })}
          </ul>
        </section>

        <section className="lp-price-block" aria-labelledby="support-heading">
          <div className="lp-section-head">
            <h2 id="support-heading" className="lp-display-head">Support</h2>
            <p>Enterprise support is part of the custom quote.</p>
          </div>
          <ul className="lp-offer-row">
            {SUPPORT.map((tier) => {
              const copy = SUPPORT_COPY[tier.id];
              const included = tier.percent === 0;
              return (
                <OfferCard
                  key={tier.id}
                  name={tier.name}
                  price={included ? "Included" : `${tier.percent}%`}
                  note={copy.note}
                  lead={copy.lead}
                  points={copy.points}
                  tone={copy.tone}
                  mark={copy.tone === "plain" ? "spark" : "bolt"}
                />
              );
            })}
          </ul>
        </section>
      </main>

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
  );
}
