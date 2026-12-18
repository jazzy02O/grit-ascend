import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useGym } from '../../context/GymContext';

export default function Toast() {
  const { toast } = useGym();
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-red-500/35 bg-surface/95 px-4 py-3 text-sm font-medium text-zinc-100 shadow-2xl shadow-black/60 backdrop-blur-md"
    >
      {toast.type === 'error' ? (
        <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
      ) : (
        <CheckCircle2 className="h-4 w-4 text-red-500 shrink-0" />
      )}
      <span>{toast.message}</span>
    </div>
  );
}
