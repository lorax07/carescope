import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { SiteHeader } from "./SiteHeader";
import { REGIONS, regionById, regulationBySlug, regulationHref, regulationsFor, type RegionId, type Regulation } from "./regulations";
import "./landing.css";

function regionFor(regulation: Regulation, requested: string | null): RegionId {
  const match = regionById(requested);
  if (match && regulation.regions.includes(match.id)) return match.id;
  return regulation.regions[0];
}

export function RegulatoryPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const requested = params.get("region");
  const regulation = slug ? regulationBySlug(slug) : regulationsFor(regionById(requested)?.id ?? "eu")[0];
  if (!regulation) return <Navigate to="/" replace />;

  const region = regionFor(regulation, requested);
  const inRegion = regulationsFor(region);
  const others = inRegion.filter((item) => item.slug !== regulation.slug);

  return (
    <div className="lp-page">
      <SiteHeader />
      <article className="lp-reg-home">
        <p className="lp-rigor-kicker">2. Regulatory</p>
        <h1>{regulation.code}</h1>
        <p className="lp-reg-home-name">{regulation.name}</p>
        <p className="lp-reg-choose">Choose a region</p>
        <div className="lp-reg-regions">
          {REGIONS.map((item) => {
            const on = item.id === region;
            const target = regulation.regions.includes(item.id) ? regulation : regulationsFor(item.id)[0];
            return (
              <Link key={item.id} to={regulationHref(target.slug, item.id)} aria-current={on ? "true" : undefined} className={on ? "is-on" : undefined}>
                {item.label}
              </Link>
            );
          })}
        </div>

        <p className="lp-reg-status"><SupportedMark />Supported</p>
        <p className="lp-reg-home-about">{regulation.about}</p>

        <section className="lp-reg-meet" aria-labelledby="reg-meet-heading">
          <h2 id="reg-meet-heading">How Sequence meets it</h2>
          <p>{regulation.meets}</p>
          <ul>
            {regulation.modules.map((module) => (
              <li key={module.href}>
                <Link to={module.href}>{module.title}</Link>
                <span>{module.how}</span>
              </li>
            ))}
          </ul>
        </section>

        {others.length > 0 ? (
          <section className="lp-reg-also" aria-labelledby="reg-also-heading">
            <h2 id="reg-also-heading">Also in this region</h2>
            <div className="lp-reg-grid">
              {others.map((item) => (
                <article key={item.slug}>
                  <h3>{item.code}</h3>
                  <p className="lp-reg-status"><SupportedMark />Supported</p>
                  <p>{item.summary}</p>
                  <Link to={regulationHref(item.slug, region)} className="lp-reg-more">Learn more</Link>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </article>
    </div>
  );
}

function SupportedMark() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="#1f8a4c" />
      <path d="M4.5 8.2 6.8 10.5 11.6 5.6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
