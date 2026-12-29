import { useState } from 'react';
import { FlaskConical, CheckCircle2, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input, Select } from '../components/ui/Input';
import { CropSelect } from '../components/ui/CropSelect';
import { StatusBanner } from '../components/ui/StatusBanner';

const statusTone = (status) => {
  if (status === 'Optimal') return 'emerald';
  if (status.includes('Low')) return 'amber';
  return 'sky';
};

export function FertilizerRecommendationPage() {
  const toast = useToast();
  const [form, setForm] = useState({
    crop_name: 'Tomato',
    soil_type: 'Loamy',
    soil_ph: 5.8,
    nitrogen: 45,
    phosphorus: 40,
    potassium: 55,
    organic_matter_percent: 2.5,
    growth_stage: 'Vegetative',
    prefer_organic: true,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.recommendFertilizer({
        ...form,
        soil_ph: Number(form.soil_ph),
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
        organic_matter_percent: form.organic_matter_percent ? Number(form.organic_matter_percent) : null,
      });
      setResult(data);
      toast.success('Soil nutrient guidance generated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge tone="amber">Fertilizer &amp; Soil Care</Badge>
        <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">
          Safe Soil Nutrient Analysis
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Identify possible N, P, K, and pH imbalances and explore responsible organic or mineral options without unsafe chemical dosage prescriptions.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <CropSelect
              label="Crop"
              value={form.crop_name}
              onChange={(e) => setForm({ ...form, crop_name: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Soil Type"
                value={form.soil_type}
                onChange={(e) => setForm({ ...form, soil_type: e.target.value })}
                options={['Loamy', 'Sandy Loam', 'Clay Loam', 'Silt Loam', 'Black Clay']}
              />
              <Select
                label="Growth Stage"
                value={form.growth_stage}
                onChange={(e) => setForm({ ...form, growth_stage: e.target.value })}
                options={['Seedling', 'Vegetative', 'Flowering', 'Fruiting', 'Grain Filling', 'Maturity']}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input label="Nitrogen (N)" type="number" min="0" max="300" value={form.nitrogen} onChange={(e) => setForm({ ...form, nitrogen: e.target.value })} required />
              <Input label="Phosphorus (P)" type="number" min="0" max="300" value={form.phosphorus} onChange={(e) => setForm({ ...form, phosphorus: e.target.value })} required />
              <Input label="Potassium (K)" type="number" min="0" max="400" value={form.potassium} onChange={(e) => setForm({ ...form, potassium: e.target.value })} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Soil pH" type="number" step="0.1" min="3" max="10" value={form.soil_ph} onChange={(e) => setForm({ ...form, soil_ph: e.target.value })} required />
              <Input label="Organic Matter (%)" type="number" step="0.1" min="0" max="20" value={form.organic_matter_percent} onChange={(e) => setForm({ ...form, organic_matter_percent: e.target.value })} />
            </div>
            <label className="flex items-center gap-2.5 rounded-xl bg-canvas-soft px-3.5 py-2.5 text-sm text-forest-950 cursor-pointer">
              <input
                type="checkbox"
                checked={form.prefer_organic}
                onChange={(e) => setForm({ ...form, prefer_organic: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              Prioritize organic soil amendments
            </label>
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
              <FlaskConical className="h-4 w-4" />
              Analyze Soil Nutrients
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-7 space-y-5">
          {!result ? (
            <Card className="p-12 text-center space-y-2 border-dashed">
              <FlaskConical className="mx-auto h-10 w-10 text-amber-600/60" />
              <h3 className="text-lg font-bold text-forest-950">Enter your latest soil test values</h3>
              <p className="text-sm text-slate-500">Review nutrient balances, deficiency symptoms, and safe soil-care options.</p>
            </Card>
          ) : (
            <>
              <StatusBanner tone="amber" title="Safety Notice" message={result.safety_notice} />
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.entries(result.nutrient_analysis).map(([k, v]) => (
                  <Card key={k} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{k.replace('_', ' ')}</p>
                      <p className="text-xl font-extrabold text-forest-950">{v.value}</p>
                      <p className="text-[11px] text-slate-500">Target: {v.target_range[0]}–{v.target_range[1]}</p>
                    </div>
                    <Badge tone={statusTone(v.status)}>{v.status}</Badge>
                  </Card>
                ))}
              </div>
              <Card className="p-6 space-y-3">
                <h3 className="text-base font-bold text-forest-950">Possible Deficiencies &amp; Observations</h3>
                <ul className="space-y-2 text-sm text-slate-700">
                  {result.possible_deficiencies.map((d) => (
                    <li key={d} className="flex items-start gap-2">
                      <ShieldAlert className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                      {d}
                    </li>
                  ))}
                </ul>
              </Card>
              {result.fertilizer_options.length > 0 && (
                <Card className="p-6 space-y-4">
                  <h3 className="text-base font-bold text-forest-950">Recommended Options &amp; Considerations</h3>
                  {result.fertilizer_options.map((opt) => (
                    <div key={opt.nutrient} className="rounded-xl bg-canvas-soft p-4 space-y-1.5 text-sm">
                      <div className="flex items-center justify-between">
                        <strong className="text-forest-950">{opt.nutrient}</strong>
                        <Badge tone={opt.priority === 'High' ? 'rose' : 'amber'}>{opt.priority} Priority</Badge>
                      </div>
                      <p className="text-xs text-slate-700"><strong>Organic:</strong> {opt.organic_options.join(', ')}</p>
                      {opt.mineral_options.length > 0 && (
                        <p className="text-xs text-slate-700"><strong>Mineral (label-guided):</strong> {opt.mineral_options.join(', ')}</p>
                      )}
                      <p className="text-xs text-slate-500">{opt.consideration}</p>
                    </div>
                  ))}
                </Card>
              )}
              <Card className="p-6 space-y-2.5">
                <h3 className="text-base font-bold text-forest-950">Long-Term Soil Health Suggestions</h3>
                {result.soil_improvement_suggestions.map((s) => (
                  <p key={s} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    {s}
                  </p>
                ))}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
