import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  BookOpen,
  Calendar,
  ChevronDown,
  Droplets,
  FlaskConical,
  GitFork,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  Network,
  Radar,
  ScanLine,
  SearchCheck,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Sprout,
  TrendingUp,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';

const VISION_ITEMS = [
  { label: 'AI Crop Doctor', path: '/crop-doctor', desc: 'XAI heatmap & treatment plan', icon: ScanLine },
  { label: 'Crop Identification', path: '/crop-identification', desc: '198+ global cultivated crops', icon: SearchCheck },
  { label: 'Disease Detection', path: '/disease-detection', desc: 'Lesion, pest & severity check', icon: ShieldAlert },
  { label: 'Multi-Agent AI', path: '/multi-agent', desc: '7 coordinated specialist agents', icon: Network },
];

const OPS_ITEMS = [
  { label: 'Farm Digital Twin', path: '/digital-twin', desc: 'Virtual plots & health tracking', icon: MapPin },
  { label: 'Smart Crop Calendar', path: '/crop-calendar', desc: 'Auto-scheduled reminders', icon: Calendar },
  { label: 'Financial Planning', path: '/financial-planning', desc: 'Cost, revenue & ROI ledger', icon: Wallet },
  { label: 'Aerial / Drone Map', path: '/aerial-analysis', desc: 'ExG / VARI / GLI vigor maps', icon: Radar },
];

const INTEL_ITEMS = [
  { label: 'Yield Prediction', path: '/yield-prediction', desc: 'ML forecast & p10–p90 band', icon: TrendingUp },
  { label: 'Farming Simulator', path: '/simulator', desc: 'What-if climate scenarios', icon: SlidersHorizontal },
  { label: 'Disease Risk Radar', path: '/disease-risk', desc: 'Live weather outbreak risk', icon: ShieldAlert },
  { label: 'Knowledge Graph', path: '/knowledge-graph', desc: 'Connected agronomy explorer', icon: GitFork },
  { label: 'Advanced Analytics', path: '/analytics', desc: 'Unified ecosystem KPIs', icon: BarChart3 },
];

const PLANNING_QUICK = [
  { label: 'Crop Recommendation', path: '/crop-recommendation', icon: Sprout },
  { label: 'Fertilizer Care', path: '/fertilizer-recommendation', icon: FlaskConical },
  { label: 'Irrigation Planner', path: '/irrigation-planner', icon: Droplets },
  { label: 'Knowledge Base', path: '/knowledge-base', icon: BookOpen },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [featuresOpen, setFeaturesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setFeaturesOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setFeaturesOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const allFeaturePaths = [...VISION_ITEMS, ...OPS_ITEMS, ...INTEL_ITEMS, ...PLANNING_QUICK].map((i) => i.path);
  const isFeatureRoute = allFeaturePaths.some((p) => location.pathname.startsWith(p));

  const NavItem = ({ to, end, children }) => (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `relative px-1 py-2 text-sm font-medium transition-colors ${
          isActive ? 'text-forest-950 font-semibold' : 'text-forest-900/72 hover:text-emerald-700'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {children}
          {isActive && (
            <motion.span
              layoutId="agriwise-nav-underline"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-emerald-600"
            />
          )}
        </>
      )}
    </NavLink>
  );

  const renderGroup = (title, color, items) => (
    <div className="space-y-1">
      <p className={`px-2.5 pb-1 text-[10px] font-bold uppercase tracking-widest ${color}`}>{title}</p>
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.path}
            to={item.path}
            className="flex items-start gap-2.5 rounded-xl px-2.5 py-2 hover:bg-forest-50 transition-colors group"
          >
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 group-hover:bg-forest-900 group-hover:text-lime-300 transition-colors">
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div>
              <p className="text-xs font-bold text-forest-950 leading-tight">{item.label}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
            </div>
          </Link>
        );
      })}
    </div>
  );

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-white/92 backdrop-blur-xl shadow-[0_8px_30px_-14px_rgba(13,43,31,0.16)] border-b border-forest-900/10'
          : 'bg-white/80 backdrop-blur-md border-b border-forest-900/6'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-agri-gradient text-lime-300 shadow-sm ring-1 ring-emerald-500/20 transition-transform duration-200 group-hover:scale-105">
            <Leaf className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-lg font-extrabold tracking-tight text-forest-950">
              AgriWise <span className="text-emerald-600">AI</span>
            </span>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-forest-700/65">Ecosystem</p>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-6" aria-label="Main navigation">
          <NavItem to="/" end>Home</NavItem>
          <NavItem to="/crop-doctor">Crop Doctor</NavItem>
          <NavItem to="/assistant">AI Assistant</NavItem>

          <div
            className="relative"
            onMouseEnter={() => setFeaturesOpen(true)}
            onMouseLeave={() => setFeaturesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setFeaturesOpen((v) => !v)}
              aria-expanded={featuresOpen}
              className={`relative flex items-center gap-1 px-1 py-2 text-sm font-medium transition-colors ${
                isFeatureRoute || featuresOpen ? 'text-forest-950 font-semibold' : 'text-forest-900/72 hover:text-emerald-700'
              }`}
            >
              Ecosystem
              <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${featuresOpen ? 'rotate-180' : ''}`} />
              {isFeatureRoute && !featuresOpen && (
                <motion.span layoutId="agriwise-nav-underline" className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-emerald-600" />
              )}
            </button>

            <AnimatePresence>
              {featuresOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute right-0 xl:left-1/2 xl:-translate-x-1/2 top-full w-[720px] max-w-[92vw] pt-3"
                >
                  <div className="rounded-2xl bg-white p-4 shadow-elevated border border-forest-900/10 space-y-3">
                    <div className="grid grid-cols-3 gap-3">
                      {renderGroup('Diagnostics & AI', 'text-emerald-700', VISION_ITEMS)}
                      <div className="border-l border-forest-900/8 pl-3">
                        {renderGroup('Farm Operations', 'text-amber-700', OPS_ITEMS)}
                      </div>
                      <div className="border-l border-forest-900/8 pl-3">
                        {renderGroup('Intelligence & Risk', 'text-sky-700', INTEL_ITEMS)}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-forest-900/8 pt-3 px-2">
                      {PLANNING_QUICK.map((q) => {
                        const Icon = q.icon;
                        return (
                          <Link key={q.path} to={q.path} className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest-800 hover:text-emerald-700">
                            <Icon className="h-3.5 w-3.5 text-emerald-600" />
                            {q.label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <NavItem to="/analytics">Analytics</NavItem>
          <NavItem to="/about">About</NavItem>
        </nav>

        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {isAuthenticated ? (
            <>
              <Link to="/dashboard"><Button variant="ghost" size="sm"><LayoutDashboard className="h-4 w-4" />Dashboard</Button></Link>
              {isAdmin && <Link to="/admin"><Button variant="secondary" size="sm"><Shield className="h-4 w-4 text-emerald-700" />Admin</Button></Link>}
              <Link to="/profile" className="flex items-center gap-2 rounded-full border border-forest-900/12 bg-white px-3 py-1.5 text-xs font-semibold text-forest-900 hover:bg-forest-50 transition shadow-xs">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100 text-emerald-800"><User className="h-3 w-3" /></span>
                {user?.full_name?.split(' ')[0]}
              </Link>
              <button onClick={handleLogout} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition" aria-label="Log out">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link to="/auth"><Button variant="ghost" size="sm">Login</Button></Link>
              <Link to="/auth?mode=register"><Button variant="primary" size="sm">Get Started</Button></Link>
            </>
          )}
        </div>

        <button onClick={() => setMobileOpen((v) => !v)} className="lg:hidden rounded-xl p-2 text-forest-900 hover:bg-forest-900/5 transition" aria-label="Toggle menu">
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="lg:hidden overflow-hidden border-t border-forest-900/10 bg-white shadow-lg">
            <div className="max-h-[calc(100vh-76px)] overflow-y-auto px-4 py-4 space-y-1">
              {[...VISION_ITEMS, ...OPS_ITEMS, ...INTEL_ITEMS, ...PLANNING_QUICK, { label: 'AI Assistant', path: '/assistant' }, { label: 'About', path: '/about' }, { label: 'Contact', path: '/contact' }].map((link) => (
                <Link key={link.path} to={link.path} className="block rounded-xl px-3 py-2 text-sm font-medium text-forest-900 hover:bg-forest-50">
                  {link.label}
                </Link>
              ))}
              <div className="mt-3 border-t border-forest-900/10 pt-3 flex flex-col gap-2">
                {isAuthenticated ? (
                  <>
                    <Link to="/dashboard"><Button className="w-full" variant="primary">Farmer Dashboard</Button></Link>
                    <Button className="w-full" variant="ghost" onClick={handleLogout}>Log Out</Button>
                  </>
                ) : (
                  <>
                    <Link to="/auth"><Button className="w-full" variant="secondary">Login</Button></Link>
                    <Link to="/auth?mode=register"><Button className="w-full" variant="primary">Get Started</Button></Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
