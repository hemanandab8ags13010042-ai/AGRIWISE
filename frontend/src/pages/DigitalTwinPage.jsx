import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Plus, Trash2, Droplets, Activity, Calendar } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { CropSelect } from '../components/ui/CropSelect';
import { Modal } from '../components/ui/Modal';

const STAGES = ['Seedling', 'Vegetative', 'Flowering', 'Fruiting', 'Grain Filling', 'Maturity'];

export function DigitalTwinPage() {
  const toast = useToast();
  const [fields, setFields] = useState([]);
  const [openAdd, setOpenAdd] = useState(false);
  const [logTarget, setLogTarget] = useState(null);
  const [form, setForm] = useState({
    name: '', crop_name: 'Tomato', area_acres: 2.0, soil_type: 'Loamy', soil_ph: 6.5,
    location: '', planting_date: new Date().toISOString().slice(0, 10),
    growth_stage: 'Vegetative', irrigation_method: 'Drip', health_score: 86,
  });
  const [logForm, setLogForm] = useState({ log_type: 'irrigation', title: '', details: '' });

  const load = useCallback(() => {
    api.fields().then(setFields).catch((err) => toast.error(err.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.createField({ ...form, area_acres: Number(form.area_acres), soil_ph: Number(form.soil_ph), health_score: Number(form.health_score) });
      toast.success(`Virtual plot "${form.name}" created.`);
      setOpenAdd(false);
      setForm({ ...form, name: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteField(id);
      toast.success('Field removed.');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleLog = async (e) => {
    e.preventDefault();
    try {
      await api.addFieldLog(logTarget.id, logForm);
      toast.success('Event logged to Digital Twin.');
      setLogTarget(null);
      setLogForm({ log_type: 'irrigation', title: '', details: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const totalAcres = fields.reduce((acc, f) => acc + (f.area_acres || 0), 0);
  const avgHealth = fields.length ? (fields.reduce((acc, f) => acc + (f.health_score || 0), 0) / fields.length).toFixed(1) : '—';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge tone="forest"><MapPin className="h-3.5 w-3.5" />Farm Digital Twin</Badge>
          <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">Virtual Farm Plot Twin</h1>
          <p className="mt-1 text-sm text-slate-600">Track crop health scores, growth stages, irrigation logs, soil pH, and linked diagnostics per field plot.</p>
        </div>
        <Button variant="emerald" onClick={() => setOpenAdd(true)}>
          <Plus className="h-4 w-4" />
          Add Virtual Plot
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5"><p className="text-xs text-slate-500">Tracked Plots</p><p className="text-3xl font-extrabold text-forest-950">{fields.length}</p></Card>
        <Card className="p-5"><p className="text-xs text-slate-500">Total Mapped Area</p><p className="text-3xl font-extrabold text-emerald-700">{totalAcres.toFixed(1)} ac</p></Card>
        <Card className="p-5"><p className="text-xs text-slate-500">Avg Health Index</p><p className="text-3xl font-extrabold text-forest-900">{avgHealth}{avgHealth !== '—' ? '%' : ''}</p></Card>
      </div>

      {fields.length === 0 ? (
        <Card className="p-12 text-center space-y-3 border-dashed">
          <MapPin className="mx-auto h-10 w-10 text-emerald-600/60" />
          <h3 className="text-lg font-bold text-forest-950">No virtual plots created yet</h3>
          <p className="text-sm text-slate-500">Add your first field block to begin tracking live growth stages, irrigation events, and plot health.</p>
          <Button variant="primary" onClick={() => setOpenAdd(true)}><Plus className="h-4 w-4" />Create First Plot</Button>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {fields.map((f) => {
            const stageIdx = Math.max(0, STAGES.indexOf(f.growth_stage));
            const progress = Math.round(((stageIdx + 1) / STAGES.length) * 100);
            return (
              <Card key={f.id} className="p-5 flex flex-col space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-extrabold text-forest-950">{f.name}</h3>
                    <p className="text-xs text-emerald-700 font-semibold">{f.crop_name} · {f.area_acres} acres</p>
                  </div>
                  <Badge tone={f.health_score >= 75 ? 'emerald' : f.health_score >= 55 ? 'amber' : 'rose'}>
                    {f.health_score}% Health
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-canvas-soft rounded-xl p-3">
                  <div><strong>Soil:</strong> {f.soil_type} (pH {f.soil_ph})</div>
                  <div><strong>Irrigation:</strong> {f.irrigation_method}</div>
                  <div><strong>Location:</strong> {f.location || '—'}</div>
                  <div><strong>Planted:</strong> {f.planting_date || '—'}</div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-semibold text-forest-900">
                    <span>Stage: {f.growth_stage}</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-forest-100 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-600" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                {f.logs?.length > 0 && (
                  <div className="space-y-1 border-t border-forest-900/8 pt-3">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Recent Events</p>
                    {f.logs.slice(0, 2).map((l) => (
                      <p key={l.id} className="text-xs text-slate-600 truncate">• <strong>{l.title}</strong> ({l.event_date})</p>
                    ))}
                  </div>
                )}

                <div className="mt-auto flex flex-wrap gap-2 pt-2 border-t border-forest-900/8">
                  <Button variant="secondary" size="sm" onClick={() => setLogTarget(f)}><Activity className="h-3.5 w-3.5" />Log Event</Button>
                  <Link to="/crop-calendar"><Button variant="ghost" size="sm"><Calendar className="h-3.5 w-3.5" /></Button></Link>
                  <Link to="/irrigation-planner"><Button variant="ghost" size="sm"><Droplets className="h-3.5 w-3.5" /></Button></Link>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(f.id)} className="ml-auto"><Trash2 className="h-3.5 w-3.5 text-rose-600" /></Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Create Virtual Farm Plot">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Input label="Plot Name" placeholder="e.g., North Block A" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <CropSelect label="Crop" value={form.crop_name} onChange={(e) => setForm({ ...form, crop_name: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Area (Acres)" type="number" step="0.1" value={form.area_acres} onChange={(e) => setForm({ ...form, area_acres: e.target.value })} />
            <Input label="Soil pH" type="number" step="0.1" value={form.soil_ph} onChange={(e) => setForm({ ...form, soil_ph: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select label="Soil Type" value={form.soil_type} onChange={(e) => setForm({ ...form, soil_type: e.target.value })} options={['Loamy', 'Sandy Loam', 'Clay Loam', 'Black Clay', 'Alluvial']} />
            <Select label="Growth Stage" value={form.growth_stage} onChange={(e) => setForm({ ...form, growth_stage: e.target.value })} options={STAGES} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Planting Date" type="date" value={form.planting_date} onChange={(e) => setForm({ ...form, planting_date: e.target.value })} />
            <Select label="Irrigation" value={form.irrigation_method} onChange={(e) => setForm({ ...form, irrigation_method: e.target.value })} options={['Drip', 'Sprinkler', 'Furrow']} />
          </div>
          <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          <Button type="submit" variant="emerald" className="w-full">Save Virtual Plot</Button>
        </form>
      </Modal>

      <Modal open={Boolean(logTarget)} onClose={() => setLogTarget(null)} title={`Log Event — ${logTarget?.name || ''}`}>
        <form onSubmit={handleLog} className="space-y-3.5">
          <Select label="Event Type" value={logForm.log_type} onChange={(e) => setLogForm({ ...logForm, log_type: e.target.value })} options={['irrigation', 'fertilizer', 'diagnosis', 'scouting', 'stage', 'observation']} />
          <Input label="Title" placeholder="e.g., Morning drip cycle 18mm" value={logForm.title} onChange={(e) => setLogForm({ ...logForm, title: e.target.value })} required />
          <Input label="Details" value={logForm.details} onChange={(e) => setLogForm({ ...logForm, details: e.target.value })} />
          <Button type="submit" variant="primary" className="w-full">Record Event</Button>
        </form>
      </Modal>
    </div>
  );
}
