import type { ReactNode } from "react";
import { PriorityHeaderSlot } from "./crm/TopPriorities";
import { ScreenTitle } from "./ScreenTitle";

export function ModuleHeader({
  title,
  name,
  subtitle,
  action,
  sheet,
  id,
}: {
  title: ReactNode;
  name?: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  sheet?: ReactNode;
  id?: string;
}) {
  return (
    <>
      <header className="client-hero">
        <div className="client-hero-banner">
          <div>
            <ScreenTitle name={name} id={id}>
              {title}
            </ScreenTitle>
            {subtitle ? <small>{subtitle}</small> : null}
          </div>
          <PriorityHeaderSlot />
        </div>
        <div className="client-hero-sheet">{sheet}</div>
      </header>
      {action ? <div className="client-hero-action page-action-row">{action}</div> : null}
    </>
  );
}
