import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { BarChart3, TrendingUp, AlertCircle } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { CropSelect } from '../components/ui/CropSelect';
import { StatusBanner } from '../components/ui/StatusBanner';

export function YieldPredictionPage() {
  const toast = useToast();
  const [metrics, setMetrics] = useState(null);
  const [form, setForm] = useState({
    crop_name: 'Maize',
    location: 'Telangana',
    area_acres: 4,
    temperature_c: 26,
    rainfall_mm: 750,
    humidity_percent: 65,
    soil_ph: 6.4,
    nitrogen: 80,
    phosphorus: 48,
    potassium: 40,
    irrigation_level: 'Moderate',
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api.mlMetrics().then((d) => setMetrics(d.yield_model)).catch(() => null);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.predictYield({
        ...form,
        area_acres: Number(form.area_acres),
        temperature_c: Number(form.temperature_c),
        rainfall_mm: Number(form.rainfall_mm),
        humidity_percent: Number(form.humidity_percent),
        soil_ph: Number(form.soil_ph),
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
      });
      setResult(data);
      toast.success('ML yield forecast computed with p10–p90 uncertainty interval.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fiData = result?.feature_importances
    ? Object.entries(result.feature_importances).map(([name, val]) => ({ name, pct: Number((val * 100).toFixed(1)) })).slice(0, 8)
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <Badge tone="emerald"><TrendingUp className="h-3.5 w-3.5" />Crop Yield Prediction</Badge>
          <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">ML Yield Forecast &amp; Uncertainty</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            Powered by a trained scikit-learn RandomForestRegressor (120 trees) reporting true tree-ensemble p10–p90 uncertainty bounds and 5-fold cross-validation metrics.
          </p>
        </div>
        {metrics?.ready && (
          <div className="flex flex-wrap gap-2">
            <Badge tone="forest">CV R²: {metrics.cv_metrics.r2}</Badge>
            <Badge tone="slate">MAE: {metrics.cv_metrics.mae_t_ha} t/ha</Badge>
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <CropSelect label="Crop" value={form.crop_name} onChange={(e) => setForm({ ...form, crop_name: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              <Input label="Area (Acres)" type="number" step="0.1" min="0.1" value={form.area_acres} onChange={(e) => setForm({ ...form, area_acres: e.target.value })} required />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Input label="Temp (°C)" type="number" value={form.temperature_c} onChange={(e) => setForm({ ...form, temperature_c: e.target.value })} />
              <Input label="Rain (mm/yr)" type="number" value={form.rainfall_mm} onChange={(e) => setForm({ ...form, rainfall_mm: e.target.value })} />
              <Input label="Humidity (%)" type="number" value={form.humidity_percent} onChange={(e) => setForm({ ...form, humidity_percent: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Soil pH" type="number" step="0.1" value={form.soil_ph} onChange={(e) => setForm({ ...form, soil_ph: e.target.value })} />
              <Select label="Irrigation" value={form.irrigation_level} onChange={(e) => setForm({ ...form, irrigation_level: e.target.value })} options={['Low', 'Moderate', 'Good', 'High', 'Drip']} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Input label="N" type="number" value={form.nitrogen} onChange={(e) => setForm({ ...form, nitrogen: e.target.value })} />
              <Input label="P" type="number" value={form.phosphorus} onChange={(e) => setForm({ ...form, phosphorus: e.target.value })} />
              <Input label="K" type="number" value={form.potassium} onChange={(e) => setForm({ ...form, potassium: e.target.value })} />
            </div>
            <Button type="submit" variant="emerald" size="lg" className="w-full" loading={loading}>
              <BarChart3 className="h-4 w-4" />
              Predict Crop Yield
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-7 space-y-5">
          {!result ? (
            <Card className="p-12 text-center border-dashed space-y-3">
              <TrendingUp className="mx-auto h-10 w-10 text-emerald-600/60" />
              <h3 className="text-lg font-bold text-forest-950">Forecast yield with uncertainty intervals</h3>
              <p className="text-sm text-slate-500">Submit field and soil parameters to inspect predicted tonnes/hectare, total harvest tonnage, p10–p90 confidence band, and limiting factors.</p>
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="p-5 bg-forest-950 text-white border-forest-800">
                  <p className="text-xs text-forest-200/80">Predicted Yield</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-lime-300">{result.predicted_yield_t_ha} <span className="text-sm font-medium text-white/70">t/ha</span></p>
                  <p className="text-[11px] text-emerald-200 mt-1">{result.potential_pct}% of reference baseline</p>
                </Card>
                <Card className="p-5">
                  <p className="text-xs text-slate-500">Uncertainty Band (p10–p90)</p>
                  <p className="mt-1 font-display text-2xl font-extrabold text-forest-950">{result.lower_bound_t_ha} – {result.upper_bound_t_ha}</p>
                  <p className="text-[11px] text-slate-500 mt-1">t/ha across 120 decision trees</p>
                </Card>
                <Card className="p-5">
                  <p className="text-xs text-slate-500">Est. Total Harvest ({result.area_acres} ac)</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-emerald-700">{result.total_estimated_tonnes} <span className="text-sm font-medium text-slate-500">t</span></p>
                </Card>
              </div>

              <Card className="p-5 space-y-2.5">
                <h3 className="text-sm font-bold text-forest-950">Key Limiting Factors</h3>
                {result.limiting_factors.map((f) => (
                  <p key={f} className="flex items-start gap-2 text-xs text-slate-700">
                    <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    {f}
                  </p>
                ))}
              </Card>

              {fiData.length > 0 && (
                <Card className="p-5">
                  <h3 className="text-sm font-bold text-forest-950 mb-3">Model Feature Importance (%)</h3>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={fiData} layout="vertical" margin={{ left: 20, right: 16 }}>
                        <XAxis type="number" tick={{ fontSize: 11 }} />
                        <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v) => [`${v}%`, 'Importance']} />
                        <Bar dataKey="pct" fill="#059669" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              )}

              <StatusBanner tone="sky" title="Model Provenance & Evaluation" message={result.provenance} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
