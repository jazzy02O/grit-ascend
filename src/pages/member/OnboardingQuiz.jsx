import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  History,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  Scale,
  Shield,
  Trash2,
  TrendingDown,
  TrendingUp,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
import { useGym } from '../../context/GymContext';
import { WORKOUT_LEVELS, getLevelDays } from '../../data/workoutPrograms';

const GOALS = ['Build Strength', 'Lose Weight', 'Improve Stamina', 'General Health'];

const EXPERIENCE_OPTIONS = [
  {
    id: 'beginner',
    label: 'Beginner',
    desc: 'Floor-ready basics, bodyweight & steady skill work',
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    desc: 'Free weights, single-limb balance & pull-ups',
  },
  {
    id: 'professional',
    label: 'Professional',
    desc: 'Heavy compound lifts, weighted pull-ups & high volume',
  },
];

const LEVEL_ICONS = {
  beginner: Shield,
  intermediate: Flame,
  professional: Zap,
};

function getActivityMultiplier(days) {
  if (days <= 3) return { factor: 1.375, label: 'Lightly active (1–3 days/wk)' };
  if (days <= 5) return { factor: 1.55, label: 'Moderately active (3–5 days/wk)' };
  return { factor: 1.725, label: 'Very active (6–7 days/wk)' };
}

function getWhoBmiCategory(bmi) {
  if (bmi < 18.5) return { label: 'Underweight', tone: 'text-sky-400 border-sky-800/70 bg-sky-950/30' };
  if (bmi < 25) return { label: 'Healthy', tone: 'text-emerald-400 border-emerald-800/70 bg-emerald-950/30' };
  if (bmi < 30) return { label: 'Overweight', tone: 'text-amber-400 border-amber-800/70 bg-amber-950/30' };
  return { label: 'Obese', tone: 'text-red-400 border-red-800/70 bg-red-950/30' };
}

function getSouthAsianBmiCategory(bmi) {
  if (bmi < 18.5) return { label: 'Underweight', tone: 'text-sky-400 border-sky-800/70 bg-sky-950/30' };
  if (bmi < 23) return { label: 'Healthy', tone: 'text-emerald-400 border-emerald-800/70 bg-emerald-950/30' };
  if (bmi < 27.5) return { label: 'Overweight', tone: 'text-amber-400 border-amber-800/70 bg-amber-950/30' };
  return { label: 'Obese', tone: 'text-red-400 border-red-800/70 bg-red-950/30' };
}

function getWhtrCategory(whtr) {
  if (whtr < 0.4) {
    return {
      label: 'Slim / Low Central Fat',
      note: 'Check overall weight and nutrition if BMI is also low.',
      tone: 'text-sky-400 border-sky-800/70 bg-sky-950/30',
    };
  }
  if (whtr < 0.5) {
    return {
      label: 'Healthy Range',
      note: 'Waist is under half your height — lower central-fat risk.',
      tone: 'text-emerald-400 border-emerald-800/70 bg-emerald-950/30',
    };
  }
  if (whtr < 0.6) {
    return {
      label: 'Increased Risk',
      note: 'Central fat is slightly elevated — steady training and moderate deficits help.',
      tone: 'text-amber-400 border-amber-800/70 bg-amber-950/30',
    };
  }
  return {
    label: 'High Risk',
    note: 'Consider consistent daily walking, strength work, and checking in with a doctor.',
    tone: 'text-red-400 border-red-800/70 bg-red-950/30',
  };
}

function buildPlanMetrics({ goal, experience, daysPerWeek, age, sex, weightKg, heightCm, waistCm }) {
  const w = Number(weightKg);
  const hCm = Number(heightCm);
  const hM = hCm / 100;
  const a = Number(age);
  const d = Number(daysPerWeek);
  const hasWaist = waistCm !== '' && waistCm != null && Number(waistCm) > 0;
  const waist = hasWaist ? Number(waistCm) : null;

  const bmi = Number((w / (hM * hM)).toFixed(1));
  const whtr = waist ? Number((waist / hCm).toFixed(2)) : null;

  const bmr = Math.round(10 * w + 6.25 * hCm - 5 * a + (sex === 'male' ? 5 : -161));
  const activity = getActivityMultiplier(d);
  const tdee = Math.round((bmr * activity.factor) / 50) * 50;

  let targetCalories = tdee;
  let goalAdjustmentLabel = 'Maintenance estimate';
  let plainFoodSummary = 'Aim to eat around maintenance with steady daily protein.';
  let safetyNote = null;

  if (goal === 'Lose Weight') {
    if (bmi < 18.5) {
      targetCalories = tdee;
      goalAdjustmentLabel = 'Held at maintenance (BMI < 18.5)';
      plainFoodSummary = 'Held at a steady maintenance level so you stay fueled and healthy.';
      safetyNote =
        'Your BMI is below 18.5, so we kept calories at maintenance instead of a deficit. Consider speaking with a healthcare professional before aiming for weight loss.';
    } else {
      const floor = sex === 'female' ? 1200 : 1500;
      const rawDeficit = Math.round((bmr * activity.factor - 350) / 50) * 50;
      targetCalories = Math.max(floor, rawDeficit);
      goalAdjustmentLabel =
        rawDeficit < floor
          ? `Gentle cut (floored at ${floor} kcal)`
          : 'Moderate deficit (~350 kcal below TDEE)';
      plainFoodSummary = 'A gentle, sustainable drop below daily burn — no crash dieting.';
    }
  } else if (goal === 'Build Strength') {
    targetCalories = Math.round((bmr * activity.factor + 250) / 50) * 50;
    goalAdjustmentLabel = 'Lean surplus (~250 kcal above TDEE)';
    plainFoodSummary = 'A modest boost above maintenance to support strength and recovery.';
  } else if (goal === 'Improve Stamina') {
    goalAdjustmentLabel = 'Maintenance to fuel endurance sessions';
    plainFoodSummary = 'Steady everyday energy to support cardio and repeat sessions.';
  }

  const proteinMinG = Math.round(w * 1.4);
  const proteinMaxG = Math.round(w * 2.0);

  return {
    goal,
    experience,
    daysPerWeek: d,
    age: a,
    sex,
    weightKg: w,
    heightCm: hCm,
    waistCm: waist,
    bmi,
    whtr,
    bmr,
    tdee,
    activityLabel: activity.label,
    targetCalories,
    goalAdjustmentLabel,
    plainFoodSummary,
    safetyNote,
    proteinMinG,
    proteinMaxG,
    whoCategory: getWhoBmiCategory(bmi),
    asianCategory: getSouthAsianBmiCategory(bmi),
    whtrCategory: whtr ? getWhtrCategory(whtr) : null,
  };
}

function buildPlanFromSavedRow(row) {
  if (!row) return null;
  const computed = buildPlanMetrics({
    goal: row.goal,
    experience: row.experience,
    daysPerWeek: Number(row.days_per_week),
    age: Number(row.age),
    sex: row.sex,
    weightKg: Number(row.weight_kg),
    heightCm: Number(row.height_cm),
    waistCm: row.waist_cm != null ? Number(row.waist_cm) : null,
  });
  return {
    ...computed,
    bmi: Number(row.bmi),
    whtr: row.whtr != null ? Number(row.whtr) : null,
    targetCalories: Number(row.target_calories),
    proteinMinG: Number(row.protein_min_g),
    proteinMaxG: Number(row.protein_max_g),
    whoCategory: getWhoBmiCategory(Number(row.bmi)),
    asianCategory: getSouthAsianBmiCategory(Number(row.bmi)),
    whtrCategory: row.whtr != null ? getWhtrCategory(Number(row.whtr)) : null,
    recordedAt: row.recorded_at,
  };
}

function getSmartDailyCombos(meals, targetCalories, proteinMinG) {
  const breakfasts = meals.filter((m) => m.category === 'Breakfast');
  const workouts = meals.filter(
    (m) => m.category === 'Pre-Workout' || m.category === 'Post-Workout'
  );
  const lunches = meals.filter((m) => m.category === 'Lunch');
  const dinners = meals.filter((m) => m.category === 'Dinner');

  if (!breakfasts.length || !workouts.length || !lunches.length || !dinners.length) {
    return [];
  }

  const all = [];
  for (const b of breakfasts) {
    for (const w of workouts) {
      for (const l of lunches) {
        for (const d of dinners) {
          const items = [b, w, l, d];
          const totalCalories = items.reduce((s, m) => s + m.calories, 0);
          const totalProtein = items.reduce((s, m) => s + m.proteinG, 0);
          const totalCost = items.reduce((s, m) => s + m.approxCostPkr, 0);

          const calDiff = Math.abs(totalCalories - targetCalories);
          const proteinShortfall = Math.max(0, proteinMinG - totalProtein) * 18;
          const score = calDiff + proteinShortfall + totalCost * 0.25;

          all.push({
            key: `${b.id}-${w.id}-${l.id}-${d.id}`,
            items,
            totalCalories,
            totalProtein,
            totalCost,
            score,
          });
        }
      }
    }
  }

  all.sort((a, b) => a.score - b.score);

  const diversePool = [];
  for (const combo of all) {
    if (diversePool.length >= 12) break;
    const isDistinct = diversePool.every((picked) => {
      const shared = combo.items.filter((item) =>
        picked.items.some((p) => p.id === item.id)
      ).length;
      return shared <= 2;
    });
    if (isDistinct) diversePool.push(combo);
  }

  return diversePool.length > 0 ? diversePool : all.slice(0, 12);
}

function TrendChart({ rows, metric }) {
  const ordered = useMemo(() => [...rows].reverse(), [rows]);

  if (ordered.length < 2) {
    return (
      <div className="rounded-md border border-dashed border-zinc-800 bg-zinc-950/60 px-4 py-8 text-center font-mono text-xs text-zinc-500">
        Save at least 2 check-ins (for example, 2–4 weeks apart) to plot your progress trend line.
      </div>
    );
  }

  const values = ordered.map((r) => (metric === 'bmi' ? Number(r.bmi) : Number(r.weight_kg)));
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const pad = metric === 'bmi' ? 0.5 : 1.0;
  const minVal = Math.floor((rawMin - pad) * 10) / 10;
  const maxVal = Math.ceil((rawMax + pad) * 10) / 10;
  const span = maxVal - minVal || 1;

  const width = 620;
  const height = 190;
  const left = 46;
  const right = 18;
  const top = 18;
  const bottom = 32;
  const plotW = width - left - right;
  const plotH = height - top - bottom;

  const points = ordered.map((row, idx) => {
    const x = left + (ordered.length === 1 ? plotW / 2 : (idx / (ordered.length - 1)) * plotW);
    const val = metric === 'bmi' ? Number(row.bmi) : Number(row.weight_kg);
    const y = top + plotH - ((val - minVal) / span) * plotH;
    const dateLabel = row.recorded_at
      ? new Date(row.recorded_at).toLocaleDateString([], { month: 'short', day: 'numeric' })
      : `#${idx + 1}`;
    return { x, y, val, dateLabel, id: row.id };
  });

  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const yTicks = [minVal, Number(((minVal + maxVal) / 2).toFixed(1)), maxVal];
  const labelStep = Math.max(1, Math.ceil(points.length / 6));

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-48 w-full overflow-visible">
      {yTicks.map((tick) => {
        const y = top + plotH - ((tick - minVal) / span) * plotH;
        return (
          <g key={tick}>
            <line
              x1={left}
              y1={y}
              x2={width - right}
              y2={y}
              stroke="#27272a"
              strokeDasharray="4 4"
            />
            <text
              x={left - 8}
              y={y + 4}
              textAnchor="end"
              fill="#71717a"
              fontSize="10"
              fontFamily="ui-monospace, monospace"
            >
              {tick.toFixed(metric === 'bmi' ? 1 : 0)}
            </text>
          </g>
        );
      })}

      <polyline
        fill="none"
        stroke="#dc2626"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={polyline}
      />

      {points.map((p, idx) => (
        <g key={p.id}>
          <circle cx={p.x} cy={p.y} r="4.5" fill="#dc2626" stroke="#0d0d0f" strokeWidth="2">
            <title>
              {p.dateLabel}: {p.val} {metric === 'bmi' ? 'BMI' : 'kg'}
            </title>
          </circle>
          {(idx % labelStep === 0 || idx === points.length - 1) && (
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              fill="#71717a"
              fontSize="10"
              fontFamily="ui-monospace, monospace"
            >
              {p.dateLabel}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export default function OnboardingQuiz({ onSelectPlan, onOpenNutrition, onOpenPass }) {
  const {
    activeMember,
    access,
    meals = [],
    workoutSessions = [],
    healthCheckins = [],
    latestHealthCheckin,
    saveHealthCheckin,
    deleteHealthCheckin,
  } = useGym();

  const canSaveHistory = access ? access.canSaveHealthHistory : true;

  const topRef = useRef(null);
  const initializedFromSavedRef = useRef(false);

  const [goal, setGoal] = useState('Build Strength');
  const [experience, setExperience] = useState('beginner');
  const [daysPerWeek, setDaysPerWeek] = useState(3);
  const [age, setAge] = useState('22');
  const [sex, setSex] = useState('male');
  const [weightKg, setWeightKg] = useState('70');
  const [heightCm, setHeightCm] = useState('172');
  const [waistCm, setWaistCm] = useState('');

  const [viewMode, setViewMode] = useState('form');
  const [activePlan, setActivePlan] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [chartMetric, setChartMetric] = useState('weight');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (initializedFromSavedRef.current || !latestHealthCheckin) return;
    initializedFromSavedRef.current = true;

    setGoal(latestHealthCheckin.goal);
    setExperience(latestHealthCheckin.experience);
    setDaysPerWeek(Number(latestHealthCheckin.days_per_week));
    setAge(String(latestHealthCheckin.age));
    setSex(latestHealthCheckin.sex);
    setWeightKg(String(latestHealthCheckin.weight_kg));
    setHeightCm(String(latestHealthCheckin.height_cm));
    setWaistCm(latestHealthCheckin.waist_cm != null ? String(latestHealthCheckin.waist_cm) : '');

    setActivePlan(buildPlanFromSavedRow(latestHealthCheckin));
    setIsSaved(true);
    setShowDetails(false);
    setViewMode('result');
  }, [latestHealthCheckin]);

  useEffect(() => {
    if (latestHealthCheckin) return;
    if (activeMember?.age != null) setAge(String(activeMember.age));
    if (activeMember?.gender === 'male' || activeMember?.gender === 'female') {
      setSex(activeMember.gender);
    }
  }, [activeMember?.age, activeMember?.gender, latestHealthCheckin]);

  const scrollToTop = () => {
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCalculate = (e) => {
    e.preventDefault();
    setStatusBanner(null);

    const w = Number(weightKg);
    const h = Number(heightCm);
    const a = Number(age);
    if (!w || !h || !a) {
      setStatusBanner({ type: 'error', text: 'Enter valid age, weight, and height values.' });
      return;
    }

    const plan = buildPlanMetrics({
      goal,
      experience,
      daysPerWeek,
      age: a,
      sex,
      weightKg: w,
      heightCm: h,
      waistCm,
    });

    setActivePlan(plan);
    setIsSaved(false);
    setShowDetails(false);
    setShuffleSeed(0);
    setViewMode('result');
    scrollToTop();
  };

  const handleSaveCheckin = async () => {
    if (!activePlan || !saveHealthCheckin) return;
    if (!canSaveHistory) {
      setStatusBanner({
        type: 'error',
        text: access?.isPending
          ? 'Activate your pass at the front desk to save check-in history.'
          : access?.isOverdue
          ? 'Renew your pass to save new check-ins. Past history stays readable.'
          : 'Saving check-in history & trends is included with Community (Rs. 2,000/mo) and Family (Rs. 4,500/mo) Passes.',
      });
      return;
    }

    setStatusBanner(null);
    setSaving(true);

    const res = await saveHealthCheckin({
      goal: activePlan.goal,
      experience: activePlan.experience,
      daysPerWeek: activePlan.daysPerWeek,
      age: activePlan.age,
      sex: activePlan.sex,
      weightKg: activePlan.weightKg,
      heightCm: activePlan.heightCm,
      waistCm: activePlan.waistCm,
      bmi: activePlan.bmi,
      whtr: activePlan.whtr,
      targetCalories: activePlan.targetCalories,
      proteinMinG: activePlan.proteinMinG,
      proteinMaxG: activePlan.proteinMaxG,
    });

    setSaving(false);

    if (res?.error) {
      setStatusBanner({
        type: 'error',
        text: `Could not save check-in: ${res.error.message}`,
      });
      return;
    }

    setIsSaved(true);
    setActivePlan((prev) => ({
      ...prev,
      recordedAt: res?.data?.recorded_at || new Date().toISOString(),
    }));
    setStatusBanner({
      type: 'success',
      text: 'Check-in saved to your history and synced to Overview.',
    });
  };

  const handleDeleteRow = async (id) => {
    if (!deleteHealthCheckin) return;
    setStatusBanner(null);
    setDeletingId(id);
    const res = await deleteHealthCheckin(id);
    setDeletingId(null);
    setConfirmDeleteId(null);

    if (res?.error) {
      setStatusBanner({
        type: 'error',
        text: `Could not delete check-in: ${res.error.message}`,
      });
    }
  };

  const mealCombos = useMemo(() => {
    if (!activePlan) return [];
    return getSmartDailyCombos(meals, activePlan.targetCalories, activePlan.proteinMinG);
  }, [meals, activePlan]);

  const currentCombo =
    mealCombos.length > 0 ? mealCombos[shuffleSeed % mealCombos.length] : null;

  const recommendedLevel = useMemo(() => {
    if (!activePlan) return null;
    return WORKOUT_LEVELS.find((l) => l.id === activePlan.experience) || WORKOUT_LEVELS[0];
  }, [activePlan]);

  const completedDayIds = useMemo(
    () => new Set(workoutSessions.map((s) => s.workout_id)),
    [workoutSessions]
  );

  const recommendedDays = useMemo(
    () => (recommendedLevel ? getLevelDays(recommendedLevel.id) : []),
    [recommendedLevel]
  );

  const recommendedDoneDays = useMemo(
    () => recommendedDays.filter((d) => completedDayIds.has(d.id)).length,
    [recommendedDays, completedDayIds]
  );

  const nextRecommendedDayNumber = useMemo(() => {
    const next = recommendedDays.find((d) => !completedDayIds.has(d.id));
    return next ? next.dayNumber : 1;
  }, [recommendedDays, completedDayIds]);

  const progressDeltas = useMemo(() => {
    if (healthCheckins.length < 2) return null;
    const newest = healthCheckins[0];
    const oldest = healthCheckins[healthCheckins.length - 1];
    const weightDiff = Number((Number(newest.weight_kg) - Number(oldest.weight_kg)).toFixed(1));
    const bmiDiff = Number((Number(newest.bmi) - Number(oldest.bmi)).toFixed(1));

    const waistRows = healthCheckins.filter((r) => r.waist_cm != null);
    let waistDiff = null;
    if (waistRows.length >= 2) {
      waistDiff = Number(
        (
          Number(waistRows[0].waist_cm) -
          Number(waistRows[waistRows.length - 1].waist_cm)
        ).toFixed(1)
      );
    }

    return { weightDiff, bmiDiff, waistDiff };
  }, [healthCheckins]);

  const RecommendedIcon = recommendedLevel
    ? LEVEL_ICONS[recommendedLevel.id] || Dumbbell
    : Dumbbell;

  return (
    <div ref={topRef} className="scroll-mt-24 space-y-6">
      {statusBanner && (
        <div
          className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${
            statusBanner.type === 'error'
              ? 'border-red-700/60 bg-red-950/30 text-red-200'
              : 'border-emerald-700/60 bg-emerald-950/30 text-emerald-200'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2
              className={`h-4 w-4 shrink-0 ${
                statusBanner.type === 'error' ? 'text-red-400' : 'text-emerald-400'
              }`}
            />
            {statusBanner.text}
          </span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ==================== MAIN HEALTH CHECK CARD ==================== */}
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F]">
        <div className="h-1 w-full bg-red-600" />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800 pb-5">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-red-500">
                Simple Everyday Guidance
              </div>
              <h2 className="font-display mt-1 text-3xl font-extrabold uppercase leading-none tracking-wide text-white sm:text-4xl">
                {viewMode === 'result' && activePlan
                  ? 'Your Simple Starting Plan'
                  : '30-Second Health Check'}
              </h2>
              <p className="mt-2 text-xs text-zinc-400">
                General fitness guidance only — not medical advice. Estimates can vary around ±10%.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {viewMode === 'result' && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusBanner(null);
                    setViewMode('form');
                    scrollToTop();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-zinc-200 hover:border-red-600 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  New Check-In
                </button>
              )}
              <Activity className="h-6 w-6 shrink-0 text-red-500" />
            </div>
          </div>

          {viewMode === 'form' || !activePlan ? (
            <form onSubmit={handleCalculate} className="mt-6 space-y-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Primary Goal
                </label>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {GOALS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setGoal(option)}
                      className={`rounded-md border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        goal === option
                          ? 'border-red-600 bg-red-600/15 text-white'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Training Level
                </label>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-3">
                  {EXPERIENCE_OPTIONS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setExperience(item.id)}
                      className={`rounded-md border p-3.5 text-left transition-colors ${
                        experience === item.id
                          ? 'border-red-600 bg-red-600/15'
                          : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'
                      }`}
                    >
                      <div className="text-xs font-bold uppercase tracking-wide text-white">
                        {item.label}
                      </div>
                      <div className="mt-1 text-[11px] leading-snug text-zinc-400">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Biological Sex
                  </label>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {[
                      { id: 'male', label: 'Male' },
                      { id: 'female', label: 'Female' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSex(opt.id)}
                        className={`rounded-md border py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                          sex === opt.id
                            ? 'border-red-600 bg-red-600/15 text-white'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Age (years)
                  </label>
                  <input
                    type="number"
                    min="14"
                    max="100"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="mt-2 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm text-white focus:border-red-600 focus:outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Training Days / Week
                  </label>
                  <select
                    value={daysPerWeek}
                    onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                    className="mt-2 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                  >
                    {[2, 3, 4, 5, 6].map((d) => (
                      <option key={d} value={d}>
                        {d} days / week
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="30"
                    max="250"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="mt-2 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm text-white focus:border-red-600 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="120"
                    max="230"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="mt-2 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm text-white focus:border-red-600 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Waist (cm) <span className="font-normal text-zinc-500">· Optional</span>
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="40"
                    max="200"
                    placeholder="e.g. 82"
                    value={waistCm}
                    onChange={(e) => setWaistCm(e.target.value)}
                    className="mt-2 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm text-white placeholder:text-zinc-600 focus:border-red-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-red-600 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-500"
                >
                  Generate My Personal Plan
                  <ArrowRight className="h-4 w-4" />
                </button>
                {activePlan && (
                  <button
                    type="button"
                    onClick={() => setViewMode('result')}
                    className="inline-flex items-center justify-center rounded-md border border-zinc-700 bg-zinc-950 px-5 py-3 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-zinc-500 hover:text-white"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          ) : (
            <div className="mt-6 space-y-6">
              {/* Save Action Strip */}
              <div className="space-y-2.5 rounded-md border border-zinc-800 bg-zinc-950 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-zinc-300">
                    <span className="font-bold text-white">{activePlan.goal}</span> ·{' '}
                    {activePlan.weightKg} kg · {activePlan.heightCm} cm · {activePlan.age}y{' '}
                    {activePlan.sex}
                    {activePlan.recordedAt && isSaved && (
                      <span className="ml-2 font-mono text-[10px] text-emerald-400">
                        (Saved{' '}
                        {new Date(activePlan.recordedAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                        )
                      </span>
                    )}
                  </div>

                  {canSaveHistory ? (
                    <button
                      type="button"
                      onClick={handleSaveCheckin}
                      disabled={saving || isSaved}
                      className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                        isSaved
                          ? 'border border-emerald-700/70 bg-emerald-950/40 text-emerald-400'
                          : 'bg-red-600 text-white hover:bg-red-500 disabled:opacity-60'
                      }`}
                    >
                      {saving ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Saving...
                        </>
                      ) : isSaved ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Saved to History
                        </>
                      ) : (
                        <>
                          <Scale className="h-3.5 w-3.5" />
                          Save Check-In to History
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenPass?.()}
                      className="inline-flex items-center gap-2 rounded-md border border-amber-700/70 bg-amber-950/30 px-4 py-2 text-xs font-bold uppercase tracking-wider text-amber-200 hover:border-amber-500 hover:text-white"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      {access?.isPending
                        ? 'Activate Pass to Save'
                        : access?.isOverdue
                        ? 'Renew Pass to Save'
                        : 'Community / Family Feature'}
                    </button>
                  )}
                </div>

                {!canSaveHistory && (
                  <p className="text-[11px] text-zinc-400">
                    {access?.isPending
                      ? 'Your calculator and Desi menu above work immediately. Saving check-in history & trends unlocks after activating a Community (Rs. 2,000/mo) or Family (Rs. 4,500/mo) Pass at the front desk.'
                      : access?.isOverdue
                      ? 'Renew your membership at the front desk to save new entries. Any previous history below stays readable.'
                      : 'Your Student Pass includes the full calculator & Desi menu above. Saving Supabase check-in history & trend charts is included with Community (Rs. 2,000/mo) and Family (Rs. 4,500/mo) Passes.'}
                  </p>
                )}
              </div>

              {activePlan.safetyNote && (
                <div className="flex items-start gap-2.5 rounded-md border border-sky-800/60 bg-sky-950/25 p-3.5 text-xs text-sky-200">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                  <span>{activePlan.safetyNote}</span>
                </div>
              )}

              {/* PLAIN-ENGLISH SUMMARY FIRST */}
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-md border border-zinc-800 bg-zinc-950 p-4">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    1 · Daily Food Estimate
                  </div>
                  <div className="font-display mt-1.5 flex items-baseline gap-1 text-4xl font-extrabold leading-none tabular-nums text-red-500">
                    ~{activePlan.targetCalories.toLocaleString()}
                    <span className="font-mono text-xs font-semibold text-zinc-400">kcal</span>
                  </div>
                  <p className="mt-2 text-xs text-zinc-300">
                    With roughly{' '}
                    <strong className="text-white">
                      {activePlan.proteinMinG}–{activePlan.proteinMaxG}g protein
                    </strong>{' '}
                    per day.
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-zinc-500">
                    {activePlan.plainFoodSummary}
                  </p>
                </div>

                <div className="rounded-md border border-zinc-800 bg-zinc-950 p-4">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    2 · Local Meals Budget
                  </div>
                  <div className="font-display mt-1.5 text-4xl font-extrabold leading-none tabular-nums text-emerald-400">
                    {currentCombo ? `~Rs. ${currentCombo.totalCost}` : '—'}
                  </div>
                  <p className="mt-2 text-xs text-zinc-300">
                    4 everyday Pakistani home-cooked meals per day below.
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-zinc-500">
                    No imported protein powders required.
                  </p>
                </div>

                <div className="rounded-md border border-zinc-800 bg-zinc-950 p-4">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    3 · Where to Start
                  </div>
                  <div className="font-display mt-1.5 text-3xl font-extrabold uppercase leading-none text-white">
                    {recommendedLevel?.title || 'Beginner'} · Day{' '}
                    {String(nextRecommendedDayNumber).padStart(2, '0')}
                  </div>
                  <p className="mt-2 text-xs text-zinc-300">
                    Train around{' '}
                    <strong className="text-white">{activePlan.daysPerWeek}x / week</strong> at your
                    own pace.
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-zinc-500">
                    Overall screening: BMI{' '}
                    <strong className="text-zinc-300">{activePlan.bmi.toFixed(1)}</strong> (
                    {activePlan.asianCategory.label}, South Asian scale)
                  </p>
                </div>
              </div>

              {/* COLLAPSIBLE TECHNICAL BREAKDOWN */}
              <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950/60">
                <button
                  type="button"
                  onClick={() => setShowDetails((prev) => !prev)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-900/60"
                >
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                      {showDetails ? 'Hide Detailed Breakdown' : 'Show Detailed Breakdown'}
                    </span>
                    <span className="ml-2 font-mono text-[10px] text-zinc-500">
                      WHO &amp; South Asian BMI · Waist-to-Height Ratio · BMR / TDEE math
                    </span>
                  </div>
                  {showDetails ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-red-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
                  )}
                </button>

                {showDetails && (
                  <div className="grid gap-4 border-t border-zinc-800 p-4 md:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-md border border-zinc-800 bg-[#0D0D0F] p-4">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        BMI (Dual Scale)
                      </div>
                      <div className="font-display mt-1 text-3xl font-extrabold leading-none tabular-nums text-white">
                        {activePlan.bmi.toFixed(1)}
                      </div>
                      <div className="mt-3 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-zinc-400">WHO Standard</span>
                          <span
                            className={`rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${activePlan.whoCategory.tone}`}
                          >
                            {activePlan.whoCategory.label}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-zinc-400">South Asian</span>
                          <span
                            className={`rounded-sm border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${activePlan.asianCategory.tone}`}
                          >
                            {activePlan.asianCategory.label}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-md border border-zinc-800 bg-[#0D0D0F] p-4">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        Waist-to-Height Ratio
                      </div>
                      {activePlan.whtr ? (
                        <>
                          <div className="font-display mt-1 text-3xl font-extrabold leading-none tabular-nums text-white">
                            {activePlan.whtr.toFixed(2)}
                          </div>
                          <span
                            className={`mt-2 inline-flex rounded-sm border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${activePlan.whtrCategory.tone}`}
                          >
                            {activePlan.whtrCategory.label}
                          </span>
                          <p className="mt-2 text-[11px] leading-snug text-zinc-400">
                            {activePlan.whtrCategory.note}
                          </p>
                        </>
                      ) : (
                        <>
                          <div className="font-display mt-1 text-2xl font-extrabold leading-none text-zinc-600">
                            Not Set
                          </div>
                          <p className="mt-2 text-[11px] leading-snug text-zinc-500">
                            Add waist (cm) in &ldquo;New Check-In&rdquo; to compare against the 0.50 rule.
                          </p>
                        </>
                      )}
                    </div>

                    <div className="rounded-md border border-zinc-800 bg-[#0D0D0F] p-4">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        BMR &amp; TDEE (Mifflin–St Jeor)
                      </div>
                      <div className="font-display mt-1 text-3xl font-extrabold leading-none tabular-nums text-white">
                        {activePlan.tdee.toLocaleString()}
                      </div>
                      <p className="mt-2 text-[11px] text-zinc-300">
                        {activePlan.goalAdjustmentLabel}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-zinc-500">
                        BMR {activePlan.bmr} kcal · {activePlan.activityLabel}
                      </p>
                    </div>

                    <div className="rounded-md border border-zinc-800 bg-[#0D0D0F] p-4">
                      <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        Protein Formula (ISSN)
                      </div>
                      <div className="font-display mt-1 text-3xl font-extrabold leading-none tabular-nums text-white">
                        {activePlan.proteinMinG}–{activePlan.proteinMaxG}g
                      </div>
                      <p className="mt-2 text-[11px] text-zinc-300">
                        1.4–2.0 g per kg bodyweight
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-zinc-500">
                        Calculated at {activePlan.weightKg} kg
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Auto-Built Daily Pakistani Menu */}
              {currentCombo && (
                <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 p-4 sm:p-5">
                    <div>
                      <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-red-500">
                        Auto-Matched From Your 16 Local Meals
                      </div>
                      <h3 className="font-display mt-0.5 flex items-center gap-2 text-2xl font-bold uppercase leading-none text-white">
                        <UtensilsCrossed className="h-4 w-4 text-red-500" />
                        Sample Full-Day Desi Menu
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShuffleSeed((s) => s + 1)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#0D0D0F] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-200 hover:border-red-600 hover:text-white"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Shuffle Combos
                      </button>
                      {onOpenNutrition && (
                        <button
                          type="button"
                          onClick={onOpenNutrition}
                          className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-[#0D0D0F] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-300 hover:border-zinc-600 hover:text-white"
                        >
                          All 16 Meals
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                    {currentCombo.items.map((meal) => (
                      <div
                        key={meal.id}
                        className="flex flex-col justify-between rounded-md border border-zinc-800/90 bg-[#0D0D0F] p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-sm border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-300">
                            {meal.category}
                          </span>
                          <span className="font-mono text-xs font-bold text-red-500">
                            ~Rs. {meal.approxCostPkr}
                          </span>
                        </div>
                        <div className="mt-2 text-sm font-bold text-white">{meal.name}</div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-zinc-400">
                          <span className="text-white">{meal.proteinG}g P</span>
                          <span className="inline-flex items-center gap-1">
                            <Flame className="h-3 w-3 text-red-500" />
                            {meal.calories} kcal
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3 text-zinc-500" />
                            {meal.prepTime}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-[#0D0D0F] px-4 py-3.5 font-mono text-xs sm:px-5">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="text-zinc-400">
                        Total:{' '}
                        <strong className="text-white">{currentCombo.totalProtein}g Protein</strong>
                      </span>
                      <span className="text-zinc-400">
                        <strong className="text-white">
                          {currentCombo.totalCalories.toLocaleString()} kcal
                        </strong>
                      </span>
                    </div>
                    <div className="font-bold text-emerald-400">
                      ~Rs. {currentCombo.totalCost} / day · Zero Supplements
                    </div>
                  </div>
                </div>
              )}

              {/* Recommended 30-Day Workout Level Card */}
              {recommendedLevel && (
                <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-red-600/40 bg-red-600/10 p-5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-red-600/40 bg-zinc-950 text-red-500">
                      <RecommendedIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-red-400">
                        Recommended 30-Day Program
                      </div>
                      <h3 className="font-display mt-0.5 text-2xl font-extrabold uppercase leading-none text-white">
                        {recommendedLevel.title} · {recommendedLevel.badge}
                      </h3>
                      <p className="mt-1.5 text-xs text-zinc-300">
                        {recommendedLevel.tagline} ·{' '}
                        <strong className="text-white">{recommendedDoneDays}/30 days done</strong>
                        {' · '}Aim for {activePlan.daysPerWeek} sessions / week ({recommendedLevel.durationRange}).
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectPlan?.(recommendedLevel.id)}
                    className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-md bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-500 sm:w-auto"
                  >
                    Open {recommendedLevel.title} Plan
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ==================== SAVED CHECK-IN HISTORY & PROGRESS CHART ==================== */}
      <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="font-display flex items-center gap-2 text-2xl font-bold uppercase leading-none tracking-wide text-white">
              <History className="h-4 w-4 text-red-500" />
              Check-In History &amp; Trend
            </h3>
            <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              {healthCheckins.length} Saved in Supabase
            </p>
          </div>

          {healthCheckins.length >= 2 && (
            <div className="flex gap-1.5">
              {[
                { id: 'weight', label: 'Weight (kg)' },
                { id: 'bmi', label: 'BMI' },
              ].map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setChartMetric(btn.id)}
                  className={`rounded-sm border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                    chartMetric === btn.id
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {healthCheckins.length === 0 ? (
          <div className="mt-4 rounded-md border border-dashed border-zinc-800 px-4 py-8 text-center font-mono text-xs text-zinc-500">
            No saved check-ins yet.{' '}
            {canSaveHistory
              ? 'Generate your plan above and click “Save Check-In to History” to start tracking weight, waist, and BMI.'
              : 'Saving history unlocks on active Community and Family Passes.'}
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {progressDeltas && (
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-md border border-zinc-800 bg-zinc-950 px-4 py-3">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Weight Change
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums text-white">
                    {progressDeltas.weightDiff > 0 ? (
                      <TrendingUp className="h-4 w-4 text-amber-400" />
                    ) : progressDeltas.weightDiff < 0 ? (
                      <TrendingDown className="h-4 w-4 text-emerald-400" />
                    ) : null}
                    {progressDeltas.weightDiff > 0 ? '+' : ''}
                    {progressDeltas.weightDiff} kg
                  </div>
                </div>
                <div className="rounded-md border border-zinc-800 bg-zinc-950 px-4 py-3">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    BMI Change
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-white">
                    {progressDeltas.bmiDiff > 0 ? '+' : ''}
                    {progressDeltas.bmiDiff}
                  </div>
                </div>
                <div className="rounded-md border border-zinc-800 bg-zinc-950 px-4 py-3">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    Waist Change
                  </div>
                  <div className="mt-1 font-mono text-lg font-bold tabular-nums text-white">
                    {progressDeltas.waistDiff != null
                      ? `${progressDeltas.waistDiff > 0 ? '+' : ''}${progressDeltas.waistDiff} cm`
                      : '—'}
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-md border border-zinc-800 bg-zinc-950 p-3 sm:p-4">
              <TrendChart rows={healthCheckins} metric={chartMetric} />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-zinc-800 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Weight</th>
                    <th className="py-2.5 pr-4">BMI</th>
                    <th className="py-2.5 pr-4">Waist / WHtR</th>
                    <th className="py-2.5 pr-4">Goal / Level</th>
                    <th className="py-2.5 pr-4">Targets</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80 font-mono">
                  {healthCheckins.map((row) => (
                    <tr key={row.id} className="hover:bg-zinc-900/40">
                      <td className="py-3 pr-4 text-zinc-300">
                        {row.recorded_at
                          ? new Date(row.recorded_at).toLocaleDateString([], {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })
                          : '—'}
                      </td>
                      <td className="py-3 pr-4 font-bold tabular-nums text-white">
                        {Number(row.weight_kg)} kg
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-zinc-200">
                        {Number(row.bmi).toFixed(1)}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-zinc-400">
                        {row.waist_cm != null
                          ? `${Number(row.waist_cm)} cm (${Number(row.whtr).toFixed(2)})`
                          : '—'}
                      </td>
                      <td className="py-3 pr-4 font-sans text-zinc-300">
                        <div>{row.goal}</div>
                        <div className="font-mono text-[10px] uppercase text-zinc-500">
                          {row.experience} · {row.days_per_week}d/wk
                        </div>
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-zinc-300">
                        <div>{Number(row.target_calories).toLocaleString()} kcal</div>
                        <div className="text-[10px] text-zinc-500">
                          {row.protein_min_g}–{row.protein_max_g}g P
                        </div>
                      </td>
                      <td className="py-3 text-right">
                        {confirmDeleteId === row.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === row.id}
                              onClick={() => handleDeleteRow(row.id)}
                              className="rounded-sm bg-red-600 px-2 py-1 text-[10px] font-bold uppercase text-white hover:bg-red-500 disabled:opacity-60"
                            >
                              {deletingId === row.id ? '...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-sm border border-zinc-700 px-2 py-1 text-[10px] uppercase text-zinc-400 hover:text-white"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(row.id)}
                            title="Delete check-in"
                            className="rounded-sm border border-zinc-800 p-1.5 text-zinc-500 hover:border-red-600/60 hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
