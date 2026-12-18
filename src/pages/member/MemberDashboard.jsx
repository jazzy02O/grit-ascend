import { useState } from 'react';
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
import WorkoutPlans from './WorkoutPlans';
import BudgetNutrition from './BudgetNutrition';
import DigitalPass from './DigitalPass';
import OnboardingQuiz from './OnboardingQuiz';

export default function MemberDashboard({ activeTab = 'overview', onTabChange }) {  
  const { activeMember, equipment, workouts } = useGym();
  const tab = activeTab;
  const setTab = (nextTab) => onTabChange?.(nextTab);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState(null);

  const workingEq = equipment.filter((e) => e.status === 'working').length;
  const maintenanceEq = equipment.filter((e) => e.status === 'maintenance');
  const primaryWorkout = workouts[0];
  const doneExercises = primaryWorkout
    ? primaryWorkout.exercises.filter((e) => e.completed).length
    : 0;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'workouts', label: 'Workouts', icon: Dumbbell },
    { id: 'nutrition', label: 'Nutrition', icon: UtensilsCrossed },
    { id: 'pass', label: 'QR Pass', icon: QrCode },
    { id: 'quiz', label: 'Health Check', icon: Activity },
  ];

  const handleOpenRecommended = (workoutId) => {
    setSelectedWorkoutId(workoutId);
    setTab('workouts');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Tabs */}
      <div className="flex flex-col gap-5 border-b border-zinc-800 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-red-500">
            Member Workspace · {activeMember.id}
          </div>
          <h1 className="font-display mt-1 text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl leading-none">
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
                <div className="font-display mt-2 text-4xl font-extrabold text-white tabular-nums leading-none">
                  {activeMember.streak} Days
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Total Check-Ins
                </div>
                <div className="font-display mt-2 text-4xl font-extrabold text-white tabular-nums leading-none">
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
                <div className="font-display mt-2 text-4xl font-extrabold text-white tabular-nums leading-none">
                  {workingEq}/{equipment.length}
                </div>
              </div>
            </div>

            {/* Action Cards */}
            <div className="grid gap-5 lg:grid-cols-12">
              <div className="lg:col-span-7 overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F] p-6">
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-red-500">
                  Today&apos;s Focus
                </div>
                <h2 className="font-display mt-1 text-3xl font-extrabold uppercase text-white leading-none">
                  {primaryWorkout.title}
                </h2>
                <p className="mt-2 text-sm text-zinc-400">
                  {doneExercises} of {primaryWorkout.exercises.length} exercises checked off.
                  Keep the momentum steady — consistency beats intensity.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setTab('workouts')}
                    className="inline-flex items-center gap-2 rounded-md bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
                  >
                    Continue Workout
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('quiz')}
                    className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-950 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-zinc-200 hover:border-red-600"
                  >
                    Take 30s Health Check
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-lg border border-zinc-800 bg-[#0D0D0F] p-6">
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
          </div>
        )}

        {tab === 'workouts' && <WorkoutPlans initialWorkoutId={selectedWorkoutId} />}
        {tab === 'nutrition' && <BudgetNutrition />}
        {tab === 'pass' && <DigitalPass />}
        {tab === 'quiz' && <OnboardingQuiz onSelectPlan={handleOpenRecommended} />}
      </div>
    </div>
  );
}
