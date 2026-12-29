import { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { CloudRain, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Input';
import { CropSelect } from '../components/ui/CropSelect';

const tone = (lvl) => (lvl === 'Critical' || lvl === 'High' ? 'rose' : lvl === 'Moderate' ? 'amber' : 'emerald');

export function DiseaseRiskPage() {
  const toast = useToast();
  const [form, setForm] = useState({
    crop_name: 'Tomato',
    location: 'Bengaluru',
    temperature_c: 24,
    humidity_percent: 82,
    rainfall_mm: 8,
    field_observations: 'Heavy morning dew on lower canopy',
    use_live_weather: true,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.diseaseRisk({
        ...form,
        temperature_c: Number(form.temperature_c),
        humidity_percent: Number(form.humidity_percent),
        rainfall_mm: Number(form.rainfall_mm),
      });
      setResult(data);
      toast.success('Disease risk forecast computed.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge tone="rose"><ShieldAlert className="h-3.5 w-3.5" />Disease Risk Monitoring</Badge>
        <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">Weather-Driven Outbreak Risk Radar</h1>
        <p className="mt-1 text-sm text-slate-600">Estimate fungal, oomycete, bacterial, viral-vector, and insect risk using live Open-Meteo weather (zero key required) or custom field readings.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 p-6 h-fit">
          <form onSubmit={handleSubmit} className="space-y-4">
            <CropSelect label="Crop" value={form.crop_name} onChange={(e) => setForm({ ...form, crop_name: e.target.value })} />
            <Input label="City / Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            <label className="flex items-center gap-2 text-xs font-semibold text-forest-950 bg-sky-50 border border-sky-200 rounded-xl px-3 py-2">
              <input type="checkbox" checked={form.use_live_weather} onChange={(e) => setForm({ ...form, use_live_weather: e.target.checked })} />
              <CloudRain className="h-4 w-4 text-sky-600" />
              Use live Open-Meteo 7-day weather
            </label>
            <div className="grid grid-cols-3 gap-2">
              <Input label="Temp (°C)" type="number" value={form.temperature_c} onChange={(e) => setForm({ ...form, temperature_c: e.target.value })} />
              <Input label="RH (%)" type="number" value={form.humidity_percent} onChange={(e) => setForm({ ...form, humidity_percent: e.target.value })} />
              <Input label="Rain (mm)" type="number" value={form.rainfall_mm} onChange={(e) => setForm({ ...form, rainfall_mm: e.target.value })} />
            </div>
            <Textarea label="Field Observations" rows={3} value={form.field_observations} onChange={(e) => setForm({ ...form, field_observations: e.target.value })} />
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
              Assess Disease Risk
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-8 space-y-5">
          {!result ? (
            <Card className="p-12 text-center border-dashed text-sm text-slate-500">
              Run a risk check to view pathogen breakdowns and your 7-day outbreak curve.
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-4">
                <Card className="p-4 sm:col-span-2 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500">
                      {result.crop_name} Risk ({result.location})
                    </p>
                    <p className="text-3xl font-extrabold text-forest-950">{result.overall_risk_score}<span className="text-sm text-slate-400">/100</span></p>
                    {result.ideal_temp_range && (
                      <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                        {result.crop_category} · Ideal {result.ideal_temp_range} · Water: {result.water_needs}
                      </p>
                    )}
                  </div>
                  <Badge tone={tone(result.overall_risk_level)}>{result.overall_risk_level}</Badge>
                </Card>
                <Card className="p-4"><p className="text-[11px] text-slate-500">Weather Used</p><p className="text-sm font-bold text-forest-950">{result.weather_snapshot.temperature_c}°C · {result.weather_snapshot.humidity_percent}% RH</p><p className="text-[10px] text-emerald-700">{result.weather_source}</p></Card>
                <Card className="p-4"><p className="text-[11px] text-slate-500">Rainfall</p><p className="text-xl font-extrabold text-sky-700">{result.weather_snapshot.rainfall_mm} mm</p></Card>
              </div>

              <Card className="p-5 space-y-3">
                <h3 className="text-sm font-bold text-forest-950">Pathogen &amp; Pest Risk Breakdown</h3>
                {result.risk_breakdown.map((rb) => (
                  <div key={rb.category} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-forest-950">{rb.category}</span>
                      <Badge tone={tone(rb.level)}>{rb.score}% · {rb.level}</Badge>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${rb.level === 'Critical' || rb.level === 'High' ? 'bg-rose-500' : rb.level === 'Moderate' ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${rb.score}%` }} />
                    </div>
                  </div>
                ))}
              </Card>

              <Card className="p-5">
                <h3 className="text-sm font-bold text-forest-950 mb-3">7-Day Risk Trajectory</h3>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={result.forecast_curve}>
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(val, name) => [`${val}%`, name]}
                        labelFormatter={(label, items) => {
                          const pt = items?.[0]?.payload;
                          return pt ? `${label} (${pt.temp_c}°C · ${pt.humidity}% RH · ${pt.rain_mm}mm)` : label;
                        }}
                      />
                      <Area type="monotone" dataKey="overall_risk" stroke="#e11d48" fill="#ffe4e6" strokeWidth={2.2} name="Overall Risk" />
                      <Area type="monotone" dataKey="fungal" stroke="#d97706" fill="#fef3c7" strokeWidth={1.6} name="Fungal Risk" />
                      <Area type="monotone" dataKey="pest" stroke="#059669" fill="#d1fae5" strokeWidth={1.5} name="Insect Pest Risk" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              {result.regional_pests?.length > 0 && (
                <Card className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-forest-950">Area-Specific Pests &amp; Controls ({result.location})</h3>
                    {result.risk_engine && <Badge tone="forest">{result.risk_engine}</Badge>}
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {result.regional_pests.map((rp) => (
                      <div key={rp.name} className="rounded-xl bg-canvas-soft border border-forest-900/8 p-3.5 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-forest-950">{rp.name}</strong>
                          <Badge tone={rp.risk_pct >= 65 ? 'rose' : rp.risk_pct >= 40 ? 'amber' : 'emerald'}>{rp.risk_pct}%</Badge>
                        </div>
                        <p className="text-slate-600">{rp.why_in_this_area}</p>
                        <p className="text-emerald-800 font-medium"><strong>Control:</strong> {rp.control}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {result.risk_drivers?.length > 0 && (
                <Card className="p-5 space-y-2">
                  <h4 className="text-sm font-bold text-forest-950">Crop-Specific Drivers &amp; Priority Actions</h4>
                  {result.risk_drivers.map((d) => <p key={d} className="text-xs text-slate-600">• {d}</p>)}
                  {result.recommended_actions?.map((a) => <p key={a} className="text-xs font-medium text-emerald-800 pt-1">→ {a.replace(/\*\*/g, '')}</p>)}
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
