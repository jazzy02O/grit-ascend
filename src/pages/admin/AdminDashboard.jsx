import { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';
import {
  LayoutDashboard,
  UserCheck,
  Wrench,
  Users,
  Wallet,
  TrendingUp,
  Activity,
} from 'lucide-react';
import { useGym } from '../../context/GymContext';
import { CROWD_SCHEDULE, WEEKLY_ATTENDANCE_TREND } from '../../data/seedData';
import CheckInDesk from './CheckInDesk';
import EquipmentBoard from './EquipmentBoard';

function ChartTooltip({ active, payload, label, suffix = '' }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs shadow-xl">
      <div className="font-mono font-bold text-white">{label}</div>
      <div className="mt-0.5 font-mono text-red-500">
        {payload[0].value}
        {suffix}
      </div>
    </div>
  );
}

export default function AdminDashboard({ activeTab = 'analytics', onTabChange }) {  
    const { members, equipment, attendanceLogs } = useGym();
    const tab = activeTab;
    const setTab = (nextTab) => onTabChange?.(nextTab);
    
  const paidMembers = members.filter((m) => m.feeStatus === 'paid');
  const monthlyRevenue = paidMembers.reduce((sum, m) => sum + m.monthlyFee, 0);
  const avgStreak = Math.round(
    members.reduce((sum, m) => sum + m.streak, 0) / Math.max(1, members.length)
  );
  const workingEq = equipment.filter((e) => e.status === 'working').length;

  const tabs = [
    { id: 'impact', label: 'Impact Analytics', icon: LayoutDashboard },
    { id: 'checkin', label: 'Check-In Desk', icon: UserCheck },
    { id: 'equipment', label: 'Equipment Board', icon: Wrench },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Sub-nav */}
      <div className="flex flex-col gap-5 border-b border-zinc-800 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-red-500">
            Operations &amp; Public Health Desk
          </div>
          <h1 className="font-display mt-1 text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl leading-none">
            Admin Command Center
          </h1>
        </div>

        <nav className="flex flex-wrap gap-1.5">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? 'border-red-600 bg-red-600 text-white'
                    : 'border-zinc-800 bg-[#0D0D0F] text-zinc-400 hover:border-zinc-600 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Views */}
      <div className="mt-8">
        {tab === 'impact' && (
          <div className="space-y-6">
            {/* KPI Row */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Active Members
                  <Users className="h-4 w-4 text-red-500" />
                </div>
                <div className="font-display mt-2 text-4xl font-extrabold text-white tabular-nums leading-none">
                  {members.length}
                </div>
                <div className="mt-1 font-mono text-[10px] text-zinc-500">
                  {paidMembers.length} paid · {attendanceLogs.length} check-ins logged
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Collected Revenue
                  <Wallet className="h-4 w-4 text-red-500" />
                </div>
                <div className="font-display mt-2 text-4xl font-extrabold text-white tabular-nums leading-none">
                  Rs. {monthlyRevenue.toLocaleString()}
                </div>
                <div className="mt-1 font-mono text-[10px] text-zinc-500">
                  Current paid cycle (PKR)
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Avg Consistency
                  <TrendingUp className="h-4 w-4 text-red-500" />
                </div>
                <div className="font-display mt-2 text-4xl font-extrabold text-red-500 tabular-nums leading-none">
                  {avgStreak} Days
                </div>
                <div className="mt-1 font-mono text-[10px] text-zinc-500">
                  Active member streak average
                </div>
              </div>

              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-5">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                  Gear Uptime
                  <Activity className="h-4 w-4 text-red-500" />
                </div>
                <div className="font-display mt-2 text-4xl font-extrabold text-white tabular-nums leading-none">
                  {workingEq}/{equipment.length}
                </div>
                <div className="mt-1 font-mono text-[10px] text-zinc-500">
                  Synced live to Member App
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Weekly Attendance Bar Chart */}
              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-6">
                <div className="border-b border-zinc-800 pb-4">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-red-500">
                    Public Health Engagement
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-bold uppercase tracking-wide text-white leading-none">
                    Weekly Community Visits
                  </h2>
                </div>
                <div className="mt-6 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={WEEKLY_ATTENDANCE_TREND}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                      <XAxis
                        dataKey="day"
                        stroke="#71717a"
                        tick={{ fill: '#a1a1aa', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                        axisLine={{ stroke: '#27272a' }}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="#71717a"
                        tick={{ fill: '#a1a1aa', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={<ChartTooltip suffix=" visits" />}
                        cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      />
                      <Bar dataKey="visits" radius={[3, 3, 0, 0]} fill="#dc2626" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Peak Occupancy Chart */}
              <div className="rounded-lg border border-zinc-800 bg-[#0D0D0F] p-6">
                <div className="border-b border-zinc-800 pb-4">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-red-500">
                    Capacity Planning
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-bold uppercase tracking-wide text-white leading-none">
                    Peak Hour Occupancy (%)
                  </h2>
                </div>
                <div className="mt-6 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={CROWD_SCHEDULE}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                      <XAxis
                        dataKey="hour"
                        stroke="#71717a"
                        tick={{ fill: '#a1a1aa', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                        axisLine={{ stroke: '#27272a' }}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[0, 100]}
                        stroke="#71717a"
                        tick={{ fill: '#a1a1aa', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        content={<ChartTooltip suffix="%" />}
                        cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                      />
                      <Bar dataKey="occupancyPct" radius={[3, 3, 0, 0]}>
                        {CROWD_SCHEDULE.map((entry) => (
                          <Cell
                            key={entry.hour}
                            fill={
                              entry.status === 'Busy'
                                ? '#dc2626'
                                : entry.status === 'Moderate'
                                ? '#e4e4e7'
                                : '#52525b'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'checkin' && <CheckInDesk />}
        {tab === 'equipment' && <EquipmentBoard />}
      </div>
    </div>
  );
}
