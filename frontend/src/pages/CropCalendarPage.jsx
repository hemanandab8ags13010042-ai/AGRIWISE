import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Circle, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { CropSelect } from '../components/ui/CropSelect';

const CAT_TONES = { sowing: 'emerald', irrigation: 'sky', fertilizer: 'amber', scouting: 'rose', harvest: 'lime', general: 'slate' };

export function CropCalendarPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState([]);
  const [cropName, setCropName] = useState('Tomato');
  const [plantingDate, setPlantingDate] = useState(new Date().toISOString().slice(0, 10));
  const [generating, setGenerating] = useState(false);

  const load = useCallback(() => {
    api.calendarTasks().then(setTasks).catch((err) => toast.error(err.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await api.generateCalendar({ crop_name: cropName, planting_date: plantingDate });
      toast.success(`Generated ${res.tasks.length} milestones for ${res.crop_name} (${res.duration_days}-day cycle).`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await api.toggleCalendarTask(id);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteCalendarTask(id);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const pending = tasks.filter((t) => !t.completed).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge tone="emerald"><Calendar className="h-3.5 w-3.5" />Smart Crop Calendar</Badge>
        <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">Crop-Specific Schedules &amp; Reminders</h1>
        <p className="mt-1 text-sm text-slate-600">Auto-generate sowing, irrigation, top-dressing, disease scouting, and harvest reminders for any of the 198 cultivated crops.</p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleGenerate} className="grid gap-4 sm:grid-cols-3 items-end">
          <CropSelect label="Select Any Global Crop" value={cropName} onChange={(e) => setCropName(e.target.value)} />
          <Input label="Planting Date" type="date" value={plantingDate} onChange={(e) => setPlantingDate(e.target.value)} required />
          <Button type="submit" variant="emerald" size="lg" loading={generating}>
            <Sparkles className="h-4 w-4" />
            Generate Schedule
          </Button>
        </form>
      </Card>

      <div className="flex items-center justify-between text-xs text-slate-600">
        <span>Total tasks: <strong>{tasks.length}</strong> · Pending reminders: <strong>{pending}</strong></span>
      </div>

      {tasks.length === 0 ? (
        <Card className="p-12 text-center border-dashed text-sm text-slate-500">
          Pick a crop and planting date above to auto-generate your season reminders.
        </Card>
      ) : (
        <div className="space-y-2.5">
          {tasks.map((t) => (
            <Card key={t.id} className={`p-4 flex items-center gap-3.5 transition ${t.completed ? 'opacity-65 bg-canvas-soft' : ''}`}>
              <button onClick={() => handleToggle(t.id)} className="text-emerald-600 shrink-0" aria-label="Toggle complete">
                {t.completed ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5 text-slate-400" />}
              </button>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={`text-sm font-bold ${t.completed ? 'line-through text-slate-500' : 'text-forest-950'}`}>{t.title}</p>
                  <Badge tone={CAT_TONES[t.category] || 'slate'}>{t.category}</Badge>
                  <Badge tone={t.priority === 'High' ? 'rose' : 'slate'}>{t.priority}</Badge>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{t.crop_name} · Due <strong>{t.due_date}</strong>{t.notes ? ` · ${t.notes}` : ''}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => handleDelete(t.id)}><Trash2 className="h-4 w-4 text-rose-500" /></Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
