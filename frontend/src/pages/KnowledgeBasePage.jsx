import { useCallback, useEffect, useState } from 'react';
import { BookOpen, RotateCcw, Search, Sprout } from 'lucide-react';
import { api } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { ErrorState } from '../components/ui/ErrorState';
import { ShimmerSkeleton } from '../components/motion/MotionPrimitives';

export function KnowledgeBasePage() {
  const [tab, setTab] = useState('diseases');
  const [search, setSearch] = useState('');
  const [pathogen, setPathogen] = useState('All');
  const [category, setCategory] = useState('All');
  const [diseases, setDiseases] = useState([]);
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDisease, setSelectedDisease] = useState(null);
  const [visibleCrops, setVisibleCrops] = useState(30);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    Promise.all([
      api.diseases({ search, pathogen_type: pathogen }),
      api.crops({ search, category }),
    ])
      .then(([d, c]) => {
        setDiseases(d);
        setCrops(c);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [search, pathogen, category]);

  useEffect(() => {
    load();
  }, [load]);

  const resetFilters = () => {
    setSearch('');
    setPathogen('All');
    setCategory('All');
  };

  const sevTone = (sev) => (sev === 'Critical' || sev === 'High' ? 'rose' : sev === 'Moderate' ? 'amber' : 'emerald');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <Badge tone="emerald">
          <BookOpen className="h-3.5 w-3.5" />
          Knowledge Base
        </Badge>
        <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">
          Crop &amp; Disease Agronomy Library
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Verified symptoms, pathogen causes, cultural prevention, and irrigation/nutrient care references stored in the AgriWise database.
        </p>
      </div>

      {/* Controls */}
      <Card className="p-4 flex flex-col md:flex-row md:items-center gap-3">
        <div className="flex rounded-xl bg-canvas-soft p-1 shrink-0">
          <button
            onClick={() => setTab('diseases')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${tab === 'diseases' ? 'bg-forest-900 text-white shadow-xs' : 'text-forest-900/70 hover:text-forest-950'}`}
          >
            Diseases ({diseases.length})
          </button>
          <button
            onClick={() => setTab('crops')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${tab === 'crops' ? 'bg-forest-900 text-white shadow-xs' : 'text-forest-900/70 hover:text-forest-950'}`}
          >
            Crops ({crops.length})
          </button>
        </div>

        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search crops, diseases, or symptoms…"
            className="w-full rounded-xl border border-forest-900/15 bg-white pl-10 pr-4 py-2 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        {tab === 'diseases' ? (
          <select
            value={pathogen}
            onChange={(e) => setPathogen(e.target.value)}
            className="rounded-xl border border-forest-900/15 bg-white px-3.5 py-2 text-sm"
          >
            {['All', 'Fungal', 'Oomycete', 'Bacterial', 'Viral'].map((p) => (
              <option key={p} value={p}>{p === 'All' ? 'All Pathogens' : p}</option>
            ))}
          </select>
        ) : (
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setVisibleCrops(30);
            }}
            className="rounded-xl border border-forest-900/15 bg-white px-3.5 py-2 text-sm"
          >
            {[
              'All',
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
            ].map((c) => (
              <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
            ))}
          </select>
        )}

        {(search || pathogen !== 'All' || category !== 'All') && (
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        )}
      </Card>

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => <ShimmerSkeleton key={i} className="h-44 rounded-2xl" />)}
        </div>
      ) : error ? (
        <ErrorState title="Could not load knowledge base" message={error} onRetry={load} />
      ) : tab === 'diseases' ? (
        diseases.length === 0 ? (
          <Card className="p-12 text-center space-y-3 border-dashed">
            <p className="text-sm font-semibold text-forest-950">No diseases match your current filters.</p>
            <Button variant="secondary" size="sm" onClick={resetFilters}>Clear Search &amp; Filters</Button>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {diseases.map((d) => (
              <Card key={d.id} hover className="p-6 flex flex-col cursor-pointer" onClick={() => setSelectedDisease(d)}>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge tone="forest">{d.crop_name}</Badge>
                  <Badge tone={sevTone(d.severity_level)}>{d.severity_level}</Badge>
                </div>
                <h3 className="text-lg font-bold text-forest-950">{d.name}</h3>
                <p className="text-xs font-medium text-emerald-700 mt-0.5">{d.pathogen_type}</p>
                <p className="mt-2.5 flex-1 text-sm text-slate-600 line-clamp-3">{d.summary}</p>
                <span className="mt-4 text-xs font-semibold text-emerald-700">View symptoms &amp; management →</span>
              </Card>
            ))}
          </div>
        )
      ) : crops.length === 0 ? (
        <Card className="p-12 text-center space-y-3 border-dashed">
          <p className="text-sm font-semibold text-forest-950">No crops match your current filters.</p>
          <Button variant="secondary" size="sm" onClick={resetFilters}>Clear Search &amp; Filters</Button>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-5 md:grid-cols-2">
            {crops.slice(0, visibleCrops).map((c) => (
              <Card key={c.id} className="p-6 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-xl font-bold text-forest-950 flex items-center gap-2">
                      <Sprout className="h-5 w-5 text-emerald-600" />
                      {c.name}
                    </h3>
                    <p className="text-xs italic text-slate-500">{c.scientific_name}</p>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1.5">
                    <Badge tone="slate">{c.category}</Badge>
                    {c.model_supported && <Badge tone="emerald">AI Ready</Badge>}
                  </div>
                </div>
                <p className="text-sm text-slate-600">{c.description}</p>
                <div className="grid grid-cols-2 gap-2 text-xs bg-canvas-soft rounded-xl p-3">
                  <div><strong>Temp:</strong> {c.ideal_temp_min}–{c.ideal_temp_max} °C</div>
                  <div><strong>pH:</strong> {c.ideal_ph_min}–{c.ideal_ph_max}</div>
                  <div><strong>Water:</strong> {c.water_needs}</div>
                  <div><strong>Cycle:</strong> ~{c.growth_duration_days} days</div>
                </div>
                {c.nutrient_notes && <p className="text-xs text-slate-600"><strong>Nutrients:</strong> {c.nutrient_notes}</p>}
                {c.irrigation_notes && <p className="text-xs text-slate-600"><strong>Irrigation:</strong> {c.irrigation_notes}</p>}
              </Card>
            ))}
          </div>
          {crops.length > visibleCrops && (
            <div className="text-center">
              <Button variant="secondary" onClick={() => setVisibleCrops((v) => v + 40)}>
                Show More Crops ({crops.length - visibleCrops} remaining)
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Disease Detail Modal */}
      <Modal
        open={Boolean(selectedDisease)}
        onClose={() => setSelectedDisease(null)}
        title={selectedDisease ? `${selectedDisease.crop_name} — ${selectedDisease.name}` : ''}
        maxWidth="max-w-2xl"
      >
        {selectedDisease && (
          <div className="space-y-4 text-sm">
            <div className="flex gap-2">
              <Badge tone="emerald">{selectedDisease.pathogen_type}</Badge>
              <Badge tone={sevTone(selectedDisease.severity_level)}>Severity: {selectedDisease.severity_level}</Badge>
            </div>
            <p className="text-slate-700 leading-relaxed">{selectedDisease.summary}</p>
            <div>
              <h4 className="font-bold text-forest-950 mb-1.5">Key Symptoms</h4>
              <ul className="list-disc pl-5 space-y-1 text-slate-600">
                {selectedDisease.symptoms.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-forest-950 mb-1.5">Common Causes</h4>
              <ul className="list-disc pl-5 space-y-1 text-slate-600">
                {selectedDisease.causes.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-forest-950 mb-1.5">Prevention</h4>
              <ul className="list-disc pl-5 space-y-1 text-slate-600">
                {selectedDisease.prevention.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-forest-950 mb-1.5">Management Guidance</h4>
              <ul className="list-disc pl-5 space-y-1 text-slate-600">
                {selectedDisease.management.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2">
              <div className="rounded-xl bg-sky-50 p-3"><strong>Water:</strong> {selectedDisease.water_guidance}</div>
              <div className="rounded-xl bg-amber-50 p-3"><strong>Soil:</strong> {selectedDisease.soil_guidance}</div>
              <div className="rounded-xl bg-emerald-50 p-3"><strong>Nutrients:</strong> {selectedDisease.fertilizer_guidance}</div>
              <div className="rounded-xl bg-lime-50 p-3"><strong>Pests:</strong> {selectedDisease.pest_notes}</div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
