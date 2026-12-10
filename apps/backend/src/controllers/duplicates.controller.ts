import { Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { aiEnabled, aiRequired, type DuplicateCandidate, type ModerationResult } from '../lib/aiModeration';
import { moderate, blockedMessage, removeUpload, UNAVAILABLE_MESSAGE, HOLD_MESSAGE } from '../lib/moderate';
import { readPhotos } from '../lib/photoRules';

const HOUR_MS = 60 * 60 * 1000;
const LOOKBACK_DAYS = 60;
const POOL_SIZE = 80;
const MAX_CANDIDATES = 8;
const CHECK_WINDOW_MS = 10 * 60 * 1000;
const CHECK_LIMIT = 20;
const MAP_ASPECT_Y = 1512 / 2459;
const CATEGORIES = ['maintenance', 'safety', 'facilities', 'it_support', 'other'];
const STOP_WORDS = new Set(['room', 'rm', 'bldg', 'building', 'floor', 'the', 'and', 'for', 'near', 'ang', 'sa', 'ug', 'og', 'na', 'mga', 'ako', 'ka', 'kay', 'nga']);
const checkHits = new Map<string, number[]>();

interface PoolItem {
  id: string;
  title: string;
  description: string;
  location: string | null;
  category: string | null;
  upvotes: number;
  status: string;
  mapX: number | null;
  mapY: number | null;
  createdAt: Date;
}

function checkLimited(key: string) {
  const now = Date.now();
  const recent = (checkHits.get(key) || []).filter((t) => now - t < CHECK_WINDOW_MS);
  recent.push(now);
  checkHits.set(key, recent);
  return recent.length > CHECK_LIMIT;
}

function words(text: string) {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2 && !STOP_WORDS.has(w))
  );
}

function overlap(a: Set<string>, b: Set<string>) {
  let count = 0;
  a.forEach((w) => {
    if (b.has(w)) count += 1;
  });
  return count;
}

function distanceLabel(
  ax?: number | null,
  ay?: number | null,
  bx?: number | null,
  by?: number | null
): DuplicateCandidate['distance'] {
  if (ax == null || ay == null || bx == null || by == null) return 'unknown';
  const d = Math.hypot(ax - bx, (ay - by) * MAP_ASPECT_Y);
  if (d < 0.03) return 'very close';
  if (d < 0.08) return 'nearby';
  return 'far';
}

async function buildCandidates(input: {
  title: string;
  description: string;
  location: string;
  category: string;
  mapX?: unknown;
  mapY?: unknown;
}): Promise<{ candidates: DuplicateCandidate[]; byId: Map<string, PoolItem> }> {
  const pool: PoolItem[] = await prisma.report.findMany({
    where: {
      removedAt: null,
      flagged: false,
      status: { not: 'resolved' },
      createdAt: { gte: new Date(Date.now() - LOOKBACK_DAYS * 24 * HOUR_MS) },
    },
    orderBy: { createdAt: 'desc' },
    take: POOL_SIZE,
    select: {
      id: true,
      title: true,
      description: true,
      location: true,
      category: true,
      upvotes: true,
      status: true,
      mapX: true,
      mapY: true,
      createdAt: true,
    },
  });

  const newWords = words(`${input.title} ${input.description}`);
  const newLocation = input.location.trim().toLowerCase();
  const newLocationWords = words(newLocation);
  const hasPin = typeof input.mapX === 'number' && typeof input.mapY === 'number';

  const scored = pool.map((r) => {
    let evidence = 0;
    const rLocation = (r.location || '').trim().toLowerCase();
    if (newLocation && rLocation === newLocation) evidence += 3;
    else if (overlap(newLocationWords, words(rLocation)) > 0) evidence += 2;

    if (hasPin) {
      const d = distanceLabel(input.mapX as number, input.mapY as number, r.mapX, r.mapY);
      if (d === 'very close' || d === 'nearby') evidence += 3;
    }

    evidence += Math.min(overlap(newWords, words(`${r.title} ${r.description}`)), 3);
    const bonus = input.category && r.category === input.category ? 1 : 0;
    return { item: r, evidence, score: evidence * 2 + bonus };
  });

  const shortlist = scored
    .filter((s) => s.evidence >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_CANDIDATES);

  const byId = new Map<string, PoolItem>();
  const candidates: DuplicateCandidate[] = shortlist.map(({ item }) => {
    byId.set(item.id, item);
    return {
      id: item.id,
      title: item.title,
      description: item.description,
      location: item.location || '',
      category: item.category || 'other',
      distance: hasPin ? distanceLabel(input.mapX as number, input.mapY as number, item.mapX, item.mapY) : 'unknown',
      ageHours: Math.max(0, Math.round((Date.now() - item.createdAt.getTime()) / HOUR_MS)),
    };
  });

  return { candidates, byId };
}

function describeModeration(ai: ModerationResult) {
  if (!aiEnabled) return { status: 'skipped' };
  if (ai.failed) {
    return aiRequired
      ? { status: 'unavailable', message: UNAVAILABLE_MESSAGE, canSubmit: false }
      : { status: 'unavailable', message: HOLD_MESSAGE, canSubmit: true };
  }
  if (ai.status === 'blocked') {
    return { status: 'blocked', message: blockedMessage(ai) };
  }
  if (ai.status === 'needs_review') {
    return { status: 'needs_review', message: ai.flagReason || "We couldn't confirm a campus problem from your photo." };
  }
  return { status: 'clean' };
}

export async function precheck(req: Request, res: Response) {
  const { title, description, location, category, mapX, mapY } = req.body;
  if (typeof title !== 'string' || typeof description !== 'string' || !title.trim() || !description.trim()) {
    return res.status(400).json({ error: 'Please describe the issue first.' });
  }

  const photos = readPhotos(req.body);
  if ('error' in photos) {
    return res.status(422).json({ error: photos.error });
  }

  const key = req.user ? `u:${req.user.sub}` : `ip:${req.ip}`;
  if (checkLimited(key)) {
    return res.status(429).json({ error: 'You are checking too often. Please wait a few minutes and try again.' });
  }

  const text = {
    title,
    description,
    location: String(location || ''),
    category: CATEGORIES.includes(category) ? (category as string) : 'other',
  };

  const built = aiEnabled
    ? await buildCandidates({ ...text, mapX, mapY })
    : { candidates: [] as DuplicateCandidate[], byId: new Map<string, PoolItem>() };

  const ai = await moderate({ ...text, imageUrls: photos.urls }, built.candidates);

  if (ai.status === 'blocked') {
    photos.urls.forEach((url) => removeUpload(url));
    await prisma.auditLog.create({
      data: { userId: req.user?.sub, action: 'ai_blocked_report', detail: ai.flagReason || ai.summary },
    });
  }

  let duplicate: {
    available: boolean;
    match?: {
      id: string;
      title: string;
      description: string;
      location: string | null;
      upvotes: number;
      status: string;
      createdAt: Date;
    } | null;
    confidence?: number;
    reason?: string;
  } = { available: false };

  if (aiEnabled && !ai.failed && ai.status === 'clean') {
    const picked = ai.duplicate ? built.byId.get(ai.duplicate.matchId) : undefined;
    duplicate =
      picked && ai.duplicate
        ? {
            available: true,
            match: {
              id: picked.id,
              title: picked.title,
              description: picked.description,
              location: picked.location,
              upvotes: picked.upvotes,
              status: picked.status,
              createdAt: picked.createdAt,
            },
            confidence: ai.duplicate.confidence,
            reason: ai.duplicate.reason,
          }
        : { available: true, match: null };
  }

  res.status(200).json({ moderation: describeModeration(ai), duplicate });
}