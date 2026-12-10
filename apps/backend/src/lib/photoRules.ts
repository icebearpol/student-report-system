const MAX_PHOTOS = 3;
const MAX_AGE_HOURS = Number(process.env.PHOTO_MAX_AGE_HOURS) || 24;
const FUTURE_SLACK_MS = 10 * 60 * 1000;

export interface PhotoMeta {
  takenAt: string | null;
  source: 'camera' | 'gallery';
}

export function readPhotos(body: any): { error: string } | { urls: string[]; meta: PhotoMeta[] } {
  const raw: unknown[] = Array.isArray(body.imageUrls)
    ? body.imageUrls
    : typeof body.imageUrl === 'string'
    ? [body.imageUrl]
    : [];

  const urls: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.startsWith('/uploads/') && !urls.includes(item)) urls.push(item);
  }

  if (urls.length === 0) {
    return { error: 'Please add at least one photo of the issue.' };
  }
  if (urls.length > MAX_PHOTOS) {
    return { error: `You can attach up to ${MAX_PHOTOS} photos.` };
  }

  if (!Array.isArray(body.photoMeta)) {
    return { urls, meta: urls.map(() => ({ takenAt: null, source: 'gallery' as const })) };
  }

  const now = Date.now();
  const meta: PhotoMeta[] = urls.map((_, i) => {
    const entry = body.photoMeta[i] || {};
    const source: PhotoMeta['source'] = entry.source === 'camera' ? 'camera' : 'gallery';
    const parsed = typeof entry.takenAt === 'string' ? new Date(entry.takenAt) : null;
    const valid = parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : null;
    return { source, takenAt: source === 'camera' ? valid ?? new Date(now).toISOString() : valid };
  });

  for (const item of meta) {
    if (item.source === 'camera') continue;
    if (!item.takenAt) {
      return {
        error: "We couldn't confirm when one of your photos was taken. Please take a new photo with the camera.",
      };
    }
    const age = now - new Date(item.takenAt).getTime();
    if (age > MAX_AGE_HOURS * 60 * 60 * 1000 || age < -FUTURE_SLACK_MS) {
      return {
        error: `One of your photos was taken more than ${MAX_AGE_HOURS} hours ago. Please take a new photo, or choose one taken recently.`,
      };
    }
  }

  return { urls, meta };
}