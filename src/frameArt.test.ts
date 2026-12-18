import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { readFrame } from './frameArt';

const read = (shape: string) => readFrame(readFileSync(new URL(`./assets/frames/${shape}_resized.svg`, import.meta.url), 'utf8'));

describe('readFrame', () => {
  it('trims an export to its drawing', () => {
    const frame = read('a');
    expect(frame.viewBox.width).toBeCloseTo(290, 0);
    // The export is 422 tall, with blank space under the drawing.
    expect(frame.viewBox.height).toBeLessThan(400);
  });

  // B and D are mitered: their corner lines split the band between the lines into four pieces.
  it.each(['a', 'b', 'c', 'd'])('lays a 3:4 page a little under frame %s, inside its outer edge', (shape) => {
    const { pageBox, viewBox, band } = read(shape);
    expect(pageBox.width / pageBox.height).toBeCloseTo(0.75, 5);
    expect(pageBox.x).toBeGreaterThan(viewBox.x);
    expect(pageBox.y).toBeGreaterThan(viewBox.y);
    expect(pageBox.x + pageBox.width).toBeLessThan(viewBox.x + viewBox.width);
    expect(pageBox.y + pageBox.height).toBeLessThan(viewBox.y + viewBox.height);
    // The white fill: the outer edge and the opening.
    expect(band.match(/M/g)).toHaveLength(2);
  });
});
