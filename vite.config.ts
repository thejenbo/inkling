import path from 'node:path';
import { fileURLToPath } from 'node:url';

import stylex from '@stylexjs/unplugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    // Inkling's own components use StyleX with Themis tokens (imported from `themis-ds/tokens/*.stylex`). StyleX names
    // each variable after its package and file (`themis-ds:src/tokens/spacing.stylex.ts`), so these resolve to the
    // same CSS variables Themis compiled into its stylesheet, and follow the active theme.
    stylex.vite({
      dev: process.env.NODE_ENV !== 'production',
      // Keep style keys in the same form as Themis's compiled styles (`kWkggS`, not `backgroundColor-kWkggS`). Otherwise
      // in dev a style Inkling passes to a Themis component (such as Button's `disabledXstyle`) can't replace Themis's
      // own value for the same property, and both classes end up on the element.
      debug: false,
      useCSSLayers: true,
      unstable_moduleResolution: { type: 'commonJS', rootDir: dirname },
    }),
    react(),
  ],
  resolve: {
    // themis-ds is linked from ../themis-ds, which has its own node_modules. Without this, the app and Themis would
    // each load their own React (and React Aria and StyleX), and hooks, contexts and styles would break.
    dedupe: ['react', 'react-dom', 'react-aria', 'react-aria-components', '@stylexjs/stylex'],
  },
});
