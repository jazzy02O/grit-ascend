import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Calendar,
  Clock,
  Lock,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useGym } from '../../context/GymContext';

const STATUS_BADGE_STYLES = {
  paid: 'border-emerald-700/70 bg-emerald-950/40 text-emerald-300',
  due: 'border-amber-700/70 bg-amber-950/40 text-amber-300',
  pending: 'border-zinc-600 bg-zinc-900 text-zinc-200',
  overdue: 'border-red-700/70 bg-red-950/40 text-red-300',
};

export default function DigitalPass({ onOpenProfile }) {
  const { activeMember, access } = useGym();

  const feeStatus = (activeMember?.feeStatus || 'pending').toLowerCase();
  const tierLower = (activeMember?.tier || 'student').toLowerCase();
  const canUseQr = access ? access.canUseQr : feeStatus === 'paid' || feeStatus === 'due';
  const isDue = feeStatus === 'due';
  const isOverdue = feeStatus === 'overdue';
  const formattedFee = Number(activeMember?.monthlyFee || 0).toLocaleString();

  return (
    <div className="mx-auto max-w-md">
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F] shadow-2xl shadow-black/80">
        <div
          className={`h-1.5 w-full ${
            isOverdue ? 'bg-red-700' : feeStatus === 'paid' ? 'bg-emerald-500' : 'bg-red-600'
          }`}
        />

        <div className="p-6">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
            <div>
              <div className="font-display text-2xl font-extrabold uppercase leading-none tracking-wide text-white">
                Grit<span className="text-red-500">Ascend</span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                Digital Member Pass
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1 rounded-sm border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                STATUS_BADGE_STYLES[feeStatus] || STATUS_BADGE_STYLES.pending
              }`}
            >
              {canUseQr ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
              {feeStatus}
            </span>
          </div>

          {canUseQr && isDue && (
            <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-700/60 bg-amber-950/30 p-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                Your pass is still active. Please renew{' '}
                <strong>Rs. {formattedFee}</strong> before{' '}
                <strong className="font-mono">{activeMember.dueDate}</strong> to avoid a pass pause.
              </span>
            </div>
          )}

          {/* Scannable QR Code OR Locked Activation / Renewal Card */}
          {canUseQr ? (
            <div className="my-6 flex flex-col items-center justify-center rounded-md bg-white p-5">
              <QRCodeSVG
                value={activeMember.qrCodeId}
                size={180}
                level="M"
                includeMargin={false}
              />
              <div className="mt-3 font-mono text-xs font-bold tracking-widest text-zinc-900">
                {activeMember.qrCodeId}
              </div>
            </div>
          ) : (
            <div
              className={`my-6 flex flex-col items-center justify-center rounded-md border px-5 py-8 text-center ${
                isOverdue
                  ? 'border-red-700/60 bg-red-950/20'
                  : 'border-zinc-700 bg-zinc-950'
              }`}
            >
              <div
                className={`flex h-14 w-14 items-center justify-center rounded-full border ${
                  isOverdue
                    ? 'border-red-600/50 bg-red-950/50 text-red-400'
                    : 'border-zinc-700 bg-zinc-900 text-zinc-300'
                }`}
              >
                <Lock className="h-6 w-6" />
              </div>

              <h3 className="font-display mt-4 text-2xl font-extrabold uppercase leading-none text-white">
                {isOverdue ? 'Pass Paused — Overdue' : 'Pending Activation'}
              </h3>

              <p className="mt-2.5 text-xs leading-relaxed text-zinc-300">
                {isOverdue ? (
                  <>
                    Renew your <strong>{activeMember.tier} Pass</strong> (
                    <strong>Rs. {formattedFee}/mo</strong>) at the front desk to reactivate gym
                    entry. Your past workout logs and health history remain safe.
                  </>
                ) : (
                  <>
                    Pay <strong>Rs. {formattedFee}/mo</strong> for your{' '}
                    <strong>{activeMember.tier} Pass</strong> at the GritAscend front desk (cash or
                    show transfer receipt) and share your Member ID.
                  </>
                )}
              </p>

              <div className="mt-4 rounded-sm border border-zinc-700 bg-[#0D0D0F] px-4 py-1.5 font-mono text-sm font-bold tracking-widest text-white">
                {activeMember.id}
              </div>

              <p className="mt-3 font-mono text-[10px] text-zinc-500">
                Once the admin marks your status Paid, your QR pass unlocks automatically here.
              </p>
            </div>
          )}

          {/* Member Details */}
          <div className="space-y-3 border-t border-zinc-800 pt-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="uppercase tracking-wider text-zinc-500">Member Name</span>
              <span className="font-bold text-white">{activeMember.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="uppercase tracking-wider text-zinc-500">Member ID</span>
              <span className="font-mono font-semibold text-zinc-200">{activeMember.id}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="uppercase tracking-wider text-zinc-500">Tier</span>
              <span className="font-bold uppercase text-red-500">
                {activeMember.tier} Pass · Rs. {formattedFee}/mo
              </span>
            </div>
            {activeMember.requestedTier && (
              <div className="flex items-center justify-between text-[11px]">
                <span className="uppercase tracking-wider text-amber-400">Requested Switch</span>
                <span className="font-mono font-semibold text-amber-300">
                  {activeMember.requestedTier} Pass (pending desk)
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 uppercase tracking-wider text-zinc-500">
                <Calendar className="h-3.5 w-3.5" />
                {feeStatus === 'pending' ? 'Status' : 'Next Due Date'}
              </span>
              <span className="font-mono text-zinc-200">
                {feeStatus === 'pending'
                  ? 'Awaiting front-desk activation'
                  : activeMember.dueDate}
              </span>
            </div>
          </div>

          {onOpenProfile && (
            <button
              type="button"
              onClick={onOpenProfile}
              className="mt-4 w-full rounded-md border border-zinc-700 bg-zinc-950 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-200 hover:border-red-600 hover:text-white"
            >
              Change Pass / Edit Profile
            </button>
          )}

          {/* Slot Hours + Tier Coverage */}
          <div className="mt-5 rounded-md border border-zinc-800 bg-zinc-950 p-3 text-[11px] text-zinc-400">
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-zinc-200">
              <Clock className="h-3.5 w-3.5 text-red-500" />
              Operating Windows
            </div>
            <div className="mt-1.5 flex justify-between">
              <span>Morning: 6 AM – 10 AM</span>
              <span>Ladies: 10 AM – 2 PM</span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span>Evening: 4 PM – 11 PM</span>
              {tierLower === 'student' && (
                <span className="font-mono text-[10px] text-amber-400">
                  Community / Family only
                </span>
              )}
            </div>

            {tierLower === 'family' && (
              <div className="mt-2.5 flex items-start gap-1.5 border-t border-zinc-800 pt-2 text-[10px] text-zinc-400">
                <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-500" />
                <span>
                  Family Pass covers up to 3 household members. Additional linked QR passes are
                  currently managed at the front desk.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
