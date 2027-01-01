import svg from '../assets/hue/waiting/hue-coloring.svg?raw';

/** Which hat Hue wears: his party hat on party screens, his beret everywhere else (Jenny, 2027-01-01). */
export type HueHat = 'party' | 'beret';

/** Each hat's element in `hue-coloring.svg`: the beret is one path, the party hat a group. */
const HATS: Record<HueHat, RegExp> = {
  beret: /<path id="beret"[^>]*\/>/,
  party: /<g id="party_hat"[\s\S]*?<\/g>/,
};

/** The SVG with only `hat` left on. Throws if a re-export drops or renames a hat, rather than showing both. */
export function hueColoringSvg(hat: HueHat): string {
  const other = HATS[hat === 'party' ? 'beret' : 'party'];
  if (!HATS[hat].test(svg) || !other.test(svg)) throw new Error('hue-coloring.svg: expected the "beret" and "party_hat" layers');
  return svg.replace(other, '');
}

const urls = new Map<HueHat, string>();

/**
 * The still of Hue coloring (`hue-coloring.svg`, drawn on `hue_loader.riv`'s artboard), as an image URL, wearing the
 * given hat. The file has both hats; the other one is taken out.
 */
export function hueColoringStill(hat: HueHat): string {
  let url = urls.get(hat);
  if (!url) {
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(hueColoringSvg(hat))}`;
    urls.set(hat, url);
  }
  return url;
}
