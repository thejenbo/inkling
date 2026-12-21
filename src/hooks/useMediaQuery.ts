import { useSyncExternalStore } from 'react';

/**
 * Screens too short for Figma's 852px-tall layouts with room to spare: a phone browser's bars take some of the
 * height. Party setup and the lobby tighten up below this (the same query is written out in their StyleX styles,
 * which can't import it).
 */
export const SHORT_SCREEN = '(max-height: 800px)';

/** Whether a CSS media query matches, kept up to date as the window changes. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    () => matchMedia(query).matches,
  );
}
