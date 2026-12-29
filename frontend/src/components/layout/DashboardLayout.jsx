import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calendar,
  Droplets,
  FlaskConical,
  GitFork,
  History,
  LayoutDashboard,
  MapPin,
  MessageSquareText,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Radar,
  ScanLine,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Sprout,
  TrendingUp,
  User,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/crop-doctor', label: 'Crop Doctor', icon: ScanLine },
  { to: '/multi-agent', label: 'Multi-Agent AI', icon: Network },
  { to: '/digital-twin', label: 'Digital Twin', icon: MapPin },
  { to: '/yield-prediction', label: 'Yield Forecast', icon: TrendingUp },
  { to: '/simulator', label: 'Simulator', icon: SlidersHorizontal },
  { to: '/disease-risk', label: 'Risk Radar', icon: ShieldAlert },
  { to: '/aerial-analysis', label: 'Drone / Sat', icon: Radar },
  { to: '/crop-calendar', label: 'Calendar', icon: Calendar },
  { to: '/financial-planning', label: 'Finance', icon: Wallet },
  { to: '/knowledge-graph', label: 'Knowledge Graph', icon: GitFork },
  { to: '/assistant', label: 'AI Assistant', icon: MessageSquareText },
  { to: '/history', label: 'History', icon: History },
  { to: '/crop-recommendation', label: 'Crop Plan', icon: Sprout },
  { to: '/fertilizer-recommendation', label: 'Fertilizer', icon: FlaskConical },
  { to: '/irrigation-planner', label: 'Irrigation', icon: Droplets },
  { to: '/knowledge-base', label: 'Library', icon: BookOpen },
  { to: '/profile', label: 'Profile', icon: User },
];

export function DashboardLayout({ title, subtitle, actions, children }) {
  const [collapsed, setCollapsed] = useState(false);
  const { isAdmin } = useAuth();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Mobile / Tablet Scrollable Workspace Nav */}
      <div className="lg:hidden mb-5 -mx-4 px-4 overflow-x-auto pb-2">
        <div className="inline-flex items-center gap-2 min-w-max">
          {ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                    isActive
                      ? 'bg-forest-900 text-lime-300 border-forest-900 shadow-xs'
                      : 'bg-white text-forest-900 border-forest-900/12 hover:bg-forest-50'
                  }`
                }
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </NavLink>
            );
          })}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  isActive
                    ? 'bg-lime-400 text-forest-950 border-lime-400'
                    : 'bg-forest-950 text-lime-300 border-forest-800'
                }`
              }
            >
              <Shield className="h-3.5 w-3.5" />
              Admin
            </NavLink>
          )}
        </div>
      </div>

      <div className="flex gap-6">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 rounded-2xl bg-forest-950 text-forest-100 p-3 shadow-elevated transition-all duration-300 sticky top-24 h-[calc(100vh-7rem)] ${
            collapsed ? 'w-[76px]' : 'w-[244px]'
          }`}
        >
          <div className="mb-3 flex items-center justify-between px-2 pt-1">
            {!collapsed && (
              <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-lime-300/90">
                <Activity className="h-3.5 w-3.5" />
                Workspace
              </span>
            )}
            <button
              onClick={() => setCollapsed((v) => !v)}
              className="rounded-lg p-1.5 text-forest-200/70 hover:bg-forest-800 hover:text-white transition"
              aria-label="Toggle sidebar"
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto">
            {ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-600/25 text-lime-300 border border-lime-400/25'
                        : 'text-forest-100/75 hover:bg-forest-800/80 hover:text-white border border-transparent'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </NavLink>
              );
            })}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `mt-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors border ${
                    isActive
                      ? 'bg-lime-400/20 text-lime-200 border-lime-400/35'
                      : 'text-lime-300/85 hover:bg-forest-800 border-forest-800'
                  }`
                }
              >
                <Shield className="h-4 w-4 shrink-0" />
                {!collapsed && <span>Admin Console</span>}
              </NavLink>
            )}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="min-w-0 flex-1 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-950">{title}</h1>
              {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
