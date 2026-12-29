import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  BookmarkCheck,
  Camera,
  CheckCircle2,
  Download,
  Leaf,
  MessageSquareText,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Input, Textarea } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { StatusBanner } from '../components/ui/StatusBanner';
import { ScanOverlay } from '../components/motion/MotionPrimitives';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 10 * 1024 * 1024;

export function CropDoctorPage({
  analysisType = 'crop_doctor',
  badgeLabel = 'AI Crop Doctor',
  title = 'Intelligent Plant Health Analysis',
  subtitle = 'Upload or capture a clear daylight leaf image for preprocessing validation, quality metrics, and neural classification when model weights are configured.',
}) {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const inputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const previewRef = useRef('');

  const [modelStatus, setModelStatus] = useState(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [stageIdx, setStageIdx] = useState(0);
  const [progressPct, setProgressPct] = useState(12);
  const [result, setResult] = useState(null);

  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [reportTitle, setReportTitle] = useState('');
  const [farmerNotes, setFarmerNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const stageLabels = [
    'Validating format & orientation…',
    'Running preprocessing (224×224 normalization)…',
    'Computing foliage quality & color metrics…',
    'Checking computer vision classifier…',
  ];

  useEffect(() => {
    previewRef.current = previewUrl;
  }, [previewUrl]);

  useEffect(() => {
    api.visionStatus().then(setModelStatus).catch(() => setModelStatus(null));
    return () => {
      stopCamera();
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  const openCamera = async () => {
    setUploadError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      const msg = 'Camera access is not supported in this browser. Upload an image file instead.';
      setUploadError(msg);
      toast.error(msg);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch {
      const msg = 'Could not access camera. Check permissions or upload an image file instead.';
      setUploadError(msg);
      toast.error(msg);
    }
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext('2d').drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const captured = new File([blob], `camera-leaf-${Date.now()}.jpg`, { type: 'image/jpeg' });
          selectFile(captured);
          stopCamera();
        }
      },
      'image/jpeg',
      0.92
    );
  };

  const selectFile = (candidate) => {
    if (!candidate) return;
    setUploadError('');
    if (!ALLOWED_TYPES.includes(candidate.type)) {
      const msg = 'Unsupported file format. Please upload JPG, JPEG, PNG, or WEBP.';
      setUploadError(msg);
      toast.error(msg);
      return;
    }
    if (candidate.size > MAX_BYTES) {
      const msg = 'Image exceeds the 10 MB size limit.';
      setUploadError(msg);
      toast.error(msg);
      return;
    }
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    setFile(candidate);
    setPreviewUrl(URL.createObjectURL(candidate));
    setResult(null);
  };

  const loadSampleLeaf = async () => {
    setUploadError('');
    try {
      const resp = await fetch('/images/crop-doctor-leaf.jpg');
      const blob = await resp.blob();
      const sampleFile = new File([blob], 'sample-tomato-leaf.jpg', { type: 'image/jpeg' });
      selectFile(sampleFile);
      toast.info('Loaded sample tomato leaf image. Click "Submit for AI Analysis" to test.');
    } catch {
      toast.error('Unable to load sample image.');
    }
  };

  const clearImage = () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    setFile(null);
    setPreviewUrl('');
    setResult(null);
    setUploadError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleAnalyze = async () => {
    if (!file) {
      setUploadError('Please upload or capture a plant image first.');
      toast.error('Please upload or capture a plant image first.');
      return;
    }
    setUploadError('');
    setAnalyzing(true);
    setResult(null);
    setStageIdx(0);
    setProgressPct(18);
    const timer = setInterval(() => {
      setStageIdx((prev) => {
        const next = Math.min(prev + 1, stageLabels.length - 1);
        setProgressPct([28, 54, 78, 92][next]);
        return next;
      });
    }, 360);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('analysis_type', analysisType);
      if (notes.trim()) formData.append('notes', notes.trim());
      const data = await api.analyzeImage(formData);
      setProgressPct(100);
      setResult(data);
      if (data.model_status === 'vision_service_unavailable') {
        toast.info('AI vision service is temporarily busy — please retry in a few seconds.');
      } else if (data.model_status === 'model_not_configured') {
        toast.info('Image preprocessed! Trained PyTorch weights are not yet installed for disease classification.');
      } else if (data.is_uncertain) {
        toast.info('Analysis returned low confidence — flagged for verification.');
      } else {
        toast.success('Analysis completed.');
      }
    } catch (err) {
      setUploadError(err.message);
      toast.error(err.message);
    } finally {
      clearInterval(timer);
      setAnalyzing(false);
    }
  };

  const handleDownloadReport = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agriwise-analysis-${result.id || 'report'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintReport = () => {
    if (!result) return;
    const diag = result.image_diagnostics || {};
    const cols = diag.color_distribution || {};
    const win = window.open('', '_blank', 'width=820,height=900');
    if (!win) {
      toast.error('Pop-up blocked. Allow pop-ups to print report.');
      return;
    }
    win.document.write(`
      <html><head><title>AgriWise AI Report #${result.id}</title>
      <style>body{font-family:Inter,Arial,sans-serif;padding:36px;color:#0d2b1f;line-height:1.5}
      h1{margin:0 0 6px} .badge{display:inline-block;padding:4px 10px;border-radius:999px;background:#ecfdf5;color:#065f46;font-size:12px;font-weight:600}
      .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}
      .box{border:1px solid #d1fae5;border-radius:10px;padding:12px;background:#f8faf9}
      .note{font-size:12px;color:#555;border-top:1px solid #eee;margin-top:24px;padding-top:12px}</style></head>
      <body>
        <h1>AgriWise AI — Plant Health Report #${result.id}</h1>
        <span class="badge">${result.health_status}</span>
        <div class="grid">
          <div class="box"><strong>Crop</strong><br/>${result.predicted_crop || 'Awaiting model'}</div>
          <div class="box"><strong>Confidence</strong><br/>${result.confidence_score != null ? (result.confidence_score * 100).toFixed(1) + '%' : 'N/A'}</div>
          <div class="box"><strong>Resolution</strong><br/>${result.image_width}×${result.image_height} (${result.image_format})</div>
        </div>
        <h3>Image Diagnostics (Non-Diagnostic)</h3>
        <p>Green foliage: <strong>${cols.green_foliage_pct ?? 0}%</strong> | Yellow tones: <strong>${cols.yellow_chlorotic_pct ?? 0}%</strong> | Brown tones: <strong>${cols.brown_necrotic_pct ?? 0}%</strong></p>
        <h3>Observations</h3>
        <ul>${(result.visible_observations || []).map((o) => `<li>${o}</li>`).join('')}</ul>
        <p class="note">${result.disclaimer || 'Decision support only — verify critical findings with an agronomist.'}</p>
      </body></html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  const handleSaveReport = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please log in to save diagnosis reports.');
      return;
    }
    setSaving(true);
    try {
      await api.saveReport(result.id, {
        title: reportTitle.trim() || `Plant Analysis #${result.id}`,
        farmer_notes: farmerNotes.trim() || undefined,
      });
      toast.success('Report saved to your Farmer Dashboard.');
      setSaveModalOpen(false);
      setResult((prev) => ({ ...prev, is_saved: true }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const diag = result?.image_diagnostics;
  const cols = diag?.color_distribution || {};
  const recs = result?.recommendations || {};
  const colorSum = Math.max(1, (cols.green_foliage_pct || 0) + (cols.yellow_chlorotic_pct || 0) + (cols.brown_necrotic_pct || 0));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <Badge tone="emerald">
            <Sparkles className="h-3.5 w-3.5" />
            {badgeLabel}
          </Badge>
          <h1 className="text-3xl font-extrabold text-forest-950 sm:text-4xl">{title}</h1>
          <p className="max-w-2xl text-sm sm:text-base text-slate-600">{subtitle}</p>
        </div>
        {modelStatus && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {(!modelStatus.ready || modelStatus.torch_installed) && (
              <Badge tone={modelStatus.torch_installed ? 'emerald' : 'amber'}>
                <span className={`h-2 w-2 rounded-full ${modelStatus.torch_installed ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {modelStatus.torch_installed ? 'PyTorch Installed' : 'PyTorch Missing'}
              </Badge>
            )}
            <Badge tone={modelStatus.ready ? 'emerald' : 'slate'}>
              {modelStatus.ready ? `Live: ${modelStatus.architecture}` : 'Checkpoint Pending'}
            </Badge>
          </div>
        )}
      </div>

      {modelStatus && !modelStatus.ready && (
        <div className="rounded-2xl border border-amber-200/90 bg-amber-50/75 px-4 py-3 text-xs sm:text-sm text-amber-950">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
              <span className="font-medium leading-snug">{modelStatus.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setSetupOpen((v) => !v)}
              className="text-xs font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-700 shrink-0"
            >
              {setupOpen ? 'Hide setup steps' : 'View setup steps'}
            </button>
          </div>
          {setupOpen && modelStatus.setup_steps?.length > 0 && (
            <ol className="mt-3 ml-6 list-decimal space-y-1 text-xs text-amber-900/90 border-t border-amber-200/80 pt-2.5">
              {modelStatus.setup_steps.map((step) => (
                <li key={step} className="leading-relaxed">{step}</li>
              ))}
            </ol>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upload & Preview Column */}
        <Card className="lg:col-span-5 p-6 space-y-5 h-fit">
          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => selectFile(e.target.files?.[0])}
          />

          {!previewUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                selectFile(e.dataTransfer.files?.[0]);
              }}
              onClick={() => inputRef.current?.click()}
              className={`cursor-pointer rounded-2xl border-2 border-dashed p-10 text-center transition-all ${
                dragActive
                  ? 'border-emerald-500 bg-emerald-50/80 scale-[1.01]'
                  : 'border-forest-900/20 bg-canvas-soft/75 hover:border-emerald-600/55 hover:bg-emerald-50/40'
              }`}
            >
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-agri-gradient text-lime-300 shadow-sm">
                <Upload className="h-6 w-6" />
              </div>
              <p className="text-sm font-bold text-forest-950">Drag &amp; drop a plant photo here</p>
              <p className="mt-1 text-xs text-slate-500">or click to browse · JPG, JPEG, PNG, WEBP (max 10 MB)</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-2xl border border-forest-900/12 bg-forest-950 shadow-inner">
                <img
                  src={previewUrl}
                  alt="Uploaded plant preview"
                  className="max-h-[340px] w-full object-contain"
                />
                <ScanOverlay
                  active={analyzing}
                  stageLabel={stageLabels[stageIdx]}
                  progressPct={progressPct}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-forest-950 max-w-[195px]">{file?.name}</p>
                  <p className="text-[11px] text-slate-400">{file ? `${(file.size / 1024).toFixed(1)} KB` : ''}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={analyzing}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Replace
                  </Button>
                  <Button variant="ghost" size="sm" onClick={clearImage} disabled={analyzing}>
                    <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                    Remove
                  </Button>
                </div>
              </div>
            </div>
          )}

          {uploadError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="secondary" size="sm" onClick={openCamera} disabled={analyzing}>
              <Camera className="h-4 w-4" />
              Use Camera
            </Button>
            <Button variant="secondary" size="sm" onClick={loadSampleLeaf} disabled={analyzing}>
              <Leaf className="h-4 w-4 text-emerald-600" />
              Try Sample Leaf
            </Button>
          </div>

          <Textarea
            label="Field Notes (Optional)"
            rows={2}
            placeholder="e.g., Lower tomato leaves yellowing after 3 days of rain..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />

          <Button
            variant="emerald"
            size="lg"
            className="w-full"
            onClick={handleAnalyze}
            loading={analyzing}
            disabled={!file}
          >
            {analyzing ? 'Analyzing Plant Image…' : 'Submit for AI Analysis'}
          </Button>

          <p className="text-[11px] leading-relaxed text-slate-500">
            Supports 170+ cultivated crops worldwide via live multimodal AI Vision (plus 8-crop PlantVillage schema when using a custom local PyTorch checkpoint). Use natural daylight for clearest results.
          </p>
        </Card>

        {/* Diagnosis Report Column */}
        <div className="lg:col-span-7 space-y-5">
          {!result && !analyzing && (
            <Card className="p-10 text-center space-y-4 border-dashed">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-forest-50 text-emerald-700">
                <Leaf className="h-8 w-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-forest-950">Your analysis report will appear here</h3>
                <p className="mx-auto max-w-md text-sm text-slate-500">
                  Upload a leaf photo or click <strong>Try Sample Leaf</strong> to inspect live backend preprocessing, foliage color diagnostics, pipeline timings, and neural predictions when weights are loaded.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 pt-2 text-[11px] text-slate-500">
                <Badge tone="slate">EXIF Orientation</Badge>
                <Badge tone="slate">224×224 Tensor Prep</Badge>
                <Badge tone="slate">Sharpness Check</Badge>
                <Badge tone="slate">Foliage Ratio</Badge>
              </div>
            </Card>
          )}

          {analyzing && (
            <Card className="p-8 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-forest-950">Executing Backend Vision Pipeline</h3>
                <span className="font-mono text-xs font-bold text-emerald-700">{progressPct}%</span>
              </div>
              <div className="space-y-2.5">
                {stageLabels.map((lbl, idx) => (
                  <div
                    key={lbl}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm border transition ${
                      idx <= stageIdx
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950 font-medium'
                        : 'bg-slate-50 border-slate-100 text-slate-400'
                    }`}
                  >
                    {idx < stageIdx ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${idx === stageIdx ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
                    )}
                    {lbl}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {result && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="space-y-5"
            >
              {/* Integrity / Uncertainty Alert */}
              {result.model_status === 'vision_service_unavailable' ? (
                <StatusBanner
                  tone="amber"
                  title="AI Vision Service Temporarily Busy — Please Retry"
                  message={recs.notice || 'The AI vision model hit a brief capacity spike. Please click Analyze Plant again in a few seconds.'}
                />
              ) : result.model_status === 'model_not_configured' ? (
                <StatusBanner
                  tone="amber"
                  title="Preprocessing Completed — Trained Model Checkpoint Missing"
                  message={recs.notice || result.setup_instructions}
                />
              ) : result.is_uncertain ? (
                <StatusBanner
                  tone="amber"
                  title="Uncertain Prediction — Verification Required"
                  message="Model confidence fell below the safety threshold. Please capture a clearer close-up or consult a qualified agronomist."
                />
              ) : (
                <StatusBanner
                  tone="emerald"
                  title="Model Prediction Complete (Not a Confirmed Diagnosis)"
                  message={result.disclaimer}
                />
              )}

              {/* Summary Grid */}
              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="p-4">
                  <p className="text-xs font-medium text-slate-500">Detected Crop</p>
                  <p className="mt-1 text-lg font-extrabold text-forest-950">
                    {result.predicted_crop || 'Awaiting Model'}
                  </p>
                </Card>
                <Card className="p-4">
                  <p className="text-xs font-medium text-slate-500">Health Status</p>
                  <p className="mt-1 text-base font-bold text-emerald-800">{result.health_status}</p>
                </Card>
                <Card className="p-4 space-y-1.5">
                  <p className="text-xs font-medium text-slate-500">Confidence Score</p>
                  <p className="text-lg font-extrabold text-forest-950">
                    {result.confidence_score != null ? `${(result.confidence_score * 100).toFixed(1)}%` : 'N/A'}
                  </p>
                  {result.confidence_score != null && (
                    <div className="h-1.5 rounded-full bg-forest-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${result.confidence_score >= 0.65 ? 'bg-emerald-600' : 'bg-amber-500'}`}
                        style={{ width: `${Math.round(result.confidence_score * 100)}%` }}
                      />
                    </div>
                  )}
                </Card>
              </div>

              {/* Explainable AI (XAI) Heatmap Panel */}
              {result.xai_heatmap?.heatmap_data_url && (
                <Card className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-forest-950">Explainable AI Attention Heatmap</h3>
                      <p className="text-xs text-slate-500">{result.xai_heatmap.method}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowHeatmap((v) => !v)}
                      className="rounded-full border border-forest-900/15 bg-canvas-soft px-3.5 py-1 text-xs font-semibold text-forest-900 hover:bg-emerald-50 transition"
                    >
                      {showHeatmap ? 'Showing Heatmap' : 'Showing Original'}
                    </button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2 items-center">
                    <div className="overflow-hidden rounded-2xl border border-forest-900/10 bg-forest-950">
                      <img
                        src={showHeatmap ? result.xai_heatmap.heatmap_data_url : previewUrl}
                        alt="Explainable stress attention overlay"
                        className="max-h-60 w-full object-contain"
                      />
                    </div>
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-rose-50 p-2.5">
                          <p className="text-[10px] text-rose-700">Hotspots</p>
                          <p className="text-base font-extrabold text-rose-800">{result.xai_heatmap.attention_hotspot_pct}%</p>
                        </div>
                        <div className="rounded-xl bg-amber-50 p-2.5">
                          <p className="text-[10px] text-amber-700">Chlorosis</p>
                          <p className="text-base font-extrabold text-amber-800">{result.xai_heatmap.chlorosis_region_pct ?? 0}%</p>
                        </div>
                        <div className="rounded-xl bg-orange-50 p-2.5">
                          <p className="text-[10px] text-orange-700">Lesions</p>
                          <p className="text-base font-extrabold text-orange-800">{result.xai_heatmap.lesion_region_pct ?? 0}%</p>
                        </div>
                      </div>
                      <p className="text-slate-600 leading-relaxed">{result.xai_heatmap.explanation}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500">
                        <span>Healthy / Low</span>
                        <div className="h-2 flex-1 rounded-full bg-gradient-to-r from-blue-500 via-emerald-400 via-amber-400 to-rose-600" />
                        <span>Stress Hotspot</span>
                      </div>
                    </div>
                  </div>
                </Card>
              )}

              {/* Objective Image Diagnostics */}
              {diag && (
                <Card className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-forest-950">Image Quality &amp; Foliage Diagnostics</h3>
                    <Badge tone={diag.quality_status === 'Good' ? 'emerald' : 'amber'}>{diag.quality_status}</Badge>
                  </div>

                  {/* Visual Color Ratio Bar */}
                  <div className="space-y-2">
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="bg-emerald-600 transition-all"
                        style={{ width: `${((cols.green_foliage_pct || 0) / colorSum) * 100}%` }}
                      />
                      <div
                        className="bg-amber-400 transition-all"
                        style={{ width: `${((cols.yellow_chlorotic_pct || 0) / colorSum) * 100}%` }}
                      />
                      <div
                        className="bg-rose-600 transition-all"
                        style={{ width: `${((cols.brown_necrotic_pct || 0) / colorSum) * 100}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="rounded-xl bg-emerald-50/70 p-3">
                        <p className="text-xs text-emerald-800/80">Green Foliage</p>
                        <p className="text-lg font-extrabold text-emerald-700">{cols.green_foliage_pct}%</p>
                      </div>
                      <div className="rounded-xl bg-amber-50/70 p-3">
                        <p className="text-xs text-amber-800/80">Yellow Tones</p>
                        <p className="text-lg font-extrabold text-amber-600">{cols.yellow_chlorotic_pct}%</p>
                      </div>
                      <div className="rounded-xl bg-rose-50/70 p-3">
                        <p className="text-xs text-rose-800/80">Brown Tones</p>
                        <p className="text-lg font-extrabold text-rose-700">{cols.brown_necrotic_pct}%</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 text-xs text-slate-600 border-t border-forest-900/8 pt-3">
                    <div>Brightness: <strong className="text-forest-950">{diag.brightness_score}</strong></div>
                    <div>Contrast: <strong className="text-forest-950">{diag.contrast_score}</strong></div>
                    <div>Sharpness: <strong className="text-forest-950">{diag.sharpness_score}</strong></div>
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {(diag.quality_notes || []).map((n) => (
                      <li key={n} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" />
                        {n}
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] italic text-slate-400">{diag.disclaimer}</p>
                </Card>
              )}

              {/* Disease / Recommendations */}
              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-forest-950">Observations &amp; Suggested Next Steps</h3>
                  {result.severity_estimate && <Badge tone="slate">Severity: {result.severity_estimate}</Badge>}
                </div>

                {result.top_predictions?.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Top Model Probabilities</p>
                      {result.model_name && <span className="text-[11px] font-medium text-emerald-700">{result.model_name}</span>}
                    </div>
                    {result.top_predictions.map((p) => (
                      <div key={p.class_key} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-forest-950">{p.crop} — {p.condition}</span>
                          <span className="font-semibold text-emerald-700">{(p.confidence * 100).toFixed(1)}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-forest-100 overflow-hidden">
                          <div className="h-full rounded-full bg-emerald-600" style={{ width: `${Math.round(p.confidence * 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {result.condition_screening?.length > 0 && (
                  <div className="space-y-2 border-t border-forest-900/8 pt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Visual Condition &amp; Damage Screening</p>
                    {result.condition_screening.map((c) => (
                      <div key={c.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-800">{c.label}</span>
                          <span className="font-semibold text-forest-900">{(c.confidence * 100).toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${c.label.includes('Healthy') ? 'bg-emerald-500' : c.label.includes('Pest') ? 'bg-rose-500' : 'bg-amber-500'}`}
                            style={{ width: `${Math.round(c.confidence * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {result.visible_observations?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">Observations</p>
                    <ul className="space-y-1.5 text-sm text-slate-700">
                      {result.visible_observations.map((obs) => (
                        <li key={obs} className="flex items-start gap-2">
                          <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                          {obs}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {recs.next_steps && (
                  <ul className="space-y-1.5 text-sm text-slate-700">
                    {recs.next_steps.map((s) => (
                      <li key={s} className="flex items-start gap-2">
                        <ShieldAlert className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                        {s}
                      </li>
                    ))}
                  </ul>
                )}

                {(recs.organic_biological_options?.length > 0 || recs.recommended_pesticides_or_treatments?.length > 0 || recs.recommended_fertilizers?.length > 0) && (
                  <div className="space-y-3 border-t border-forest-900/8 pt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-forest-900">
                      Suggested Treatments, Pesticides &amp; Fertilizers
                    </p>
                    <div className="grid gap-3 sm:grid-cols-1 md:grid-cols-3 text-xs">
                      {recs.organic_biological_options?.length > 0 && (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-1.5">
                          <p className="font-bold text-emerald-950">Organic / Biological</p>
                          <ul className="list-disc pl-4 space-y-1 text-emerald-900">
                            {recs.organic_biological_options.map((o) => <li key={o}>{o}</li>)}
                          </ul>
                        </div>
                      )}
                      {recs.recommended_pesticides_or_treatments?.length > 0 && (
                        <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 space-y-1.5">
                          <p className="font-bold text-rose-950">Common Active Ingredients</p>
                          <ul className="list-disc pl-4 space-y-1 text-rose-900">
                            {recs.recommended_pesticides_or_treatments.map((o) => <li key={o}>{o}</li>)}
                          </ul>
                        </div>
                      )}
                      {recs.recommended_fertilizers?.length > 0 && (
                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-1.5">
                          <p className="font-bold text-amber-950">Suggested Fertilizers</p>
                          <ul className="list-disc pl-4 space-y-1 text-amber-900">
                            {recs.recommended_fertilizers.map((o) => <li key={o}>{o}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Always confirm local product registration, soil-test rates, exact dilution on the certified label, PPE, and pre-harvest interval (PHI).
                    </p>
                  </div>
                )}

                {recs.water_management && (
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl bg-sky-50 p-3"><strong className="text-sky-900">Water:</strong> <span className="text-sky-800">{recs.water_management}</span></div>
                    <div className="rounded-xl bg-amber-50 p-3"><strong className="text-amber-900">Soil:</strong> <span className="text-amber-800">{recs.soil_care}</span></div>
                    <div className="rounded-xl bg-emerald-50 p-3"><strong className="text-emerald-900">Nutrients:</strong> <span className="text-emerald-800">{recs.fertilizer_guidance}</span></div>
                    <div className="rounded-xl bg-lime-50 p-3"><strong className="text-lime-900">Sunlight &amp; Pests:</strong> <span className="text-lime-800">{recs.pest_management || recs.sunlight_requirements}</span></div>
                  </div>
                )}

                {result.pipeline_stages?.length > 0 && (
                  <div className="border-t border-forest-900/8 pt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">Backend Pipeline Execution</p>
                    <div className="flex flex-wrap gap-2">
                      {result.pipeline_stages.map((st) => (
                        <Badge key={st.stage} tone={st.status === 'completed' ? 'emerald' : 'amber'}>
                          {st.label}: {st.status} {st.duration_ms > 0 ? `(${st.duration_ms}ms)` : ''}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </Card>

              {/* Actions */}
              <div className="flex flex-wrap gap-2.5">
                <Button variant="secondary" size="sm" onClick={handlePrintReport}>
                  <Printer className="h-4 w-4" />
                  Print Report
                </Button>
                <Button variant="secondary" size="sm" onClick={handleDownloadReport}>
                  <Download className="h-4 w-4" />
                  Download JSON
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setReportTitle(`${result.predicted_crop || 'Plant'} Scan #${result.id}`);
                    setSaveModalOpen(true);
                  }}
                >
                  <BookmarkCheck className="h-4 w-4" />
                  {result.is_saved ? 'Saved' : 'Save Diagnosis'}
                </Button>
                <Link to={`/assistant?analysis_id=${result.id}`}>
                  <Button variant="emerald" size="sm">
                    <MessageSquareText className="h-4 w-4" />
                    Ask AI About Result
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" onClick={clearImage}>
                  Analyze Another
                </Button>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Camera Modal */}
      <Modal open={cameraOpen} onClose={stopCamera} title="Capture Plant Leaf Photo" maxWidth="max-w-xl">
        <div className="space-y-4">
          <video ref={videoRef} autoPlay playsInline className="w-full rounded-xl bg-black aspect-video object-cover" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={stopCamera}>
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button variant="emerald" onClick={captureFromCamera}>
              <Camera className="h-4 w-4" />
              Capture Photo
            </Button>
          </div>
        </div>
      </Modal>

      {/* Save Report Modal */}
      <Modal open={saveModalOpen} onClose={() => setSaveModalOpen(false)} title="Save Diagnosis Report">
        <form onSubmit={handleSaveReport} className="space-y-4">
          {!isAuthenticated && (
            <StatusBanner
              tone="sky"
              title="Sign in required"
              message="Log in or create a free farmer account to save reports to your private dashboard."
            />
          )}
          <Input
            label="Report Title"
            value={reportTitle}
            onChange={(e) => setReportTitle(e.target.value)}
            required
          />
          <Textarea
            label="Field Notes"
            rows={3}
            placeholder="Block location, irrigation note, or observation..."
            value={farmerNotes}
            onChange={(e) => setFarmerNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSaveModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={saving} disabled={!isAuthenticated}>
              Save Report
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
