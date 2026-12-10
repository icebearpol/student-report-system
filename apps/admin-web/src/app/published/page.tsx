'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Search, ThumbsUp, MapPin, ShieldCheck, UserCheck } from 'lucide-react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { StatusBadge, PriorityBadge } from '@/components/Badge';
import { getAllReports, holdReport, Report } from '@/lib/reports';

const CATEGORIES = ['maintenance', 'safety', 'facilities', 'it_support', 'other'];

const CATEGORY_LABELS: Record<string, string> = {
  maintenance: 'Maintenance',
  safety: 'Safety',
  facilities: 'Facilities',
  it_support: 'IT Support',
  other: 'Other',
};

const card = 'rounded-xl border border-[#c2c7ce] bg-white p-5 shadow-[0_-4px_20px_0_rgba(10,60,88,0.08)]';

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function PublishedPage() {
  const router = useRouter();
  const [all, setAll] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'newest' | 'upvotes'>('newest');
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    getAllReports(true)
      .then((reports) => {
        setAll(reports);
        setError('');
      })
      .catch((e) => {
        if (e?.message === 'SESSION_EXPIRED') router.push('/login');
        else setError(e?.message || 'Could not load reports.');
      })
      .finally(() => setLoading(false));
  }, [router]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 15000);
    window.addEventListener('focus', load);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', load);
    };
  }, [load]);

  const visible = useMemo(() => all.filter((r) => !r.removedAt && !r.flagged), [all]);

  const stats = useMemo(() => {
    const automatic = visible.filter((r) => r.aiStatus === 'clean').length;
    return {
      total: visible.length,
      automatic,
      byAdmin: visible.length - automatic,
      open: visible.filter((r) => r.status !== 'resolved').length,
      resolved: visible.filter((r) => r.status === 'resolved').length,
    };
  }, [visible]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    visible.forEach((r) => {
      const key = r.category || 'other';
      counts[key] = (counts[key] || 0) + 1;
    });
    return counts;
  }, [visible]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visible
      .filter((r) => category === 'all' || (r.category || 'other') === category)
      .filter((r) => status === 'all' || r.status === status)
      .filter(
        (r) =>
          !q ||
          r.title.toLowerCase().includes(q) ||
          (r.location || '').toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q)
      )
      .sort((a, b) =>
        sort === 'upvotes'
          ? (b.upvotes || 0) - (a.upvotes || 0)
          : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [visible, category, status, query, sort]);

  const pullBack = async (report: Report) => {
    const ok = window.confirm(
      `Pull back "${report.title}"?\n\nIt will disappear for students and wait in Needs Review. The reporter will be told it is being reviewed, and any campus alert for it will be retracted.`
    );
    if (!ok) return;
    setBusyId(report.id);
    setError('');
    try {
      await holdReport(report.id, '');
      setAll((prev) => prev.map((r) => (r.id === report.id ? { ...r, flagged: true } : r)));
    } catch (e: any) {
      if (e?.message === 'SESSION_EXPIRED') router.push('/login');
      else setError(e?.message || 'Could not pull this report back.');
    } finally {
      setBusyId(null);
    }
  };

  const tab = (id: string, label: string, count: number) => (
    <button
      key={id}
      type="button"
      onClick={() => setCategory(id)}
      className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
        category === id ? 'bg-white text-[#0A3C58] shadow-sm' : 'text-slate-500 hover:text-slate-800'
      }`}
    >
      {label}
      <span
        className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] ${
          category === id ? 'bg-[#0A3C58] text-white' : 'bg-slate-200 text-slate-600'
        }`}
      >
        {count}
      </span>
    </button>
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#0A3C58]">Published Reports</h1>
          <p className="mt-1 text-[#42474d]">
            Everything students can see right now. If a report should not be public, pull it back.
          </p>
        </div>

        {error && <div className="rounded-lg bg-[#ffdad6] px-4 py-3 text-sm text-[#93000a]">{error}</div>}

        {loading ? (
          <p className="text-[#72787e]">Loading...</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <div className={card}>
                <p className="flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Eye className="h-3.5 w-3.5" /> Visible now
                </p>
                <p className="mt-1 text-3xl font-bold text-[#0A3C58]">{stats.total}</p>
              </div>
              <div className={card}>
                <p className="flex items-center gap-1 text-xs font-medium text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified automatically
                </p>
                <p className="mt-1 text-3xl font-bold text-[#0A3C58]">{stats.automatic}</p>
              </div>
              <div className={card}>
                <p className="flex items-center gap-1 text-xs font-medium text-slate-500">
                  <UserCheck className="h-3.5 w-3.5" /> Approved by you
                </p>
                <p className="mt-1 text-3xl font-bold text-[#0A3C58]">{stats.byAdmin}</p>
              </div>
              <div className={card}>
                <p className="text-xs font-medium text-slate-500">Still open</p>
                <p className="mt-1 text-3xl font-bold text-[#0A3C58]">{stats.open}</p>
              </div>
              <div className={card}>
                <p className="text-xs font-medium text-slate-500">Resolved</p>
                <p className="mt-1 text-3xl font-bold text-[#0A3C58]">{stats.resolved}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                {tab('all', 'All', stats.total)}
                {CATEGORIES.map((c) => tab(c, CATEGORY_LABELS[c], categoryCounts[c] || 0))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-[220px] flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search title, location or description"
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-[#46C3DB] focus:outline-none focus:ring-1 focus:ring-[#46C3DB]"
                  />
                </div>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="all">Any status</option>
                  <option value="pending">Pending</option>
                  <option value="in_review">In review</option>
                  <option value="resolved">Resolved</option>
                </select>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as 'newest' | 'upvotes')}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="newest">Newest first</option>
                  <option value="upvotes">Most upvoted</option>
                </select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-400 shadow-sm">
                {visible.length === 0
                  ? 'Nothing is visible to students yet. Approve a report from Needs Review to publish it.'
                  : 'No published reports match these filters.'}
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((r) => {
                  const automatic = r.aiStatus === 'clean';
                  const author = r.author as any;
                  return (
                    <div key={r.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <Link href={`/reports/${r.id}`} className="font-semibold text-slate-900 hover:underline">
                            {r.title}
                          </Link>
                          <p className="mt-1 line-clamp-2 text-sm text-slate-600">{r.description}</p>
                          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {r.location || 'No location'}
                            </span>
                            <span>
                              By {author ? author.username || author.fullName : 'a guest'}
                              {r.anonymous && author ? ' (anonymous to students)' : ''}
                            </span>
                            <span>Submitted {formatDateTime(r.createdAt)}</span>
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {r.priority && <PriorityBadge priority={r.priority as any} />}
                          <StatusBadge status={r.status} />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                            {CATEGORY_LABELS[r.category || 'other'] || r.category}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
                              automatic ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {automatic ? <ShieldCheck className="h-3 w-3" /> : <UserCheck className="h-3 w-3" />}
                            {automatic ? 'Verified automatically' : 'Approved by you'}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                            <ThumbsUp className="h-3 w-3" />
                            {r.upvotes || 0}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/reports/${r.id}`}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Open
                          </Link>
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={() => pullBack(r)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-50"
                          >
                            <EyeOff className="h-3.5 w-3.5" />
                            {busyId === r.id ? 'Pulling back...' : 'Pull back'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}