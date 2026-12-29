import { useState } from 'react';
import { Save, UserCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input, Select } from '../components/ui/Input';
import { Button } from '../components/ui/Button';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    farm_name: user?.farm_name || '',
    location: user?.location || '',
    farm_size_acres: user?.farm_size_acres ?? '',
    primary_crops: user?.primary_crops || '',
    phone: user?.phone || '',
    preferred_language: user?.preferred_language || 'en',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateProfile({
        ...form,
        farm_size_acres: form.farm_size_acres === '' ? null : Number(form.farm_size_acres),
      });
      await refreshUser();
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Farmer Profile" subtitle="Manage your personal and farm metadata used across AgriWise AI.">
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 p-6 space-y-4 h-fit">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-agri-gradient text-lime-300 shadow-sm">
            <UserCheck className="h-8 w-8" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-forest-950">{user?.full_name}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
          </div>
          <div className="flex gap-2">
            <Badge tone="emerald">Role: {user?.role}</Badge>
            <Badge tone="lime">{user?.is_active ? 'Active' : 'Inactive'}</Badge>
          </div>
          <p className="text-xs text-slate-500 border-t border-forest-900/10 pt-3">
            Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString() : '—'}
          </p>
        </Card>

        <Card className="lg:col-span-8 p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Full Name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
              <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Farm Name" value={form.farm_name} onChange={(e) => setForm({ ...form, farm_name: e.target.value })} />
              <Input label="Location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Farm Size (Acres)" type="number" step="0.1" min="0" value={form.farm_size_acres} onChange={(e) => setForm({ ...form, farm_size_acres: e.target.value })} />
              <Select
                label="Preferred Language"
                value={form.preferred_language}
                onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}
                options={[
                  { value: 'en', label: 'English' },
                  { value: 'hi', label: 'Hindi' },
                  { value: 'es', label: 'Spanish' },
                ]}
              />
            </div>
            <Input
              label="Primary Crops"
              placeholder="e.g., Tomato, Maize, Rice"
              value={form.primary_crops}
              onChange={(e) => setForm({ ...form, primary_crops: e.target.value })}
            />
            <Button type="submit" variant="emerald" loading={saving}>
              <Save className="h-4 w-4" />
              Save Changes
            </Button>
          </form>
        </Card>
      </div>
    </DashboardLayout>
  );
}
