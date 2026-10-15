'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  RefreshCw,
  Lightbulb,
  Target,
  Eye,
  TrendingUp,
  TrendingDown,
  Minus,
  MapPin,
  Layers,
  ShieldCheck,
  Users,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { getInsights, Insights, InsightsPeriod } from '@/lib/reports';

const PERIODS: { id: InsightsPeriod; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'year', label: 'This year' },
];

const card = 'rounded-xl border border-[#c2c7ce] bg-white p-5 shadow-[0_-4px_20px_0_rgba(10,60,88,0.08)]';

function formatHours(hours: number | null) {
  if (hours === null) return '—';
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  if (hours < 48) return `${hours} hrs`;
  return `${(hours / 24).toFixed(1)} days`;
}

function BarList({
  items,
  empty,
  color = '#46C3DB',
}: {
  items: { label: string; count: number; extra?: string }[];
  empty: string;
  color?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  if (items.length === 0) return <p className="text-sm text-slate-400">{empty}</p>;
  return (
    <div className="space-y-3">
      {items.map((i) => (
        <div key={i.label}>
          <div className="flex justify-between text-sm">
            <span className="truncate pr-2 text-slate-700">{i.label}</span>
            <span className="shrink-0 font-medium text-slate-900">
              {i.count}
              {i.extra ? <span className="ml-1 font-normal text-slate-400">{i.extra}</span> : null}
            </span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full" style={{ width: `${(i.count / max) * 100}%`, backgroundColor: color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function TrendChart({ points }: { points: { label: string; count: number }[] }) {
  const max = Math.max(1, ...points.map((p) => p.count));
  const step = Math.max(1, Math.ceil(points.length / 12));
  return (
    <div>
      <div className="flex h-40 items-end gap-1">
        {points.map((p) => (
          <div key={p.label} className="flex h-full flex-1 items-end" title={`${p.label}: ${p.count}`}>
            <div
              className="w-full rounded-t bg-[#46C3DB]"
              style={{ height: `${p.count === 0 ? 0 : Math.max(4, (p.count / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-1">
        {points.map((p, i) => (
          <div key={p.label} className="flex-1 truncate text-center text-[10px] text-slate-400">
            {i % step === 0 ? p.label : ''}
          </div>
        ))}
      </div>
    </div>
  );
}

function Change({ value }: { value: number | null }) {
  if (value === null) return <span className="text-xs text-slate-400">No earlier data</span>;
  if (value === 0)
    return (
      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
        <Minus className="h-3 w-3" /> Same as before
      </span>
    );
  const up = value > 0;
  return (
    <span className={`inline-flex items-center gap-1 text-xs ${up ? 'text-amber-600' : 'text-green-600'}`}>
      {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {Math.abs(value)}% {up ? 'more' : 'fewer'} than the previous period
    </span>
  );
}

export default function InsightsPage() {
  const router = useRouter();
  const [period, setPeriod] = useState<InsightsPeriod>('week');
  const [data, setData] = useState<Insights | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(
    async (refresh = false) => {
      if (refresh) setRefreshing(true);
      try {
        const result = await getInsights(period, refresh);
        setData(result);
        setError('');
      } catch (e: any) {
        if (e?.message === 'SESSION_EXPIRED') router.push('/login');
        else setError(e?.message || 'Could not load insights.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [period, router]
  );

  useEffect(() => {
    setLoading(true);
    load();
    const interval = setInterval(() => load(), 60000);
    return () => clearInterval(interval);
  }, [load]);

  const updatedAt = data
    ? new Date(data.generatedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : '';

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0A3C58]">Insights</h1>
            <p className="mt-1 text-[#42474d]">What is being reported, where, and how well it is being handled.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="inline-flex gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
              {PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                    period === p.id ? 'bg-white text-[#0A3C58] shadow-sm' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => load(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {error && <div className="rounded-lg bg-[#ffdad6] px-4 py-3 text-sm text-[#93000a]">{error}</div>}

        {loading && !data ? (
          <p className="text-[#72787e]">Preparing your insights...</p>
        ) : data ? (
          <>
            <div className="rounded-xl bg-gradient-to-r from-[#0A3C58] to-[#46C3DB] p-6 text-white shadow-md">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/70">
                {data.label} • updated {updatedAt}
              </p>
              <p className="mt-2 text-xl font-semibold leading-snug">{data.narrative.headline}</p>
              {data.source === 'basic' && data.totals.reports > 0 && (
                <p className="mt-2 text-xs text-white/70">
                  Quick summary shown. The detailed analysis is busy and will return on the next refresh.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className={card}>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0A3C58]">
                  <Lightbulb className="h-4 w-4" /> What stands out
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {data.narrative.insights.length === 0 && <li className="text-slate-400">Nothing to report yet.</li>}
                  {data.narrative.insights.map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#46C3DB]" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={card}>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0A3C58]">
                  <Target className="h-4 w-4" /> Suggested actions
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {data.narrative.recommendations.length === 0 && <li className="text-slate-400">No actions suggested.</li>}
                  {data.narrative.recommendations.map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-green-500" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={card}>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0A3C58]">
                  <Eye className="h-4 w-4" /> Keep an eye on
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  {data.narrative.watch.length === 0 && <li className="text-slate-400">Nothing concerning right now.</li>}
                  {data.narrative.watch.map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <div className={card}>
                <p className="text-xs font-medium text-slate-500">Verified reports</p>
                <p className="mt-1 text-3xl font-bold text-[#0A3C58]">{data.totals.reports}</p>
                <div className="mt-1">
                  <Change value={data.totals.change} />
                </div>
              </div>
              <div className={card}>
                <p className="text-xs font-medium text-slate-500">Resolved</p>
                <p className="mt-1 text-3xl font-bold text-[#0A3C58]">{data.totals.resolutionRate}%</p>
                <p className="mt-1 text-xs text-slate-400">
                  {data.totals.resolved} of {data.totals.reports}
                </p>
              </div>
              <div className={card}>
                <p className="flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Clock className="h-3 w-3" /> Avg. time to resolve
                </p>
                <p className="mt-1 text-3xl font-bold text-[#0A3C58]">{formatHours(data.totals.avgResolutionHours)}</p>
              </div>
              <div className={card}>
                <p className="text-xs font-medium text-slate-500">Open right now</p>
                <p className="mt-1 text-3xl font-bold text-[#0A3C58]">{data.backlog.open}</p>
                <p className="mt-1 text-xs text-slate-400">
                  {data.backlog.open > 0 ? `Oldest waiting ${data.backlog.oldestDays} day(s)` : 'All caught up'}
                </p>
              </div>
              <div className={card}>
                <p className="text-xs font-medium text-slate-500">Waiting for your approval</p>
                <p className="mt-1 text-3xl font-bold text-[#0A3C58]">{data.totals.heldForReview}</p>
                <p className="mt-1 text-xs text-slate-400">{data.totals.removed} removed as false</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className={`${card} lg:col-span-2`}>
                <h2 className="text-sm font-semibold text-[#0A3C58]">Reports over time</h2>
                <div className="mt-4">
                  <TrendChart points={data.trend} />
                </div>
              </div>
              <div className={card}>
                <h2 className="text-sm font-semibold text-[#0A3C58]">By priority</h2>
                <div className="mt-4">
                  <BarList
                    items={data.byPriority.map((p) => ({ label: p.label, count: p.count, extra: `${p.percent}%` }))}
                    empty="No reports yet."
                    color="#0A3C58"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className={card}>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0A3C58]">
                  <Layers className="h-4 w-4" /> Types of issues
                </h2>
                <div className="mt-4">
                  <BarList
                    items={data.byCategory.map((c) => ({ label: c.label, count: c.count, extra: `${c.percent}%` }))}
                    empty="No reports yet."
                  />
                </div>
              </div>
              <div className={card}>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0A3C58]">
                  <Lightbulb className="h-4 w-4" /> Most common problems
                </h2>
                <p className="mt-1 text-xs text-slate-400">Similar reports grouped automatically.</p>
                <div className="mt-4">
                  <BarList
                    items={data.themes.map((t) => ({ label: t.name, count: t.count }))}
                    empty="Not enough reports to group yet."
                    color="#7c3aed"
                  />
                </div>
              </div>
              <div className={card}>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0A3C58]">
                  <MapPin className="h-4 w-4" /> Hotspots
                </h2>
                <div className="mt-4">
                  <BarList
                    items={data.locations.map((l) => ({ label: l.name, count: l.count }))}
                    empty="No locations yet."
                    color="#f59e0b"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className={card}>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0A3C58]">
                  <Users className="h-4 w-4" /> Most reliable reporters
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Only students with no removed reports and no urgent strikes.
                </p>
                <div className="mt-4 space-y-3">
                  {data.reporters.trusted.length === 0 && <p className="text-sm text-slate-400">No one yet.</p>}
                  {data.reporters.trusted.map((r, i) => (
                    <div key={r.id} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-slate-700">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e7f6fa] text-xs font-semibold text-[#0A3C58]">
                          {i + 1}
                        </span>
                        {r.name}
                      </span>
                      <span className="text-slate-500">
                        {r.genuine} verified{r.resolved > 0 ? `, ${r.resolved} resolved` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className={card}>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0A3C58]">
                  <AlertTriangle className="h-4 w-4" /> Needs attention
                </h2>
                <p className="mt-1 text-xs text-slate-400">Reports removed as false, or urgent strikes.</p>
                <div className="mt-4 space-y-3">
                  {data.reporters.attention.length === 0 && <p className="text-sm text-slate-400">No one. Nice.</p>}
                  {data.reporters.attention.map((r) => (
                    <div key={r.id} className="flex items-center justify-between text-sm">
                      <span className="text-slate-700">{r.name}</span>
                      <span className="text-red-600">
                        {r.removed} removed{r.strikes > 0 ? `, ${r.strikes} strike(s)` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <div className={card}>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-[#0A3C58]">
                  <ShieldCheck className="h-4 w-4" /> AI verification
                </h2>
                <p className="mt-1 text-xs text-slate-400">How often you agreed with the system.</p>
                <div className="mt-4 space-y-2 text-sm text-slate-700">
                  <div className="flex justify-between">
                    <span>Verified automatically</span>
                    <span className="font-medium">{data.review.verified}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sent to you for review</span>
                    <span className="font-medium">{data.review.sentToAdmin}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Check unavailable</span>
                    <span className="font-medium">{data.review.unavailable}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>You removed after it verified</span>
                    <span className="font-medium">{data.review.removedAfterVerified}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>You approved after it flagged</span>
                    <span className="font-medium">{data.review.approvedAfterReview}</span>
                  </div>
                  <div className="mt-3 rounded-lg bg-[#e7f6fa] p-3 text-center">
                    <p className="text-xs text-slate-500">Agreement with verified reports</p>
                    <p className="text-2xl font-bold text-[#0A3C58]">
                      {data.review.agreementRate === null ? '—' : `${data.review.agreementRate}%`}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
}