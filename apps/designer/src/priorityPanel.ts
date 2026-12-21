import { useSyncExternalStore } from "react";

type Panel = {
  open: boolean;
  closing: boolean;
};

let panel: Panel = { open: false, closing: false };
const listeners = new Set<() => void>();
let closeTimer = 0;

function emit(next: Panel) {
  panel = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePriorityPanel(): Panel {
  return useSyncExternalStore(subscribe, () => panel, () => panel);
}

export function togglePriorityFlyout() {
  if (panel.open) {
    closePriorityFlyout();
    return;
  }
  window.clearTimeout(closeTimer);
  emit({ open: true, closing: false });
}

export function closePriorityFlyout() {
  if (!panel.open || panel.closing) return;
  emit({ open: true, closing: true });
  window.clearTimeout(closeTimer);
  const reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  closeTimer = window.setTimeout(() => {
    emit({ open: false, closing: false });
  }, reduced ? 0 : 240);
}
