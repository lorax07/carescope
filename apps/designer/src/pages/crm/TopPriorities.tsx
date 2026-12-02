import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCrm } from "../../crm";
import { readLimsSession } from "../../limsSession";
import { userCanSeeLabResources } from "../../labResourceAccess";
import { attentionMessages } from "../connect/connectModel";
import { useConnect } from "../connect/connectStore";
import { useMigration } from "../migration/migrationStore";
import { CLIENT_CHAPTERS, COMPLIANCE_CHAPTERS, CONNECT_CHAPTERS, MIGRATION_CHAPTERS, REVENUE_CHAPTERS, type ModuleChapter } from "../moduleChapters";
import { closePriorityFlyout, consumeArrival, pinPriorities, unpinPriorities, usePriorityPanel } from "../../priorityPanel";
import { useQuality } from "../../qualitySystem";
import { PRIORITY_BOUNCE_MS, addPrioritySubmodule, modulesForPriorities, priorityBounceDue, priorityTotal, removePrioritySubmodule, type PriorityItem, type PriorityModule } from "../../topPriorities";

const COUNT_KEY = "carescope.crm.priority-count";
const TIME_KEY = "carescope.crm.priority-bounce-at";

function addedKey(): string {
  const session = readLimsSession();
  return `carescope.top-priorities.submodules.${session?.userId || session?.username || "local"}`;
}

function readAdded(): Record<string, string[]> {
  try {
    const parsed = JSON.parse(localStorage.getItem(addedKey()) || "{}") as Record<string, string[]>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function pagesOf(chapters: readonly ModuleChapter[], counts: Record<string, number>): PriorityItem[] {
  const seen = new Set<string>();
  const items: PriorityItem[] = [];
  for (const chapter of chapters) {
    for (const tool of chapter.tools) {
      if (seen.has(tool.to)) continue;
      seen.add(tool.to);
      items.push({ id: tool.to, label: tool.label, to: tool.to, count: counts[tool.to] ?? 0 });
    }
  }
  return items;
}

function PinButton({ pinned, onPin }: { pinned: boolean; onPin: () => void }) {
  return (
    <button type="button" className={`top-priorities-pin${pinned ? " is-on" : ""}`} aria-pressed={pinned} aria-label={pinned ? "Unpin priorities" : "Pin priorities on this page"} onClick={onPin}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 4.5h6l-.8 5.2 2.3 2.3H7.5l2.3-2.3L9 4.5Z" />
        <path d="M12 12v7.5" />
      </svg>
    </button>
  );
}

export function PriorityFlyout() {
  const { open, closing } = usePriorityPanel();
  const [place, setPlace] = useState({ top: 64, right: 16, width: 420 });
  useLayoutEffect(() => {
    if (!open) return;
    function placeFlyout() {
      const bell = document.querySelector("[data-priority-bell]");
      const rect = bell?.getBoundingClientRect();
      const margin = 12;
      const width = Math.min(420, window.innerWidth - margin * 2);
      const bellRight = rect ? Math.max(margin, window.innerWidth - rect.right) : margin;
      const right = Math.max(margin, Math.min(bellRight, window.innerWidth - width - margin));
      setPlace({ top: (rect?.bottom ?? 56) + 8, right, width });
    }
    placeFlyout();
    window.addEventListener("resize", placeFlyout);
    return () => window.removeEventListener("resize", placeFlyout);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") closePriorityFlyout();
    }
    function onPointer(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".priority-flyout") || target.closest("[data-priority-bell]")) return;
      closePriorityFlyout();
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);
  if (!open) return null;
  return (
    <div id="top-priorities-flyout" className={`priority-flyout${closing ? " is-closing" : ""}`} style={{ top: place.top, right: place.right, width: place.width }}>
      <TopPriorities surface="flyout" />
    </div>
  );
}

export function TopPriorities({
  defaultOpen = true,
  hint = "Search uses the same accounts as the laboratory and Sequence Revenue.",
  ask = "Ask about an account, case, or project",
  surface = "page",
}: {
  defaultOpen?: boolean;
  hint?: string;
  ask?: string;
  surface?: "page" | "flyout";
}) {
  const panel = usePriorityPanel();
  const crm = useCrm();
  const quality = useQuality();
  const connect = useConnect();
  const migration = useMigration();
  const navigate = useNavigate();
  const [open, setOpen] = useState(defaultOpen);
  const [leaving, setLeaving] = useState(false);
  const [pulsing, setPulsing] = useState(false);
  const [entering] = useState(() => surface === "page" && consumeArrival());
  const [draft, setDraft] = useState("");
  const [bouncing, setBouncing] = useState(false);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [added, setAdded] = useState<Record<string, string[]>>(readAdded);
  const modules = useMemo(() => {
    const session = readLimsSession();
    const resources = userCanSeeLabResources(session?.labId, session?.userId);
    const tasks = crm.overlay.tasks.filter((task) => task.status !== "done").length;
    const agreements = crm.accounts.reduce((sum, account) => sum + account.agreements.filter((item) => item.status !== "Active").length, 0);
    const projects = crm.opportunities.filter((item) => item.stage !== "Won" && item.stage !== "Lost").length;
    const watch = crm.cards.filter((card) => card.health !== "Healthy").length;
    const issues = crm.overlay.issues.filter((item) => item.status !== "resolved").length;
    const events = quality.deviations.filter((item) => item.status !== "closed").length;
    const capa = quality.capas.filter((item) => item.status !== "closed").length;
    const documents = quality.documents.filter((item) => item.status === "review" || item.status === "approved").length;
    const training = (quality.training ?? []).filter((item) => item.status === "assigned").length;
    const changes = quality.changes.filter((item) => item.status !== "closed").length;
    const audits = (quality.audits ?? []).filter((item) => item.status !== "closed").length;
    const risks = (quality.risks ?? []).filter((item) => item.status !== "reassessed").length;
    const equipment = (quality.equipment ?? []).filter((item) => item.status !== "released").length;
    const complaints = (quality.complaints ?? []).filter((item) => item.status !== "closed").length;
    const reviews = (quality.reviews ?? []).filter((item) => item.status === "open").length;
    const held = crm.charges.filter((charge) => charge.status === "held").length;
    const denied = crm.charges.filter((charge) => charge.status === "denied" || charge.status === "rebilled").length;
    const ready = crm.charges.filter((charge) => charge.status === "ready" || charge.status === "partial").length;
    const attention = attentionMessages(connect.messages).length;
    const idle = connect.instruments.filter((item) => item.status !== "Online").length;
    const migrationIssues = migration.issues.filter((item) => !item.resolved).length;
    const catalog: PriorityModule[] = [
      {
        id: "crm",
        label: "Sequence CRM",
        to: "/app/connectivity",
        tone: "is-mint",
        detail: "Tasks, agreements, projects, and accounts that need a person.",
        count: tasks + agreements + projects + watch,
        accessible: true,
        submodules: pagesOf(CLIENT_CHAPTERS, {
          "/app/connectivity/tasks": tasks,
          "/app/connectivity/documents": agreements,
          "/app/connectivity/opportunities": projects,
          "/app/connectivity/health": watch,
          "/app/connectivity/issues": issues,
        }),
      },
      {
        id: "compliance",
        label: "Sequence Compliance",
        to: "/app/quality",
        tone: "is-rose",
        detail: "Events, CAPA, training, and approvals still open.",
        count: events + capa + documents + training + changes + audits + risks + equipment + complaints + reviews,
        accessible: true,
        submodules: pagesOf(COMPLIANCE_CHAPTERS, {
          "/app/quality/events": events,
          "/app/quality/deviations": events,
          "/app/quality/capa": capa,
          "/app/quality/documents": documents,
          "/app/quality/training": training,
          "/app/quality/changes": changes,
          "/app/quality/audits": audits,
          "/app/quality/risks": risks,
          "/app/quality/equipment": equipment,
          "/app/quality/complaints": complaints,
          "/app/quality/metrics": reviews,
        }),
      },
      {
        id: "revenue",
        label: "Sequence Revenue",
        to: "/app/billing",
        tone: "is-amber",
        detail: "Charges held, denied, or not yet submitted.",
        count: held + denied + ready,
        accessible: true,
        submodules: pagesOf(REVENUE_CHAPTERS, {
          "/app/billing/claims": held + denied + ready,
          "/app/billing/capture": ready,
          "/app/billing/queues": held,
          "/app/billing/denials": denied,
          "/app/billing/payments": ready,
          "/app/billing/ar": ready,
        }),
      },
      {
        id: "connect",
        label: "Sequence Connect",
        to: "/app/connect",
        tone: "is-pink",
        detail: "Messages and instruments that need a person.",
        count: attention + idle,
        accessible: true,
        submodules: pagesOf(CONNECT_CHAPTERS, {
          "/app/connect/interfaces": attention,
          "/app/connect/messages": attention,
          "/app/connect/failures": attention,
          "/app/connect/instruments": idle,
        }),
      },
      {
        id: "murmur",
        label: "Murmur",
        to: "/app/migration",
        tone: "is-lilac",
        detail: "Migration issues still open.",
        count: migrationIssues,
        accessible: true,
        submodules: pagesOf(MIGRATION_CHAPTERS, { "/app/migration/engine": migrationIssues }),
      },
      {
        id: "resources",
        label: "Lab Resources",
        to: "/app/resources",
        tone: "is-sky",
        detail: "Reference data this person can open.",
        count: 0,
        accessible: resources,
        submodules: [],
      },
    ];
    return modulesForPriorities(catalog, added);
  }, [added, connect.instruments, connect.messages, crm.accounts, crm.cards, crm.charges, crm.opportunities, crm.overlay.issues, crm.overlay.tasks, migration.issues, quality]);
  const total = priorityTotal(modules.map((module) => module.count));

  function storeAdded(next: Record<string, string[]>) {
    setAdded(next);
    localStorage.setItem(addedKey(), JSON.stringify(next));
  }

  useEffect(() => {
    let timer = 0;
    let frame = 0;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    function run() {
      const now = Date.now();
      const seen = Number(sessionStorage.getItem(COUNT_KEY) || "0");
      const last = Number(sessionStorage.getItem(TIME_KEY) || "0");
      const due = !reduced && priorityBounceDue({ total, seen, lastBounceAt: last, now });
      if (due) {
        frame = window.requestAnimationFrame(() => {
          sessionStorage.setItem(COUNT_KEY, String(total));
          sessionStorage.setItem(TIME_KEY, String(Date.now()));
          setBouncing(false);
          frame = window.requestAnimationFrame(() => setBouncing(true));
        });
      } else if (total !== seen) {
        sessionStorage.setItem(COUNT_KEY, String(total));
      }
      const nextLast = due ? now : Number(sessionStorage.getItem(TIME_KEY) || "0");
      const wait = total > 0 && nextLast ? Math.max(1000, PRIORITY_BOUNCE_MS - (Date.now() - nextLast)) : PRIORITY_BOUNCE_MS;
      timer = window.setTimeout(run, wait);
    }
    run();
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [total]);

  useEffect(() => {
    if (!panel.pulse || surface !== "page") return;
    setPulsing(true);
  }, [panel.pulse, surface]);

  function onPin() {
    if (!panel.pinned) {
      pinPriorities();
      return;
    }
    if (surface === "flyout" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      unpinPriorities();
      return;
    }
    setLeaving(true);
  }

  return (
    <section
      className={`client-card top-priorities${open ? " is-open" : ""}${bouncing ? " is-bouncing" : ""}${leaving ? " is-unpinning" : ""}${pulsing ? " is-bell-pulse" : ""}${entering ? " is-pinning" : ""}`}
      data-priorities-slot={surface === "page" ? "" : undefined}
      onAnimationEnd={() => {
        setBouncing(false);
        setPulsing(false);
        if (leaving) {
          setLeaving(false);
          unpinPriorities();
        }
      }}
    >
      <div className="top-priorities-bar">
        {open ? (
          <div className="top-priorities-toggle">
            <h2>Top Priorities</h2>
          </div>
        ) : (
          <button type="button" className="top-priorities-toggle" aria-expanded={false} onClick={() => setOpen(true)}>
            <h2>Top Priorities</h2>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 6.2 8 10.2 12 6.2" />
            </svg>
          </button>
        )}
        <PinButton pinned={panel.pinned} onPin={onPin} />
      </div>
      {open ? (
        <div className="client-assist">
          {modules.length ? (
            <div className="priority-modules">
              {modules.map((module) => {
                const remaining = module.submodules.filter((item) => !module.pinned.some((pinned) => pinned.id === item.id));
                return (
                  <article key={module.id} className="priority-module">
                    <b className="priority-module-count">{module.count}</b>
                    <Link className="priority-module-card" to={module.to}>
                      <i className={module.tone} />
                      <span>{module.label}</span>
                      <small>{module.detail}</small>
                    </Link>
                    {module.pinned.length ? (
                      <ul className="priority-module-subs">
                        {module.pinned.map((item) => (
                          <li key={item.id}>
                            <b>{item.count}</b>
                            <Link to={item.to}>{item.label}</Link>
                            <button type="button" aria-label={`Remove ${item.label}`} onClick={() => storeAdded(removePrioritySubmodule(added, module.id, item.id))}>×</button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <button type="button" className="priority-module-add" aria-expanded={menuId === module.id} disabled={remaining.length === 0} onClick={() => setMenuId(menuId === module.id ? null : module.id)}>
                      Add submodule
                    </button>
                    {menuId === module.id ? (
                      <ul className="priority-module-menu" role="menu">
                        {remaining.map((item) => (
                          <li key={item.id}>
                            <button type="button" role="menuitem" onClick={() => { storeAdded(addPrioritySubmodule(added, module.id, item.id)); setMenuId(null); }}>
                              {item.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="client-empty">Nothing is waiting in the modules you can open.</p>
          )}
          <form
            className="client-assist-ask"
            onSubmit={(event) => {
              event.preventDefault();
              const query = draft.trim();
              if (!query) return;
              navigate(`/app/connectivity/clients?q=${encodeURIComponent(query)}`);
            }}
          >
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={ask} aria-label={ask} />
            <button type="submit" aria-label="Search accounts">↑</button>
          </form>
          <p className="client-assist-hint">{hint}</p>
        </div>
      ) : (
        <div className="top-priorities-counts">
          {modules.map((module) => (
            <span key={module.id}>
              <i className={module.tone} aria-hidden="true" />
              <b>{module.count}</b>
              <span className="sr-only">{module.label}</span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
