'use client';

export interface Toast {
  id: string;
  severity: 'critical' | 'warning' | 'info' | 'ok';
  title: string;
  message: string;
  meta?: string;
}

const SEV_CLASS = { critical: 'crit', warning: 'warn', info: 'info', ok: 'ok' } as const;

export function ToastStack({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="toast-stack">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${SEV_CLASS[t.severity]}`}>
          <div className="t-title">{t.title}</div>
          <div>{t.message}</div>
          {t.meta && <div className="t-meta mono">{t.meta}</div>}
        </div>
      ))}
    </div>
  );
}
