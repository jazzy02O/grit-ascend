import { useState } from 'react';
import { X, Mail, Lock, User, Phone, Loader2, ArrowRight } from 'lucide-react';
import { useGym } from '../context/GymContext';

const TIERS = [
  { id: 'Student', price: 'Rs. 1,500/mo' },
  { id: 'Standard', price: 'Rs. 2,500/mo' },
  { id: 'Family', price: 'Rs. 4,000/mo' },
];

export default function AuthModal({ initialMode = 'login', onClose, onSuccess }) {
  const { signIn, signUp } = useGym();
  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [tier, setTier] = useState('Student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);

    if (mode === 'login') {
      const { error: err } = await signIn({ email, password });
      setLoading(false);
      if (err) {
        setError(err.message);
        return;
      }
      onSuccess?.();
      onClose();
      return;
    }

    const { data, error: err } = await signUp({
      email,
      password,
      fullName,
      phone,
      tier,
    });
    setLoading(false);
    if (err) {
      setError(err.message);
      return;
    }

    // If email confirmation is turned ON in Supabase, session will be null until confirmed
    if (!data?.session) {
      setNotice('Account created! Check your email to confirm, then sign in.');
      setMode('login');
      return;
    }

    onSuccess?.();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-1 w-full bg-red-600" />

        {/* Header */}
        <div className="flex items-start justify-between border-b border-zinc-800 p-5">
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-red-500">
              GritAscend Account
            </div>
            <h2 className="font-display mt-1 text-3xl font-extrabold uppercase leading-none text-white">
              {mode === 'login' ? 'Sign In' : 'Join the Gym'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 hover:border-red-600 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 border-b border-zinc-800 bg-zinc-950 p-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded-md py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
              mode === 'login'
                ? 'bg-red-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
            }}
            className={`rounded-md py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
              mode === 'signup'
                ? 'bg-red-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="rounded-md border border-red-600/40 bg-red-600/10 p-3 text-xs text-red-300">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">
              {notice}
            </div>
          )}

          {mode === 'signup' && (
            <>
              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g., Bilal Ahmed"
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-zinc-600 focus:border-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full rounded-md border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-zinc-600 focus:border-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Membership Plan
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {TIERS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTier(t.id)}
                      className={`rounded-md border p-2 text-center transition-colors ${
                        tier === t.id
                          ? 'border-red-600 bg-red-600/15 text-white'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600'
                      }`}
                    >
                      <div className="text-xs font-bold">{t.id}</div>
                      <div className="font-mono text-[10px] text-zinc-400">{t.price}</div>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div>
            <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-zinc-600 focus:border-red-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-400">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-md border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder-zinc-600 focus:border-red-600 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-red-600 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-500 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                {mode === 'login' ? 'Sign In' : 'Create My Member Pass'}
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
