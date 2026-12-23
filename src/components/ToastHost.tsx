import { AlertCircle, CheckCircle2, Info, RotateCcw, X } from 'lucide-react';
import type { ToastItem } from '../types';

interface ToastHostProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  return (
    <div
      className="pointer-events-none fixed right-4 bottom-24 left-4 z-50 flex flex-col items-center gap-2 md:top-5 md:right-auto md:bottom-auto md:left-1/2 md:-translate-x-1/2"
      role="status"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertCircle
              : Info;
        const iconColor =
          toast.type === 'success'
            ? 'var(--success)'
            : toast.type === 'error'
              ? 'var(--danger)'
              : 'var(--accent)';

        return (
          <div
            key={toast.id}
            className="zh-elevated pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-[14px] px-4 py-3 text-sm"
            style={{ color: 'var(--fg)' }}
          >
            <Icon
              className="h-4 w-4 shrink-0"
              style={{ color: iconColor }}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 font-medium leading-snug">
              {toast.message}
            </span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick();
                  onDismiss(toast.id);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-[8px] px-2.5 py-1 text-xs font-bold transition"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--accent)',
                }}
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                {toast.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="关闭提示"
              className="shrink-0 rounded-[8px] p-1 transition hover:bg-black/5"
              style={{ color: 'var(--fg-subtle)' }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
