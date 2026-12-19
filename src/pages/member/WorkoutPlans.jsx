import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Dumbbell,
  Eye,
  Flame,
  History,
  Info,
  Loader2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { useGym } from '../../context/GymContext';
import { WORKOUT_LEVELS, getLevelDays } from '../../data/workoutPrograms';

const FREE_DB_BASE =
  'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises';

const LEVEL_ICONS = {
  beginner: Shield,
  intermediate: Flame,
  professional: Zap,
};

const LEVEL_STYLES = {
  beginner: {
    badge: 'border-emerald-800/70 bg-emerald-950/40 text-emerald-400',
    hover: 'hover:border-emerald-600/70',
    bar: 'bg-emerald-500',
    iconBox: 'border-emerald-700/40 bg-emerald-950/40 text-emerald-400',
  },
  intermediate: {
    badge: 'border-amber-800/70 bg-amber-950/40 text-amber-400',
    hover: 'hover:border-amber-600/70',
    bar: 'bg-amber-500',
    iconBox: 'border-amber-700/40 bg-amber-950/40 text-amber-400',
  },
  professional: {
    badge: 'border-red-800/70 bg-red-950/40 text-red-400',
    hover: 'hover:border-red-600/70',
    bar: 'bg-red-600',
    iconBox: 'border-red-700/40 bg-red-950/40 text-red-500',
  },
};

const getExerciseMedia = (exercise) => {
  if (!exercise?.mediaFolder) {
    return { localGif: null, frames: [], label: exercise?.name || 'Exercise' };
  }

  return {
    localGif: `/exercises/${exercise.mediaFolder.toLowerCase()}.gif`,
    frames: [
      `${FREE_DB_BASE}/${exercise.mediaFolder}/0.jpg`,
      `${FREE_DB_BASE}/${exercise.mediaFolder}/1.jpg`,
    ],
    label: exercise.name,
  };
};

function ExerciseVisual({
  media,
  alt,
  className = 'h-full w-full object-cover',
  playing = true,
}) {
  const [useLocalGif, setUseLocalGif] = useState(Boolean(media.localGif));
  const [frameIndex, setFrameIndex] = useState(0);
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    setUseLocalGif(Boolean(media.localGif));
    setFrameIndex(0);
    setPhotoFailed(false);
  }, [media.localGif, alt]);

  useEffect(() => {
    if (useLocalGif || !playing || media.frames.length < 2 || photoFailed) return;
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev === 0 ? 1 : 0));
    }, 850);
    return () => clearInterval(timer);
  }, [useLocalGif, playing, media.frames.length, photoFailed]);

  if (useLocalGif && media.localGif) {
    return (
      <img
        src={media.localGif}
        alt={alt}
        onError={() => setUseLocalGif(false)}
        className={className}
        loading="lazy"
      />
    );
  }

  if (photoFailed || media.frames.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-zinc-900">
        <Dumbbell className="h-5 w-5 text-red-500" />
      </div>
    );
  }

  return (
    <img
      src={media.frames[frameIndex]}
      alt={alt}
      onError={() => setPhotoFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}

export default function WorkoutPlans({
  initialLevelId = null,
  onConsumeInitialLevel,
}) {  const {
    workoutSessions = [],
    completedKeys = [],
    toggleExerciseDone,
    completeWorkoutSession,
    resetWorkoutProgress,
  } = useGym();

  const [selectedLevelId, setSelectedLevelId] = useState(null);
  const [selectedDayNumber, setSelectedDayNumber] = useState(null);
  const [dayFilter, setDayFilter] = useState('all');
  const [preview, setPreview] = useState(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [savingSession, setSavingSession] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);
  const topRef = useRef(null);

  const scrollToTop = () => {
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

    useEffect(() => {
    if (!initialLevelId) return;
    if (WORKOUT_LEVELS.some((l) => l.id === initialLevelId)) {
      setStatusBanner(null);
      setDayFilter('all');
      setSelectedLevelId(initialLevelId);
      setSelectedDayNumber(null);
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    onConsumeInitialLevel?.();
  }, [initialLevelId, onConsumeInitialLevel]);


  const completedDayIds = useMemo(
    () => new Set(workoutSessions.map((s) => s.workout_id)),
    [workoutSessions]
  );

  const completedDateMap = useMemo(() => {
    const map = {};
    for (const s of workoutSessions) {
      if (!map[s.workout_id] && s.completed_at) {
        map[s.workout_id] = s.completed_at;
      }
    }
    return map;
  }, [workoutSessions]);

  const selectedLevel = useMemo(
    () => WORKOUT_LEVELS.find((l) => l.id === selectedLevelId) || null,
    [selectedLevelId]
  );

  const levelDays = useMemo(
    () => (selectedLevelId ? getLevelDays(selectedLevelId) : []),
    [selectedLevelId]
  );

  const activeDay = useMemo(
    () => levelDays.find((d) => d.dayNumber === selectedDayNumber) || null,
    [levelDays, selectedDayNumber]
  );

  const nextDayNumber = useMemo(() => {
    const next = levelDays.find((d) => !completedDayIds.has(d.id));
    return next ? next.dayNumber : null;
  }, [levelDays, completedDayIds]);

  const handleOpenLevel = (levelId) => {
    setStatusBanner(null);
    setDayFilter('all');
    setSelectedLevelId(levelId);
    setSelectedDayNumber(null);
    scrollToTop();
  };

  const handleBackToLevels = () => {
    setStatusBanner(null);
    setSelectedDayNumber(null);
    setSelectedLevelId(null);
    scrollToTop();
  };

  const handleOpenDay = (dayNumber) => {
    setStatusBanner(null);
    setSelectedDayNumber(dayNumber);
    scrollToTop();
  };

  const handleBackToDays = () => {
    setSelectedDayNumber(null);
    scrollToTop();
  };

  const handleFinishDay = async () => {
    if (!activeDay || !completeWorkoutSession) return;
    setStatusBanner(null);
    setSavingSession(true);

    const workoutTitle = `${activeDay.levelTitle} · Day ${activeDay.dayNumber} — ${activeDay.title}`;
    const res = await completeWorkoutSession({
      workoutId: activeDay.id,
      workoutTitle,
      exerciseCount: activeDay.isRestDay ? 0 : activeDay.exercises.length,
    });

    setSavingSession(false);

    if (res?.error) {
      setStatusBanner({
        type: 'error',
        text: res.sessionSaved
          ? `Day ${activeDay.dayNumber} saved, but could not clear checkboxes: ${res.error.message}`
          : `Could not complete Day ${activeDay.dayNumber}: ${res.error.message}`,
      });
      return;
    }

    const nextNum = activeDay.dayNumber < 30 ? activeDay.dayNumber + 1 : null;
    setStatusBanner({
      type: 'success',
      text: activeDay.isRestDay
        ? `Day ${activeDay.dayNumber} Rest & Recovery completed!${
            nextNum ? ` Day ${nextNum} is ready below.` : ' All 30 days complete!'
          }`
        : `Day ${activeDay.dayNumber} completed and saved!${
            nextNum ? ` Day ${nextNum} is ready below.` : ' You finished the entire 30-day program!'
          }`,
    });
    setSelectedDayNumber(null);
    setDayFilter('all');
    scrollToTop();
  };

  const handleResetDay = async () => {
    if (!activeDay || !resetWorkoutProgress) return;
    setStatusBanner(null);
    const res = await resetWorkoutProgress(activeDay.id);
    if (res?.error) {
      setStatusBanner({
        type: 'error',
        text: `Could not reset checkboxes: ${res.error.message}`,
      });
    }
  };

  return (
    <div ref={topRef} className="scroll-mt-24 space-y-6">
      {/* Status Banner */}
      {statusBanner && (
        <div
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${
            statusBanner.type === 'error'
              ? 'border-red-700/60 bg-red-950/30 text-red-200'
              : 'border-emerald-700/60 bg-emerald-950/30 text-emerald-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {statusBanner.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            )}
            {statusBanner.text}
          </span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className={
              statusBanner.type === 'error'
                ? 'text-red-400 hover:text-white'
                : 'text-emerald-400 hover:text-white'
            }
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ==================== STEP 1: CHOOSE LEVEL ==================== */}
      {!selectedLevel && (
        <div className="space-y-6">
          <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 sm:p-6">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-red-500">
              30-Day Progressive Programs
            </div>
            <h2 className="font-display mt-1 text-3xl font-extrabold uppercase leading-none tracking-tight text-white sm:text-4xl">
              Choose Your Level
            </h2>
            <p className="mt-2 text-xs text-zinc-400 sm:text-sm">
              Each tier uses its own distinct exercise progression: 10 exercises per training day,
              with a recovery rest day after every 4 workout days.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {WORKOUT_LEVELS.map((level) => {
              const Icon = LEVEL_ICONS[level.id] || Dumbbell;
              const style = LEVEL_STYLES[level.id] || LEVEL_STYLES.beginner;
              const days = getLevelDays(level.id);
              const doneDays = days.filter((d) => completedDayIds.has(d.id)).length;
              const pct = Math.round((doneDays / 30) * 100);

              return (
                <button
                  key={level.id}
                  type="button"
                  onClick={() => handleOpenLevel(level.id)}
                  className={`group flex flex-col rounded-lg border border-zinc-800 bg-[#0D0D0F] p-6 text-left transition-all ${style.hover} hover:bg-[#111114]`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-md border ${style.iconBox}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <span
                      className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${style.badge}`}
                    >
                      {level.badge}
                    </span>
                  </div>

                  <h3 className="font-display mt-5 text-3xl font-extrabold uppercase leading-none tracking-wide text-white">
                    {level.title}
                  </h3>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-zinc-400">
                    {level.tagline}
                  </p>

                  <div className="mt-5 space-y-1.5 border-t border-zinc-800/80 pt-4 font-mono text-[11px] text-zinc-400">
                    <div className="flex items-center justify-between">
                      <span>24 Training · 6 Rest Days</span>
                      <span className="text-zinc-500">{level.durationRange}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>10 Exercises / Training Day</span>
                      <span className="font-bold text-white">{doneDays}/30 Days</span>
                    </div>
                  </div>

                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-900">
                    <div
                      className={`h-full transition-all duration-300 ${style.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-5 inline-flex items-center justify-between text-xs font-bold uppercase tracking-wider text-white">
                    <span>{doneDays > 0 ? 'Continue 30-Day Plan' : 'Start 30-Day Plan'}</span>
                    <ChevronRight className="h-4 w-4 text-red-500 transition-transform group-hover:translate-x-1" />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Saved Workout History */}
          <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-display flex items-center gap-2 text-2xl font-bold uppercase leading-none tracking-wide text-white">
                <History className="h-4 w-4 text-red-500" />
                Recent Completed Days
              </h3>
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                {workoutSessions.length} Total Logged
              </span>
            </div>

            {workoutSessions.length === 0 ? (
              <div className="mt-4 rounded-md border border-dashed border-zinc-800 px-4 py-6 text-center font-mono text-xs text-zinc-500">
                No completed days logged yet. Choose a level above and finish Day 1 to start your record.
              </div>
            ) : (
              <ul className="mt-4 space-y-2.5">
                {workoutSessions.slice(0, 8).map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-zinc-800/80 bg-zinc-950 px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{s.workout_title}</div>
                      <div className="mt-0.5 font-mono text-[10px] text-zinc-500">
                        {s.completed_at
                          ? new Date(s.completed_at).toLocaleString([], {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })
                          : ''}
                      </div>
                    </div>
                    <span className="rounded-sm border border-emerald-800/60 bg-emerald-950/30 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-400">
                      {s.exercise_count > 0 ? `${s.exercise_count} Exercises Done` : 'Rest Day Done'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* ==================== STEP 2: 30-DAY PLAN LIST ==================== */}
      {selectedLevel && !activeDay && (() => {
        const doneCount = levelDays.filter((d) => completedDayIds.has(d.id)).length;
        const remainingCount = 30 - doneCount;
        const pct = Math.round((doneCount / 30) * 100);
        const restCount = levelDays.filter((d) => d.isRestDay).length;

        const filteredDays = levelDays.filter((day) => {
          const isDone = completedDayIds.has(day.id);
          if (dayFilter === 'remaining') return !isDone;
          if (dayFilter === 'completed') return isDone;
          if (dayFilter === 'rest') return day.isRestDay;
          return true;
        });

        return (
          <div className="space-y-6">
            <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 sm:p-6">
              <button
                type="button"
                onClick={handleBackToLevels}
                className="inline-flex items-center gap-1.5 rounded-sm border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-300 transition-colors hover:border-red-600 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Levels
              </button>

              <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-red-500">
                    {selectedLevel.badge} · 30-Day Schedule
                  </div>
                  <h2 className="font-display mt-1 text-4xl font-extrabold uppercase leading-none tracking-tight text-white">
                    {selectedLevel.title} 30-Day Plan
                  </h2>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    4 training days (10 exercises each) followed by 1 recovery rest day. Volume scales up every 10 days.
                  </p>
                </div>

                <div className="text-right">
                  <div className="font-display text-4xl font-extrabold leading-none tabular-nums text-white">
                    {doneCount}
                    <span className="text-xl text-zinc-500">/30</span>
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    {remainingCount} Days Remaining
                  </div>
                </div>
              </div>

              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-zinc-900">
                <div
                  className="h-full bg-red-600 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>

              {doneCount === 30 && (
                <div className="mt-4 flex items-center gap-2 rounded-md border border-emerald-700/60 bg-emerald-950/30 px-4 py-2.5 text-xs font-bold text-emerald-300">
                  <Trophy className="h-4 w-4 text-emerald-400" />
                  All 30 days of {selectedLevel.title} completed!
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-4">
                {[
                  { id: 'all', label: 'All (30)' },
                  { id: 'remaining', label: `Remaining (${remainingCount})` },
                  { id: 'completed', label: `Completed (${doneCount})` },
                  { id: 'rest', label: `Rest Days (${restCount})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDayFilter(tab.id)}
                    className={`rounded-sm border px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-colors ${
                      dayFilter === tab.id
                        ? 'border-red-600 bg-red-600 text-white'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredDays.length === 0 ? (
              <div className="rounded-lg border border-dashed border-zinc-800 bg-[#0D0D0F] px-4 py-10 text-center font-mono text-xs text-zinc-500">
                No days in this filter yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredDays.map((day) => {
                  const isDone = completedDayIds.has(day.id);
                  const isNextUp = day.dayNumber === nextDayNumber;
                  const savedDate = completedDateMap[day.id];
                  const inProgressCount = day.isRestDay
                    ? 0
                    : day.exercises.filter((ex) =>
                        completedKeys.includes(`${day.id}:${ex.id}`)
                      ).length;

                  return (
                    <button
                      key={day.id}
                      type="button"
                      onClick={() => handleOpenDay(day.dayNumber)}
                      className={`group flex w-full items-center justify-between gap-4 rounded-lg border p-4 text-left transition-all ${
                        isDone
                          ? 'border-emerald-800/60 bg-emerald-950/15 hover:border-emerald-600'
                          : isNextUp
                          ? 'border-red-600 bg-[#140E0F] hover:bg-[#191012]'
                          : day.isRestDay
                          ? 'border-sky-900/60 bg-[#0B1014] hover:border-sky-700'
                          : 'border-zinc-800 bg-[#0D0D0F] hover:border-zinc-600'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div
                          className={`flex h-12 w-14 shrink-0 flex-col items-center justify-center rounded-md border font-mono ${
                            isDone
                              ? 'border-emerald-700/70 bg-emerald-950/50 text-emerald-400'
                              : isNextUp
                              ? 'border-red-600 bg-red-600 text-white'
                              : day.isRestDay
                              ? 'border-sky-800/60 bg-sky-950/40 text-sky-300'
                              : 'border-zinc-800 bg-zinc-950 text-zinc-300'
                          }`}
                        >
                          <span className="text-[9px] font-bold uppercase tracking-widest opacity-80">
                            Day
                          </span>
                          <span className="text-base font-extrabold leading-none tabular-nums">
                            {String(day.dayNumber).padStart(2, '0')}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-bold text-white">
                              {day.title}
                            </span>

                            {isDone && (
                              <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-700/70 bg-emerald-950/50 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-400">
                                <CheckCircle2 className="h-3 w-3" />
                                Completed
                              </span>
                            )}
                            {!isDone && isNextUp && (
                              <span className="rounded-sm bg-red-600 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                                Next Up
                              </span>
                            )}
                            {day.isRestDay && !isDone && (
                              <span className="inline-flex items-center gap-1 rounded-sm border border-sky-800/70 bg-sky-950/40 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-sky-300">
                                <Moon className="h-3 w-3" />
                                Rest Day
                              </span>
                            )}
                            {!isDone && !day.isRestDay && inProgressCount > 0 && (
                              <span className="rounded-sm border border-amber-800/70 bg-amber-950/40 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-300">
                                {inProgressCount}/10 Done
                              </span>
                            )}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[11px] text-zinc-400">
                            <span>{day.focus}</span>
                            <span className="text-zinc-600">·</span>
                            <span>
                              {day.isRestDay
                                ? `Recovery Day · ~${day.durationMin} min`
                                : `${day.exercises.length} Exercises · ~${day.durationMin} min`}
                            </span>
                            {savedDate && (
                              <>
                                <span className="text-zinc-600">·</span>
                                <span className="text-emerald-400/90">
                                  Done{' '}
                                  {new Date(savedDate).toLocaleDateString([], {
                                    month: 'short',
                                    day: 'numeric',
                                  })}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-300 group-hover:text-white">
                        <span className="hidden sm:inline">
                          {isDone ? 'View / Redo' : day.isRestDay ? 'Open Rest' : 'Start'}
                        </span>
                        <ChevronRight className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-red-500" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* ==================== STEP 3A: REST DAY VIEW ==================== */}
      {selectedLevel && activeDay && activeDay.isRestDay && (() => {
        const isDone = completedDayIds.has(activeDay.id);

        return (
          <div className="overflow-hidden rounded-lg border border-sky-900/60 bg-[#0D0D0F]">
            <div className="border-b border-zinc-800 bg-[#0B1014] p-5 sm:p-6">
              <button
                type="button"
                onClick={handleBackToDays}
                className="inline-flex items-center gap-1.5 rounded-sm border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-300 transition-colors hover:border-sky-500 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to 30-Day Plan
              </button>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-sky-400">
                    {activeDay.levelTitle} · Day {activeDay.dayNumber} of 30
                  </div>
                  <h2 className="font-display mt-1 flex items-center gap-2.5 text-3xl font-extrabold uppercase leading-none text-white sm:text-4xl">
                    <Moon className="h-6 w-6 text-sky-400" />
                    Rest &amp; Active Recovery
                  </h2>
                  <p className="mt-2 text-xs text-zinc-400 sm:text-sm">
                    After 4 straight workout days, your body rebuilds strength on rest day.
                  </p>
                </div>

                {isDone && (
                  <span className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-700/70 bg-emerald-950/40 px-3 py-1 font-mono text-xs font-bold uppercase text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Completed
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-3 p-5 sm:p-6">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Today&apos;s Recovery Checklist
              </div>
              {activeDay.recoveryChecklist.map((tip, idx) => (
                <div
                  key={tip}
                  className="flex items-start gap-3 rounded-md border border-zinc-800/80 bg-zinc-950 p-4 text-sm text-zinc-200"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-sky-800/70 bg-sky-950/40 font-mono text-[11px] font-bold text-sky-300">
                    0{idx + 1}
                  </span>
                  <span>{tip}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-950/70 p-4 sm:flex-row sm:p-5">
              <span className="font-mono text-xs text-zinc-400">
                {isDone
                  ? `Day ${activeDay.dayNumber} is already saved in your progress.`
                  : 'Ready to mark today’s rest day done and continue?'}
              </span>
              <button
                type="button"
                onClick={handleFinishDay}
                disabled={savingSession}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-sky-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-sky-500 disabled:opacity-60 sm:w-auto"
              >
                {savingSession ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Complete Rest Day &amp; Return
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })()}

      {/* ==================== STEP 3B: 10-EXERCISE WORKOUT DAY VIEW ==================== */}
      {selectedLevel && activeDay && !activeDay.isRestDay && (() => {
        const isDayAlreadyDone = completedDayIds.has(activeDay.id);
        const doneCount = activeDay.exercises.filter((ex) =>
          completedKeys.includes(`${activeDay.id}:${ex.id}`)
        ).length;
        const totalCount = activeDay.exercises.length;
        const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

        return (
          <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F]">
            <div className="border-b border-zinc-800 p-5 sm:p-6">
              <button
                type="button"
                onClick={handleBackToDays}
                className="inline-flex items-center gap-1.5 rounded-sm border border-zinc-800 bg-zinc-950 px-3 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-300 transition-colors hover:border-red-600 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to 30-Day Plan
              </button>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-red-500">
                      {activeDay.levelTitle} · Day {activeDay.dayNumber} of 30
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-sm border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                      <Clock className="h-3 w-3" />~{activeDay.durationMin} min
                    </span>
                    {isDayAlreadyDone && (
                      <span className="inline-flex items-center gap-1 rounded-sm border border-emerald-700/70 bg-emerald-950/40 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        Previously Completed
                      </span>
                    )}
                  </div>
                  <h2 className="font-display mt-1.5 flex items-center gap-2 text-3xl font-extrabold uppercase leading-none tracking-wide text-white">
                    <Dumbbell className="h-5 w-5 text-red-500" />
                    Day {activeDay.dayNumber}: {activeDay.title}
                  </h2>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    Tap any exercise to check it off. Click the thumbnail to open the form guide.
                  </p>
                </div>

                <div className="text-right">
                  <div className="font-display text-3xl font-extrabold leading-none tabular-nums text-white">
                    {progressPct}%
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    {doneCount}/{totalCount} Done
                  </div>
                </div>
              </div>

              <div className="mt-4 h-2 w-full overflow-hidden bg-zinc-900">
                <div
                  className="h-full bg-red-600 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="divide-y divide-zinc-800/80">
              {activeDay.exercises.map((ex, idx) => {
                const isChecked = completedKeys.includes(`${activeDay.id}:${ex.id}`);
                const media = getExerciseMedia(ex);

                return (
                  <div
                    key={ex.id}
                    onClick={() => toggleExerciseDone(activeDay.id, ex.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleExerciseDone(activeDay.id, ex.id);
                      }
                    }}
                    className={`flex cursor-pointer items-center gap-4 p-4 transition-colors hover:bg-zinc-900/60 sm:p-5 ${
                      isChecked ? 'bg-red-950/10' : ''
                    }`}
                  >
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                        isChecked
                          ? 'border-red-600 bg-red-600 text-white'
                          : 'border-zinc-700 bg-zinc-950 text-transparent'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsPlaying(true);
                        setPreview({ exercise: ex, media });
                      }}
                      title={`View ${ex.name} form guide`}
                      className="group relative h-16 w-20 shrink-0 overflow-hidden rounded-md border border-zinc-800 bg-zinc-950 transition-colors hover:border-red-600"
                    >
                      <ExerciseVisual media={media} alt={ex.name} />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
                        <Eye className="h-4 w-4 text-white" />
                      </span>
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div
                          className={`text-sm font-bold ${
                            isChecked ? 'text-zinc-500 line-through' : 'text-white'
                          }`}
                        >
                          <span className="mr-2 font-mono text-xs text-zinc-500">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          {ex.name}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="whitespace-nowrap rounded-sm border border-zinc-800 bg-zinc-950 px-2.5 py-0.5 font-mono text-xs font-semibold text-zinc-300">
                            {ex.sets} × {ex.reps}
                          </span>
                          {ex.rest && (
                            <span className="hidden whitespace-nowrap rounded-sm border border-zinc-800/80 bg-zinc-900/70 px-2 py-0.5 font-mono text-[10px] text-zinc-400 sm:inline">
                              {ex.rest}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-1.5 flex items-start gap-1.5 text-xs text-zinc-400">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
                        <span>{ex.beginnerTip}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-950/70 p-4 sm:flex-row sm:p-5">
              {progressPct === 100 ? (
                <>
                  <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    <span>All 10 exercises done! Finish Day {activeDay.dayNumber} to save.</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleFinishDay}
                    disabled={savingSession}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-500 disabled:opacity-60 sm:w-auto"
                  >
                    {savingSession ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Finish Day {activeDay.dayNumber} &amp; Return
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <span className="font-mono text-xs text-zinc-500">
                    {doneCount} of {totalCount} exercises completed
                  </span>
                  <div className="flex items-center gap-2">
                    {doneCount > 0 && (
                      <button
                        type="button"
                        onClick={handleResetDay}
                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#0D0D0F] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-red-600 hover:text-white"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleBackToDays}
                      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#0D0D0F] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-zinc-600 hover:text-white"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back to Days
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* Form Preview Modal */}
      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPreview(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-1 w-full bg-red-600" />
            <div className="flex items-start justify-between border-b border-zinc-800 p-4">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-red-500">
                  Exercise Form Guide
                </div>
                <h3 className="font-display mt-0.5 text-2xl font-bold uppercase text-white">
                  {preview.exercise.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="rounded-md border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 hover:border-red-600 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative bg-zinc-950 p-4">
              <div className="aspect-video overflow-hidden rounded-md border border-zinc-800 bg-black">
                <ExerciseVisual
                  media={preview.media}
                  alt={preview.exercise.name}
                  playing={isPlaying}
                  className="h-full w-full object-contain"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-sm border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-200 hover:border-red-600"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isPlaying ? 'Pause Motion' : 'Play Motion'}
              </button>
            </div>

            <div className="space-y-3 border-t border-zinc-800 p-5 text-xs">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                <span className="uppercase tracking-wider text-zinc-500">Target Volume</span>
                <span className="font-mono font-bold text-white">
                  {preview.exercise.sets} × {preview.exercise.reps}
                  {preview.exercise.rest ? ` · ${preview.exercise.rest}` : ''}
                </span>
              </div>
              <p className="leading-relaxed text-zinc-300">
                <strong className="text-red-500">Form Tip:</strong> {preview.exercise.beginnerTip}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
