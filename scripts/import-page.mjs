#!/usr/bin/env node
/**
 * Turn one of Jenny's coloring page SVGs (an Illustrator export) into the app's page art, in src/pages/art:
 *
 * - `<page-id>.json`: the drawing, loaded only when the page is picked;
 * - `<page-id>.thumb.svg`: its line art alone, coarser, for the page picker's card;
 * - `manifest.json`: each page's number of areas, which the page list needs before any drawing has loaded.
 *
 *   node scripts/import-page.mjs src/assets/pages/barnyard_angels.svg barnyard-angels
 *
 * The export's white shapes are the areas to fill and its black shapes are the line art. Anything else (the "Seam
 * Fills" outline, which only hides hairline gaps between white shapes) is left out: the app closes those gaps itself.
 *
 * Two kinds of export work. In a cut-out export (Jenny's tracing until 2026-12-21), the white shapes sit side by side
 * and the line art goes over them. In a stacked export (from 2026-12-22), each object is a black silhouette with its
 * white areas on top, so black and white shapes take turns; the page then keeps the export's drawing order (`order`).
 * Areas are numbered in drawing order (r1, r2, ...), so a re-export that changes the order changes
 * which number is which; fills saved with the old numbers would land on other areas.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [input, pageId] = process.argv.slice(2);
if (!input || !pageId) {
  console.error('Usage: node scripts/import-page.mjs <file.svg> <page-id>');
  process.exit(1);
}

const svg = readFileSync(input, 'utf8');
const viewBox = svg.match(/<svg[^>]*\bviewBox="([^"]+)"/)?.[1];
if (!viewBox) throw new Error('No viewBox on the <svg>');

// Each class's fill, from the export's <style> block (".cls-2{fill:#ffffff}").
const fills = new Map();
for (const [, name, body] of svg.matchAll(/\.([\w-]+)\s*\{([^}]*)\}/g)) {
  const fill = body.match(/fill:\s*([^;]+)/)?.[1]?.trim().toLowerCase();
  if (fill) fills.set(name, fill);
}
const WHITE = new Set(['#fff', '#ffffff', 'white']);
const BLACK = new Set(['#000', '#000000', 'black']);

// Two decimals is far finer than a phone can show on a page this size, and makes the file smaller.
const round = (d) => d.replace(/-?\d*\.\d+/g, (n) => String(Math.round(Number(n) * 100) / 100));

const body = svg.slice(svg.indexOf('</defs>') + 1);
const regions = [];
const lines = [];
let order = ''; // 'r' or 'l' per shape, in the export's order
let skipped = 0;
// Illustrator writes most shapes as paths, but a straight-sided one as a polygon and a round one as a circle.
const num = (tag, name) => Number(tag.match(new RegExp(`\\b${name}="([^"]+)"`))?.[1] ?? 0);
function pathData(tag) {
  const kind = tag.match(/^<(\w+)/)[1];
  if (kind === 'path') return tag.match(/\bd="([^"]+)"/)?.[1];
  if (kind === 'polygon' || kind === 'polyline') {
    const points = tag.match(/\bpoints="([^"]+)"/)?.[1].trim().split(/[\s,]+/);
    if (!points) return undefined;
    const pairs = [];
    for (let i = 0; i + 1 < points.length; i += 2) pairs.push(`${points[i]} ${points[i + 1]}`);
    return `M${pairs.join(' L')}${kind === 'polygon' ? ' Z' : ''}`;
  }
  if (kind === 'circle' || kind === 'ellipse') {
    const [cx, cy] = [num(tag, 'cx'), num(tag, 'cy')];
    const [rx, ry] = kind === 'circle' ? [num(tag, 'r'), num(tag, 'r')] : [num(tag, 'rx'), num(tag, 'ry')];
    return `M${cx - rx} ${cy} A${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
  }
  if (kind === 'rect') {
    const [x, y, w, h] = [num(tag, 'x'), num(tag, 'y'), num(tag, 'width'), num(tag, 'height')];
    return `M${x} ${y} H${x + w} V${y + h} H${x} Z`;
  }
  return undefined;
}

for (const [tag] of body.matchAll(/<(?:path|polygon|polyline|circle|ellipse|rect)\b[^>]*>/g)) {
  const d = pathData(tag);
  const fill = fills.get(tag.match(/\bclass="([^"]+)"/)?.[1]) ?? tag.match(/\bfill="([^"]+)"/)?.[1]?.toLowerCase();
  if (!d) continue;
  if (WHITE.has(fill)) {
    regions.push({ id: `r${regions.length + 1}`, d: round(d) });
    order += 'r';
  } else if (BLACK.has(fill)) {
    lines.push(round(d));
    order += 'l';
  } else skipped++;
}

const dir = resolve('src/pages/art');
mkdirSync(dir, { recursive: true });
const out = resolve(dir, `${pageId}.json`);
// Stacked if a white shape comes after a black one; otherwise all the line art goes over all the regions anyway.
const stacked = /l.*r/.test(order);
writeFileSync(out, JSON.stringify({ viewBox, regions, lines, ...(stacked && { order }) }));

// The card is about 150px wide: whole numbers are plenty, and keep the file small.
const whole = (d) => d.replace(/-?\d*\.\d+/g, (n) => String(Math.round(Number(n))));
// Stacked, the white shapes are part of the picture (they carve the silhouettes into lines), so they're drawn too.
let region = 0;
let line = 0;
const picture = stacked
  ? Array.from(order, (kind) =>
      kind === 'r' ? `<path fill="#fff" d="${whole(regions[region++].d)}"/>` : `<path d="${whole(lines[line++])}"/>`,
    ).join('')
  : `<path d="${lines.map(whole).join(' ')}"/>`;
writeFileSync(resolve(dir, `${pageId}.thumb.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${picture}</svg>\n`);

const manifestFile = resolve(dir, 'manifest.json');
const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : {};
manifest[pageId] = { regions: regions.length };
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(manifestFile, `${JSON.stringify(sorted, null, 2)}\n`);

console.log(
  `${out}: ${stacked ? 'stacked, ' : ''}${regions.length} areas to fill, ${lines.length} line art shapes, ${skipped} left out`,
);
