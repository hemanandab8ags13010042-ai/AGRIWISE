import { useCallback, useEffect, useState } from 'react';
import { Activity, Bug, Mail, Settings, Sprout, Trash2, Users } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { ErrorState } from '../components/ui/ErrorState';
import { ShimmerSkeleton } from '../components/motion/MotionPrimitives';

export function AdminDashboardPage() {
  const toast = useToast();
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [crops, setCrops] = useState([]);
  const [diseases, setDiseases] = useState([]);
  const [messages, setMessages] = useState([]);
  const [settingsList, setSettingsList] = useState([]);

  const [newCrop, setNewCrop] = useState({ name: '', category: 'Vegetable', description: '' });
  const [newDisease, setNewDisease] = useState({
    crop_id: '',
    name: '',
    pathogen_type: 'Fungal',
    severity_level: 'Moderate',
    summary: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, us, cr, ds, msg, st] = await Promise.all([
        api.adminOverview(),
        api.adminUsers(),
        api.crops(),
        api.diseases(),
        api.adminMessages(),
        api.adminSettings(),
      ]);
      setOverview(ov);
      setUsers(us);
      setCrops(cr);
      setDiseases(ds);
      setMessages(msg);
      setSettingsList(st);
      if (cr.length && !newDisease.crop_id) {
        setNewDisease((prev) => ({ ...prev, crop_id: String(cr[0].id) }));
      }
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleUserActive = async (u) => {
    try {
      await api.adminUpdateUser(u.id, { is_active: !u.is_active });
      toast.success(`Updated status for ${u.email}`);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddCrop = async (e) => {
    e.preventDefault();
    try {
      await api.adminCreateCrop({ ...newCrop, water_needs: 'Moderate', model_supported: false });
      toast.success(`Added crop ${newCrop.name}`);
      setNewCrop({ name: '', category: 'Vegetable', description: '' });
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteCrop = async (id) => {
    try {
      await api.adminDeleteCrop(id);
      toast.success('Crop removed.');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleAddDisease = async (e) => {
    e.preventDefault();
    try {
      await api.adminCreateDisease({
        crop_id: Number(newDisease.crop_id),
        name: newDisease.name.trim(),
        pathogen_type: newDisease.pathogen_type,
        severity_level: newDisease.severity_level,
        summary: newDisease.summary.trim(),
        symptoms: ['Monitor foliage carefully for visible lesions'],
        causes: ['Environmental stress or pathogen inoculum'],
        prevention: ['Use certified disease-free seed and crop rotation'],
        management: ['Verify with local agricultural extension service'],
      });
      toast.success(`Added disease ${newDisease.name}`);
      setNewDisease((prev) => ({ ...prev, name: '', summary: '' }));
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteDisease = async (id) => {
    try {
      await api.adminDeleteDisease(id);
      toast.success('Disease entry removed.');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleUpdateSetting = async (key, value) => {
    try {
      await api.adminUpdateSetting(key, { setting_value: value });
      toast.success(`Saved ${key}`);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardLayout title="Admin Console" subtitle="Monitor AI model readiness, database health, users, crops, diseases, and system configuration.">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Overview & Monitoring', icon: Activity },
          { id: 'users', label: `Users (${users.length})`, icon: Users },
          { id: 'kb', label: `Crops (${crops.length})`, icon: Sprout },
          { id: 'diseases', label: `Diseases (${diseases.length})`, icon: Bug },
          { id: 'messages', label: `Messages (${messages.length})`, icon: Mail },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition border ${
                tab === t.id ? 'bg-forest-900 text-white border-forest-900 shadow-xs' : 'bg-white text-forest-900 border-forest-900/15 hover:bg-forest-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <ShimmerSkeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      ) : error ? (
        <ErrorState title="Could not load admin dashboard" message={error} onRetry={loadAll} />
      ) : (
        <>
          {tab === 'overview' && overview && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {Object.entries(overview.counts).map(([k, v]) => (
                  <Card key={k} className="p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500">{k.replace('_', ' ')}</p>
                    <p className="mt-1 font-display text-3xl font-extrabold text-forest-950">{v}</p>
                  </Card>
                ))}
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {Object.entries(overview.monitoring).map(([service, info]) => (
                  <Card key={service} className="p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-forest-950 capitalize">{service.replace('_', ' ')}</h3>
                      <Badge tone={(info.connected ?? info.ready ?? info.configured) ? 'emerald' : 'amber'}>
                        {info.mode || info.provider || (info.connected ? 'connected' : 'attention')}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600">{info.message}</p>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {tab === 'users' && (
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-canvas-soft text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Email</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-forest-900/8">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-5 py-3 font-medium text-forest-950">{u.full_name}</td>
                      <td className="px-5 py-3 text-slate-600">{u.email}</td>
                      <td className="px-5 py-3"><Badge tone={u.role === 'admin' ? 'forest' : 'slate'}>{u.role}</Badge></td>
                      <td className="px-5 py-3"><Badge tone={u.is_active ? 'emerald' : 'rose'}>{u.is_active ? 'Active' : 'Disabled'}</Badge></td>
                      <td className="px-5 py-3 text-right">
                        <Button variant="secondary" size="sm" onClick={() => toggleUserActive(u)}>
                          {u.is_active ? 'Disable' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {tab === 'kb' && (
            <div className="space-y-5">
              <Card className="p-5">
                <h3 className="text-sm font-bold text-forest-950 mb-3">Add Crop Entry</h3>
                <form onSubmit={handleAddCrop} className="grid sm:grid-cols-4 gap-3 items-end">
                  <Input label="Crop Name" value={newCrop.name} onChange={(e) => setNewCrop({ ...newCrop, name: e.target.value })} required />
                  <Select
                    label="Category"
                    value={newCrop.category}
                    onChange={(e) => setNewCrop({ ...newCrop, category: e.target.value })}
                    options={[
                      'Cereal',
                      'Legume',
                      'Root & Tuber',
                      'Vegetable',
                      'Fruit',
                      'Nut & Oilseed',
                      'Fiber Crop',
                      'Plantation & Sugar',
                      'Spice & Herb',
                      'Forage & Specialty',
                    ]}
                  />
                  <Input label="Description" value={newCrop.description} onChange={(e) => setNewCrop({ ...newCrop, description: e.target.value })} required />
                  <Button type="submit" variant="emerald">Add Crop</Button>
                </form>
              </Card>
              <div className="grid gap-3 md:grid-cols-2">
                {crops.map((c) => (
                  <Card key={c.id} className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-forest-950">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.category} · {c.water_needs} water</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteCrop(c.id)}>
                      <Trash2 className="h-4 w-4 text-rose-600" />
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {tab === 'diseases' && (
            <div className="space-y-5">
              <Card className="p-5">
                <h3 className="text-sm font-bold text-forest-950 mb-3">Add Disease Entry</h3>
                <form onSubmit={handleAddDisease} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                  <Select
                    label="Crop"
                    value={newDisease.crop_id}
                    onChange={(e) => setNewDisease({ ...newDisease, crop_id: e.target.value })}
                    options={crops.map((c) => ({ value: String(c.id), label: c.name }))}
                  />
                  <Input label="Disease Name" value={newDisease.name} onChange={(e) => setNewDisease({ ...newDisease, name: e.target.value })} required />
                  <Select label="Pathogen" value={newDisease.pathogen_type} onChange={(e) => setNewDisease({ ...newDisease, pathogen_type: e.target.value })} options={['Fungal', 'Oomycete', 'Bacterial', 'Viral']} />
                  <Select label="Severity" value={newDisease.severity_level} onChange={(e) => setNewDisease({ ...newDisease, severity_level: e.target.value })} options={['Low', 'Moderate', 'High', 'Critical']} />
                  <Input label="Summary" value={newDisease.summary} onChange={(e) => setNewDisease({ ...newDisease, summary: e.target.value })} required />
                  <div className="sm:col-span-2 lg:col-span-5">
                    <Button type="submit" variant="emerald" size="sm">Add Disease Record</Button>
                  </div>
                </form>
              </Card>
              <div className="grid gap-3 md:grid-cols-2">
                {diseases.map((d) => (
                  <Card key={d.id} className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-forest-950">{d.crop_name} — {d.name}</p>
                      <p className="text-xs text-slate-500">{d.pathogen_type} · Severity: {d.severity_level}</p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteDisease(d.id)}>
                      <Trash2 className="h-4 w-4 text-rose-600" />
                    </Button>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {tab === 'messages' && (
            <div className="space-y-3">
              {messages.length === 0 ? (
                <Card className="p-8 text-center text-sm text-slate-500">No contact inquiries yet.</Card>
              ) : (
                messages.map((m) => (
                  <Card key={m.id} className="p-5 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-forest-950">{m.subject}</p>
                      <Badge tone="emerald">{m.status}</Badge>
                    </div>
                    <p className="text-xs text-slate-500">{m.name} ({m.email})</p>
                    <p className="text-sm text-slate-700">{m.message}</p>
                  </Card>
                ))
              )}
            </div>
          )}

          {tab === 'settings' && (
            <Card className="p-6 space-y-4">
              {settingsList.map((s) => (
                <div key={s.key} className="flex flex-col sm:flex-row sm:items-center gap-3 border-b border-forest-900/8 pb-3 last:border-b-0">
                  <div className="flex-1">
                    <p className="text-sm font-bold text-forest-950">{s.key}</p>
                    <p className="text-xs text-slate-500">{s.description}</p>
                  </div>
                  <input
                    defaultValue={s.value}
                    onBlur={(e) => {
                      if (e.target.value !== s.value) handleUpdateSetting(s.key, e.target.value);
                    }}
                    className="rounded-xl border border-forest-900/15 px-3 py-2 text-sm w-full sm:w-56"
                  />
                </div>
              ))}
            </Card>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
