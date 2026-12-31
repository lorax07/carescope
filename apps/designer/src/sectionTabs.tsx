import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { buttonFormat1 } from "./buttonFormat1";

export type PinnedTab = {
  id: string;
  title: string;
  kind: "sample" | "sample-log" | "instrument" | "instrument-catalog" | "instrument-connection" | "run" | "testing" | "migration-run" | "report-design" | "account" | "contact" | "claim" | "quality" | "order";
  recordId: string;
  accountId?: string;
};

export type WorkspacePresentation = "tab" | "screen";

type SectionTabsValue = {
  section: string;
  tabs: PinnedTab[];
  activeId: string | null;
  presentation: WorkspacePresentation;
  pin: (tab: Omit<PinnedTab, "id">) => void;
  select: (id: string) => void;
  close: (id: string) => void;
  showSection: (sectionId?: string) => void;
  setPresentation: (presentation: WorkspacePresentation) => void;
  setDirty: (id: string, dirty: boolean) => void;
  leaveRequest: { token: number; tabId: string } | null;
  acceptLeave: () => void;
  cancelLeave: () => void;
};

const SectionTabsContext = createContext<SectionTabsValue | null>(null);

export function sectionFromPath(path: string): string {
  if (path.startsWith("/app/ops/testing")) return "testing";
  if (path.startsWith("/app/ops/review")) return "review";
  if (path.startsWith("/app/ops/release")) return "release";
  if (path.startsWith("/app/ops/instruments")) return "ops-instruments";
  if (path.startsWith("/app/ops/storage")) return "ops-storage";
  if (path.startsWith("/app/instruments")) return "instruments";
  if (path.startsWith("/app/design") || path.startsWith("/app/workflows")) return "design";
  if (path.startsWith("/app/connectivity")) return "connectivity";
  if (path.startsWith("/app/quality")) return "quality";
  if (path.startsWith("/app/billing")) return "billing";
  if (path.startsWith("/app/insights")) return "insights";
  if (path.startsWith("/app/migration")) return "migration";
  if (path.startsWith("/app/connect")) return "connect";
  if (path.startsWith("/app/resources")) return "resources";
  if (path.startsWith("/app/reports")) return "reports";
  if (path === "/app" || path === "/app/") return "overview";
  return "home";
}

export function SectionTabsProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const section = sectionFromPath(location.pathname);
  const [bySection, setBySection] = useState<Record<string, PinnedTab[]>>({});
  const [active, setActive] = useState<Record<string, string | null>>({});
  const [presentationBySection, setPresentationBySection] = useState<Record<string, WorkspacePresentation>>({});
  const [leaveRequest, setLeaveRequest] = useState<{ token: number; tabId: string } | null>(null);
  const dirtyRef = useRef(new Set<string>());
  const pendingRef = useRef<(() => void) | null>(null);

  const value = useMemo<SectionTabsValue>(() => {
    const tabs = bySection[section] ?? [];
    const activeId = active[section] ?? null;
    function requestLeave(action: () => void) {
      if (activeId && dirtyRef.current.has(activeId)) {
        pendingRef.current = action;
        setLeaveRequest({ token: Date.now(), tabId: activeId });
        return;
      }
      action();
    }
    return {
      section,
      tabs,
      activeId,
      presentation: presentationBySection[section] ?? "tab",
      leaveRequest,
      pin(tab) {
        requestLeave(() => {
          const id = tab.kind === "contact" ? `contact:${tab.accountId ?? ""}:${tab.recordId}` : `${tab.kind}:${tab.recordId}`;
          setBySection((current) => {
            const list = current[section] ?? [];
            if (list.some((item) => item.id === id)) return current;
            return { ...current, [section]: [...list, { ...tab, id }] };
          });
          setActive((current) => ({ ...current, [section]: id }));
        });
      },
      select(id) {
        if (id === activeId) return;
        requestLeave(() => setActive((current) => ({ ...current, [section]: id })));
      },
      close(id) {
        const action = () => {
          dirtyRef.current.delete(id);
          setBySection((current) => ({
            ...current,
            [section]: (current[section] ?? []).filter((tab) => tab.id !== id),
          }));
          setActive((current) => ({ ...current, [section]: current[section] === id ? null : current[section] }));
        };
        if (id === activeId) requestLeave(action);
        else action();
      },
      showSection(sectionId) {
        const key = sectionId ?? section;
        requestLeave(() => setActive((current) => ({ ...current, [key]: null })));
      },
      setPresentation(presentation) {
        setPresentationBySection((current) => ({ ...current, [section]: presentation }));
      },
      setDirty(id, dirty) {
        if (dirty) dirtyRef.current.add(id);
        else dirtyRef.current.delete(id);
      },
      acceptLeave() {
        const action = pendingRef.current;
        pendingRef.current = null;
        setLeaveRequest(null);
        action?.();
      },
      cancelLeave() {
        pendingRef.current = null;
        setLeaveRequest(null);
      },
    };
  }, [section, bySection, active, presentationBySection, leaveRequest]);

  return <SectionTabsContext.Provider value={value}>{children}</SectionTabsContext.Provider>;
}

export function useSectionTabs(): SectionTabsValue {
  const value = useContext(SectionTabsContext);
  if (!value) throw new Error("Section tabs are unavailable");
  return value;
}

function TabGlyph({ name }: { name: "main" | PinnedTab["kind"] }) {
  const common = {
    viewBox: "0 0 16 16",
    width: 15,
    height: 15,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (name === "main") {
    return (
      <svg {...common}>
        <rect x="1.6" y="1.6" width="5" height="5" rx="1" />
        <rect x="9.4" y="1.6" width="5" height="5" rx="1" />
        <rect x="1.6" y="9.4" width="5" height="5" rx="1" />
        <rect x="9.4" y="9.4" width="5" height="5" rx="1" />
      </svg>
    );
  }
  if (name === "migration-run") {
    return (
      <svg {...common}>
        <path d="M3 4h7M8 2l2 2-2 2M13 12H6M8 10l-2 2 2 2" />
      </svg>
    );
  }
  if (name === "account") {
    return (
      <svg {...common}>
        <circle cx="8" cy="5.4" r="2.2" />
        <path d="M3.4 13.2c.6-2.6 2.3-4 4.6-4s4 1.4 4.6 4" />
      </svg>
    );
  }
  if (name === "instrument" || name === "instrument-catalog" || name === "instrument-connection" || name === "run" || name === "testing") {
    return (
      <svg {...common}>
        <rect x="1.8" y="3.2" width="12.4" height="8" rx="1.4" />
        <path d="M5 3.2V2.2h6v1M5 11.2v1.2M11 11.2v1.2" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M3 3.2h10M3 6.6h10M3 10h7M3 13.2h5" />
    </svg>
  );
}

function WorkspaceViewToggle() {
  const tabs = useSectionTabs();
  return (
    <div className="screen-view-toggle" role="group" aria-label="Workspace view">
      {(["tab", "screen"] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          aria-pressed={tabs.presentation === mode}
          className={buttonFormat1(tabs.presentation === mode)}
          onClick={() => tabs.setPresentation(mode)}
        >
          {mode === "tab" ? "Tab view" : "Full screen view"}
        </button>
      ))}
    </div>
  );
}

/** The section stays the first tab. Tab Screen adds the next one. */
export function SectionTabStrip({ mainLabel, always = false }: { mainLabel: string; always?: boolean }) {
  const tabs = useSectionTabs();
  if (!always && tabs.tabs.length === 0) return null;
  const mainOn = tabs.activeId == null;

  return (
    <div className="lims-screen-tabs-row basicworkflow01">
      <div className="lims-screen-tabs" role="tablist" aria-label="Tabbed screens">
        <button type="button" role="tab" aria-selected={mainOn} className={mainOn ? "is-on" : undefined} onClick={() => tabs.showSection()}>
          <TabGlyph name="main" />
          {mainLabel}
        </button>
        {tabs.tabs.map((tab) => {
          const selected = tabs.activeId === tab.id;
          return (
            <div key={tab.id} className={`lims-screen-tab${selected ? " is-on" : ""}`}>
              <button type="button" role="tab" aria-selected={selected} onClick={() => tabs.select(tab.id)}>
                <TabGlyph name={tab.kind} />
                {tab.title}
              </button>
              <button type="button" className="lims-screen-tab-close" aria-label={`Close ${tab.title}`} onClick={() => tabs.close(tab.id)}>
                ×
              </button>
            </div>
          );
        })}
      </div>
      {tabs.tabs.length > 0 ? <WorkspaceViewToggle /> : null}
    </div>
  );
}
