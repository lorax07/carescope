import { Link } from "react-router-dom";
import { CarescopeFooter, CarescopeHeader, useCarescopeTitle, useHashScroll } from "./CarescopeChrome";
import "./carescope.css";

function IdentityCard() {
  return (
    <div className="cs-identity" aria-hidden="true">
      <div className="cs-identity-card">
        <img src="/carescope-mark.png" alt="" />
        <div>
          <strong>CareScope ID</strong>
          <span>Your healthcare identity</span>
        </div>
      </div>
      <p>Wherever you go.</p>
    </div>
  );
}

export function CarescopeLandingPage() {
  useCarescopeTitle("CareScope");
  useHashScroll();

  return (
    <div className="cs">
      <CarescopeHeader />

      <section className="cs-hero" aria-labelledby="cs-hero-heading">
        <div className="cs-hero-copy">
          <h1 id="cs-hero-heading">
            Building a
            <br />
            better&#8209;connected
            <br />
            healthcare world.
          </h1>
          <p className="cs-hero-lead">
            Healthcare is connected by people.
            <br />
            Technology should connect everything else.
          </p>
          <p className="cs-hero-body">
            We&apos;re creating technology that makes healthcare easier to navigate, information easier to access,
            and laboratory operations easier to manage.
          </p>
          <a href="#products" className="cs-btn">
            Explore our products
          </a>
        </div>
        <IdentityCard />
      </section>

      <section className="cs-intro" aria-labelledby="cs-intro-heading">
        <h2 id="cs-intro-heading">Technology for a more connected healthcare experience.</h2>
        <p>
          Healthcare involves patients, providers, laboratories, and the information that connects them.
          CareScope is building products that bring those connections closer together.
        </p>
      </section>

      <section className="cs-products-list" id="products" aria-label="CareScope products">
        <Link to="/carescope/id" className="cs-product" aria-label="Discover CareScope ID">
          <div className="cs-product-copy">
            <p className="cs-kicker">01</p>
            <h2>CareScope ID</h2>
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
              <li>Tap an NFC card or phone to identify yourself</li>
              <li>Approve requests to share information</li>
              <li>Keep control of what you authorize</li>
            </ul>
            <span className="cs-text-link">Discover CareScope ID</span>
          </div>
          <div className="cs-product-stage">
            <IdentityCard />
          </div>
        </Link>

        <Link to="/" className="cs-product cs-product-sequence" aria-label="Discover Sequence">
          <div className="cs-product-copy">
            <p className="cs-kicker">02</p>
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
              <li>Configure workflows around real process</li>
              <li>Connect testing, results, and operations</li>
              <li>Reduce unnecessary complexity</li>
            </ul>
            <span className="cs-text-link">Discover Sequence</span>
          </div>
          <div className="cs-product-stage cs-product-stage-ui">
            <img src="/carescope/sequence-product.png" alt="" />
          </div>
        </Link>
      </section>

      <section className="cs-adapt" id="about" aria-labelledby="cs-about-heading">
        <p className="cs-kicker">About</p>
        <h2 id="cs-about-heading">
          Healthcare technology should adapt to people—not the other way around.
        </h2>
        <p>
          We believe better healthcare starts with technology that is easier to use, easier to connect, and
          designed around real-world needs.
        </p>
        <p className="cs-adapt-roles">Patients · Laboratories</p>
      </section>

      <section className="cs-resources" id="resources" aria-labelledby="cs-resources-heading">
        <h2 id="cs-resources-heading">Resources</h2>
        <div className="cs-resource-list">
          <Link to="/carescope/id">
            <strong>CareScope ID</strong>
            <span>How a patient-controlled healthcare identity works.</span>
          </Link>
          <Link to="/">
            <strong>Sequence</strong>
            <span>The laboratory platform for implementing, integrating, and running lab work.</span>
          </Link>
          <a href="#contact">
            <strong>Talk with CareScope</strong>
            <span>Connect with healthcare organizations, laboratories, and partners.</span>
          </a>
        </div>
      </section>

      <section className="cs-cta" id="contact" aria-labelledby="cs-contact-heading">
        <h2 id="cs-contact-heading">Let&apos;s build better healthcare together.</h2>
        <p>We&apos;re looking to connect with healthcare organizations, laboratories, and partners who share our vision.</p>
        <a href="mailto:hello@carescope.com" className="cs-btn cs-btn-light">
          Get in touch
        </a>
      </section>

      <CarescopeFooter />
    </div>
  );
}
