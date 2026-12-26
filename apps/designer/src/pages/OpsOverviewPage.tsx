import { useEffect, useMemo, useRef, useState } from "react";
import { Filter01 } from "../components/Filter01";
import { ReceiptFormDialog } from "../components/ReceiptFormDialog";
import { SampleLocationDialog } from "../components/SampleLocationDialog";
import { StageGlyph } from "../components/StageConditionCell";
import { conditionFilterIcon, stageFilterIcon } from "../components/sampleFilterIcons";
import { filter01Match } from "../filter01";
import { priorityRank, useLabOperations, type SampleColumnId } from "../labOperations";
import { useProfileColumns } from "../profileColumns";
import { buttonFormat1 } from "../buttonFormat1";
import { ResultWindow } from "../components/ResultWindow";
import { SampleResultButton } from "../components/SampleResultButton";
import { SampleRowMenu } from "../components/SampleRowMenu";
import { sampleColumnClass, sampleTableCell } from "../components/sampleTableCells";
import { matchesConditionFilter, matchesQuickFilter, type QuickFilter } from "../sampleFilters";
import {
  CONDITION_LABEL,
  isOnHold,
  testNames,
  useSamples,
  type SampleCondition,
  type SampleRecord,
} from "../samples";
import { useWorkflowStages, type WorkflowStage } from "../workflowStages";
import { nextChartZoom } from "./crm/clientStudio";
import { ModuleHeader } from "./ModuleHeader";
import { SampleDetailBody } from "./SampleDetailPage";
import { SectionTabStrip, useSectionTabs } from "../sectionTabs";

const CONDITION_OPTIONS = Object.entries(CONDITION_LABEL) as [SampleCondition, string][];

const WEEK = {
  tat: "18.4 h",
  onTime: "94%",
  released: "126",
};

const CHART_YEAR = 2026;
const CHART_MONTH = 7;

const CONDITION_TONES: ChartTone[] = [
  { id: "normal", label: CONDITION_LABEL.normal, color: "#7ddec0" },
  { id: "on_hold", label: CONDITION_LABEL.on_hold, color: "#f0a202" },
  { id: "problem", label: CONDITION_LABEL.problem, color: "#e07a3d" },
  { id: "cancelled", label: CONDITION_LABEL.cancelled, color: "#98a2b3" },
  { id: "rejected", label: CONDITION_LABEL.rejected, color: "#ef4444" },
];

const PRIORITY_TONES: ChartTone[] = [
  { id: "STAT", label: "STAT", color: "#ef4444" },
  { id: "Rush", label: "Rush", color: "#f0a202" },
  { id: "Routine", label: "Routine", color: "#7b6cf6" },
];

type ChartTone = { id: string; label: string; color: string };
type ChartPick = { stage?: string; condition?: string; priority?: string };

function sampleMatchesPick(sample: SampleRecord, pick: ChartPick): boolean {
  if (pick.stage && sample.status !== pick.stage) return false;
  if (pick.condition && sample.condition !== pick.condition) return false;
  if (pick.priority && sample.priority !== pick.priority) return false;
  return true;
}

function pickIsOn(pick: ChartPick): boolean {
  return Boolean(pick.stage || pick.condition || pick.priority);
}

function receivedDay(value: string): number | null {
  const [date] = value.split(" ");
  const [year, month, day] = (date ?? "").split("-").map(Number);
  if (year !== CHART_YEAR || month !== CHART_MONTH || !day) return null;
  return day;
}

function toneCounts(samples: SampleRecord[], tones: ChartTone[], pick: (sample: SampleRecord) => string): Map<string, number> {
  const counts = new Map(tones.map((tone) => [tone.id, 0]));
  for (const sample of samples) {
    const id = pick(sample);
    if (counts.has(id)) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

function toneSummary(samples: SampleRecord[], tones: ChartTone[], pick: (sample: SampleRecord) => string): string {
  const counts = toneCounts(samples, tones, pick);
  return tones
    .filter((tone) => (counts.get(tone.id) ?? 0) > 0)
    .map((tone) => `${tone.label} ${counts.get(tone.id)}`)
    .join(", ");
}

export function OpsOverviewPage() {
  const { menu, columns, priorities, buttons } = useLabOperations();
  const { visible: visibleColumns, moveColumn } = useProfileColumns(columns);
  const samples = useSamples();
  const stages = useWorkflowStages();
  const sectionTabs = useSectionTabs();
  const title = menu.find((item) => item.view === "overview")?.label || "Lab Operations";
  const [statusFilters, setStatusFilters] = useState<QuickFilter[]>([]);
  const [conditionFilters, setConditionFilters] = useState<SampleCondition[]>([]);
  const [locationFilters, setLocationFilters] = useState<string[]>([]);
  const [testFilters, setTestFilters] = useState<string[]>([]);
  const [clientFilters, setClientFilters] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [checked, setChecked] = useState<Set<string>>(() => new Set());
  const [pick, setPick] = useState<ChartPick>({});
  const [openSample, setOpenSample] = useState<SampleRecord | null>(null);
  const [receiptSample, setReceiptSample] = useState<SampleRecord | null>(null);
  const [locationSample, setLocationSample] = useState<SampleRecord | null>(null);
  const [resultSample, setResultSample] = useState<SampleRecord | null>(null);
  const viewResultsButton = buttons.find((button) => button.id === "viewResults");
  const open = samples.filter((sample) => sample.status !== "released");
  const hold = open.filter(isOnHold);
  const stageTones = useMemo<ChartTone[]>(
    () => stages.map((stage) => ({ id: stage.id, label: stage.label, color: stage.color })),
    [stages],
  );
  const chartDays = useMemo(() => {
    const days = new Date(CHART_YEAR, CHART_MONTH, 0).getDate();
    const columns = Array.from({ length: days }, () => [] as SampleRecord[]);
    for (const sample of samples) {
      const day = receivedDay(sample.received);
      if (day && day <= days) columns[day - 1]?.push(sample);
    }
    const order = new Map(stageTones.map((tone, index) => [tone.id, index]));
    return columns.map((column) => [...column].sort((a, b) => (order.get(a.status) ?? 99) - (order.get(b.status) ?? 99)));
  }, [samples, stageTones]);
  const chartRows = useMemo(() => {
    const chosen = pickIsOn(pick);
    return chosen ? samples.filter((sample) => sampleMatchesPick(sample, pick)) : open;
  }, [open, pick, samples]);
  const testOptions = [...new Set(chartRows.flatMap(testNames))].sort();
  const clientOptions = [...new Set(chartRows.map((sample) => sample.client))].sort();
  const locationOptions = [...new Set(chartRows.map((sample) => sample.custody).filter(Boolean))].sort();
  const visible = useMemo(() => {
    return chartRows
      .filter((sample) => statusFilters.length === 0 || statusFilters.some((item) => matchesQuickFilter(sample, item)))
      .filter((sample) => matchesConditionFilter(sample, conditionFilters))
      .filter((sample) => testFilters.length === 0 || testFilters.some((test) => testNames(sample).includes(test)))
      .filter((sample) => clientFilters.length === 0 || clientFilters.includes(sample.client))
      .filter((sample) => locationFilters.length === 0 || locationFilters.includes(sample.custody))
      .filter((sample) => filter01Match(Object.values(sample).join(" "), query))
      .sort((a, b) => priorityRank(a.priority, priorities) - priorityRank(b.priority, priorities));
  }, [chartRows, clientFilters, conditionFilters, locationFilters, priorities, query, statusFilters, testFilters]);
  const allListedChecked = visible.length > 0 && visible.every((sample) => checked.has(sample.accessionId));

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
  const togglePick = (key: keyof ChartPick, id: string) => {
    setPick((current) => ({ ...current, [key]: current[key] === id ? undefined : id }));
  };

  return (
    <div className="lims-page rcm-page client-studio">
      <div className="client-overview-head">
        <ModuleHeader
          title={title}
          subtitle="Shift view of the queue, turnaround, and what is stuck. Sample work stays on Home."
        />
      </div>
      <SectionTabStrip mainLabel={title} />
      <div className="client-home">
        <div className="client-home-main">
          <section className="client-card client-analytics queue-activity">
            <header>
              <h2>Overview</h2>
              <div>
                <span className="client-legend is-peak"><i /> Peak day</span>
                <b>July 2026</b>
                <small className="client-chart-hint">Ctrl + scroll to zoom</small>
              </div>
            </header>
            <QueueLegend samples={chartDays.flat()} stageTones={stageTones} stages={stages} pick={pick} onToggle={togglePick} />
            <div className="client-analytics-body">
              <div className="client-analytics-side">
                <blockquote>
                  {`Turnaround is ${WEEK.tat} and ${WEEK.onTime} released on time. ${WEEK.released} samples closed this week.`}
                  {hold.length ? ` ${hold.length} still on hold.` : " Nothing is on hold."}
                </blockquote>
              </div>
              <QueueChart days={chartDays} stageTones={stageTones} pick={pick} />
            </div>
          </section>

          <section className="client-card client-projects">
            <header>
              <h2>Samples</h2>
            </header>
            <Filter01
              label="Samples"
              placeholder="Search by sample ID, test, or patient..."
              scope="lab-operations-overview"
              options={[
                ...testOptions.map((name) => ({ id: `test:${name}`, label: name, category: "Tests" })),
                ...clientOptions.map((name) => ({ id: `client:${name}`, label: name, category: "Clients" })),
                ...stages.map((stage) => ({ id: `status:stage:${stage.id}`, label: stage.label, category: "Status", icon: stageFilterIcon(stage) })),
                ...CONDITION_OPTIONS.map(([id, name]) => ({ id: `condition:${id}`, label: name, category: "Condition", icon: conditionFilterIcon(id) })),
                ...locationOptions.map((name) => ({ id: `location:${name}`, label: name, category: "Locations" })),
              ]}
              selected={[
                ...testFilters.map((name) => `test:${name}`),
                ...clientFilters.map((name) => `client:${name}`),
                ...statusFilters.map((id) => `status:${id}`),
                ...conditionFilters.map((id) => `condition:${id}`),
                ...locationFilters.map((name) => `location:${name}`),
              ]}
              onChange={(ids) => {
                setTestFilters(ids.filter((id) => id.startsWith("test:")).map((id) => id.slice(5)));
                setClientFilters(ids.filter((id) => id.startsWith("client:")).map((id) => id.slice(7)));
                setStatusFilters(ids.filter((id) => id.startsWith("status:")).map((id) => id.slice(7) as QuickFilter));
                setConditionFilters(ids.filter((id) => id.startsWith("condition:")).map((id) => id.slice(10) as SampleCondition));
                setLocationFilters(ids.filter((id) => id.startsWith("location:")).map((id) => id.slice(9)));
              }}
              query={query}
              onQuery={setQuery}
            />
            <div className="lims-table-wrap">
              <table className="lims-table">
                <thead>
                  <tr>
                    <th className="lims-check">
                      <input
                        type="checkbox"
                        aria-label="Select all samples"
                        checked={allListedChecked}
                        onChange={() => toggleMany(visible.map((sample) => sample.accessionId), !allListedChecked)}
                      />
                    </th>
                    {visibleColumns.map((column) => (
                      <th
                        key={column.id}
                        className={sampleColumnClass(column.id)}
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
                        {column.label}
                      </th>
                    ))}
                    <th>Result</th>
                    <th className="sample-row-menu-head"><span className="sr-only">Row actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.length === 0 ? (
                    <tr>
                      <td className="lims-empty" colSpan={(visibleColumns.length || 1) + 3}>
                        No samples match this filter.
                      </td>
                    </tr>
                  ) : (
                    visible.map((sample) => (
                      <tr key={sample.accessionId} className={checked.has(sample.accessionId) ? "is-selected" : undefined}>
                        <td className="lims-check">
                          <input
                            type="checkbox"
                            aria-label={`Select ${sample.accessionId}`}
                            checked={checked.has(sample.accessionId)}
                            onChange={() => toggleChecked(sample.accessionId)}
                          />
                        </td>
                        {visibleColumns.map((column) => (
                          <td key={column.id} className={sampleColumnClass(column.id)}>
                            {sampleTableCell(sample, column.id, sample.status, setOpenSample, setReceiptSample, "home", stages)}
                          </td>
                        ))}
                        <td>
                          {viewResultsButton?.enabled === false ? null : (
                            <SampleResultButton
                              sample={sample}
                              label={viewResultsButton?.label}
                              onOpen={setResultSample}
                            />
                          )}
                        </td>
                        <td>
                          <SampleRowMenu
                            sample={sample}
                            onOpen={setOpenSample}
                            onReceipt={setReceiptSample}
                            onLocation={setLocationSample}
                            onResults={setResultSample}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
          {receiptSample ? <ReceiptFormDialog sample={receiptSample} onClose={() => setReceiptSample(null)} /> : null}
          {locationSample ? <SampleLocationDialog sample={locationSample} onClose={() => setLocationSample(null)} /> : null}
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
          {resultSample ? (
            <ResultWindow samples={[resultSample]} authorize={false} onAuthorize={() => setResultSample(null)} onClose={() => setResultSample(null)} />
          ) : null}
        </div>
      </div>
    </div>
  );
}

function QueueLegend({
  samples,
  stageTones,
  stages,
  pick,
  onToggle,
}: {
  samples: SampleRecord[];
  stageTones: ChartTone[];
  stages: WorkflowStage[];
  pick: ChartPick;
  onToggle: (key: keyof ChartPick, id: string) => void;
}) {
  const groups: { key: keyof ChartPick; label: string; tones: ChartTone[]; value: (sample: SampleRecord) => string }[] = [
    { key: "stage", label: "Stage", tones: stageTones, value: (sample) => sample.status },
    { key: "condition", label: "Condition", tones: CONDITION_TONES, value: (sample) => sample.condition },
    { key: "priority", label: "Priority", tones: PRIORITY_TONES, value: (sample) => sample.priority },
  ];
  return (
    <div className="queue-legend">
      {groups.map((group) => {
        const counts = toneCounts(samples, group.tones, group.value);
        return (
          <div key={group.label} className="queue-legend-row" role="group" aria-label={group.label}>
            <b>{group.label}</b>
            {group.tones.map((tone) => {
              const selected = pick[group.key] === tone.id;
              return (
                <button
                  key={tone.id}
                  type="button"
                  className={buttonFormat1(selected)}
                  aria-pressed={selected}
                  onClick={() => onToggle(group.key, tone.id)}
                >
                  {group.key === "stage" ? (
                    <StageGlyph stage={stages.find((stage) => stage.id === tone.id) ?? { id: tone.id, label: tone.label, color: tone.color, icon: "diamond" }} filled size={14} />
                  ) : (
                    <i style={{ background: tone.color }} />
                  )}
                  {tone.label}
                  <em>{counts.get(tone.id) ?? 0}</em>
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function QueueChart({ days, stageTones, pick }: { days: SampleRecord[][]; stageTones: ChartTone[]; pick: ChartPick }) {
  const [zoom, setZoom] = useState(1);
  const scroller = useRef<HTMLDivElement>(null);
  const totals = days.map((day) => day.length);
  const max = Math.max(...totals, 1);
  const peak = totals.reduce((best, value, index) => (value > (totals[best] ?? 0) ? index : best), 0);
  const peakValue = totals[peak] ?? 0;
  const axisLabel = (value: number) => String(Math.max(1, Math.round(value)));
  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setZoom((current) => nextChartZoom(current, event.deltaY, true));
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <div
      className="client-chart-scroll"
      ref={scroller}
      tabIndex={0}
      data-chart-zoom={zoom}
      aria-label={`Overview for July 2026. Each sample is stage, condition, then priority. The highest day is day ${peak + 1} with ${peakValue} samples.${pickIsOn(pick) ? " Samples outside the selected buttons are dimmed." : ""} Hold Control and scroll up to zoom in, or scroll down to zoom out.`}
    >
      <div className="client-chart-zoom" style={{ zoom }}>
        <div className="client-chart" role="presentation">
          <div className="client-chart-axis">
            {[1, 0.66, 0.33].map((step) => (
              <span key={step}>{axisLabel(max * step)}</span>
            ))}
          </div>
          <div className="client-chart-plot">
            {days.map((day, index) => {
              const isPeak = index === peak && peakValue > 0;
              const title = day.length
                ? `Day ${index + 1}, ${day.length} samples. Stage: ${toneSummary(day, stageTones, (sample) => sample.status)}. Condition: ${toneSummary(day, CONDITION_TONES, (sample) => sample.condition)}. Priority: ${toneSummary(day, PRIORITY_TONES, (sample) => sample.priority)}.`
                : `Day ${index + 1}, no samples.`;
              return (
                <div key={index} className={`client-chart-col${isPeak ? " is-busy" : ""}${day.length ? " has-samples" : ""}`} title={title}>
                  {isPeak ? <b>{peakValue}</b> : null}
                  <span style={day.length ? { height: `${(day.length / peakValue) * 100}%` } : undefined}>
                    {day.length ? (
                      day.map((sample) => {
                        const stage = stageTones.find((tone) => tone.id === sample.status);
                        const condition = CONDITION_TONES.find((tone) => tone.id === sample.condition);
                        const priority = PRIORITY_TONES.find((tone) => tone.id === sample.priority);
                        const dim = pickIsOn(pick) && !sampleMatchesPick(sample, pick);
                        const dot = (color: string, label: string) => (
                          <i style={{ background: dim ? "#e4e7ee" : color }} title={label} />
                        );
                        return (
                          <span key={sample.accessionId} className={`queue-dot-row${dim ? " is-dim" : ""}`}>
                            {dot(stage?.color ?? "#b7f0dc", stage?.label ?? sample.status)}
                            {dot(condition?.color ?? "#b7f0dc", condition?.label ?? sample.condition)}
                            {dot(priority?.color ?? "#7b6cf6", priority?.label ?? sample.priority)}
                          </span>
                        );
                      })
                    ) : (
                      <i className="is-quiet" />
                    )}
                  </span>
                  {index % 5 === 0 || isPeak ? <small>{isPeak ? `Day ${index + 1}` : index + 1}</small> : <small />}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
