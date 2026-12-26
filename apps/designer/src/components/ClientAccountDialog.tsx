import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { accountByName } from "../crmAccounts";
import { CrmClientAccountScreen } from "../pages/crm/CrmClientDetailPage";
import { useSectionTabs } from "../sectionTabs";

type ClientAccountDialogValue = {
  openClientAccount: (name: string) => void;
};

const ClientAccountDialogContext = createContext<ClientAccountDialogValue | null>(null);

export function ClientAccountDialogProvider({ children }: { children: ReactNode }) {
  const [clientName, setClientName] = useState<string | null>(null);
  const value = useMemo<ClientAccountDialogValue>(() => ({
    openClientAccount(name) {
      setClientName(name);
    },
  }), []);

  return (
    <ClientAccountDialogContext.Provider value={value}>
      {children}
      {clientName ? <ClientAccountDialog name={clientName} onClose={() => setClientName(null)} /> : null}
    </ClientAccountDialogContext.Provider>
  );
}

export function useClientAccountDialog(): ClientAccountDialogValue | null {
  return useContext(ClientAccountDialogContext);
}

function ClientAccountDialog({ name, onClose }: { name: string; onClose: () => void }) {
  const sectionTabs = useSectionTabs();
  const account = accountByName(name);
  const title = account?.name ?? name;

  return (
    <div className="lims-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="lims-modal lims-modal-wide client-account-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="client-account-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="lims-dialog-bar">
          <h2 id="client-account-dialog-title">{title}</h2>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!account}
            onClick={() => {
              if (!account) return;
              sectionTabs.pin({ kind: "account", recordId: account.id, title: account.name });
              sectionTabs.setPresentation("screen");
              onClose();
            }}
          >
            Full view
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>
        {account ? <CrmClientAccountScreen accountId={account.id} embedded /> : <p className="billing-note">This client is not in the current tenant.</p>}
      </div>
    </div>
  );
}
