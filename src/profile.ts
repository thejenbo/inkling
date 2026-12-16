import { type IdentityColorId, isIdentityColorId } from './identity';

/**
 * The guest's details, kept in this browser so the next party prefills them (no accounts in v1). The id stays the
 * same across parties, so rejoining a party by its link finds the same player.
 */
export interface Profile {
  id: string;
  name: string;
  color: IdentityColorId | null;
}

const KEY = 'inkling.profile';

export function loadProfile(): Profile {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Profile> | null;
    if (saved && typeof saved.id === 'string') {
      return {
        id: saved.id,
        name: typeof saved.name === 'string' ? saved.name : '',
        color: isIdentityColorId(saved.color) ? saved.color : null,
      };
    }
  } catch {
    // Unreadable storage (private mode, bad JSON): start fresh.
  }
  return { id: crypto.randomUUID(), name: '', color: null };
}

export function saveProfile(profile: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // Storage can be unavailable; the party still works, it just won't prefill next time.
  }
}
