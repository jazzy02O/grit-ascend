import { useState } from 'react';
import { Activity, ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';

export default function OnboardingQuiz({ onSelectPlan }) {
  const [goal, setGoal] = useState('Build Strength');
  const [experience, setExperience] = useState('Beginner');
  const [daysPerWeek, setDaysPerWeek] = useState(3);
  const [weightKg, setWeightKg] = useState('70');
  const [heightCm, setHeightCm] = useState('172');
  const [result, setResult] = useState(null);

  const handleCalculate = (e) => {
    e.preventDefault();
    const w = Number(weightKg);
    const h = Number(heightCm) / 100;
    const bmi = w > 0 && h > 0 ? (w / (h * h)).toFixed(1) : null;

    let bmiNote = 'Healthy general range';
    if (bmi) {
      if (bmi < 18.5) bmiNote = 'Below typical range — focus on strength & steady meals';
      else if (bmi >= 25 && bmi < 30) bmiNote = 'Slightly above typical range — combine walking & strength';
      else if (bmi >= 30) bmiNote = 'Prioritize low-impact cardio & joint-friendly movement';
    }

    const recommendedWorkoutId = experience === 'Beginner' ? 'W-1' : 'W-2';
    const recommendedTitle =
      experience === 'Beginner'
        ? 'Zero-Intimidation Full Body (30 min)'
        : 'Stamina & Fat-Burn Circuit (35 min)';

    setResult({
      bmi,
      bmiNote,
      goal,
      daysPerWeek,
      recommendedWorkoutId,
      recommendedTitle,
    });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F]">
        <div className="h-1 w-full bg-red-600" />
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-5">
            <div>
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-red-500">
                30-Second Health Check
              </div>
              <h2 className="font-display mt-1 text-3xl font-extrabold uppercase tracking-wide text-white leading-none">
                Personal Starter Plan
              </h2>
              <p className="mt-2 text-xs text-zinc-400">
                General fitness guidance only — not medical advice.
              </p>
            </div>
            <Activity className="h-6 w-6 text-red-500 shrink-0" />
          </div>

          {!result ? (
            <form onSubmit={handleCalculate} className="mt-6 space-y-6">
              {/* Primary Goal */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Primary Goal
                </label>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {['Build Strength', 'Lose Weight', 'Improve Stamina', 'General Health'].map(
                    (option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => setGoal(option)}
                        className={`rounded-md border px-3 py-2.5 text-xs font-semibold transition-colors ${
                          goal === option
                            ? 'border-red-600 bg-red-600/15 text-white'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600'
                        }`}
                      >
                        {option}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Experience */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                  Gym Experience
                </label>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  {[
                    { id: 'Beginner', desc: 'New to gyms or restarting after months' },
                    { id: 'Returning', desc: 'Comfortable with dumbbells & cardio' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setExperience(item.id)}
                      className={`rounded-md border p-3 text-left transition-colors ${
                        experience === item.id
                          ? 'border-red-600 bg-red-600/15'
                          : 'border-zinc-800 bg-zinc-950 hover:border-zinc-600'
                      }`}
                    >
                      <div className="text-xs font-bold uppercase tracking-wide text-white">
                        {item.id}
                      </div>
                      <div className="mt-1 text-[11px] text-zinc-400">{item.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Days & Basic Metrics */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Days / Week
                  </label>
                  <select
                    value={daysPerWeek}
                    onChange={(e) => setDaysPerWeek(Number(e.target.value))}
                    className="mt-2 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-red-600 focus:outline-none"
                  >
                    {[2, 3, 4, 5].map((d) => (
                      <option key={d} value={d}>
                        {d} days / week
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    min="30"
                    max="200"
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
                    min="120"
                    max="230"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="mt-2 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm text-white focus:border-red-600 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-red-600 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-500"
              >
                Generate My Starter Plan
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-5">
              <div className="flex items-start gap-3 rounded-md border border-red-600/40 bg-red-600/10 p-4">
                <CheckCircle2 className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-white">
                    Plan Ready for {result.goal}
                  </div>
                  <p className="mt-1 text-xs text-zinc-300">
                    Recommended routine: <strong className="text-white">{result.recommendedTitle}</strong>{' '}
                    — {result.daysPerWeek} sessions per week.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-md border border-zinc-800 bg-zinc-950 p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    Estimated BMI
                  </div>
                  <div className="font-display mt-1 text-4xl font-extrabold text-white tabular-nums leading-none">
                    {result.bmi || '—'}
                  </div>
                  <p className="mt-2 text-xs text-zinc-400">{result.bmiNote}</p>
                </div>
                <div className="rounded-md border border-zinc-800 bg-zinc-950 p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                    Consistency Target
                  </div>
                  <div className="font-display mt-1 text-4xl font-extrabold text-red-500 tabular-nums leading-none">
                    {result.daysPerWeek}x / wk
                  </div>
                  <p className="mt-2 text-xs text-zinc-400">
                    Short, repeatable workouts beat extreme routines for long-term public health.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onSelectPlan(result.recommendedWorkoutId)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-red-600 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500"
                >
                  Open Recommended Workout
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-zinc-700 bg-zinc-950 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:border-red-600 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retake
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
