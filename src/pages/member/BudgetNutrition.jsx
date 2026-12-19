import { useMemo, useState } from 'react';
import { Clock, Flame, SlidersHorizontal, UtensilsCrossed } from 'lucide-react';
import { useGym } from '../../context/GymContext';

const CATEGORIES = ['All', 'Breakfast', 'Pre/Post-Workout', 'Lunch', 'Dinner'];

const QUICK_FILTERS = [
  { id: 'under120', label: 'Under Rs. 120' },
  { id: 'quick10', label: 'Quick (≤10 min)' },
  { id: 'nostove', label: 'No-Stove / 5 Min' },
];

function parsePrepMinutes(prepTime) {
  const num = parseInt(String(prepTime || ''), 10);
  return Number.isNaN(num) ? 99 : num;
}

export default function BudgetNutrition() {
  const { meals = [] } = useGym();
  const [filter, setFilter] = useState('All');
  const [activeQuickFilters, setActiveQuickFilters] = useState([]);
  const [showCostPerGram, setShowCostPerGram] = useState(false);

  const toggleQuickFilter = (id) => {
    setActiveQuickFilters((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetAllFilters = () => {
    setFilter('All');
    setActiveQuickFilters([]);
  };

  const filtered = useMemo(() => {
    return meals.filter((m) => {
      if (filter === 'Pre/Post-Workout') {
        if (m.category !== 'Pre-Workout' && m.category !== 'Post-Workout') return false;
      } else if (filter !== 'All' && m.category !== filter) {
        return false;
      }

      if (activeQuickFilters.includes('under120') && m.approxCostPkr > 120) return false;
      if (activeQuickFilters.includes('quick10') && parsePrepMinutes(m.prepTime) > 10) return false;
      if (activeQuickFilters.includes('nostove') && parsePrepMinutes(m.prepTime) > 5) return false;

      return true;
    });
  }, [meals, filter, activeQuickFilters]);

  return (
    <div className="space-y-6">
      <div className="space-y-4 border-b border-zinc-800 pb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-red-500">
              Local Everyday Staples · Dec 2026 Home Costs
            </div>
            <h2 className="font-display mt-1 text-3xl font-extrabold uppercase leading-none tracking-wide text-white">
              Budget Nutrition Planner
            </h2>
            <p className="mt-1.5 text-xs text-zinc-400">
              Showing {filtered.length} of {meals.length} everyday Pakistani combos priced for home cooking — no expensive supplements required.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`rounded-sm border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                  filter === cat
                    ? 'border-red-600 bg-red-600 text-white'
                    : 'border-zinc-800 bg-[#0D0D0F] text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Everyday Practical Toggles + Optional Technical Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Quick Filter:
            </span>
            {QUICK_FILTERS.map((qf) => {
              const active = activeQuickFilters.includes(qf.id);
              return (
                <button
                  key={qf.id}
                  type="button"
                  onClick={() => toggleQuickFilter(qf.id)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'border-emerald-600 bg-emerald-950/50 text-emerald-300'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  {qf.label}
                </button>
              );
            })}
            {activeQuickFilters.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveQuickFilters([])}
                className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 underline hover:text-white"
              >
                Clear
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowCostPerGram((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
              showCostPerGram
                ? 'border-red-600/70 bg-red-950/30 text-red-300'
                : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
            }`}
          >
            <SlidersHorizontal className="h-3 w-3" />
            {showCostPerGram ? 'Hide Rs./g P' : 'Show Rs./g P'}
          </button>
        </div>

        {activeQuickFilters.includes('nostove') && (
          <p className="font-mono text-[10px] text-zinc-500">
            Note: White Chana Dahi Chaat assumes pre-boiled chana; Banana + Khajoor + Bhuna Chana and the Sattu Shake need zero cooking.
          </p>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-800 bg-[#0D0D0F] px-6 py-12 text-center">
          <p className="text-sm font-semibold text-zinc-300">
            No meals match that combination of filters.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-3 rounded-md border border-zinc-700 bg-zinc-950 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:border-red-600"
          >
            Show All {meals.length} Meals
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((meal) => {
            const rsPerGramProtein =
              meal.proteinG > 0 ? (meal.approxCostPkr / meal.proteinG).toFixed(2) : null;

            return (
              <div
                key={meal.id}
                className="flex flex-col rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 transition-colors hover:border-red-600/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-sm border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                      {meal.category}
                    </span>
                    {meal.costLabel && (
                      <span className="rounded-sm border border-zinc-800 bg-zinc-900/70 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                        {meal.costLabel}
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="font-mono text-xs font-bold text-red-500">
                      ~Rs. {meal.approxCostPkr}
                    </span>
                    {showCostPerGram && rsPerGramProtein && (
                      <div className="font-mono text-[10px] text-zinc-500">
                        Rs. {rsPerGramProtein}/g P
                      </div>
                    )}
                  </div>
                </div>

                <h3 className="font-display mt-3 text-2xl font-bold uppercase leading-tight tracking-wide text-white">
                  {meal.name}
                </h3>

                <div className="mt-4 grid grid-cols-3 gap-2 border-y border-zinc-800/90 py-3 text-center">
                  <div>
                    <div className="font-mono text-sm font-bold tabular-nums text-white">
                      {meal.proteinG}g
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                      Protein
                    </div>
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1 font-mono text-sm font-bold tabular-nums text-zinc-200">
                      <Flame className="h-3 w-3 text-red-500" />
                      {meal.calories}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                      Calories
                    </div>
                  </div>
                  <div>
                    <div className="inline-flex items-center gap-1 font-mono text-sm font-bold text-zinc-200">
                      <Clock className="h-3 w-3 text-zinc-400" />
                      {meal.prepTime}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                      Prep
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                    <UtensilsCrossed className="h-3.5 w-3.5 text-red-500" />
                    Ingredients
                  </div>
                  <ul className="mt-2 space-y-1.5 text-xs text-zinc-300">
                    {meal.ingredients.map((ing) => (
                      <li key={ing} className="flex items-center gap-2">
                        <span className="h-1 w-1 shrink-0 rounded-full bg-red-600" />
                        <span>{ing}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
