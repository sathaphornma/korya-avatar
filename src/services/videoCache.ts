import { CHARACTER_LIST } from '../data/characters';
import type { AvatarState } from '../types/avatar';

const STATES_PRIORITY: AvatarState[] = ['idle', 'speaking', 'happy', 'thinking', 'listening'];

const blobCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string>>();

export function getCachedVideoUrl(url: string): string {
  return blobCache.get(url) ?? url;
}

export async function prefetchVideoUrl(url: string): Promise<string> {
  const existing = blobCache.get(url);
  if (existing) return existing;

  const pending = inFlight.get(url);
  if (pending) return pending;

  const task = fetch(url)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.blob();
    })
    .then((blob) => {
      const objectUrl = URL.createObjectURL(blob);
      blobCache.set(url, objectUrl);
      inFlight.delete(url);
      return objectUrl;
    })
    .catch(() => {
      inFlight.delete(url);
      return url;
    });

  inFlight.set(url, task);
  return task;
}

let startedGlobalPreload = false;

/**
 * Warms all built-in transparent WebM clips (~4MB total) in priority order
 * (all idle clips first, then speaking/happy/thinking/listening) so character
 * and emotion transitions happen with 0ms network latency.
 */
export function warmAllAvatarVideos(onProgress?: () => void): void {
  if (startedGlobalPreload) return;
  startedGlobalPreload = true;

  const orderedUrls: string[] = [];
  for (const state of STATES_PRIORITY) {
    for (const char of CHARACTER_LIST) {
      orderedUrls.push(char.videos[state]);
    }
  }

  // Kick off idle clips immediately in parallel, then remaining clips
  const idleBatch = orderedUrls.slice(0, CHARACTER_LIST.length);
  const restBatch = orderedUrls.slice(CHARACTER_LIST.length);

  Promise.all(idleBatch.map((u) => prefetchVideoUrl(u))).then(() => {
    onProgress?.();
    Promise.all(restBatch.map((u) => prefetchVideoUrl(u))).then(() => {
      onProgress?.();
    });
  });
}
