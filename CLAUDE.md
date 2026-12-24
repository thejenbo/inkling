# Inkling — notes for AI agents

- Use Node 22 (`source ~/.nvm/nvm.sh && nvm use`).
- UI comes from Themis (`themis-ds`, linked from `../themis-ds`). Use its components and tokens rather than custom
  styles. If Inkling needs something Themis lacks, add it to Themis (following its own CLAUDE.md), rebuild with
  `npm run themis`, then use it here.
- The look is `src/inkling.theme.json` (Themis theme file, applied by `ThemeProvider theme`). Don't hard-code colors
  or fonts.
- `vite.config.ts` dedupes React and React Aria: the linked Themis has its own node_modules.
- Before finishing a change, run `npm run build` (typecheck + build).
- Every push to `main` publishes the prototype to GitHub Pages (https://thejenbo.github.io/inkling/) via
  `.github/workflows/pages.yml`. It builds against Themis's `main` on GitHub, so a Themis change Inkling relies on
  must be merged there before the Inkling change, or the published build breaks.
