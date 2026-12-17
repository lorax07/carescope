import { SiteHeader } from "./SiteHeader";
import { IMPLEMENTATION, SUPPORT } from "./pricingQuote";
import "./landing.css";

export function ImplementationServicesPage() {
  return (
    <div className="lp-page lp-pricing">
      <SiteHeader />
      <main className="lp-price">
        <header className="lp-price-intro">
          <h1 className="lp-display-head">Implementation services</h1>
          <p>
            First-time implementation is charged once, at the start. Support is priced from the annual plan you choose.
          </p>
        </header>

        <section className="lp-price-block" aria-labelledby="implementation-heading">
          <div className="lp-section-head">
            <h2 id="implementation-heading" className="lp-display-head">First-time implementation</h2>
            <p>Charged once, at the start. Each item can be taken on its own.</p>
          </div>
          <ul className="lp-price-fees">
            {IMPLEMENTATION.map((item) => (
              <li key={item.id}>
                <h3>{item.name}</h3>
                <strong>{item.priceLabel}</strong>
                <span>One time</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="lp-price-block" aria-labelledby="support-heading">
          <div className="lp-section-head">
            <h2 id="support-heading" className="lp-display-head">Support</h2>
            <p>
              72 hour response is included. Standard is a reply within 24 hours, at 15% of the annual plan. Premium is a
              reply within 4 hours, at 22% of the annual plan. On a $100K plan, Standard is $15K a year and Premium is
              $22K a year. Enterprise support is part of the custom quote.
            </p>
          </div>
          <ul className="lp-price-support">
            {SUPPORT.map((tier) => (
              <li key={tier.id}>
                <h3>{tier.name}</h3>
                <strong>{tier.priceLabel}</strong>
                <p>{tier.detail}</p>
              </li>
            ))}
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
