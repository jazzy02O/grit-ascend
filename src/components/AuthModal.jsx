import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LogIn,
  UserPlus,
  X,
} from 'lucide-react';
import { calculateAge, TIER_OPTIONS, useGym } from '../context/GymContext';

const todayMax = () => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 13);
  return d.toISOString().slice(0, 10);
};

export default function AuthModal({ initialMode = 'login', onClose, onSuccess }) {
  const { signIn, signUp } = useGym();

  const [mode, setMode] = useState(initialMode === 'signup' ? 'signup' : 'login');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [tier, setTier] = useState('Student');
  const [gender, setGender] = useState('');
  const [dob, setDob] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setMode(initialMode === 'signup' ? 'signup' : 'login');
    setError('');
    setSuccess('');
  }, [initialMode]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const computedAge = useMemo(() => calculateAge(dob), [dob]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }

    if (mode === 'login') {
      if (!password) {
        setError('Enter your password.');
        return;
      }
      setLoading(true);
      const res = await signIn({ email: cleanEmail, password });
      setLoading(false);

      if (res?.error) {
        setError(res.error.message || 'Sign in failed. Check your credentials.');
        return;
      }
      onSuccess?.();
      return;
    }

    // Signup validation
    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirmation do not match.');
      return;
    }
    if (dob) {
      const age = calculateAge(dob);
      if (age == null || age < 13 || age > 100) {
        setError('Enter a valid date of birth (age 13–100).');
        return;
      }
    }

    setLoading(true);
    const res = await signUp({
      email: cleanEmail,
      password,
      fullName: cleanName,
      phone: phone.trim(),
      tier,
      gender,
      dob,
    });
    setLoading(false);

    if (res?.error) {
      setError(res.error.message || 'Could not create account.');
      return;
    }

    if (!res?.data?.session) {
      setSuccess(
        'Account created! Check your email to verify your address, then sign in here.'
      );
      setPassword('');
      setConfirmPassword('');
      setMode('login');
      return;
    }

    onSuccess?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-zinc-800 bg-[#0D0D0F] shadow-2xl shadow-black">
        <div className="h-1 w-full bg-red-600" />

        <div className="p-6 sm:p-7">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-red-500">
                GritAscend Account
              </div>
              <h2 className="font-display mt-1 text-3xl font-extrabold uppercase leading-none text-white">
                {mode === 'signup' ? 'Join GritAscend' : 'Welcome Back'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-md border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Mode Toggle */}
          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-sm py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                mode === 'login'
                  ? 'bg-red-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-sm py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                mode === 'signup'
                  ? 'bg-red-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Create Account
            </button>
          </div>

          {/* Banners */}
          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-red-700/60 bg-red-950/30 px-3.5 py-2.5 text-xs text-red-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-emerald-700/60 bg-emerald-950/30 px-3.5 py-2.5 text-xs text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>{success}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'signup' && (
              <>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Full Name
                    </label>
                    <input
                      type="text"
                      placeholder="Your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-red-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      placeholder="0300-1234567"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm text-white placeholder:text-zinc-600 focus:border-red-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                      Gender <span className="font-normal text-zinc-500">· Optional</span>
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                    >
                      <option value="">Not specified</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="prefer_not_to_say">Prefer not to say</option>
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                        Date of Birth <span className="font-normal text-zinc-500">· Optional</span>
                      </label>
                      {computedAge != null && (
                        <span className="font-mono text-[10px] font-bold uppercase text-emerald-400">
                          {computedAge} yrs
                        </span>
                      )}
                    </div>
                    <input
                      type="date"
                      min="1920-01-01"
                      max={todayMax()}
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm text-white focus:border-red-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Membership Pass
                  </label>
                  <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                    {TIER_OPTIONS.map((option) => {
                      const active = tier === option.label;
                      return (
                        <button
                          key={option.key}
                          type="button"
                          onClick={() => setTier(option.label)}
                          className={`rounded-md border p-2.5 text-left transition-colors ${
                            active
                              ? 'border-red-600 bg-red-600/15'
                              : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'
                          }`}
                        >
                          <div className="text-xs font-bold uppercase text-white">
                            {option.label}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] font-bold text-red-500">
                            Rs. {option.fee.toLocaleString()}/mo
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[10px] text-zinc-500">
                    Payment is collected at the front desk. You can switch your pass before activation from your Profile tab.
                  </p>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                Email Address
              </label>
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-red-600 focus:outline-none"
              />
            </div>

            <div className={mode === 'signup' ? 'grid gap-3.5 sm:grid-cols-2' : ''}>
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    {mode === 'signup' ? 'Password (min 8)' : 'Password'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-zinc-400 hover:text-white"
                  >
                    {showPassword ? (
                      <>
                        <EyeOff className="h-3 w-3" /> Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" /> Show
                      </>
                    )}
                  </button>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  minLength={mode === 'signup' ? 8 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-red-600 focus:outline-none"
                />
              </div>

              {mode === 'signup' && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Confirm Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    autoComplete="new-password"
                    className="mt-1.5 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-red-600 focus:outline-none"
                  />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md bg-red-600 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-500 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  {mode === 'signup' ? 'Create My Member Account' : 'Sign In'}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
