import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GitFork, Search, ZoomIn, ZoomOut, RotateCcw, Crosshair } from 'lucide-react';
import { api } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

const NODE_COLORS = {
  category: { fill: '#14532d', stroke: '#fef08a', label: 'Category' },
  crop: { fill: '#0d2b1f', stroke: '#10b981', label: 'Crop' },
  disease: { fill: '#e11d48', stroke: '#fecdd3', label: 'Disease' },
  symptom: { fill: '#d97706', stroke: '#fde68a', label: 'Symptom' },
  nutrient: { fill: '#059669', stroke: '#a7f3d0', label: 'Nutrient' },
  pest: { fill: '#7c3aed', stroke: '#ddd6fe', label: 'Pest / Vector' },
  weather: { fill: '#0284c7', stroke: '#bae6fd', label: 'Weather' },
  management: { fill: '#0f766e', stroke: '#99f6e4', label: 'Management' },
};

export function KnowledgeGraphPage() {
  const [filterCrop, setFilterCrop] = useState('');
  const [category, setCategory] = useState('All');
  const [zoom, setZoom] = useState(0.55);
  const [graph, setGraph] = useState({ nodes: [], edges: [], categories: [], summary: {} });
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);

  const load = useCallback((crop, cat) => {
    setLoading(true);
    api.knowledgeGraph(crop || undefined, cat && cat !== 'All' ? cat : undefined)
      .then((g) => {
        setGraph(g);
        const firstCrop = g.nodes?.find((n) => n.type === 'crop');
        setSelected(firstCrop || g.nodes?.[0] || null);
        // Auto-pick a clean initial zoom based on node count
        const cropCount = g.summary?.crops_count || 0;
        setZoom(cropCount > 50 ? 0.42 : cropCount > 15 ? 0.72 : 1.0);
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load('', 'All');
  }, [load]);

  // Classic concentric radial circled flowchart with outward-facing radial labels so EVERY word is 100% readable!
  const layout = useMemo(() => {
    const cropCount = graph.nodes.filter((n) => n.type === 'crop').length;
    const isFull = cropCount > 45;
    const size = isFull ? 2500 : cropCount > 12 ? 1500 : 1080;
    const cx = size / 2;
    const cy = size / 2;

    const byType = {};
    graph.nodes.forEach((n) => {
      byType[n.type] = byType[n.type] || [];
      byType[n.type].push(n);
    });

    // Concentric rings from center outward
    const rings = isFull
      ? [
          { types: ['category'], radius: 190, nodeR: 15, fontSize: 13 },
          { types: ['weather', 'nutrient', 'pest'], radius: 370, nodeR: 12, fontSize: 12 },
          { types: ['disease'], radius: 550, nodeR: 11, fontSize: 11 },
          { types: ['crop'], radius: 870, nodeR: 11, fontSize: 13.5, radial: true },
          { types: ['symptom', 'management'], radius: 1110, nodeR: 9, fontSize: 10.5, radial: true },
        ]
      : [
          { types: ['category'], radius: 95, nodeR: 15, fontSize: 12.5 },
          { types: ['weather', 'nutrient', 'pest'], radius: 185, nodeR: 12, fontSize: 11.5 },
          { types: ['crop'], radius: Math.min(310, size * 0.28), nodeR: 16, fontSize: 12.5, radial: cropCount > 14 },
          { types: ['disease'], radius: Math.min(430, size * 0.37), nodeR: 13, fontSize: 11.5, radial: (byType.disease?.length || 0) > 10 },
          { types: ['symptom', 'management'], radius: size * 0.44, nodeR: 10, fontSize: 10.5, radial: true },
        ];

    const positioned = {};
    const ringGuides = [];

    rings.forEach((ring, rIdx) => {
      const items = ring.types.flatMap((t) => byType[t] || []);
      if (items.length === 0) return;

      ringGuides.push(ring.radius);
      const startAngle = rIdx * 0.35 - Math.PI / 2;

      items.forEach((n, idx) => {
        const angle = startAngle + (2 * Math.PI * idx) / Math.max(items.length, 1);
        const x = cx + Math.cos(angle) * ring.radius;
        const y = cy + Math.sin(angle) * ring.radius;
        const deg = (angle * 180) / Math.PI;
        const normDeg = ((deg % 360) + 360) % 360;
        const flip = normDeg > 90 && normDeg < 270;

        positioned[n.id] = {
          ...n,
          x,
          y,
          angle,
          deg: normDeg,
          flip,
          radial: Boolean(ring.radial),
          nodeR: ring.nodeR,
          fontSize: ring.fontSize,
        };
      });
    });

    return { nodes: positioned, ringGuides, size, cx, cy };
  }, [graph.nodes]);

  // Center scrollbar smoothly when zooming or switching filters
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    setTimeout(() => {
      el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
      el.scrollTop = Math.max(0, (el.scrollHeight - el.clientHeight) / 2);
    }, 60);
  }, [layout.size, loading]);

  // 2-hop BFS highlighting when a Crop or Disease is selected so FULL chains light up:
  // Crop -> Disease -> Symptom / Management / Pest!
  const { linkedEdges, linkedIds } = useMemo(() => {
    const ids = new Set();
    const activeEdges = [];
    if (!selected) return { linkedEdges: activeEdges, linkedIds: ids };

    ids.add(selected.id);
    // Hop 1
    const hop1 = graph.edges.filter((e) => e.source === selected.id || e.target === selected.id);
    const hop1DiseaseIds = new Set();
    hop1.forEach((e) => {
      activeEdges.push(e);
      ids.add(e.source);
      ids.add(e.target);
      if (selected.type === 'crop') {
        const other = e.source === selected.id ? e.target : e.source;
        if (layout.nodes[other]?.type === 'disease') hop1DiseaseIds.add(other);
      }
    });

    // Hop 2: follow selected crop's diseases to their symptoms, management, and pests
    if (hop1DiseaseIds.size > 0) {
      graph.edges.forEach((e) => {
        if (hop1DiseaseIds.has(e.source) || hop1DiseaseIds.has(e.target)) {
          const other = hop1DiseaseIds.has(e.source) ? e.target : e.source;
          if (layout.nodes[other]?.type !== 'crop') {
            activeEdges.push(e);
            ids.add(e.source);
            ids.add(e.target);
          }
        }
      });
    }

    return { linkedEdges: activeEdges, linkedIds: ids };
  }, [selected, graph.edges, layout.nodes]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <Badge tone="emerald"><GitFork className="h-3.5 w-3.5" />Agricultural Knowledge Graph</Badge>
          <h1 className="mt-2 text-3xl font-extrabold text-forest-950 sm:text-4xl">
            Circular Knowledge Graph — All {graph.summary.crops_count ?? 198} Crops
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Concentric radial flowchart connecting every crop to categories, climate, nutrients, diseases, symptoms, pests, and management. Zoom or click any node to inspect links clearly.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setCategory('All');
            load(filterCrop, 'All');
          }}
          className="flex flex-wrap gap-2"
        >
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={filterCrop}
              onChange={(e) => setFilterCrop(e.target.value)}
              placeholder="Search crop (e.g., Mango)…"
              className="rounded-xl border border-forest-900/15 bg-white pl-9 pr-3 py-2 text-sm w-52"
            />
          </div>
          <Button type="submit" variant="primary" size="sm">Focus</Button>
          {(filterCrop || category !== 'All') && (
            <Button type="button" variant="ghost" size="sm" onClick={() => { setFilterCrop(''); setCategory('All'); load('', 'All'); }}>
              All 198 Crops
            </Button>
          )}
        </form>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...(graph.categories || [])].map((cat) => (
          <button
            key={cat}
            onClick={() => {
              setFilterCrop('');
              setCategory(cat);
              load('', cat);
            }}
            className={`rounded-full px-3 py-1 text-xs font-semibold border transition ${
              category === cat ? 'bg-forest-900 text-lime-300 border-forest-900' : 'bg-white text-forest-900 border-forest-900/12 hover:bg-forest-50'
            }`}
          >
            {cat === 'All' ? 'All Categories (198)' : cat}
          </button>
        ))}
      </div>

      {/* Legend + Zoom */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {Object.entries(NODE_COLORS).map(([k, v]) => (
            <span key={k} className="inline-flex items-center gap-1.5 rounded-full bg-white border border-forest-900/10 px-2.5 py-1 text-[11px] font-semibold text-forest-950">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: v.fill }} />
              {v.label}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500 mr-2">{graph.summary.total_nodes || 0} nodes · {graph.summary.total_edges || 0} links</span>
          <Button variant="secondary" size="sm" onClick={() => setZoom((z) => Math.max(0.32, Number((z - 0.14).toFixed(2))))}><ZoomOut className="h-3.5 w-3.5" /></Button>
          <span className="text-xs font-mono font-bold text-forest-900 w-12 text-center">{Math.round(zoom * 100)}%</span>
          <Button variant="secondary" size="sm" onClick={() => setZoom((z) => Math.min(2.0, Number((z + 0.14).toFixed(2))))}><ZoomIn className="h-3.5 w-3.5" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setZoom(graph.summary?.crops_count > 50 ? 0.42 : 0.85)}><RotateCcw className="h-3.5 w-3.5" /></Button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 items-start">
        <Card ref={scrollRef} className="lg:col-span-8 overflow-auto h-[640px] bg-white p-2">
          {loading ? (
            <div className="py-28 text-center text-sm text-slate-500">Building circular graph for all crops…</div>
          ) : (
            <svg
              width={Math.round(layout.size * zoom)}
              height={Math.round(layout.size * zoom)}
              viewBox={`0 0 ${layout.size} ${layout.size}`}
              className="mx-auto block select-none"
            >
              {/* Subtle concentric guide rings */}
              {layout.ringGuides.map((r) => (
                <circle
                  key={r}
                  cx={layout.cx}
                  cy={layout.cy}
                  r={r}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeDasharray="4 6"
                  strokeWidth={1.2}
                />
              ))}

              {/* Connecting lines */}
              {graph.edges.map((e, i) => {
                const s = layout.nodes[e.source];
                const t = layout.nodes[e.target];
                if (!s || !t) return null;
                const active = selected && linkedEdges.includes(e);
                return (
                  <line
                    key={i}
                    x1={s.x}
                    y1={s.y}
                    x2={t.x}
                    y2={t.y}
                    stroke={active ? '#059669' : '#94a3b8'}
                    strokeWidth={active ? 2.8 : 0.75}
                    strokeOpacity={active ? 0.95 : 0.18}
                  />
                );
              })}

              {/* Circle nodes */}
              {Object.values(layout.nodes).map((n) => {
                const style = NODE_COLORS[n.type] || NODE_COLORS.crop;
                const isSel = selected?.id === n.id;
                const isLinked = selected ? linkedIds.has(n.id) : true;
                return (
                  <g
                    key={`node-${n.id}`}
                    onClick={() => setSelected(n)}
                    className="cursor-pointer"
                    opacity={isLinked ? 1 : 0.28}
                  >
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={isSel ? n.nodeR + 4 : n.nodeR}
                      fill={style.fill}
                      stroke={isSel ? '#a3e635' : '#ffffff'}
                      strokeWidth={isSel ? 4 : 1.8}
                    />
                  </g>
                );
              })}

              {/* Labels rendered in top layer with crisp white stroke halo so every word is 100% readable */}
              {Object.values(layout.nodes).map((n) => {
                const isSel = selected?.id === n.id;
                const isLinked = selected ? linkedIds.has(n.id) : true;
                if (n.radial) {
                  const rot = n.flip ? n.deg + 180 : n.deg;
                  const offset = n.nodeR + 8;
                  const tx = n.flip ? -offset : offset;
                  return (
                    <g
                      key={`lbl-${n.id}`}
                      transform={`translate(${n.x}, ${n.y}) rotate(${rot})`}
                      onClick={() => setSelected(n)}
                      className="cursor-pointer"
                      opacity={isLinked ? 1 : 0.32}
                    >
                      <text
                        x={tx}
                        y={4}
                        textAnchor={n.flip ? 'end' : 'start'}
                        fontSize={isSel ? n.fontSize + 2.5 : n.fontSize}
                        fontWeight={isSel || n.type === 'crop' ? '800' : '600'}
                        fill={isSel ? '#065f46' : '#0f172a'}
                        stroke="#ffffff"
                        strokeWidth={4}
                        strokeLinejoin="round"
                        paintOrder="stroke fill"
                      >
                        {n.label}
                      </text>
                    </g>
                  );
                }

                return (
                  <text
                    key={`lbl-${n.id}`}
                    x={n.x}
                    y={n.y + n.nodeR + 15}
                    textAnchor="middle"
                    fontSize={isSel ? n.fontSize + 2 : n.fontSize}
                    fontWeight="800"
                    fill={isSel ? '#065f46' : '#0f172a'}
                    stroke="#ffffff"
                    strokeWidth={4.5}
                    strokeLinejoin="round"
                    paintOrder="stroke fill"
                    onClick={() => setSelected(n)}
                    className="cursor-pointer"
                    opacity={isLinked ? 1 : 0.35}
                  >
                    {n.label}
                  </text>
                );
              })}
            </svg>
          )}
        </Card>

        {/* Node Inspector */}
        <Card className="lg:col-span-4 p-5 space-y-4 lg:sticky lg:top-24">
          <h3 className="text-sm font-bold text-forest-950">Node Inspector</h3>
          {!selected ? (
            <p className="text-xs text-slate-500">Click any circle or label in the graph to inspect its relationships.</p>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <Badge tone="emerald">{NODE_COLORS[selected.type]?.label || selected.type}</Badge>
                {selected.type === 'crop' && (
                  <button
                    onClick={() => { setFilterCrop(selected.label); setCategory('All'); load(selected.label, 'All'); }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    <Crosshair className="h-3.5 w-3.5" /> Focus Crop
                  </button>
                )}
              </div>
              <h4 className="text-lg font-extrabold text-forest-950 leading-snug">{selected.label}</h4>
              {selected.meta && Object.entries(selected.meta).map(([k, v]) => (
                <p key={k} className="text-xs text-slate-600"><strong className="capitalize text-forest-900">{k.replace(/_/g, ' ')}:</strong> {String(v)}</p>
              ))}
              <div className="border-t border-forest-900/8 pt-3 space-y-1.5 max-h-[340px] overflow-y-auto">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Connected Links ({linkedEdges.length})</p>
                {linkedEdges.map((le, i) => {
                  const otherId = le.source === selected.id ? le.target : le.source;
                  const other = layout.nodes[otherId];
                  return other ? (
                    <button
                      key={i}
                      onClick={() => setSelected(other)}
                      className="block w-full rounded-lg bg-canvas-soft px-3 py-2 text-left text-xs hover:bg-emerald-50 transition leading-snug"
                    >
                      <span className="text-emerald-700 font-semibold">{le.relation.replace(/_/g, ' ')}</span>
                      {' → '}
                      <strong className="text-forest-950">{other.label}</strong>
                    </button>
                  ) : null;
                })}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
