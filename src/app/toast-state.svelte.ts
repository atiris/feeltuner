export const TOAST_MS = 5000;

export interface ToastState {
  message: string;
  /** Label and action of the undo button. */
  undo: { label: string; run: () => void | Promise<void> } | null;
}

/** One toast at a time; a new one replaces the old one. */
export const toast = $state<{ current: ToastState | null }>({ current: null });

let timer = 0;

export function showToast(next: ToastState, ms = TOAST_MS): void {
  clearTimeout(timer);
  toast.current = next;
  timer = window.setTimeout(() => {
    toast.current = null;
  }, ms);
}

export function dismissToast(): void {
  clearTimeout(timer);
  toast.current = null;
}
