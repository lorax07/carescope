import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";

import { closeCrmRecordTab, crmListPath, listCrmRecordTabs, recordPath, subscribeCrmRecordTabs, type CrmRecordTab } from "../../crmRecordTabs";
import { useOpenRecord } from "../../recordLinks";

export function CrmAccountLink({
  accountId,
  title,
  contactId,
  className,
  children,
}: {
  accountId: string;
  title: string;
  contactId?: string;
  className?: string;
  children: ReactNode;
}) {
  const openRecord = useOpenRecord();
  return (
    <button
      type="button"
      className={className ?? "crm-record-link"}
      onClick={() => {
        if (contactId) openRecord({ kind: "contact", recordId: contactId, accountId, title });
        else openRecord({ kind: "account", recordId: accountId, title });
      }}
    >
      {children}
    </button>
  );
}

export function useCrmRecordTabs(): CrmRecordTab[] {
  const [tabs, setTabs] = useState<CrmRecordTab[]>(() => listCrmRecordTabs());
  useEffect(() => subscribeCrmRecordTabs(() => setTabs(listCrmRecordTabs())), []);
  return tabs;
}

export function CrmRecordStrip({ activeKey, panel }: { activeKey?: string; panel: "accounts" | "contacts" }) {
  const kind = panel === "contacts" ? "contact" : "account";
  const tabs = useCrmRecordTabs().filter((tab) => tab.kind === kind);
  const home = crmListPath(panel);
  const navigate = useNavigate();
  if (tabs.length === 0) return null;
  return (
    <div className="crm-record-strip subtab01" role="tablist" aria-label={panel === "contacts" ? "Open contacts" : "Open accounts"}>
      {tabs.map((tab) => {
        const on = tab.key === activeKey;
        return (
          <span key={tab.key} className={on ? "is-on" : undefined}>
            <Link to={recordPath(tab)} role="tab" aria-selected={on}>
              {tab.title}
            </Link>
            <button
              type="button"
              aria-label={`Close ${tab.title}`}
              onClick={() => {
                closeCrmRecordTab(tab.key);
                if (on) navigate(home);
              }}
            >
              ×
            </button>
          </span>
        );
      })}
    </div>
  );
}
