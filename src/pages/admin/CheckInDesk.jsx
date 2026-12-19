import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import { TIER_OPTIONS, useGym } from '../../context/GymContext';
import { supabase } from '../../lib/supabase';

const SLOTS = ['Morning', 'Ladies', 'Evening'];
const FEE_STATUSES = ['pending', 'paid', 'due', 'overdue'];

const STATUS_BADGE = {
  paid: 'border-emerald-700/70 bg-emerald-950/40 text-emerald-300',
  due: 'border-amber-700/70 bg-amber-950/40 text-amber-300',
  pending: 'border-zinc-600 bg-zinc-900 text-zinc-200',
  overdue: 'border-red-700/70 bg-red-950/40 text-red-300',
};

const getTierFee = (tierLabel) => {
  const match = TIER_OPTIONS.find(
    (t) => t.key === String(tierLabel || '').toLowerCase()
  );
  return match ? match.fee : null;
};

const formatTimestamp = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function CheckInDesk() {
  const {
    members = [],
    checkIns = [],
    checkInMember,
    updateFeeStatus,
    approveTierChange,
    resetDemoData,
  } = useGym();

  const [scanInput, setScanInput] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('Evening');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const [busyMemberId, setBusyMemberId] = useState(null);
  const [checkingIn, setCheckingIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [banner, setBanner] = useState(null);

  const memberById = useMemo(() => {
    const map = new Map();
    members.forEach((m) => map.set(m.id, m));
    return map;
  }, [members]);

  const counts = useMemo(() => {
    const out = { all: members.length, pending: 0, paid: 0, due: 0, overdue: 0, requests: 0 };
    members.forEach((m) => {
      const s = String(m.feeStatus || 'pending').toLowerCase();
      if (s in out) out[s] += 1;
      if (m.requestedTier) out.requests += 1;
    });
    return out;
  }, [members]);

  const passRequests = useMemo(
    () => members.filter((m) => Boolean(m.requestedTier)),
    [members]
  );

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      const s = String(m.feeStatus || 'pending').toLowerCase();
      if (filter === 'requests' && !m.requestedTier) return false;
      if (filter !== 'all' && filter !== 'requests' && s !== filter) return false;

      if (!q) return true;
      return (
        String(m.name || '').toLowerCase().includes(q) ||
        String(m.id || '').toLowerCase().includes(q) ||
        String(m.phone || '').toLowerCase().includes(q) ||
        String(m.tier || '').toLowerCase().includes(q)
      );
    });
  }, [members, search, filter]);

  const showNotice = (type, text) => setBanner({ type, text });

  const handleRefresh = async () => {
    setRefreshing(true);
    await resetDemoData?.();
    setRefreshing(false);
  };

  const handleCheckInById = async (memberId, slotOverride) => {
    const slot = slotOverride || selectedSlot;
    setBanner(null);
    setBusyMemberId(memberId);
    const res = await checkInMember(memberId, slot);
    setBusyMemberId(null);

    if (res?.error) {
      showNotice('error', res.error.message);
      return;
    }

    const member = memberById.get(memberId);
    showNotice(
      'success',
      `Checked in ${member ? `${member.name} (${member.id})` : memberId} for ${slot} slot.`
    );
  };

  const handleQuickScanSubmit = async (e) => {
    e.preventDefault();
    setBanner(null);
    const raw = scanInput.trim().toLowerCase();
    if (!raw) return;

    const matched = members.find(
      (m) =>
        String(m.id || '').toLowerCase() === raw ||
        String(m.qrToken || '').toLowerCase() === raw ||
        String(m.qrCodeId || '').toLowerCase() === raw
    );

    if (!matched) {
      showNotice('error', `No member found matching "${scanInput.trim()}".`);
      return;
    }

    setCheckingIn(true);
    const res = await checkInMember(matched.id, selectedSlot);
    setCheckingIn(false);

    if (res?.error) {
      showNotice('error', res.error.message);
      return;
    }

    setScanInput('');
    showNotice(
      'success',
      `Checked in ${matched.name} (${matched.id}) for ${selectedSlot} slot.`
    );
  };

  const handleFeeChange = async (memberId, nextStatus) => {
    setBanner(null);
    setBusyMemberId(memberId);
    const res = await updateFeeStatus(memberId, nextStatus);
    setBusyMemberId(null);

    if (res?.error) {
      showNotice('error', `Fee update failed: ${res.error.message}`);
      return;
    }

    const member = memberById.get(memberId);
    const dueNote = res?.dueDate ? ` Next due date: ${res.dueDate}.` : '';
    showNotice(
      'success',
      `${member?.name || memberId} status updated to ${nextStatus.toUpperCase()}.${dueNote}`
    );
  };

  const handleApproveTier = async (memberId) => {
    setBanner(null);
    const target = memberById.get(memberId);
    setBusyMemberId(memberId);
    const res = await approveTierChange(memberId);
    setBusyMemberId(null);

    if (res?.error) {
      showNotice('error', `Could not approve pass change: ${res.error.message}`);
      return;
    }

    const newFee = getTierFee(target?.requestedTier);
    showNotice(
      'success',
      `${target?.name || memberId} switched to ${target?.requestedTier} Pass${
        newFee ? ` (Rs. ${newFee.toLocaleString()}/mo)` : ''
      }.`
    );
  };

  const handleDeclineTier = async (memberId) => {
    setBanner(null);
    const target = memberById.get(memberId);
    setBusyMemberId(memberId);
    const { error } = await supabase
      .from('profiles')
      .update({ requested_tier: null })
      .eq('member_id', memberId);

    if (error) {
      setBusyMemberId(null);
      showNotice('error', `Could not decline pass request: ${error.message}`);
      return;
    }

    await resetDemoData?.();
    setBusyMemberId(null);
    showNotice(
      'success',
      `Declined pass change request for ${target?.name || memberId}. Current pass unchanged.`
    );
  };

  const filterButtons = [
    { id: 'all', label: `All (${counts.all})` },
    { id: 'pending', label: `Pending (${counts.pending})` },
    { id: 'paid', label: `Paid (${counts.paid})` },
    { id: 'due', label: `Due (${counts.due})` },
    { id: 'overdue', label: `Overdue (${counts.overdue})` },
    { id: 'requests', label: `Pass Requests (${counts.requests})` },
  ];

  return (
    <div className="space-y-6">
      {/* Banner */}
      {banner && (
        <div
          className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs ${
            banner.type === 'error'
              ? 'border-red-700/60 bg-red-950/30 text-red-200'
              : 'border-emerald-700/60 bg-emerald-950/30 text-emerald-200'
          }`}
        >
          <span className="flex items-start gap-2">
            {banner.type === 'error' ? (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            )}
            <span>{banner.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="font-mono text-[10px] uppercase tracking-wider text-zinc-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ==================== PENDING PASS CHANGE REQUESTS ==================== */}
      {passRequests.length > 0 && (
        <section className="overflow-hidden rounded-lg border border-amber-700/60 bg-amber-950/15">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-700/40 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Ticket className="h-4 w-4 text-amber-400" />
              <h2 className="font-display text-xl font-extrabold uppercase leading-none text-white">
                Pending Pass Change Requests ({passRequests.length})
              </h2>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300">
              Confirm fee difference before approving
            </span>
          </div>

          <div className="divide-y divide-amber-700/30">
            {passRequests.map((m) => {
              const requestedFee = getTierFee(m.requestedTier);
              const isBusy = busyMemberId === m.id;
              return (
                <div
                  key={m.id}
                  className="flex flex-col items-start justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white">{m.name}</span>
                      <span className="rounded-sm border border-zinc-700 bg-zinc-950 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">
                        {m.id}
                      </span>
                      {m.phone && (
                        <span className="font-mono text-[11px] text-zinc-400">{m.phone}</span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                      <span className="text-zinc-300">
                        {m.tier} (Rs. {Number(m.monthlyFee || 0).toLocaleString()}/mo)
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-amber-400" />
                      <span className="font-bold text-amber-300">
                        {m.requestedTier} Pass
                        {requestedFee ? ` (Rs. ${requestedFee.toLocaleString()}/mo)` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleApproveTier(m.id)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-emerald-500 disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDeclineTier(m.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-zinc-300 hover:border-red-600 hover:text-red-300 disabled:opacity-60"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== QUICK CHECK-IN BAR ==================== */}
      <section className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-red-500">
              <QrCode className="h-3.5 w-3.5" />
              Front Desk Scanner
            </div>
            <h2 className="font-display mt-1 text-2xl font-extrabold uppercase leading-none text-white">
              Quick Check-In
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {SLOTS.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setSelectedSlot(slot)}
                className={`rounded-sm border px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
                  selectedSlot === slot
                    ? 'border-red-600 bg-red-600 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-white'
                }`}
              >
                {slot}
              </button>
            ))}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              title="Refresh data"
              className="ml-1 inline-flex items-center justify-center rounded-sm border border-zinc-800 bg-zinc-950 p-1.5 text-zinc-400 hover:border-zinc-600 hover:text-white disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleQuickScanSubmit}
          className="mt-4 flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={scanInput}
            onChange={(e) => setScanInput(e.target.value)}
            placeholder="Scan QR token or enter Member ID (e.g. GA-1001)"
            className="flex-1 rounded-md border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-zinc-600 focus:border-red-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={checkingIn || !scanInput.trim()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-md bg-red-600 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-red-500 disabled:opacity-60"
          >
            {checkingIn ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            Check In ({selectedSlot})
          </button>
        </form>
      </section>

      {/* ==================== MEMBERS + LIVE FEED GRID ==================== */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Member Directory */}
        <section className="overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F] xl:col-span-8">
          <div className="space-y-3 border-b border-zinc-800 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-red-500" />
                <h2 className="font-display text-2xl font-extrabold uppercase leading-none text-white">
                  Members ({filteredMembers.length})
                </h2>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, ID, phone..."
                  className="w-full rounded-md border border-zinc-800 bg-zinc-950 py-2 pl-8 pr-3 text-xs text-white placeholder:text-zinc-600 focus:border-red-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {filterButtons.map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setFilter(btn.id)}
                  className={`rounded-sm border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
                    filter === btn.id
                      ? 'border-red-600 bg-red-600/15 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-zinc-800 bg-zinc-950/60 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Pass / Requests</th>
                  <th className="px-4 py-3">Visits</th>
                  <th className="px-4 py-3">Fee Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center font-mono text-xs text-zinc-500"
                    >
                      No members match your current filter.
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((m) => {
                    const status = String(m.feeStatus || 'pending').toLowerCase();
                    const isBusy = busyMemberId === m.id;
                    const metaParts = [];
                    if (m.gender && m.gender !== 'prefer_not_to_say') {
                      metaParts.push(m.gender === 'male' ? 'M' : 'F');
                    }
                    if (m.age != null) metaParts.push(`${m.age}y`);

                    return (
                      <tr key={m.id} className="hover:bg-zinc-900/40">
                        <td className="px-4 py-3">
                          <div className="font-bold text-white">{m.name}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-[10px] text-zinc-400">
                            <span>{m.id}</span>
                            {metaParts.length > 0 && (
                              <span className="text-zinc-500">{metaParts.join(' · ')}</span>
                            )}
                            {m.phone && <span className="text-zinc-500">{m.phone}</span>}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-bold uppercase text-zinc-200">
                            {m.tier} ·{' '}
                            <span className="font-mono text-red-500">
                              Rs. {Number(m.monthlyFee || 0).toLocaleString()}
                            </span>
                          </div>
                          {m.requestedTier && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span className="rounded-sm border border-amber-700/70 bg-amber-950/40 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-amber-300">
                                Req: {m.requestedTier}
                              </span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleApproveTier(m.id)}
                                title="Approve pass change"
                                className="rounded-sm bg-emerald-600 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white hover:bg-emerald-500 disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeclineTier(m.id)}
                                title="Decline pass change"
                                className="rounded-sm border border-zinc-700 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-zinc-300 hover:border-red-600 hover:text-red-300 disabled:opacity-50"
                              >
                                Decline
                              </button>
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 font-mono tabular-nums text-zinc-300">
                          <div>{m.totalVisits ?? 0} total</div>
                          <div className="text-[10px] text-zinc-500">
                            {m.streak ?? 0}d streak
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <select
                            value={status}
                            disabled={isBusy}
                            onChange={(e) => handleFeeChange(m.id, e.target.value)}
                            className={`rounded-sm border px-2 py-1 font-mono text-[10px] font-bold uppercase focus:outline-none disabled:opacity-60 ${
                              STATUS_BADGE[status] || STATUS_BADGE.pending
                            }`}
                          >
                            {FEE_STATUSES.map((s) => (
                              <option
                                key={s}
                                value={s}
                                className="bg-zinc-950 text-white"
                              >
                                {s}
                              </option>
                            ))}
                          </select>
                          {m.dueDate && (
                            <div className="mt-1 font-mono text-[9px] text-zinc-500">
                              Due: {m.dueDate}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {(status === 'pending' || status === 'overdue') && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleFeeChange(m.id, 'paid')}
                                className="rounded-md bg-emerald-600 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-white hover:bg-emerald-500 disabled:opacity-50"
                              >
                                {status === 'pending' ? 'Activate' : 'Mark Paid'}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleCheckInById(m.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase text-zinc-200 hover:border-red-600 hover:text-white disabled:opacity-50"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                'Check In'
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Live Check-In Feed */}
        <section className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5 xl:col-span-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-red-500" />
              <h2 className="font-display text-2xl font-extrabold uppercase leading-none text-white">
                Recent Check-Ins
              </h2>
            </div>
            <span className="font-mono text-[10px] uppercase text-zinc-500">
              {checkIns.length} shown
            </span>
          </div>

          {checkIns.length === 0 ? (
            <div className="mt-4 rounded-md border border-dashed border-zinc-800 px-4 py-8 text-center font-mono text-xs text-zinc-500">
              No check-ins logged yet.
            </div>
          ) : (
            <ul className="mt-4 max-h-[520px] space-y-2.5 overflow-y-auto pr-1">
              {checkIns.map((log, idx) => {
                const member = memberById.get(log.member_id);
                return (
                  <li
                    key={log.id || `${log.member_id}-${log.checked_in_at}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-md border border-zinc-800/80 bg-zinc-950 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-bold text-white">
                        {member?.name || log.member_id}
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-zinc-400">
                        {log.member_id} · {formatTimestamp(log.checked_in_at)}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-sm border border-zinc-700 bg-[#0D0D0F] px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-zinc-300">
                      {log.slot || 'Evening'}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
