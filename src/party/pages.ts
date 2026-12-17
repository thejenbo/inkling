import { STAND_IN_ART } from '../pages/standIns';
import type { Category, Page } from './types';

/**
 * PLACEHOLDER catalog so the simulation can pick and paint pages before the real artwork exists. Each page's region
 * ids come from its stand-in drawing (src/pages/standIns.ts). Replace with Jenny's coloring pages (each one's SVG
 * region ids, category and simple/intricate tag) when they arrive.
 */
function placeholder(id: string, title: string, category: Category, detail: Page['detail']): Page {
  const art = STAND_IN_ART[id];
  if (!art) throw new Error(`No stand-in art for page ${id}`);
  return { id, title, category, detail, regionIds: art.regions.map((r) => `${id}-${r.id}`) };
}

export const PLACEHOLDER_PAGES: readonly Page[] = [
  placeholder('fox', 'Fox', 'animals', 'simple'),
  placeholder('owl', 'Owl', 'animals', 'intricate'),
  placeholder('whale', 'Whale', 'animals', 'simple'),
  placeholder('tulips', 'Tulips', 'plants', 'simple'),
  placeholder('monstera', 'Monstera', 'plants', 'intricate'),
  placeholder('cactus', 'Cactus', 'plants', 'simple'),
  placeholder('mandala', 'Mandala', 'patterns', 'intricate'),
  placeholder('waves', 'Waves', 'patterns', 'simple'),
  placeholder('donuts', 'Donuts', 'food', 'simple'),
  placeholder('picnic', 'Picnic', 'food', 'intricate'),
];
