import * as stylex from '@stylexjs/stylex';
import { type ReactNode, useMemo } from 'react';
import { ThemeProvider } from 'themis-ds';

import { themes } from '../theme';

interface IdentityScopeProps {
  /**
   * The player's identity color, or null for Inkling's own voice (the theme as is). Inside the scope it becomes the
   * theme's `background`, so Themis components that sit on the background (outline Button and Avatar, a swatch, the
   * name splotch via `color.background`) take the player's color, with hover and press shades worked out by Themis.
   */
  color: string | null;
  /**
   * Use the heading font for labels too. Inkling's buttons set their labels in the heading font (Figma "Button
   * Mutation"), where Themis uses the body font.
   */
  headingLabels?: boolean;
  children: ReactNode;
}

/**
 * Applies a player's identity color to the Themis components inside it, by nesting a ThemeProvider whose background
 * is that color. It renders no box of its own (`display: contents`), so it never affects layout or paints anything.
 *
 * This is how Inkling does the runtime "you" color until Themis has a dedicated identity token (logged in
 * docs/themis-gaps.md).
 */
export function IdentityScope({ color, headingLabels = false, children }: IdentityScopeProps) {
  const base = themes.light;
  const theme = useMemo(
    () => ({
      ...base,
      colors: color ? { ...base.colors, background: color } : base.colors,
      fonts: base.fonts && headingLabels ? { ...base.fonts, body: base.fonts.heading } : base.fonts,
    }),
    [base, color, headingLabels],
  );
  return (
    <ThemeProvider theme={theme} loadFonts={false} xstyle={styles.contents}>
      {children}
    </ThemeProvider>
  );
}

const styles = stylex.create({
  contents: { display: 'contents' },
});
