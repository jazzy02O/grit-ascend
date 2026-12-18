import { useEffect, useState } from 'react';
import { Check, Clock, Dumbbell, Info, Eye, X, Play, Pause } from 'lucide-react';
import { useGym } from '../../context/GymContext';

const FREE_DB_BASE =
  'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises';

// Covers W-1, W-2, and common beginner gym exercises.
// Optional local GIF override: drop matching file into public/exercises/<localFile>
const EXERCISE_MEDIA_MAP = [
  {
    keywords: ['treadmill', 'brisk walk', 'incline walk', 'walk'],
    folder: 'Walking_Treadmill',
    localFile: 'treadmill-walk.gif',
    label: 'Treadmill Walk',
  },
  {
    keywords: ['chair squat', 'bodyweight squat', 'air squat', 'squat'],
    folder: 'Bodyweight_Squat',
    localFile: 'squat.gif',
    label: 'Bodyweight Squat',
  },
  {
    keywords: ['incline push', 'bench push'],
    folder: 'Incline_Push-Up',
    localFile: 'incline-pushup.gif',
    label: 'Incline Push-Up',
  },
  {
    keywords: ['push-up', 'push up', 'pushup'],
    folder: 'Pushups',
    localFile: 'pushup.gif',
    label: 'Push-Up',
  },
  {
    keywords: ['lat pulldown', 'pulldown', 'lat'],
    folder: 'Wide-Grip_Lat_Pulldown',
    localFile: 'lat-pulldown.gif',
    label: 'Seated Lat Pulldown',
  },
  {
    keywords: ['dead bug'],
    folder: 'Dead_Bug',
    localFile: 'dead-bug.gif',
    label: 'Dead Bug',
  },
  {
    keywords: ['plank', 'core hold'],
    folder: 'Plank',
    localFile: 'plank.gif',
    label: 'Plank Hold',
  },
  {
    keywords: ['jumping jack', 'star jump', 'high knee'],
    folder: 'Jumping_Jacks',
    localFile: 'jumping-jacks.gif',
    label: 'Jumping Jacks',
  },
  {
    keywords: ['mountain climber'],
    folder: 'Mountain_Climbers',
    localFile: 'mountain-climbers.gif',
    label: 'Mountain Climbers',
  },
  {
    keywords: ['lunge', 'split squat'],
    folder: 'Bodyweight_Walking_Lunge',
    localFile: 'lunges.gif',
    label: 'Walking Lunges',
  },
  {
    keywords: ['bike', 'cycling', 'cycle', 'spin'],
    folder: 'Bicycling_Stationary',
    localFile: 'stationary-bike.gif',
    label: 'Stationary Bike',
  },
  {
    keywords: ['rowing', 'rower'],
    folder: 'Rowing_Stationary',
    localFile: 'rowing.gif',
    label: 'Stationary Rowing',
  },
  {
    keywords: ['row', 'cable row', 'dumbbell row'],
    folder: 'Seated_Cable_Rows',
    localFile: 'seated-row.gif',
    label: 'Seated Cable Row',
  },
  {
    keywords: ['shoulder press', 'overhead press', 'db press'],
    folder: 'Dumbbell_Shoulder_Press',
    localFile: 'shoulder-press.gif',
    label: 'Dumbbell Shoulder Press',
  },
  {
    keywords: ['glute bridge', 'bridge', 'hip thrust'],
    folder: 'Butt_Lift_Bridge',
    localFile: 'glute-bridge.gif',
    label: 'Glute Bridge',
  },
  {
    keywords: ['kettlebell swing', 'kb swing', 'swing'],
    folder: 'One-Arm_Kettlebell_Swings',
    localFile: 'kettlebell-swing.gif',
    label: 'Kettlebell Swing',
  },
  {
    keywords: ['curl', 'bicep'],
    folder: 'Dumbbell_Bicep_Curl',
    localFile: 'bicep-curl.gif',
    label: 'Dumbbell Bicep Curl',
  },
  {
    keywords: ['dip', 'tricep'],
    folder: 'Bench_Dips',
    localFile: 'bench-dips.gif',
    label: 'Bench Dips',
  },
  {
    keywords: ['crunch', 'sit-up', 'sit up', 'ab'],
    folder: 'Crunches',
    localFile: 'crunches.gif',
    label: 'Crunches',
  },
  {
    keywords: ['jog', 'run', 'sprint'],
    folder: 'Jogging_Treadmill',
    localFile: 'jogging.gif',
    label: 'Treadmill Jog',
  },
  {
    keywords: ['step-up', 'step up', 'box step'],
    folder: 'Step_Mill',
    localFile: 'step-up.gif',
    label: 'Step-Up',
  },
  {
    keywords: ['jump rope', 'skipping'],
    folder: 'Rope_Jumping',
    localFile: 'jump-rope.gif',
    label: 'Jump Rope',
  },
];

const getExerciseMedia = (name = '') => {
  const n = name.toLowerCase();
  const match = EXERCISE_MEDIA_MAP.find((item) =>
    item.keywords.some((kw) => n.includes(kw))
  );

  if (!match) {
    return {
      localGif: null,
      frames: [],
      label: name,
    };
  }

  return {
    localGif: `/exercises/${match.localFile}`,
    frames: [
      `${FREE_DB_BASE}/${match.folder}/0.jpg`,
      `${FREE_DB_BASE}/${match.folder}/1.jpg`,
    ],
    label: match.label,
  };
};

// Priority: 1) Local looping GIF in public/exercises/  2) Live alternating start/peak photos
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

export default function WorkoutPlans({ initialWorkoutId }) {
  const { workouts, toggleExerciseDone } = useGym();
  const [selectedId, setSelectedId] = useState(initialWorkoutId || workouts[0]?.id);
  const [preview, setPreview] = useState(null);
  const [isPlaying, setIsPlaying] = useState(true);

  useEffect(() => {
    if (initialWorkoutId) {
      setSelectedId(initialWorkoutId);
    }
  }, [initialWorkoutId]);

  const activeWorkout = workouts.find((w) => w.id === selectedId) || workouts[0];
  if (!activeWorkout) return null;

  const doneCount = activeWorkout.exercises.filter((e) => e.completed).length;
  const totalCount = activeWorkout.exercises.length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Plan Switcher */}
      <div className="grid gap-4 sm:grid-cols-2">
        {workouts.map((plan) => {
          const isSelected = plan.id === activeWorkout.id;
          const completed = plan.exercises.filter((e) => e.completed).length;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setSelectedId(plan.id)}
              className={`rounded-lg border p-5 text-left transition-all ${
                isSelected
                  ? 'border-red-600 bg-[#100D0E]'
                  : 'border-zinc-800 bg-[#0D0D0F] hover:border-zinc-600'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-sm border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-red-500">
                  {plan.level}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-400">
                  <Clock className="h-3.5 w-3.5" />
                  {plan.durationMin} min
                </span>
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold uppercase leading-none tracking-wide text-white">
                {plan.title}
              </h3>
              <p className="mt-1.5 text-xs text-zinc-400">{plan.focus}</p>
              <div className="mt-4 flex items-center justify-between font-mono text-[11px] text-zinc-500">
                <span>
                  {completed}/{plan.exercises.length} Completed
                </span>
                <span className={isSelected ? 'font-bold text-red-500' : ''}>
                  {isSelected ? 'Active Plan' : 'View Plan'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Checklist */}
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F]">
        <div className="border-b border-zinc-800 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display flex items-center gap-2 text-3xl font-extrabold uppercase leading-none tracking-wide text-white">
                <Dumbbell className="h-5 w-5 text-red-500" />
                {activeWorkout.title}
              </h2>
              <p className="mt-1.5 text-xs text-zinc-400">
                Tap any exercise to mark it complete. Click the thumbnail to open the form guide.
              </p>
            </div>
            <div className="text-right">
              <div className="font-display text-3xl font-extrabold leading-none tabular-nums text-white">
                {progressPct}%
              </div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Session Done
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
          {activeWorkout.exercises.map((ex, idx) => {
            const media = getExerciseMedia(ex.name);

            return (
              <div
                key={ex.id}
                onClick={() => toggleExerciseDone(activeWorkout.id, ex.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleExerciseDone(activeWorkout.id, ex.id);
                  }
                }}
                className={`flex cursor-pointer items-center gap-4 p-4 transition-colors hover:bg-zinc-900/60 sm:p-5 ${
                  ex.completed ? 'bg-red-950/10' : ''
                }`}
              >
                {/* Checkbox */}
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                    ex.completed
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-zinc-700 bg-zinc-950 text-transparent'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                </div>

                {/* Live Exercise Visual */}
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

                {/* Name + Tip */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`text-sm font-bold ${
                        ex.completed ? 'text-zinc-500 line-through' : 'text-white'
                      }`}
                    >
                      <span className="mr-2 font-mono text-xs text-zinc-500">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      {ex.name}
                    </div>
                    <span className="whitespace-nowrap rounded-sm border border-zinc-800 bg-zinc-950 px-2.5 py-0.5 font-mono text-xs font-semibold text-zinc-300">
                      {ex.sets} × {ex.reps}
                    </span>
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
      </div>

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
