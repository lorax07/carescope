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
  useCarescopeTitle("Carescope ID");
  useHashScroll();

  return (
    <div className="cs">
      <CarescopeHeader />

      <section className="cs-id-hero" aria-labelledby="cs-id-heading">
        <div className="cs-id-copy">
          <p className="cs-id-kicker">Carescope ID</p>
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
          <div className="cs-id-actions">
            <a href="#how-it-works" className="cs-btn">
              See how it works
              <span aria-hidden="true">→</span>
            </a>
            <Link to="/carescope" className="cs-text-link">
              Back to Carescope
            </Link>
          </div>
        </div>
        <img src="/carescope/id-product.jpg" alt="A phone showing Identity Verified beside a purple Carescope ID card" />
      </section>

      <section className="cs-id-steps" id="how-it-works" aria-labelledby="cs-id-steps-heading">
        <h2 id="cs-id-steps-heading">You decide what is shared.</h2>
        <ol>
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span>{index + 1}</span>
              <strong>{step.title}</strong>
              <p>{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="cs-cta" id="contact" aria-labelledby="cs-id-contact-heading">
        <h2 id="cs-id-contact-heading">Bring Carescope ID to your organization.</h2>
        <p>Healthcare organizations and laboratories can connect with us to talk about patient identity and authorized sharing.</p>
        <a href="mailto:hello@carescope.com" className="cs-btn cs-btn-light">
          Get in touch
          <span aria-hidden="true">→</span>
        </a>
      </section>

      <CarescopeFooter />
    </div>
  );
}
