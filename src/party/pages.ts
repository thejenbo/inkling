import type { Category, Page } from './types';

/**
 * PLACEHOLDER catalog so the simulation can pick and paint pages before the real artwork exists. Replace with
 * Jenny's coloring pages (each one's SVG region ids, category and simple/intricate tag) when they arrive.
 */
function placeholder(id: string, title: string, category: Category, detail: Page['detail'], regions: number): Page {
  return { id, title, category, detail, regionIds: Array.from({ length: regions }, (_, i) => `${id}-r${i + 1}`) };
}

export const PLACEHOLDER_PAGES: readonly Page[] = [
  placeholder('fox', 'Fox', 'animals', 'simple', 18),
  placeholder('owl', 'Owl', 'animals', 'intricate', 40),
  placeholder('whale', 'Whale', 'animals', 'simple', 14),
  placeholder('tulips', 'Tulips', 'plants', 'simple', 16),
  placeholder('monstera', 'Monstera', 'plants', 'intricate', 36),
  placeholder('cactus', 'Cactus', 'plants', 'simple', 12),
  placeholder('mandala', 'Mandala', 'patterns', 'intricate', 64),
  placeholder('waves', 'Waves', 'patterns', 'simple', 20),
  placeholder('donuts', 'Donuts', 'food', 'simple', 15),
  placeholder('picnic', 'Picnic', 'food', 'intricate', 44),
];
