import { useRef, useState } from 'react';
import { Radar, Upload } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Input';
import { StatusBanner } from '../components/ui/StatusBanner';

export function AerialAnalysisPage() {
  const toast = useToast();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [sourceType, setSourceType] = useState('drone_rgb');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const pick = (f) => {
    if (!f) return;
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setResult(null);
  };

  const loadSampleField = async () => {
    const resp = await fetch('/images/hero-crops.jpg');
    const blob = await resp.blob();
    pick(new File([blob], 'sample-aerial-field.jpg', { type: 'image/jpeg' }));
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('source_type', sourceType);
      const data = await api.analyzeAerial(fd);
      setResult(data);
      toast.success('Vegetation index map computed.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge tone="sky"><Radar className="h-3.5 w-3.5" />Satellite &amp; Drone Analysis</Badge>
        <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">Aerial Vegetation Health Mapper</h1>
        <p className="mt-1 text-sm text-slate-600">Computes real per-pixel Excess Green (ExG), VARI, and Green Leaf Index (GLI) false-color canopy maps from uploaded drone/field RGB imagery, with an extensible Sentinel Hub adapter.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4 p-6 space-y-4 h-fit">
          <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
          <Select label="Imagery Source" value={sourceType} onChange={(e) => setSourceType(e.target.value)} options={[
            { value: 'drone_rgb', label: 'Drone RGB Imagery' },
            { value: 'satellite_rgb', label: 'Satellite RGB Tile' },
          ]} />
          <div onClick={() => inputRef.current?.click()} className="cursor-pointer rounded-2xl border-2 border-dashed border-forest-900/20 bg-canvas-soft p-8 text-center hover:border-emerald-500 transition">
            <Upload className="mx-auto h-7 w-7 text-emerald-700 mb-2" />
            <p className="text-xs font-bold text-forest-950">{file ? file.name : 'Click to upload field imagery'}</p>
          </div>
          <Button variant="secondary" size="sm" className="w-full" onClick={loadSampleField}>Try Sample Crop Field</Button>
          <Button variant="emerald" size="lg" className="w-full" disabled={!file} loading={loading} onClick={handleAnalyze}>
            Generate Vegetation Map
          </Button>
        </Card>

        <div className="lg:col-span-8 space-y-5">
          {!result ? (
            <Card className="p-12 text-center border-dashed text-sm text-slate-500">
              Upload aerial imagery or click <strong>Try Sample Crop Field</strong> to generate a real ExG/VARI/GLI false-color canopy health map.
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-4">
                <Card className="p-4"><p className="text-[11px] text-slate-500">Vigor Score</p><p className="text-2xl font-extrabold text-forest-950">{result.health_score}/100</p></Card>
                <Card className="p-4"><p className="text-[11px] text-emerald-700">Dense Canopy</p><p className="text-2xl font-extrabold text-emerald-700">{result.canopy_pct}%</p></Card>
                <Card className="p-4"><p className="text-[11px] text-amber-700">Stressed Zone</p><p className="text-2xl font-extrabold text-amber-600">{result.stressed_pct}%</p></Card>
                <Card className="p-4"><p className="text-[11px] text-orange-800">Bare / Low</p><p className="text-2xl font-extrabold text-orange-700">{result.bare_soil_pct}%</p></Card>
              </div>
              <Card className="p-5 grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-forest-950">Original Field Imagery</p>
                  <img src={previewUrl} alt="Original" className="w-full h-56 object-cover rounded-xl border border-forest-900/10" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-forest-950">GLI False-Color Vegetation Map</p>
                  <img src={result.heatmap_data_url} alt="Vegetation map" className="w-full h-56 object-cover rounded-xl border border-forest-900/10" />
                </div>
              </Card>
              <Card className="p-5 grid sm:grid-cols-3 gap-3 text-xs">
                <div><strong>ExG Mean:</strong> {result.indices.exg_mean}</div>
                <div><strong>VARI Mean:</strong> {result.indices.vari_mean}</div>
                <div><strong>GLI Mean:</strong> {result.indices.gli_mean}</div>
              </Card>
              <StatusBanner tone="sky" title="Sentinel Hub Adapter Ready" message={result.adapter_ready.sentinel_hub} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
