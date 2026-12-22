import { Link } from "react-router-dom";

const TABS = [
  { id: "cases", label: "Cases", to: "/app/connectivity/tasks" },
  { id: "inbox", label: "Inbox", to: "/app/connectivity/inbox" },
  { id: "activity", label: "Activity", to: "/app/connectivity/activities" },
  { id: "issues", label: "Issues", to: "/app/connectivity/issues" },
] as const;

export type CrmCasesTab = (typeof TABS)[number]["id"];

export function CrmCasesTabs({ current }: { current: CrmCasesTab }) {
  return (
    <div className="crm-view-tabs tab01" role="tablist" aria-label="Cases">
      {TABS.map((tab) => (
        <Link
          key={tab.id}
          role="tab"
          aria-selected={current === tab.id}
          className={current === tab.id ? "is-on" : undefined}
          to={tab.to}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
