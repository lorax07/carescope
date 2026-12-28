import { useMemo, useState, type DragEvent } from "react";
import type { NodePlugin } from "@carescope/workflow-core";

const COLLAPSIBLE = new Set(["flow", "human", "logic", "laboratory"]);

const CATEGORY_ORDER = [
  "flow",
  "human",
  "logic",
  "laboratory",
  "communication",
  "integration",
  "data",
  "timing",
  "ai",
  "compliance",
  "advanced",
] as const;

interface Props {
  plugins: NodePlugin[];
  onAdd: (plugin: NodePlugin) => void;
}

export function NodePalette({ plugins, onAdd }: Props) {
  const [query, setQuery] = useState("");
  const [closed, setClosed] = useState<Set<string>>(() => new Set());

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = plugins.filter(
      (p) =>
        !q ||
        p.label.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
    const map = new Map<string, NodePlugin[]>();
    for (const p of filtered) {
      const list = map.get(p.category) ?? [];
      list.push(p);
      map.set(p.category, list);
    }
    return CATEGORY_ORDER.filter((c) => map.has(c)).map((c) => ({
      category: c,
      items: map.get(c)!,
    }));
  }, [plugins, query]);

  const onDragStart = (event: DragEvent, plugin: NodePlugin) => {
    event.dataTransfer.setData(
      "application/carescope-node",
      JSON.stringify({
        type: plugin.type,
        label: plugin.label,
        color: plugin.color,
        description: plugin.description,
      })
    );
    event.dataTransfer.effectAllowed = "move";
  };

  return (
    <aside className="palette" aria-label="Workflow stages">
      <div className="workflow-designer-sidebar-head">
        <div>
          <h2>Stages</h2>
          <p>Drag a stage onto the canvas, or double-click to add it.</p>
        </div>
      </div>
      <div className="palette-search">
        <input
          aria-label="Search stages"
          placeholder="Search stages…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <div className="palette-body">
        {grouped.map((group) => {
          const collapsible = COLLAPSIBLE.has(group.category);
          const open = !collapsible || !closed.has(group.category);
          return (
          <div key={group.category} className="palette-category">
            {collapsible ? (
              <button
                type="button"
                className="palette-category-title"
                aria-expanded={open}
                onClick={() =>
                  setClosed((current) => {
                    const next = new Set(current);
                    if (next.has(group.category)) next.delete(group.category);
                    else next.add(group.category);
                    return next;
                  })
                }
              >
                <span aria-hidden="true">{open ? "▾" : "▸"}</span>
                {group.category}
              </button>
            ) : (
              <div className="palette-category-title">{group.category}</div>
            )}
            {open
              ? group.items.map((plugin) => (
              <div
                key={plugin.type}
                className="palette-item"
                draggable
                onDragStart={(e) => onDragStart(e, plugin)}
                onDoubleClick={() => onAdd(plugin)}
                title={plugin.description}
              >
                <span
                  className="palette-swatch"
                  style={{ background: plugin.color ?? "#2dd4a8" }}
                />
                <span>{plugin.label}</span>
              </div>
            ))
              : null}
          </div>
          );
        })}
      </div>
    </aside>
  );
}
