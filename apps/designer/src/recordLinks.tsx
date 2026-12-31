import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ELECTRONIC_ORDERS } from "./components/ElectronicOrdersDialog";
import { accountById } from "./crmAccounts";
import { findSample, getSamples } from "./samples";
import { useSectionTabs, type PinnedTab } from "./sectionTabs";

export function useOpenRecord() {
  const sectionTabs = useSectionTabs();
  return (tab: Omit<PinnedTab, "id">) => {
    sectionTabs.setPresentation("tab");
    sectionTabs.pin(tab);
  };
}

export function SampleLink({ accessionId, className }: { accessionId: string; className?: string }) {
  const openRecord = useOpenRecord();
  const sample = findSample(accessionId);
  if (!sample) return <>{accessionId}</>;
  return (
    <button
      type="button"
      className={className ?? "lims-mono lims-linkish accession-link"}
      onClick={(event) => {
        event.stopPropagation();
        openRecord({ kind: "sample", recordId: sample.accessionId, title: sample.accessionId });
      }}
    >
      {sample.accessionId}
    </button>
  );
}

export function OrderLink({ orderId, className }: { orderId: string; className?: string }) {
  const openRecord = useOpenRecord();
  const sample = getSamples().find((item) => item.orderId === orderId);
  const order = ELECTRONIC_ORDERS.find((item) => item.orderId === orderId);
  if (!sample && !order) return <span className={className ?? "lims-mono"}>{orderId}</span>;
  return (
    <button
      type="button"
      className={className ?? "lims-mono lims-linkish"}
      onClick={(event) => {
        event.stopPropagation();
        if (sample) openRecord({ kind: "sample", recordId: sample.accessionId, title: sample.accessionId });
        else openRecord({ kind: "order", recordId: orderId, title: orderId });
      }}
    >
      {orderId}
    </button>
  );
}

export function ClaimLink({ claimId, className, children }: { claimId: string; className?: string; children?: ReactNode }) {
  const openRecord = useOpenRecord();
  return (
    <button
      type="button"
      className={className ?? "lims-linkish"}
      onClick={(event) => {
        event.stopPropagation();
        openRecord({ kind: "claim", recordId: claimId, title: claimId });
      }}
    >
      {children ?? claimId}
    </button>
  );
}

export function QualityLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const openRecord = useOpenRecord();
  const sample = href.match(/^\/app\/samples\/([^/?#]+)/);
  const quality = href.match(/^\/app\/quality\/([^/?#]+)\/([^/?#]+)/);
  const account = href.match(/^\/app\/connectivity\/clients\/([^/?#]+)/);
  const claim = href.match(/^\/app\/billing\/claims\/([^/?#]+)/);
  if (!sample && !quality && !account && !claim) {
    return (
      <Link className={className} to={href}>
        {children}
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={className ?? "lims-linkish"}
      onClick={(event) => {
        event.stopPropagation();
        if (sample) {
          const accessionId = decodeURIComponent(sample[1] ?? "");
          openRecord({ kind: "sample", recordId: accessionId, title: accessionId });
          return;
        }
        if (account) {
          const accountId = decodeURIComponent(account[1] ?? "");
          const record = accountById(accountId);
          openRecord({ kind: "account", recordId: accountId, title: record?.name ?? accountId });
          return;
        }
        if (claim) {
          const claimId = decodeURIComponent(claim[1] ?? "");
          openRecord({ kind: "claim", recordId: claimId, title: claimId });
          return;
        }
        const section = quality?.[1] ?? "";
        const recordId = decodeURIComponent(quality?.[2] ?? "");
        openRecord({ kind: "quality", recordId: `${section}/${recordId}`, title: recordId });
      }}
    >
      {children}
    </button>
  );
}

export function InstrumentLink({
  recordId,
  title,
  connection = false,
  className,
}: {
  recordId: string;
  title: string;
  connection?: boolean;
  className?: string;
}) {
  const openRecord = useOpenRecord();
  return (
    <button
      type="button"
      className={className ?? "lims-linkish"}
      onClick={(event) => {
        event.stopPropagation();
        openRecord({ kind: connection ? "instrument-connection" : "instrument", recordId, title });
      }}
    >
      {title}
    </button>
  );
}
