import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Eye, ScanLine } from 'lucide-react';
import { api } from '../services/api';
import { resolveAssetUrl } from '../config/env';
import { useToast } from '../context/ToastContext';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { ErrorState } from '../components/ui/ErrorState';
import { ShimmerSkeleton } from '../components/motion/MotionPrimitives';

export function AnalysisHistoryPage() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api.analysisHistory(filter || undefined)
      .then(setRows)
      .catch((err) => {
        setError(err.message);
        toast.error(err.message);
      })
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (id) => {
    try {
      await api.deleteAnalysis(id);
      toast.success('Analysis removed.');
      setRows((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardLayout
      title="Analysis History"
      subtitle="Private archive of your uploaded plant scans, quality checks, and model outputs."
      actions={
        <Link to="/crop-doctor">
          <Button variant="emerald" size="sm"><ScanLine className="h-4 w-4" />New Scan</Button>
        </Link>
      }
    >
      <div className="flex flex-wrap gap-2">
        {[
          { value: '', label: 'All Types' },
          { value: 'crop_doctor', label: 'Crop Doctor' },
          { value: 'crop_identification', label: 'Crop ID' },
          { value: 'disease_detection', label: 'Disease Detection' },
        ].map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition border ${
              filter === f.value ? 'bg-forest-900 text-white border-forest-900' : 'bg-white text-forest-900 border-forest-900/15 hover:bg-forest-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <ShimmerSkeleton className="h-64 rounded-2xl" />
      ) : error ? (
        <ErrorState title="Could not load analysis history" message={error} onRetry={load} />
      ) : rows.length === 0 ? (
        <Card className="p-12 text-center space-y-3 border-dashed">
          <p className="text-sm text-slate-600">No analysis records found for your account yet.</p>
          <Link to="/crop-doctor"><Button variant="primary">Run Your First Analysis</Button></Link>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((r) => (
            <Card key={r.id} className="p-4 flex gap-4">
              <img src={resolveAssetUrl(r.image_url)} alt="Analyzed plant" className="h-24 w-24 shrink-0 rounded-xl object-cover border border-forest-900/10" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-forest-950 truncate">{r.predicted_crop || 'Unclassified Scan'}</p>
                  <Badge tone={r.model_status === 'model_not_configured' ? 'amber' : r.is_uncertain ? 'amber' : 'emerald'}>
                    {r.model_status === 'model_not_configured' ? 'Preprocessed' : r.health_status}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500">{r.predicted_disease || 'Awaiting model weights'} · {r.image_width}×{r.image_height}</p>
                <p className="text-[11px] text-slate-400">{r.created_at ? new Date(r.created_at).toLocaleString() : ''}</p>
                <div className="flex gap-2 pt-1">
                  <Button variant="secondary" size="sm" onClick={() => setSelected(r)}><Eye className="h-3.5 w-3.5" />Details</Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(r.id)} aria-label="Delete analysis"><Trash2 className="h-3.5 w-3.5 text-rose-600" /></Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Analysis #${selected?.id}`} maxWidth="max-w-xl">
        {selected && (
          <div className="space-y-4 text-sm">
            <img src={resolveAssetUrl(selected.image_url)} alt="" className="w-full max-h-64 rounded-xl object-contain bg-forest-950" />
            <div className="grid grid-cols-2 gap-3 text-xs bg-canvas-soft rounded-xl p-3">
              <div><strong>Status:</strong> {selected.health_status}</div>
              <div><strong>Model:</strong> {selected.model_name || 'Not configured'}</div>
              <div><strong>Format:</strong> {selected.image_format}</div>
              <div><strong>Resolution:</strong> {selected.image_width}×{selected.image_height}</div>
            </div>
            {selected.notes && <p className="text-xs text-slate-600"><strong>Notes:</strong> {selected.notes}</p>}
            {selected.visible_observations?.length > 0 && (
              <ul className="list-disc pl-5 text-xs text-slate-700 space-y-1">
                {selected.visible_observations.map((o) => <li key={o}>{o}</li>)}
              </ul>
            )}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
