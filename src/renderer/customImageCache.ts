import type { CustomCritter } from '../types/race';

const imageCache = new Map<string, HTMLImageElement>();

export function syncCustomImages(critters: CustomCritter[]): void {
  const validIds = new Set(critters.map((c) => c.id));
  for (const key of imageCache.keys()) {
    if (!validIds.has(key)) {
      imageCache.delete(key);
    }
  }
  for (const c of critters) {
    if (!imageCache.has(c.id)) {
      const img = new Image();
      img.src = c.dataUrl;
      imageCache.set(c.id, img);
    }
  }
}

export function getCustomImage(id: string): HTMLImageElement | null {
  const img = imageCache.get(id);
  if (img && img.complete && img.naturalWidth > 0) {
    return img;
  }
  return null;
}
