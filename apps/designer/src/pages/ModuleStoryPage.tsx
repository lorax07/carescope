import { Link, Navigate, useParams } from "react-router-dom";
import { moduleBySlug, moduleStory } from "./marketingModules";
import { SiteHeader } from "./SiteHeader";
import "./landing.css";

export function ModuleStoryPage() {
  const { slug } = useParams();
  const module = moduleBySlug(slug);
  if (!module) return <Navigate to="/" replace />;

  const story = moduleStory(module.slug);
  const shortName = module.title.replace(/^Sequence /, "");

  return (
    <div className="lp-page">
      <SiteHeader />
      <article className={`lp-module is-${module.slug}`}>
        <header className="lp-module-hero">
          <div className="lp-module-copy">
            <p className="lp-rigor-kicker">{module.title}</p>
            <h1>{module.headline}</h1>
            <p>{module.lede}</p>
            <Link to={module.appPath} className="lp-pill lp-pill-dark">
              Try {shortName} free for 30 days
            </Link>
          </div>
          <img src={module.photo} alt="" />
        </header>

        <ul className="lp-mod-covers" aria-label={`${shortName} covers`}>
          {story.covers.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        <section className="lp-mod-drive" aria-labelledby="module-drive-heading">
          <h2 id="module-drive-heading">
            {story.driveLead}
            <span>{story.driveAccent}</span>
          </h2>
          <ol>
            {story.benefits.map((benefit, index) => (
              <li key={benefit.title}>
                <span className="lp-mod-num">{String(index + 1).padStart(2, "0")}</span>
                <h3>{benefit.title}</h3>
                <p>{benefit.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="lp-mod-results" aria-labelledby="module-results-heading">
          <h2 id="module-results-heading">
            {story.resultsLead}
            <span>{story.resultsAccent}</span>
          </h2>
          <div className="lp-mod-results-card">
            <div className="lp-mod-results-copy">
              <p className="lp-rigor-kicker">{story.resultsKicker}</p>
              <h3>{story.resultsHeading}</h3>
              <ul>
                {story.results.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="lp-mod-stage">
              <p>{story.pathRoot}</p>
              <div>
                {story.pathSteps.map((step, index) => (
                  <span key={step}>
                    <small>{String(index + 1).padStart(2, "0")}</small>
                    {step}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="lp-mod-split">
            <div className="lp-mod-path">
              <p className="lp-rigor-kicker">Path</p>
              <div className="lp-mod-path-box">
                <strong>{story.pathRoot}</strong>
                <ol>
                  {story.pathSteps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
            <div className="lp-mod-see">
              <p className="lp-rigor-kicker">Visibility</p>
              <h3>{story.seeTitle}</h3>
              <ul>
                {story.see.map((item) => (
                  <li key={item.title}>
                    <strong>{item.title}</strong>
                    <span>{item.body}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </article>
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
