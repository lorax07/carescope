import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Filter01, type Filter01Option } from "../../components/Filter01";
import { AppMark } from "./AppMark";
import { filter01Match } from "../../filter01";
import { SectionTabStrip, useSectionTabs } from "../../sectionTabs";
import { currentLabId, currentLabName, labIdFromSite, recordsInLabGroup } from "../../storageScope";
import { RevenueChart, StudioLink, paymentBars } from "../crm/clientStudio";
import { ModuleHeader } from "../ModuleHeader";
import {
  APP_CONNECTORS,
  CONNECTOR_CATEGORIES,
  CONNECT_TARGETS,
  INSTRUMENT_CATALOG,
  INSTRUMENT_CATEGORIES,
  attentionMessages,
  CHANNEL_PAYLOADS,
  channelFromSetup,
  EHR_PRODUCTS,
  emptyChannelSetup,
  INTERACTION_MODELS,
  isInterfaceChannel,
  matchesQuery,
  messageIsSuccess,
  messageOn,
  suggestInteraction,
  type AppConnector,
  type ChannelPayload,
  type ChannelSetup,
  type ConnectMessage,
  type InteractionModel,
  type InterfaceKind,
  type MessageStatus,
} from "./connectModel";
import {
  configureChannel,
  saveInstrumentConnection,
  quarantineFile,
  replaceToken,
  replayMessage,
  retryMessage,
  selectMessage,
  setTransformTarget,
  startAppConnection,
  startInstrumentIntegration,
  useConnect,
} from "./connectStore";

const INTERFACE_TABS = [
  { to: "/app/connect/interfaces", label: "Integrations", key: "channels" },
  { to: "/app/connect/failures", label: "Attention", key: "failures" },
] as const;

const CHANNEL_KINDS: InterfaceKind[] = ["HL7 v2", "FHIR R4", "REST", "Webhook", "File"];
const HL7_VERSIONS = ["2.3", "2.5", "2.5.1", "2.8"];

type ChannelSession = {
  setup: ChannelSetup;
  step: "form" | "validation";
  error: string;
  savedId: string;
};

const COPY: Record<string, { title: string; subtitle: string }> = {
  overview: {
    title: "Sequence Connect",
    subtitle: "What happened to every message, and what still needs a person.",
  },
  interfaces: {
    title: "EHR Integration",
    subtitle: "Connections between Sequence and the other systems that exchange lab data.",
  },
  apps: {
    title: "App connectors",
    subtitle: "Known apps, grouped by what they do. Open one to start its API connection.",
  },
  messages: {
    title: "Message audit",
    subtitle: "Search the trail. Each message keeps every attempt.",
  },
  mapping: {
    title: "Transformation",
    subtitle: "Reusable maps from a partner field to a Sequence field.",
  },
  failures: {
    title: "Needs attention",
    subtitle: "Failed and retrying messages, with the next action that can actually clear them.",
  },
  instruments: {
    title: "Instrument Manager",
    subtitle: "Analyzers connected to this lab instance.",
  },
};

function Pill({ tone, children }: { tone: string; children: string }) {
  return <span className={`migration-pill is-${tone}`}>{children}</span>;
}

function statusTone(status: MessageStatus): string {
  if (status === "delivered") return "ok";
  if (status === "retrying") return "warn";
  if (status === "held") return "wait";
  return "block";
}

function statusLabel(status: MessageStatus): string {
  if (status === "delivered") return "Delivered";
  if (status === "retrying") return "Retrying";
  if (status === "held") return "Held";
  return "Failed";
}

function messageTone(status: MessageStatus): "done" | "stop" | "review" | "draft" {
  if (status === "delivered") return "done";
  if (status === "retrying") return "review";
  if (status === "held") return "draft";
  return "stop";
}

function channelTabOn(key: string, view: string): boolean {
  if (key === "channels") return view === "interfaces" || view === "messages" || view === "mapping";
  return key === view;
}

function InterfaceTabs({ current, configureLabel, onCloseConfigure }: { current: string; configureLabel?: string; onCloseConfigure?: () => void }) {
  return (
    <nav className="tab01 connect-interface-tabs" role="tablist" aria-label="EHR Integration">
      {INTERFACE_TABS.map((tab) => {
        const on = channelTabOn(tab.key, current);
        return (
          <Link key={tab.key} to={tab.to} role="tab" aria-selected={on} className={on ? "is-on" : undefined}>
            {tab.label}
          </Link>
        );
      })}
      {configureLabel ? (
        <span className={current === "configure" ? "is-on" : undefined}>
          <Link to="/app/connect/configure" role="tab" aria-selected={current === "configure"}>
            {configureLabel}
          </Link>
          <button type="button" aria-label={`Close ${configureLabel}`} onClick={onCloseConfigure}>×</button>
        </span>
      ) : null}
    </nav>
  );
}

function MessageActions({ message }: { message: ConnectMessage }) {
  return (
    <div className="migration-actions">
      {message.credential && !message.recoverable ? (
        <button type="button" className="btn" onClick={() => replaceToken(message.id)}>Replace token</button>
      ) : null}
      {message.interfaceId === "ref-file" && message.status === "failed" ? (
        <button type="button" className="btn" onClick={() => quarantineFile(message.id)}>Quarantine file</button>
      ) : null}
      <button type="button" className="btn btn-primary" onClick={() => retryMessage(message.id)}>Retry now</button>
      <button type="button" className="btn" onClick={() => replayMessage(message.id)}>Replay</button>
    </div>
  );
}

function Trail({ message }: { message: ConnectMessage }) {
  return (
    <ol className="connect-trail">
      {message.steps.map((item, index) => (
        <li key={`${item.label}-${index}`} className={`is-${item.state}`}>
          <div>
            <strong>{item.label}</strong>
            <span>{item.at}</span>
          </div>
          <p>{item.detail}</p>
        </li>
      ))}
    </ol>
  );
}

function MessageDetail({ messageId }: { messageId: string }) {
  const state = useConnect();
  const message = state.messages.find((item) => item.id === messageId) ?? state.messages[0];
  const channel = state.interfaces.find((item) => item.id === message.interfaceId);
  if (!message) return null;
  return (
    <article className="lims-panel migration-panel connect-detail">
      <div className="migration-panel-head">
        <div>
          <Pill tone={statusTone(message.status)}>{statusLabel(message.status)}</Pill>
          <h2>{message.id} · {message.messageType}</h2>
          <p>{channel?.name} · {channel?.kind} · {message.summary}</p>
        </div>
        <MessageActions message={message} />
      </div>
      {message.attention ? <p className="connect-attention">{message.attention}</p> : null}
      {message.action ? <p className="connect-action">{message.action}</p> : null}
      <h3>What happened</h3>
      <Trail message={message} />
      {message.mapped.length ? (
        <>
          <h3>Fields written</h3>
          <table className="lims-table">
            <thead>
              <tr>
                <th>Source</th>
                <th>Sequence</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {message.mapped.map((row) => (
                <tr key={row.source}>
                  <td>{row.source}</td>
                  <td>{row.target}</td>
                  <td>{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : null}
      <h3>Payload</h3>
      <pre className="migration-evidence">{message.payload}</pre>
    </article>
  );
}

function OverviewView() {
  const state = useConnect();
  const channels = state.interfaces.filter(isInterfaceChannel);
  const openMessages = attentionMessages(state.messages).filter((message) => channels.some((channel) => channel.id === message.interfaceId));
  const labId = currentLabId();
  const instruments = labId ? state.instruments.filter((item) => item.labId === labId) : state.instruments;
  const online = instruments.filter((item) => item.status === "Online").length;
  const connectedApps = state.connections;
  const retrying = state.messages.filter((message) => message.status === "retrying").length;
  const delivered = state.messages.filter((message) => message.status === "delivered").length;
  const held = state.messages.filter((message) => message.status === "held").length;
  const activity = useMemo(() => {
    const dated = state.messages.flatMap((message) => {
      const day = messageOn(message);
      return day ? [{ at: `${day} 12:00`, cents: 1 }] : [];
    });
    const latest = dated.map((item) => item.at).sort().at(-1) ?? "2026-11-01 12:00";
    const [year, month] = latest.split("-").map(Number);
    const label = new Date(year, (month || 1) - 1, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
    return { series: paymentBars(dated, year, month || 1), label };
  }, [state.messages]);
  return (
    <div className="client-home">
      <div className="client-home-main">
        <div className="client-kpis">
          <StudioLink to="/app/connect/interfaces">
            <header>
              <span>EHR channels</span>
              <em className={openMessages.length ? "is-down" : "is-up"}>{openMessages.length ? `${openMessages.length} open` : "Clear"}</em>
            </header>
            <strong>{channels.length}</strong>
            <small>{openMessages.length} {openMessages.length === 1 ? "message needs" : "messages need"} a person</small>
          </StudioLink>
          <StudioLink to="/app/connect/instruments">
            <header>
              <span>Analyzers</span>
              <em className="is-up">+{online}</em>
            </header>
            <strong>{instruments.length}</strong>
            <small>{online} online · {instruments.length - online} idle</small>
          </StudioLink>
          <StudioLink to="/app/connect/apps">
            <header>
              <span>Apps</span>
              <em className={connectedApps.length ? "is-up" : "is-down"}>{connectedApps.length ? `+${connectedApps.length}` : "None"}</em>
            </header>
            <strong>{connectedApps.length}</strong>
            <small>of {APP_CONNECTORS.length} known apps</small>
          </StudioLink>
        </div>
        <section className="client-card client-analytics">
          <header>
            <h2>Message activity</h2>
            <div>
              <span className="client-legend"><i /> Messages</span>
              <b>{activity.label}</b>
              <small className="client-chart-hint">Ctrl + scroll to zoom</small>
            </div>
          </header>
          <div className="client-analytics-body">
            <div className="client-analytics-side">
              <p><i className="is-actual" /> Delivered {delivered}</p>
              <p><i className="is-peak" /> Retrying {retrying} · Held {held}</p>
              <blockquote>
                {openMessages.length
                  ? `${openMessages.length} interface ${openMessages.length === 1 ? "message needs" : "messages need"} a person. ${retrying} ${retrying === 1 ? "is" : "are"} still retrying, and ${held} ${held === 1 ? "was" : "were"} held before send.`
                  : "No interface message is waiting. Delivered traffic is on the chart."}
              </blockquote>
              <Link className="client-analysis" to="/app/connect/failures">Open attention</Link>
            </div>
            <RevenueChart series={activity.series} format="count" />
          </div>
        </section>
        <section className="client-card client-projects is-scroll">
          <header><h2>Needs a person</h2></header>
          {openMessages.length ? (
            <div className="client-table-wrap">
              <table className="client-table">
                <thead>
                  <tr><th>Message</th><th>Route</th><th>Next</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {openMessages.map((message) => {
                    const channel = channels.find((item) => item.id === message.interfaceId);
                    return (
                      <tr key={message.id}>
                        <td>
                          <Link to={`/app/connect/interfaces?channel=${message.interfaceId}`}>
                            <b>{message.id}</b>
                            <small>{message.summary}</small>
                          </Link>
                        </td>
                        <td>{channel ? `${channel.fromSystem} → ${channel.toSystem}` : message.messageType}</td>
                        <td>{message.action}</td>
                        <td><em className={`client-status is-${messageTone(message.status)}`}>{statusLabel(message.status)}</em></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="client-empty">No interface message needs a person.</p>}
        </section>
      </div>
      <aside className="client-home-side">
        <section className="client-card client-tasks">
          <header>
            <h2>This instance</h2>
            <Link className="btn btn-secondary" to="/app/connect/instruments">Instruments</Link>
          </header>
          <ul>
            {instruments.map((item) => (
              <li key={item.id}>
                <Link to="/app/connect/instruments">
                  <span className={`client-task-mark${item.status === "Online" ? " is-low" : ""}`} />
                  <span><b>{item.name}</b><small>{item.category}</small></span>
                  <em>{item.status}</em>
                </Link>
              </li>
            ))}
            {connectedApps.map((item) => {
              const connector = APP_CONNECTORS.find((app) => app.id === item.connectorId);
              return (
                <li key={item.connectorId}>
                  <Link to="/app/connect/apps">
                    <span className="client-task-mark is-low" />
                    <span><b>{connector?.name ?? item.connectorId}</b><small>{item.account}</small></span>
                    <em>Connected</em>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </aside>
    </div>
  );
}

function ConnectorDialog({ connector, onClose, onStarted }: { connector: AppConnector; onClose: () => void; onStarted?: (interfaceId: string) => void }) {
  const state = useConnect();
  const existing = state.connections.find((item) => item.connectorId === connector.id);
  const [account, setAccount] = useState(existing?.account ?? "");
  const [done, setDone] = useState(Boolean(existing));
  const inputRef = useRef<HTMLInputElement>(null);
  const trimmed = account.trim();

  useEffect(() => {
    if (!done) inputRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onClose]);

  function start() {
    if (!trimmed || existing) return;
    startAppConnection(connector.id, trimmed);
    setDone(true);
    onStarted?.(`app-${connector.id}`);
  }

  return (
    <div className="lims-modal-backdrop" onClick={onClose}>
      <div className="lims-modal connect-connector-dialog" role="dialog" aria-modal="true" aria-labelledby="connect-app-title" onClick={(event) => event.stopPropagation()}>
        <div className="lims-dialog-bar">
          <div>
            <p className="lims-eyebrow">{connector.category}</p>
            <h2 id="connect-app-title">{done ? `${connector.name} API connected` : `Connect ${connector.name}`}</h2>
          </div>
          <button type="button" className="btn" onClick={onClose}>Close</button>
        </div>
        <div className="connect-connector-body">
          <p>{connector.summary}</p>
          <p>
            {connector.kind} · {connector.direction}. {trimmed
              ? `Sequence calls ${connector.endpoint.replaceAll("{account}", trimmed)}.`
              : `Enter the ${connector.accountLabel.toLowerCase()} and Sequence will call the ${connector.name} API.`}
          </p>
          {done ? (
            <p className="connect-action">The handshake is recorded. {connector.name} is connected for {trimmed}.</p>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                start();
              }}
            >
              <label className="migration-select">
                {connector.accountLabel}
                <input ref={inputRef} aria-label={connector.accountLabel} value={account} placeholder={connector.accountHint} onChange={(event) => setAccount(event.target.value)} />
              </label>
              <div className="connect-connector-actions">
                <button type="submit" className="btn btn-primary" disabled={!trimmed}>Start API connection</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

function ChannelsView({ initialPane }: { initialPane: "messages" | "mapping" }) {
  const state = useConnect();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const channels = useMemo(() => state.interfaces.filter(isInterfaceChannel), [state.interfaces]);
  const requested = params.get("channel");
  const opened = state.messages.find((message) => message.id === state.selectedId);
  const openedChannel = channels.some((item) => item.id === requested) ? requested : channels.some((item) => item.id === opened?.interfaceId) ? opened?.interfaceId : channels[0]?.id;
  const [selected, setSelected] = useState(openedChannel ?? "");
  const [detailOpen, setDetailOpen] = useState(true);
  const [pane, setPane] = useState(initialPane);
  const [filters, setFilters] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [messageQuery, setMessageQuery] = useState("");
  const [messageStatus, setMessageStatus] = useState<"all" | "success" | MessageStatus>("all");
  const [rangeOn, setRangeOn] = useState(false);
  const [rangeFrom, setRangeFrom] = useState("");
  const [rangeTo, setRangeTo] = useState("");
  useEffect(() => setPane(initialPane), [initialPane]);
  const filterOptions = useMemo<Filter01Option[]>(() => {
    const kinds = [...new Set(channels.map((item) => item.kind))];
    const partners = [...new Set(channels.flatMap((item) => [item.fromSystem, item.toSystem]).filter((name) => name !== "Sequence"))];
    return [
      ...kinds.map((kind) => ({ id: `kind:${kind}`, label: kind, category: "Protocol" })),
      ...partners.map((partner) => ({ id: `partner:${partner}`, label: partner, category: "System" })),
    ];
  }, [channels]);
  const visible = channels.filter((item) => {
    const kinds = filters.filter((id) => id.startsWith("kind:")).map((id) => id.slice(5));
    const partners = filters.filter((id) => id.startsWith("partner:")).map((id) => id.slice(8));
    if (kinds.length && !kinds.includes(item.kind)) return false;
    if (partners.length && !partners.some((partner) => item.fromSystem === partner || item.toSystem === partner)) return false;
    const searches = [query, ...filters.filter((id) => id.startsWith("search:")).map((id) => id.slice(7))].map((item) => item.trim()).filter(Boolean);
    const text = `${item.fromSystem} ${item.toSystem} ${item.name} ${item.kind} ${item.endpoint} ${item.note}`;
    return searches.every((search) => filter01Match(text, search));
  });
  const channel = detailOpen ? visible.find((item) => item.id === selected) ?? visible[0] : undefined;
  const channelMessages = channel ? state.messages.filter((message) => message.interfaceId === channel.id).filter((message) => {
    if (messageStatus === "success") {
      if (!messageIsSuccess(message)) return false;
    } else if (messageStatus !== "all" && message.status !== messageStatus) return false;
    if (rangeOn && (rangeFrom || rangeTo)) {
      const day = messageOn(message);
      if (!day || (rangeFrom && day < rangeFrom) || (rangeTo && day > rangeTo)) return false;
    }
    return matchesQuery(message, channel.name, messageQuery);
  }) : [];
  const openMessage = channelMessages.find((message) => message.id === state.selectedId) ?? channelMessages[0];
  const mapRows = channel ? state.transforms.filter((row) => row.interfaceId === channel.id) : [];
  function showPane(next: "messages" | "mapping") {
    setPane(next);
    navigate(next === "mapping" ? "/app/connect/mapping" : "/app/connect/messages");
  }

  return (
    <>
    <Filter01
      className="connect-channel-filter"
      label="Integrations"
      placeholder="Search integrations..."
      scope="connect-channels"
      options={filterOptions}
      selected={filters}
      onChange={setFilters}
      query={query}
      onQuery={setQuery}
    />
    <div className="connect-split connect-channel-screen">
      <section className="lims-panel migration-panel" aria-label="Integrations">
        <h2>{visible.length} {visible.length === 1 ? "channel" : "channels"}</h2>
        <ul className="connect-channel-board">
          {visible.map((item) => (
              <li key={item.id}>
                <button type="button" className={item.id === channel?.id ? "is-current" : undefined} aria-pressed={item.id === channel?.id} onClick={() => { setDetailOpen(true); setSelected(item.id); }}>
                  <strong className="connect-channel-title">{item.fromSystem} → {item.toSystem}</strong>
                  <span className="connect-channel-kind">{item.kind} · {item.name}</span>
                </button>
              </li>
            ))}
        </ul>
        {visible.length === 0 ? <p>No channel matches that filter.</p> : null}
      </section>
      {channel ? (
        <section className="lims-panel migration-panel connect-channel-pane tabview01" aria-label={`${channel.fromSystem} to ${channel.toSystem}`}>
          <button type="button" className="tabview01-close" aria-label={`Close ${channel.fromSystem} to ${channel.toSystem}`} onClick={() => setDetailOpen(false)}>×</button>
          <h2 className="connect-channel-title">{channel.fromSystem} → {channel.toSystem}</h2>
          <p className="connect-channel-kind">{channel.kind} · {channel.name}</p>
          <dl className="connect-connection-details">
            <div><dt>From</dt><dd>{channel.fromSystem}</dd></div>
            <div><dt>To</dt><dd>{channel.toSystem}</dd></div>
            <div><dt>Protocol</dt><dd>{channel.kind}</dd></div>
            <div><dt>Interaction model</dt><dd>{channel.interaction}</dd></div>
            <div><dt>Endpoint</dt><dd>{channel.endpoint}</dd></div>
            <div><dt>What it carries</dt><dd>{channel.note}</dd></div>
          </dl>
          <nav className="subtab01" role="tablist" aria-label={`${channel.name} menus`}>
            <button type="button" role="tab" aria-selected={pane === "messages"} className={pane === "messages" ? "is-on" : undefined} onClick={() => showPane("messages")}>Messages</button>
            <button type="button" role="tab" aria-selected={pane === "mapping"} className={pane === "mapping" ? "is-on" : undefined} onClick={() => showPane("mapping")}>Mapping</button>
          </nav>
          {pane === "messages" ? (
            <div className="connect-channel-menu">
              <label className="migration-select">
                Search this channel
                <input aria-label="Search this channel" value={messageQuery} placeholder="Id, MRN, error, payload" onChange={(event) => setMessageQuery(event.target.value)} />
              </label>
              <div className="migration-filters filter-button-01" role="group" aria-label="Message status">
                {(["all", "success", "failed", "retrying", "held", "delivered"] as const).map((key) => (
                  <button key={key} type="button" className={messageStatus === key ? "is-current" : undefined} aria-pressed={messageStatus === key} onClick={() => setMessageStatus(key)}>
                    {key === "all" ? "All" : key === "success" ? "Success" : statusLabel(key)}
                  </button>
                ))}
                <button type="button" className={rangeOn ? "is-current" : undefined} aria-pressed={rangeOn} onClick={() => setRangeOn((current) => !current)}>Date range</button>
              </div>
              {rangeOn ? (
                <div className="connect-date-range">
                  <label>From <input type="date" aria-label="Messages from" value={rangeFrom} onChange={(event) => setRangeFrom(event.target.value)} /></label>
                  <label>To <input type="date" aria-label="Messages to" value={rangeTo} onChange={(event) => setRangeTo(event.target.value)} /></label>
                </div>
              ) : null}
              <ul className="connect-channel-list">
                {channelMessages.map((message) => (
                  <li key={message.id}>
                    <button type="button" className={openMessage?.id === message.id ? "is-current" : undefined} aria-pressed={openMessage?.id === message.id} onClick={() => selectMessage(message.id)}>
                      <strong>{message.id} · {message.messageType}</strong>
                      <span>{message.summary}</span>
                      <Pill tone={statusTone(message.status)}>{statusLabel(message.status)}</Pill>
                    </button>
                  </li>
                ))}
                {channelMessages.length === 0 ? <li>No messages on this channel match.</li> : null}
              </ul>
              {openMessage ? <MessageDetail messageId={openMessage.id} /> : null}
            </div>
          ) : (
            <div className="connect-channel-menu">
              <p>This map is reused the next time the same profile arrives.</p>
              <table className="lims-table">
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Sample</th>
                    <th>Sequence field</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {mapRows.map((row) => (
                    <tr key={row.id} className={row.target ? undefined : "is-diff"}>
                      <td>{row.source}</td>
                      <td>{row.sample}</td>
                      <td>
                        <select aria-label={`Sequence field for ${row.source}`} value={row.target} onChange={(event) => setTransformTarget(row.id, event.target.value)}>
                          <option value="">Leave unmapped</option>
                          {CONNECT_TARGETS.map((field) => (
                            <option key={field.id} value={field.id}>{field.label}</option>
                          ))}
                        </select>
                      </td>
                      <td>{row.note || (row.target ? "" : "Unmapped. The message stays held.")}</td>
                    </tr>
                  ))}
                  {mapRows.length === 0 ? <tr><td colSpan={4}>This channel has no map rows yet.</td></tr> : null}
                </tbody>
              </table>
              <p>{mapRows.some((row) => !row.target) ? "Unmapped fields hold the message until someone maps them." : "Every field on this profile has a Sequence field."}</p>
            </div>
          )}
        </section>
      ) : (
        <section className="lims-panel migration-panel">
          <h2>Channel</h2>
          <p>Choose a channel to see its messages and mapping.</p>
        </section>
      )}
    </div>
    </>
  );
}

function ChannelConfigureView({ session, onChange, onValidate }: { session: ChannelSession; onChange: (next: ChannelSession) => void; onValidate: () => void }) {
  const setup = session.setup;
  function patch(partial: Partial<ChannelSetup>) {
    const next = { ...setup, ...partial };
    if (partial.kind || partial.flow) next.interaction = suggestInteraction(next.kind, next.flow);
    onChange({ ...session, setup: next, error: "" });
  }
  function togglePayload(payload: ChannelPayload) {
    const payloads = setup.payloads.includes(payload) ? setup.payloads.filter((item) => item !== payload) : [...setup.payloads, payload];
    patch({ payloads });
  }
  if (session.step === "validation") {
    const saved = channelFromSetup(setup);
    const input = saved.ok ? saved.input : null;
    return (
      <section className="lims-panel migration-panel connect-validate" aria-labelledby="channel-validation-title">
        <h2 id="channel-validation-title">Validation</h2>
        <p>The connection is saved.</p>
        {input ? (
          <dl className="connect-connection-details">
            <div><dt>Channel</dt><dd>{input.name}</dd></div>
            <div><dt>From</dt><dd>{input.fromSystem}</dd></div>
            <div><dt>To</dt><dd>{input.toSystem}</dd></div>
            <div><dt>Protocol</dt><dd>{input.kind}</dd></div>
            <div><dt>Interaction model</dt><dd>{input.interaction}</dd></div>
            <div><dt>Endpoint</dt><dd>{input.endpoint}</dd></div>
            <div><dt>What it carries</dt><dd>{input.note}</dd></div>
          </dl>
        ) : null}
        <button type="button" className="btn btn-primary">Publish</button>
      </section>
    );
  }
  return (
    <form
      className="lims-panel migration-panel connect-channel-form"
      aria-labelledby="configure-channel-title"
      onSubmit={(event) => {
        event.preventDefault();
        onValidate();
      }}
    >
      <h2 id="configure-channel-title">Configure a new channel</h2>
      <p>Tell Sequence which EHR this is, what clinical data moves, and how the two systems connect.</p>
      <div className="connect-channel-form-grid">
        <label className="migration-select">Channel name
          <input aria-label="Channel name" value={setup.name} placeholder="North Hospital orders" onChange={(event) => patch({ name: event.target.value })} />
        </label>
        <label className="migration-select">EHR system
          <input aria-label="EHR system" value={setup.ehrSystem} placeholder="North Hospital Epic" onChange={(event) => patch({ ehrSystem: event.target.value })} />
        </label>
        <label className="migration-select">EHR product
          <select aria-label="EHR product" value={setup.product} onChange={(event) => patch({ product: event.target.value as ChannelSetup["product"] })}>
            {EHR_PRODUCTS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="migration-select">Direction
          <select aria-label="Direction" value={setup.flow} onChange={(event) => patch({ flow: event.target.value as ChannelSetup["flow"] })}>
            <option value="into-sequence">EHR sends into Sequence</option>
            <option value="out-of-sequence">Sequence sends to the EHR</option>
          </select>
        </label>
      </div>
      <fieldset className="connect-channel-choices">
        <legend>What it carries</legend>
        {CHANNEL_PAYLOADS.map((payload) => (
          <label key={payload}>
            <input type="checkbox" checked={setup.payloads.includes(payload)} onChange={() => togglePayload(payload)} />
            {payload === "Registration" ? "Registration (ADT / Patient)" : payload === "Orders" ? "Orders (ORM / ServiceRequest)" : "Results (ORU / DiagnosticReport)"}
          </label>
        ))}
      </fieldset>
      <div className="connect-channel-form-grid">
        <label className="migration-select">Protocol
          <select aria-label="Protocol" value={setup.kind} onChange={(event) => patch({ kind: event.target.value as InterfaceKind })}>
            {CHANNEL_KINDS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="migration-select">Interaction model
          <select aria-label="Interaction model" value={setup.interaction} onChange={(event) => onChange({ ...session, setup: { ...setup, interaction: event.target.value as InteractionModel }, error: "" })}>
            {INTERACTION_MODELS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        {setup.kind === "HL7 v2" ? (
          <>
            <label className="migration-select">HL7 version
              <select aria-label="HL7 version" value={setup.hl7Version} onChange={(event) => patch({ hl7Version: event.target.value })}>
                {HL7_VERSIONS.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="migration-select">MLLP host
              <input aria-label="MLLP host" value={setup.host} placeholder="10.4.1.20" onChange={(event) => patch({ host: event.target.value })} />
            </label>
            <label className="migration-select">MLLP port
              <input aria-label="MLLP port" value={setup.port} inputMode="numeric" onChange={(event) => patch({ port: event.target.value })} />
            </label>
            <label className="migration-select">Sending application (MSH-3)
              <input aria-label="Sending application" value={setup.sendingApp} placeholder="EPIC" onChange={(event) => patch({ sendingApp: event.target.value })} />
            </label>
            <label className="migration-select">Sending facility (MSH-4)
              <input aria-label="Sending facility" value={setup.sendingFacility} placeholder="NORTH" onChange={(event) => patch({ sendingFacility: event.target.value })} />
            </label>
            <label className="migration-select">Receiving application (MSH-5)
              <input aria-label="Receiving application" value={setup.receivingApp} onChange={(event) => patch({ receivingApp: event.target.value })} />
            </label>
            <label className="migration-select">Receiving facility (MSH-6)
              <input aria-label="Receiving facility" value={setup.receivingFacility} onChange={(event) => patch({ receivingFacility: event.target.value })} />
            </label>
          </>
        ) : null}
        {setup.kind === "FHIR R4" ? (
          <label className="migration-select connect-channel-span">FHIR base URL
            <input aria-label="FHIR base URL" value={setup.fhirBase} placeholder="https://epic.north.example/fhir/R4" onChange={(event) => patch({ fhirBase: event.target.value })} />
          </label>
        ) : null}
        {setup.kind === "REST" ? (
          <>
            <label className="migration-select">HTTP method
              <select aria-label="HTTP method" value={setup.restMethod} onChange={(event) => patch({ restMethod: event.target.value as ChannelSetup["restMethod"] })}>
                <option>POST</option>
                <option>GET</option>
              </select>
            </label>
            <label className="migration-select">REST URL
              <input aria-label="REST URL" value={setup.restUrl} placeholder="https://north.example/api/orders" onChange={(event) => patch({ restUrl: event.target.value })} />
            </label>
          </>
        ) : null}
        {setup.kind === "Webhook" ? (
          <label className="migration-select connect-channel-span">Webhook URL
            <input aria-label="Webhook URL" value={setup.webhookUrl} placeholder="https://north.example/hooks/results" onChange={(event) => patch({ webhookUrl: event.target.value })} />
          </label>
        ) : null}
        {setup.kind === "File" ? (
          <label className="migration-select connect-channel-span">File drop
            <input aria-label="File drop" value={setup.filePath} placeholder="sftp /inbound/ehr" onChange={(event) => patch({ filePath: event.target.value })} />
          </label>
        ) : null}
      </div>
      {session.error ? <p className="connect-attention" role="alert">{session.error}</p> : null}
      <div className="connect-connector-actions">
        <button type="submit" className="btn btn-primary">Proceed to validation</button>
      </div>
    </form>
  );
}

function AppsView() {
  const state = useConnect();
  const [catalogQuery, setCatalogQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [appTab, setAppTab] = useState<"all" | "connected">("all");
  const needle = catalogQuery.trim().toLowerCase();
  const openConnector = APP_CONNECTORS.find((item) => item.id === openId) ?? null;
  const closeConnector = useCallback(() => setOpenId(null), []);
  const connectedIds = new Set(state.connections.map((item) => item.connectorId));
  const visibleApps = APP_CONNECTORS.filter((item) => {
    if (appTab === "connected" && !connectedIds.has(item.id)) return false;
    return !needle || `${item.name} ${item.category} ${item.does} ${item.summary} ${item.kind}`.toLowerCase().includes(needle);
  });
  return (
    <>
      <section className="lims-panel migration-panel connect-catalog" aria-label="App connectors">
        <div className="connect-app-toolbar">
          <div className="filter-button-01 is-plus-1" role="tablist" aria-label="App connectors">
            <button type="button" role="tab" aria-selected={appTab === "all"} className={appTab === "all" ? "is-current" : undefined} onClick={() => setAppTab("all")}>All apps</button>
            <button type="button" role="tab" aria-selected={appTab === "connected"} className={appTab === "connected" ? "is-current" : undefined} onClick={() => setAppTab("connected")}>Connected Apps</button>
          </div>
          <label className="migration-select connect-app-find">
            Find an app
            <input aria-label="Find an app" value={catalogQuery} placeholder="Slack, CRM, email" onChange={(event) => setCatalogQuery(event.target.value)} />
          </label>
        </div>
        {CONNECTOR_CATEGORIES.map((category) => {
          const apps = visibleApps.filter((item) => item.category === category);
          if (!apps.length) return null;
          return (
            <div className="connect-catalog-group" key={category}>
              <h3>{category}</h3>
              <ul>
                {apps.map((app) => {
                  const connection = state.connections.find((item) => item.connectorId === app.id);
                  return (
                    <li key={app.id}>
                      <button type="button" onClick={() => setOpenId(app.id)}>
                        <strong className="connect-catalog-title"><AppMark id={app.id} />{app.name}</strong>
                        <span>{app.does}</span>
                        {connection ? <Pill tone="ok">{`Connected · ${connection.account}`}</Pill> : <span className="connect-catalog-start">Start API connection</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {visibleApps.length === 0 ? <p>{appTab === "connected" ? "No connected app matches that search." : "No app matches that search."}</p> : null}
      </section>
      {openConnector ? <ConnectorDialog key={openConnector.id} connector={openConnector} onClose={closeConnector} /> : null}
    </>
  );
}

function FailuresView() {
  const state = useConnect();
  const rows = state.messages.filter((message) => message.status !== "delivered");
  return (
    <section className="lims-panel migration-panel">
      <h2>Open messages</h2>
      <ul className="connect-failure-list">
        {rows.map((message) => {
          const channel = state.interfaces.find((item) => item.id === message.interfaceId);
          return (
            <li key={message.id}>
              <div>
                <Pill tone={statusTone(message.status)}>{statusLabel(message.status)}</Pill>
                <strong>{message.id} · {channel?.kind} · {message.messageType}</strong>
                <p>{message.attention}</p>
                <p>{message.action}</p>
                <Link to="/app/connect/messages" onClick={() => selectMessage(message.id)}>Open the full trail</Link>
              </div>
              <MessageActions message={message} />
            </li>
          );
        })}
        {rows.length === 0 ? <li>Every message has delivered. The audit still has the attempts.</li> : null}
      </ul>
    </section>
  );
}

type InstrumentListTab = "all" | "connected";

type InstrumentRow = {
  key: string;
  label: string;
  name: string;
  type: string;
  maker: string;
  protocol: string;
  site: string;
  status: "Online" | "Idle" | "Available";
  connectionId?: string;
};

function instrumentRows(tab: InstrumentListTab, connected: { id: string; catalogId: string; name: string; category: string; protocol: string; site: string; status: "Online" | "Idle" }[]): InstrumentRow[] {
  if (tab === "connected") {
    return connected.map((item) => {
      const catalog = INSTRUMENT_CATALOG.find((entry) => entry.id === item.catalogId);
      return {
        key: item.id,
        label: catalog?.label ?? "",
        name: item.name,
        type: catalog?.instrumentType ?? "",
        maker: catalog?.maker ?? "",
        protocol: item.protocol,
        site: item.site,
        status: item.status,
        connectionId: item.id,
      };
    });
  }
  const live = new Map(connected.map((item) => [item.catalogId, item]));
  return INSTRUMENT_CATALOG.map((item) => {
    const connection = live.get(item.id);
    return {
      key: item.id,
      label: item.label,
      name: item.name,
      type: item.instrumentType,
      maker: item.maker,
      protocol: item.protocol,
      site: connection?.site ?? "",
      status: connection?.status ?? "Available",
      connectionId: connection?.id,
    };
  });
}

function instrumentFilterOptions(rows: InstrumentRow[], showProtocol: boolean): Filter01Option[] {
  const unique = (values: string[]) => [...new Set(values.filter(Boolean))];
  return [
    ...unique(rows.map((row) => row.label)).map((label) => ({ id: `label:${label}`, label, category: "Label/Name" })),
    ...unique(rows.map((row) => row.type)).map((label) => ({ id: `type:${label}`, label, category: "Instrument type" })),
    ...unique(rows.map((row) => row.maker)).map((label) => ({ id: `maker:${label}`, label, category: "Manufacturer" })),
    ...(showProtocol ? unique(rows.map((row) => row.protocol)).map((label) => ({ id: `protocol:${label}`, label, category: "Protocol" })) : []),
    ...unique(rows.map((row) => row.site)).map((label) => ({ id: `site:${label}`, label, category: "Site" })),
    ...unique(rows.map((row) => row.status)).map((label) => ({ id: `status:${label}`, label, category: "Status" })),
  ];
}

type InstrumentSortKey = "label" | "name" | "type" | "maker" | "protocol" | "site" | "status";

function InstrumentSortIcon({ dir }: { dir?: "asc" | "desc" }) {
  return (
    <svg className={dir ? `instrument-sort-icon is-${dir}` : "instrument-sort-icon"} viewBox="0 0 8 10" aria-hidden="true">
      <path d="M4 .7 7.1 4H.9L4 .7Z" />
      <path d="M4 9.3.9 6h6.2L4 9.3Z" />
    </svg>
  );
}

function instrumentMatches(row: InstrumentRow, filters: string[], query: string, showProtocol: boolean): boolean {
  const picked = (prefix: string) => filters.filter((id) => id.startsWith(prefix)).map((id) => id.slice(prefix.length));
  const labels = picked("label:");
  const types = picked("type:");
  const makers = picked("maker:");
  const protocols = showProtocol ? picked("protocol:") : [];
  const sites = picked("site:");
  const statuses = picked("status:");
  if (labels.length && !labels.includes(row.label)) return false;
  if (types.length && !types.includes(row.type)) return false;
  if (makers.length && !makers.includes(row.maker)) return false;
  if (protocols.length && !protocols.includes(row.protocol)) return false;
  if (sites.length && !sites.includes(row.site)) return false;
  if (statuses.length && !statuses.includes(row.status)) return false;
  const searches = [query, ...picked("search:")].map((item) => item.trim()).filter(Boolean);
  const text = `${row.label} ${row.name} ${row.type} ${row.maker} ${row.protocol} ${row.site} ${row.status}`;
  return searches.every((search) => filter01Match(text, search));
}

function InstrumentsView() {
  const state = useConnect();
  const sectionTabs = useSectionTabs();
  const labId = currentLabId();
  const [listTab, setListTab] = useState<InstrumentListTab>("all");
  const [filters, setFilters] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [pickedIds, setPickedIds] = useState<Set<string>>(() => new Set());
  const [sort, setSort] = useState<{ key: InstrumentSortKey; dir: "asc" | "desc" } | null>(null);
  const showProtocol = listTab === "connected";
  const connected = useMemo(() => recordsInLabGroup(state.instruments, labId), [labId, state.instruments]);
  const source = useMemo(() => instrumentRows(listTab, connected), [listTab, connected]);
  const filterOptions = useMemo(() => instrumentFilterOptions(source, showProtocol), [source, showProtocol]);
  const activeSort = sort && (sort.key !== "protocol" || showProtocol) ? sort : null;
  const rows = useMemo(() => {
    const matched = source.filter((row) => instrumentMatches(row, filters, query, showProtocol));
    if (!activeSort) return matched;
    const factor = activeSort.dir === "asc" ? 1 : -1;
    return [...matched].sort((a, b) => factor * a[activeSort.key].localeCompare(b[activeSort.key], undefined, { sensitivity: "base", numeric: true }));
  }, [source, filters, query, showProtocol, activeSort]);
  const allPicked = rows.length > 0 && rows.every((row) => pickedIds.has(row.key));
  const open = sectionTabs.presentation === "tab" ? sectionTabs.tabs.find((tab) => tab.id === sectionTabs.activeId) : undefined;
  const sideTab = open?.kind === "instrument-connection" || open?.kind === "instrument-catalog" ? open : undefined;
  const columnCount = showProtocol ? 8 : 7;

  function showList(next: InstrumentListTab) {
    setListTab(next);
    setPickedIds(new Set());
  }

  function togglePicked(id: string) {
    setPickedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSort(key: InstrumentSortKey) {
    setSort((current) => (current?.key === key ? { key, dir: current.dir === "asc" ? "desc" : "asc" } : { key, dir: "asc" }));
  }

  function sortHeader(label: string, key: InstrumentSortKey) {
    const on = activeSort?.key === key;
    return (
      <th aria-sort={on ? (activeSort.dir === "asc" ? "ascending" : "descending") : "none"}>
        <button type="button" className="instrument-sort" aria-label={`Sort by ${label}`} onClick={() => toggleSort(key)}>
          {label}
          <InstrumentSortIcon dir={on ? activeSort.dir : undefined} />
        </button>
      </th>
    );
  }

  function toggleVisible(on: boolean) {
    setPickedIds((current) => {
      const next = new Set(current);
      for (const row of rows) {
        if (on) next.add(row.key);
        else next.delete(row.key);
      }
      return next;
    });
  }

  return (
    <div className={sideTab ? "instrument-manager-row" : undefined}>
    <section className="lims-panel migration-panel" aria-label="Instruments">
      <div className="instrument-list-tabs filter-button-01 is-plus-1" role="tablist" aria-label="Instrument lists">
        <button type="button" role="tab" aria-selected={listTab === "all"} className={listTab === "all" ? "is-current" : undefined} onClick={() => showList("all")}>All instruments</button>
        <button type="button" role="tab" aria-selected={listTab === "connected"} className={listTab === "connected" ? "is-current" : undefined} onClick={() => showList("connected")}>Connected instruments</button>
      </div>
      <Filter01
        label="Instruments"
        placeholder="Search instruments..."
        scope="instrument-manager"
        options={filterOptions}
        selected={filters}
        onChange={setFilters}
        query={query}
        onQuery={setQuery}
      />
      <table className="lims-table">
        <thead>
          <tr>
            <th className="lims-check">
              <input
                type="checkbox"
                aria-label="Select all instruments"
                checked={allPicked}
                onChange={() => toggleVisible(!allPicked)}
              />
            </th>
            {sortHeader("Label/Name", "label")}
            {sortHeader("Instrument", "name")}
            {sortHeader("Instrument type", "type")}
            {sortHeader("Manufacturer", "maker")}
            {showProtocol ? sortHeader("Protocol", "protocol") : null}
            {sortHeader("Site", "site")}
            {sortHeader("Status", "status")}
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => (
            <tr key={item.key} className={pickedIds.has(item.key) ? "is-selected" : undefined}>
              <td className="lims-check">
                <input
                  type="checkbox"
                  aria-label={`Select ${item.name}`}
                  checked={pickedIds.has(item.key)}
                  onChange={() => togglePicked(item.key)}
                />
              </td>
              <td>{item.label}</td>
              <td>
                {item.connectionId ? (
                  <button
                    type="button"
                    className="connect-record-link"
                    onClick={() => {
                      sectionTabs.setPresentation("tab");
                      sectionTabs.pin({ kind: "instrument-connection", recordId: item.connectionId!, title: item.name });
                    }}
                  >
                    {item.name}
                  </button>
                ) : item.name}
              </td>
              <td>{item.type}</td>
              <td>{item.maker}</td>
              {showProtocol ? <td>{item.protocol}</td> : null}
              <td>{item.site || "—"}</td>
              <td>{item.status === "Available" ? item.status : <Pill tone={item.status === "Online" ? "ok" : "wait"}>{item.status}</Pill>}</td>
            </tr>
          ))}
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columnCount}>
                {source.length === 0 ? "Use New Instrument Connection to start an integration." : "No instruments match this filter."}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </section>
    {sideTab ? (
      <div className="instrument-tab-screen tabview01">
        <button type="button" className="tabview01-close" aria-label={`Close ${sideTab.title}`} onClick={() => sectionTabs.close(sideTab.id)}>×</button>
        {sideTab.kind === "instrument-connection" ? <InstrumentConnectionScreen recordId={sideTab.recordId} /> : <InstrumentCatalogScreen />}
      </div>
    ) : null}
    </div>
  );
}

const INSTRUMENT_PROTOCOLS = ["ASTM", "HL7", "Result file", "File drop"];

type InstrumentDraft = { protocol: string; site: string; status: "Online" | "Idle" };
const instrumentDrafts = new Map<string, InstrumentDraft>();

export function InstrumentConnectionScreen({ recordId }: { recordId: string }) {
  const state = useConnect();
  const tabs = useSectionTabs();
  const navigate = useNavigate();
  const instrument = state.instruments.find((item) => item.id === recordId);
  const stored = instrumentDrafts.get(recordId);
  const tabId = `instrument-connection:${recordId}`;
  const [editing, setEditing] = useState(Boolean(stored));
  const [protocol, setProtocol] = useState(stored?.protocol ?? instrument?.protocol ?? "");
  const [site, setSite] = useState(stored?.site ?? instrument?.site ?? "North Lab");
  const [status, setStatus] = useState<"Online" | "Idle">(stored?.status ?? instrument?.status ?? "Idle");
  const [dialog, setDialog] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const protocols = instrument && INSTRUMENT_PROTOCOLS.includes(instrument.protocol) ? INSTRUMENT_PROTOCOLS : [instrument?.protocol, ...INSTRUMENT_PROTOCOLS].filter((item): item is string => Boolean(item));

  useEffect(() => {
    if (editing) instrumentDrafts.set(recordId, { protocol, site, status });
    else instrumentDrafts.delete(recordId);
  }, [editing, protocol, site, status, recordId]);

  const setDirtyRef = useRef(tabs.setDirty);
  setDirtyRef.current = tabs.setDirty;
  useEffect(() => {
    setDirtyRef.current(tabId, editing);
    return () => setDirtyRef.current(tabId, false);
  }, [editing, tabId]);

  useEffect(() => {
    if (tabs.leaveRequest?.tabId === tabId) setDialog(true);
  }, [tabs.leaveRequest, tabId]);

  useEffect(() => {
    if (!editing) return;
    function onClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest("a[href]");
      if (!link || link.closest(".instrument-connection") || link.closest(".instrument-leave-dialog")) return;
      event.preventDefault();
      event.stopPropagation();
      setPendingHref(link.getAttribute("href"));
      setDialog(true);
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [editing]);

  if (!instrument) {
    return (
      <section className="lims-panel migration-panel">
        <h2>Instrument</h2>
        <p>This connection is not on the lab instance.</p>
      </section>
    );
  }
  const maker = INSTRUMENT_CATALOG.find((item) => item.id === instrument.catalogId)?.maker;
  const gateway = state.interfaces.find((item) => item.id === instrument.interfaceId);

  function persist() {
    saveInstrumentConnection(instrument!.id, { protocol, site, status });
    setEditing(false);
    tabs.setDirty(tabId, false);
  }

  function keepEditing() {
    setPendingHref(null);
    setDialog(false);
    tabs.cancelLeave();
  }

  function saveAndLeave() {
    persist();
    const href = pendingHref;
    setPendingHref(null);
    setDialog(false);
    tabs.acceptLeave();
    if (href) navigate(href);
  }

  return (
    <section className="lims-panel migration-panel instrument-connection" aria-labelledby="instrument-connection-title">
      <h2 id="instrument-connection-title" className="connect-channel-title">{instrument.name}</h2>
      <p className="connect-channel-kind">{maker ? `${maker} · ` : ""}{instrument.category}</p>
      <div className="connect-channel-form-grid">
        <label className="migration-select">Protocol
          <select aria-label="Connection protocol" value={protocol} disabled={!editing} onChange={(event) => setProtocol(event.target.value)}>
            {protocols.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="migration-select">Site
          <select aria-label="Connection site" value={site} disabled={!editing} onChange={(event) => setSite(event.target.value)}>
            {[site, "North Lab", "East Lab"].filter((item, index, list) => list.indexOf(item) === index).map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="migration-select">Status
          <select aria-label="Connection status" value={status} disabled={!editing} onChange={(event) => setStatus(event.target.value as "Online" | "Idle")}>
            <option>Online</option>
            <option>Idle</option>
          </select>
        </label>
        <label className="migration-select">Gateway
          <input aria-label="Gateway" value={editing ? `Agent LAB-GW · ${protocol} · ${site}` : gateway?.endpoint ?? ""} readOnly />
        </label>
      </div>
      <div className="connect-connector-actions">
        <button type="button" className="btn btn-primary" onClick={() => (editing ? persist() : setEditing(true))}>
          {editing ? "Save" : "Edit connection"}
        </button>
      </div>
      {dialog ? (
        <div className="lims-modal-backdrop instrument-leave-dialog" role="presentation">
          <div className="lims-modal instrument-leave-modal" role="dialog" aria-modal="true" aria-labelledby="instrument-save-title">
            <h2 id="instrument-save-title">Save this connection</h2>
            <p>This tab stays open until the connection is saved.</p>
            <div className="connect-connector-actions">
              <button type="button" className="btn" onClick={keepEditing}>Keep editing</button>
              <button type="button" className="btn btn-primary" onClick={saveAndLeave}>Save</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function InstrumentCatalogScreen() {
  const state = useConnect();
  const sectionTabs = useSectionTabs();
  const labId = currentLabId();
  const [query, setQuery] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [site, setSite] = useState(currentLabName() || "North Lab");
  const needle = query.trim().toLowerCase();
  const picked = INSTRUMENT_CATALOG.find((item) => item.id === pickedId) ?? null;
  const scopedLab = labId || labIdFromSite(site);
  const already = picked ? state.instruments.some((item) => item.catalogId === picked.id && item.labId === scopedLab) : false;

  function connectInstrument(item = picked) {
    if (!item || !site.trim()) return;
    const itemLab = labId || labIdFromSite(site);
    const connected = state.instruments.some((row) => row.catalogId === item.id && row.labId === itemLab);
    if (!connected) startInstrumentIntegration(item.id, site, itemLab);
    sectionTabs.setPresentation("tab");
    sectionTabs.pin({ kind: "instrument-connection", recordId: `conn-${item.id}`, title: item.name });
  }

  return (
    <section className="lims-panel migration-panel connect-instrument-catalog">
      <h2>Add an instrument</h2>
      <p>Choose an analyzer. Starting the integration opens its gateway on this lab instance.</p>
      <label className="migration-select">
        Find an instrument
        <input aria-label="Find an instrument" value={query} placeholder="Chemistry, Sysmex, HPLC" onChange={(event) => setQuery(event.target.value)} />
      </label>
      {INSTRUMENT_CATEGORIES.map((category) => {
        const items = INSTRUMENT_CATALOG.filter((item) => item.category === category && (!needle || `${item.maker} ${item.name} ${item.category} ${item.protocol}`.toLowerCase().includes(needle)));
        if (!items.length) return null;
        return (
          <div className="connect-instrument-group" key={category}>
            <h3>{category}</h3>
            <ul>
              {items.map((item) => {
                const connected = state.instruments.some((row) => row.catalogId === item.id && (!labId || row.labId === labId));
                return (
                  <li key={item.id}>
                    <button type="button" className={pickedId === item.id ? "is-current" : undefined} aria-pressed={pickedId === item.id} onClick={() => setPickedId(item.id)} onDoubleClick={() => connectInstrument(item)}>
                      <strong>{item.maker} {item.name}</strong>
                      <span>{item.protocol} · {item.summary}</span>
                      {connected ? <Pill tone="ok">Connected</Pill> : <span className="connect-catalog-start">Select</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      {picked ? (
        <form
          className="connect-instrument-start"
          onSubmit={(event) => {
            event.preventDefault();
            connectInstrument();
          }}
        >
          <h3>{picked.maker} {picked.name}</h3>
          {already ? <p>{picked.name} is already connected for {site.trim() || "this lab"}.</p> : (
            <label className="migration-select">
              Site
              <select aria-label="Instrument site" value={site} onChange={(event) => setSite(event.target.value)}>
                <option>North Lab</option>
                <option>East Lab</option>
              </select>
            </label>
          )}
          <button type="submit" className="btn btn-primary">Connect Instrument</button>
        </form>
      ) : null}
    </section>
  );
}

export function ConnectPage({ section }: { section?: string }) {
  const sectionTabs = useSectionTabs();
  const navigate = useNavigate();
  const [session, setSession] = useState<ChannelSession | null>(null);
  const configureClosed = useRef(false);
  useEffect(() => {
    if (section === "configure" && !session && !configureClosed.current) {
      setSession({ setup: emptyChannelSetup(), step: "form", error: "", savedId: "" });
    }
    if (section !== "configure") configureClosed.current = false;
  }, [section, session]);
  const view = section === "configure" ? "configure" : section && section in COPY ? section : "overview";
  const channelScreen = view === "interfaces" || view === "messages" || view === "mapping";
  const interfaceView = channelScreen || view === "failures" || view === "configure";
  const copy = interfaceView
    ? { title: "EHR Integration", subtitle: view === "failures" ? COPY.failures.subtitle : view === "configure" ? "Name the EHR, the data that moves, and how the connection is made." : COPY.interfaces.subtitle }
    : COPY[view];
  function openConfigure() {
    configureClosed.current = false;
    if (!session) setSession({ setup: emptyChannelSetup(), step: "form", error: "", savedId: "" });
    navigate("/app/connect/configure");
  }
  function closeConfigure() {
    configureClosed.current = true;
    setSession(null);
    if (view === "configure") navigate("/app/connect/interfaces");
  }
  function validateChannel() {
    if (!session) return;
    const built = channelFromSetup(session.setup);
    if (!built.ok) {
      setSession({ ...session, error: built.error });
      return;
    }
    const id = session.savedId || configureChannel(built.input);
    if (!id) {
      setSession({ ...session, error: "A channel with that name is already configured." });
      return;
    }
    setSession({ ...session, step: "validation", error: "", savedId: id });
  }
  return (
    <div className={`lims-page connect-studio${view === "overview" ? " client-studio" : ""}`}>
      <ModuleHeader
        name={view === "instruments" ? "instruments" : view === "apps" ? "apps" : interfaceView ? "interfaces" : undefined}
        title={copy.title}
        subtitle={copy.subtitle}
        action={view === "instruments" ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => sectionTabs.pin({ kind: "instrument-catalog", recordId: "new", title: "New Instrument Connection" })}
          >
            New Instrument Connection
          </button>
        ) : channelScreen ? (
          <button type="button" className="btn btn-primary" onClick={openConfigure}>
            Configure a new Channel
          </button>
        ) : undefined}
      />
      {view === "instruments" ? <SectionTabStrip mainLabel="Instruments" /> : null}
      {interfaceView ? <InterfaceTabs current={view} configureLabel={session ? session.setup.name.trim() || "New channel" : undefined} onCloseConfigure={closeConfigure} /> : null}
      {view === "overview" ? <OverviewView /> : null}
      {channelScreen ? <ChannelsView initialPane={view === "mapping" ? "mapping" : "messages"} /> : null}
      {view === "configure" && session ? <ChannelConfigureView session={session} onChange={setSession} onValidate={validateChannel} /> : null}
      {view === "failures" ? <FailuresView /> : null}
      {view === "instruments" ? <InstrumentsView /> : null}
      {view === "apps" ? <AppsView /> : null}
    </div>
  );
}
