import type { ReactNode } from "react";
import type { HealthSignal } from "../../crm";
import { CLIENT_CHAPTERS } from "../moduleChapters";
import { ModuleHeader } from "../ModuleHeader";

export const CRM_SUBNAV = CLIENT_CHAPTERS;

export function CrmModuleTitle({ title, subtitle, sheet }: { title: string; subtitle?: string; sheet?: ReactNode }) {
  return <ModuleHeader title={title} subtitle={subtitle} sheet={sheet} />;
}

export function CrmShell({
  title,
  lede,
  actions,
  sheet,
  studio,
  children,
}: {
  title: string;
  lede: string;
  actions?: ReactNode;
  sheet?: ReactNode;
  studio?: boolean;
  children: ReactNode;
}) {
  const heading = <ModuleHeader title={title} subtitle={lede} action={actions} sheet={sheet} />;
  return (
    <div className={`lims-page rcm-page${studio ? " client-studio" : ""}`}>
      {studio ? null : heading}
      {children}
    </div>
  );
}

export function CrmEmpty({ title, detail }: { title: string; detail?: string }) {
  return (
    <p className="billing-note rcm-empty">
      <strong>{title}</strong>
      {detail ? ` ${detail}` : ""}
    </p>
  );
}

export function SignalList({ items }: { items: HealthSignal[] }) {
  if (!items.length) return <p className="billing-note">No health exceptions on this account.</p>;
  return (
    <ul className="rcm-exceptions">
      {items.map((item) => (
        <li key={item.code}>
          <b>
            {item.code}: {item.message}
          </b>
          <span>Why: {item.why}</span>
          <span>Next: {item.action}</span>
          <span>Owner: {item.owner}</span>
        </li>
      ))}
    </ul>
  );
}
