'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { holdReport, Report } from '@/lib/reports';

export function HoldPanel({
  report,
  onUpdated,
  onError,
}: {
  report: Report;
  onUpdated: (next: Report) => void;
  onError: (error: any) => void;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  if (report.removedAt || report.flagged) return null;

  const submit = async () => {
    setBusy(true);
    try {
      const next = await holdReport(report.id, reason.trim());
      onUpdated(next);
      setOpen(false);
      setReason('');
    } catch (e) {
      onError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-6 rounded-lg border border-green-200 bg-green-50 p-4">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-green-900">
        <Eye className="h-5 w-5" />
        Visible to students
      </h2>
      <p className="mt-1 text-sm text-green-800">
        This report is public. If the automatic check got it wrong, you can pull it back for another look. It
        disappears for other students, any campus alert for it is retracted, and the reporter is told it is being
        reviewed. It then waits in Needs Review, where you can approve it again.
      </p>

      {open ? (
        <div className="mt-3 space-y-3">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why? (optional, only administrators see this note)"
            maxLength={150}
            rows={2}
            className="w-full rounded-lg border border-green-200 bg-white px-4 py-2 text-sm text-slate-900 focus:border-green-400 focus:outline-none focus:ring-1 focus:ring-green-400"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={submit}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
            >
              <EyeOff className="h-4 w-4" />
              {busy ? 'Pulling back...' : 'Pull back for review'}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-green-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-green-100"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-50"
        >
          <EyeOff className="h-4 w-4" />
          Pull back for review
        </button>
      )}
    </div>
  );
}