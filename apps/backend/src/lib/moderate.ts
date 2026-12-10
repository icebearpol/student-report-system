import fs from 'fs';
import path from 'path';
import { analyzeReport, type ModerationResult, type DuplicateCandidate } from './aiModeration';

export const UNAVAILABLE_MESSAGE =
  'Our verification system is busy or unavailable right now, so your report could not be checked. Please try again in a minute. If someone is in danger, use the Emergency screen to call campus security or 911.';

export const HOLD_MESSAGE =
  'Our verification system is busy right now. You can still submit your report: an administrator will review it first, and it will not be shown to other students until they approve it. If someone is in danger, use the Emergency screen instead.';

const SUCCESS_CACHE_MS = 30 * 60 * 1000;
const FAILURE_CACHE_MS = 45 * 1000;
const cache = new Map<string, { result: ModerationResult; at: number }>();

export function blockedMessage(_ai: ModerationResult) {
  return 'This report could not be accepted because a photo or the description looks inappropriate. Please submit clear photos of the actual campus issue.';
}

export function removeUpload(imageUrl?: string | null) {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return;
  const file = path.join(process.cwd(), 'uploads', path.basename(imageUrl));
  fs.promises.unlink(file).catch(() => {});
}

export async function moderate(
  input: {
    title: string;
    description: string;
    category: string;
    location: string;
    imageUrls?: string[];
  },
  candidates: DuplicateCandidate[] = []
): Promise<ModerationResult> {
  const key = `${(input.imageUrls || []).join(',')}|${input.title}|${input.description}|${input.category}|${input.location}`;
  const hit = cache.get(key);
  if (hit) {
    const ttl = hit.result.failed ? FAILURE_CACHE_MS : SUCCESS_CACHE_MS;
    if (Date.now() - hit.at < ttl) return hit.result;
  }

  const result = await analyzeReport(input, candidates);
  console.log(
    `[ai] status=${result.status} kind=${result.reviewKind ?? '-'} suggested=${result.suggestedPriority ?? '-'} reason=${result.flagReason ?? '-'} | ${result.summary}`
  );

  if (result.failed || result.status !== 'unchecked') {
    if (cache.size > 200) cache.delete(cache.keys().next().value as string);
    cache.set(key, { result, at: Date.now() });
  }
  return result;
}