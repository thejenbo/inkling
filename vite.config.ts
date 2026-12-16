import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    // themis-ds is linked from ../themis-ds, which has its own node_modules. Without this, the app and Themis would
    // each load their own React (and React Aria), and hooks and contexts would break.
    dedupe: ['react', 'react-dom', 'react-aria', 'react-aria-components'],
  },
});
