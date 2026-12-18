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
  return { id: newId(), name: '', color: null };
}

/**
 * A random id. `crypto.randomUUID` only exists on secure pages (https, or localhost), so testing on a phone over the
 * local network (http://192.168…) needs the fallback, built from random bytes the same way.
 */
function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40; // version 4
  bytes[8] = (bytes[8]! & 0x3f) | 0x80; // variant 10
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function saveProfile(profile: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // Storage can be unavailable; the party still works, it just won't prefill next time.
  }
}
