import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { filter01Match } from "../filter01";

export type Filter01Option = {
  id: string;
  label: string;
  category: string;
  icon?: ReactNode;
};

function csvCell(value: string): string {
  const text = value.replace(/\s+/g, " ").trim();
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(filename: string, rows: string[][]) {
  const body = rows.map((row) => row.map(csvCell).join(",")).join("\n");
  const blob = new Blob([body], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportVisible(root: HTMLElement, label: string) {
  let node: HTMLElement | null = root.parentElement;
  while (node) {
    const table = [...node.querySelectorAll("table")].find((item) => root.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (table) {
      const rows = [...table.querySelectorAll("tr")].map((row) =>
        [...row.querySelectorAll("th, td")].map((cell) => cell.textContent ?? ""),
      );
      downloadCsv(`${label.toLowerCase().replace(/\s+/g, "-")}.csv`, rows);
      return;
    }
    const list = [...node.querySelectorAll("ul, ol")].find((item) => root.compareDocumentPosition(item) & Node.DOCUMENT_POSITION_FOLLOWING);
    if (list) {
      const rows = [...list.children].map((item) => [item.textContent ?? ""]);
      downloadCsv(`${label.toLowerCase().replace(/\s+/g, "-")}.csv`, rows);
      return;
    }
    node = node.parentElement;
  }
}

function categoryButtonLabel(category: string, chosen: Filter01Option[]): string {
  if (!chosen.length) return `All ${category}`;
  if (chosen.length === 1) return chosen[0]?.label ?? `All ${category}`;
  return `${category} · ${chosen.length}`;
}

/**
 * Filter01. One bar holds the search, a dropdown for each category,
 * a funnel for the same filters, and Export.
 */
export function Filter01({
  label = "Filter",
  options,
  selected,
  onChange,
  query = "",
  onQuery,
  placeholder,
  className,
}: {
  label?: string;
  className?: string;
  options: Filter01Option[];
  selected: string[];
  onChange: (ids: string[]) => void;
  scope?: string;
  query?: string;
  onQuery?: (query: string) => void;
  placeholder?: string;
}) {
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [menuQuery, setMenuQuery] = useState("");
  const categories = useMemo(() => [...new Set(options.map((item) => item.category))], [options]);
  const active = selected.length > 0 || query.trim().length > 0;

  useEffect(() => {
    if (!open && !exportOpen) return;
    function onPointer(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(null);
        setExportOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(null);
        setExportOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, exportOpen]);

  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  }

  function clearCategory(category: string) {
    const ids = new Set(options.filter((item) => item.category === category).map((item) => item.id));
    onChange(selected.filter((id) => !ids.has(id)));
  }

  const menuOptions = options.filter((item) => {
    if (open && open !== "all" && item.category !== open) return false;
    return filter01Match(`${item.label} ${item.category}`, menuQuery);
  });

  return (
    <div className={className ? `filter01 ${className}` : "filter01"} ref={rootRef}>
      <div className="filter01-bar">
        <label className="filter01-search">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.2" />
            <path d="m10.2 10.2 3 3" />
          </svg>
          <input
            value={query}
            placeholder={placeholder ?? `Search ${label.toLowerCase()}...`}
            aria-label={placeholder ?? `Search ${label}`}
            onChange={(event) => onQuery?.(event.target.value)}
          />
        </label>
        <div className="filter01-controls">
          {categories.map((category) => {
            const chosen = options.filter((item) => item.category === category && selected.includes(item.id));
            return (
              <button
                key={category}
                type="button"
                className={chosen.length ? "filter01-drop is-on" : "filter01-drop"}
                aria-expanded={open === category}
                aria-controls={menuId}
                onClick={() => {
                  setExportOpen(false);
                  setMenuQuery("");
                  setOpen((current) => (current === category ? null : category));
                }}
              >
                {chosen.length === 1 && chosen[0]?.icon ? <span className="filter01-option-icon">{chosen[0].icon}</span> : null}
                <span>{categoryButtonLabel(category, chosen)}</span>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="m4 6 4 4 4-4" />
                </svg>
              </button>
            );
          })}
          <button
            type="button"
            className={active ? "filter01-funnel is-on" : "filter01-funnel"}
            aria-label={`${label} filters`}
            aria-expanded={open === "all"}
            aria-controls={menuId}
            onClick={() => {
              setExportOpen(false);
              setMenuQuery("");
              setOpen((current) => (current === "all" ? null : "all"));
            }}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M2.4 3.2h11.2L9.2 8.4v3.4L6.8 13V8.4L2.4 3.2Z" />
            </svg>
          </button>
        </div>
      </div>
      <div className="filter01-export">
        <button
          type="button"
          className="filter01-export-button"
          aria-expanded={exportOpen}
          onClick={() => {
            setOpen(null);
            setExportOpen((current) => !current);
          }}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M8 2.4v7.2" />
            <path d="m5.2 7.2 2.8 2.8 2.8-2.8" />
            <path d="M3.2 12.6h9.6" />
          </svg>
          <span>Export</span>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
        {exportOpen ? (
          <div className="filter01-export-menu">
            <button
              type="button"
              onClick={() => {
                if (rootRef.current) exportVisible(rootRef.current, label);
                setExportOpen(false);
              }}
            >
              CSV
            </button>
          </div>
        ) : null}
      </div>
      {open ? (
        <div className="filter01-menu" id={menuId}>
          <div className="filter01-menu-head">
            <b>{open === "all" ? "Filters" : open}</b>
            <button
              type="button"
              onClick={() => {
                if (open === "all") {
                  onChange([]);
                  onQuery?.("");
                } else clearCategory(open);
              }}
            >
              Clear
            </button>
          </div>
          {options.length > 8 ? (
            <label className="filter01-menu-search">
              <span className="sr-only">Search {open === "all" ? label : open}</span>
              <input value={menuQuery} placeholder="Search" onChange={(event) => setMenuQuery(event.target.value)} />
            </label>
          ) : null}
          <ul role="listbox" aria-label={open === "all" ? label : open} aria-multiselectable="true">
            {menuOptions.length ? (
              menuOptions.map((item) => {
                const on = selected.includes(item.id);
                return (
                  <li key={item.id}>
                    <button type="button" role="option" aria-selected={on} onClick={() => toggle(item.id)}>
                      {item.icon ? <span className="filter01-option-icon">{item.icon}</span> : null}
                      <span>{open === "all" ? `${item.category}: ${item.label}` : item.label}</span>
                      {on ? (
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path d="m3.2 8.2 3 3 6.6-6.8" />
                        </svg>
                      ) : null}
                    </button>
                  </li>
                );
              })
            ) : (
              <li className="filter01-empty">Nothing in {open === "all" ? "this list" : open}</li>
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
