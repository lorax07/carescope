import { useMemo } from "react";
import { Navigate } from "react-router-dom";
import { ModuleHeader } from "../ModuleHeader";
import { StudioLink, RevenueChart, paymentBars } from "../crm/clientStudio";
import { MIGRATION_TEMPLATES } from "./migrationModel";
import { MigrationEnginePage } from "./MigrationEngine";
import { DB_TYPES, useMurmurSnapshot } from "./murmurEngine";

export function MigrationPage({ section }: { section?: string }) {
  if (section && section !== "engine") return <Navigate to="/app/migration/engine" replace />;
  return (
    <div className={`lims-page connect-studio${section === "engine" ? "" : " client-studio"}`}>
      <ModuleHeader title="Murmur" subtitle="Move a laboratory database onto Sequence, one template and one table at a time." />
      {section === "engine" ? <MigrationEnginePage /> : <MurmurHome />}
    </div>
  );
}

function MurmurHome() {
  const { recent } = useMurmurSnapshot();
  const activity = useMemo(() => {
    const dated = recent.map((item) => ({ at: `${item.iso} 09:00`, cents: 1 }));
    const latest = dated.map((item) => item.at).sort().at(-1) ?? "2026-11-18 09:00";
    const [year, month] = latest.split("-").map(Number);
    const label = new Date(year, (month || 1) - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
    return { series: paymentBars(dated, year, month || 1), label };
  }, [recent]);
  return (
    <div className="client-home">
      <div className="client-kpis">
        <StudioLink to="/app/migration/engine">
          <header><span>Recent connections</span><em className="is-up">+{recent.length}</em></header>
          <strong>{recent.length}</strong>
          <small>Open Migration Engine</small>
        </StudioLink>
        <StudioLink to="/app/migration/engine">
          <header><span>Templates</span><em className="is-up">Ready</em></header>
          <strong>{MIGRATION_TEMPLATES.length}</strong>
          <small>Sunquest, Beaker, LabWare, STARLIMS, Orchard</small>
        </StudioLink>
        <StudioLink to="/app/migration/engine">
          <header><span>Database types</span><em className="is-up">Paired</em></header>
          <strong>{DB_TYPES.length}</strong>
          <small>Incompatible pairs stay grey</small>
        </StudioLink>
      </div>
      <section className="client-card client-analytics" aria-label="Connections this month">
        <header>
          <h2>Connections</h2>
          <div>
            <span className="client-legend"><i /> Connections</span>
            <b>{activity.label}</b>
          </div>
        </header>
        <RevenueChart series={activity.series} format="count" />
      </section>
      <section className="murmur-recent" aria-label="Recent connections">
        <h2>Recent connections</h2>
        <ul>
          {recent.map((item) => (
            <li key={item.id}>
              <strong>{item.title}</strong>
              <span>{item.detail}</span>
              <small>{item.at}</small>
              <small className="murmur-initials">{item.initials}</small>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
