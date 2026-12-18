import { useEffect, useState } from 'react';

import manifest from './art/manifest.json';
import { STAND_IN_ART } from './standIns';
import type { PageArt } from './types';

export type { PageArt, Region } from './types';

/*
 * Page drawings: Jenny's pages (converted from her SVGs by scripts/import-page.mjs into ./art) and the stand-ins drawn
 * in code until the rest arrive. Jenny's drawings are large, so each loads only when its page is picked; the stand-ins
 * are small and always there.
 */

/** Jenny's drawings, each its own file, fetched on first use. */
const loaders = import.meta.glob<PageArt>(['./art/*.json', '!./art/manifest.json'], { import: 'default' });
const loaderFor = (pageId: string) => loaders[`./art/${pageId}.json`];

/** Each of Jenny's pages' line art, alone and coarser, for the page picker's cards. */
const thumbnails = import.meta.glob<string>('./art/*.thumb.svg', { query: '?url', import: 'default', eager: true });

/** The card picture for a page, if it has one (Jenny's pages do; stand-ins show their title instead). */
export function pageThumbnail(pageId: string): string | undefined {
  return thumbnails[`./art/${pageId}.thumb.svg`];
}

/** A page's region ids (`r1`, `r2`, ... for Jenny's pages), known before its drawing has loaded. */
export function pageRegionIds(pageId: string): readonly string[] | undefined {
  const standIn = STAND_IN_ART[pageId];
  if (standIn) return standIn.regions.map((r) => r.id);
  const count = (manifest as Record<string, { regions: number } | undefined>)[pageId]?.regions;
  return count === undefined ? undefined : Array.from({ length: count }, (_, i) => `r${i + 1}`);
}

const loaded = new Map<string, PageArt>(Object.entries(STAND_IN_ART));
const loading = new Map<string, Promise<PageArt | undefined>>();

/** Start fetching a page's drawing (once), resolving to it; e.g. as soon as it's chosen, so it's ready to color. */
export function loadPageArt(pageId: string): Promise<PageArt | undefined> {
  const ready = loaded.get(pageId);
  if (ready) return Promise.resolve(ready);
  let pending = loading.get(pageId);
  if (!pending) {
    pending = (loaderFor(pageId)?.() ?? Promise.resolve(undefined)).then((art) => {
      if (art) loaded.set(pageId, art);
      return art;
    });
    loading.set(pageId, pending);
  }
  return pending;
}

/** Start loading a page's drawing as soon as it's known (the picker's current choice), so it's ready to color. */
export function usePreloadPage(pageId: string | null | undefined): void {
  useEffect(() => {
    if (pageId) void loadPageArt(pageId);
  }, [pageId]);
}

/** A page's drawing: right away if it's loaded (stand-ins always are), otherwise `null` until it arrives. */
export function usePageArt(pageId: string | null | undefined): PageArt | null {
  const [art, setArt] = useState<{ pageId: string; art: PageArt } | null>(null);
  const ready = pageId ? loaded.get(pageId) : undefined;
  useEffect(() => {
    if (!pageId || ready) return;
    let current = true;
    void loadPageArt(pageId).then((next) => {
      if (current && next) setArt({ pageId, art: next });
    });
    return () => {
      current = false;
    };
  }, [pageId, ready]);
  return ready ?? (art && art.pageId === pageId ? art.art : null);
}
