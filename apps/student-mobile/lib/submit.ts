import { getToken, request } from '@/lib/auth';
import type { PrecheckResult } from '@/lib/reports';

export interface PhotoMeta {
  takenAt: string | null;
  source: 'camera' | 'gallery';
}

interface ReportFields {
  title: string;
  description: string;
  location: string;
  category: string;
  imageUrls: string[];
  photoMeta: PhotoMeta[];
  mapX?: number;
  mapY?: number;
}

export interface SubmitInput extends ReportFields {
  priority: string;
  anonymous: boolean;
  confirmFlagged: boolean;
}

export interface SubmitResult {
  id: string;
  needsConfirmation?: boolean;
  reason?: string;
  summary?: string;
  notice?: string | null;
}

async function jsonHeaders() {
  const token = await getToken();
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
}

export async function precheckSubmission(input: ReportFields): Promise<PrecheckResult> {
  return request(
    '/reports/precheck',
    { method: 'POST', headers: await jsonHeaders(), body: JSON.stringify(input) },
    'report'
  );
}

export async function submitReport(input: SubmitInput): Promise<SubmitResult> {
  return request(
    '/reports',
    { method: 'POST', headers: await jsonHeaders(), body: JSON.stringify(input) },
    'report'
  );
}