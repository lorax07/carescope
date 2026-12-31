import { Link } from "react-router-dom";
import { CarescopeFooter, CarescopeHeader, useCarescopeTitle, useHashScroll } from "./CarescopeChrome";
import "./carescope.css";

export function CarescopeLandingPage() {
  useCarescopeTitle("Carescope");
  useHashScroll();

  return (
    <div className="cs">
      <CarescopeHeader />

      <section className="cs-hero" aria-labelledby="cs-hero-heading">
        <div className="cs-hero-copy">
          <p className="cs-kicker">Carescope</p>
          <h1 id="cs-hero-heading">Building a better-connected healthcare world.</h1>
          <p className="cs-hero-lead">
            Healthcare is connected by people. Technology should connect everything else.
          </p>
          <p className="cs-hero-body">
            We&apos;re creating technology that makes healthcare easier to navigate, information easier to access,
            and laboratory operations easier to manage.
          </p>
          <div className="cs-hero-actions">
            <a href="#products" className="cs-btn">
              Explore our products
            </a>
            <a href="#contact" className="cs-btn cs-btn-ghost">
              Get in touch
            </a>
          </div>
        </div>
        <div className="cs-hero-visual">
          <img src="/carescope/hero.jpg" alt="A parent holding a child while tapping a purple Carescope card at a clinic desk" />
          <div className="cs-hero-chip">
            <img src="/carescope-mark.png" alt="" />
            <div>
              <strong>Carescope ID</strong>
              <span>Your healthcare identity</span>
            </div>
          </div>
        </div>
      </section>

      <section className="cs-intro" aria-labelledby="cs-intro-heading">
        <p className="cs-kicker">Connected care</p>
        <h2 id="cs-intro-heading">Technology for a more connected healthcare experience.</h2>
        <p>
          Healthcare involves patients, providers, laboratories, and the information that connects them.
          Carescope is building products that bring those connections closer together.
        </p>
      </section>

      <section className="cs-products-list" id="products" aria-label="Carescope products">
        <Link to="/carescope/id" className="cs-product">
          <div className="cs-product-media">
            <img src="/carescope/id-product.jpg" alt="A phone showing Identity Verified beside a purple Carescope card" />
          </div>
          <div className="cs-product-copy">
            <p className="cs-kicker">01 · Carescope ID</p>
            <h2>Your healthcare identity. Wherever you go.</h2>
            <p>
              A patient-controlled healthcare identity that helps you identify yourself and authorize the sharing
              of specific information.
            </p>
            <ul>
              <li>Tap an NFC card or phone to identify yourself</li>
              <li>Approve requests to share information</li>
              <li>Keep control of what you authorize</li>
            </ul>
            <span className="cs-text-link">Discover Carescope ID</span>
          </div>
        </Link>

        <Link to="/" className="cs-product cs-product-sequence">
          <div className="cs-product-media cs-product-media-ui">
            <img src="/carescope/sequence-product.png" alt="Sequence laboratory operations home with sample queues and charts" />
          </div>
          <div className="cs-product-copy">
            <p className="cs-kicker">02 · Sequence</p>
            <h2>A LIMS that works the way your laboratory works.</h2>
            <p>
              Modern laboratory information management designed to simplify workflows, reduce complexity, and give
              laboratories more control.
            </p>
            <ul>
              <li>Configure workflows around real process</li>
              <li>Connect testing, results, and operations</li>
              <li>Reduce unnecessary complexity</li>
            </ul>
            <span className="cs-text-link">Discover Sequence</span>
          </div>
        </Link>
      </section>

      <section className="cs-adapt" id="about" aria-labelledby="cs-about-heading">
        <div className="cs-adapt-inner">
          <p className="cs-kicker">About</p>
          <h2 id="cs-about-heading">Healthcare technology should adapt to people—not the other way around.</h2>
          <p>
            We believe better healthcare starts with technology that is easier to use, easier to connect, and
            designed around real-world needs.
          </p>
          <p className="cs-adapt-roles">Patients · Laboratories</p>
        </div>
      </section>

      <section className="cs-resources" id="resources" aria-labelledby="cs-resources-heading">
        <p className="cs-kicker">Resources</p>
        <h2 id="cs-resources-heading">Start with the product that fits the work.</h2>
        <div className="cs-resource-list">
          <Link to="/carescope/id">
            <strong>Carescope ID</strong>
            <span>How a patient-controlled healthcare identity works.</span>
          </Link>
          <Link to="/">
            <strong>Sequence</strong>
            <span>The laboratory platform for implementing, integrating, and running lab work.</span>
          </Link>
          <a href="#contact">
            <strong>Talk with Carescope</strong>
            <span>Connect with healthcare organizations, laboratories, and partners.</span>
          </a>
        </div>
      </section>

      <section className="cs-cta" id="contact" aria-labelledby="cs-contact-heading">
        <div className="cs-cta-inner">
          <h2 id="cs-contact-heading">Let&apos;s build better healthcare together.</h2>
          <p>We&apos;re looking to connect with healthcare organizations, laboratories, and partners who share our vision.</p>
          <a href="mailto:hello@carescope.com" className="cs-btn cs-btn-light">
            Get in touch
          </a>
        </div>
      </section>

      <CarescopeFooter />
    </div>
  );
}
