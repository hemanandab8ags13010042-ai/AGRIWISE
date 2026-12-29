import { useEffect, useState } from 'react';
import { api } from '../../services/api';

let cachedCropNames = null;

/**
 * Searchable crop selector backed by the full AgriWise global crops database (160+ crops).
 */
export function CropSelect({ label = 'Crop', value, onChange, required = true }) {
  const [crops, setCrops] = useState(cachedCropNames || []);

  useEffect(() => {
    if (cachedCropNames) return;
    api.crops()
      .then((rows) => {
        const names = rows.map((r) => r.name);
        cachedCropNames = names;
        setCrops(names);
      })
      .catch(() => null);
  }, []);

  const listId = 'agriwise-global-crops-list';

  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-semibold uppercase tracking-wide text-forest-900/75">
        {label} {crops.length > 0 && <span className="font-normal normal-case text-slate-400">({crops.length} global crops)</span>}
      </span>
      <input
        list={listId}
        value={value}
        onChange={onChange}
        required={required}
        placeholder="Type to search any crop (e.g., Mango, Rice, Quinoa, Coffee)…"
        className="w-full rounded-xl border border-forest-900/15 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
      />
      <datalist id={listId}>
        {crops.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </label>
  );
}
