import { useState } from 'react';
import { Clock, Flame, UtensilsCrossed } from 'lucide-react';
import { useGym } from '../../context/GymContext';

export default function BudgetNutrition() {
  const { meals } = useGym();
  const [filter, setFilter] = useState('All');

  const categories = ['All', 'Breakfast', 'Lunch', 'Dinner', 'Post-Workout'];
  const filtered = filter === 'All' ? meals : meals.filter((m) => m.category === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-red-500">
            Local Everyday Staples
          </div>
          <h2 className="font-display mt-1 text-3xl font-extrabold uppercase tracking-wide text-white leading-none">
            Budget Nutrition Planner
          </h2>
          <p className="mt-1.5 text-xs text-zinc-400">
            High-protein meal ideas built around affordable local foods — no expensive supplements required.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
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

      <div className="grid gap-5 md:grid-cols-2">
        {filtered.map((meal) => (
          <div
            key={meal.id}
            className="flex flex-col rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 transition-colors hover:border-red-600/50"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-sm border border-zinc-700 bg-zinc-950 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-300">
                {meal.category}
              </span>
              <span className="font-mono text-xs font-bold text-red-500">
                ~Rs. {meal.approxCostPkr}
              </span>
            </div>

            <h3 className="font-display mt-3 text-2xl font-bold uppercase tracking-wide text-white leading-tight">
              {meal.name}
            </h3>

            <div className="mt-4 grid grid-cols-3 gap-2 border-y border-zinc-800/90 py-3 text-center">
              <div>
                <div className="font-mono text-sm font-bold text-white tabular-nums">
                  {meal.proteinG}g
                </div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-500">Protein</div>
              </div>
              <div>
                <div className="inline-flex items-center gap-1 font-mono text-sm font-bold text-zinc-200 tabular-nums">
                  <Flame className="h-3 w-3 text-red-500" />
                  {meal.calories}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-500">Calories</div>
              </div>
              <div>
                <div className="inline-flex items-center gap-1 font-mono text-sm font-bold text-zinc-200">
                  <Clock className="h-3 w-3 text-zinc-400" />
                  {meal.prepTime}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-zinc-500">Prep</div>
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
                    <span className="h-1 w-1 rounded-full bg-red-600 shrink-0" />
                    <span>{ing}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
