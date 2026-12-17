/**
 * Identity colors: the eight colors a player can pick for a party (Figma variables `user-identity/*`). A player's
 * color is applied only to things that are theirs or that they do (see IdentityScope); Inkling's own voice stays
 * black and white.
 */
export const IDENTITY_COLORS = [
  { id: 'red', name: 'red', value: '#fd7e8f' },
  { id: 'orange', name: 'orange', value: '#ff8d54' },
  { id: 'yellow', name: 'yellow', value: '#ffd754' },
  { id: 'green', name: 'green', value: '#98ff54' },
  { id: 'teal', name: 'teal', value: '#54ffdd' },
  { id: 'blue', name: 'blue', value: '#80bdfe' },
  { id: 'purple', name: 'purple', value: '#bc81fe' },
  { id: 'pink', name: 'pink', value: '#fe75b3' },
] as const;

export type IdentityColorId = (typeof IDENTITY_COLORS)[number]['id'];

export function identityColor(id: IdentityColorId): string {
  return IDENTITY_COLORS.find((c) => c.id === id)!.value;
}

export function isIdentityColorId(value: unknown): value is IdentityColorId {
  return IDENTITY_COLORS.some((c) => c.id === value);
}

/**
 * The color preselected when nothing is saved: the seat's color from the Figma frames (red, green, purple, blue), or,
 * if someone already has it, the next of those that nobody has. Players may still pick a taken color themselves
 * (spec: two players may share a color); the default just doesn't start them on one.
 */
const SEAT_DEFAULTS: readonly IdentityColorId[] = ['red', 'green', 'purple', 'blue'];

export function defaultColorForSeat(seat: number, takenColors: readonly string[] = []): IdentityColorId {
  const taken = new Set(takenColors.map((c) => c.toLowerCase()));
  for (let i = 0; i < SEAT_DEFAULTS.length; i++) {
    const id = SEAT_DEFAULTS[(seat + i) % SEAT_DEFAULTS.length]!;
    if (!taken.has(identityColor(id))) return id;
  }
  return SEAT_DEFAULTS[seat % SEAT_DEFAULTS.length]!;
}
