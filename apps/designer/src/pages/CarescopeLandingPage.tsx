import { Link } from "react-router-dom";
import { CarescopeFooter, CarescopeHeader, useCarescopeTitle, useHashScroll } from "./CarescopeChrome";
import "./carescope.css";

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
      <circle cx="10" cy="10" r="9" fill="#6d28d9" />
      <path d="M6 10.2 8.6 12.8 14.2 7.2" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CarescopeLandingPage() {
  useCarescopeTitle("Carescope");
  useHashScroll();

  return (
    <div className="cs">
      <CarescopeHeader />

      <section className="cs-hero" aria-labelledby="cs-hero-heading">
        <div className="cs-hero-copy">
          <h1 id="cs-hero-heading">
            Building a
            <br />
            better-connected
            <br />
            healthcare world.
          </h1>
          <p className="cs-hero-lead">
            Healthcare is connected by people.
            <br />
            Technology should connect everything else.
          </p>
          <p>
            We&apos;re creating technology that makes healthcare easier to navigate, information easier to access,
            and laboratory operations easier to manage.
          </p>
          <a href="#products" className="cs-btn">
            Explore our products
            <span aria-hidden="true">→</span>
          </a>
        </div>
        <div className="cs-hero-photo">
          <img src="/carescope/hero.jpg" alt="A parent and child in a bright clinic, holding a Carescope card" />
        </div>
      </section>

      <section className="cs-intro" aria-labelledby="cs-intro-heading">
        <h2 id="cs-intro-heading">Technology for a more connected healthcare experience.</h2>
        <p>
          Healthcare involves patients, providers, laboratories, and the information that connects them.
          Carescope is building products that bring those connections closer together.
        </p>
      </section>

      <section className="cs-products-grid" id="products" aria-label="Carescope products">
        <Link to="/carescope/id" className="cs-product" aria-label="Discover Carescope ID">
          <div className="cs-product-copy">
            <h2>Carescope ID</h2>
            <p className="cs-product-kicker">
              Your healthcare identity.
              <br />
              Wherever you go.
            </p>
            <p>
              A patient-controlled healthcare identity that helps you identify yourself and authorize the sharing
              of specific information.
            </p>
            <ul>
              <li>
                <CheckIcon />
                Tap an NFC card or phone to identify yourself
              </li>
              <li>
                <CheckIcon />
                Approve requests to share information
              </li>
              <li>
                <CheckIcon />
                Keep control of what you authorize
              </li>
            </ul>
            <span className="cs-btn">
              Discover Carescope ID
              <span aria-hidden="true">→</span>
            </span>
          </div>
          <img className="cs-product-photo" src="/carescope/id-product.jpg" alt="" />
        </Link>

        <Link to="/" className="cs-product" aria-label="Discover Sequence">
          <div className="cs-product-copy">
            <h2>Sequence</h2>
            <p className="cs-product-kicker">
              A LIMS that works the
              <br />
              way your laboratory works.
            </p>
            <p>
              Modern laboratory information management designed to simplify workflows, reduce complexity, and give
              laboratories more control.
            </p>
            <ul>
              <li>
                <CheckIcon />
                Configure workflows around real process
              </li>
              <li>
                <CheckIcon />
                Connect testing, results, and operations
              </li>
              <li>
                <CheckIcon />
                Reduce unnecessary complexity
              </li>
            </ul>
            <span className="cs-btn">
              Discover Sequence
              <span aria-hidden="true">→</span>
            </span>
          </div>
          <img className="cs-product-photo cs-product-photo-ui" src="/carescope/sequence-product.png" alt="" />
        </Link>
      </section>

      <section className="cs-adapt" id="about" aria-labelledby="cs-about-heading">
        <div className="cs-adapt-visual" aria-hidden="true">
          <span className="cs-orbit cs-orbit-patients">
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
              <circle cx="9" cy="8" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="15.2" cy="8.4" r="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M4.8 17.2c.4-2.6 2.2-4 4.2-4s3.8 1.4 4.2 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M13.4 16.8c.3-1.8 1.5-2.8 3-2.8 1.6 0 2.8 1.1 3.1 2.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            Patients
          </span>
          <span className="cs-orbit cs-orbit-labs">
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
              <path d="M9 3.5h6M10 3.5v5.2L6.4 16a3.2 3.2 0 0 0 2.8 4.7h5.6A3.2 3.2 0 0 0 17.6 16L14 8.7V3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              <path d="M8.2 14.2h7.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            Laboratories
          </span>
          <span className="cs-adapt-arrow">→</span>
          <span className="cs-adapt-brand">
            <img src="/carescope-mark.png" alt="" />
            Carescope
          </span>
        </div>
        <div className="cs-adapt-copy">
          <h2 id="cs-about-heading">
            Healthcare technology should
            <br />
            adapt to people—not the other way around.
          </h2>
          <p>
            We believe better healthcare starts with technology that is easier to use, easier to connect, and
            designed around real-world needs.
          </p>
        </div>
      </section>

      <section className="cs-resources" id="resources" aria-labelledby="cs-resources-heading">
        <h2 id="cs-resources-heading">Resources</h2>
        <div className="cs-resource-grid">
          <Link to="/carescope/id" className="cs-resource">
            <strong>Carescope ID</strong>
            <span>How a patient-controlled healthcare identity works.</span>
          </Link>
          <Link to="/" className="cs-resource">
            <strong>Sequence</strong>
            <span>The laboratory platform for implementing, integrating, and running lab work.</span>
          </Link>
          <a href="#contact" className="cs-resource">
            <strong>Talk with Carescope</strong>
            <span>Connect with healthcare organizations, laboratories, and partners.</span>
          </a>
        </div>
      </section>

      <section className="cs-cta" id="contact" aria-labelledby="cs-contact-heading">
        <h2 id="cs-contact-heading">Let&apos;s build better healthcare together.</h2>
        <p>We&apos;re looking to connect with healthcare organizations, laboratories, and partners who share our vision.</p>
        <a href="mailto:hello@carescope.com" className="cs-btn cs-btn-light">
          Get in touch
          <span aria-hidden="true">→</span>
        </a>
      </section>

      <CarescopeFooter />
    </div>
  );
}
