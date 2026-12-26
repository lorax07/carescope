import type { ReactNode } from "react";
import type { SampleCondition } from "../samples";
import type { WorkflowStage } from "../workflowStages";
import { StageGlyph } from "./StageConditionCell";

const CONDITION_COLOR: Record<SampleCondition, string> = {
  normal: "#7ddec0",
  on_hold: "#f0a202",
  problem: "#e07a3d",
  cancelled: "#98a2b3",
  rejected: "#ef4444",
};

const PRIORITY_COLOR: Record<string, string> = {
  STAT: "#ef4444",
  Rush: "#f0a202",
  Routine: "#7b6cf6",
};

export function stageFilterIcon(stage: WorkflowStage): ReactNode {
  return <StageGlyph stage={stage} filled size={14} />;
}

export function conditionFilterIcon(condition: SampleCondition): ReactNode {
  return <i style={{ background: CONDITION_COLOR[condition] }} />;
}

export function priorityFilterIcon(priority: string): ReactNode {
  return <i style={{ background: PRIORITY_COLOR[priority] ?? "#7b6cf6" }} />;
}
