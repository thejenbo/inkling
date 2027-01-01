import { describe, expect, it } from 'vitest';

import { hueColoringStill, hueColoringSvg } from './hueColoringStill';

describe('hueColoringSvg', () => {
  it('keeps the party hat and drops the beret for party screens', () => {
    const svg = hueColoringSvg('party');
    expect(svg).toContain('id="party_hat"');
    expect(svg).not.toContain('id="beret"');
  });

  it('keeps the beret and drops the party hat elsewhere', () => {
    const svg = hueColoringSvg('beret');
    expect(svg).toContain('id="beret"');
    expect(svg).not.toContain('id="party_hat"');
  });

  it('is an image URL', () => {
    expect(hueColoringStill('party')).toMatch(/^data:image\/svg\+xml/);
  });
});
