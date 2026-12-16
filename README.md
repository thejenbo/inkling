# Inkling

A coloring book app, built on the [Themis](../themis-ds) design system.

```sh
nvm use        # Node 22
npm install
npm run dev
```

## Working with Themis

`themis-ds` comes from the local checkout next to this folder (`file:../themis-ds`), so changes to Themis show up
here without publishing:

1. Change Themis in `../themis-ds`.
2. Run `npm run themis` here (it runs Themis's `npm run build`, which updates `../themis-ds/dist`).
3. Vite picks up the new build; reload if it doesn't.

The app's look lives in `src/inkling.theme.json`, a Themis theme file. It can be opened and edited in the Themis
config tool.

To pin a released Themis instead (e.g. to deploy), switch the dependency to a git tag:
`"themis-ds": "github:thejenbo/themis-ds#v0.2.0"`. That needs `dist/` in the tagged commit or a `prepare`
script in Themis, which it doesn't have yet.
