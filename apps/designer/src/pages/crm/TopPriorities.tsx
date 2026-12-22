import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useCrm } from "../../crm";
import { readLimsSession } from "../../limsSession";
import { userCanSeeLabResources } from "../../labResourceAccess";
import { NavIcon } from "../../navIcons";
import { attentionMessages } from "../connect/connectModel";
import { useConnect } from "../connect/connectStore";
import { useMigration } from "../migration/migrationStore";
import { closePriorityFlyout, consumeArrival, pinPriorities, unpinPriorities, usePriorityPanel } from "../../priorityPanel";
import { useQuality } from "../../qualitySystem";
import { getSamples } from "../../samples";
import { ModuleGlyph, type ModuleSlug } from "../../sequenceModules";
import { PRIORITY_BOUNCE_MS, addPriorityModule, addPriorityNote, priorityBounceDue, priorityTotal, removePriorityModule, removePriorityNote, selectedPriorityModules, type PriorityNote } from "../../topPriorities";

const COUNT_KEY = "carescope.crm.priority-count";
const TIME_KEY = "carescope.crm.priority-bounce-at";

type Choice = {
  id: string;
  label: string;
  to: string;
  detail: string;
  count: number;
  accessible: boolean;
  mark: ModuleSlug | null;
  nav: string;
};

function ownerId(): string {
  const session = readLimsSession();
  return session?.userId || session?.username || "local";
}

function modulesKey(): string {
  return `carescope.top-priorities.modules.${ownerId()}`;
}

function notesKey(): string {
  return `carescope.top-priorities.notes.${ownerId()}`;
}

function readSelected(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(modulesKey()) || "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

function readNotes(): PriorityNote[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(notesKey()) || "[]") as PriorityNote[];
    return Array.isArray(parsed) ? parsed.filter((note) => note && typeof note.text === "string" && typeof note.id === "string") : [];
  } catch {
    return [];
  }
}

function noteStamp(at: string): string {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(at));
  return `${formatted} CT`;
}

function ModuleMark({ choice }: { choice: Pick<Choice, "mark" | "nav"> }) {
  return (
    <span className="priority-module-mark">
      {choice.mark ? <ModuleGlyph slug={choice.mark} size={18} /> : <NavIcon name={choice.nav} />}
    </span>
  );
}

function PinButton({ pinned, onPin }: { pinned: boolean; onPin: () => void }) {
  return (
    <button type="button" className={`top-priorities-pin${pinned ? " is-on" : ""}`} aria-pressed={pinned} aria-label={pinned ? "Unpin priorities" : "Pin priorities"} onClick={onPin}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9 4.5h6l-.8 5.2 2.3 2.3H7.5l2.3-2.3L9 4.5Z" />
        <path d="M12 12v7.5" />
      </svg>
    </button>
  );
}

export function PriorityHeaderSlot() {
  const { pinned } = usePriorityPanel();
  return (
    <div className="priority-header-slot" data-priority-slot="">
      {pinned ? <TopPriorities surface="page" /> : null}
    </div>
  );
}

/** Pages without a module header still keep the pinned card at the top of the page. */
export function PriorityPageFallback() {
  const { pinned } = usePriorityPanel();
  const { pathname } = useLocation();
  const [missing, setMissing] = useState(false);
  useLayoutEffect(() => {
    if (!pinned) {
      setMissing(false);
      return;
    }
    setMissing(!document.querySelector(".client-hero [data-priority-slot]"));
  }, [pathname, pinned]);
  if (!pinned || !missing) return null;
  return (
    <div className="priority-page-fallback">
      <div className="priority-header-slot" data-priority-slot="">
        <TopPriorities surface="page" />
      </div>
    </div>
  );
}

export function PriorityFlyout() {
  const { open, closing, pinned } = usePriorityPanel();
  const shown = open && !pinned;
  const [place, setPlace] = useState({ top: 64, right: 16, width: 420 });
  useLayoutEffect(() => {
    if (!shown) return;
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
  }, [shown]);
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
  if (!shown) return null;
  return (
    <div id="top-priorities-flyout" className={`priority-flyout${closing ? " is-closing" : ""}`} style={{ top: place.top, right: place.right, width: place.width }}>
      <TopPriorities />
    </div>
  );
}

export function TopPriorities({
  defaultOpen = true,
  surface = "flyout",
}: {
  defaultOpen?: boolean;
  surface?: "page" | "flyout";
}) {
  const panel = usePriorityPanel();
  const crm = useCrm();
  const quality = useQuality();
  const connect = useConnect();
  const migration = useMigration();
  const [open, setOpen] = useState(defaultOpen);
  const [leaving, setLeaving] = useState(false);
  const [pulsing, setPulsing] = useState(false);
  const [entering] = useState(() => surface === "page" && consumeArrival());
  const [draft, setDraft] = useState("");
  const [bouncing, setBouncing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>(readSelected);
  const [notes, setNotes] = useState<PriorityNote[]>(readNotes);
  const catalog = useMemo(() => {
    const session = readLimsSession();
    const resources = userCanSeeLabResources(session?.labId, session?.userId);
    const tasks = crm.overlay.tasks.filter((task) => task.status !== "done").length;
    const agreements = crm.accounts.reduce((sum, account) => sum + account.agreements.filter((item) => item.status !== "Active").length, 0);
    const projects = crm.opportunities.filter((item) => item.stage !== "Won" && item.stage !== "Lost").length;
    const watch = crm.cards.filter((card) => card.health !== "Healthy").length;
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
    const openLab = getSamples().filter((sample) => sample.status !== "released").length;
    const choices: Choice[] = [
      { id: "operations", label: "Lab Operations", to: "/app", detail: "Samples still in the lab.", count: openLab, accessible: true, mark: "operations", nav: "overview" },
      { id: "design", label: "Workflows", to: "/app/design", detail: "Workflows shared across labs.", count: 0, accessible: true, mark: null, nav: "design" },
      { id: "crm", label: "CRM", to: "/app/connectivity", detail: "Tasks, agreements, projects, and accounts that need a person.", count: tasks + agreements + projects + watch, accessible: true, mark: "client", nav: "connectivity" },
      { id: "compliance", label: "Compliance", to: "/app/quality", detail: "Events, CAPA, training, and approvals still open.", count: events + capa + documents + training + changes + audits + risks + equipment + complaints + reviews, accessible: true, mark: "compliance", nav: "quality" },
      { id: "revenue", label: "Revenue", to: "/app/billing", detail: "Charges held, denied, or not yet submitted.", count: held + denied + ready, accessible: true, mark: "revenue", nav: "billing" },
      { id: "insights", label: "Insights", to: "/app/insights", detail: "Briefing and answers.", count: 0, accessible: true, mark: "insights", nav: "insights" },
      { id: "connect", label: "Connect", to: "/app/connect", detail: "Messages and instruments that need a person.", count: attention + idle, accessible: true, mark: null, nav: "connect" },
      { id: "murmur", label: "Murmur", to: "/app/migration", detail: "Migration issues still open.", count: migrationIssues, accessible: true, mark: null, nav: "migration" },
      { id: "reports", label: "Report Studio", to: "/app/reports", detail: "Reports that were sent, and reports that failed.", count: 0, accessible: true, mark: "reports", nav: "reports" },
      { id: "resources", label: "Resources", to: "/app/resources", detail: "Reference data this person can open.", count: 0, accessible: resources, mark: null, nav: "resources" },
    ];
    return choices;
  }, [connect.instruments, connect.messages, crm.accounts, crm.cards, crm.charges, crm.opportunities, crm.overlay.tasks, migration.issues, quality]);
  const modules = selectedPriorityModules(catalog, selected);
  const remaining = catalog.filter((module) => module.accessible && !selected.includes(module.id));
  const total = priorityTotal(modules.map((module) => module.count));

  function storeSelected(next: string[]) {
    setSelected(next);
    localStorage.setItem(modulesKey(), JSON.stringify(next));
  }

  function storeNotes(next: PriorityNote[]) {
    setNotes(next);
    localStorage.setItem(notesKey(), JSON.stringify(next));
  }

  useEffect(() => {
    if (!menuOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    function onPointer(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest(".priority-add-menu") || target.closest(".top-priorities-add")) return;
      setMenuOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [menuOpen]);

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
    setPulsing(false);
    setBouncing(false);
    setLeaving(true);
  }

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => {
      setLeaving(false);
      unpinPriorities();
    }, 360);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  return (
    <section
      className={`client-card top-priorities${open ? " is-open" : ""}${bouncing ? " is-bouncing" : ""}${leaving ? " is-unpinning" : ""}${pulsing ? " is-bell-pulse" : ""}${entering ? " is-pinning" : ""}`}
      data-priorities-slot={surface === "page" ? "" : undefined}
      onAnimationEnd={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.animationName === "priority-unpin") {
          setLeaving(false);
          unpinPriorities();
          return;
        }
        setBouncing(false);
        setPulsing(false);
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
        <div className="top-priorities-tools">
          <button type="button" className="top-priorities-add" aria-label="Add a module" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
          <PinButton pinned={panel.pinned} onPin={onPin} />
        </div>
      </div>
      {menuOpen ? (
        <ul className="priority-add-menu" role="menu" aria-label="Main modules">
          {remaining.length ? remaining.map((module) => (
            <li key={module.id}>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  storeSelected(addPriorityModule(selected, module.id));
                  setMenuOpen(false);
                }}
              >
                <ModuleMark choice={module} />
                {module.label}
              </button>
            </li>
          )) : (
            <li className="priority-add-empty">Every module is on this card.</li>
          )}
        </ul>
      ) : null}
      {open ? (
        <div className="client-assist">
          {modules.length ? (
            <div className="priority-modules">
              {modules.map((module) => (
                <article key={module.id} className="priority-module">
                  <div className="priority-module-head">
                    <b className="priority-module-count">{module.count}</b>
                    <button type="button" aria-label={`Remove ${module.label}`} onClick={() => storeSelected(removePriorityModule(selected, module.id))}>×</button>
                  </div>
                  <Link className="priority-module-card" to={module.to}>
                    <ModuleMark choice={module} />
                    <span>{module.label}</span>
                    <small>{module.detail}</small>
                  </Link>
                </article>
              ))}
            </div>
          ) : null}
          <form
            className="priority-notes-form"
            onSubmit={(event) => {
              event.preventDefault();
              const next = addPriorityNote(notes, draft, { id: crypto.randomUUID(), at: new Date().toISOString() });
              if (next === notes || next.length === notes.length) return;
              storeNotes(next);
              setDraft("");
            }}
          >
            <label className="sr-only" htmlFor={`priority-note-${surface}`}>Add a note</label>
            <input id={`priority-note-${surface}`} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Remind me to do something" aria-label="Add a note" />
            <button type="submit" aria-label="Add note">↑</button>
          </form>
          {notes.length ? (
            <ul className="priority-notes">
              {notes.map((note) => (
                <li key={note.id}>
                  <p>{note.text}</p>
                  <time dateTime={note.at}>{noteStamp(note.at)}</time>
                  <button type="button" aria-label={`Remove note ${note.text}`} onClick={() => storeNotes(removePriorityNote(notes, note.id))}>×</button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <div className="top-priorities-counts">
          {modules.map((module) => (
            <span key={module.id}>
              <ModuleMark choice={module} />
              <b>{module.count}</b>
              <span className="sr-only">{module.label}</span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
