export function Input({ label, error, hint, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-semibold uppercase tracking-wide text-forest-900/75">{label}</span>}
      <input
        className={`w-full rounded-xl border border-forest-900/15 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${
          error ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200' : ''
        } ${className}`}
        {...props}
      />
      {hint && !error && <span className="block text-xs text-slate-500">{hint}</span>}
      {error && <span className="block text-xs font-medium text-rose-600">{error}</span>}
    </label>
  );
}

export function Select({ label, options = [], className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-semibold uppercase tracking-wide text-forest-900/75">{label}</span>}
      <select
        className={`w-full rounded-xl border border-forest-900/15 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${className}`}
        {...props}
      >
        {options.map((opt) => {
          const val = typeof opt === 'string' ? opt : opt.value;
          const lbl = typeof opt === 'string' ? opt : opt.label;
          return (
            <option key={val} value={val}>
              {lbl}
            </option>
          );
        })}
      </select>
    </label>
  );
}

export function Textarea({ label, className = '', ...props }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="text-xs font-semibold uppercase tracking-wide text-forest-900/75">{label}</span>}
      <textarea
        className={`w-full rounded-xl border border-forest-900/15 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${className}`}
        {...props}
      />
    </label>
  );
}
