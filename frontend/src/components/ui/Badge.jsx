export function Badge({ children, tone = 'emerald', className = '' }) {
  const tones = {
    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    forest: 'bg-forest-900 text-lime-200 border-forest-700',
    lime: 'bg-lime-100 text-lime-900 border-lime-300',
    amber: 'bg-amber-50 text-amber-800 border-amber-200',
    rose: 'bg-rose-50 text-rose-800 border-rose-200',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
    sky: 'bg-sky-50 text-sky-800 border-sky-200',
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
        tones[tone] || tones.emerald
      } ${className}`}
    >
      {children}
    </span>
  );
}
