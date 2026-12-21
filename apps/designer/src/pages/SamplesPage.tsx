import { useState } from "react";
import { Link } from "react-router-dom";
import { SampleDetailBody } from "./SampleDetailPage";
import { ModuleHeader } from "./ModuleHeader";
import { SectionTabStrip, useSectionTabs } from "../sectionTabs";
import { AccountLink } from "../components/AccountTable";
import { ElectronicOrdersDialog } from "../components/ElectronicOrdersDialog";
import { ReceiptFormDialog } from "../components/ReceiptFormDialog";
import { LogSampleDialog } from "../components/ReceiveSampleDialog";
import { ResultWindow } from "../components/ResultWindow";
import { SampleResultButton } from "../components/SampleResultButton";
import { SampleTatCell } from "../components/SampleTatCell";
import { SampleRowMenu } from "../components/SampleRowMenu";
import { StartTestingWorkflow } from "../components/StartTestingWorkflow";
import { CURRENT_RUNS } from "../testingRuns";
import { Filter01 } from "../components/Filter01";
import { filter01Match } from "../filter01";
import { priorityRank, useLabOperations, type LabMenuView, type SampleColumnId } from "../labOperations";
import { useProfileColumns } from "../profileColumns";
import { StageConditionCell } from "../components/StageConditionCell";
import { isSampleFlagged, reasonsForSample, useResultFlags } from "../resultFlags";
import {
  approveSamples,
  CONDITION_LABEL,
  isOnHold,
  isResulted,
  reviewStatus,
  testNames,
  useReviewApprovals,
  useSamples,
  type SampleCondition,
  type SampleRecord,
} from "../samples";
import { matchesConditionFilter, matchesQuickFilter, type QuickFilter } from "../sampleFilters";
import { useWorkflowStages } from "../workflowStages";

const CONDITION_OPTIONS = Object.entries(CONDITION_LABEL) as [SampleCondition, string][];

type SampleView = Exclude<LabMenuView, "overview" | "instruments">;

const VIEW_COPY: Record<SampleView, { eyebrow: string; title: string; lede: string }> = {
  home: {
    eyebrow: "Sequence Operations",
    title: "Home",
    lede: "Receive, prioritize, and move samples. The list follows the priority order set in Workflow Designer.",
  },
  testing: {
    eyebrow: "Sequence Operations",
    title: "Testing",
    lede: "Samples currently in testing.",
  },
  review: {
    eyebrow: "Sequence Operations",
    title: "Review",
    lede: "Samples with results, ready for review.",
  },
  release: {
    eyebrow: "Sequence Operations",
    title: "Release",
    lede: "Samples released from the laboratory.",
  },
};

function matchesView(sample: SampleRecord, view: SampleView, approved: Set<string>): boolean {
  if (view === "home") return true;
  if (view === "testing") return sample.status === "testing";
  if (view === "review") return sample.status === "review" && isResulted(sample) && !approved.has(sample.accessionId);
  return sample.status === "released" || approved.has(sample.accessionId);
}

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

function cell(
  sample: SampleRecord,
  id: SampleColumnId,
  status = sample.status,
  onOpen?: (sample: SampleRecord) => void,
  onReceipt?: (sample: SampleRecord) => void,
  view: SampleView = "home",
  stages: ReturnType<typeof useWorkflowStages> = [],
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
  if (id === "client") return <AccountLink name={sample.client} />;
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
  if (id === "custody") return sample.custody;
  return sample.site;
}

function columnClass(id: SampleColumnId): string | undefined {
  if (id === "accessionId") return "is-accession";
  if (id === "priority") return "is-shifted-left";
  if (id === "status") return "is-stage is-shifted-left";
  return undefined;
}

export function SamplesPage({ view = "home" }: { view?: SampleView }) {
  const { priorities, menu, columns, buttons } = useLabOperations();
  const { visible, moveColumn } = useProfileColumns(columns);
  const stages = useWorkflowStages();
  const approved = useReviewApprovals();
  const planted = useResultFlags();
  const sectionTabs = useSectionTabs();
  const samples = useSamples();
  const [openSample, setOpenSample] = useState<SampleRecord | null>(null);
  const [receiptSample, setReceiptSample] = useState<SampleRecord | null>(null);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [statusFilters, setStatusFilters] = useState<QuickFilter[]>([]);
  const [conditionFilters, setConditionFilters] = useState<SampleCondition[]>([]);
  const [locationFilters, setLocationFilters] = useState<string[]>([]);
  const [reviewModes, setReviewModes] = useState<Array<"individual" | "batch">>([]);
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const [resultWindow, setResultWindow] = useState<{ samples: SampleRecord[]; authorize: boolean } | null>(null);
  const [testFilters, setTestFilters] = useState<string[]>([]);
  const [clientFilters, setClientFilters] = useState<string[]>([]);
  const [rowQuery, setRowQuery] = useState("");
  const [testingOpen, setTestingOpen] = useState(false);
  const copy = VIEW_COPY[view];
  const title = menu.find((item) => item.view === view)?.label || copy.title;
  const contextRows = samples.filter((sample) => matchesView(sample, view, approved));
  const testOptions = [...new Set(contextRows.flatMap(testNames))].sort();
  const clientOptions = [...new Set(contextRows.map((sample) => sample.client))].sort();
  const locationOptions = [...new Set(contextRows.map((sample) => sample.custody).filter(Boolean))].sort();
  const rows = contextRows
    .filter((sample) => statusFilters.length === 0 || statusFilters.some((item) => matchesQuickFilter(sample, item)))
    .filter((sample) => matchesConditionFilter(sample, conditionFilters))
    .filter((sample) => testFilters.length === 0 || testFilters.some((test) => testNames(sample).includes(test)))
    .filter((sample) => clientFilters.length === 0 || clientFilters.includes(sample.client))
    .filter((sample) => locationFilters.length === 0 || locationFilters.includes(sample.custody))
    .filter((sample) => filter01Match(Object.values(sample).join(" "), rowQuery))
    .sort((a, b) => priorityRank(a.priority, priorities) - priorityRank(b.priority, priorities));
  const reviewRows =
    reviewModes.length === 0 || reviewModes.length === 2
      ? rows
      : reviewModes[0] === "individual"
        ? rows.filter((sample) => !sample.batchId)
        : rows.filter((sample) => sample.batchId);
  const batches = [...new Set(reviewRows.map((sample) => sample.batchId).filter(Boolean))] as string[];
  const listed = view === "review" ? reviewRows : rows;
  const approveTarget = view === "review" ? listed.filter((sample) => checked.has(sample.accessionId)) : [];
  const allListedChecked = listed.length > 0 && listed.every((sample) => checked.has(sample.accessionId));

  function toggleChecked(id: string) {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleMany(ids: string[], on: boolean) {
    setChecked((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  const pageButtons = buttons.filter((button) => button.enabled && button.views.includes(view) && button.id !== "viewResults");
  const viewResultsButton = buttons.find((button) => button.id === "viewResults");

  function resultButton(sample: SampleRecord) {
    if (!viewResultsButton?.enabled) return null;
    return (
      <SampleResultButton
        sample={sample}
        label={viewResultsButton.label}
        onOpen={(item) => setResultWindow({ samples: [item], authorize: true })}
      />
    );
  }

  function runButton(id: string) {
    if (id === "receive") setReceiveOpen(true);
    if (id === "logSample") setLogOpen(true);
    if (id === "createBatch") {
      setTestingOpen(true);
    }
    if (id === "completeReview" && approveTarget.length > 0) {
      setResultWindow({ samples: approveTarget, authorize: true });
    }
  }

  const open = samples.filter((sample) => sample.status !== "released").sort(
    (a, b) => priorityRank(a.priority, priorities) - priorityRank(b.priority, priorities)
  );
  const workQueues = [
    {
      title: "Waiting to start",
      hint: "Received and still at intake",
      rows: open.filter((sample) => sample.status === "received" || sample.status === "accessioning"),
    },
    {
      title: "STAT on the floor",
      hint: "Highest priority still open",
      rows: open.filter((sample) => sample.priority === "STAT"),
    },
    {
      title: "Blocked",
      hint: "On hold until the location issue or deviation clears",
      rows: open.filter((sample) => isOnHold(sample)),
    },
  ];
  const quickFilters =
    view === "release"
      ? [{ id: "all" as QuickFilter, label: "Ready for Release" }, ...priorities.map((priority) => ({ id: `priority:${priority}` as QuickFilter, label: priority }))]
      : view === "testing"
        ? [{ id: "all" as QuickFilter, label: "In Testing" }]
        : view === "home"
          ? stages.map((stage) => ({ id: `stage:${stage.id}` as QuickFilter, label: stage.label }))
          : [];
  return (
    <div className="lims-page">
      <ModuleHeader
        title={title}
        subtitle={copy.lede}
        action={
          <div className="lims-page-actions">
            {pageButtons.map((button) => {
              const primary = button.id === "receive" || button.id === "createBatch" || button.id === "completeReview";
              return (
              <button
                key={button.id}
                type="button"
                className={primary ? "btn btn-primary" : "btn"}
                disabled={button.id === "completeReview" && approveTarget.length === 0}
                onClick={() => runButton(button.id)}
              >
                {view === "testing" && button.id === "createBatch" ? "Start Testing" : button.label}
              </button>
              );
            })}
          </div>
        }
      />
      <SectionTabStrip mainLabel={title} />

      {view === "home" ? (
        <div className="sample-work-grid">
          {workQueues.map((queue) => (
            <section key={queue.title} className="lims-panel">
              <div className="lims-panel-head">
                <h2>
                  {queue.title} <span className="lims-count">{queue.rows.length}</span>
                </h2>
              </div>
              <p className="sample-work-hint">{queue.hint}</p>
              <ul className="lims-list">
                {queue.rows.map((sample) => (
                  <li key={sample.accessionId}>
                    <input
                      type="checkbox"
                      className="lims-row-check"
                      aria-label={`Select ${sample.accessionId}`}
                      checked={checked.has(sample.accessionId)}
                      onChange={() => toggleChecked(sample.accessionId)}
                    />
                    <div>
                      <b>
                        <button type="button" className="instrument-link" onClick={() => setOpenSample(sample)}>
                          {sample.accessionId}
                        </button>
                      </b>
                      <small>
                        <AccountLink name={sample.client} /> · {sample.tests}
                      </small>
                    </div>
                    {resultButton(sample)}
                    <span className="lims-badge">{sample.site}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}

      {view === "testing" ? (
        <section className="lims-panel current-runs-panel">
          <div className="lims-panel-head">
            <div>
              <p className="lims-eyebrow">Live instrument work</p>
              <h2>Current run sequences <span className="lims-count">{CURRENT_RUNS.length}</span></h2>
            </div>
          </div>
          <div className="current-run-list">
            {CURRENT_RUNS.map((run) => (
              <button
                type="button"
                key={run.id}
                onClick={() => sectionTabs.pin({ kind: "run", recordId: run.id, title: run.id })}
              >
                <span className="run-live-dot" aria-hidden="true" />
                <b>{run.id}</b>
                <span>{run.method}</span>
                <span>{run.sampleIds.length} sample{run.sampleIds.length === 1 ? "" : "s"}</span>
                <strong>{run.steps[run.currentStep]}</strong>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <Filter01
        label="Samples"
        scope={`samples-${view}`}
        placeholder="Search by sample ID, test, or patient..."
        query={rowQuery}
        onQuery={setRowQuery}
        options={[
          ...testOptions.map((name) => ({ id: `test:${name}`, label: name, category: "Tests" })),
          ...clientOptions.map((name) => ({ id: `client:${name}`, label: name, category: "Clients" })),
          ...(view === "review"
            ? [
                { id: "review:individual", label: "Individual", category: "Review" },
                { id: "review:batch", label: "Batch", category: "Review" },
              ]
            : quickFilters.filter((item) => item.id !== "all").map((item) => ({ id: `status:${item.id}`, label: item.label, category: "Status" }))),
          ...CONDITION_OPTIONS.map(([id, name]) => ({ id: `condition:${id}`, label: name, category: "Condition" })),
          ...locationOptions.map((name) => ({ id: `location:${name}`, label: name, category: "Locations" })),
        ]}
        selected={[
          ...testFilters.map((name) => `test:${name}`),
          ...clientFilters.map((name) => `client:${name}`),
          ...statusFilters.map((id) => `status:${id}`),
          ...conditionFilters.map((id) => `condition:${id}`),
          ...locationFilters.map((name) => `location:${name}`),
          ...reviewModes.map((id) => `review:${id}`),
        ]}
        onChange={(ids) => {
          setTestFilters(ids.filter((id) => id.startsWith("test:")).map((id) => id.slice(5)));
          setClientFilters(ids.filter((id) => id.startsWith("client:")).map((id) => id.slice(7)));
          setStatusFilters(ids.filter((id) => id.startsWith("status:")).map((id) => id.slice(7) as QuickFilter));
          setConditionFilters(ids.filter((id) => id.startsWith("condition:")).map((id) => id.slice(10) as SampleCondition));
          setLocationFilters(ids.filter((id) => id.startsWith("location:")).map((id) => id.slice(9)));
          setReviewModes(ids.filter((id) => id.startsWith("review:")).flatMap((id) => {
            const mode = id.slice(7);
            return mode === "individual" || mode === "batch" ? [mode] : [];
          }));
        }}
      />

      <section className="lims-panel">
        <div className="lims-table-wrap">
          <table className="lims-table">
            <thead>
              <tr>
                <th className="lims-check">
                  <input
                    type="checkbox"
                    aria-label="Select all samples"
                    checked={allListedChecked}
                    onChange={() => toggleMany(listed.map((sample) => sample.accessionId), !allListedChecked)}
                  />
                </th>
                {view === "review" ? <th>Review type</th> : null}
                {visible.map((column) => (
                  <th
                    key={column.id}
                    className={columnClass(column.id)}
                    draggable
                    title="Drag to rearrange columns for your profile"
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/column-id", column.id);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      const from = event.dataTransfer.getData("text/column-id") as SampleColumnId;
                      if (from) moveColumn(from, column.id);
                    }}
                  >
                    {column.id === "received" && view === "review"
                      ? "Test Complete"
                      : column.id === "received" && view === "release"
                        ? "Review"
                        : column.label}
                  </th>
                ))}
                {view === "review" ? <th>Flag</th> : null}
                <th>Result</th>
                <th className="sample-row-menu-head"><span className="sr-only">Row actions</span></th>
              </tr>
            </thead>
            <tbody>
              {view === "review" && reviewModes.length === 1 && reviewModes[0] === "batch"
                ? batches.length === 0
                  ? (
                    <tr>
                      <td className="lims-empty" colSpan={(visible.length || 1) + 5}>
                        No batches are ready for review.
                      </td>
                    </tr>
                  )
                  : batches.map((batchId) =>
                      reviewRows
                        .filter((sample) => sample.batchId === batchId)
                        .map((sample, index, group) => (
                          <tr
                            key={sample.accessionId}
                            className={`${checked.has(sample.accessionId) ? "is-selected" : ""} ${
                              isSampleFlagged(sample.accessionId, planted) ? "is-flagged" : ""
                            }`}
                          >
                            <td className="lims-check">
                              <input
                                type="checkbox"
                                aria-label={`Select ${sample.accessionId}`}
                                checked={checked.has(sample.accessionId)}
                                onChange={() => toggleChecked(sample.accessionId)}
                              />
                            </td>
                            {index === 0 ? (
                              <td className="lims-batch" rowSpan={group.length}>
                                <input
                                  type="checkbox"
                                  aria-label={`Select batch ${batchId}`}
                                  checked={group.every((item) => checked.has(item.accessionId))}
                                  onChange={() =>
                                    toggleMany(
                                      group.map((item) => item.accessionId),
                                      !group.every((item) => checked.has(item.accessionId))
                                    )
                                  }
                                />
                                Batch · {batchId}
                              </td>
                            ) : null}
                            {visible.map((column) => (
                              <td key={column.id} className={columnClass(column.id)}>
                                {cell(sample, column.id, reviewStatus(sample, approved), setOpenSample, setReceiptSample, view, stages)}
                              </td>
                            ))}
                            <td>{reasonsForSample(sample.accessionId, planted).join(", ")}</td>
                            <td>{resultButton(sample)}</td>
                            <td>
                              <SampleRowMenu sample={sample} onOpen={setOpenSample} onReceipt={setReceiptSample} onResults={(item) => setResultWindow({ samples: [item], authorize: true })} />
                            </td>
                          </tr>
                        ))
                    )
                : (view === "review" ? reviewRows : rows).length === 0
                  ? (
                    <tr>
                      <td className="lims-empty" colSpan={(visible.length || 1) + (view === "review" ? 5 : 3)}>
                        {view === "review" ? "No completed samples are ready for review." : "No samples match this filter."}
                      </td>
                    </tr>
                  )
                  : (view === "review" ? reviewRows : rows).map((sample) => (
                      <tr
                        key={sample.accessionId}
                        className={`${checked.has(sample.accessionId) ? "is-selected" : ""} ${
                          view === "review" && isSampleFlagged(sample.accessionId, planted) ? "is-flagged" : ""
                        }`}
                      >
                        <td className="lims-check">
                          <input
                            type="checkbox"
                            aria-label={`Select ${sample.accessionId}`}
                            checked={checked.has(sample.accessionId)}
                            onChange={() => toggleChecked(sample.accessionId)}
                          />
                        </td>
                        {view === "review" ? (
                          <td>
                            <span className={`review-type ${sample.batchId ? "is-batch" : "is-individual"}`}>
                              {sample.batchId ? `Batch · ${sample.batchId}` : "Individual"}
                            </span>
                          </td>
                        ) : null}
                        {visible.map((column) => (
                          <td key={column.id} className={columnClass(column.id)}>
                            {cell(sample, column.id, reviewStatus(sample, approved), setOpenSample, setReceiptSample, view, stages)}
                          </td>
                        ))}
                        {view === "review" ? (
                          <td>{reasonsForSample(sample.accessionId, planted).join(", ")}</td>
                        ) : null}
                        <td>{resultButton(sample)}</td>
                        <td>
                          <SampleRowMenu sample={sample} onOpen={setOpenSample} onReceipt={setReceiptSample} onResults={(item) => setResultWindow({ samples: [item], authorize: true })} />
                        </td>
                      </tr>
                    ))}
            </tbody>
          </table>
        </div>
      </section>

      {receiveOpen ? (
        <ElectronicOrdersDialog
          onClose={() => setReceiveOpen(false)}
          onReceived={(received) => {
            setReceiveOpen(false);
            setOpenSample(received.at(-1) ?? null);
          }}
        />
      ) : null}

      {logOpen ? (
        <LogSampleDialog
          onClose={() => setLogOpen(false)}
          onLogged={(sample) => {
            setLogOpen(false);
            setOpenSample(sample);
          }}
        />
      ) : null}

      {receiptSample ? <ReceiptFormDialog sample={receiptSample} onClose={() => setReceiptSample(null)} /> : null}

      {openSample ? (
        <div className="lims-modal-backdrop" role="presentation" onClick={() => setOpenSample(null)}>
          <div className="lims-modal lims-modal-wide" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <div className="lims-dialog-bar">
              <h2>Sample Details</h2>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  sectionTabs.pin({ kind: "sample", recordId: openSample.accessionId, title: openSample.accessionId });
                  setOpenSample(null);
                }}
              >
                Tab screen
              </button>
              <button type="button" className="btn" onClick={() => setOpenSample(null)}>
                Close
              </button>
            </div>
            <SampleDetailBody sample={openSample} showBack={false} showTitle={false} />
          </div>
        </div>
      ) : null}

      {testingOpen ? (
        <div className="lims-modal-backdrop" role="presentation" onClick={() => setTestingOpen(false)}>
          <div className="lims-modal lims-modal-wide start-testing-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <StartTestingWorkflow
              pool={samples.filter((sample) =>
                sample.status === "received" ||
                sample.status === "accessioning" ||
                sample.status === "processing" ||
                sample.status === "testing"
              )}
              onClose={() => setTestingOpen(false)}
              onTab={() => {
                sectionTabs.pin({ kind: "testing", recordId: "new", title: "Start Testing" });
                setTestingOpen(false);
              }}
            />
          </div>
        </div>
      ) : null}

      {resultWindow ? (
        <ResultWindow
          samples={resultWindow.samples}
          authorize={resultWindow.authorize}
          onAuthorize={() => {
            const ids = resultWindow.samples
              .map((sample) => sample.accessionId)
              .filter((id) => !isSampleFlagged(id, planted));
            approveSamples(ids);
            toggleMany(ids, false);
            setResultWindow(null);
          }}
          onClose={() => setResultWindow(null)}
        />
      ) : null}

      <p className="lims-footnote">
        Sample events can trigger Carescope workflows —{" "}
        <Link to="/app/design/library">configure automations</Link> for receive, assign, review, and
        CoA release.
      </p>
    </div>
  );
}
