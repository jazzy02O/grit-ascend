import { useCallback, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  Dumbbell,
  Flame,
  LayoutDashboard,
  Lock,
  QrCode,
  Users,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import { useGym } from '../../context/GymContext';
import { CROWD_SCHEDULE } from '../../data/seedData';
import { WORKOUT_LEVELS, getLevelDays } from '../../data/workoutPrograms';
import WorkoutPlans from './WorkoutPlans';
import BudgetNutrition from './BudgetNutrition';
import DigitalPass from './DigitalPass';
import OnboardingQuiz from './OnboardingQuiz';
import MemberProfile from './MemberProfile';

function getAsianBmiLabel(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 23) return 'Healthy (South Asian)';
  if (bmi < 27.5) return 'Overweight (South Asian)';
  return 'Obese (South Asian)';
}

function getConsistencyMessage({ streak, workoutSessions, nextDayNumber }) {
  const dayLabel = `Day ${String(nextDayNumber).padStart(2, '0')}`;
  if (!workoutSessions.length) {
    return `Whenever you're ready, start small with ${dayLabel} — zero pressure, steady pace.`;
  }

  const lastTimestamp = workoutSessions[0]?.completed_at
    ? new Date(workoutSessions[0].completed_at).getTime()
    : null;
  const daysSince =
    lastTimestamp != null
      ? Math.floor((Date.now() - lastTimestamp) / (1000 * 60 * 60 * 24))
      : 0;

  if (streak === 0) {
    return `Fresh start today — no pressure about the streak. Even a light session on ${dayLabel} counts as a win.`;
  }
  if (daysSince >= 2) {
    return `Missed a day or two? No problem — pick right back up on ${dayLabel}. Consistency beats perfection.`;
  }
  return `Steady momentum — ${dayLabel} is ready whenever you want to train next.`;
}

function getCrowdBarColor(status) {
  if (status === 'Quiet') return 'bg-emerald-500';
  if (status === 'Moderate') return 'bg-amber-400';
  return 'bg-red-500';
}

export default function MemberDashboard({ activeTab = 'overview', onTabChange }) {
  const {
    activeMember,
    access,
    equipment = [],
    workoutSessions = [],
    completedKeys = [],
    latestHealthCheckin,
  } = useGym();

  const tab = activeTab;
  const setTab = (nextTab) => onTabChange?.(nextTab);
  const [selectedLevelId, setSelectedLevelId] = useState(null);

  const feeStatus = (activeMember?.feeStatus || 'pending').toLowerCase();
  const tierLower = (activeMember?.tier || 'student').toLowerCase();
  const formattedFee = Number(activeMember?.monthlyFee || 0).toLocaleString();
  const isPending = access ? access.isPending : feeStatus === 'pending';
  const isDue = access ? access.isDue : feeStatus === 'due';
  const isOverdue = access ? access.isOverdue : feeStatus === 'overdue';

  const workingEq = equipment.filter((e) => e.status === 'working').length;
  const maintenanceEq = equipment.filter((e) => e.status === 'maintenance');

  const completedDayIds = useMemo(
    () => new Set(workoutSessions.map((s) => s.workout_id)),
    [workoutSessions]
  );

  const focusLevelId = useMemo(() => {
    if (
      latestHealthCheckin?.experience &&
      WORKOUT_LEVELS.some((l) => l.id === latestHealthCheckin.experience)
    ) {
      return latestHealthCheckin.experience;
    }
    const latestSessionId = workoutSessions[0]?.workout_id || '';
    const inferred = latestSessionId.split('-day-')[0];
    if (WORKOUT_LEVELS.some((l) => l.id === inferred)) return inferred;
    return 'beginner';
  }, [latestHealthCheckin?.experience, workoutSessions]);

  const focusLevel =
    WORKOUT_LEVELS.find((l) => l.id === focusLevelId) || WORKOUT_LEVELS[0];
  const focusDays = useMemo(() => getLevelDays(focusLevel.id), [focusLevel.id]);
  const completedFocusDays = focusDays.filter((d) => completedDayIds.has(d.id)).length;
  const nextFocusDay =
    focusDays.find((d) => !completedDayIds.has(d.id)) || focusDays[focusDays.length - 1];
  const nextDayCheckedCount =
    nextFocusDay && !nextFocusDay.isRestDay
      ? nextFocusDay.exercises.filter((ex) =>
          completedKeys.includes(`${nextFocusDay.id}:${ex.id}`)
        ).length
      : 0;

  const consistencyNote = useMemo(
    () =>
      getConsistencyMessage({
        streak: activeMember?.streak || 0,
        workoutSessions,
        nextDayNumber: nextFocusDay.dayNumber,
      }),
    [activeMember?.streak, workoutSessions, nextFocusDay.dayNumber]
  );

  const quietestSlot = useMemo(
    () =>
      CROWD_SCHEDULE.reduce(
        (min, cur) => (cur.occupancyPct < min.occupancyPct ? cur : min),
        CROWD_SCHEDULE[0]
      ),
    []
  );

  const busiestSlot = useMemo(
    () =>
      CROWD_SCHEDULE.reduce(
        (max, cur) => (cur.occupancyPct > max.occupancyPct ? cur : max),
        CROWD_SCHEDULE[0]
      ),
    []
  );

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'workouts', label: 'Workouts', icon: Dumbbell },
    { id: 'nutrition', label: 'Nutrition', icon: UtensilsCrossed },
    { id: 'pass', label: 'QR Pass', icon: QrCode },
    { id: 'quiz', label: 'Health Check', icon: Activity },
  ];

  const handleOpenRecommended = (levelId) => {
    setSelectedLevelId(levelId);
    setTab('workouts');
  };

  const handleConsumeInitialLevel = useCallback(() => {
    setSelectedLevelId(null);
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Tabs */}
      <div className="flex flex-col gap-5 border-b border-zinc-800 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-red-500">
            Member Workspace · {activeMember?.id}
          </div>
          <h1 className="font-display mt-1 text-4xl font-extrabold uppercase leading-none tracking-tight text-white sm:text-5xl">
            Welcome back, {(activeMember?.name || 'Member').split(' ')[0]}
          </h1>
        </div>

        <nav className="flex flex-wrap gap-1.5">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? 'border-red-600 bg-red-600 text-white'
                    : 'border-zinc-800 bg-[#0D0D0F] text-zinc-400 hover:border-zinc-600 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {tab === 'overview' && (
          <div className="space-y-6">
            {/* Membership State Notice */}
            {isPending && (
              <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-zinc-700 bg-zinc-950 p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="flex items-start gap-3">
                  <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  <div className="text-xs leading-relaxed text-zinc-300">
                    <div className="font-bold uppercase tracking-wider text-white">
                      Account Pending Activation · {activeMember.tier} Pass (Rs. {formattedFee}/mo)
                    </div>
                    <p className="mt-1">
                      You can browse <strong>Overview</strong>, all <strong>16 meals</strong>, the{' '}
                      <strong>Health Check calculator</strong>, and try{' '}
                      <strong>Beginner Days 1–3</strong> now. Pay at the front desk to unlock your
                      scannable <strong>QR Pass</strong>, full 30-day workout plans, and saved
                      history.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('pass')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-md bg-red-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
                >
                  Activation Instructions
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {isDue && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-700/60 bg-amber-950/25 px-4 py-3 text-xs text-amber-200">
                <span className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                  <span>
                    Renewal due by <strong className="font-mono">{activeMember.dueDate}</strong>{' '}
                    (Rs. {formattedFee}). Your QR pass stays active until then.
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setTab('pass')}
                  className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300 underline hover:text-white"
                >
                  View Pass
                </button>
              </div>
            )}

            {isOverdue && (
              <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-red-700/60 bg-red-950/25 p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
                  <div className="text-xs leading-relaxed text-red-100">
                    <div className="font-bold uppercase tracking-wider text-white">
                      Membership Overdue — QR Pass Paused
                    </div>
                    <p className="mt-1 text-zinc-300">
                      Renew Rs. {formattedFee} at the front desk to reactivate gym check-ins and
                      Days 4–30 workouts. Your past workout logs and health history remain safe.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('pass')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-md border border-red-600/60 bg-zinc-950 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-600"
                >
                  Renewal Details
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {/* KPI Row */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Current Streak
                  <Flame className="h-4 w-4 text-red-500" />
                </div>
                <div className="font-display mt-2 text-4xl font-extrabold leading-none tabular-nums text-white">
                  {activeMember.streak > 0 ? `${activeMember.streak} Days` : 'Fresh Start'}
                </div>
                {activeMember.streak === 0 && (
                  <p className="mt-1.5 text-[11px] text-zinc-400">
                    Pick up on Day {nextFocusDay.dayNumber} whenever you&apos;re ready.
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Total Check-Ins
                </div>
                <div className="font-display mt-2 text-4xl font-extrabold leading-none tabular-nums text-white">
                  {activeMember.totalVisits}
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Membership
                </div>
                <div
                  className={`font-display mt-2 text-4xl font-extrabold uppercase leading-none ${
                    feeStatus === 'paid'
                      ? 'text-emerald-400'
                      : feeStatus === 'due'
                      ? 'text-amber-400'
                      : feeStatus === 'pending'
                      ? 'text-zinc-200'
                      : 'text-red-500'
                  }`}
                >
                  {feeStatus}
                </div>
                <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  {activeMember.tier} Pass · Rs. {formattedFee}/mo
                </p>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Equipment Ready
                </div>
                <div className="font-display mt-2 text-4xl font-extrabold leading-none tabular-nums text-white">
                  {workingEq}/{equipment.length}
                </div>
              </div>
            </div>

            {/* Action Cards */}
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F] p-6 lg:col-span-7">
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-red-500">
                  Active 30-Day Program · {completedFocusDays}/30 Days Done
                </div>
                <h2 className="font-display mt-1 text-3xl font-extrabold uppercase leading-none text-white">
                  {focusLevel.title} — Day {nextFocusDay.dayNumber}
                </h2>
                <p className="mt-2 text-sm text-zinc-400">
                  {nextFocusDay.isRestDay ? (
                    <>Next up: Rest &amp; Active Recovery (~{nextFocusDay.durationMin} min).</>
                  ) : (
                    <>
                      Next up: <strong className="text-zinc-200">{nextFocusDay.title}</strong> (
                      {nextDayCheckedCount}/{nextFocusDay.exercises.length} exercises checked off).
                    </>
                  )}
                </p>

                <div className="mt-4 rounded-md border border-zinc-800/90 bg-zinc-950/70 px-3.5 py-2.5 text-xs text-zinc-300">
                  {consistencyNote}
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenRecommended(
                        access?.canAccessAllWorkouts ? focusLevel.id : 'beginner'
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-md bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
                  >
                    {access?.canAccessAllWorkouts
                      ? `Open ${focusLevel.title} Plan`
                      : 'Try Beginner Days 1–3'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('quiz')}
                    className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-950 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-200 hover:border-red-600"
                  >
                    {latestHealthCheckin ? 'View Health Check' : 'Take 30s Health Check'}
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-6 lg:col-span-5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-300">
                  <Wrench className="h-4 w-4 text-red-500" />
                  Live Equipment Notice
                </div>
                {maintenanceEq.length === 0 ? (
                  <p className="mt-3 text-sm text-zinc-400">
                    All machines and free weights are currently working and ready.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2.5">
                    {maintenanceEq.map((eq) => (
                      <li
                        key={eq.id}
                        className="rounded-md border border-red-600/30 bg-red-600/10 p-3 text-xs"
                      >
                        <div className="font-bold text-white">{eq.name}</div>
                        <div className="mt-0.5 text-zinc-400">
                          Under maintenance — {eq.note}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => setTab('pass')}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md border border-zinc-700 bg-zinc-950 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:border-red-600"
                >
                  <QrCode className="h-4 w-4 text-red-500" />
                  {access?.canUseQr ? 'Open My QR Pass' : 'View Activation Pass'}
                </button>
              </div>
            </div>

            {/* Comfort & Best Times to Visit */}
            <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-4">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-red-500">
                    <Users className="h-3.5 w-3.5" />
                    Comfort &amp; Typical Crowd Schedule
                  </div>
                  <h3 className="font-display mt-1 text-2xl font-bold uppercase leading-none text-white">
                    Best Times for a Calm Session
                  </h3>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    Typical floor pattern — quietest around{' '}
                    <strong className="text-emerald-400">
                      {quietestSlot.hour} ({quietestSlot.occupancyPct}% {quietestSlot.status})
                    </strong>
                    , busiest near{' '}
                    <strong className="text-red-400">
                      {busiestSlot.hour} ({busiestSlot.occupancyPct}% {busiestSlot.status})
                    </strong>
                    .
                    {tierLower === 'student' && (
                      <span className="ml-1 text-amber-300">
                        Student Pass covers Morning &amp; off-peak slots.
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 font-mono text-[10px] uppercase tracking-wider">
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-zinc-300">
                    <Clock className="h-3 w-3 text-emerald-400" />
                    Morning: 6 AM – 10 AM
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-pink-900/60 bg-pink-950/20 px-2.5 py-1 text-pink-200">
                    <Clock className="h-3 w-3 text-pink-400" />
                    Ladies: 10 AM – 2 PM
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-zinc-300">
                    <Clock className="h-3 w-3 text-amber-400" />
                    Evening: 4 PM – 11 PM
                  </span>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
                {CROWD_SCHEDULE.map((item) => (
                  <div
                    key={item.hour}
                    className="flex flex-col items-center rounded-md border border-zinc-800/80 bg-zinc-950 px-2 py-2.5 text-center"
                  >
                    <div className="font-mono text-[10px] font-bold text-white">{item.hour}</div>
                    <div className="text-[9px] uppercase tracking-wide text-zinc-500">
                      {item.slot}
                    </div>
                    <div className="mt-2 flex h-12 w-3 items-end overflow-hidden rounded-full bg-zinc-900">
                      <div
                        className={`w-full rounded-full transition-all ${getCrowdBarColor(item.status)}`}
                        style={{ height: `${item.occupancyPct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 font-mono text-[10px] font-bold tabular-nums text-zinc-300">
                      {item.occupancyPct}%
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Health Snapshot Strip */}
            <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-widest text-red-500">
                    <Activity className="h-3.5 w-3.5" />
                    Latest Health Check Snapshot
                  </div>
                  {latestHealthCheckin ? (
                    <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
                      <div>
                        <div className="font-mono text-[10px] uppercase text-zinc-500">Goal</div>
                        <div className="text-sm font-bold text-white">
                          {latestHealthCheckin.goal}
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] uppercase text-zinc-500">BMI</div>
                        <div className="font-mono text-sm font-bold text-white">
                          {Number(latestHealthCheckin.bmi).toFixed(1)}{' '}
                          <span className="font-sans text-[11px] font-normal text-zinc-400">
                            · {getAsianBmiLabel(Number(latestHealthCheckin.bmi))}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] uppercase text-zinc-500">
                          Daily Target
                        </div>
                        <div className="font-mono text-sm font-bold text-red-500">
                          {Number(latestHealthCheckin.target_calories).toLocaleString()} kcal
                        </div>
                      </div>
                      <div>
                        <div className="font-mono text-[10px] uppercase text-zinc-500">Protein</div>
                        <div className="font-mono text-sm font-bold text-white">
                          {latestHealthCheckin.protein_min_g}–{latestHealthCheckin.protein_max_g}g
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-zinc-400">
                      Run a quick health check to get plain-English daily food targets and an auto-matched local menu.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setTab('quiz')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-md border border-zinc-700 bg-zinc-950 px-4 py-2 text-xs font-bold uppercase tracking-wider text-zinc-200 hover:border-red-600 hover:text-white"
                >
                  {latestHealthCheckin ? 'View Full Plan & History' : 'Start Health Check'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'workouts' && (
          <WorkoutPlans
            initialLevelId={selectedLevelId}
            onConsumeInitialLevel={handleConsumeInitialLevel}
            onOpenPass={() => setTab('pass')}
          />
        )}
        {tab === 'nutrition' && <BudgetNutrition />}
        {tab === 'pass' && <DigitalPass onOpenProfile={() => setTab('profile')} />}
        {tab === 'quiz' && (
          <OnboardingQuiz
            onSelectPlan={handleOpenRecommended}
            onOpenNutrition={() => setTab('nutrition')}
            onOpenPass={() => setTab('pass')}
          />
        )}
        {tab === 'profile' && <MemberProfile onOpenPass={() => setTab('pass')} />}
      </div>
    </div>
  );
}
