import {
  ArrowRight,
  Clock,
  HeartPulse,
  Users,
  Wallet,
  Check,
  QrCode,
  Activity,
  Dumbbell,
} from 'lucide-react';
import { CROWD_SCHEDULE, PRICING_TIERS } from '../data/seedData';
import { useGym } from '../context/GymContext';

export default function LandingPage({ onNavigate, onEnterMember }) {
  const { equipment } = useGym();
  const workingCount = equipment.filter((e) => e.status === 'working').length;

  const handleJoin = () => {
    if (onNavigate) {
      onNavigate('member');
    } else if (onEnterMember) {
      onEnterMember();
    }
  };

  return (
    <main className="overflow-x-clip bg-[#050505]">
      {/* Hero Section */}
      <section className="relative border-b border-zinc-800/90 bg-athletic-grid">
        {/* Crisp top-edge crimson spotlight (no muddy brown blur) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-red-600 to-transparent" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(220,38,38,0.16),transparent_42%)]" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#050505]" />

        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-24">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-sm border-l-2 border-red-600 bg-zinc-900/90 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-200">
              <HeartPulse className="h-3.5 w-3.5 text-red-500" />
              Built for Public Health · Zero Luxury Markup
            </div>

            <h1 className="font-display mt-6 text-6xl font-extrabold uppercase tracking-tight text-white sm:text-7xl lg:text-[5.25rem] leading-[0.94]">
              Real Strength,
              <br />
              Built From{' '}
              <span className="italic text-red-600">Zero Barriers.</span>
            </h1>

            <p className="mt-6 max-w-xl text-sm text-zinc-400 sm:text-base leading-relaxed">
              GritAscend is a low-cost neighborhood community gym engineered to fight poor public
              health. Transparent pricing, beginner-safe workouts, budget local nutrition, live
              crowd levels, and instant QR check-in — starting at{' '}
              <span className="whitespace-nowrap font-mono font-semibold text-white">
                Rs. 1,500/mo
              </span>
              .
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleJoin}
                className="inline-flex items-center gap-2 rounded-md bg-red-600 px-6 py-3 text-sm font-bold uppercase tracking-wide text-white shadow-lg shadow-red-600/25 transition-all hover:bg-red-500 active:scale-[0.98]"
              >
                Join Now
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#pricing"
                className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-950 px-6 py-3 text-sm font-semibold uppercase tracking-wide text-zinc-200 transition-colors hover:border-red-600 hover:text-white"
              >
                See Pricing
              </a>
            </div>

            {/* Sharp Trust Metrics */}
            <div className="mt-10 grid grid-cols-3 gap-6 border-t border-zinc-800 pt-6 max-w-md">
              <div>
                <div className="font-display text-3xl font-extrabold text-white tabular-nums leading-none">
                  1,500
                </div>
                <div className="mt-1 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  PKR Student
                </div>
              </div>
              <div>
                <div className="font-display text-3xl font-extrabold text-red-500 tabular-nums leading-none">
                  {workingCount}/{equipment.length}
                </div>
                <div className="mt-1 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  Gear Ready
                </div>
              </div>
              <div>
                <div className="font-display text-3xl font-extrabold text-white tabular-nums leading-none">
                  3 Slots
                </div>
                <div className="mt-1 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                  Daily Windows
                </div>
              </div>
            </div>
          </div>

          {/* Right Live Crowd Card (Unified Monochrome + Crimson Palette) */}
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-lg border border-zinc-800 bg-[#0D0D0F] shadow-2xl shadow-black/80">
              <div className="h-1 w-full bg-red-600" />
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between border-b border-zinc-800/90 pb-4">
                  <div>
                    <h2 className="font-display flex items-center gap-2 text-2xl font-bold uppercase tracking-wide text-white leading-none">
                      <Activity className="h-4 w-4 text-red-500" />
                      Today&apos;s Crowd Forecast
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      Grey = Quiet · White = Moderate · Red = Peak
                    </p>
                  </div>
                  <span className="rounded-sm border border-zinc-700 bg-zinc-900 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-zinc-200">
                    Live
                  </span>
                </div>

                <div className="mt-5 space-y-3.5">
                  {CROWD_SCHEDULE.map((item) => {
                    const isBusy = item.status === 'Busy';
                    const isModerate = item.status === 'Moderate';

                    return (
                      <div key={item.hour} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="w-14 font-mono font-semibold text-white">
                            {item.hour}
                          </span>
                          <span className="flex-1 text-zinc-400 uppercase tracking-wide text-[11px]">
                            {item.slot}
                          </span>
                          <span
                            className={`font-mono font-semibold tabular-nums ${
                              isBusy ? 'text-red-500' : isModerate ? 'text-zinc-200' : 'text-zinc-500'
                            }`}
                          >
                            {item.occupancyPct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden bg-zinc-900">
                          <div
                            className={`h-full transition-all duration-500 ${
                              isBusy
                                ? 'bg-red-600'
                                : isModerate
                                ? 'bg-zinc-200'
                                : 'bg-zinc-600'
                            }`}
                            style={{ width: `${item.occupancyPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Public Health Mission */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-red-500">
            01 // The Mission
          </div>
          <h2 className="font-display mt-2 text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl leading-none">
            Fixing the real barriers to public health
          </h2>
          <p className="mt-3 text-sm text-zinc-400 sm:text-base">
            Low membership prices alone aren&apos;t enough. GritAscend tackles the exact reasons
            everyday beginners quit in their first 30 days.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {[
            {
              icon: Wallet,
              title: 'Zero Hidden Fees',
              desc: 'Flat student, community, and family rates in PKR with clear due dates—no surprise admission charges or locked contracts.',
            },
            {
              icon: Dumbbell,
              title: 'Beginner-Safe Guidance',
              desc: 'Simple, jargon-free starter routines built for modest gym equipment so first-timers walk in knowing exactly what to do.',
            },
            {
              icon: Users,
              title: 'Dedicated Inclusive Slots',
              desc: 'Structured Morning, Ladies-Only (10 AM–2 PM), and Evening windows with real-time crowd estimates for comfort and safety.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="group rounded-lg border border-zinc-800 bg-[#0D0D0F] p-6 transition-colors hover:border-red-600/60"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-md border border-red-600/30 bg-red-600/10 text-red-500">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-display mt-5 text-2xl font-bold uppercase tracking-wide text-white">
                {title}
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Transparent Pricing */}
      <section id="pricing" className="scroll-mt-20 border-t border-zinc-800/90 bg-[#0A0A0B]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto">
            <div className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-red-500">
              02 // Membership Plans
            </div>
            <h2 className="font-display mt-2 text-4xl font-extrabold uppercase tracking-tight text-white sm:text-5xl leading-none">
              Simple, Transparent Pricing
            </h2>
            <p className="mt-3 text-sm text-zinc-400">
              No admission fee. Pause or renew anytime right from the front desk.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.name}
                className={`relative flex flex-col overflow-hidden rounded-lg border p-6 transition-all ${
                  tier.featured
                    ? 'border-red-600 bg-[#100D0E] shadow-2xl shadow-red-600/10'
                    : 'border-zinc-800 bg-[#0D0D0F]'
                }`}
              >
                {tier.featured && (
                  <div className="absolute inset-x-0 top-0 h-1 bg-red-600" />
                )}
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
                    {tier.name}
                  </h3>
                  {tier.featured && (
                    <span className="rounded-sm bg-red-600 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                      Popular
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-zinc-400">{tier.tagline}</p>

                <div className="mt-6 flex items-baseline gap-1.5 border-b border-zinc-800 pb-5">
                  <span className="font-mono text-xs font-semibold text-zinc-500">PKR</span>
                  <span className="font-display text-5xl font-extrabold text-white tabular-nums leading-none">
                    {tier.price.toLocaleString()}
                  </span>
                  <span className="text-xs text-zinc-500">{tier.period}</span>
                </div>

                <ul className="mt-6 space-y-2.5 flex-1">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-sm text-zinc-300">
                      <Check className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={handleJoin}
                  className={`mt-7 inline-flex w-full items-center justify-center gap-2 rounded-md py-3 text-xs font-bold uppercase tracking-wider transition-colors ${
                    tier.featured
                      ? 'bg-red-600 text-white hover:bg-red-500'
                      : 'border border-zinc-700 bg-zinc-950 text-zinc-100 hover:border-red-600'
                  }`}
                >
                  <QrCode className="h-4 w-4" />
                  Join Now
                </button>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs font-medium uppercase tracking-wider text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-red-500" />
              Morning: 6:00 AM – 10:00 AM
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-red-500" />
              Ladies Only: 10:00 AM – 2:00 PM
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-red-500" />
              Evening: 4:00 PM – 11:00 PM
            </span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800 bg-[#050505] py-8 text-center font-mono text-[11px] uppercase tracking-wider text-zinc-500">
        GritAscend — Affordable Community Gym &amp; Public Health Platform · University Project Demo
      </footer>
    </main>
  );
}
