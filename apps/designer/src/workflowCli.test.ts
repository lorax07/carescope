import { describe, expect, it } from "vitest";
import { createBuiltinPlugins, PluginRegistry, validateWorkflow, type WorkflowDefinition } from "@carescope/workflow-core";
import { runWorkflowCommand, type CliGraph } from "./workflowCli";

const plugins = createBuiltinPlugins();

function blank(): CliGraph {
  return {
    name: "Untitled Workflow",
    nodes: [
      { id: "s", type: "start", label: "Start", position: { x: 0, y: 0 }, config: {} },
      { id: "e", type: "end", label: "End", position: { x: 300, y: 0 }, config: {} },
    ],
    edges: [{ id: "l", source: "s", target: "e" }],
  };
}

function path(graph: CliGraph): string[] {
  const labels: string[] = [];
  let id: string | undefined = graph.nodes.find((node) => node.type === "start")?.id;
  while (id) {
    const node = graph.nodes.find((item) => item.id === id)!;
    labels.push(node.label);
    id = graph.edges.find((edge) => edge.source === node.id)?.target;
  }
  return labels;
}

describe("workflow CLI", () => {
  it("builds a workflow from a description", () => {
    const result = runWorkflowCommand("Build a sample testing workflow", blank(), plugins);
    expect(result.changed).toBe(true);
    expect(result.graph.name).toBe("Sample testing workflow");
    expect(path(result.graph)).toContain("Review results");
    expect(path(result.graph).at(-1)).toBe("End");
  });

  it("lays out steps given in order", () => {
    const result = runWorkflowCommand("Receive sample, then run test, then review results and email client", blank(), plugins);
    expect(path(result.graph)).toEqual(["Start", "Receive sample", "Run test", "Review results", "Email client", "End"]);
    expect(result.graph.nodes.map((node) => node.type)).toEqual(["start", "task", "instrument_action", "review", "email", "end"]);
  });

  it("adds, renames, and removes stages", () => {
    let graph = runWorkflowCommand("add receive sample", blank(), plugins).graph;
    graph = runWorkflowCommand("add review results after receive sample", graph, plugins).graph;
    graph = runWorkflowCommand("add scan barcode before review results", graph, plugins).graph;
    expect(path(graph)).toEqual(["Start", "Receive sample", "Scan barcode", "Review results", "End"]);
    graph = runWorkflowCommand("rename scan barcode to check label", graph, plugins).graph;
    graph = runWorkflowCommand("remove check label", graph, plugins).graph;
    expect(path(graph)).toEqual(["Start", "Receive sample", "Review results", "End"]);
  });

  it("names the workflow and reports unknown commands", () => {
    expect(runWorkflowCommand("name Intake", blank(), plugins).graph.name).toBe("Intake");
    expect(runWorkflowCommand("validate", blank(), plugins).action).toBe("validate");
    expect(runWorkflowCommand("hello there", blank(), plugins).changed).toBe(false);
  });

  it("fills required settings so built workflows validate", () => {
    const registry = new PluginRegistry();
    for (const plugin of plugins) registry.register(plugin);
    for (const prompt of ["Build a CAPA workflow", "Build a result release workflow", "Build a billing workflow", "Build an instrument maintenance workflow", "Build a document control workflow"]) {
      const graph = runWorkflowCommand(prompt, blank(), plugins).graph;
      const check = validateWorkflow({ ...graph, status: "draft", triggers: [] } as unknown as WorkflowDefinition, registry);
      expect(check.errors).toEqual([]);
    }
  });
});
