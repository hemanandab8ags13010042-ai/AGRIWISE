import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Sprout, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input, Select } from '../components/ui/Input';
import { StatusBanner } from '../components/ui/StatusBanner';

const COLORS = ['#059669', '#10b981', '#65a30d', '#0d9488', '#64748b'];

export function CropRecommendationPage() {
  const toast = useToast();
  const [form, setForm] = useState({
    location: 'Central Plains',
    soil_type: 'Loamy',
    soil_ph: 6.4,
    nitrogen: 80,
    phosphorus: 50,
    potassium: 55,
    temperature: 25,
    humidity: 68,
    rainfall: 85,
    irrigation_availability: 'Moderate',
    season: 'Kharif / Summer',
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        soil_ph: Number(form.soil_ph),
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
        temperature: Number(form.temperature),
        humidity: Number(form.humidity),
        rainfall: Number(form.rainfall),
      };
      const data = await api.recommendCrops(payload);
      setResult(data);
      toast.success('Crop suitability ranking generated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge tone="lime">Smart Crop Recommendation</Badge>
        <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">
          Match Your Soil &amp; Climate to Ideal Crops
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Enter soil NPK, pH, local weather, and seasonal conditions. Automatically uses a trained scikit-learn RandomForest model when loaded, or transparent agronomic envelope scoring otherwise.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Location / Region" value={form.location} onChange={setField('location')} />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Soil Type"
                value={form.soil_type}
                onChange={setField('soil_type')}
                options={['Loamy', 'Sandy Loam', 'Clay Loam', 'Silt Loam', 'Black Clay', 'Clay', 'Alluvial']}
              />
              <Select
                label="Season"
                value={form.season}
                onChange={setField('season')}
                options={['Kharif / Summer', 'Rabi / Winter', 'Spring', 'Monsoon', 'Perennial']}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Soil pH (3–10)" type="number" step="0.1" min="3" max="10" value={form.soil_ph} onChange={setField('soil_ph')} required />
              <Select
                label="Irrigation Availability"
                value={form.irrigation_availability}
                onChange={setField('irrigation_availability')}
                options={['High', 'Moderate', 'Low']}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input label="Nitrogen (N)" type="number" min="0" max="300" value={form.nitrogen} onChange={setField('nitrogen')} required />
              <Input label="Phosphorus (P)" type="number" min="0" max="300" value={form.phosphorus} onChange={setField('phosphorus')} required />
              <Input label="Potassium (K)" type="number" min="0" max="400" value={form.potassium} onChange={setField('potassium')} required />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <Input label="Temp (°C)" type="number" step="0.5" min="-5" max="55" value={form.temperature} onChange={setField('temperature')} required />
              <Input label="Humidity (%)" type="number" min="5" max="100" value={form.humidity} onChange={setField('humidity')} required />
              <Input label="Rainfall (mm)" type="number" min="0" max="5000" value={form.rainfall} onChange={setField('rainfall')} required />
            </div>
            <Button type="submit" variant="emerald" size="lg" className="w-full" loading={loading}>
              <Sprout className="h-4 w-4" />
              Recommend Suitable Crops
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-7 space-y-5">
          {!result ? (
            <Card className="p-12 text-center space-y-2 border-dashed">
              <Sprout className="mx-auto h-10 w-10 text-emerald-600/60" />
              <h3 className="text-lg font-bold text-forest-950">Ready to evaluate your field</h3>
              <p className="text-sm text-slate-500">Submit soil and climate parameters to rank the top 5 most compatible crops.</p>
            </Card>
          ) : (
            <>
              <StatusBanner
                tone={result.model_used === 'random_forest_joblib' ? 'emerald' : 'sky'}
                title={`Engine: ${result.model_used}`}
                message={result.model_note}
              />
              <Card className="p-6">
                <h3 className="text-sm font-bold text-forest-950 mb-4">Suitability Score Comparison (%)</h3>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={result.recommended_crops} layout="vertical" margin={{ left: 20, right: 20 }}>
                      <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12 }} />
                      <YAxis type="category" dataKey="crop" width={120} tick={{ fontSize: 11, fontWeight: 600 }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid rgba(13, 43, 31, 0.1)',
                          boxShadow: '0 12px 30px -10px rgba(13, 43, 31, 0.16)',
                          fontSize: '12px',
                        }}
                        formatter={(val) => [`${val}%`, 'Suitability']}
                      />
                      <Bar dataKey="suitability_score" radius={[0, 8, 8, 0]}>
                        {result.recommended_crops.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
              <div className="space-y-3">
                {result.recommended_crops.map((c, idx) => (
                  <Card key={c.crop} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest-900 text-xs font-bold text-lime-300">
                          {idx + 1}
                        </span>
                        <h4 className="text-lg font-extrabold text-forest-950">{c.crop}</h4>
                        <Badge tone="emerald">Water: {c.water_needs}</Badge>
                      </div>
                      <p className="text-xs text-slate-600">{c.soil_requirements}</p>
                      <p className="text-xs text-slate-500">{c.growing_conditions}</p>
                      {c.match_factors && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {c.match_factors.map((f) => (
                            <span key={f} className="inline-flex items-center gap-1 text-[11px] text-emerald-800">
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              {f}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="text-xs text-slate-700 pt-1">{c.considerations}</p>
                    </div>
                    <div className="shrink-0 text-left sm:text-right">
                      <p className="text-[11px] uppercase tracking-wide text-slate-400">Suitability</p>
                      <p className="font-display text-3xl font-extrabold text-emerald-700">{c.suitability_score}%</p>
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
