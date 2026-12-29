import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { SlidersHorizontal, Play } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { CropSelect } from '../components/ui/CropSelect';

export function SimulatorPage() {
  const toast = useToast();
  const [baseline, setBaseline] = useState({
    crop_name: 'Rice',
    area_acres: 3,
    temperature_c: 28,
    rainfall_mm: 950,
    humidity_percent: 78,
    soil_ph: 6.2,
    nitrogen: 75,
    phosphorus: 42,
    potassium: 40,
    irrigation_level: 'Moderate',
  });
  const [scenA, setScenA] = useState({ label: 'Drip + Balanced NPK', irrigation_level: 'Drip', nitrogen: 95, phosphorus: 50, potassium: 50 });
  const [scenB, setScenB] = useState({ label: 'Heatwave & Drought', temperature_c: 35, rainfall_mm: 480, irrigation_level: 'Low' });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  const handleSimulate = async () => {
    setRunning(true);
    try {
      const data = await api.simulateScenarios({
        baseline: {
          ...baseline,
          area_acres: Number(baseline.area_acres),
          temperature_c: Number(baseline.temperature_c),
          rainfall_mm: Number(baseline.rainfall_mm),
          humidity_percent: Number(baseline.humidity_percent),
          soil_ph: Number(baseline.soil_ph),
          nitrogen: Number(baseline.nitrogen),
          phosphorus: Number(baseline.phosphorus),
          potassium: Number(baseline.potassium),
        },
        scenarios: [
          { ...scenA, nitrogen: Number(scenA.nitrogen), phosphorus: Number(scenA.phosphorus), potassium: Number(scenA.potassium) },
          { ...scenB, temperature_c: Number(scenB.temperature_c), rainfall_mm: Number(scenB.rainfall_mm) },
        ],
      });
      setResult(data);
      toast.success('Scenario comparison updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRunning(false);
    }
  };

  const chartData = result
    ? [
        { name: 'Baseline', yield: result.baseline.predicted_yield_t_ha, color: '#0d2b1f' },
        ...result.scenarios.map((s, i) => ({ name: s.label, yield: s.result.predicted_yield_t_ha, color: i === 0 ? '#059669' : '#d97706' })),
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge tone="lime"><SlidersHorizontal className="h-3.5 w-3.5" />Smart Farming Simulator</Badge>
        <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">Compare Weather &amp; Management Scenarios</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Test &ldquo;what-if&rdquo; changes to rainfall, temperature, irrigation, nutrients, or crop choice using the live RandomForest yield model before investing in the field.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 space-y-3">
          <Badge tone="forest">Baseline Field</Badge>
          <CropSelect label="Crop" value={baseline.crop_name} onChange={(e) => setBaseline({ ...baseline, crop_name: e.target.value })} />
          <div className="grid grid-cols-2 gap-2.5">
            <Input label="Temp (°C)" type="number" value={baseline.temperature_c} onChange={(e) => setBaseline({ ...baseline, temperature_c: e.target.value })} />
            <Input label="Rain (mm/yr)" type="number" value={baseline.rainfall_mm} onChange={(e) => setBaseline({ ...baseline, rainfall_mm: e.target.value })} />
          </div>
          <Select label="Irrigation" value={baseline.irrigation_level} onChange={(e) => setBaseline({ ...baseline, irrigation_level: e.target.value })} options={['Low', 'Moderate', 'Good', 'Drip', 'High']} />
          <div className="grid grid-cols-3 gap-2">
            <Input label="N" type="number" value={baseline.nitrogen} onChange={(e) => setBaseline({ ...baseline, nitrogen: e.target.value })} />
            <Input label="P" type="number" value={baseline.phosphorus} onChange={(e) => setBaseline({ ...baseline, phosphorus: e.target.value })} />
            <Input label="K" type="number" value={baseline.potassium} onChange={(e) => setBaseline({ ...baseline, potassium: e.target.value })} />
          </div>
        </Card>

        <Card className="p-5 space-y-3 border-emerald-200">
          <Badge tone="emerald">Scenario A (Optimized)</Badge>
          <Input label="Label" value={scenA.label} onChange={(e) => setScenA({ ...scenA, label: e.target.value })} />
          <Select label="Irrigation Upgrade" value={scenA.irrigation_level} onChange={(e) => setScenA({ ...scenA, irrigation_level: e.target.value })} options={['Low', 'Moderate', 'Good', 'Drip', 'High']} />
          <div className="grid grid-cols-3 gap-2">
            <Input label="N" type="number" value={scenA.nitrogen} onChange={(e) => setScenA({ ...scenA, nitrogen: e.target.value })} />
            <Input label="P" type="number" value={scenA.phosphorus} onChange={(e) => setScenA({ ...scenA, phosphorus: e.target.value })} />
            <Input label="K" type="number" value={scenA.potassium} onChange={(e) => setScenA({ ...scenA, potassium: e.target.value })} />
          </div>
        </Card>

        <Card className="p-5 space-y-3 border-amber-200">
          <Badge tone="amber">Scenario B (Climate Stress)</Badge>
          <Input label="Label" value={scenB.label} onChange={(e) => setScenB({ ...scenB, label: e.target.value })} />
          <div className="grid grid-cols-2 gap-2.5">
            <Input label="Temp (°C)" type="number" value={scenB.temperature_c} onChange={(e) => setScenB({ ...scenB, temperature_c: e.target.value })} />
            <Input label="Rain (mm/yr)" type="number" value={scenB.rainfall_mm} onChange={(e) => setScenB({ ...scenB, rainfall_mm: e.target.value })} />
          </div>
          <Select label="Irrigation" value={scenB.irrigation_level} onChange={(e) => setScenB({ ...scenB, irrigation_level: e.target.value })} options={['Low', 'Moderate', 'Good', 'Drip', 'High']} />
        </Card>
      </div>

      <Button variant="emerald" size="lg" onClick={handleSimulate} loading={running}>
        <Play className="h-4 w-4" />
        Run Side-by-Side Simulation
      </Button>

      {result && (
        <div className="grid gap-5 lg:grid-cols-12">
          <Card className="lg:col-span-7 p-6">
            <h3 className="text-sm font-bold text-forest-950 mb-4">Predicted Yield Comparison (t/ha)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip formatter={(v) => [`${v} t/ha`, 'Yield']} />
                  <Bar dataKey="yield" radius={[8, 8, 0, 0]}>
                    {chartData.map((d, i) => <Cell key={i} fill={d.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <div className="lg:col-span-5 space-y-3">
            <Card className="p-4">
              <p className="text-xs text-slate-500">Baseline ({result.baseline.crop_name})</p>
              <p className="text-2xl font-extrabold text-forest-950">{result.baseline.predicted_yield_t_ha} t/ha</p>
              <p className="text-xs text-slate-500">Band: {result.baseline.lower_bound_t_ha}–{result.baseline.upper_bound_t_ha} t/ha</p>
            </Card>
            {result.scenarios.map((s) => (
              <Card key={s.label} className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-forest-950">{s.label}</p>
                  <p className="text-lg font-extrabold text-forest-900">{s.result.predicted_yield_t_ha} t/ha</p>
                </div>
                <Badge tone={s.delta_t_ha >= 0 ? 'emerald' : 'rose'}>
                  {s.delta_t_ha >= 0 ? '+' : ''}{s.delta_t_ha} t/ha ({s.delta_pct >= 0 ? '+' : ''}{s.delta_pct}%)
                </Badge>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
