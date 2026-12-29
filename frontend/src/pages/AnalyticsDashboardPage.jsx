import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { Activity, DollarSign, MapPin, Network, Radar, ShieldAlert, TrendingUp } from 'lucide-react';
import { api } from '../services/api';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ShimmerSkeleton } from '../components/motion/MotionPrimitives';

const PIE_COLORS = ['#059669', '#e11d48', '#d97706'];

export function AnalyticsDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.analyticsOverview().then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout title="Advanced Ecosystem Analytics" subtitle="Loading unified farm telemetry…">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{[1, 2, 3, 4].map((i) => <ShimmerSkeleton key={i} className="h-28 rounded-2xl" />)}</div>
      </DashboardLayout>
    );
  }

  const k = data?.kpis || {};
  const metrics = data?.ml_metrics;

  return (
    <DashboardLayout
      title="Advanced Analytics"
      subtitle="Unified view across crop health, Digital Twin fields, weather risk, ML yield predictions, multi-agent runs, and finances."
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Plant Analyses', value: k.total_analyses ?? 0, icon: Activity, tone: 'bg-emerald-50 text-emerald-700' },
          { label: 'Digital Twin Plots', value: k.digital_twin_fields ?? 0, sub: `Avg ${k.avg_field_health ?? 0}%`, icon: MapPin, tone: 'bg-forest-50 text-forest-800' },
          { label: 'Latest ML Yield', value: k.latest_predicted_yield != null ? `${k.latest_predicted_yield} t/ha` : '—', icon: TrendingUp, tone: 'bg-lime-100 text-lime-800' },
          { label: 'Net Farm Profit', value: `₹${(k.net_profit ?? 0).toLocaleString()}`, icon: DollarSign, tone: 'bg-amber-50 text-amber-800' },
          { label: 'Multi-Agent Runs', value: k.multi_agent_runs ?? 0, icon: Network, tone: 'bg-sky-50 text-sky-700' },
          { label: 'Aerial Scans', value: k.aerial_scans ?? 0, icon: Radar, tone: 'bg-cyan-50 text-cyan-800' },
          { label: 'Pending Tasks', value: k.upcoming_tasks ?? 0, icon: Activity, tone: 'bg-slate-100 text-slate-700' },
          { label: 'Weather Disease Risk', value: `${data?.weather_risk?.overall_risk_score ?? 0}%`, sub: data?.weather_risk?.overall_risk_level, icon: ShieldAlert, tone: 'bg-rose-50 text-rose-700' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} className="p-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-medium text-slate-500">{card.label}</p>
                <p className="mt-1 font-display text-2xl font-extrabold text-forest-950">{card.value}</p>
                {card.sub && <p className="text-[10px] text-emerald-700 font-semibold">{card.sub}</p>}
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.tone}`}><Icon className="h-5 w-5" /></div>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="text-sm font-bold text-forest-950 mb-3">Platform Health Distribution</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={(data?.health_distribution || []).filter((d) => d.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={3}
                  isAnimationActive={false}
                >
                  {(data?.health_distribution || []).filter((d) => d.value > 0).map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold text-forest-950 mb-3">Recent Predicted Yields (t/ha)</h3>
          {(!data?.yield_history?.length) ? (
            <p className="py-20 text-center text-xs text-slate-500">Run a yield forecast to populate this comparison chart.</p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.yield_history}>
                  <XAxis dataKey="crop" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="yield_t_ha" fill="#059669" radius={[6, 6, 0, 0]} name="Predicted (t/ha)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {metrics?.ready && (
        <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">Trained ML Model Evaluation</p>
            <p className="text-sm font-semibold text-forest-950">{metrics.model_type} · {metrics.n_samples} training records</p>
            <p className="text-xs text-slate-500">{metrics.provenance}</p>
          </div>
          <div className="flex gap-2">
            <Badge tone="forest">R² = {metrics.cv_metrics.r2}</Badge>
            <Badge tone="emerald">MAE = {metrics.cv_metrics.mae_t_ha} t/ha</Badge>
            <Badge tone="slate">RMSE = {metrics.cv_metrics.rmse_t_ha} t/ha</Badge>
          </div>
        </Card>
      )}
    </DashboardLayout>
  );
}
