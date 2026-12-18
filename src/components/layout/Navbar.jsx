import { ArrowUpRight, Shield, User, Globe, RotateCcw } from 'lucide-react';
import { useGym } from '../../context/GymContext';

export default function Navbar({ role, setRole }) {
  const { resetDemoData } = useGym();

  const roles = [
    { id: 'public', label: 'Public Site', icon: Globe },
    { id: 'member', label: 'Member App', icon: User },
    { id: 'admin', label: 'Admin Desk', icon: Shield },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-borderSubtle bg-obsidian/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => setRole('public')}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-rose-700 text-white shadow-lg shadow-red-600/30 transition-transform group-hover:scale-105">
            <ArrowUpRight className="h-5 w-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight text-white leading-none">
              Grit<span className="text-red-500">Ascend</span>
            </div>
            <div className="text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400 mt-0.5">
              Community Gym
            </div>
          </div>
        </button>

        {/* Live Role Switcher */}
        <div className="flex items-center gap-1 rounded-xl border border-borderSubtle bg-surface p-1">
          {roles.map(({ id, label, icon: Icon }) => {
            const active = role === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setRole(id)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-red-600 text-white shadow-md shadow-red-600/25'
                    : 'text-zinc-400 hover:bg-surfaceHover hover:text-zinc-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Reset Demo Data */}
        <button
          type="button"
          onClick={resetDemoData}
          title="Reset Demo Data"
          className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-borderSubtle bg-surface px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:border-red-500/40 hover:text-zinc-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo
        </button>
      </div>
    </header>
  );
}
