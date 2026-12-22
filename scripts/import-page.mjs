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
 * The export's white shapes are the areas to fill and its black shapes are the line art drawn over them. Anything
 * else (the "Seam Fills" outline, which only hides hairline gaps between white shapes) is left out: the app closes
 * those gaps itself. Areas are numbered in drawing order (r1, r2, ...), so a re-export that changes the order changes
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
  if (WHITE.has(fill)) regions.push({ id: `r${regions.length + 1}`, d: round(d) });
  else if (BLACK.has(fill)) lines.push(round(d));
  else skipped++;
}

const dir = resolve('src/pages/art');
mkdirSync(dir, { recursive: true });
const out = resolve(dir, `${pageId}.json`);
writeFileSync(out, JSON.stringify({ viewBox, regions, lines }));

// The card is about 150px wide: whole numbers are plenty, and keep the file small.
const whole = (d) => d.replace(/-?\d*\.\d+/g, (n) => String(Math.round(Number(n))));
writeFileSync(
  resolve(dir, `${pageId}.thumb.svg`),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><path d="${lines.map(whole).join(' ')}"/></svg>\n`,
);

const manifestFile = resolve(dir, 'manifest.json');
const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : {};
manifest[pageId] = { regions: regions.length };
const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(manifestFile, `${JSON.stringify(sorted, null, 2)}\n`);

console.log(`${out}: ${regions.length} areas to fill, ${lines.length} line art shapes, ${skipped} left out`);
