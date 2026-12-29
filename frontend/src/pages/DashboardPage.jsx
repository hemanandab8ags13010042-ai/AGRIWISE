import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Droplets,
  FlaskConical,
  MessageSquareText,
  PieChart as PieIcon,
  ScanLine,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { api } from '../services/api';
import { resolveAssetUrl } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ErrorState } from '../components/ui/ErrorState';
import { ShimmerSkeleton } from '../components/motion/MotionPrimitives';

const PIE_COLORS = ['#059669', '#e11d48', '#d97706'];
const TOOLTIP_STYLE = {
  borderRadius: '12px',
  border: '1px solid rgba(13, 43, 31, 0.1)',
  boxShadow: '0 12px 30px -10px rgba(13, 43, 31, 0.16)',
  fontSize: '12px',
};

const QUICK_ACTIONS = [
  { to: '/crop-doctor', label: 'Scan Plant Leaf', desc: 'Upload or use camera', icon: ScanLine, tone: 'bg-emerald-600 text-white' },
  { to: '/crop-recommendation', label: 'Match Crops', desc: 'NPK, pH & climate fit', icon: Sprout, tone: 'bg-forest-900 text-lime-300' },
  { to: '/fertilizer-recommendation', label: 'Check Soil Care', desc: 'Deficiency & organic plan', icon: FlaskConical, tone: 'bg-amber-100 text-amber-800' },
  { to: '/irrigation-planner', label: 'Plan Irrigation', desc: '7-day watering cadence', icon: Droplets, tone: 'bg-sky-100 text-sky-800' },
];

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api.dashboardSummary()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const m = data?.metrics || {};

  return (
    <DashboardLayout
      title={`Welcome, ${user?.full_name?.split(' ')[0] || 'Grower'}`}
      subtitle={user?.farm_name ? `${user.farm_name} · ${user.location || 'Connected Workspace'}` : 'Live snapshot of your plant analyses, saved reports, and recommendations.'}
      actions={
        <>
          <Link to="/crop-doctor"><Button variant="emerald" size="sm"><ScanLine className="h-4 w-4" />New Scan</Button></Link>
          <Link to="/assistant"><Button variant="secondary" size="sm"><MessageSquareText className="h-4 w-4" />Ask Assistant</Button></Link>
        </>
      }
    >
      {/* Quick Action Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_ACTIONS.map((qa) => {
          const Icon = qa.icon;
          return (
            <Link key={qa.to} to={qa.to} className="group">
              <Card hover className="p-4 flex items-center gap-3.5 h-full">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${qa.tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-forest-950">{qa.label}</p>
                  <p className="text-[11px] text-slate-500">{qa.desc}</p>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => <ShimmerSkeleton key={i} className="h-28 rounded-2xl" />)}
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            {[1, 2, 3].map((i) => <ShimmerSkeleton key={i} className="h-64 rounded-2xl" />)}
          </div>
        </div>
      ) : error ? (
        <ErrorState title="Could not load dashboard summary" message={error} onRetry={load} />
      ) : (
        <>
          {/* KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Total Analyses', value: m.total_analyses ?? 0, icon: Activity, tone: 'bg-forest-50 text-forest-800' },
              { label: 'Healthy Identified', value: m.healthy_plants ?? 0, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-700' },
              { label: 'Potential Diseases', value: m.potential_diseases ?? 0, icon: AlertTriangle, tone: 'bg-rose-50 text-rose-700' },
              { label: 'Saved Reports', value: m.saved_reports_count ?? 0, icon: BookmarkCheck, tone: 'bg-lime-100 text-lime-800' },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <Card key={kpi.label} className="p-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                    <p className="mt-1 font-display text-3xl font-extrabold text-forest-950">{kpi.value}</p>
                  </div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${kpi.tone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Charts */}
          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-4 p-5 flex flex-col">
              <h3 className="text-sm font-bold text-forest-950 mb-3">Health Distribution</h3>
              {(m.total_analyses || 0) === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 text-center space-y-2.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <PieIcon className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold text-forest-950">No scans recorded yet</p>
                  <p className="text-[11px] text-slate-500 max-w-[200px]">Upload a leaf image to visualize healthy vs. flagged foliage.</p>
                  <Link to="/crop-doctor" className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1">
                    Scan first leaf <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={data.health_distribution} dataKey="value" nameKey="name" innerRadius={46} outerRadius={72} paddingAngle={3}>
                        {data.health_distribution.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-4 p-5 flex flex-col">
              <h3 className="text-sm font-bold text-forest-950 mb-3">Analyses by Crop</h3>
              {(!data?.crop_breakdown?.length) ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 text-center space-y-2.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-100 text-lime-800">
                    <Sprout className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold text-forest-950">Awaiting crop data</p>
                  <p className="text-[11px] text-slate-500 max-w-[200px]">Breakdowns appear once you save or run plant analyses.</p>
                  <Link to="/crop-recommendation" className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1">
                    Try Crop Recommender <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.crop_breakdown}>
                      <XAxis dataKey="crop" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="count" fill="#059669" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card className="lg:col-span-4 p-5 flex flex-col">
              <h3 className="text-sm font-bold text-forest-950 mb-3">Activity Trend</h3>
              {(!data?.analysis_trend?.length) ? (
                <div className="flex-1 flex flex-col items-center justify-center py-10 text-center space-y-2.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold text-forest-950">Timeline starts today</p>
                  <p className="text-[11px] text-slate-500 max-w-[200px]">Track daily scouting activity across your growing season.</p>
                  <Link to="/knowledge-base" className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1">
                    Browse Knowledge Base <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.analysis_trend}>
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Area type="monotone" dataKey="analyses" stroke="#059669" fill="#d1fae5" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          {/* Recent Lists */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-forest-950">Recent Diagnoses</h3>
                <Link to="/history" className="text-xs font-semibold text-emerald-700 hover:underline">View all →</Link>
              </div>
              {(!data?.recent_analyses?.length) ? (
                <div className="rounded-xl bg-canvas-soft p-6 text-center space-y-2">
                  <p className="text-xs text-slate-600">No plant analyses recorded yet. Upload your first photo in AI Crop Doctor.</p>
                  <Link to="/crop-doctor"><Button variant="secondary" size="sm">Open Crop Doctor</Button></Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.recent_analyses.map((a) => (
                    <div key={a.id} className="flex items-center gap-3 rounded-xl bg-canvas-soft p-3">
                      <img src={resolveAssetUrl(a.image_url)} alt="" className="h-12 w-12 rounded-lg object-cover border border-forest-900/10" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-forest-950">{a.predicted_crop}</p>
                        <p className="truncate text-xs text-slate-500">{a.predicted_disease}</p>
                      </div>
                      <Badge tone={a.model_status === 'model_not_configured' ? 'amber' : 'emerald'}>
                        {a.confidence_score != null ? `${(a.confidence_score * 100).toFixed(0)}%` : 'Preprocessed'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-forest-950">Saved Reports &amp; Crop Plans</h3>
                <Link to="/crop-recommendation" className="text-xs font-semibold text-emerald-700 hover:underline">New crop plan →</Link>
              </div>
              {(!data?.saved_reports?.length && !data?.recent_crop_recommendations?.length) ? (
                <div className="rounded-xl bg-canvas-soft p-6 text-center space-y-2">
                  <p className="text-xs text-slate-600">Save a diagnosis report or generate a crop recommendation to see it here.</p>
                  <Link to="/crop-recommendation"><Button variant="secondary" size="sm">Run Crop Recommendation</Button></Link>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {(data?.saved_reports || []).slice(0, 3).map((r) => (
                    <div key={`r-${r.id}`} className="rounded-xl bg-emerald-50/60 border border-emerald-200 px-3.5 py-2.5 text-sm">
                      <p className="font-bold text-forest-950">{r.title}</p>
                      <p className="text-xs text-slate-600">{r.farmer_notes || 'Saved analysis report'}</p>
                    </div>
                  ))}
                  {(data?.recent_crop_recommendations || []).slice(0, 3).map((cr) => (
                    <div key={`c-${cr.id}`} className="flex items-center justify-between rounded-xl bg-canvas-soft px-3.5 py-2.5 text-xs">
                      <span className="flex items-center gap-2 font-semibold text-forest-950">
                        <Sprout className="h-4 w-4 text-emerald-600" />
                        Top match: {cr.top_crop} ({cr.season})
                      </span>
                      <Badge tone="lime">{cr.top_score}%</Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <Card className="p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-forest-950">Recent Assistant Conversations</h3>
              <Link to="/assistant" className="text-xs font-semibold text-emerald-700 hover:underline">Open chat →</Link>
            </div>
            {(!data?.recent_conversations?.length) ? (
              <p className="text-xs text-slate-500">No logged conversations yet. Ask AgriWise Assistant about symptoms, soil pH, or watering.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {data.recent_conversations.map((c, idx) => (
                  <Link key={`${c.session_id}-${idx}`} to="/assistant" className="rounded-xl bg-canvas-soft p-3 text-xs hover:bg-emerald-50 transition border border-transparent hover:border-emerald-200">
                    <p className="font-medium text-forest-950 line-clamp-2">“{c.snippet}”</p>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </DashboardLayout>
  );
}
