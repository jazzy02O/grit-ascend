import { useState, useEffect } from 'react';
import { Globe, User, Shield, LogOut, ArrowUpRight, Loader2 } from 'lucide-react';
import { GymProvider, useGym } from './context/GymContext';
import LandingPage from './pages/LandingPage';
import MemberDashboard from './pages/member/MemberDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import AuthModal from './components/AuthModal';

const VALID_VIEWS = ['public', 'member', 'admin'];

const parseHash = () => {
  const raw = window.location.hash.replace(/^#/, '');
  const [viewPart, tabPart] = raw.split('/');
  const view = VALID_VIEWS.includes(viewPart) ? viewPart : 'public';
  return { view, tab: tabPart || '' };
};

function AppShell() {
  const { session, isAuthenticated, isAdmin, authLoading, profile, signOut } = useGym();
  const [route, setRoute] = useState(parseHash);
  const [authModal, setAuthModal] = useState(null); // 'login' | 'signup' | null

  const view = route.view;

  const setView = (nextView, nextTab = '') => {
    const targetHash = nextTab ? `#${nextView}/${nextTab}` : `#${nextView}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute({ view: nextView, tab: nextTab });
  };

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openAuth = (mode) => setAuthModal(mode);

  const handleLogout = async () => {
    await signOut();
    setView('public');
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#050505] text-zinc-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-red-500" />
        <span className="font-mono text-xs uppercase tracking-widest">
          Loading GritAscend...
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#050505]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setView('public')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-600 shadow-lg shadow-red-600/20">
              <ArrowUpRight className="h-5 w-5 stroke-[2.5] text-white" />
            </div>
            <div>
              <div className="text-lg font-extrabold leading-none tracking-tight text-white">
                Grit<span className="text-red-500">Ascend</span>
              </div>
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.2em] text-zinc-500">
                Community Gym
              </div>
            </div>
          </button>

          {/* Navigation */}
          <nav className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#0D0D0F] p-1">
            <button
              type="button"
              onClick={() => setView('public')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                view === 'public'
                  ? 'bg-red-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Public Site</span>
            </button>

            {isAuthenticated && !isAdmin && (
              <button
                type="button"
                onClick={() => setView('member', 'overview')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                  view === 'member'
                    ? 'bg-red-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Member App</span>
              </button>
            )}

            {isAuthenticated && isAdmin && (
              <button
                type="button"
                onClick={() => setView('admin', 'analytics')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors ${
                  view === 'admin'
                    ? 'bg-red-600 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Shield className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Admin Desk</span>
              </button>
            )}
          </nav>

          {/* Right Auth Controls */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <span className="hidden font-mono text-xs text-zinc-400 md:inline">
                  {isAdmin ? 'ADMIN' : profile?.id}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#0D0D0F] px-3 py-1.5 text-xs font-bold text-zinc-300 hover:border-red-600 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Log Out</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuth('login')}
                  className="rounded-md border border-zinc-800 bg-[#0D0D0F] px-3.5 py-1.5 text-xs font-bold text-zinc-200 hover:border-zinc-600 hover:text-white"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => openAuth('signup')}
                  className="rounded-md bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-500"
                >
                  Join Now
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Active View */}
      <main>
        {view === 'member' && isAuthenticated ? (
          <MemberDashboard
            activeTab={route.tab || 'overview'}
            onTabChange={(nextTab) => setView('member', nextTab)}
          />
        ) : view === 'admin' && isAuthenticated && isAdmin ? (
          <AdminDashboard
            activeTab={route.tab || 'analytics'}
            onTabChange={(nextTab) => setView('admin', nextTab)}
          />
        ) : view === 'member' && session && !profile ? (
          <div className="flex min-h-[60vh] items-center justify-center text-zinc-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-red-500" />
            <span className="font-mono text-xs uppercase tracking-widest">
              Loading Member Pass...
            </span>
          </div>
        ) : (
          <LandingPage
            onNavigate={(next) => {
              if (!isAuthenticated && (next === 'member' || next === 'admin')) {
                openAuth('signup');
                return;
              }
              if (next === 'admin' && !isAdmin) return;
              setView(next, next === 'member' ? 'overview' : next === 'admin' ? 'analytics' : '');
            }}
          />
        )}
      </main>

      {authModal && (
        <AuthModal
          initialMode={authModal}
          onClose={() => setAuthModal(null)}
          onSuccess={() => setView('member', 'overview')}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <GymProvider>
      <AppShell />
    </GymProvider>
  );
}
