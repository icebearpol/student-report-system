'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { getAllReports, Report } from '@/lib/reports';

type Place = 'published' | 'held' | 'removed';

const PLACE_STYLE: Record<Place, { label: string; style: string }> = {
  published: { label: 'Published', style: 'bg-green-50 text-green-700' },
  held: { label: 'Needs review', style: 'bg-amber-50 text-amber-700' },
  removed: { label: 'Removed', style: 'bg-red-50 text-red-700' },
};

function placeOf(report: Report): Place {
  if (report.removedAt) return 'removed';
  if (report.flagged) return 'held';
  return 'published';
}

function score(report: Report, terms: string[]) {
  const author: any = report.author;
  const title = report.title.toLowerCase();
  const location = (report.location || '').toLowerCase();
  const people = [author?.username, author?.fullName, author?.email, author?.studentId]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  const other = [
    report.description,
    (report.category || '').replace(/_/g, ' '),
    report.priority,
    (report.status || '').replace(/_/g, ' '),
    report.assignedTo,
    report.id,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  let total = 0;
  for (const term of terms) {
    let best = 0;
    if (title.includes(term)) best = 4;
    else if (location.includes(term)) best = 3;
    else if (people.includes(term)) best = 2;
    else if (other.includes(term)) best = 1;
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

export function GlobalSearch() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const loadedAt = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  const refresh = useCallback(() => {
    if (Date.now() - loadedAt.current < 20000) return;
    loadedAt.current = Date.now();
    setLoading(true);
    getAllReports(true)
      .then(setReports)
      .catch(() => {
        loadedAt.current = 0;
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const matches = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return [];
    return reports
      .map((r) => ({ r, s: score(r, terms) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s || new Date(b.r.createdAt).getTime() - new Date(a.r.createdAt).getTime())
      .map((x) => x.r);
  }, [query, reports]);

  const shown = matches.slice(0, 8);

  useEffect(() => {
    setActive(0);
  }, [query]);

  const go = (report: Report) => {
    setOpen(false);
    setQuery('');
    inputRef.current?.blur();
    router.push(`/reports/${report.id}`);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(shown.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter' && shown[active]) {
      e.preventDefault();
      go(shown[active]);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 focus-within:border-[#46C3DB] focus-within:bg-white">
        <Search className="h-4 w-4 shrink-0 text-slate-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            refresh();
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          placeholder="Search reports"
          className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="text-slate-400 hover:text-slate-700"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <kbd className="rounded border border-slate-200 bg-white px-1.5 text-[10px] text-slate-400">/</kbd>
        )}
      </div>

      {open && query.trim() && (
        <div className="absolute left-0 top-full z-50 mt-2 w-[28rem] max-w-[85vw] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          {shown.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-slate-400">
              {loading ? 'Searching...' : `No reports match "${query.trim()}".`}
            </p>
          ) : (
            <ul className="max-h-96 overflow-y-auto py-1">
              {shown.map((r, i) => {
                const place = PLACE_STYLE[placeOf(r)];
                const author: any = r.author;
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(r)}
                      className={`flex w-full items-start justify-between gap-3 px-4 py-2.5 text-left ${
                        i === active ? 'bg-slate-50' : ''
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-slate-900">{r.title}</span>
                        <span className="block truncate text-xs text-slate-500">
                          {r.location || 'No location'} • {author ? author.username || author.fullName : 'Guest'}
                        </span>
                      </span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${place.style}`}>
                        {place.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {shown.length > 0 && (
            <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-400">
              {matches.length > shown.length ? `Showing ${shown.length} of ${matches.length}. ` : ''}
              ↑ ↓ to move, Enter to open, Esc to close
            </p>
          )}
        </div>
      )}
    </div>
  );
}