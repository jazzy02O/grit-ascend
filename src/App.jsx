import { useState, useEffect } from 'react';
import { LogOut, ArrowUpRight, Loader2, UserCog } from 'lucide-react';
import { GymProvider, useGym } from './context/GymContext';
import LandingPage from './pages/LandingPage';
import MemberDashboard from './pages/member/MemberDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';
import AuthModal from './components/AuthModal';

const VALID_VIEWS = ['public', 'member', 'admin'];
const VALID_MEMBER_TABS = [
  'overview',
  'workouts',
  'nutrition',
  'pass',
  'quiz',
  'profile',
];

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

  const setView = (nextView, nextTab = '', replace = false) => {
    const targetHash = nextTab ? `#${nextView}/${nextTab}` : `#${nextView}`;
    if (window.location.hash !== targetHash) {
      if (replace) {
        window.history.replaceState(null, '', targetHash);
      } else {
        window.location.hash = targetHash;
      }
    }
    setRoute({ view: nextView, tab: nextTab });
  };

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Role-based route guard & automatic redirect after login / logout
  useEffect(() => {
    if (authLoading) return;
    if (session && !profile) return; // wait until profile/role loads

    if (!isAuthenticated) {
      if (route.view !== 'public') {
        setView('public', '', true);
      }
      return;
    }

    if (isAdmin) {
      if (route.view !== 'admin') {
        setView('admin', 'impact', true);
      }
    } else {
      if (route.view !== 'member') {
        setView('member', 'overview', true);
      }
    }
  }, [authLoading, session, profile, isAuthenticated, isAdmin, route.view]);

  const openAuth = (mode) => setAuthModal(mode);

  const handleLogout = async () => {
    await signOut();
    setView('public', '', true);
  };

  // Safe member tab fallback (prevents blank screen on invalid hash)
  const memberTab = VALID_MEMBER_TABS.includes(route.tab) ? route.tab : 'overview';
  const isProfileActive = !isAdmin && route.view === 'member' && memberTab === 'profile';

  // Wait for auth AND profile/role before rendering so it never flashes the wrong page
  if (authLoading || (session && !profile)) {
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
          <div className="flex items-center gap-2.5 text-left">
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
          </div>

          {/* Right Auth Controls */}
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                {isAdmin ? (
                  <span className="hidden font-mono text-xs text-zinc-400 md:inline">
                    ADMIN
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setView('member', 'profile')}
                    title="Open Profile & Settings"
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-xs transition-colors ${
                      isProfileActive
                        ? 'border-red-600 bg-red-600 text-white'
                        : 'border-zinc-800 bg-[#0D0D0F] text-zinc-300 hover:border-red-600 hover:text-white'
                    }`}
                  >
                    <UserCog
                      className={`h-3.5 w-3.5 ${
                        isProfileActive ? 'text-white' : 'text-red-500'
                      }`}
                    />
                    <span>{profile?.name ? profile.name.split(' ')[0] : profile?.id}</span>
                    <span
                      className={`hidden sm:inline ${
                        isProfileActive ? 'text-red-200' : 'text-zinc-600'
                      }`}
                    >
                      ·
                    </span>
                    <span
                      className={`hidden sm:inline ${
                        isProfileActive ? 'text-red-100' : 'text-zinc-400'
                      }`}
                    >
                      {profile?.id}
                    </span>
                  </button>
                )}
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
        {!isAuthenticated ? (
          <LandingPage
            onNavigate={(next) => {
              if (next === 'member' || next === 'admin') {
                openAuth(next === 'admin' ? 'login' : 'signup');
              }
            }}
          />
        ) : isAdmin ? (
          <AdminDashboard
            activeTab={route.tab || 'impact'}
            onTabChange={(nextTab) => setView('admin', nextTab)}
          />
        ) : (
          <MemberDashboard
            activeTab={memberTab}
            onTabChange={(nextTab) => setView('member', nextTab)}
          />
        )}
      </main>

      {authModal && (
        <AuthModal
          initialMode={authModal}
          onClose={() => setAuthModal(null)}
          onSuccess={() => setAuthModal(null)}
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
