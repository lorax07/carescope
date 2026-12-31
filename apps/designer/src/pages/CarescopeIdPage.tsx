import { Link } from "react-router-dom";
import { CarescopeFooter, CarescopeHeader, useCarescopeTitle, useHashScroll } from "./CarescopeChrome";
import "./carescope.css";

const STEPS = [
  {
    title: "Identify yourself",
    detail: "Tap an NFC card or phone when a clinic, laboratory, or partner needs to confirm who you are.",
  },
  {
    title: "Review the request",
    detail: "See what information is being asked for before anything is shared.",
  },
  {
    title: "Authorize what you choose",
    detail: "Approve only the details you want to share, and keep control of what you authorize.",
  },
];

export function CarescopeIdPage() {
  useCarescopeTitle("CareScope ID");
  useHashScroll();

  return (
    <div className="cs">
      <CarescopeHeader />

      <section className="cs-id-hero" aria-labelledby="cs-id-heading">
        <div className="cs-id-copy">
          <p className="cs-kicker">CareScope ID</p>
          <h1 id="cs-id-heading">
            Your healthcare identity.
            <br />
            Wherever you go.
          </h1>
          <p>
            A patient-controlled healthcare identity that helps you identify yourself and authorize the sharing of
            specific information.
          </p>
          <ul>
            <li>Tap an NFC card or phone to identify yourself</li>
            <li>Approve requests to share information</li>
            <li>Keep control of what you authorize</li>
          </ul>
          <div className="cs-id-actions">
            <a href="#how-it-works" className="cs-btn">
              See how it works
            </a>
            <Link to="/carescope" className="cs-text-link">
              Back to CareScope
            </Link>
          </div>
        </div>
        <div className="cs-identity cs-identity-large" aria-hidden="true">
          <div className="cs-identity-card">
            <img src="/carescope-mark.png" alt="" />
            <div>
              <strong>CareScope ID</strong>
              <span>Your healthcare identity</span>
            </div>
          </div>
          <p>Wherever you go.</p>
        </div>
      </section>

      <section className="cs-id-steps" id="how-it-works" aria-labelledby="cs-id-steps-heading">
        <h2 id="cs-id-steps-heading">You decide what is shared.</h2>
        <ol>
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{step.title}</strong>
              <p>{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="cs-cta" id="contact" aria-labelledby="cs-id-contact-heading">
        <h2 id="cs-id-contact-heading">Bring CareScope ID to your organization.</h2>
        <p>Healthcare organizations and laboratories can connect with us to talk about patient identity and authorized sharing.</p>
        <a href="mailto:hello@carescope.com" className="cs-btn cs-btn-light">
          Get in touch
        </a>
      </section>

      <CarescopeFooter />
    </div>
  );
}
