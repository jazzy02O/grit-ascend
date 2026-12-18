import { QRCodeSVG } from 'qrcode.react';
import { Calendar, Clock, ShieldCheck } from 'lucide-react';
import { useGym } from '../../context/GymContext';

export default function DigitalPass() {
  const { activeMember } = useGym();

  return (
    <div className="mx-auto max-w-md">
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F] shadow-2xl shadow-black/80">
        <div className="h-1.5 w-full bg-red-600" />

        <div className="p-6">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
            <div>
              <div className="font-display text-2xl font-extrabold uppercase tracking-wide text-white leading-none">
                Grit<span className="text-red-500">Ascend</span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                Digital Member Pass
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-sm border border-zinc-700 bg-zinc-950 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-200">
              <ShieldCheck className="h-3.5 w-3.5 text-red-500" />
              {activeMember.feeStatus}
            </span>
          </div>

          {/* Scannable QR Code */}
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
              <span className="font-bold uppercase text-red-500">{activeMember.tier} Pass</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 uppercase tracking-wider text-zinc-500">
                <Calendar className="h-3.5 w-3.5" />
                Next Due Date
              </span>
              <span className="font-mono text-zinc-200">{activeMember.dueDate}</span>
            </div>
          </div>

          {/* Slot Hours */}
          <div className="mt-5 rounded-md border border-zinc-800 bg-zinc-950 p-3 text-[11px] text-zinc-400">
            <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-zinc-200">
              <Clock className="h-3.5 w-3.5 text-red-500" />
              Operating Windows
            </div>
            <div className="mt-1.5 flex justify-between">
              <span>Morning: 6 AM – 10 AM</span>
              <span>Ladies: 10 AM – 2 PM</span>
            </div>
            <div className="mt-1">Evening: 4 PM – 11 PM</div>
          </div>
        </div>
      </div>
    </div>
  );
}
