import { useEffect, useState } from 'react';
import { CheckCircle2, Info } from 'lucide-react';

export interface ToastItem {
  id: number;
  message: string;
  tone: 'ok' | 'info';
}

type Listener = (items: ToastItem[]) => void;

let nextId = 1;
let toasts: ToastItem[] = [];
const listeners = new Set<Listener>();

function emit() {
  for (const l of listeners) l(toasts);
}

export function showToast(message: string, tone: 'ok' | 'info' = 'info'): void {
  const id = nextId++;
  toasts = [...toasts.slice(-2), { id, message, tone }];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 2600);
}

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>(toasts);

  useEffect(() => {
    listeners.add(setItems);
    return () => {
      listeners.delete(setItems);
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="vl-enter pointer-events-auto flex items-center gap-2 rounded-lg border border-border-strong bg-elevated/95 px-3.5 py-2 text-xs font-medium text-ink shadow-xl backdrop-blur-md"
        >
          {item.tone === 'ok' ? (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-ok" />
          ) : (
            <Info className="h-3.5 w-3.5 shrink-0 text-accent" />
          )}
          <span>{item.message}</span>
        </div>
      ))}
    </div>
  );
}
