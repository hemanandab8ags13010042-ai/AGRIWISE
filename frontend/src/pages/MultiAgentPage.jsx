import { useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, CloudSun, Cpu, Droplets, FlaskConical, Leaf, Network, ShieldAlert, Sprout, Zap } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Input';
import { CropSelect } from '../components/ui/CropSelect';
import { StatusBanner } from '../components/ui/StatusBanner';

const AGENT_META = {
  CropAgent: { icon: Sprout, tone: 'bg-lime-100 text-lime-800' },
  SoilAgent: { icon: Leaf, tone: 'bg-amber-100 text-amber-800' },
  WeatherAgent: { icon: CloudSun, tone: 'bg-sky-100 text-sky-800' },
  DiseaseAgent: { icon: ShieldAlert, tone: 'bg-rose-100 text-rose-800' },
  FertilizerAgent: { icon: FlaskConical, tone: 'bg-orange-100 text-orange-800' },
  IrrigationAgent: { icon: Droplets, tone: 'bg-cyan-100 text-cyan-800' },
  PlanningAgent: { icon: Network, tone: 'bg-forest-900 text-lime-300' },
};

export function MultiAgentPage() {
  const toast = useToast();
  const [form, setForm] = useState({
    goal: 'My maize leaves are yellowing and we expect rain soon — give me a full disease, fertilizer, irrigation, and yield plan.',
    crop_name: 'Maize',
    location: 'Hyderabad',
    soil_type: 'Loamy',
    soil_ph: 6.4,
    nitrogen: 48,
    phosphorus: 42,
    potassium: 50,
    temperature_c: 28,
    humidity_percent: 72,
    rainfall_mm: 6,
    annual_rainfall_mm: 780,
    growth_stage: 'Flowering',
    irrigation_level: 'Moderate',
    irrigation_method: 'Sprinkler',
    area_acres: 3,
    prefer_organic: false,
  });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  const handleRun = async (e) => {
    e.preventDefault();
    setRunning(true);
    try {
      const data = await api.runMultiAgent({
        ...form,
        soil_ph: Number(form.soil_ph),
        nitrogen: Number(form.nitrogen),
        phosphorus: Number(form.phosphorus),
        potassium: Number(form.potassium),
        temperature_c: Number(form.temperature_c),
        humidity_percent: Number(form.humidity_percent),
        rainfall_mm: Number(form.rainfall_mm),
        annual_rainfall_mm: Number(form.annual_rainfall_mm),
        area_acres: Number(form.area_acres),
      });
      setResult(data);
      toast.success(`Coordinator executed ${data.selected_agents.length} specialist agents in ${data.total_latency_ms} ms.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge tone="forest"><Network className="h-3.5 w-3.5" />Multi-Agent Intelligence</Badge>
        <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">
          Coordinated Agricultural AI Agents
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Seven independent agents — Crop, Soil, Weather, Disease, Fertilizer, Irrigation &amp; Planning — orchestrated by a central coordinator that detects cross-domain conflicts and synthesizes one unified farm plan.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 p-6 h-fit">
          <form onSubmit={handleRun} className="space-y-4">
            <Textarea
              label="Farmer Goal / Question"
              rows={3}
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
              required
            />
            <CropSelect label="Primary Crop" value={form.crop_name} onChange={(e) => setForm({ ...form, crop_name: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Location (Live Weather)" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              <Input label="Area (Acres)" type="number" step="0.1" min="0.1" value={form.area_acres} onChange={(e) => setForm({ ...form, area_acres: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Select label="Growth Stage" value={form.growth_stage} onChange={(e) => setForm({ ...form, growth_stage: e.target.value })} options={['Seedling', 'Vegetative', 'Flowering', 'Fruiting', 'Grain Filling', 'Maturity']} />
              <Select label="Irrigation Method" value={form.irrigation_method} onChange={(e) => setForm({ ...form, irrigation_method: e.target.value })} options={['Drip', 'Sprinkler', 'Furrow']} />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Input label="N" type="number" value={form.nitrogen} onChange={(e) => setForm({ ...form, nitrogen: e.target.value })} />
              <Input label="P" type="number" value={form.phosphorus} onChange={(e) => setForm({ ...form, phosphorus: e.target.value })} />
              <Input label="K" type="number" value={form.potassium} onChange={(e) => setForm({ ...form, potassium: e.target.value })} />
            </div>
            <Input label="Soil pH" type="number" step="0.1" value={form.soil_ph} onChange={(e) => setForm({ ...form, soil_ph: e.target.value })} />
            <label className="flex items-center gap-2 text-xs font-medium text-forest-950">
              <input type="checkbox" checked={form.prefer_organic} onChange={(e) => setForm({ ...form, prefer_organic: e.target.checked })} />
              Prioritize organic inputs
            </label>
            <Button type="submit" variant="emerald" size="lg" className="w-full" loading={running}>
              <Zap className="h-4 w-4" />
              Run Multi-Agent Coordinator
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-8 space-y-5">
          {!result ? (
            <Card className="p-12 text-center space-y-4 border-dashed">
              <div className="flex flex-wrap justify-center gap-2.5">
                {Object.entries(AGENT_META).map(([name, m]) => {
                  const Icon = m.icon;
                  return (
                    <span key={name} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${m.tone}`}>
                      <Icon className="h-3.5 w-3.5" />
                      {name}
                    </span>
                  );
                })}
              </div>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Describe your field situation and run the coordinator to see which specialist agents are selected, how conflicts are resolved, and the combined action plan.
              </p>
            </Card>
          ) : (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
              {/* Executive Banner */}
              <div className="rounded-2xl bg-forest-950 p-6 text-white space-y-3 shadow-elevated">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-lime-300">
                    <Cpu className="h-4 w-4" />
                    Coordinator Complete · {result.total_latency_ms} ms
                  </span>
                  <Badge tone="forest">{result.selected_agents.length} Agents Executed</Badge>
                </div>
                <p className="text-lg font-extrabold">{result.combined_plan.executive_summary}</p>
                <div className="flex flex-wrap gap-1.5">
                  {result.selected_agents.map((a) => (
                    <span key={a} className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">{a}</span>
                  ))}
                </div>
              </div>

              {result.conflicts_resolved?.length > 0 && (
                <div className="space-y-2">
                  {result.conflicts_resolved.map((c) => (
                    <StatusBanner key={c} tone="amber" title="Cross-Agent Conflict Resolved" message={c} />
                  ))}
                </div>
              )}

              {/* Agent Output Grid */}
              <div className="grid gap-4 md:grid-cols-2">
                {result.agent_outputs.map((ao) => {
                  const meta = AGENT_META[ao.agent] || AGENT_META.PlanningAgent;
                  const Icon = meta.icon;
                  return (
                    <Card key={ao.agent} className="p-5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${meta.tone}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <h3 className="text-sm font-extrabold text-forest-950">{ao.agent}</h3>
                            <p className="text-[11px] text-slate-500">{ao.role}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-slate-400">{ao.latency_ms}ms</span>
                      </div>
                      <p className="text-xs font-semibold text-emerald-800 bg-emerald-50/70 rounded-lg px-3 py-2">{ao.summary}</p>
                      <ul className="space-y-1.5 text-xs text-slate-700">
                        {(ao.recommendations || []).slice(0, 3).map((r) => (
                          <li key={r} className="flex items-start gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </Card>
                  );
                })}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
