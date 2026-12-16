import * as stylex from '@stylexjs/stylex';

/**
 * Inkling's own tokens, for things specific to Inkling rather than Themis. Everything else comes from Themis
 * (`themis-ds/tokens/*.stylex`) and the theme file.
 */
export const inkling = stylex.defineVars({
  /** The cream behind every party screen. Cards and inputs sit on it in the theme's white. */
  pageBackground: '#fcf8f2',
});
