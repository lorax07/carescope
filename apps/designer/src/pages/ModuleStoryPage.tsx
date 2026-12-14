import { Link, Navigate, useParams } from "react-router-dom";
import { moduleBySlug } from "./marketingModules";
import { SiteHeader } from "./SiteHeader";
import "./landing.css";

export function ModuleStoryPage() {
  const { slug } = useParams();
  const module = moduleBySlug(slug);
  if (!module) return <Navigate to="/" replace />;

  const shortName = module.title.replace(/^Sequence /, "");

  return (
    <div className="lp-page">
      <SiteHeader />
      <article className="lp-section lp-module">
        <div className="lp-section-inner">
          <header className="lp-module-hero">
            <div className="lp-module-copy">
              <h1>{module.headline}</h1>
              <p>{module.lede}</p>
              <Link to={module.appPath} className="lp-nav-solid">
                Try {shortName} free for 30 days
              </Link>
            </div>
            <img src={module.photo} alt="" />
          </header>
          <div className="lp-story">
            <section>
              <h2>The problem</h2>
              <p>{module.problem}</p>
            </section>
            <section className="is-answer">
              <h2>How {module.title} answers it</h2>
              <p>{module.solution}</p>
              <ul>
                {module.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          </div>
        </div>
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
