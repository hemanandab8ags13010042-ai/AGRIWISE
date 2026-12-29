import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff, Leaf, Lock, Mail, User } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';
  const [mode, setMode] = useState(initialMode);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [showPw, setShowPw] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [regForm, setRegForm] = useState({ full_name: '', email: '', password: '', farm_name: '', location: '' });
  const [resetEmail, setResetEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetPreview, setResetPreview] = useState('');

  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/dashboard';
  const redirectedFromFeature = Boolean(location.state?.from && location.state.from !== '/dashboard');

  const switchMode = (m) => {
    setMode(m);
    setFormError('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setFormError('');
    setLoading(true);
    try {
      await login(loginForm.email, loginForm.password);
      toast.success('Welcome back to AgriWise AI!');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setFormError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setFormError('');
    setLoading(true);
    try {
      await register(regForm);
      toast.success('Account created! Welcome to AgriWise AI.');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setFormError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = async (e) => {
    e.preventDefault();
    setFormError('');
    setLoading(true);
    try {
      const res = await api.requestPasswordReset(resetEmail);
      setResetPreview(res.reset_token_preview || '');
      if (res.reset_token_preview) setResetToken(res.reset_token_preview);
      toast.info(res.message);
    } catch (err) {
      setFormError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetConfirm = async (e) => {
    e.preventDefault();
    setFormError('');
    setLoading(true);
    try {
      await api.confirmPasswordReset({ token: resetToken, new_password: newPassword });
      toast.success('Password reset! You can now log in.');
      switchMode('login');
      setResetPreview('');
    } catch (err) {
      setFormError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-72px)] bg-mesh-soft flex items-center justify-center px-4 py-12">
      <div className="grid w-full max-w-5xl gap-8 lg:grid-cols-12 items-stretch">
        {/* Visual Side */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between overflow-hidden rounded-3xl bg-forest-950 p-8 text-white relative shadow-elevated">
          <img src="/images/crop-doctor-leaf.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/75 to-forest-900/50" />
          <div className="relative flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/30 border border-lime-400/40 text-lime-300">
              <Leaf className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-extrabold">AgriWise AI</span>
          </div>
          <div className="relative space-y-4">
            <h2 className="font-display text-2xl font-extrabold leading-snug">
              Your private agronomic workspace across every season.
            </h2>
            <ul className="space-y-2 text-sm text-forest-100/85">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-lime-300" /> Save plant analyses &amp; reports</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-lime-300" /> Persistent chatbot conversation history</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-lime-300" /> Track crop recommendations &amp; soil trends</li>
            </ul>
          </div>
        </div>

        {/* Form Side */}
        <Card className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="mb-6 flex gap-2 rounded-xl bg-canvas-soft p-1">
            {[
              { id: 'login', label: 'Login' },
              { id: 'register', label: 'Create Account' },
              { id: 'reset', label: 'Reset Password' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => switchMode(t.id)}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                  mode === t.id ? 'bg-forest-900 text-white shadow-xs' : 'text-forest-900/70 hover:text-forest-950'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {redirectedFromFeature && !formError && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
              <Lock className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
              <span>Please log in or create an account to access AgriWise AI features. You&apos;ll be taken right back after signing in.</span>
            </div>
          )}

          {formError && (
            <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-forest-950">Welcome back</h1>
                <p className="text-sm text-slate-500">Sign in to access your farm dashboard and saved diagnoses.</p>
              </div>
              <Input
                label="Email Address"
                type="email"
                placeholder="farmer@example.com"
                value={loginForm.email}
                onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                required
              />
              <div className="relative">
                <Input
                  label="Password"
                  type={showPw ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-[33px] text-slate-400 hover:text-forest-900"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <Button type="submit" variant="emerald" size="lg" className="w-full" loading={loading}>
                <Lock className="h-4 w-4" />
                Sign In
              </Button>
              <p className="text-center text-xs text-slate-500 pt-1">
                New to AgriWise AI?{' '}
                <button type="button" onClick={() => switchMode('register')} className="font-semibold text-emerald-700 hover:underline">
                  Create a farmer account
                </button>
              </p>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-forest-950">Create your farmer account</h1>
                <p className="text-sm text-slate-500">Free access to private scan history, reports, and planning tools.</p>
              </div>
              <Input
                label="Full Name"
                placeholder="e.g., Arjun Verma"
                value={regForm.full_name}
                onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })}
                required
              />
              <Input
                label="Email Address"
                type="email"
                placeholder="you@example.com"
                value={regForm.email}
                onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                required
              />
              <div className="relative">
                <Input
                  label="Password (min 8 characters)"
                  type={showPw ? 'text' : 'password'}
                  minLength={8}
                  placeholder="Create a strong password"
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-[33px] text-slate-400 hover:text-forest-900"
                  aria-label="Toggle password visibility"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Input
                  label="Farm Name (Optional)"
                  placeholder="Green Acre Farms"
                  value={regForm.farm_name}
                  onChange={(e) => setRegForm({ ...regForm, farm_name: e.target.value })}
                />
                <Input
                  label="Location (Optional)"
                  placeholder="District / State"
                  value={regForm.location}
                  onChange={(e) => setRegForm({ ...regForm, location: e.target.value })}
                />
              </div>
              <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
                <User className="h-4 w-4" />
                Register &amp; Open Dashboard
              </Button>
            </form>
          )}

          {mode === 'reset' && (
            <div className="space-y-6">
              <form onSubmit={handleResetRequest} className="space-y-3">
                <div>
                  <h1 className="text-2xl font-extrabold text-forest-950">Reset password</h1>
                  <p className="text-sm text-slate-500">Request a one-time reset token for your account email.</p>
                </div>
                <Input label="Account Email" type="email" value={resetEmail} onChange={(e) => setResetEmail(e.target.value)} required />
                <Button type="submit" variant="secondary" loading={loading}>
                  <Mail className="h-4 w-4" />
                  Request Reset Token
                </Button>
              </form>
              {resetPreview && (
                <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 break-all">
                  <strong>Development token preview:</strong> {resetPreview}
                </p>
              )}
              <form onSubmit={handleResetConfirm} className="space-y-3 border-t border-forest-900/10 pt-5">
                <Input label="Reset Token" value={resetToken} onChange={(e) => setResetToken(e.target.value)} required />
                <Input label="New Password" type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                <Button type="submit" variant="emerald" loading={loading}>Confirm New Password</Button>
              </form>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
