export default function StatusBadge({ status }) {
  const normalized = (status || '').toLowerCase();

  const styles = {
    paid: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    working: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    quiet: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    due: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    moderate: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    overdue: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    maintenance: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    busy: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  };

  const dotStyles = {
    paid: 'bg-emerald-400',
    working: 'bg-emerald-400',
    quiet: 'bg-emerald-400',
    due: 'bg-amber-400',
    moderate: 'bg-amber-400',
    overdue: 'bg-rose-400',
    maintenance: 'bg-rose-400',
    busy: 'bg-rose-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[normalized] || 'bg-slate-800 text-slate-300 border-slate-700'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[normalized] || 'bg-slate-400'}`} />
      {status}
    </span>
  );
}
