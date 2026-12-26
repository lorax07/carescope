import { AccountLink } from "./AccountTable";
import { StageConditionCell } from "./StageConditionCell";
import { SampleTatCell } from "./SampleTatCell";
import type { SampleColumnId } from "../labOperations";
import { locationColumnLabel } from "../sampleLocation";
import type { SampleRecord } from "../samples";
import type { WorkflowStage } from "../workflowStages";

export type SampleTableView = "home" | "testing" | "review" | "release";

function FolderIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="currentColor"
        d="M3.5 6.5A2.5 2.5 0 0 1 6 4h4.1a2 2 0 0 1 1.4.6l1.2 1.2H18A2.5 2.5 0 0 1 20.5 8.3v9.2A2.5 2.5 0 0 1 18 20H6a2.5 2.5 0 0 1-2.5-2.5v-11z"
      />
    </svg>
  );
}

function workflowTime(received: string, minutesAfterReceipt: number): string {
  const parsed = new Date(received.replace(" ", "T"));
  if (Number.isNaN(parsed.getTime())) return received;
  parsed.setMinutes(parsed.getMinutes() + minutesAfterReceipt);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

export function sampleTableCell(
  sample: SampleRecord,
  id: SampleColumnId,
  status = sample.status,
  onOpen?: (sample: SampleRecord) => void,
  onReceipt?: (sample: SampleRecord) => void,
  view: SampleTableView = "home",
  stages: WorkflowStage[] = [],
) {
  if (id === "accessionId") {
    return (
      <button type="button" className="lims-mono lims-linkish accession-link" onClick={() => onOpen?.(sample)}>
        {sample.accessionId}
      </button>
    );
  }
  if (id === "orderId") {
    return (
      <span className="order-id-cell">
        <span className="lims-mono">{sample.orderId}</span>
        <button
          type="button"
          className="receipt-folder"
          aria-label={`Scanned paperwork for ${sample.orderId}`}
          onClick={() => onReceipt?.(sample)}
        >
          <FolderIcon />
        </button>
      </span>
    );
  }
  if (id === "received") {
    const time =
      view === "review"
        ? workflowTime(sample.received, 120)
        : view === "release"
          ? workflowTime(sample.received, 210)
          : sample.received;
    return <span className="lims-mono muted">{time}</span>;
  }
  if (id === "client") return <AccountLink name={sample.client} dialog />;
  if (id === "matrix") return sample.matrix;
  if (id === "tests") return sample.tests;
  if (id === "priority") {
    return (
      <span
        className={`lims-badge ${
          sample.priority === "STAT" ? "danger" : sample.priority === "Rush" ? "warn" : ""
        }`}
      >
        {sample.priority}
      </span>
    );
  }
  if (id === "status") {
    return <StageConditionCell status={status} condition={sample.condition} stages={stages} />;
  }
  if (id === "tat") return <SampleTatCell sample={sample} />;
  if (id === "custody") return locationColumnLabel(sample);
  return sample.site;
}

export function sampleColumnClass(id: SampleColumnId): string | undefined {
  if (id === "accessionId") return "is-accession";
  if (id === "priority") return "is-shifted-left";
  if (id === "status") return "is-stage is-shifted-left";
  return undefined;
}
