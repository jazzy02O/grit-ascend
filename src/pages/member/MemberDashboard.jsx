import { useCallback, useMemo, useState } from 'react';
import {
  Activity,
  Dumbbell,
  Flame,
  LayoutDashboard,
  QrCode,
  UtensilsCrossed,
  Wrench,
  ArrowRight,
} from 'lucide-react';
import { useGym } from '../../context/GymContext';
import { WORKOUT_LEVELS, getLevelDays } from '../../data/workoutPrograms';
import WorkoutPlans from './WorkoutPlans';
import BudgetNutrition from './BudgetNutrition';
import DigitalPass from './DigitalPass';
import OnboardingQuiz from './OnboardingQuiz';

function getAsianBmiLabel(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 23) return 'Healthy (South Asian)';
  if (bmi < 27.5) return 'Overweight (South Asian)';
  return 'Obese (South Asian)';
}

export default function MemberDashboard({ activeTab = 'overview', onTabChange }) {
  const {
    activeMember,
    equipment = [],
    workoutSessions = [],
    completedKeys = [],
    latestHealthCheckin,
  } = useGym();

  const tab = activeTab;
  const setTab = (nextTab) => onTabChange?.(nextTab);
  const [selectedLevelId, setSelectedLevelId] = useState(null);

  const workingEq = equipment.filter((e) => e.status === 'working').length;
  const maintenanceEq = equipment.filter((e) => e.status === 'maintenance');

  const completedDayIds = useMemo(
    () => new Set(workoutSessions.map((s) => s.workout_id)),
    [workoutSessions]
  );

  // Pick active 30-day level from Health Check, else latest logged workout, else beginner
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
            Member Workspace · {activeMember.id}
          </div>
          <h1 className="font-display mt-1 text-4xl font-extrabold uppercase leading-none tracking-tight text-white sm:text-5xl">
            Welcome back, {activeMember.name.split(' ')[0]}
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
            {/* KPI Row */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Current Streak
                  <Flame className="h-4 w-4 text-red-500" />
                </div>
                <div className="font-display mt-2 text-4xl font-extrabold leading-none tabular-nums text-white">
                  {activeMember.streak} Days
                </div>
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
                    activeMember.feeStatus === 'paid'
                      ? 'text-emerald-400'
                      : activeMember.feeStatus === 'due'
                      ? 'text-amber-400'
                      : 'text-red-500'
                  }`}
                >
                  {activeMember.feeStatus}
                </div>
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
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenRecommended(focusLevel.id)}
                    className="inline-flex items-center gap-2 rounded-md bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
                  >
                    Open {focusLevel.title} Plan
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
                  Open My QR Pass
                </button>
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
                      Run a quick health check to calculate calories, protein, BMI, and an auto-matched daily Pakistani menu saved to your account.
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
          />
        )}
        {tab === 'nutrition' && <BudgetNutrition />}
        {tab === 'pass' && <DigitalPass />}
        {tab === 'quiz' && (
          <OnboardingQuiz
            onSelectPlan={handleOpenRecommended}
            onOpenNutrition={() => setTab('nutrition')}
          />
        )}
      </div>
    </div>
  );
}
