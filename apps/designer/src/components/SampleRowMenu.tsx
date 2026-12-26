import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { isResulted, type SampleRecord } from "../samples";

export function SampleRowMenu({
  sample,
  onOpen,
  onReceipt,
  onLocation,
  onResults,
}: {
  sample: SampleRecord;
  onOpen?: (sample: SampleRecord) => void;
  onReceipt?: (sample: SampleRecord) => void;
  onLocation?: (sample: SampleRecord) => void;
  onResults?: (sample: SampleRecord) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!open) return;
    function place() {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setPos({ top: rect.bottom + 4, left: rect.right });
    }
    function onPointer(event: PointerEvent) {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    place();
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  return (
    <div className="sample-row-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`Actions for ${sample.accessionId}`}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((current) => !current);
        }}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="3.4" r="1.15" />
          <circle cx="8" cy="8" r="1.15" />
          <circle cx="8" cy="12.6" r="1.15" />
        </svg>
      </button>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              className="sample-row-menu-list"
              role="menu"
              style={{ top: pos.top, left: pos.left }}
              onClick={(event) => event.stopPropagation()}
            >
              {onOpen ? (
                <button type="button" role="menuitem" onClick={() => { setOpen(false); onOpen(sample); }}>
                  Open sample
                </button>
              ) : null}
              {onReceipt ? (
                <button type="button" role="menuitem" onClick={() => { setOpen(false); onReceipt(sample); }}>
                  Scanned paperwork
                </button>
              ) : null}
              {onLocation ? (
                <button type="button" role="menuitem" onClick={() => { setOpen(false); onLocation(sample); }}>
                  View location
                </button>
              ) : null}
              {onResults && isResulted(sample) ? (
                <button type="button" role="menuitem" onClick={() => { setOpen(false); onResults(sample); }}>
                  View Results
                </button>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
