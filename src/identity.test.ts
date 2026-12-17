import { describe, expect, it } from 'vitest';

import { defaultColorForSeat, identityColor } from './identity';

describe('defaultColorForSeat', () => {
  it('uses the seat color from Figma when nobody has it', () => {
    expect(defaultColorForSeat(0)).toBe('red');
    expect(defaultColorForSeat(1, [identityColor('red')])).toBe('green');
  });

  it('skips colors other players already have', () => {
    expect(defaultColorForSeat(1, [identityColor('green')])).toBe('purple');
    expect(defaultColorForSeat(1, ['#98FF54', identityColor('purple')])).toBe('blue');
  });

  it('falls back to the seat color when every seat color is taken', () => {
    const all = (['red', 'green', 'purple', 'blue'] as const).map(identityColor);
    expect(defaultColorForSeat(2, all)).toBe('purple');
  });
});
