import type { NodePlugin, WorkflowEdge, WorkflowNode } from "@carescope/workflow-core";

export type CliGraph = {
  name: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
};

export type CliAction = "validate" | "arrange" | "undo" | "save" | "clear";

export type CliResult = {
  graph: CliGraph;
  lines: string[];
  changed: boolean;
  label?: string;
  action?: CliAction;
};

type Stage = { type: string; label: string };

const STAGE_WORDS: [RegExp, string][] = [
  [/\bai\b|machine learning|model decision/, "ai_decision"],
  [/\bsign(ature| off|off|ed)?\b|e-?sign/, "electronic_signature"],
  [/approv|authori[sz]|sign-off/, "approval"],
  [/review|check results|verify results|inspect/, "review"],
  [/email|e-mail|mail\b/, "email"],
  [/\bsms\b|text message/, "sms"],
  [/notif|alert|inform/, "notification"],
  [/report|certificate|\bcoa\b/, "report_generation"],
  [/barcode|scan/, "barcode_scan"],
  [/\bqr\b/, "qr_scan"],
  [/upload|attach/, "file_upload"],
  [/calculat|compute/, "calculation"],
  [/validat/, "data_validation"],
  [/instrument|analy[sz]er|run (the )?test|testing|assay|\btest\b/, "instrument_action"],
  [/decision|branch|\bif\b|decide/, "decision"],
  [/condition/, "condition"],
  [/wait|delay|hold|incubate/, "delay"],
  [/timer|deadline/, "timer"],
  [/schedul/, "scheduled_trigger"],
  [/\bapi\b|ehr|interface/, "api_call"],
  [/webhook/, "webhook"],
  [/assign|route to/, "role_assignment"],
  [/exception|error/, "exception_handling"],
  [/document|\bform\b/, "document_generation"],
  [/script/, "script_execution"],
  [/loop|repeat/, "loop"],
  [/split/, "split"],
  [/merge/, "merge"],
  [/parallel/, "parallel"],
];

const PRESETS: { match: RegExp; name: string; stages: string[] }[] = [
  { match: /capa|deviation|nonconform/, name: "CAPA workflow", stages: ["Report deviation", "Assign investigator", "Investigate cause", "Review findings", "Approve corrective action", "Notify quality team"] },
  { match: /release|result/, name: "Result release", stages: ["Validate results", "Review results", "Approve release", "Sign release", "Generate report", "Email client"] },
  { match: /receiv|intake|accession/, name: "Sample intake", stages: ["Receive sample", "Scan barcode", "Validate sample details", "Accession sample", "Notify analyst"] },
  { match: /test|run|batch/, name: "Sample testing", stages: ["Receive sample", "Scan barcode", "Prepare batch", "Run test", "Review results", "Approve results", "Generate report"] },
  { match: /billing|claim|invoice|revenue/, name: "Billing workflow", stages: ["Capture charge", "Validate charge", "Review claim", "Submit claim to API", "Notify billing team"] },
  { match: /instrument|calibrat|maintenance/, name: "Instrument maintenance", stages: ["Schedule maintenance", "Assign technician", "Run calibration test", "Review calibration", "Approve instrument"] },
  { match: /storage|store|freezer/, name: "Sample storage", stages: ["Scan barcode", "Assign storage location", "Store sample", "Notify lab manager"] },
  { match: /document|sop|change control/, name: "Document control", stages: ["Draft document", "Review document", "Approve document", "Sign document", "Notify staff"] },
];

const HELP = [
  "Describe the workflow you want, or use a command.",
  "  build <description>        Build a workflow from a description",
  "  add <stage> [after <stage>] Add a stage before End",
  "  remove <stage>             Remove a stage",
  "  rename <stage> to <name>   Rename a stage",
  "  connect <stage> to <stage> Connect two stages",
  "  name <workflow name>       Name this workflow",
  "  list                       Show the stages",
  "  types                      Show available stage types",
  "  validate · arrange · undo · save · clear",
];

export const CLI_OPENING = [
  "Workflow builder",
  "Tell me what this workflow should do, and I will lay out the stages.",
  "Try: Build a sample testing workflow",
  "Or: Receive sample, then run test, then review results, then email client",
  "Type help for commands. You can also drag stages onto the canvas.",
];

const ROLE_WORDS: [RegExp, string][] = [
  [/manager|supervisor/, "lab_manager"],
  [/quality|\bqa\b/, "qa_officer"],
  [/reviewer|review/, "reviewer"],
  [/admin/, "admin"],
];

function roleFor(text: string, fallback: string): string {
  const lower = text.toLowerCase();
  return ROLE_WORDS.find(([pattern]) => pattern.test(lower))?.[1] ?? fallback;
}

export function defaultStageConfig(plugin: NodePlugin | undefined, label: string): Record<string, unknown> {
  if (!plugin) return {};
  const config: Record<string, unknown> = {};
  const known: Record<string, unknown> = {
    reviewerRole: roleFor(label, "reviewer"),
    approverRole: roleFor(label, "lab_manager"),
    role: roleFor(label, "analyst"),
    userId: "analyst",
    meaning: `I approve ${label}`,
    expression: "true",
    instrumentId: "primary-analyzer",
    action: label,
    method: "POST",
    url: "/api/workflow",
    prompt: label,
    recipients: "lab_manager",
    message: label,
    to: plugin.type === "sms" ? "on-call" : "client",
    subject: label,
    body: label,
    cron: "0 8 * * 1-5",
    templateId: "standard",
    reportType: "sample",
    outputVariable: "result",
    script: "true",
  };
  for (const field of plugin.configSchema.fields) {
    if (field.default !== undefined) config[field.name] = field.default;
    else if (field.required) {
      config[field.name] = known[field.name] ?? field.options?.[0]?.value ?? (field.type === "number" ? 1 : field.type === "boolean" ? true : label);
    }
  }
  if (plugin.configSchema.fields.some((field) => field.name === "instructions")) config.instructions = label;
  return config;
}

function clean(text: string): string {
  return text.trim().replace(/^["'“”]+|["'“”.!?]+$/g, "").trim();
}

function titleCase(text: string): string {
  const value = clean(text).replace(/\s+/g, " ");
  return value ? value[0]!.toUpperCase() + value.slice(1) : value;
}

function stripFiller(text: string): string {
  return clean(text)
    .replace(/^(please\s+)?(and\s+)?(then\s+)?/i, "")
    .replace(/^(a|an|the|another|new)\s+/i, "")
    .replace(/\s+(stage|step|node)$/i, "")
    .trim();
}

function findPlugin(plugins: NodePlugin[], text: string): NodePlugin | undefined {
  const key = text.toLowerCase().replace(/[\s-]+/g, "_");
  return plugins.find((plugin) => plugin.type === key || plugin.label.toLowerCase() === text.toLowerCase());
}

export function stageFor(text: string, plugins: NodePlugin[]): Stage {
  const phrase = stripFiller(text);
  const exact = findPlugin(plugins, phrase);
  if (exact) return { type: exact.type, label: exact.label };
  const lower = phrase.toLowerCase();
  const typed = STAGE_WORDS.find(([pattern]) => pattern.test(lower))?.[1];
  const type = typed && plugins.some((plugin) => plugin.type === typed) ? typed : "task";
  return { type, label: titleCase(phrase) };
}

function makeNode(stage: Stage, plugins: NodePlugin[], index: number): WorkflowNode {
  const plugin = plugins.find((item) => item.type === stage.type);
  return {
    id: crypto.randomUUID(),
    type: stage.type as WorkflowNode["type"],
    label: stage.label,
    description: plugin?.description,
    position: { x: 80 + index * 280, y: 160 },
    config: defaultStageConfig(plugin, stage.label),
  };
}

function link(source: string, target: string): WorkflowEdge {
  return { id: crypto.randomUUID(), source, target, edgeType: "default" };
}

function findNode(graph: CliGraph, text: string): WorkflowNode | undefined {
  const key = stripFiller(text).toLowerCase();
  if (!key) return undefined;
  const index = /^#?(\d+)$/.exec(key);
  if (index) return ordered(graph)[Number(index[1]) - 1];
  return graph.nodes.find((node) => node.label.toLowerCase() === key)
    ?? graph.nodes.find((node) => node.label.toLowerCase().includes(key))
    ?? graph.nodes.find((node) => key.includes(node.label.toLowerCase()))
    ?? graph.nodes.find((node) => node.type === key.replace(/\s+/g, "_"));
}

function ordered(graph: CliGraph): WorkflowNode[] {
  const start = graph.nodes.find((node) => node.type === "start");
  const seen = new Set<string>();
  const result: WorkflowNode[] = [];
  const visit = (id: string) => {
    if (seen.has(id)) return;
    const node = graph.nodes.find((item) => item.id === id);
    if (!node) return;
    seen.add(id);
    result.push(node);
    for (const edge of graph.edges) if (edge.source === id) visit(edge.target);
  };
  if (start) visit(start.id);
  for (const node of graph.nodes) visit(node.id);
  return [...result.filter((node) => node.type !== "end"), ...result.filter((node) => node.type === "end")];
}

function listLines(graph: CliGraph): string[] {
  return [
    `${graph.name} · ${graph.nodes.length} stages`,
    ...ordered(graph).map((node, index) => `  ${index + 1}. ${node.label} (${node.type.replace(/_/g, " ")})`),
  ];
}

function insertStage(graph: CliGraph, node: WorkflowNode, after?: WorkflowNode): CliGraph {
  const end = graph.nodes.find((item) => item.type === "end");
  let edges = graph.edges.slice();
  if (after && after.type !== "end") {
    const out = edges.find((edge) => edge.source === after.id);
    if (out) {
      edges = edges.map((edge) => (edge.id === out.id ? { ...edge, target: node.id } : edge));
      edges.push(link(node.id, out.target));
    } else {
      edges.push(link(after.id, node.id));
    }
  } else if (end) {
    const into = edges.filter((edge) => edge.target === end.id).at(-1);
    if (into) {
      edges = edges.map((edge) => (edge.id === into.id ? { ...edge, target: node.id } : edge));
      edges.push(link(node.id, end.id));
    } else {
      const last = ordered(graph).filter((item) => item.type !== "end").at(-1);
      if (last) edges.push(link(last.id, node.id));
      edges.push(link(node.id, end.id));
    }
  } else {
    const last = ordered(graph).at(-1);
    if (last) edges.push(link(last.id, node.id));
  }
  return { ...graph, nodes: [...graph.nodes, node], edges };
}

function removeStage(graph: CliGraph, node: WorkflowNode): CliGraph {
  const incoming = graph.edges.filter((edge) => edge.target === node.id);
  const outgoing = graph.edges.filter((edge) => edge.source === node.id);
  const edges = graph.edges.filter((edge) => edge.source !== node.id && edge.target !== node.id);
  for (const before of incoming) {
    for (const next of outgoing) {
      if (before.source !== next.target && !edges.some((edge) => edge.source === before.source && edge.target === next.target)) {
        edges.push(link(before.source, next.target));
      }
    }
  }
  return { ...graph, nodes: graph.nodes.filter((item) => item.id !== node.id), edges };
}

function splitStages(text: string): string[] {
  const normalized = text.replace(/\s*(->|→|=>)\s*/g, ", ");
  const parts = normalized
    .split(/\s*(?:,|;|\n|\bthen\b|\bafter that\b|\bfollowed by\b|\band finally\b|\bfinally\b)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
  const last = parts.at(-1);
  if (last && /\sand\s/i.test(last)) {
    const [head, ...rest] = last.split(/\s+and\s+/i);
    const tail = rest.join(" and ");
    const tailIsStage = STAGE_WORDS.some(([pattern]) => pattern.test(tail.toLowerCase())) || parts.length > 1;
    if (head && tail && tailIsStage) parts.splice(parts.length - 1, 1, head, tail);
  }
  return parts
    .map((part) => stripFiller(part.replace(/^(first|next|lastly)\s+/i, "")))
    .filter((part) => part && !/^(start|end|begin|finish|done)$/i.test(part));
}

function parseBuild(text: string, plugins: NodePlugin[]): { name?: string; stages: Stage[] } | null {
  let body = clean(text).replace(/^(please\s+)?(can you\s+|could you\s+|i want\s+(you\s+)?to\s+|i need\s+)?/i, "");
  body = body.replace(/^(build|create|make|generate|design|draft|set up|setup|start)\s+(me\s+)?/i, "");
  let name: string | undefined;
  const named = /^(?:(?:a|an|the)\s+)?(.*?)\s*workflow\b\s*(?:(?:called|named)\s+([^:,]+?)\s*(?=that|which|with|where|:|,|$))?\s*(?:that|which|with|where|for|:|-|,)?\s*(.*)$/i.exec(body);
  if (named) {
    const [, before = "", called, rest = ""] = named;
    const label = clean(called ?? before).replace(/^(a|an|the|new)\s+/i, "");
    if (label) name = titleCase(called ? label : `${label} workflow`);
    body = rest;
  }
  const pieces = splitStages(body);
  if (pieces.length >= 2) {
    return { name, stages: pieces.map((piece) => stageFor(piece, plugins)) };
  }
  const subject = `${name ?? ""} ${body}`.toLowerCase();
  const preset = PRESETS.find((item) => item.match.test(subject));
  if (preset) return { name: name ?? preset.name, stages: preset.stages.map((stage) => stageFor(stage, plugins)) };
  if (name && pieces.length === 1) return { name, stages: [stageFor(pieces[0]!, plugins)] };
  return null;
}

function buildGraph(graph: CliGraph, stages: Stage[], plugins: NodePlugin[], name?: string): CliGraph {
  const start = graph.nodes.find((node) => node.type === "start") ?? makeNode({ type: "start", label: "Start" }, plugins, 0);
  const end = graph.nodes.find((node) => node.type === "end") ?? makeNode({ type: "end", label: "End" }, plugins, stages.length + 1);
  const middle = stages.filter((stage) => stage.type !== "start" && stage.type !== "end").map((stage, index) => makeNode(stage, plugins, index + 1));
  const nodes = [start, ...middle, end];
  const edges = nodes.slice(0, -1).map((node, index) => link(node.id, nodes[index + 1]!.id));
  return { name: name ?? graph.name, nodes, edges };
}

function reply(graph: CliGraph, ...lines: string[]): CliResult {
  return { graph, lines, changed: false };
}

function change(graph: CliGraph, label: string, ...lines: string[]): CliResult {
  return { graph, lines, changed: true, label };
}

export function runWorkflowCommand(input: string, graph: CliGraph, plugins: NodePlugin[]): CliResult {
  const raw = input.trim().replace(/^\/+/, "");
  if (!raw) return reply(graph);
  const lower = raw.toLowerCase().replace(/[.!?]+$/, "");
  const text = raw.replace(/^(please\s+|can you\s+|could you\s+)/i, "");

  if (/^(help|\?|commands)$/.test(lower)) return reply(graph, ...HELP);
  if (/^(list|show|stages|status|show stages|list stages|what('s| is) (in|on) (this|the) (workflow|canvas))$/.test(lower)) return reply(graph, ...listLines(graph));
  if (/^(types|stage types|nodes)$/.test(lower)) return reply(graph, "Available stage types:", ...plugins.map((plugin) => `  ${plugin.label}`));
  if (/^(validate|check|validate (the |this )?workflow)$/.test(lower)) return { ...reply(graph), action: "validate" };
  if (/^(arrange|auto arrange|tidy|layout|clean up)$/.test(lower)) return { ...reply(graph, "Arranging the stages."), action: "arrange" };
  if (/^(undo|undo that)$/.test(lower)) return { ...reply(graph, "Undid the last change."), action: "undo" };
  if (/^(save|save (the |this )?workflow)$/.test(lower)) return { ...reply(graph, `Saved ${graph.name}.`), action: "save" };
  if (/^(clear|cls|clear screen)$/.test(lower)) return { ...reply(graph), action: "clear" };
  if (/^(reset|start over|clear (the )?(workflow|canvas))$/.test(lower)) {
    const next = buildGraph(graph, [], plugins);
    return change(next, "Reset workflow", "Cleared the stages. Start and End remain.");
  }

  const naming = /^(?:name|call|title|rename (?:the |this )?workflow(?: to)?|set (?:the )?name(?: to)?)\s+(?:(?:it|this|this workflow|the workflow)\s+)?(?:to\s+)?(.+)$/i.exec(text);
  if (naming) {
    const name = clean(naming[1]!);
    return change({ ...graph, name }, `Named workflow ${name}`, `Named this workflow ${name}.`);
  }

  const renaming = /^rename\s+(.+?)\s+(?:to|as)\s+(.+)$/i.exec(text);
  if (renaming) {
    const node = findNode(graph, renaming[1]!);
    if (!node) return reply(graph, `I could not find ${clean(renaming[1]!)}. Type list to see the stages.`);
    const label = titleCase(renaming[2]!);
    const next = { ...graph, nodes: graph.nodes.map((item) => (item.id === node.id ? { ...item, label } : item)) };
    return change(next, `Renamed ${node.label}`, `Renamed ${node.label} to ${label}.`);
  }

  const removing = /^(?:remove|delete|drop|take out)\s+(.+)$/i.exec(text);
  if (removing) {
    const node = findNode(graph, removing[1]!);
    if (!node) return reply(graph, `I could not find ${clean(removing[1]!)}. Type list to see the stages.`);
    if (node.type === "start" || node.type === "end") return reply(graph, `${node.label} stays on the workflow.`);
    return change(removeStage(graph, node), `Removed ${node.label}`, `Removed ${node.label} and joined the stages around it.`);
  }

  const connecting = /^(?:connect|link|join)\s+(.+?)\s+(?:to|with|->|→)\s+(.+)$/i.exec(text);
  if (connecting) {
    const from = findNode(graph, connecting[1]!);
    const to = findNode(graph, connecting[2]!);
    if (!from || !to) return reply(graph, `I could not find ${clean(from ? connecting[2]! : connecting[1]!)}. Type list to see the stages.`);
    if (from.id === to.id) return reply(graph, "Choose two different stages.");
    if (graph.edges.some((edge) => edge.source === from.id && edge.target === to.id)) return reply(graph, `${from.label} already connects to ${to.label}.`);
    return change({ ...graph, edges: [...graph.edges, link(from.id, to.id)] }, `Connected ${from.label} to ${to.label}`, `Connected ${from.label} to ${to.label}.`);
  }

  const adding = /^(?:add|insert|append|include|put)\s+(.+?)(?:\s+(after|before)\s+(.+))?$/i.exec(text);
  if (adding) {
    const [, what = "", where, anchorText] = adding;
    const anchor = anchorText ? findNode(graph, anchorText) : undefined;
    if (anchorText && !anchor) return reply(graph, `I could not find ${clean(anchorText)}. Type list to see the stages.`);
    let after = anchor;
    if (anchor && where?.toLowerCase() === "before") {
      const into = graph.edges.find((edge) => edge.target === anchor.id);
      after = into ? graph.nodes.find((node) => node.id === into.source) : undefined;
      if (!after) return reply(graph, `Nothing comes before ${anchor.label}.`);
    }
    const pieces = splitStages(what);
    if (!pieces.length) return reply(graph, "Name the stage to add, for example: add review results");
    let next = graph;
    const added: string[] = [];
    for (const piece of pieces) {
      const stage = stageFor(piece, plugins);
      if (stage.type === "start" || stage.type === "end") continue;
      const node = makeNode(stage, plugins, next.nodes.length);
      next = insertStage(next, node, after);
      if (after) after = node;
      added.push(`Added ${node.label} (${node.type.replace(/_/g, " ")})`);
    }
    if (!added.length) return reply(graph, "Start and End are already on the workflow.");
    return change(next, added[0]!, ...added, "Done");
  }

  const explicit = /^(build|create|make|generate|design|draft|set up|setup)\b/i.test(text) || /\bworkflow\b/i.test(text);
  const sequenced = /,|->|→|\bthen\b|followed by/i.test(text);
  if (explicit || sequenced) {
    const plan = parseBuild(text, plugins);
    if (plan && plan.stages.length) {
      const next = buildGraph(graph, plan.stages, plugins, plan.name);
      return change(
        next,
        `Built ${next.name}`,
        `Building ${next.name}`,
        ...next.nodes.filter((node) => node.type !== "start" && node.type !== "end").map((node) => `  + ${node.label} (${node.type.replace(/_/g, " ")})`),
        `Connected ${next.nodes.length} stages from Start to End.`,
        "Done",
      );
    }
    return reply(graph, "Tell me the steps in order, for example:", "  Receive sample, then run test, then review results");
  }

  const plugin = findPlugin(plugins, stripFiller(text));
  if (plugin && plugin.type !== "start" && plugin.type !== "end") {
    return runWorkflowCommand(`add ${plugin.label}`, graph, plugins);
  }
  return reply(graph, "I did not catch that. Describe the steps in order, or type help for commands.");
}
