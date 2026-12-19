import { useState } from 'react';
import { Search, UserCheck, Clock, AlertCircle } from 'lucide-react';
import { useGym } from '../../context/GymContext';
import StatusBadge from '../../components/common/StatusBadge';

export default function CheckInDesk() {
  const { members, attendanceLogs, checkInMember, toggleFeeStatus } = useGym();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredMembers = members.filter((m) => {
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (m.name || '').toLowerCase().includes(q) ||
      (m.id || '').toLowerCase().includes(q) ||
      (m.qrCodeId || '').toLowerCase().includes(q) ||
      (m.phone || '').includes(q);
    const matchesStatus = statusFilter === 'all' || m.feeStatus === statusFilter;
    return matchesQuery && matchesStatus;
  });

  const overdueCount = members.filter((m) => m.feeStatus === 'overdue').length;
  const dueCount = members.filter((m) => m.feeStatus === 'due').length;

  return (
    <div className="space-y-6">
      {/* Top Bar: Search & Filters */}
      <div className="flex flex-col gap-4 rounded-lg border border-zinc-800 bg-[#0D0D0F] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, ID (GA-1001), phone, or QR code..."
            className="w-full rounded-md border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-red-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All (${members.length})` },
            { id: 'paid', label: 'Paid' },
            { id: 'due', label: `Due (${dueCount})` },
            { id: 'overdue', label: `Overdue (${overdueCount})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`rounded-sm border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                statusFilter === item.id
                  ? 'border-red-600 bg-red-600 text-white'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Members Table */}
        <div className="lg:col-span-8 overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-zinc-800 bg-zinc-950/70 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Tier / Fee</th>
                  <th className="px-4 py-3">Streak</th>
                  <th className="px-4 py-3">Fee Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-zinc-500">
                      <AlertCircle className="mx-auto mb-2 h-5 w-5 text-zinc-600" />
                      No matching members found.
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((member) => (
                    <tr key={member.id} className="transition-colors hover:bg-zinc-900/50">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-white">{member.name}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-zinc-500">
                          {member.id} · {member.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-zinc-200">{member.tier}</div>
                        <div className="font-mono text-[11px] text-zinc-500">
                          Rs. {member.monthlyFee.toLocaleString()}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-white tabular-nums">
                        {member.streak}d
                        <span className="ml-1 text-[10px] font-normal text-zinc-500">
                          ({member.totalVisits})
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <StatusBadge status={member.feeStatus} />
                          <select
                            aria-label={`Update fee status for ${member.name}`}
                            value={member.feeStatus}
                            onChange={(e) => toggleFeeStatus(member.id, e.target.value)}
                            className="rounded-sm border border-zinc-800 bg-zinc-950 px-1.5 py-1 text-[10px] font-semibold uppercase text-zinc-300 focus:border-red-600 focus:outline-none"
                          >
                            <option value="paid">Paid</option>
                            <option value="due">Due</option>
                            <option value="overdue">Overdue</option>
                          </select>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => checkInMember(member.id)}
                          className="inline-flex items-center gap-1.5 rounded-sm bg-red-600 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-red-500"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Check In
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Check-In Feed */}
        <div className="lg:col-span-4 rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <h3 className="font-display flex items-center gap-2 text-2xl font-bold uppercase tracking-wide text-white leading-none">
              <Clock className="h-4 w-4 text-red-500" />
              Recent Check-Ins
            </h3>
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Live Log
            </span>
          </div>

          {attendanceLogs.length === 0 ? (
            <div className="mt-4 rounded-md border border-dashed border-zinc-800 px-4 py-6 text-center font-mono text-xs text-zinc-500">
              No check-ins recorded yet.
            </div>
          ) : (
            <ul className="mt-4 space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {attendanceLogs.map((log, idx) => {
                const memberId = log.memberId || log.member_id || '';
                const member = members.find((m) => m.id === memberId);
                const displayName =
                  log.memberName ||
                  log.member_name ||
                  member?.name ||
                  memberId ||
                  'Member';

                const rawTime =
                  log.timestamp ||
                  log.checked_in_at ||
                  log.created_at ||
                  log.createdAt ||
                  '';
                const displayTime = rawTime
                  ? Number.isNaN(Date.parse(rawTime))
                    ? rawTime
                    : new Date(rawTime).toLocaleString([], {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })
                  : '';

                return (
                  <li
                    key={log.id || `${memberId}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-md border border-zinc-800/80 bg-zinc-950 p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold text-white">
                        {displayName}
                      </div>
                      <div className="mt-0.5 truncate font-mono text-[10px] text-zinc-500">
                        {memberId}
                        {displayTime ? ` · ${displayTime}` : ''}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-sm border border-zinc-800 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-300">
                      {log.slot || 'EVENING'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
