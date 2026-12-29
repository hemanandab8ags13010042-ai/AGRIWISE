import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export function StatusBanner({ tone = 'amber', title, message, action }) {
  const styles = {
    amber: 'bg-amber-50/90 border-amber-200 text-amber-950',
    emerald: 'bg-emerald-50/90 border-emerald-200 text-emerald-950',
    sky: 'bg-sky-50/90 border-sky-200 text-sky-950',
    rose: 'bg-rose-50/90 border-rose-200 text-rose-950',
  };
  const iconColors = {
    amber: 'text-amber-600',
    emerald: 'text-emerald-600',
    sky: 'text-sky-600',
    rose: 'text-rose-600',
  };
  const Icon = tone === 'emerald' ? CheckCircle2 : tone === 'sky' ? Info : AlertTriangle;

  return (
    <div className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border px-4 py-3.5 text-sm ${styles[tone] || styles.amber}`}>
      <Icon className={`h-5 w-5 shrink-0 ${iconColors[tone] || iconColors.amber}`} />
      <div className="flex-1 space-y-0.5">
        {title && <p className="font-semibold">{title}</p>}
        <p className="text-xs sm:text-sm opacity-90 leading-relaxed">{message}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
