import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { WorkflowDefinition } from "@carescope/workflow-core";
import { SYSTEM_WORKFLOWS, type SystemWorkflowDefinition } from "../systemWorkflows";
import { SamplesPage } from "../pages/SamplesPage";
import { OpsInstrumentsPage } from "../pages/OpsInstrumentsPage";
import { StorageManagerPage } from "../pages/StorageManagerPage";
import { InstrumentInterfacePage } from "../pages/InstrumentInterfacePage";
import { InstrumentAcquirePage, InstrumentQueuePage, InstrumentReviewPage } from "../pages/instruments/InstrumentWork";
import { LabResourcesPage } from "../pages/LabResourcesPage";
import { CrmClientsPage } from "../pages/crm/CrmClientsPage";
import { CrmTasksPage } from "../pages/crm/CrmTasksPage";
import { CrmOpportunitiesPage } from "../pages/crm/CrmOpportunitiesPage";
import { CrmAnalyticsPage } from "../pages/crm/CrmAnalyticsPage";
import { CrmInboxPage } from "../pages/crm/CrmInboxPage";
import { ComplianceOverview } from "../pages/quality/complianceWorkspace";
import { RcmOverviewPage } from "../pages/rcm/RcmOverviewPage";
import { RcmClaimsPage } from "../pages/rcm/RcmClaimsPage";
import { RcmDenialsPage } from "../pages/rcm/RcmDenialsPage";
import { RcmPaymentsPage } from "../pages/rcm/RcmPaymentsPage";
import { RcmAnalyticsPage } from "../pages/rcm/RcmAnalyticsPage";
import { InsightsChatPage } from "../pages/InsightsChatPage";
import { ConnectPage } from "../pages/connect/ConnectPages";
import { MigrationPage } from "../pages/migration/MigrationPages";
import { ReportsWorkspace } from "../pages/reports/ReportsWorkspace";

export type ScreenUiModel = {
  id: string;
  name: string;
  title: string;
  description: string;
  fields: string;
  primaryAction: string;
  elementText?: Record<string, string>;
  requiredFields?: string[];
};

const EDITABLE = "button, a, h1, h2, h3, th, label, summary, [role='button'], input, textarea, select";

function systemWorkflowFor(workflow: WorkflowDefinition | null): SystemWorkflowDefinition | undefined {
  if (!workflow) return undefined;
  return SYSTEM_WORKFLOWS.find((item) => workflow.tags.includes(item.id) || workflow.name === item.name);
}

function LiveSubmoduleScreen({ workflow }: { workflow: SystemWorkflowDefinition }) {
  if (workflow.id === "operations-home") return <SamplesPage view="home" />;
  if (workflow.id === "operations-testing") return <SamplesPage view="testing" />;
  if (workflow.id === "operations-review") return <SamplesPage view="review" />;
  if (workflow.id === "operations-release") return <SamplesPage view="release" />;
  if (workflow.module === "Sequence Operations" && workflow.submodule === "Instruments") return <OpsInstrumentsPage />;
  if (workflow.module === "Sequence Operations" && workflow.submodule === "Storage Manager") return <StorageManagerPage />;
  if (workflow.id === "instruments-registry") return <InstrumentInterfacePage />;
  if (workflow.id === "instruments-queue") return <InstrumentQueuePage />;
  if (workflow.id === "instruments-acquire") return <InstrumentAcquirePage />;
  if (workflow.id === "instruments-review") return <InstrumentReviewPage />;
  if (workflow.module === "Lab Resources") return <LabResourcesPage />;
  if (workflow.submodule === "Accounts") return <CrmClientsPage />;
  if (workflow.submodule === "Cases") return <CrmTasksPage />;
  if (workflow.submodule === "Marketing") return <CrmOpportunitiesPage />;
  if (workflow.submodule === "Growth Hub") return <CrmAnalyticsPage />;
  if (workflow.submodule === "Inbox") return <CrmInboxPage />;
  if (workflow.module === "Sequence Compliance") return <ComplianceOverview />;
  if (workflow.submodule === "Claims") return <RcmClaimsPage />;
  if (workflow.submodule === "Exceptions") return <RcmDenialsPage />;
  if (workflow.submodule === "Cash") return <RcmPaymentsPage />;
  if (workflow.submodule === "Performance") return <RcmAnalyticsPage />;
  if (workflow.module === "Sequence Revenue") return <RcmOverviewPage />;
  if (workflow.module === "Sequence Insights") return <InsightsChatPage />;
  if (workflow.submodule === "Instrument Manager") return <ConnectPage section="instruments" />;
  if (workflow.submodule === "App connectors") return <ConnectPage section="apps" />;
  if (workflow.module === "Sequence Connect") return <ConnectPage section="interfaces" />;
  if (workflow.module === "Murmur") return <MigrationPage />;
  if (workflow.module === "Report Studio") return <ReportsWorkspace />;
  return null;
}

function elementKey(element: HTMLElement, root: HTMLElement) {
  const parts: string[] = [];
  let node: HTMLElement | null = element;
  while (node && node !== root) {
    const parent: HTMLElement | null = node.parentElement;
    const index = parent ? Array.prototype.indexOf.call(parent.children, node) : 0;
    parts.unshift(`${node.tagName.toLowerCase()}${index}`);
    node = parent;
  }
  return parts.join("/");
}

function elementLabel(element: HTMLElement) {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    return element.getAttribute("aria-label") || element.placeholder || element.value || element.tagName.toLowerCase();
  }
  return (element.getAttribute("aria-label") || element.textContent || element.tagName).replace(/\s+/g, " ").trim();
}

function applyElementText(element: HTMLElement, value: string) {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    if (element.placeholder || !element.value) element.placeholder = value;
    else element.value = value;
    return;
  }
  const textNode = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  if (textNode) textNode.textContent = value;
  else if (element.children.length === 0) element.textContent = value;
  else element.setAttribute("aria-label", value);
}

function TaskScreenCopy({ screen }: { screen: ScreenUiModel }) {
  const fields = screen.fields.split("\n").filter(Boolean);
  const required = new Set(screen.requiredFields ?? []);
  return (
    <div className="workflow-screen-task-copy">
      <p className="lims-eyebrow">{screen.name}</p>
      <h2>{screen.title}</h2>
      <p>{screen.description}</p>
      <div className="workflow-screen-task-fields">
        {fields.map((field) => (
          <label key={field}>
            {field}{required.has(field) ? " *" : ""}
            <input readOnly placeholder={`Enter ${field.toLowerCase()}`} />
          </label>
        ))}
      </div>
      <div className="workflow-screen-task-actions">
        <button type="button" className="btn">Save draft</button>
        <button type="button" className="btn btn-primary">{screen.primaryAction}</button>
      </div>
    </div>
  );
}

export function ScreenUiCopy({
  workflow,
  screen,
  screenIndex,
  onEdit,
  onRequiredChange,
}: {
  workflow: WorkflowDefinition | null;
  screen: ScreenUiModel;
  screenIndex: number;
  onEdit: (elementText: Record<string, string>) => void;
  onRequiredChange: (requiredFields: string[]) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [selectedKey, setSelectedKey] = useState("");
  const [selectedLabel, setSelectedLabel] = useState("");
  const [draft, setDraft] = useState("");
  const system = systemWorkflowFor(workflow);
  const showLive = screenIndex === 0 && Boolean(system);
  const fields = screen.fields.split("\n").map((field) => field.trim()).filter(Boolean);
  const required = new Set(screen.requiredFields ?? []);

  function toggleRequired(field: string) {
    const next = required.has(field) ? [...required].filter((item) => item !== field) : [...required, field];
    onRequiredChange(fields.filter((label) => next.includes(label)));
  }

  useEffect(() => {
    setSelectedKey("");
    setSelectedLabel("");
    setDraft("");
  }, [screen.id]);

  useEffect(() => {
    const root = stageRef.current;
    if (!root) return;
    root.querySelectorAll(".is-screen-edit").forEach((node) => node.classList.remove("is-screen-edit"));
    for (const [key, value] of Object.entries(screen.elementText ?? {})) {
      const match = [...root.querySelectorAll<HTMLElement>("*")].find((element) => elementKey(element, root) === key);
      if (match) applyElementText(match, value);
    }
    if (selectedKey) {
      const selected = [...root.querySelectorAll<HTMLElement>("*")].find((element) => elementKey(element, root) === selectedKey);
      selected?.classList.add("is-screen-edit");
    }
  }, [screen, screenIndex, selectedKey, draft]);

  const choose = (event: MouseEvent<HTMLDivElement>) => {
    const root = stageRef.current;
    const target = event.target as HTMLElement | null;
    if (!root || !target || !root.contains(target)) return;
    event.preventDefault();
    event.stopPropagation();
    const editable = target.closest<HTMLElement>(EDITABLE) ?? target;
    if (!root.contains(editable) || editable === root) return;
    const key = elementKey(editable, root);
    const label = screen.elementText?.[key] || elementLabel(editable);
    setSelectedKey(key);
    setSelectedLabel(label);
    setDraft(label);
  };

  const save = () => {
    if (!selectedKey) return;
    const next = draft.trim();
    if (!next) return;
    onEdit({ ...(screen.elementText ?? {}), [selectedKey]: next });
    setSelectedLabel(next);
  };

  return (
    <div className="workflow-screen-copy">
      <div className="workflow-screen-copy-edit">
        {selectedKey ? (
          <>
            <label>
              Edit {selectedLabel}
              <input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") save();
                }}
              />
            </label>
            <button type="button" className="btn btn-primary" onClick={save}>Save</button>
          </>
        ) : (
          <p>Click an element on the screen to edit it.</p>
        )}
      </div>
      {fields.length ? (
        <div className="workflow-screen-required-fields">
          <p className="lims-eyebrow">Field requirements</p>
          <p>Mark a field mandatory to require it before this screen can continue. Log sample uses these settings when the sample is logged.</p>
          <ul>
            {fields.map((field) => (
              <li key={field}>
                <label>
                  <input
                    type="checkbox"
                    checked={required.has(field)}
                    onChange={() => toggleRequired(field)}
                  />
                  {field}
                  <span>{required.has(field) ? "Mandatory" : "Optional"}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div
        ref={stageRef}
        className="workflow-screen-copy-stage"
        onClickCapture={choose}
      >
        {showLive && system ? <LiveSubmoduleScreen workflow={system} /> : <TaskScreenCopy screen={screen} />}
      </div>
    </div>
  );
}
