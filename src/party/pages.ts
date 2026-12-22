import { pageRegionIds } from '../pages';
import type { Category, Page } from './types';

/**
 * The page catalog: Jenny's pages and the stand-ins. Region ids come from src/pages, without loading the drawings.
 */
function page(id: string, title: string, category: Category, detail: Page['detail']): Page {
  const regions = pageRegionIds(id);
  if (!regions) throw new Error(`No art for page ${id}`);
  return { id, title, category, detail, regionIds: regions.map((r) => `${id}-${r}`) };
}

export const PAGES: readonly Page[] = [
  page('barnyard-angels', 'Barnyard Angels', 'animals', 'intricate'),
  page('butterfly-encounter', 'Butterfly Encounter', 'animals', 'intricate'),
  page('carnival-chaos', 'Carnival Chaos', 'animals', 'intricate'),
  page('bunny-and-blossoms', 'Bunny and Blossoms', 'animals', 'simple'),
  page('mirrored-folk-botanicals', 'Mirrored Folk Botanicals', 'plants', 'intricate'),
  page('berries-cherries-n-blossoms', 'Berries, Cherries ’n Blossoms', 'food', 'intricate'),
  page('fox', 'Fox', 'animals', 'simple'),
  page('owl', 'Owl', 'animals', 'intricate'),
  page('whale', 'Whale', 'animals', 'simple'),
  page('tulips', 'Tulips', 'plants', 'simple'),
  page('monstera', 'Monstera', 'plants', 'intricate'),
  page('cactus', 'Cactus', 'plants', 'simple'),
  page('mandala', 'Mandala', 'patterns', 'intricate'),
  page('waves', 'Waves', 'patterns', 'simple'),
  page('donuts', 'Donuts', 'food', 'simple'),
  page('picnic', 'Picnic', 'food', 'intricate'),
];
