import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Filter01, type Filter01Option } from "../components/Filter01";
import { filter01Match } from "../filter01";
import { labMenuPath, useLabOperations } from "../labOperations";
import { isOnHold, useSamples, type SampleRecord } from "../samples";
import { RevenueChart, StudioLink, paymentBars, shortDate } from "./crm/clientStudio";
import { ModuleHeader } from "./ModuleHeader";

const WEEK = {
  tat: "18.4 h",
  onTime: "94%",
  released: "126",
};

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
  const { menu } = useLabOperations();
  const samples = useSamples();
  const title = menu.find((item) => item.view === "overview")?.label || "Lab Operations";
  const [filters, setFilters] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const open = samples.filter((sample) => sample.status !== "released");
  const stat = open.filter((sample) => sample.priority === "STAT");
  const hold = open.filter(isOnHold);
  const review = open.filter((sample) => sample.status === "review");
  const testing = open.filter((sample) => sample.status === "testing" || sample.status === "processing");
  const series = useMemo(
    () => paymentBars(samples.map((sample) => ({ at: sample.received, cents: 1 })), 2026, 7),
    [samples],
  );
  const visible = useMemo(() => {
    const priorities = filters.filter((id) => id.startsWith("priority:")).map((id) => id.slice(9));
    const stages = filters.filter((id) => id.startsWith("stage:")).map((id) => id.slice(6));
    const searches = [query, ...filters.filter((id) => id.startsWith("search:")).map((id) => id.slice(7))]
      .map((item) => item.trim())
      .filter(Boolean);
    return open.filter((sample) => {
      if (priorities.length && !priorities.includes(sample.priority)) return false;
      if (stages.length && !stages.includes(queueStage(sample))) return false;
      const text = `${sample.accessionId} ${sample.client} ${sample.tests} ${sample.site} ${sample.priority} ${stageLabel(queueStage(sample))}`;
      return searches.every((search) => filter01Match(text, search));
    });
  }, [filters, open, query]);

  return (
    <div className="lims-page rcm-page client-studio">
      <div className="client-home">
        <div className="client-overview-head">
          <ModuleHeader
            title={title}
            subtitle="Shift view of the queue, turnaround, and what is stuck. Sample work stays on Home."
          />
        </div>
        <div className="client-home-main">
          <div className="client-kpis">
            <StudioLink to={labMenuPath("home")}>
              <header>
                <span>Open in lab</span>
                <em className={stat.length ? "is-down" : "is-up"}>{stat.length ? `${stat.length} STAT` : "Clear"}</em>
              </header>
              <strong>{open.length}</strong>
              <small>Not yet released</small>
            </StudioLink>
            <StudioLink to={labMenuPath("testing")}>
              <header>
                <span>In testing</span>
                <em className="is-up">+{testing.length}</em>
              </header>
              <strong>{testing.length}</strong>
              <small>On the bench</small>
            </StudioLink>
            <StudioLink to={labMenuPath("review")}>
              <header>
                <span>Review</span>
                <em className={hold.length ? "is-down" : "is-up"}>{hold.length ? `${hold.length} hold` : "Clear"}</em>
              </header>
              <strong>{review.length}</strong>
              <small>Ready to read</small>
            </StudioLink>
          </div>

          <section className="client-card client-analytics">
            <header>
              <h2>Queue activity</h2>
              <div>
                <span className="client-legend"><i /> Received</span>
                <span className="client-legend is-peak"><i /> Peak day</span>
                <b>July 2026</b>
                <small className="client-chart-hint">Ctrl + scroll to zoom</small>
              </div>
            </header>
            <div className="client-analytics-body">
              <div className="client-analytics-side">
                <p><i className="is-actual" /> Received</p>
                <p><i className="is-peak" /> Peak day</p>
                <blockquote>
                  {`Turnaround is ${WEEK.tat} and ${WEEK.onTime} released on time. ${WEEK.released} samples closed this week.`}
                  {hold.length ? ` ${hold.length} still on hold.` : " Nothing is on hold."}
                </blockquote>
                <Link className="client-analysis" to={labMenuPath("home")}>Open the queue</Link>
              </div>
              <RevenueChart series={series} format="count" />
            </div>
          </section>

          <section className="client-card client-projects is-scroll">
            <header>
              <h2>Open samples</h2>
              <label>
                <span className="sr-only">Search samples</span>
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" aria-label="Search samples" />
              </label>
            </header>
            <Filter01
              label="Samples"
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
                      <th>Received</th>
                      <th>Site</th>
                      <th>Stage</th>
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
                          <td>{shortDate(sample.received)}</td>
                          <td>{sample.site}</td>
                          <td>
                            <em className={`client-status is-${stageTone(stage)}`}>{stageLabel(stage)}</em>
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
        </div>
      </div>
    </div>
  );
}
