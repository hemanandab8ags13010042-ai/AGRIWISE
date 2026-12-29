import { useState } from 'react';
import { Droplets, CloudRain, Sun } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input, Select } from '../components/ui/Input';
import { CropSelect } from '../components/ui/CropSelect';
import { StatusBanner } from '../components/ui/StatusBanner';

export function IrrigationPlannerPage() {
  const toast = useToast();
  const [form, setForm] = useState({
    crop_name: 'Tomato',
    soil_type: 'Loamy',
    growth_stage: 'Flowering',
    temperature_c: 29,
    humidity_percent: 58,
    recent_rainfall_mm: 2,
    forecast_rainfall_mm: 4,
    water_availability: 'Moderate',
    irrigation_method: 'Drip',
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await api.planIrrigation({
        ...form,
        temperature_c: Number(form.temperature_c),
        humidity_percent: Number(form.humidity_percent),
        recent_rainfall_mm: Number(form.recent_rainfall_mm),
        forecast_rainfall_mm: Number(form.forecast_rainfall_mm),
      });
      setResult(data);
      toast.success('7-day irrigation schedule ready.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge tone="sky">Smart Irrigation Planner</Badge>
        <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">
          Weather-Aware Watering Schedule
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Tailor watering cadence and indicative depth based on crop stage, soil retention, ambient temperature, humidity, and rainfall.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5 p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <CropSelect
              label="Crop Type"
              value={form.crop_name}
              onChange={(e) => setForm({ ...form, crop_name: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Soil Type" value={form.soil_type} onChange={(e) => setForm({ ...form, soil_type: e.target.value })} options={['Sandy', 'Sandy Loam', 'Loamy', 'Silt Loam', 'Clay Loam', 'Clay', 'Black Clay']} />
              <Select label="Growth Stage" value={form.growth_stage} onChange={(e) => setForm({ ...form, growth_stage: e.target.value })} options={['Seedling', 'Vegetative', 'Flowering', 'Fruiting', 'Grain Filling', 'Maturity']} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Temperature (°C)" type="number" min="0" max="55" value={form.temperature_c} onChange={(e) => setForm({ ...form, temperature_c: e.target.value })} required />
              <Input label="Humidity (%)" type="number" min="5" max="100" value={form.humidity_percent} onChange={(e) => setForm({ ...form, humidity_percent: e.target.value })} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Recent Rain (mm)" type="number" min="0" max="500" value={form.recent_rainfall_mm} onChange={(e) => setForm({ ...form, recent_rainfall_mm: e.target.value })} />
              <Input label="Forecast Rain (mm)" type="number" min="0" max="500" value={form.forecast_rainfall_mm} onChange={(e) => setForm({ ...form, forecast_rainfall_mm: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Select label="Water Availability" value={form.water_availability} onChange={(e) => setForm({ ...form, water_availability: e.target.value })} options={['High', 'Moderate', 'Low']} />
              <Select label="Irrigation Method" value={form.irrigation_method} onChange={(e) => setForm({ ...form, irrigation_method: e.target.value })} options={['Drip', 'Furrow', 'Sprinkler']} />
            </div>
            <Button type="submit" variant="emerald" size="lg" className="w-full" loading={loading}>
              <Droplets className="h-4 w-4" />
              Generate Watering Plan
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-7 space-y-5">
          {!result ? (
            <Card className="p-12 text-center space-y-2 border-dashed">
              <Droplets className="mx-auto h-10 w-10 text-sky-600/60" />
              <h3 className="text-lg font-bold text-forest-950">Your 7-day schedule will appear here</h3>
              <p className="text-sm text-slate-500">Combine crop demand and local weather inputs to minimize over-watering and leaf wetness.</p>
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="p-4">
                  <p className="text-xs text-slate-500">Recommended Interval</p>
                  <p className="mt-1 text-2xl font-extrabold text-forest-950">Every {result.recommended_interval_days}d</p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-slate-500">Target Depth / Cycle</p>
                  <p className="mt-1 text-2xl font-extrabold text-sky-700">{result.target_depth_mm_per_cycle} mm</p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs text-slate-500">Stage Demand</p>
                  <p className="mt-1 text-lg font-bold text-emerald-700">{result.stage_demand_level}</p>
                </Card>
              </div>
              <StatusBanner tone={result.rain_pause_recommended ? 'sky' : 'emerald'} title="Action Summary" message={result.summary} />
              <Card className="p-6 space-y-3">
                <h3 className="text-base font-bold text-forest-950">7-Day Schedule</h3>
                <div className="space-y-2.5">
                  {result.seven_day_schedule.map((d) => {
                    const irrigate = d.target_depth_mm > 0;
                    return (
                      <div
                        key={d.day}
                        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm ${
                          irrigate ? 'bg-sky-50/70 border-sky-200' : 'bg-canvas-soft border-forest-900/8'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {irrigate ? <CloudRain className="h-4 w-4 text-sky-600" /> : <Sun className="h-4 w-4 text-amber-500" />}
                          <div>
                            <p className="font-bold text-forest-950">{d.day} · {d.action}</p>
                            <p className="text-xs text-slate-500">{d.reason}</p>
                          </div>
                        </div>
                        <div className="text-xs font-semibold text-right">
                          {irrigate ? <span className="text-sky-800">{d.target_depth_mm} mm · {d.timing}</span> : <span className="text-slate-500">{d.timing}</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
              <Card className="p-5 space-y-2">
                <h4 className="text-sm font-bold text-forest-950">Agronomic Explanation</h4>
                {result.explanations.map((ex) => (
                  <p key={ex} className="text-xs text-slate-600">• {ex}</p>
                ))}
                <p className="pt-2 text-[11px] italic text-slate-400">{result.disclaimer}</p>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
