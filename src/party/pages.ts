import { pageRegionIds } from '../pages';
import type { Category, Page } from './types';

/**
 * The page catalog: Jenny's pages. Region ids come from src/pages, without loading the drawings.
 */
function page(id: string, title: string, category: Category | readonly Category[], detail: Page['detail']): Page {
  const regions = pageRegionIds(id);
  if (!regions) throw new Error(`No art for page ${id}`);
  return { id, title, categories: typeof category === 'string' ? [category] : category, detail, regionIds: regions.map((r) => `${id}-${r}`) };
}

export const PAGES: readonly Page[] = [
  page('barnyard-angels', 'Barnyard Angels', 'animals', 'intricate'),
  page('butterfly-encounter', 'Butterfly Encounter', 'animals', 'intricate'),
  page('carnival-chaos', 'Carnival Chaos', 'animals', 'intricate'),
  page('bunny-and-blossoms', 'Bunny and Blossoms', 'animals', 'simple'),
  page('mirrored-folk-botanicals', 'Mirrored Folk Botanicals', ['plants', 'patterns'], 'intricate'),
  page('berries-cherries-n-blossoms', 'Berries, Cherries ’n Blossoms', 'food', 'intricate'),
  page('floral-quilt', 'Floral Quilt', ['plants', 'patterns'], 'intricate'),
];
