import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Filter01, type Filter01Option } from "../components/Filter01";
import { StageGlyph } from "../components/StageConditionCell";
import { filter01Match } from "../filter01";
import { useLabOperations } from "../labOperations";
import { buttonFormat1 } from "../buttonFormat1";
import { ResultWindow } from "../components/ResultWindow";
import { SampleResultButton } from "../components/SampleResultButton";
import { SampleTatCell } from "../components/SampleTatCell";
import { SampleRowMenu } from "../components/SampleRowMenu";
import { CONDITION_LABEL, isOnHold, useSamples, type SampleRecord } from "../samples";
import { useWorkflowStages, type WorkflowStage } from "../workflowStages";
import { nextChartZoom, shortDate } from "./crm/clientStudio";
import { ModuleHeader } from "./ModuleHeader";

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

type QueueStage = "received" | "testing" | "review" | "hold";

const QUEUE_FILTERS: Filter01Option[] = [
  { id: "priority:STAT", label: "STAT", category: "Priority" },
  { id: "priority:Rush", label: "Rush", category: "Priority" },
  { id: "priority:Routine", label: "Routine", category: "Priority" },
  { id: "stage:received", label: "Received", category: "Stage" },
  { id: "stage:testing", label: "In testing", category: "Stage" },
  { id: "stage:review", label: "Review", category: "Stage" },
  { id: "stage:hold", label: "On hold", category: "Stage" },
];

function queueStage(sample: SampleRecord): QueueStage {
  if (isOnHold(sample)) return "hold";
  if (sample.status === "testing" || sample.status === "processing") return "testing";
  if (sample.status === "review") return "review";
  return "received";
}

function stageLabel(stage: QueueStage): string {
  if (stage === "testing") return "In testing";
  if (stage === "review") return "Review";
  if (stage === "hold") return "On hold";
  return "Received";
}

function stageTone(stage: QueueStage): "draft" | "go" | "review" | "stop" {
  if (stage === "hold") return "stop";
  if (stage === "review") return "review";
  if (stage === "testing") return "go";
  return "draft";
}

export function OpsOverviewPage() {
  const navigate = useNavigate();
  const { menu } = useLabOperations();
  const samples = useSamples();
  const stages = useWorkflowStages();
  const title = menu.find((item) => item.view === "overview")?.label || "Lab Operations";
  const [filters, setFilters] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [pick, setPick] = useState<ChartPick>({});
  const [resultSample, setResultSample] = useState<SampleRecord | null>(null);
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
  const visible = useMemo(() => {
    const priorities = filters.filter((id) => id.startsWith("priority:")).map((id) => id.slice(9));
    const stageFilters = filters.filter((id) => id.startsWith("stage:")).map((id) => id.slice(6));
    const searches = [query, ...filters.filter((id) => id.startsWith("search:")).map((id) => id.slice(7))]
      .map((item) => item.trim())
      .filter(Boolean);
    const chosen = pickIsOn(pick);
    const source = chosen ? samples.filter((sample) => sampleMatchesPick(sample, pick)) : open;
    return source.filter((sample) => {
      if (priorities.length && !priorities.includes(sample.priority)) return false;
      if (stageFilters.length && !stageFilters.includes(queueStage(sample))) return false;
      const text = `${sample.accessionId} ${sample.client} ${sample.tests} ${sample.site} ${sample.priority} ${stageLabel(queueStage(sample))}`;
      return searches.every((search) => filter01Match(text, search));
    });
  }, [filters, open, pick, query, samples]);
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
      <div className="client-home">
        <div className="client-home-main">
          <section className="client-card client-analytics queue-activity">
            <header>
              <h2>Queue activity</h2>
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

          <section className="client-card client-projects is-scroll">
            <header>
              <h2>Open samples</h2>
            </header>
            <Filter01
              label="Samples"
              placeholder="Search by sample ID, test, or patient..."
              scope="lab-operations-overview"
              options={QUEUE_FILTERS}
              selected={filters}
              onChange={setFilters}
              query={query}
              onQuery={setQuery}
            />
            {visible.length ? (
              <div className="client-table-wrap">
                <table className="client-table">
                  <thead>
                    <tr>
                      <th>Sample</th>
                      <th>Tests</th>
                      <th>Priority</th>
                      <th>TAT</th>
                      <th>Received</th>
                      <th>Site</th>
                      <th>Stage</th>
                      <th>Result</th>
                      <th className="sample-row-menu-head"><span className="sr-only">Row actions</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((sample) => {
                      const stage = queueStage(sample);
                      return (
                        <tr key={sample.accessionId}>
                          <td>
                            <Link to={`/app/samples/${sample.accessionId}`}>
                              <span>
                                <b>{sample.accessionId}</b>
                                <small>{sample.client}</small>
                              </span>
                            </Link>
                          </td>
                          <td>{sample.tests}</td>
                          <td>{sample.priority}</td>
                          <td><SampleTatCell sample={sample} /></td>
                          <td>{shortDate(sample.received)}</td>
                          <td>{sample.site}</td>
                          <td>
                            <em className={`client-status is-${stageTone(stage)}`}>{stageLabel(stage)}</em>
                          </td>
                          <td>
                            <SampleResultButton sample={sample} onOpen={setResultSample} />
                          </td>
                          <td>
                            <SampleRowMenu
                              sample={sample}
                              onOpen={(item) => navigate(`/app/samples/${item.accessionId}`)}
                              onResults={setResultSample}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="client-empty">No samples in this view.</p>
            )}
          </section>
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
      aria-label={`Queue activity for July 2026. Each sample is stage, condition, then priority. The highest day is day ${peak + 1} with ${peakValue} samples.${pickIsOn(pick) ? " Samples outside the selected buttons are dimmed." : ""} Hold Control and scroll up to zoom in, or scroll down to zoom out.`}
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
