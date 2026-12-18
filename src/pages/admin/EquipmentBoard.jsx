import { Wrench, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useGym } from '../../context/GymContext';
import StatusBadge from '../../components/common/StatusBadge';

export default function EquipmentBoard() {
  const { equipment, toggleEquipmentStatus } = useGym();
  const workingCount = equipment.filter((e) => e.status === 'working').length;
  const maintenanceCount = equipment.length - workingCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-red-500">
            Synced Live to Member App
          </div>
          <h2 className="font-display mt-1 text-3xl font-extrabold uppercase tracking-wide text-white leading-none">
            Equipment Status Board
          </h2>
          <p className="mt-1.5 text-xs text-zinc-400">
            Toggle any machine to immediately notify members on the Overview screen and Public Site.
          </p>
        </div>

        <div className="flex gap-3">
          <div className="rounded-md border border-zinc-800 bg-[#0D0D0F] px-4 py-2 text-center">
            <div className="font-display text-2xl font-extrabold text-white tabular-nums leading-none">
              {workingCount}
            </div>
            <div className="mt-1 font-mono text-[10px] uppercase text-zinc-500">Ready</div>
          </div>
          <div className="rounded-md border border-red-600/40 bg-red-600/10 px-4 py-2 text-center">
            <div className="font-display text-2xl font-extrabold text-red-500 tabular-nums leading-none">
              {maintenanceCount}
            </div>
            <div className="mt-1 font-mono text-[10px] uppercase text-red-300">Maintenance</div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {equipment.map((eq) => {
          const isWorking = eq.status === 'working';
          return (
            <div
              key={eq.id}
              className={`flex flex-col rounded-lg border p-5 transition-all ${
                isWorking
                  ? 'border-zinc-800 bg-[#0D0D0F]'
                  : 'border-red-600/50 bg-red-950/15'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  {eq.zone}
                </span>
                <StatusBadge status={eq.status} />
              </div>

              <h3 className="font-display mt-3 text-2xl font-bold uppercase tracking-wide text-white leading-tight">
                {eq.name}
              </h3>

              <p className="mt-2 flex-1 text-xs text-zinc-400">{eq.note}</p>

              <button
                type="button"
                onClick={() => toggleEquipmentStatus(eq.id)}
                className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-md border py-2.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                  isWorking
                    ? 'border-zinc-700 bg-zinc-950 text-zinc-200 hover:border-red-600 hover:text-white'
                    : 'border-red-600 bg-red-600 text-white hover:bg-red-500'
                }`}
              >
                {isWorking ? (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
                    Flag Maintenance
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Working
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 rounded-md border border-zinc-800 bg-[#0D0D0F] p-3 text-xs text-zinc-400">
        <Wrench className="h-4 w-4 text-red-500 shrink-0" />
        Switch back to <strong className="text-white">Member App</strong> after toggling an item to
        watch the live equipment notice update instantly.
      </div>
    </div>
  );
}
